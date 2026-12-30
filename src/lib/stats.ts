import {
  buildCategoryTree,
  flattenCategoryTree,
  isInCategory,
} from "./categories";
import { computeStats, type AnswerLog } from "./history";
import { isMastered } from "./quiz";
import type { Note } from "./notes";
import type { Question } from "./question";

export type QuestionStatsRow = {
  id: string;
  question: string;
  categoryPath: string;
  attempts: number;
  correct: number;
  wrong: number;
  /** 最後に回答した日時("YYYY-MM-DD HH:MM:SS")。未回答は null */
  lastAnsweredAt: string | null;
  mastered: boolean;
  /** わからなかったメモの件数 */
  noteCount: number;
};

export type CategoryAccuracyRow = {
  path: string;
  name: string;
  depth: number;
  /** 配下のカテゴリを含む問題数 */
  questionCount: number;
  attempts: number;
  correct: number;
  /** 正答率(0〜1)。回答がなければ null */
  accuracy: number | null;
};

/** 問題別の成績。回答のない問題も含める。カテゴリ順・id 順。 */
export function getQuestionStatsList(
  questions: Question[],
  logs: AnswerLog[],
  notes: Map<string, Note[]>,
): QuestionStatsRow[] {
  const stats = computeStats(logs);
  const lastAt = new Map<string, string>();
  for (const l of logs) {
    const prev = lastAt.get(l.questionId);
    if (prev === undefined || l.answeredAt > prev) {
      lastAt.set(l.questionId, l.answeredAt);
    }
  }

  return questions
    .map((q) => {
      const s = stats.get(q.id) ?? { attempts: 0, correct: 0, wrong: 0 };
      return {
        id: q.id,
        question: q.question,
        categoryPath: q.category,
        ...s,
        lastAnsweredAt: lastAt.get(q.id) ?? null,
        mastered: isMastered(s),
        noteCount: notes.get(q.id)?.length ?? 0,
      };
    })
    .sort(
      (a, b) =>
        a.categoryPath.localeCompare(b.categoryPath) ||
        a.id.localeCompare(b.id),
    );
}

/** カテゴリ別の正答率。親カテゴリには配下の回答をすべて含める。木の順(深さ優先)で返す。 */
export function getCategoryAccuracy(
  questions: Question[],
  logs: AnswerLog[],
): CategoryAccuracyRow[] {
  const stats = computeStats(logs);

  return flattenCategoryTree(buildCategoryTree(questions)).map((node) => {
    let questionCount = 0;
    let attempts = 0;
    let correct = 0;
    for (const q of questions) {
      if (!isInCategory(q.category, node.path)) continue;
      questionCount += 1;
      const s = stats.get(q.id);
      if (s) {
        attempts += s.attempts;
        correct += s.correct;
      }
    }
    return {
      path: node.path,
      name: node.name,
      depth: node.depth,
      questionCount,
      attempts,
      correct,
      accuracy: attempts > 0 ? correct / attempts : null,
    };
  });
}
