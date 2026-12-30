export const COUNT_CHOICES = [5, 10] as const;

export type QuizParams = {
  count: number;
  mode: "all" | "wrong";
  /** カテゴリのパス("Tech/Frontend" など)。未指定なら全体 */
  category: string | undefined;
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

const MAX_CATEGORY_LENGTH = 200;

/** URL のクエリ(利用者が書き換えられる値)を、安全な出題条件に直す。不正な値は既定値にする。 */
export function parseQuizParams(raw: RawParams): QuizParams {
  const count = Number(first(raw.count));
  const category = first(raw.category)?.trim();

  return {
    count: (COUNT_CHOICES as readonly number[]).includes(count)
      ? count
      : COUNT_CHOICES[0],
    mode: first(raw.mode) === "wrong" ? "wrong" : "all",
    // 問題の category との比較にだけ使うので、長さだけ制限する
    category:
      category && category.length <= MAX_CATEGORY_LENGTH ? category : undefined,
  };
}
