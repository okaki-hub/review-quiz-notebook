import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readHistory, type Stats } from "./history";
import { answerQuestion, isMastered, selectQuestions } from "./quiz";
import { logs, makeTempDir, q, removeDir } from "./testHelpers";

const ids = (list: { id: string }[]) => list.map((x) => x.id);
/** 先頭から順に並べる(シャッフルしない)乱数 */
const noShuffle = () => 0.999999;

describe("isMastered(除外判定)", () => {
  const s = (attempts: number, correct: number): Stats => ({
    attempts,
    correct,
    wrong: attempts - correct,
  });

  it("5回未満なら全問正解でも除外しない", () => {
    expect(isMastered(s(4, 4))).toBe(false);
  });
  it("5回で全問正解(100%)なら除外する", () => {
    expect(isMastered(s(5, 5))).toBe(true);
  });
  it("5回で4問正解(ちょうど80%)は除外しない", () => {
    expect(isMastered(s(5, 4))).toBe(false);
  });
  it("10回で9問正解(90%)は除外する", () => {
    expect(isMastered(s(10, 9))).toBe(true);
  });
  it("10回で8問正解(ちょうど80%)は除外しない", () => {
    expect(isMastered(s(10, 8))).toBe(false);
  });
  it("未回答は除外しない", () => {
    expect(isMastered(s(0, 0))).toBe(false);
  });
});

