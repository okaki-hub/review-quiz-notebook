// Tailscale のアドレスだけで待ち受けるサーバーを起動する。
// --start を付けると本番モード(先に npm run build が必要)、付けなければ開発モード。
// Wi-Fi など他の窓口からは接続できない。別のアドレスを使うときは DEV_HOST で上書きできる。
import { execFileSync, spawn } from "node:child_process";

function getHost() {
  if (process.env.DEV_HOST) return process.env.DEV_HOST;
  // macOS の App Store 版などは、CLI がアプリの中にあって PATH に通っていない
  const commands = ["tailscale"];
  if (process.platform === "darwin") {
    commands.push("/Applications/Tailscale.app/Contents/MacOS/Tailscale");
  }
  for (const command of commands) {
    try {
      const ip = execFileSync(command, ["ip", "-4"], {
        encoding: "utf-8",
        // アプリ内のバイナリを、画面ではなく CLI として動かす
        env: { ...process.env, TAILSCALE_BE_CLI: "1" },
      })
        .trim()
        .split("\n")[0];
      if (ip) return ip;
    } catch {
      // 次の候補を試す
    }
  }
  return null;
}

const host = getHost();
if (!host) {
  console.error(
    [
      "Tailscale のアドレスを取得できませんでした。",
      "- Tailscale がインストールされ、ログイン済みか確認してください(tailscale status)",
      "- 別のアドレスを使う場合は、同じコマンドの前に DEV_HOST=<アドレス> を付ける",
    ].join("\n"),
  );
  process.exit(1);
}

// スマホのブラウザが開くアドレス = 待ち受けるアドレス。これを許可しないと画面のボタンが動かない
const env = {
  ...process.env,
  ALLOWED_DEV_ORIGINS: process.env.ALLOWED_DEV_ORIGINS ?? host,
};

console.log(
  `Tailscale のアドレス ${host} だけで待ち受けます(他のアドレスからは接続できません)`,
);

const args = process.argv.slice(2);
const command = args.includes("--start") ? "start" : "dev";

const child = spawn(
  "npx",
  ["next", command, "-H", host, ...args.filter((a) => a !== "--start")],
  {
    stdio: "inherit",
    env,
  },
);
child.on("exit", (code) => process.exit(code ?? 0));
