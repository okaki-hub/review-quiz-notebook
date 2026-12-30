import type { QuestionType } from "./question";

export type GradableQuestion = {
  type: QuestionType;
  choices?: string[] | null;
  answers: string[];
};

/**
 * 文字入力の比較用に、全角半角の統一(NFKC。半角カナも全角になる)・小文字化・
 * 空白の除去(前後も途中も)・カタカナからひらがなへの変換を行う。
 */
export function normalizeText(s: string): string {
  return (
    s
      .normalize("NFKC")
      .toLowerCase()
      .replace(/\s+/g, "")
      // ァ〜ヶ と ヽヾ は、0x60 引くと対応するひらがなになる
      .replace(/[ァ-ヶヽヾ]/g, (c) =>
        String.fromCharCode(c.charCodeAt(0) - 0x60),
      )
  );
}

/**
 * 採点する。userAnswers は、選択式なら選んだ選択肢の文字列、文字入力なら入力文字列(1件)。
 * - single: 正解の選択肢を1つだけ選んでいれば正解
 * - multiple: 正解と完全一致(順不同・重複なし)のときのみ正解。部分点なし
 * - text: 許容する正解のどれかと(正規化後に)一致すれば正解
 */
export function gradeAnswer(
  question: GradableQuestion,
  userAnswers: string[],
): boolean {
  switch (question.type) {
    case "single":
      return userAnswers.length === 1 && userAnswers[0] === question.answers[0];
    case "multiple": {
      const selected = new Set(userAnswers);
      return (
        selected.size === userAnswers.length &&
        selected.size === question.answers.length &&
        question.answers.every((a) => selected.has(a))
      );
    }
    case "text": {
      if (userAnswers.length !== 1) return false;
      const input = normalizeText(userAnswers[0]);
      if (input === "") return false;
      return question.answers.some((a) => normalizeText(a) === input);
    }
  }
}