describe("answerQuestion", () => {
  let dir: string;
  let folder: { dir: string; questions: ReturnType<typeof q>[] };
  beforeEach(async () => {
    dir = await makeTempDir();
    folder = { dir, questions: [q("q1")] };
  });
  afterEach(() => removeDir(dir));

  it("正解を記録して採点結果を返す", async () => {
    const r = await answerQuestion(folder, "q1", ["x"]);
    expect(r).toEqual({
      isCorrect: true,
      correctAnswers: ["x"],
      explanation: "解説q1",
    });
    expect(await readHistory(dir)).toMatchObject([
      { questionId: "q1", isCorrect: true },
    ]);
  });

  it("不正解も記録する", async () => {
    await answerQuestion(folder, "q1", ["y"]);
    expect(await readHistory(dir)).toMatchObject([
      { questionId: "q1", isCorrect: false },
    ]);
  });

  it("回答日時が記録される", async () => {
    await answerQuestion(folder, "q1", ["x"]);
    const [log] = await readHistory(dir);
    expect(log.answeredAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it("存在しない問題はエラーで、履歴も作らない", async () => {
    await expect(answerQuestion(folder, "nope", ["x"])).rejects.toThrow();
    await expect(fs.access(path.join(dir, "history.json"))).rejects.toThrow();
  });
});

describe("selectQuestions: 優先度", () => {
  it("未出題が最優先で、「出題数 − 間違えた数」の小さい順に並ぶ", () => {
    const qs = [q("new"), q("good"), q("bad"), q("mid")];
    const history = [
      ...logs("good", 3, 0), // 3 - 0 = 3
      ...logs("bad", 0, 2), // 2 - 2 = 0 (未出題と同点)
      ...logs("mid", 1, 1), // 2 - 1 = 1
    ];

    const result = selectQuestions(qs, history, {
      count: 10,
      random: noShuffle,
    });
    expect(ids(result).slice(2)).toEqual(["mid", "good"]);
    expect(ids(result).slice(0, 2).sort()).toEqual(["bad", "new"]);
  });

  it("同点の問題の並びは乱数で変わる", () => {
    const qs = [q("a"), q("b"), q("c")];
    const first = ids(selectQuestions(qs, [], { count: 3, random: () => 0 }));
    const second = ids(
      selectQuestions(qs, [], { count: 3, random: () => 0.999999 }),
    );
    expect([...first].sort()).toEqual(["a", "b", "c"]);
    expect(first).not.toEqual(second);
  });

  it("出題数が上限で切られる", () => {
    const qs = ["a", "b", "c", "d", "e", "f"].map((id) => q(id));
    expect(
      selectQuestions(qs, [], { count: 5, random: noShuffle }),
    ).toHaveLength(5);
  });

  it("10問を選ぶと10問まで出す", () => {
    const qs = Array.from({ length: 12 }, (_, i) => q(`q${i}`));
    expect(
      selectQuestions(qs, [], { count: 10, random: noShuffle }),
    ).toHaveLength(10);
  });

  it("優先度の高い問題から出題数ぶんを取る", () => {
    const qs = [q("a"), q("b"), q("c")];
    const history = [...logs("a", 2, 0), ...logs("b", 1, 0)];
    expect(
      ids(selectQuestions(qs, history, { count: 2, random: noShuffle })),
    ).toEqual(["c", "b"]);
  });

  it("対象が足りなければある分だけ返す", () => {
    expect(
      selectQuestions([q("a"), q("b")], [], { count: 10, random: noShuffle }),
    ).toHaveLength(2);
  });
});

describe("selectQuestions: 除外", () => {
  it("5回以上回答かつ正解率80%超の問題は出さない", () => {
    const qs = [q("done"), q("edge"), q("few")];
    const history = [
      ...logs("done", 5, 0),
      ...logs("edge", 4, 1), // ちょうど 80%
      ...logs("few", 4, 0), // 4回だけ
    ];
    expect(
      ids(
        selectQuestions(qs, history, { count: 10, random: noShuffle }),
      ).sort(),
    ).toEqual(["edge", "few"]);
  });

  it("「間違えた問題のみ」でも除外は適用される", () => {
    const qs = [q("done"), q("weak")];
    const history = [
      ...logs("done", 9, 1), // 誤答はあるが 90% で除外
      ...logs("weak", 1, 1),
    ];
    expect(
      ids(
        selectQuestions(qs, history, {
          count: 10,
          mode: "wrong",
          random: noShuffle,
        }),
      ),
    ).toEqual(["weak"]);
  });

  it("問題が削除されて残った履歴は無視する", () => {
    const result = selectQuestions([q("a")], logs("gone", 0, 3), {
      count: 10,
      mode: "wrong",
      random: noShuffle,
    });
    expect(result).toEqual([]);
  });
});

describe("selectQuestions: 間違えた問題のみ", () => {
  it("誤答が1回以上の問題だけを返す", () => {
    const qs = [q("never"), q("right"), q("wrong")];
    const history = [...logs("right", 2, 0), ...logs("wrong", 1, 1)];
    expect(
      ids(
        selectQuestions(qs, history, {
          count: 10,
          mode: "wrong",
          random: noShuffle,
        }),
      ),
    ).toEqual(["wrong"]);
  });

  it("該当がなければ空", () => {
    expect(
      selectQuestions([q("a")], [], {
        count: 10,
        mode: "wrong",
        random: noShuffle,
      }),
    ).toEqual([]);
  });
});

describe("selectQuestions: カテゴリ絞り込み", () => {
  const qs = [
    q("js", "Web/JavaScript"),
    q("css", "Web/CSS"),
    q("en", "英語"),
    q("design", "Webデザイン"),
  ];

  it("親カテゴリを選ぶと配下の問題すべてが対象になる(名前が似た別カテゴリは除く)", () => {
    const r = selectQuestions(qs, [], {
      count: 10,
      category: "Web",
      random: noShuffle,
    });
    expect(ids(r).sort()).toEqual(["css", "js"]);
  });

  it("子カテゴリを選ぶとその問題だけ", () => {
    expect(
      ids(
        selectQuestions(qs, [], {
          count: 10,
          category: "Web/CSS",
          random: noShuffle,
        }),
      ),
    ).toEqual(["css"]);
  });

  it("存在しないカテゴリなら空", () => {
    expect(
      selectQuestions(qs, [], {
        count: 10,
        category: "Nope",
        random: noShuffle,
      }),
    ).toEqual([]);
  });

  it("カテゴリ未指定なら全問題が対象", () => {
    expect(
      selectQuestions(qs, [], { count: 10, random: noShuffle }),
    ).toHaveLength(4);
  });
});

describe("selectQuestions: 返す内容", () => {
  it("選択肢と問題文は返すが、正解と解説は返さない", () => {
    const [item] = selectQuestions([q("a")], [], {
      count: 1,
      random: noShuffle,
    });
    expect(item).toMatchObject({
      id: "a",
      type: "single",
      question: "問題a",
      choices: ["x", "y"],
      categoryPath: "A",
    });
    expect(item).not.toHaveProperty("answers");
    expect(item).not.toHaveProperty("explanation");
  });
});
