import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { QuizQuestion } from "@/lib/quiz";
import QuizRunner from "./QuizRunner";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const question = (id: string): QuizQuestion => ({
  id,
  type: "single",
  question: `問題 ${id}`,
  choices: ["A", "B"],
  categoryPath: "Tech",
});

// jsdom には scrollIntoView がないので、呼ばれた要素を記録する
const scrolled: string[] = [];
Element.prototype.scrollIntoView = function () {
  scrolled.push(this.textContent ?? "");
};
afterEach(() => {
  scrolled.length = 0;
});

describe("QuizRunner のスクロール(スマホ向け)", () => {
  it("回答後は解説へ、「次へ」のあとは次の問題の先頭へ移動する", async () => {
    render(
      <QuizRunner
        questions={[question("1"), question("2")]}
        submit={vi.fn().mockResolvedValue({
          isCorrect: true,
          correctAnswers: ["A"],
          explanation: "解説文",
        })}
        addNote={vi.fn()}
      />,
    );
    expect(scrolled).toEqual([]);

    await userEvent.click(screen.getByLabelText("A"));
    await userEvent.click(screen.getByRole("button", { name: "回答する" }));
    await screen.findByText("正解!");
    expect(scrolled).toEqual(["正解!解説文"]);

    await userEvent.click(screen.getByRole("button", { name: "次へ" }));
    expect(scrolled.at(-1)).toContain("2 / 2 問目");
  });
});
