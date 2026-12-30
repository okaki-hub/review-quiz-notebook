import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// globals を使わない設定のため、各テストの後に描画した画面を自分で片付ける
afterEach(() => cleanup());
