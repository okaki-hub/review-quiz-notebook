import { describe, expect, it } from "vitest";
import {
  buildCategoryTree,
  flattenCategoryTree,
  isInCategory,
} from "./categories";

const cats = (...c: string[]) => c.map((category) => ({ category }));

describe("buildCategoryTree", () => {
  it("問題のカテゴリから、存在する階層だけの木を作る", () => {
    const tree = buildCategoryTree(
      cats("Web/JavaScript", "Web/CSS", "Web/CSS", "英語"),
    );
    expect(flattenCategoryTree(tree).map((n) => [n.path, n.depth])).toEqual([
      ["Web", 0],
      ["Web/CSS", 1],
      ["Web/JavaScript", 1],
      ["英語", 0],
    ]);
  });

  it("問題がなければ空", () => {
    expect(buildCategoryTree([])).toEqual([]);
  });
});

describe("isInCategory", () => {
  it("同じカテゴリと、その配下が含まれる", () => {
    expect(isInCategory("Web", "Web")).toBe(true);
    expect(isInCategory("Web/CSS", "Web")).toBe(true);
  });

  it("名前が前方一致するだけの別カテゴリは含まれない", () => {
    expect(isInCategory("Webデザイン", "Web")).toBe(false);
    expect(isInCategory("Web", "Web/CSS")).toBe(false);
  });
});

describe("isInCategory: 区切りの前後の空白", () => {
  it("カテゴリ一覧と同じく、空白を無視して比べる", () => {
    expect(isInCategory("Web / CSS", "Web")).toBe(true);
    expect(isInCategory("Web / CSS", "Web/CSS")).toBe(true);
    expect(isInCategory(" Web ", "Web")).toBe(true);
  });
});
