import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addNote, getNotesByQuestion } from "./notes";
import { makeTempDir, q, removeDir } from "./testHelpers";

let dir: string;
let folder: { dir: string; questions: ReturnType<typeof q>[] };
beforeEach(async () => {
  dir = await makeTempDir();
  folder = { dir, questions: [q("a"), q("b")] };
});
afterEach(() => removeDir(dir));

describe("addNote", () => {
  it("メモを保存して、内容と日時を返す", async () => {
    const note = await addNote(
      folder,
      "a",
      "  クロージャの意味がわからない ",
      new Date(2026, 9, 1, 10, 0, 0),
    );
    expect(note.body).toBe("クロージャの意味がわからない");
    expect(note.createdAt).toBe("2026-10-01 10:00:00");
    expect(note.id).not.toBe("");
  });

  it("空のメモ・長すぎるメモは拒否する", async () => {
    await expect(addNote(folder, "a", "   ")).rejects.toThrow();
    await expect(addNote(folder, "a", "あ".repeat(1001))).rejects.toThrow();
  });

  it("存在しない問題には付けられない", async () => {
    await expect(addNote(folder, "zzz", "メモ")).rejects.toThrow();
  });

  it("memos.json に保存される", async () => {
    await addNote(folder, "a", "メモ");
    const file = JSON.parse(
      await fs.readFile(path.join(dir, "memos.json"), "utf-8"),
    );
    expect(file.notes).toHaveLength(1);
    expect(file.notes[0]).toMatchObject({ questionId: "a", body: "メモ" });
  });
});

describe("getNotesByQuestion", () => {
  it("メモがなければ空", async () => {
    expect((await getNotesByQuestion(dir)).size).toBe(0);
  });

  it("問題ごとにまとめ、新しい順に返す", async () => {
    await addNote(folder, "a", "古い", new Date(2026, 9, 1));
    await addNote(folder, "b", "別の問題", new Date(2026, 9, 1));
    await addNote(folder, "a", "新しい", new Date(2026, 9, 2));

    const map = await getNotesByQuestion(dir);
    expect(map.get("a")?.map((n) => n.body)).toEqual(["新しい", "古い"]);
    expect(map.get("b")).toHaveLength(1);
  });
});
