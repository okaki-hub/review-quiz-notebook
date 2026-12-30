import fs from "node:fs/promises";
import path from "node:path";

// 同じファイルへの更新を1つずつ順番に行う(同時に書いて内容が消えるのを防ぐ)
const queues = new Map<string, Promise<unknown>>();

/** JSON ファイルを読む。存在しなければ fallback を返す。壊れていればエラー。 */
export async function readJson<T>(file: string, fallback: T): Promise<T> {
  let text: string;
  try {
    text = await fs.readFile(file, "utf-8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw e;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`JSON として読めません: ${file}`);
  }
}

/**
 * JSON ファイルを「読む → 変更する → 書く」で更新する。
 * 一時ファイルに書いてから置き換えるので、途中で止まってもファイルが壊れない。
 */
export function updateJson<T>(
  file: string,
  fallback: T,
  update: (current: T) => T,
): Promise<T> {
  const run = async () => {
    const next = update(await readJson(file, fallback));
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(next, null, 2) + "\n", "utf-8");
    await fs.rename(tmp, file);
    return next;
  };
  const result = (queues.get(file) ?? Promise.resolve()).then(run, run);
  const tail = result.catch(() => undefined);
  queues.set(file, tail);
  // 他に待っている更新がなければ、記録を消す
  tail.then(() => {
    if (queues.get(file) === tail) queues.delete(file);
  });
  return result;
}
