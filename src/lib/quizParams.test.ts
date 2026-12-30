import { describe, expect, it } from "vitest";
import { parseQuizParams } from "./quizParams";

describe("parseQuizParams", () => {
  it("未指定なら 5問・すべて・カテゴリなし", () => {
    expect(parseQuizParams({})).toEqual({
      count: 5,
      mode: "all",
      category: undefined,
    });
  });

  it("10問・間違えた問題のみ・カテゴリ指定を読み取る", () => {
    expect(
      parseQuizParams({
        count: "10",
        mode: "wrong",
        category: "Tech/Frontend",
      }),
    ).toEqual({ count: 10, mode: "wrong", category: "Tech/Frontend" });
  });

  it.each(["7", "abc", "", "-5", "1000"])("count=%j は 5問にする", (count) => {
    expect(parseQuizParams({ count }).count).toBe(5);
  });

  it("mode が不明なら all", () => {
    expect(parseQuizParams({ mode: "hack" }).mode).toBe("all");
  });

  it.each(["", "   ", "あ".repeat(201)])(
    "category=%j は無視する",
    (category) => {
      expect(parseQuizParams({ category }).category).toBeUndefined();
    },
  );

  it("配列で渡されたら先頭を使う", () => {
    expect(parseQuizParams({ count: ["10", "5"] }).count).toBe(10);
  });
});
