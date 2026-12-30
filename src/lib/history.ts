import path from "node:path";
import { readJson, updateJson } from "./storage";

export type AnswerLog = {
  questionId: string;
  isCorrect: boolean;
  /** 回答した日時("YYYY-MM-DD HH:MM:SS"、ローカル時間) */
  answeredAt: string;
};

export type Stats = { attempts: number; correct: number; wrong: number };

type HistoryFile = { answers: AnswerLog[] };

export const HISTORY_FILE = "history.json";

const EMPTY: HistoryFile = { answers: [] };

const historyPath = (folderDir: string) => path.join(folderDir, HISTORY_FILE);

/** ローカル時間の "YYYY-MM-DD HH:MM:SS" */
export function formatLocalTime(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
    `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
  );
}

/** 回答履歴を読む。ファイルがなければ空。 */
export async function readHistory(folderDir: string): Promise<AnswerLog[]> {
  const file = await readJson<HistoryFile>(historyPath(folderDir), EMPTY);
  if (!Array.isArray(file.answers)) {
    throw new Error(`${HISTORY_FILE} の形式が正しくありません: ${folderDir}`);
  }
  return file.answers;
}

/** 回答を1件、履歴の末尾に追加する。 */
export async function recordAnswer(
  folderDir: string,
  questionId: string,
  isCorrect: boolean,
  now: Date = new Date(),
): Promise<void> {
  await updateJson<HistoryFile>(historyPath(folderDir), EMPTY, (file) => ({
    answers: [
      ...(Array.isArray(file.answers) ? file.answers : []),
      { questionId, isCorrect, answeredAt: formatLocalTime(now) },
    ],
  }));
}

/** 問題ごとの成績。回答履歴のない問題は含まれない。 */
export function computeStats(logs: AnswerLog[]): Map<string, Stats> {
  const map = new Map<string, Stats>();
  for (const l of logs) {
    const s = map.get(l.questionId) ?? { attempts: 0, correct: 0, wrong: 0 };
    s.attempts += 1;
    if (l.isCorrect) s.correct += 1;
    else s.wrong += 1;
    map.set(l.questionId, s);
  }
  return map;
}
