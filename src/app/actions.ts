"use server";

import { getFolder } from "@/lib/currentFolder";
import { addNote, MAX_NOTE_LENGTH, type Note } from "@/lib/notes";
import { answerQuestion, type AnswerResult } from "@/lib/quiz";

const MAX_ANSWERS = 20;
const MAX_LENGTH = 500;

/** 回答を採点して記録する。Server Action は直接 POST もできるため、入力を検証する。 */
export async function submitAnswer(
  folderId: string,
  questionId: string,
  answers: string[],
): Promise<AnswerResult> {
  if (
    typeof folderId !== "string" ||
    typeof questionId !== "string" ||
    !Array.isArray(answers) ||
    answers.length > MAX_ANSWERS ||
    !answers.every((a) => typeof a === "string" && a.length <= MAX_LENGTH)
  ) {
    throw new Error("回答の形式が正しくありません");
  }
  return answerQuestion(await getFolder(folderId), questionId, answers);
}

/** わからなかったところのメモを保存する。直接 POST もできるため、入力を検証する。 */
export async function submitNote(
  folderId: string,
  questionId: string,
  body: string,
): Promise<Note> {
  if (
    typeof folderId !== "string" ||
    typeof questionId !== "string" ||
    typeof body !== "string" ||
    body.length > MAX_NOTE_LENGTH * 2
  ) {
    throw new Error("メモの形式が正しくありません");
  }
  return addNote(await getFolder(folderId), questionId, body);
}
