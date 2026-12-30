import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getFolder } from "@/lib/currentFolder";
import { readHistory } from "@/lib/history";
import { isValidFolderId } from "@/lib/library";
import { getCategoryAccuracy } from "@/lib/stats";

export default function FolderPage({ params }: PageProps<"/f/[folder]">) {
  return (
    <Suspense fallback={<p className="muted">読み込み中…</p>}>
      <StartForm params={params} />
    </Suspense>
  );
}

async function StartForm({
  params,
}: {
  params: PageProps<"/f/[folder]">["params"];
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
  const total = folder.questions.length;

  if (total === 0) {
    return (
      <section className="card stack">
        <h1>{folder.name}</h1>
        <p>
          問題がまだありません。<code>questions/</code> に問題の JSON
          を追加してください。
        </p>
        <Link href="/" className="nav-link">
          フォルダ一覧へ
        </Link>
      </section>
    );
  }

  const categories = getCategoryAccuracy(
    folder.questions,
    await readHistory(folder.dir),
  );

  return (
    <form action={`/f/${folder.id}/quiz`} className="card stack">
      <div className="row">
        <Link href="/" className="nav-link">
          ← フォルダ一覧
        </Link>
        <Link href={`/f/${folder.id}/stats`} className="nav-link">
          成績
        </Link>
      </div>
      <h1>{folder.name}</h1>
      {folder.description && <p className="muted">{folder.description}</p>}

      <label className="field">
        <span>カテゴリ</span>
        <select name="category" defaultValue="">
          <option value="">すべて({total}問)</option>
          {categories.map((c) => (
            <option key={c.path} value={c.path}>
              {"　".repeat(c.depth)}
              {c.name}({c.questionCount}問)
            </option>
          ))}
        </select>
      </label>

      <fieldset className="field">
        <legend>出題数</legend>
        <div className="options">
          <label>
            <input type="radio" name="count" value="5" defaultChecked /> 5問
          </label>
          <label>
            <input type="radio" name="count" value="10" /> 10問
          </label>
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>モード</legend>
        <div className="options">
          <label>
            <input type="radio" name="mode" value="all" defaultChecked /> すべて
          </label>
          <label>
            <input type="radio" name="mode" value="wrong" /> 間違えた問題のみ
          </label>
        </div>
      </fieldset>

      <button type="submit" className="button">
        開始する
      </button>
    </form>
  );
}
