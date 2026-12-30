import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "review-quiz-notebook",
  description: "自分で作った問題で復習するクイズアプリ",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja">
      <body>
        <header className="site-header">
          <nav>
            <Link href="/" className="brand">
              review-quiz-notebook
            </Link>
            <Link href="/">フォルダ一覧</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
