// アイコンPNGはバイナリのため、リポジトリには base64 テキストで保持し、
// ビルド前にこのスクリプトで PNG へ復元する。
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const jobs = [
  ["assets/icon-512.b64", "app/icon.png"],
  ["assets/icon-180.b64", "app/apple-icon.png"],
  ["assets/icon-192.b64", "public/icons/icon-192.png"],
  ["assets/icon-512.b64", "public/icons/icon-512.png"],
  ["assets/icon-192.b64", "public/icons/icon-64.png"],
];

for (const [src, dest] of jobs) {
  const b64 = readFileSync(join(root, src), "utf8").trim();
  const out = join(root, dest);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(b64, "base64"));
}
console.log("icons generated");
