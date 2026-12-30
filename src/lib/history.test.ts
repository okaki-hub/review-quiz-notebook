import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  computeStats,
  formatLocalTime,
  readHistory,
  recordAnswer,
} from "./history";
import { logs, makeTempDir, removeDir } from "./testHelpers";

let dir: string;
beforeEach(async () => {
  dir = await makeTempDir();
});
afterEach(() => removeDir(dir));

describe("formatLocalTime", () => {
  it("ローカル時間を YYYY-MM-DD HH:MM:SS にする", () => {
    expect(formatLocalTime(new Date(2026, 0, 2, 3, 4, 5))).toBe(
      "2026-01-02 03:04:05",
    );
  });
});

describe("recordAnswer / readHistory", () => {
  it("履歴がなければ空", async () => {
    expect(await readHistory(dir)).toEqual([]);
  });

  it("回答を history.json に追記する", async () => {
    await recordAnswer(dir, "a", true, new Date(2026, 9, 1, 9, 0, 0));
    await recordAnswer(dir, "a", false, new Date(2026, 9, 2, 9, 0, 0));

    expect(await readHistory(dir)).toEqual([
      { questionId: "a", isCorrect: true, answeredAt: "2026-10-01 09:00:00" },
      { questionId: "a", isCorrect: false, answeredAt: "2026-10-02 09:00:00" },
    ]);
    expect(
      JSON.parse(await fs.readFile(path.join(dir, "history.json"), "utf-8")),
    ).toHaveProperty("answers");
  });

  it("形式が違う history.json はエラーにする", async () => {
    await fs.writeFile(path.join(dir, "history.json"), "[]");
    await expect(readHistory(dir)).rejects.toThrow();
  });
});

describe("computeStats", () => {
  it("問題ごとに出題数・正解数・誤答数を数える", () => {
    const stats = computeStats([...logs("a", 3, 1), ...logs("b", 0, 2)]);
    expect(stats.get("a")).toEqual({ attempts: 4, correct: 3, wrong: 1 });
    expect(stats.get("b")).toEqual({ attempts: 2, correct: 0, wrong: 2 });
    expect(stats.get("c")).toBeUndefined();
  });
});
