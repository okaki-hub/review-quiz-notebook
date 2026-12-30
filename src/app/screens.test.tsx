// 画面(ページ)を、一時フォルダの問題集を使って本物のロジックごと確かめる。
// Vitest は async の Server Component を直接描画できないので、
// <Suspense> の中身を先に実行してから描画する。
import fs from "node:fs/promises";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readHistory, type AnswerLog } from "@/lib/history";
import type { Question } from "@/lib/question";
import { logs, makeTempDir, q, removeDir } from "@/lib/testHelpers";
import FolderPage from "./f/[folder]/page";
import QuizPage from "./f/[folder]/quiz/page";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  notFound: () => {
    throw new Error("notFound");
  },
}));

let lib: string;
beforeEach(async () => {
  lib = await makeTempDir();
  vi.stubEnv("QUIZ_LIBRARY_DIR", lib);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await removeDir(lib);
});

async function writeFolder(questions: Question[], answers: AnswerLog[] = []) {
  const dir = path.join(lib, "f1");
  await fs.mkdir(path.join(dir, "questions"), { recursive: true });
  await fs.writeFile(path.join(dir, "folder.json"), '{"name":"テスト"}');
  await fs.writeFile(
    path.join(dir, "questions", "a.json"),
    JSON.stringify(questions),
  );
  await fs.writeFile(
    path.join(dir, "history.json"),
    JSON.stringify({ answers }),
  );
  return dir;
}

async function renderPage(page: ReactElement) {
  const child = (page.props as { children: ReactElement }).children;
  const Component = child.type as (props: unknown) => Promise<ReactElement>;
  render(await Component(child.props));
}

const params = Promise.resolve({ folder: "f1" });
const renderSettings = async () => renderPage(FolderPage({ params } as never));
const renderQuiz = async (query: Record<string, string> = {}) =>
  renderPage(
    QuizPage({ params, searchParams: Promise.resolve(query) } as never),
  );

/** 「開始する」を押して、次の画面に渡る条件を取り出す */
async function start() {
  let query: Record<string, string> = {};
  const button = screen.getByRole("button", { name: "開始する" });
  const form = button.closest("form")!;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    query = Object.fromEntries(new FormData(form)) as Record<string, string>;
  });
  await userEvent.click(button);
  return { action: form.getAttribute("action"), query };
}

const many = (n: number, category: string) =>
  Array.from({ length: n }, (_, i) => q(`${category}-${i}`, category));

describe("出題の設定画面", () => {
  it("何も変えずに開始すると、全カテゴリ・5問・すべて", async () => {
    await writeFolder([q("a", "Web/CSS")]);
    await renderSettings();

    expect(await start()).toEqual({
      action: "/f/f1/quiz",
      query: { category: "", count: "5", mode: "all" },
    });
  });

  it("カテゴリ・10問・間違えた問題のみを選んで開始できる", async () => {
    await writeFolder([q("a", "Web/CSS"), q("b", "英語")]);
    await renderSettings();

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "カテゴリ" }),
      "Web",
    );
    await userEvent.click(screen.getByRole("radio", { name: "10問" }));
    await userEvent.click(
      screen.getByRole("radio", { name: "間違えた問題のみ" }),
    );

    expect((await start()).query).toEqual({
      category: "Web",
      count: "10",
      mode: "wrong",
    });
  });

  it("カテゴリの区切りに空白があっても、配下の問題数を数える", async () => {
    await writeFolder([q("a", "Web / CSS")]);
    await renderSettings();

    expect(
      screen.getByRole("option", { name: /Web\(1問\)/ }),
    ).toBeInTheDocument();
  });
});

describe("出題画面", () => {
  it.each([
    [{}, 5],
    [{ count: "10" }, 10],
  ])("条件 %j なら %i 問出す", async (query, n) => {
    await writeFolder(many(12, "A"));
    await renderQuiz(query);

    expect(screen.getByText(`1 / ${n} 問目`, { exact: false })).toBeVisible();
  });

  it("選んだカテゴリと、その配下の問題だけを出す", async () => {
    await writeFolder([q("a", "Web/CSS"), q("b", "Webデザイン")]);
    await renderQuiz({ category: "Web" });

    expect(screen.getByText("問題a")).toBeInTheDocument();
    expect(screen.getByText("1 / 1 問目", { exact: false })).toBeVisible();
  });

  it("「間違えた問題のみ」は、誤答があって習得済みでない問題だけを出す", async () => {
    await writeFolder(
      [q("never"), q("weak"), q("done")],
      [...logs("weak", 1, 1), ...logs("done", 9, 1)],
    );
    await renderQuiz({ mode: "wrong" });

    expect(screen.getByText("問題weak")).toBeInTheDocument();
    expect(screen.getByText("1 / 1 問目", { exact: false })).toBeVisible();
  });

  it("出せる問題がなければ、その旨と設定画面への戻り道を表示する", async () => {
    await writeFolder([q("a")]);
    await renderQuiz({ mode: "wrong" });

    expect(
      screen.getByRole("heading", { name: "出題できる問題がありません" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "出題の設定へ戻る" }),
    ).toHaveAttribute("href", "/f/f1");
  });

  it("選んで回答すると、採点結果と解説が表示され、履歴に残る", async () => {
    const dir = await writeFolder([q("a")]);
    await renderQuiz();

    await userEvent.click(screen.getByRole("radio", { name: "y" }));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));

    const feedback = await screen.findByRole("status");
    expect(within(feedback).getByText("不正解")).toBeInTheDocument();
    expect(within(feedback).getByText("正解: x")).toBeInTheDocument();
    expect(within(feedback).getByText("解説a")).toBeInTheDocument();
    expect(await readHistory(dir)).toMatchObject([
      { questionId: "a", isCorrect: false },
    ]);
  });
});
