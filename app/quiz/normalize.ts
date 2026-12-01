/** 出力の比較用：行末の空白と全体の前後の空白・改行をそろえる */
export const normalize = (s: string): string =>
  s
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[ \t]+$/g, ""))
    .join("\n")
    .trim();
