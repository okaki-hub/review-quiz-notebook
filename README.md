# review-quiz-notebook

自分で作った問題を繰り返し解いて復習する、1人用のクイズ Web アプリ(Next.js)です。画面とドキュメントは日本語です。

> [!WARNING]
> このアプリには**認証がありません**。開ける人は誰でも、問題を見て、回答やメモを書き込めます。インターネットに公開しないでください(ポート開放、公開トンネル、外部ホスティングへのデプロイなど)。

## できること

- 選択式・複数選択式・文字入力の3形式で出題し、回答するとすぐ解説を表示
- 問題は JSON ファイルで管理(データベース不要)。フォルダを分けて問題集を切り替え
- 回答履歴を記録し、未出題や苦手な問題を優先。「間違えた問題のみ」も選べる
- わからなかったところを問題ごとにメモ
- 問題別・カテゴリ別の正答率を表示

## セットアップ

Node.js 20.19 以上の 20 系、22.13 以上の 22 系、または 24 以上が必要です。このリポジトリを clone して、そのフォルダで実行します。

```bash
npm install
npm run dev     # http://localhost:3000
```

起動すると、付属のサンプル(`quizzes/sample/`)を試せます。

`npm run dev` と `npm start` は `127.0.0.1` だけで待ち受けるので、この PC からしか開けません。ほかの端末から使うときは、[スマホから使う](#スマホから使う任意)を参照してください。

普段使いには本番ビルドが速くて便利です。

```bash
npm run build
npm start
```

## スマホから使う(任意)

PC でサーバーを起動し、スマホのブラウザで開きます。問題・回答履歴・メモは PC 側に保存されるので、使う間は PC を起動しておく必要があります。

### Tailscale を使う

PC とスマホの両方に [Tailscale](https://tailscale.com/) を入れて同じアカウントでログインし、次を実行します。

```bash
npm run build
npm run start:tailscale
```

表示されたアドレス(`http://100.x.y.z:3000`)をスマホで開きます。PC の Tailscale アドレスだけで待ち受けるので、家の Wi-Fi や `localhost` からは開けません。

- ポートを変える: `npm run start:tailscale -- -p 3100`
- 開発サーバーで使う: `npm run dev:tailscale`
- アドレスを取得できないときは、`DEV_HOST=<アドレス> npm run start:tailscale` で指定できます。

### 自宅の Wi-Fi で使う

PC の Wi-Fi のアドレスを指定します。

```bash
npm run build
DEV_HOST=<PC の Wi-Fi のアドレス> npm run start:tailscale
```

表示されたアドレス(`http://<PC の Wi-Fi のアドレス>:3000`)をスマホで開きます。このコマンドは、Tailscale がなくても使えます。

同じ Wi-Fi にいる人は誰でも開けて、通信も暗号化されません。共有 Wi-Fi では使わないでください。

## コマンド

| コマンド                  | 内容                                                    |
| ------------------------- | ------------------------------------------------------- |
| `npm run dev`             | 開発サーバー起動(この PC 専用)                          |
| `npm run dev:tailscale`   | Tailscale のアドレスだけで待ち受ける開発サーバー起動    |
| `npm start`               | 本番サーバー起動(この PC 専用、要 build)                |
| `npm run build`           | 本番ビルド                                              |
| `npm run start:tailscale` | 本番サーバーを Tailscale のアドレスだけで起動(要 build) |
| `npm test`                | テスト実行 (Vitest)                                     |
| `npm run lint`            | ESLint                                                  |
| `npm run typecheck`       | 型チェック                                              |
| `npm run format`          | Prettier で整形                                         |
| `npm run check:quizzes`   | 問題集フォルダの全問題を検証(形式の誤りを探す)          |

## 問題集フォルダ

大きなカテゴリごとにフォルダを分け、フォルダごとに問題・回答履歴・メモを管理します。アプリは「問題集フォルダ」の直下にあるフォルダを一覧にして、選んだフォルダの問題を出題します。

```
quizzes/                    ← 問題集フォルダ(既定。QUIZ_LIBRARY_DIR で変更)
  tech-frontend/            ← フォルダ名が URL になる(英数字・-・_ のみ)
    folder.json             ← 表示名と説明
    questions/
      React.json            ← 問題の配列(ファイルはカテゴリごとなど、自由に分けてよい)
      JavaScript.json
    history.json            ← 回答履歴(アプリが自動で作る)
    memos.json              ← わからなかったところのメモ(アプリが自動で作る)
```

- 付属の `quizzes/sample/` は試すためのサンプルです。
- 別の場所のフォルダを読み込むには、環境変数 `QUIZ_LIBRARY_DIR` に問題集フォルダのパスを指定します(`.env.local` に `QUIZ_LIBRARY_DIR=/path/to/quizzes` と書くと毎回指定せずに済みます)。
- `quizzes/` の中は、`sample/` 以外を git に含めません(`.gitignore`)。`history.json` と `memos.json` も同様です。自分の問題は公開されませんが、バックアップは別に取ってください。端末間で進捗を持ち運ぶときは、フォルダごとコピーしてください。
- 問題を足すときは、`questions/` にファイルを追加(または既存ファイルに追記)するだけです。DB への登録は要りません。画面を開き直すと反映されます。
- 形式を確認するには `npm run check:quizzes`(CI でも実行します)。読み込めなかったフォルダは、一覧画面にもエラーが表示されます。
- 問題の `id` はフォルダ内で一意にします。`id` を変えると、別の問題として履歴が分かれます。

`folder.json`:

```json
{
  "name": "Web 開発",
  "description": "React・JavaScript・TypeScript"
}
```

## 画面

| URL                   | 内容                                        |
| --------------------- | ------------------------------------------- |
| `/`                   | 問題集フォルダの一覧(問題数・習得済みの数)  |
| `/f/<フォルダ>`       | 出題の設定(カテゴリ・出題数 5/10問・モード) |
| `/f/<フォルダ>/quiz`  | 出題・回答(回答後すぐ解説)→ 結果・解説      |
| `/f/<フォルダ>/stats` | 成績一覧(問題別、カテゴリ別の正答率)        |

## 問題JSONの形式

配列で記述します。

```json
{
  "id": "tech-0001",
  "category": "Tech/Frontend/React",
  "type": "single",
  "question": "問題文",
  "choices": ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
  "answers": ["選択肢B"],
  "explanation": "解説"
}
```

- `id`: 必須・フォルダ内で一意。
- `category`: `/` で階層を区切って書きます(例: `Tech/Frontend/React`)。画面のカテゴリ選択は、問題の `category` から自動で作られます。親カテゴリを選ぶと配下の問題すべてが対象になります(1問は1カテゴリに属します)。
- `type`: `single`(選択式) / `multiple`(複数選択式) / `text`(文字入力)
- `choices`: `single` / `multiple` で必須(2件以上)。`text` では指定しません。
- `answers`: `single` / `multiple` は `choices` の中の文字列(`single` は1件、`multiple` は完全一致で正解)。`text` は許容する正解を複数記載できます。
- 不正な問題が1件でもあるフォルダは、読み込めずエラーになります(ファイル名と番号を表示)。

## 仕様

- 1回の出題は5問 or 10問、カテゴリ絞り込み(階層は自由に追加可能)、「間違えた問題のみ」モードあり
- 優先度は「出題数 − 間違えた数」の小さい順(未出題が最優先、同点はランダム)
- 5回以上回答かつ正解率80%超の問題は出題しない(全モード共通)
