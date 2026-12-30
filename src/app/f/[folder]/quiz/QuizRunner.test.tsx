import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AnswerResult, QuizQuestion } from "@/lib/quiz";
import QuizRunner from "./QuizRunner";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const single: QuizQuestion = {
  id: "s1",
  type: "single",
  question: "TCP/IP のトランスポート層はどれか",
  choices: ["IP", "TCP"],
  categoryPath: "IT/ネットワーク",
};
const multiple: QuizQuestion = {
  id: "m1",
  type: "multiple",
  question: "正規化で防ぐ異状をすべて選べ",
  choices: ["挿入異状", "更新異状", "参照異状"],
  categoryPath: "IT/データベース",
};
const text: QuizQuestion = {
  id: "t1",
  type: "text",
  question: "ERP の正式名称は?",
  choices: null,
  categoryPath: "IT/業務システム",
};

const ok: AnswerResult = {
  isCorrect: true,
  correctAnswers: ["TCP"],
  explanation: "TCP は第4層",
};
const ng: AnswerResult = {
  isCorrect: false,
  correctAnswers: ["TCP"],
  explanation: "TCP は第4層",
};

const addNote = vi.fn();
beforeEach(() => refresh.mockClear());

describe("QuizRunner", () => {
  it("回答前はメモ欄が出ず、回答後に出る", async () => {
    const submit = vi.fn().mockResolvedValue(ng);
    render(
      <QuizRunner questions={[single]} submit={submit} addNote={addNote} />,
    );
    expect(
      screen.queryByLabelText("わからなかったところのメモ"),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByLabelText("IP"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));
    expect(
      await screen.findByLabelText("わからなかったところのメモ"),
    ).toBeInTheDocument();
  });

  it("選択肢を選んで回答すると、正誤と解説が表示される", async () => {
    const submit = vi.fn().mockResolvedValue(ok);
    render(
      <QuizRunner questions={[single]} submit={submit} addNote={addNote} />,
    );

    await userEvent.click(screen.getByLabelText("TCP"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));

    expect(submit).toHaveBeenCalledWith("s1", ["TCP"]);
    expect(await screen.findByText("正解!")).toBeInTheDocument();
    expect(screen.getByText("TCP は第4層")).toBeInTheDocument();
  });

  it("不正解のときは正解を表示する", async () => {
    render(
      <QuizRunner
        questions={[single]}
        submit={vi.fn().mockResolvedValue(ng)}
        addNote={addNote}
      />,
    );

    await userEvent.click(screen.getByLabelText("IP"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));

    expect(await screen.findByText("不正解")).toBeInTheDocument();
    expect(screen.getByText("正解: TCP")).toBeInTheDocument();
  });

  it("何も選ばないうちは回答できない", () => {
    render(
      <QuizRunner questions={[single]} submit={vi.fn()} addNote={addNote} />,
    );
    expect(screen.getByRole("button", { name: "回答する" })).toBeDisabled();
  });

  it("複数選択式は複数のチェックをまとめて送る", async () => {
    const submit = vi.fn().mockResolvedValue(ok);
    render(
      <QuizRunner questions={[multiple]} submit={submit} addNote={addNote} />,
    );

    await userEvent.click(screen.getByLabelText("挿入異状"));
    await userEvent.click(screen.getByLabelText("更新異状"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));

    expect(submit).toHaveBeenCalledWith("m1", ["挿入異状", "更新異状"]);
  });

  it("複数選択式は、もう一度クリックするとチェックを外せる", async () => {
    const submit = vi.fn().mockResolvedValue(ok);
    render(
      <QuizRunner questions={[multiple]} submit={submit} addNote={addNote} />,
    );

    await userEvent.click(screen.getByLabelText("挿入異状"));
    await userEvent.click(screen.getByLabelText("更新異状"));
    await userEvent.click(screen.getByLabelText("挿入異状"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));

    expect(submit).toHaveBeenCalledWith("m1", ["更新異状"]);
  });

  it("選択式は、選び直すと後の1つだけを送る", async () => {
    const submit = vi.fn().mockResolvedValue(ok);
    render(
      <QuizRunner questions={[single]} submit={submit} addNote={addNote} />,
    );

    await userEvent.click(screen.getByLabelText("IP"));
    await userEvent.click(screen.getByLabelText("TCP"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));

    expect(submit).toHaveBeenCalledWith("s1", ["TCP"]);
  });

  it("文字入力式は入力した文字を送る", async () => {
    const submit = vi.fn().mockResolvedValue(ok);
    render(<QuizRunner questions={[text]} submit={submit} addNote={addNote} />);

    await userEvent.type(
      screen.getByLabelText("答え"),
      "Enterprise Resource Planning",
    );
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));

    expect(submit).toHaveBeenCalledWith("t1", ["Enterprise Resource Planning"]);
  });

  it("回答後は選択を変えられない", async () => {
    render(
      <QuizRunner
        questions={[single]}
        submit={vi.fn().mockResolvedValue(ok)}
        addNote={addNote}
      />,
    );

    await userEvent.click(screen.getByLabelText("TCP"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));
    await screen.findByText("正解!");

    expect(screen.getByLabelText("IP")).toBeDisabled();
  });

  it("送信に失敗したらエラーを表示し、もう一度回答できる", async () => {
    const submit = vi
      .fn()
      .mockRejectedValueOnce(new Error("x"))
      .mockResolvedValueOnce(ok);
    render(
      <QuizRunner questions={[single]} submit={submit} addNote={addNote} />,
    );

    await userEvent.click(screen.getByLabelText("TCP"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("失敗");

    await userEvent.click(screen.getByRole("button", { name: "回答する" }));
    expect(await screen.findByText("正解!")).toBeInTheDocument();
  });

  it("最後まで解くと、正解数と問題ごとの結果・解説が表示される", async () => {
    const submit = vi.fn().mockResolvedValueOnce(ok).mockResolvedValueOnce(ng);
    render(
      <QuizRunner
        questions={[single, multiple]}
        submit={submit}
        addNote={addNote}
      />,
    );

    await userEvent.click(screen.getByLabelText("TCP"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));
    await userEvent.click(await screen.findByRole("button", { name: "次へ" }));

    expect(
      screen.getByText("2 / 2 問目", { exact: false }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("参照異状"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "結果を見る" }),
    );

    expect(screen.getByText("1 / 2 問正解")).toBeInTheDocument();
    expect(screen.getByText("○ 正解")).toBeInTheDocument();
    expect(screen.getByText("× 不正解")).toBeInTheDocument();
    expect(
      screen.getByText("TCP/IP のトランスポート層はどれか"),
    ).toBeInTheDocument();
  });

  it("「もう一度」で画面を更新して新しい出題を取り直す", async () => {
    render(<QuizRunner questions={[]} submit={vi.fn()} addNote={addNote} />);
    await userEvent.click(screen.getByRole("button", { name: /もう一度/ }));
    expect(refresh).toHaveBeenCalled();
  });
});
