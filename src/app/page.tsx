import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getLibraryDir, listFolders } from "@/lib/library";
import { computeStats, readHistory } from "@/lib/history";
import { isMastered } from "@/lib/quiz";

export default function Home() {
  return (
    <Suspense fallback={<p className="muted">読み込み中…</p>}>
      <FolderList />
    </Suspense>
  );
}

async function FolderList() {
  await connection(); // フォルダは実行時に読む(ビルド時に固定しない)
  const libraryDir = getLibraryDir();

  let result;
  try {
    result = await listFolders(libraryDir);
  } catch {
    return (
      <section className="card stack">
        <h1>問題集フォルダが見つかりません</h1>
        <p>
          次の場所を探しましたが、開けませんでした。
          <code>QUIZ_LIBRARY_DIR</code> で場所を指定できます。
        </p>
        <pre>
          <code>{libraryDir}</code>
        </pre>
      </section>
    );
  }

  const { folders, problems } = result;
  const rows = await Promise.all(
    folders.map(async (f) => {
      const stats = computeStats(await readHistory(f.dir));
      const mastered = f.questions.filter((q) =>
        isMastered(stats.get(q.id) ?? { attempts: 0, correct: 0, wrong: 0 }),
      ).length;
      return { folder: f, mastered };
    }),
  );

  return (
    <div className="stack">
      <h1>問題集フォルダ</h1>

      {rows.length === 0 && problems.length === 0 && (
        <section className="card stack">
          <p>
            フォルダがまだありません。次の場所に、<code>folder.json</code> と{" "}
            <code>questions/</code> を持つフォルダを置いてください。
          </p>
          <pre>
            <code>{libraryDir}</code>
          </pre>
        </section>
      )}

      <ul className="list stack">
        {rows.map(({ folder, mastered }) => (
          <li key={folder.id} className="card card-link stack">
            <h2>
              <Link href={`/f/${folder.id}`}>{folder.name}</Link>
            </h2>
            {folder.description && <p>{folder.description}</p>}
            <p className="muted">
              {folder.questions.length}問 ・ 習得済み {mastered}問
            </p>
          </li>
        ))}
      </ul>

      {problems.length > 0 && (
        <section className="card stack">
          <h2>読み込めなかったフォルダ</h2>
          {problems.map((p) => (
            <div key={p.id} className="stack">
              <strong>{p.id}</strong>
              <pre role="alert" className="error">
                <code>{p.message}</code>
              </pre>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
