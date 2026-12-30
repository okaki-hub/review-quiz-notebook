import { isInCategory } from "./categories";
import { gradeAnswer } from "./grading";
import {
  computeStats,
  readHistory,
  recordAnswer,
  type AnswerLog,
  type Stats,
} from "./history";
import type { Folder } from "./library";
import type { Question, QuestionType } from "./question";

/** 習得済みとみなす条件: この回数以上回答し、正解率がこの割合を超える */
export const MASTERED_MIN_ATTEMPTS = 5;
export const MASTERED_ACCURACY_OVER = 0.8;

export type SelectOptions = {
  /** 出題数(5 or 10)。対象が足りなければある分だけ返す */
  count: number;
  /** 指定すると、そのカテゴリと配下のカテゴリの問題だけが対象("Tech/Frontend" など) */
  category?: string;
  /** "wrong": 誤答が1回以上ある問題だけ */
  mode?: "all" | "wrong";
  /** 0 以上 1 未満の乱数。テストで固定できるように外から渡せる */
  random?: () => number;
};

/** 画面に渡す問題。正解と解説は回答するまで含めない。 */
export type QuizQuestion = {
  id: string;
  type: QuestionType;
  question: string;
  choices: string[] | null;
  categoryPath: string;
};

export type AnswerResult = {
  isCorrect: boolean;
  correctAnswers: string[];
  explanation: string;
};

/** 5回以上回答し、正解率が80%を超えたら習得済み(ちょうど80%は含まない)。 */
export function isMastered(s: Stats): boolean {
  // 小数の誤差を避けるため、correct / attempts > 0.8 を整数で比較する
  return s.attempts >= MASTERED_MIN_ATTEMPTS && s.correct * 5 > s.attempts * 4;
}

const NO_STATS: Stats = { attempts: 0, correct: 0, wrong: 0 };

function shuffle<T>(list: T[], random: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 出題する問題を選ぶ。
 * 習得済みは除外し、「出題数 − 間違えた数」の小さい順(未出題が最優先)に並べる。同点はランダム。
 */
export function selectQuestions(
  questions: Question[],
  logs: AnswerLog[],
  options: SelectOptions,
): QuizQuestion[] {
  const { count, category, mode = "all", random = Math.random } = options;

  const stats = computeStats(logs);
  const statsOf = (id: string) => stats.get(id) ?? NO_STATS;

  const candidates = [...questions]
    .sort((a, b) => a.id.localeCompare(b.id))
    .filter((q) => category === undefined || isInCategory(q.category, category))
    .filter((q) => {
      const s = statsOf(q.id);
      if (isMastered(s)) return false;
      return mode === "wrong" ? s.wrong >= 1 : true;
    });

  // 先にシャッフルしてから安定ソートすることで、同点の並びだけがランダムになる
  const score = (id: string) => statsOf(id).attempts - statsOf(id).wrong;
  return shuffle(candidates, random)
    .sort((a, b) => score(a.id) - score(b.id))
    .slice(0, count)
    .map((q) => ({
      id: q.id,
      type: q.type,
      question: q.question,
      choices: q.choices ?? null,
      categoryPath: q.category,
    }));
}

/** フォルダの回答履歴を読んで、出題する問題を選ぶ。 */
export async function selectFolderQuestions(
  folder: Folder,
  options: SelectOptions,
): Promise<QuizQuestion[]> {
  return selectQuestions(
    folder.questions,
    await readHistory(folder.dir),
    options,
  );
}

/** 採点して回答履歴(正誤と回答日時)を history.json に記録し、結果を返す。 */
export async function answerQuestion(
  folder: Pick<Folder, "dir" | "questions">,
  questionId: string,
  userAnswers: string[],
): Promise<AnswerResult> {
  const q = folder.questions.find((x) => x.id === questionId);
  if (!q) throw new Error(`問題が見つかりません: ${questionId}`);

  const isCorrect = gradeAnswer(
    { type: q.type, choices: q.choices ?? null, answers: q.answers },
    userAnswers,
  );
  await recordAnswer(folder.dir, questionId, isCorrect);

  return {
    isCorrect,
    correctAnswers: q.answers,
    explanation: q.explanation ?? "",
  };
}
