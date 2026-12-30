import { randomUUID } from "node:crypto";
import path from "node:path";
import { formatLocalTime } from "./history";
import type { Folder } from "./library";
import { readJson, updateJson } from "./storage";

export type Note = {
  id: string;
  body: string;
  /** 書いた日時("YYYY-MM-DD HH:MM:SS") */
  createdAt: string;
};

type StoredNote = Note & { questionId: string };
type NotesFile = { notes: StoredNote[] };

export const MAX_NOTE_LENGTH = 1000;
export const NOTES_FILE = "memos.json";

const EMPTY: NotesFile = { notes: [] };

const notesPath = (folderDir: string) => path.join(folderDir, NOTES_FILE);

/** 「どこがわからなかったか」のメモを1件追加する。 */
export async function addNote(
  folder: Pick<Folder, "dir" | "questions">,
  questionId: string,
  body: string,
  now: Date = new Date(),
): Promise<Note> {
  const text = body.trim();
  if (text === "") throw new Error("メモが空です");
  if (text.length > MAX_NOTE_LENGTH) {
    throw new Error(`メモは ${MAX_NOTE_LENGTH} 文字までです`);
  }
  if (!folder.questions.some((q) => q.id === questionId)) {
    throw new Error(`問題が見つかりません: ${questionId}`);
  }

  const note: Note = {
    id: randomUUID(),
    body: text,
    createdAt: formatLocalTime(now),
  };
  await updateJson<NotesFile>(notesPath(folder.dir), EMPTY, (file) => ({
    notes: [
      ...(Array.isArray(file.notes) ? file.notes : []),
      { ...note, questionId },
    ],
  }));
  return note;
}

/** すべてのメモを、問題 id ごとにまとめて返す(各問題の中は新しい順)。 */
export async function getNotesByQuestion(
  folderDir: string,
): Promise<Map<string, Note[]>> {
  const file = await readJson<NotesFile>(notesPath(folderDir), EMPTY);
  if (!Array.isArray(file.notes)) {
    throw new Error(`${NOTES_FILE} の形式が正しくありません: ${folderDir}`);
  }
  // 古い順に保存されているので、後ろから(新しい順に)まとめる
  const map = new Map<string, Note[]>();
  for (const { questionId, ...note } of [...file.notes].reverse()) {
    map.set(questionId, [...(map.get(questionId) ?? []), note]);
  }
  return map;
}
