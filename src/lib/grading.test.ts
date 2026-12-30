import { describe, expect, it } from "vitest";
import { gradeAnswer, normalizeText, type GradableQuestion } from "./grading";

const single: GradableQuestion = {
  type: "single",
  choices: ["IP", "TCP", "HTTP"],
  answers: ["TCP"],
};
const multiple: GradableQuestion = {
  type: "multiple",
  choices: ["a", "b", "c", "d"],
  answers: ["a", "b", "c"],
};
const text: GradableQuestion = {
  type: "text",
  answers: ["ERP", "企業資源計画"],
};

describe("normalizeText", () => {
  it("空白を取り、全角半角・大文字小文字・かなの種類をそろえる", () => {
    expect(normalizeText("  ＥＲＰ ")).toBe("erp");
    expect(normalizeText("Ｓｑｌ")).toBe("sql");
    expect(normalizeText("ｻｰﾊﾞ ー")).toBe("さーばー");
  });
});

describe("gradeAnswer: 選択式", () => {
  it("正解の選択肢なら正解", () => {
    expect(gradeAnswer(single, ["TCP"])).toBe(true);
  });
  it("違う選択肢なら不正解", () => {
    expect(gradeAnswer(single, ["IP"])).toBe(false);
  });
  it("未選択なら不正解", () => {
    expect(gradeAnswer(single, [])).toBe(false);
  });
  it("2つ選んだら不正解", () => {
    expect(gradeAnswer(single, ["TCP", "IP"])).toBe(false);
  });
});

describe("gradeAnswer: 複数選択式", () => {
  it("完全一致なら正解(順不同)", () => {
    expect(gradeAnswer(multiple, ["c", "a", "b"])).toBe(true);
  });
  it("一部だけ選んだら不正解(部分点なし)", () => {
    expect(gradeAnswer(multiple, ["a", "b"])).toBe(false);
  });
  it("余計なものを選んだら不正解", () => {
    expect(gradeAnswer(multiple, ["a", "b", "c", "d"])).toBe(false);
  });
  it("同じ選択肢を重ねて渡しても、正解の数を水増しできない", () => {
    expect(gradeAnswer(multiple, ["a", "a", "b"])).toBe(false);
  });
  it("未選択なら不正解", () => {
    expect(gradeAnswer(multiple, [])).toBe(false);
  });
});

describe("gradeAnswer: 文字入力", () => {
  it("許容する正解のどれかと一致すれば正解", () => {
    expect(gradeAnswer(text, ["ERP"])).toBe(true);
    expect(gradeAnswer(text, ["企業資源計画"])).toBe(true);
  });
  it("大文字小文字・全角半角・前後の空白の違いは無視する", () => {
    expect(gradeAnswer(text, [" erp "])).toBe(true);
    expect(gradeAnswer(text, ["ＥＲＰ"])).toBe(true);
  });
  it("半角カタカナと全角カタカナは同じとみなす", () => {
    const q: GradableQuestion = { type: "text", answers: ["データ"] };
    expect(gradeAnswer(q, ["ﾃﾞｰﾀ"])).toBe(true);
  });
  it("途中の空白の有無は区別しない", () => {
    const q: GradableQuestion = { type: "text", answers: ["Visual Basic"] };
    expect(gradeAnswer(q, ["VisualBasic"])).toBe(true);
    expect(gradeAnswer(q, ["Vis ual　Basic"])).toBe(true);
  });
  it("ひらがな・カタカナ・半角カナの違いは区別しない", () => {
    const q: GradableQuestion = { type: "text", answers: ["データベース"] };
    expect(gradeAnswer(q, ["でーたべーす"])).toBe(true);
    expect(gradeAnswer(q, ["ﾃﾞｰﾀ ﾍﾞｰｽ"])).toBe(true);
    const hira: GradableQuestion = { type: "text", answers: ["ゔぁいおりん"] };
    expect(gradeAnswer(hira, ["ヴァイオリン"])).toBe(true);
  });
  it("濁点や小書き文字の違いは区別する", () => {
    const q: GradableQuestion = { type: "text", answers: ["キャッシュ"] };
    expect(gradeAnswer(q, ["きやつしゆ"])).toBe(false);
    expect(gradeAnswer(q, ["ぎゃっしゅ"])).toBe(false);
  });
  it("違う文字列なら不正解", () => {
    expect(gradeAnswer(text, ["CRM"])).toBe(false);
  });
  it("空入力は不正解", () => {
    expect(gradeAnswer(text, [""])).toBe(false);
    expect(gradeAnswer(text, ["   "])).toBe(false);
    expect(gradeAnswer(text, [])).toBe(false);
  });
});
