// 自宅の Wi-Fi 向けに、DEV_HOST で指定したアドレスだけで本番サーバーを起動する(先に npm run build が必要)。
// 全インターフェースで待ち受けないように、この PC に割り当てられた IP アドレス以外は受け付けない。
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { networkInterfaces } from "node:os";

function fail(...lines) {
  console.error(lines.join("\n"));
  process.exit(1);
}

const usage = "例: DEV_HOST=<PC の Wi-Fi のアドレス> npm run start:lan";
const host = process.env.DEV_HOST;
if (!host) {
  fail(
    "待ち受けるアドレスを DEV_HOST で指定してください(PC の Wi-Fi の IP アドレス)。",
    usage,
  );
}

const addresses = Object.values(networkInterfaces())
  .flat()
  .map((i) => i.address);
if (!addresses.includes(host)) {
  fail(
    `DEV_HOST=${host} は、この PC の IP アドレスではありません。`,
    "0.0.0.0 や :: (すべてのアドレス)と、ホスト名は指定できません。",
    usage,
  );
}

// 引数の -H は DEV_HOST の指定より優先されてしまうので、受け付けない
const args = process.argv.slice(2);
if (args.some((a) => a.startsWith("-H") || a.startsWith("--hostname"))) {
  fail("アドレスは -H ではなく DEV_HOST で指定してください。", usage);
}

console.log(
  `${host} だけで待ち受けます。同じネットワークの人は誰でも開けるので、共有 Wi-Fi では使わないでください。`,
);

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const child = spawn(process.execPath, [next, "start", "-H", host, ...args], {
  stdio: "inherit",
});
child.on("exit", (code) => process.exit(code ?? 0));
