"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import NoteBox, { type AddNote } from "@/app/NoteBox";
import type { AnswerResult, QuizQuestion } from "@/lib/quiz";

type Submit = (questionId: string, answers: string[]) => Promise<AnswerResult>;

type Record = {
  question: QuizQuestion;
  userAnswers: string[];
  result: AnswerResult;
};

const TYPE_LABEL = {
  single: "選択式",
  multiple: "複数選択式",
  text: "文字入力",
} as const;

export default function QuizRunner({
  questions,
  submit,
  addNote,
  homeHref = "/",
}: {
  questions: QuizQuestion[];
  submit: Submit;
  addNote: AddNote;
  /** 「ホームへ」の移動先 */
  homeHref?: string;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [records, setRecords] = useState<Record[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const topRef = useRef<HTMLParagraphElement & HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  // スマホでは下までスクロールして「次へ」を押すので、次の問題(と結果)は先頭から見せる
  useEffect(() => {
    if (index > 0) topRef.current?.scrollIntoView?.({ block: "start" });
  }, [index]);

  // 回答ボタンより下に出る正誤と解説が、画面の外に隠れないようにする
  useEffect(() => {
    if (result) feedbackRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [result]);

  if (index >= questions.length) {
    return (
      <Summary
        records={records}
        onRetry={() => router.refresh()}
        homeHref={homeHref}
        topRef={topRef}
      />
    );
  }

  const question = questions[index];
  const answered = result !== null;
  const userAnswers = question.type === "text" ? [text] : selected;
  const canSubmit =
    !answered && !busy && userAnswers.some((a) => a.trim() !== "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const r = await submit(question.id, userAnswers);
      setResult(r);
      setRecords((prev) => [...prev, { question, userAnswers, result: r }]);
    } catch {
      setError("回答の送信に失敗しました。もう一度お試しください。");
    } finally {
      setBusy(false);
    }
  }

  function handleNext() {
    setIndex(index + 1);
    setSelected([]);
    setText("");
    setResult(null);
    setError(null);
  }

  const toggle = (choice: string) =>
    setSelected((prev) =>
      question.type === "single"
        ? [choice]
        : prev.includes(choice)
          ? prev.filter((c) => c !== choice)
          : [...prev, choice],
    );

  return (
    <form onSubmit={handleSubmit} className="card stack">
      <p ref={topRef} className="muted scroll-top">
        {index + 1} / {questions.length} 問目 ・ {question.categoryPath} ・{" "}
        {TYPE_LABEL[question.type]}
      </p>
      <fieldset className="stack" disabled={answered || busy}>
        <legend className="question">{question.question}</legend>

        {question.type === "text" ? (
          <input
            className="input"
            type="text"
            aria-label="答え"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
          />
        ) : (
          question.choices?.map((choice) => (
            <label key={choice} className="choice">
              <input
                type={question.type === "single" ? "radio" : "checkbox"}
                name="choice"
                checked={selected.includes(choice)}
                onChange={() => toggle(choice)}
              />
              <span>{choice}</span>
            </label>
          ))
        )}
      </fieldset>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      {result ? (
        <>
          <Feedback result={result} ref={feedbackRef} />
          {/* 問題が変わるたびに入力欄を空に戻すため、key に問題 id を使う */}
          <NoteBox
            key={question.id}
            questionId={question.id}
            addNote={addNote}
          />
          <button type="button" className="button" onClick={handleNext}>
            {index + 1 < questions.length ? "次へ" : "結果を見る"}
          </button>
        </>
      ) : (
        <button type="submit" className="button" disabled={!canSubmit}>
          {busy ? "送信中…" : "回答する"}
        </button>
      )}
    </form>
  );
}

function Feedback({
  result,
  ref,
}: {
  result: AnswerResult;
  ref: React.Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={ref}
      role="status"
      className={result.isCorrect ? "feedback ok" : "feedback ng"}
    >
      <p className="feedback-title">{result.isCorrect ? "正解!" : "不正解"}</p>
      {!result.isCorrect && <p>正解: {result.correctAnswers.join(" / ")}</p>}
      {result.explanation && <p>{result.explanation}</p>}
    </div>
  );
}

function Summary({
  records,
  onRetry,
  homeHref,
  topRef,
}: {
  records: Record[];
  onRetry: () => void;
  homeHref: string;
  topRef: React.Ref<HTMLHeadingElement>;
}) {
  const correct = records.filter((r) => r.result.isCorrect).length;

  return (
    <div className="stack">
      <section className="card stack">
        <h2 ref={topRef} className="scroll-top">
          結果
        </h2>
        <p className="score">
          {correct} / {records.length} 問正解
        </p>
        <div className="row">
          <button type="button" className="button" onClick={onRetry}>
            もう一度(同じ条件)
          </button>
          <Link href={homeHref} className="button secondary">
            戻る
          </Link>
        </div>
      </section>

      <ol className="stack list">
        {records.map(({ question, userAnswers, result }) => (
          <li key={question.id} className="card stack">
            <p className="muted">{question.categoryPath}</p>
            <p className="question">{question.question}</p>
            <p>
              あなたの答え: {userAnswers.join(" / ")}{" "}
              <strong className={result.isCorrect ? "ok-text" : "ng-text"}>
                {result.isCorrect ? "○ 正解" : "× 不正解"}
              </strong>
            </p>
            {!result.isCorrect && (
              <p>正解: {result.correctAnswers.join(" / ")}</p>
            )}
            {result.explanation && (
              <p className="muted">{result.explanation}</p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
