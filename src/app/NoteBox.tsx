"use client";

import { useState } from "react";
import type { Note } from "@/lib/notes";

export type AddNote = (questionId: string, body: string) => Promise<Note>;

/** 「わからなかったところ」のメモ欄。書いたメモは新しい順に並ぶ。 */
export default function NoteBox({
  questionId,
  initialNotes = [],
  addNote,
}: {
  questionId: string;
  initialNotes?: Note[];
  addNote: AddNote;
}) {
  const [notes, setNotes] = useState(initialNotes);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd() {
    if (busy || body.trim() === "") return;
    setBusy(true);
    setError(null);
    try {
      const note = await addNote(questionId, body);
      setNotes((prev) => [note, ...prev]);
      setBody("");
    } catch {
      setError("メモの保存に失敗しました。もう一度お試しください。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack note-box">
      <label className="stack">
        <span className="muted">わからなかったところのメモ</span>
        <textarea
          className="input"
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="どこが、どのようにわからなかったか"
        />
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button
        type="button"
        className="button secondary"
        onClick={handleAdd}
        disabled={busy || body.trim() === ""}
      >
        {busy ? "保存中…" : "メモを保存"}
      </button>
      {notes.length > 0 && (
        <ul className="list stack" aria-label="保存したメモ">
          {notes.map((n) => (
            <li key={n.id}>
              <span className="muted">{n.createdAt.slice(0, 16)}</span>
              <div className="note-body">{n.body}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
