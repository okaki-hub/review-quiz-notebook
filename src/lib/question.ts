import { normalizeText } from "./grading";

export type QuestionType = "single" | "multiple" | "text";

export type Question = {
  id: string;
  /** "Tech/Frontend/React" のように "/" で階層を区切る */
  category: string;
  type: QuestionType;
  question: string;
  choices?: string[];
  answers: string[];
  explanation?: string;
};

export const CATEGORY_SEPARATOR = "/";

const TYPES: QuestionType[] = ["single", "multiple", "text"];

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string" && x !== "");

/** "Web/JavaScript" のようなパス文字列を階層ごとの名前に分ける。不正なら null。 */
export function parseCategoryPath(path: string): string[] | null {
  const parts = path.split(CATEGORY_SEPARATOR).map((p) => p.trim());
  return parts.length > 0 && parts.every((p) => p !== "") ? parts : null;
}

/** 1問分のJSONを検証する。問題があればエラーメッセージを返し、問題なければ null。 */
export function validateQuestion(q: unknown): string | null {
  if (typeof q !== "object" || q === null) return "オブジェクトではありません";
  const o = q as Record<string, unknown>;

  for (const key of ["id", "category", "question"] as const) {
    if (typeof o[key] !== "string" || o[key] === "") {
      return `${key} は空でない文字列が必要です`;
    }
  }
  if (parseCategoryPath(o.category as string) === null) {
    return 'category は "Web/JavaScript" のように、空でない名前を "/" で区切って指定してください';
  }
  if (!TYPES.includes(o.type as QuestionType)) {
    return `type は ${TYPES.join(" / ")} のいずれかです`;
  }
  if (!isStringArray(o.answers) || o.answers.length === 0) {
    return "answers は1件以上の文字列配列が必要です";
  }
  if (o.explanation !== undefined && typeof o.explanation !== "string") {
    return "explanation は文字列が必要です";
  }

  if (o.type === "text") {
    if (o.choices !== undefined) return "text 形式に choices は指定できません";
    if (o.answers.some((a) => normalizeText(a) === "")) {
      return "answers に空白だけの文字列は指定できません";
    }
    return null;
  }

  if (!isStringArray(o.choices) || o.choices.length < 2) {
    return "choices は2件以上の文字列配列が必要です";
  }
  if (new Set(o.choices).size !== o.choices.length) {
    return "choices に重複があります";
  }
  if (!o.answers.every((a) => (o.choices as string[]).includes(a))) {
    return "answers は choices の中から選んでください";
  }
  if (new Set(o.answers).size !== o.answers.length) {
    return "answers に重複があります";
  }
  if (o.type === "single" && o.answers.length !== 1) {
    return "single 形式の answers は1件だけです";
  }
  return null;
}
