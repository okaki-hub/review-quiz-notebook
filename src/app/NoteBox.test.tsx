import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import NoteBox from "./NoteBox";

const saved = {
  id: "n1",
  body: "用語がわからない",
  createdAt: "2026-10-29 10:00:00",
};

describe("NoteBox", () => {
  it("メモを書いて保存すると、一覧に追加され、入力欄が空になる", async () => {
    const addNote = vi.fn().mockResolvedValue(saved);
    render(<NoteBox questionId="a" addNote={addNote} />);

    await userEvent.type(
      screen.getByLabelText("わからなかったところのメモ"),
      "用語がわからない",
    );
    await userEvent.click(screen.getByRole("button", { name: "メモを保存" }));

    expect(addNote).toHaveBeenCalledWith("a", "用語がわからない");
    expect(await screen.findByText("用語がわからない")).toBeInTheDocument();
    expect(screen.getByLabelText("わからなかったところのメモ")).toHaveValue("");
  });

  it("空のままでは保存できない", () => {
    render(<NoteBox questionId="a" addNote={vi.fn()} />);
    expect(screen.getByRole("button", { name: "メモを保存" })).toBeDisabled();
  });

  it("既存のメモを表示する", () => {
    render(<NoteBox questionId="a" initialNotes={[saved]} addNote={vi.fn()} />);
    expect(screen.getByText("用語がわからない")).toBeInTheDocument();
  });

  it("保存に失敗したらエラーを出し、入力は残す", async () => {
    const addNote = vi.fn().mockRejectedValue(new Error("x"));
    render(<NoteBox questionId="a" addNote={addNote} />);
    await userEvent.type(
      screen.getByLabelText("わからなかったところのメモ"),
      "メモ",
    );
    await userEvent.click(screen.getByRole("button", { name: "メモを保存" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByLabelText("わからなかったところのメモ")).toHaveValue(
      "メモ",
    );
  });
});
