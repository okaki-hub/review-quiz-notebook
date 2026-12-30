import { describe, expect, it } from "vitest";
import type { AnswerLog } from "./history";
import type { Note } from "./notes";
import { getCategoryAccuracy, getQuestionStatsList } from "./stats";
import { q } from "./testHelpers";

const questions = [
  q("js1", "Web/JavaScript"),
  q("css1", "Web/CSS"),
  q("en1", "英語"),
];

function log(
  questionId: string,
  isCorrect: boolean,
  answeredAt = "2026-10-28 10:00:00",
): AnswerLog {
  return { questionId, isCorrect, answeredAt };
}

const noNotes = new Map<string, Note[]>();

describe("getQuestionStatsList", () => {
  it("回答のない問題も 0 件として含める", () => {
    const list = getQuestionStatsList(questions, [], noNotes);
    expect(list).toHaveLength(3);
    expect(list.find((r) => r.id === "en1")).toMatchObject({
      attempts: 0,
      correct: 0,
      wrong: 0,
      lastAnsweredAt: null,
    });
  });

  it("出題数・正解数・誤答数・最終回答日を集計する", () => {
    const history = [
      log("js1", true, "2026-10-01 09:00:00"),
      log("js1", false, "2026-10-03 09:00:00"),
      log("js1", true, "2026-10-02 09:00:00"),
    ];
    expect(
      getQuestionStatsList(questions, history, noNotes).find(
        (r) => r.id === "js1",
      ),
    ).toMatchObject({
      attempts: 3,
      correct: 2,
      wrong: 1,
      lastAnsweredAt: "2026-10-03 09:00:00",
      categoryPath: "Web/JavaScript",
    });
  });

  it("習得済み(5回以上かつ正解率80%超)かどうかを返す", () => {
    const history = [
      ...Array.from({ length: 5 }, () => log("css1", true)),
      log("js1", true),
    ];
    const list = getQuestionStatsList(questions, history, noNotes);
    expect(list.find((r) => r.id === "css1")?.mastered).toBe(true);
    expect(list.find((r) => r.id === "js1")?.mastered).toBe(false);
  });

  it("メモの件数を返す(回答の集計には影響しない)", () => {
    const note = { id: "n", body: "b", createdAt: "2026-10-01 10:00:00" };
    const notes = new Map([["js1", [note, note]]]);
    const list = getQuestionStatsList(questions, [log("js1", true)], notes);
    const js1 = list.find((r) => r.id === "js1")!;
    expect(js1.noteCount).toBe(2);
    expect(js1.attempts).toBe(1);
    expect(list.find((r) => r.id === "css1")!.noteCount).toBe(0);
  });

  it("削除された問題の履歴は含めない", () => {
    expect(
      getQuestionStatsList(questions, [log("gone", true)], noNotes),
    ).toHaveLength(3);
  });
});

describe("getCategoryAccuracy", () => {
  it("親カテゴリは配下の回答をまとめて集計する", () => {
    const history = [
      log("js1", true),
      log("js1", false),
      log("css1", true),
      log("css1", true),
      log("en1", false),
    ];
    const rows = getCategoryAccuracy(questions, history);
    const byPath = Object.fromEntries(rows.map((r) => [r.path, r]));

    expect(byPath["Web/JavaScript"]).toMatchObject({
      attempts: 2,
      correct: 1,
      accuracy: 0.5,
    });
    expect(byPath["Web/CSS"]).toMatchObject({
      attempts: 2,
      correct: 2,
      accuracy: 1,
    });
    expect(byPath["Web"]).toMatchObject({
      attempts: 4,
      correct: 3,
      accuracy: 0.75,
    });
    expect(byPath["英語"]).toMatchObject({
      attempts: 1,
      correct: 0,
      accuracy: 0,
    });
  });

  it("回答がないカテゴリの正答率は null", () => {
    const rows = getCategoryAccuracy(questions, []);
    expect(rows.find((r) => r.path === "Web")?.accuracy).toBeNull();
  });

  it("木の順に並び、階層の深さを持つ", () => {
    expect(
      getCategoryAccuracy(questions, []).map((r) => [r.path, r.depth]),
    ).toEqual([
      ["Web", 0],
      ["Web/CSS", 1],
      ["Web/JavaScript", 1],
      ["英語", 0],
    ]);
  });

  it("問題数も返す(配下を含む)", () => {
    expect(
      getCategoryAccuracy(questions, []).find((r) => r.path === "Web")
        ?.questionCount,
    ).toBe(2);
  });
});
