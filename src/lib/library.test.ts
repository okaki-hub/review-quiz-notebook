import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getLibraryDir,
  isValidFolderId,
  listFolders,
  loadFolder,
} from "./library";
import { makeTempDir, q, removeDir } from "./testHelpers";

let lib: string;
beforeEach(async () => {
  lib = await makeTempDir();
});
afterEach(() => removeDir(lib));

async function writeFolder(
  id: string,
  files: Record<string, unknown>,
  meta: unknown = { name: `名前${id}`, description: "説明" },
) {
  const dir = path.join(lib, id);
  await fs.mkdir(path.join(dir, "questions"), { recursive: true });
  if (meta !== null) {
    await fs.writeFile(path.join(dir, "folder.json"), JSON.stringify(meta));
  }
  for (const [name, data] of Object.entries(files)) {
    await fs.writeFile(
      path.join(dir, "questions", name),
      typeof data === "string" ? data : JSON.stringify(data),
    );
  }
}

describe("loadFolder", () => {
  it("folder.json と questions/*.json を読み込む", async () => {
    await writeFolder("a", {
      "b.json": [q("2", "B")],
      "a.json": [q("1", "A")],
      "memo.txt": "無視される",
    });
    const folder = await loadFolder(lib, "a");
    expect(folder).toMatchObject({
      id: "a",
      name: "名前a",
      description: "説明",
      dir: path.join(lib, "a"),
    });
    // ファイル名順に読む
    expect(folder.questions.map((x) => x.id)).toEqual(["1", "2"]);
  });

  it("description は省略できる。questions がなくても空のフォルダとして読める", async () => {
    await fs.mkdir(path.join(lib, "e"));
    await fs.writeFile(path.join(lib, "e", "folder.json"), '{"name":"空"}');
    expect(await loadFolder(lib, "e")).toMatchObject({
      description: "",
      questions: [],
    });
  });

  it("folder.json がなければエラー", async () => {
    await writeFolder("a", {}, null);
    await expect(loadFolder(lib, "a")).rejects.toThrow(/folder\.json/);
  });

  it("name がなければエラー", async () => {
    await writeFolder("a", {}, { description: "x" });
    await expect(loadFolder(lib, "a")).rejects.toThrow(/name/);
  });

  it("不正な問題は、ファイル名と番号つきでまとめて報告する", async () => {
    await writeFolder("a", {
      "x.json": [q("1"), { ...q("2"), type: "essay" }],
      "y.json": [{ ...q("3"), choices: ["x"] }],
    });
    const error = await loadFolder(lib, "a").catch((e: Error) => e.message);
    expect(error).toContain("x.json #2");
    expect(error).toContain("y.json #1");
  });

  it("ファイルをまたいだ id の重複はエラー", async () => {
    await writeFolder("a", { "x.json": [q("1")], "y.json": [q("1")] });
    await expect(loadFolder(lib, "a")).rejects.toThrow(/重複/);
  });

  it("配列でない JSON、壊れた JSON はエラー", async () => {
    await writeFolder("a", { "x.json": { not: "array" } });
    await expect(loadFolder(lib, "a")).rejects.toThrow(/配列/);
    await writeFolder("b", { "x.json": "{ oops" });
    await expect(loadFolder(lib, "b")).rejects.toThrow(/x\.json/);
  });

  it.each(["../a", "a/b", "..", ".hidden", "", "a b"])(
    "フォルダ名 %j は拒否する(パスをたどれない)",
    async (id) => {
      await expect(loadFolder(lib, id)).rejects.toThrow();
    },
  );
});

describe("isValidFolderId", () => {
  it("英数字・ハイフン・アンダースコアだけ許す", () => {
    expect(isValidFolderId("tech-frontend")).toBe(true);
    expect(isValidFolderId("a_1")).toBe(true);
    expect(isValidFolderId("a.b")).toBe(false);
    expect(isValidFolderId("../x")).toBe(false);
  });
});

describe("listFolders", () => {
  it("フォルダ名順に読み込み、読めなかったフォルダは problems に分ける", async () => {
    await writeFolder("b", { "x.json": [q("1")] });
    await writeFolder("a", { "x.json": [q("2")] });
    await writeFolder("bad", { "x.json": [{ id: "" }] });
    await fs.mkdir(path.join(lib, ".git")); // 隠しフォルダは無視する
    await fs.writeFile(path.join(lib, "README.md"), "ファイルは無視する");

    const { folders, problems } = await listFolders(lib);
    expect(folders.map((f) => f.id)).toEqual(["a", "b"]);
    expect(problems).toHaveLength(1);
    expect(problems[0].id).toBe("bad");
  });

  it("問題集フォルダがなければエラー", async () => {
    await expect(listFolders(path.join(lib, "none"))).rejects.toThrow();
  });
});

describe("getLibraryDir", () => {
  const saved = process.env.QUIZ_LIBRARY_DIR;
  afterEach(() => {
    if (saved === undefined) delete process.env.QUIZ_LIBRARY_DIR;
    else process.env.QUIZ_LIBRARY_DIR = saved;
  });

  it("環境変数 QUIZ_LIBRARY_DIR があればそれを使い、なければ ./quizzes", () => {
    delete process.env.QUIZ_LIBRARY_DIR;
    expect(getLibraryDir()).toBe(path.resolve("quizzes"));
    process.env.QUIZ_LIBRARY_DIR = "/tmp/x";
    expect(getLibraryDir()).toBe("/tmp/x");
  });
});

describe("リポジトリの quizzes/", () => {
  it("すべてのフォルダが読み込める", async () => {
    const { folders, problems } = await listFolders(path.resolve("quizzes"));
    expect(problems).toEqual([]);
    expect(folders.length).toBeGreaterThan(0);
  });
});
