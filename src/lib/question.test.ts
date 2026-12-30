import { describe, expect, it } from "vitest";
import { parseCategoryPath, validateQuestion } from "./question";

const valid = {
  id: "q1",
  category: "IT",
  type: "single",
  question: "Q",
  choices: ["a", "b"],
  answers: ["a"],
};

describe("parseCategoryPath", () => {
  it("/ で階層に分け、前後の空白を取る", () => {
    expect(parseCategoryPath("Web / JavaScript")).toEqual([
      "Web",
      "JavaScript",
    ]);
  });

  it.each(["", "/", "Web//JS", "Web/"])("%j は不正", (path) => {
    expect(parseCategoryPath(path)).toBeNull();
  });
});

describe("validateQuestion", () => {
  it("正しい問題は null を返す", () => {
    expect(validateQuestion(valid)).toBeNull();
  });

  it.each([
    ["id が空", { ...valid, id: "" }],
    ["category の階層が空", { ...valid, category: "Web//JS" }],
    ["category が / だけ", { ...valid, category: "/" }],
    ["type が不正", { ...valid, type: "essay" }],
    ["single で answers が複数", { ...valid, answers: ["a", "b"] }],
    ["answers が choices に無い", { ...valid, answers: ["z"] }],
    [
      "multiple で answers が重複",
      { ...valid, type: "multiple", answers: ["a", "a"] },
    ],
    [
      "text の answers が空白だけ",
      { id: "t", category: "c", type: "text", question: "Q", answers: [" 　"] },
    ],
    ["choices が1件", { ...valid, choices: ["a"] }],
    ["choices が重複", { ...valid, choices: ["a", "a"] }],
    ["text に choices", { ...valid, type: "text", choices: ["a"] }],
    ["answers が空", { ...valid, answers: [] }],
    ["explanation が文字列でない", { ...valid, explanation: 1 }],
  ])("%s はエラーになる", (_name, q) => {
    expect(validateQuestion(q)).not.toBeNull();
  });

  it("text 形式は choices なしで通る", () => {
    expect(
      validateQuestion({
        id: "t",
        category: "c",
        type: "text",
        question: "Q",
        answers: ["x", "X"],
      }),
    ).toBeNull();
  });
});
