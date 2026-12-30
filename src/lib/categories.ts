import {
  CATEGORY_SEPARATOR,
  parseCategoryPath,
  type Question,
} from "./question";

export type CategoryNode = {
  name: string;
  /** "Tech/Frontend/React" 形式のパス */
  path: string;
  depth: number;
  children: CategoryNode[];
};

/** 問題の category から、存在する階層だけの木を作る(名前順)。 */
export function buildCategoryTree(
  questions: Pick<Question, "category">[],
): CategoryNode[] {
  const roots: CategoryNode[] = [];
  for (const q of questions) {
    const names = parseCategoryPath(q.category);
    if (!names) continue;
    let level = roots;
    names.forEach((name, i) => {
      let node = level.find((n) => n.name === name);
      if (!node) {
        node = {
          name,
          path: names.slice(0, i + 1).join(CATEGORY_SEPARATOR),
          depth: i,
          children: [],
        };
        level.push(node);
      }
      level = node.children;
    });
  }
  const sort = (list: CategoryNode[]) => {
    list.sort((a, b) => a.name.localeCompare(b.name));
    list.forEach((n) => sort(n.children));
  };
  sort(roots);
  return roots;
}

/** 木を深さ優先(親が子より前)で平らにする。 */
export function flattenCategoryTree(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap((n) => [n, ...flattenCategoryTree(n.children)]);
}

/** 問題のカテゴリが、選んだカテゴリそのもの、またはその配下かどうか。 */
export function isInCategory(questionCategory: string, selected: string) {
  // カテゴリの木と同じく、区切りの前後の空白は無視して比べる
  const normalize = (s: string) =>
    parseCategoryPath(s)?.join(CATEGORY_SEPARATOR) ?? s;
  const category = normalize(questionCategory);
  const target = normalize(selected);
  return (
    category === target || category.startsWith(target + CATEGORY_SEPARATOR)
  );
}
