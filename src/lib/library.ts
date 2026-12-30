import fs from "node:fs/promises";
import path from "node:path";
import { validateQuestion, type Question } from "./question";
import { readJson } from "./storage";

export const FOLDER_META_FILE = "folder.json";
export const QUESTIONS_DIR = "questions";

export type Folder = {
  /** フォルダ名(ディレクトリ名)。URL にも使う */
  id: string;
  /** 画面に出す名前 */
  name: string;
  description: string;
  /** フォルダの場所(history.json や memos.json もここに置く) */
  dir: string;
  questions: Question[];
};

export type FolderSummary = Pick<Folder, "id" | "name" | "description"> & {
  questionCount: number;
};

export type FolderProblem = { id: string; message: string };

/** 問題集フォルダの場所。環境変数 QUIZ_LIBRARY_DIR で変えられる(既定は ./quizzes)。 */
export function getLibraryDir(): string {
  return path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    process.env.QUIZ_LIBRARY_DIR || "quizzes",
  );
}

/** URL から来るフォルダ名として安全か(パスの区切りや ".." を含めない)。 */
export function isValidFolderId(id: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id);
}

async function readQuestionFile(file: string): Promise<unknown[]> {
  const data = await readJson<unknown>(file, null);
  if (!Array.isArray(data)) {
    throw new Error(
      `${path.basename(file)}: JSON のルートは配列にしてください`,
    );
  }
  return data;
}

/**
 * 問題集フォルダ1つを読み込んで検証する。
 * 不正な問題が1件でもあれば、どのファイルの何番目かを示してエラーにする。
 */
export async function loadFolder(
  libraryDir: string,
  id: string,
): Promise<Folder> {
  if (!isValidFolderId(id)) throw new Error(`フォルダ名が不正です: ${id}`);
  const dir = path.join(libraryDir, id);

  const meta = await readJson<Record<string, unknown> | null>(
    path.join(dir, FOLDER_META_FILE),
    null,
  );
  if (meta === null) {
    throw new Error(`${FOLDER_META_FILE} がありません: ${id}`);
  }
  if (typeof meta.name !== "string" || meta.name === "") {
    throw new Error(`${FOLDER_META_FILE}: name は空でない文字列が必要です`);
  }
  if (meta.description !== undefined && typeof meta.description !== "string") {
    throw new Error(`${FOLDER_META_FILE}: description は文字列が必要です`);
  }

  let files: string[] = [];
  try {
    files = (await fs.readdir(path.join(dir, QUESTIONS_DIR)))
      .filter((f) => f.endsWith(".json"))
      .sort();
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }

  const errors: string[] = [];
  const questions: Question[] = [];
  const seen = new Map<string, string>(); // 問題 id → 最初に出たファイル
  for (const file of files) {
    let items: unknown[];
    try {
      items = await readQuestionFile(path.join(dir, QUESTIONS_DIR, file));
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
      continue;
    }
    items.forEach((item, i) => {
      const err = validateQuestion(item);
      if (err) {
        errors.push(`${file} #${i + 1}: ${err}`);
        return;
      }
      const q = item as Question;
      const first = seen.get(q.id);
      if (first !== undefined) {
        errors.push(
          `${file} #${i + 1}: id "${q.id}" が重複しています(${first})`,
        );
        return;
      }
      seen.set(q.id, file);
      questions.push(q);
    });
  }
  if (errors.length > 0) throw new Error(errors.join("\n"));

  return {
    id,
    name: meta.name,
    description: (meta.description as string | undefined) ?? "",
    dir,
    questions,
  };
}

/**
 * 問題集フォルダの直下にあるフォルダを、すべて読み込んで一覧にする。
 * 読めなかったフォルダは folders に入れず、問題として別に返す。
 */
export async function listFolders(libraryDir: string): Promise<{
  folders: Folder[];
  problems: FolderProblem[];
}> {
  const entries = await fs.readdir(libraryDir, { withFileTypes: true });
  const ids = entries
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => e.name)
    .sort();

  const folders: Folder[] = [];
  const problems: FolderProblem[] = [];
  for (const id of ids) {
    try {
      folders.push(await loadFolder(libraryDir, id));
    } catch (e) {
      problems.push({
        id,
        message: e instanceof Error ? e.message : String(e),
      });
    }
  }
  return { folders, problems };
}
