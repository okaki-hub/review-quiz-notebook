import { getLibraryDir, listFolders } from "../src/lib/library";

// 問題集フォルダ(既定は ./quizzes)の全フォルダを読み込み、形式の誤りを探す
async function main(): Promise<number> {
  const dir = getLibraryDir();
  const { folders, problems } = await listFolders(dir);
  for (const f of folders) {
    console.log(`OK  ${f.id}: ${f.questions.length}問 (${f.name})`);
  }
  for (const p of problems) {
    console.error(`NG  ${p.id}\n${p.message}`);
  }
  console.log(
    `${dir}: ${folders.length}フォルダ、読み込めないフォルダ ${problems.length}件`,
  );
  return problems.length > 0 ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);
