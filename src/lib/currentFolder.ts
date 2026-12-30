import { getLibraryDir, loadFolder, type Folder } from "./library";

/** 問題集フォルダの中から、フォルダ名で1つ読み込む。 */
export function getFolder(id: string): Promise<Folder> {
  return loadFolder(getLibraryDir(), id);
}
