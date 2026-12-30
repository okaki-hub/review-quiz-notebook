import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { AnswerLog } from "./history";
import type { Question } from "./question";

/** テスト用の一時フォルダを作る。 */
export function makeTempDir(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), "review-quiz-test-"));
}

export function removeDir(dir: string): Promise<void> {
  return fs.rm(dir, { recursive: true, force: true });
}

export const q = (id: string, category = "A"): Question => ({
  id,
  category,
  type: "single",
  question: `問題${id}`,
  choices: ["x", "y"],
  answers: ["x"],
  explanation: `解説${id}`,
});

/** id の問題に、正解 correct 回・不正解 wrong 回の回答履歴を作る */
export function logs(id: string, correct: number, wrong: number): AnswerLog[] {
  const at = "2026-10-28 10:00:00";
  return [
    ...Array.from({ length: correct }, () => ({
      questionId: id,
      isCorrect: true,
      answeredAt: at,
    })),
    ...Array.from({ length: wrong }, () => ({
      questionId: id,
      isCorrect: false,
      answeredAt: at,
    })),
  ];
}
