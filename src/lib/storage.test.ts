import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readJson, updateJson } from "./storage";
import { makeTempDir, removeDir } from "./testHelpers";

let dir: string;
beforeEach(async () => {
  dir = await makeTempDir();
});
afterEach(() => removeDir(dir));

describe("readJson", () => {
  it("ファイルがなければ fallback を返す", async () => {
    expect(await readJson(path.join(dir, "none.json"), { a: 1 })).toEqual({
      a: 1,
    });
  });

  it("壊れた JSON はエラーにする(空として扱って上書きしない)", async () => {
    const file = path.join(dir, "bad.json");
    await fs.writeFile(file, "{ oops");
    await expect(readJson(file, {})).rejects.toThrow(/bad\.json/);
  });
});

describe("updateJson", () => {
  it("読んで変更して書く。なければ fallback から始める", async () => {
    const file = path.join(dir, "sub", "n.json");
    await updateJson(file, { n: 0 }, (c) => ({ n: c.n + 1 }));
    await updateJson(file, { n: 0 }, (c) => ({ n: c.n + 1 }));
    expect(JSON.parse(await fs.readFile(file, "utf-8"))).toEqual({ n: 2 });
  });

  it("同時に呼んでも、更新が失われない", async () => {
    const file = path.join(dir, "n.json");
    await Promise.all(
      Array.from({ length: 30 }, () =>
        updateJson(file, { n: 0 }, (c) => ({ n: c.n + 1 })),
      ),
    );
    expect(JSON.parse(await fs.readFile(file, "utf-8"))).toEqual({ n: 30 });
  });

  it("一時ファイルを残さない", async () => {
    await updateJson<object>(path.join(dir, "n.json"), {}, () => ({ a: 1 }));
    expect(await fs.readdir(dir)).toEqual(["n.json"]);
  });

  it("更新が失敗しても、次の更新はできる", async () => {
    const file = path.join(dir, "n.json");
    await expect(
      updateJson(file, { n: 0 }, () => {
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    await updateJson(file, { n: 0 }, (c) => ({ n: c.n + 1 }));
    expect(JSON.parse(await fs.readFile(file, "utf-8"))).toEqual({ n: 1 });
  });
});
