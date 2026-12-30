import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { submitAnswer, submitNote } from "@/app/actions";
import { getFolder } from "@/lib/currentFolder";
import { isValidFolderId } from "@/lib/library";
import { selectFolderQuestions } from "@/lib/quiz";
import { parseQuizParams } from "@/lib/quizParams";
import QuizRunner from "./QuizRunner";

export default function QuizPage({
  params,
  searchParams,
}: PageProps<"/f/[folder]/quiz">) {
  return (
    <Suspense fallback={<p className="muted">問題を選んでいます…</p>}>
      <Quiz params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Quiz({
  params,
  searchParams,
}: {
  params: PageProps<"/f/[folder]/quiz">["params"];
  searchParams: PageProps<"/f/[folder]/quiz">["searchParams"];
}) {
  await connection(); // 出題は毎回ランダムに選び直すので、実行時に処理する
  const { folder: id } = await params;
  if (!isValidFolderId(id)) notFound();

  let folder;
  try {
    folder = await getFolder(id);
  } catch {
    notFound();
  }
  const query = parseQuizParams(await searchParams);
  const questions = await selectFolderQuestions(folder, query);

  if (questions.length === 0) {
    return (
      <section className="card stack">
        <h1>出題できる問題がありません</h1>
        <p>
          {query.mode === "wrong"
            ? "間違えた問題がない(または、習得済みになった)ようです。"
            : "この条件に合う問題がない(または、すべて習得済みになった)ようです。"}
        </p>
        <Link href={`/f/${folder.id}`} className="button">
          出題の設定へ戻る
        </Link>
      </section>
    );
  }

  // key を毎回変えることで、「もう一度」で画面を更新したときに状態をリセットする。
  // 保存先のフォルダは bind で固定し、画面側からは問題 id と回答だけを送る
  return (
    <QuizRunner
      key={crypto.randomUUID()}
      questions={questions}
      submit={submitAnswer.bind(null, folder.id)}
      addNote={submitNote.bind(null, folder.id)}
      homeHref={`/f/${folder.id}`}
    />
  );
}
