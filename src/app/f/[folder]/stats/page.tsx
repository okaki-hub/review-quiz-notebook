import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { submitNote } from "@/app/actions";
import NoteBox from "@/app/NoteBox";
import { getFolder } from "@/lib/currentFolder";
import { readHistory } from "@/lib/history";
import { isValidFolderId } from "@/lib/library";
import { getNotesByQuestion } from "@/lib/notes";
import { getCategoryAccuracy, getQuestionStatsList } from "@/lib/stats";

export default function StatsPage({ params }: PageProps<"/f/[folder]/stats">) {
  return (
    <Suspense fallback={<p className="muted">読み込み中…</p>}>
      <Stats params={params} />
    </Suspense>
  );
}

const percent = (v: number | null) =>
  v === null ? "-" : `${Math.round(v * 100)}%`;

async function Stats({
  params,
}: {
  params: PageProps<"/f/[folder]/stats">["params"];
}) {
  await connection();
  const { folder: id } = await params;
  if (!isValidFolderId(id)) notFound();

  let folder;
  try {
    folder = await getFolder(id);
  } catch {
    notFound();
  }
  const logs = await readHistory(folder.dir);
  const notes = await getNotesByQuestion(folder.dir);
  const categories = getCategoryAccuracy(folder.questions, logs);
  const questions = getQuestionStatsList(folder.questions, logs, notes);

  if (questions.length === 0) {
    return (
      <section className="card stack">
        <h1>成績({folder.name})</h1>
        <p>問題がまだありません。</p>
        <Link href={`/f/${folder.id}`} className="nav-link">
          ← 出題の設定へ
        </Link>
      </section>
    );
  }

  return (
    <div className="stack">
      <Link href={`/f/${folder.id}`} className="nav-link">
        ← {folder.name}
      </Link>
      <h1>成績({folder.name})</h1>

      <section className="card stack">
        <h2>カテゴリ別の正答率</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>カテゴリ</th>
                <th className="num">問題数</th>
                <th className="num">回答数</th>
                <th className="num">正答率</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.path}>
                  <td style={{ paddingLeft: `${10 + c.depth * 14}px` }}>
                    {c.name}
                  </td>
                  <td className="num">{c.questionCount}</td>
                  <td className="num">{c.attempts}</td>
                  <td className="num">{percent(c.accuracy)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card stack">
        <h2>問題別の成績</h2>
        <div className="table-wrap">
          <table className="record-table">
            <thead>
              <tr>
                <th>問題</th>
                <th className="num">出題数</th>
                <th className="num">正解数</th>
                <th className="num">誤答数</th>
                <th>最終回答日</th>
              </tr>
            </thead>
            <tbody>
              {questions.map((q) => (
                <tr key={q.id}>
                  <td>
                    <div>{q.question}</div>
                    <div className="muted">
                      {q.categoryPath} ・ {q.id}{" "}
                      {q.mastered && <span className="badge">習得済み</span>}
                    </div>
                    <details className="notes">
                      <summary>メモ({q.noteCount})</summary>
                      <NoteBox
                        questionId={q.id}
                        initialNotes={notes.get(q.id)}
                        addNote={submitNote.bind(null, folder.id)}
                      />
                    </details>
                  </td>
                  <td className="num" data-label="出題数">
                    {q.attempts}
                  </td>
                  <td className="num" data-label="正解数">
                    {q.correct}
                  </td>
                  <td className="num" data-label="誤答数">
                    {q.wrong}
                  </td>
                  <td data-label="最終回答日">
                    {q.lastAnsweredAt ? q.lastAnsweredAt.slice(0, 16) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
