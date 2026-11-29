// 提出用ファイル書き出し（エクスポート）。
// ポケランで書いたコードを、サクラエディタで提出するときのような
// 「ソースファイル」としてスマホに保存するための仕組み。
// - 対応環境では Web Share API でファイル共有（iOS の共有シートから
//   「ファイルに保存」を選べる）
// - 使えない環境では Blob + a[download] のダウンロードにフォールバック
// 文字コードは UTF-8、内容はコードそのまま。

/** 言語ごとの標準ファイル名（提出時の初期値） */
export const LANG_DEFAULT_FILES: Record<string, string> = {
  cpp: "main.cpp",
  python: "main.py",
  javascript: "main.js",
  typescript: "main.ts",
  java: "Main.java",
  c: "main.c",
  ruby: "main.rb",
  go: "main.go",
  rust: "main.rs",
  vb: "main.vb",
};

/** 言語ごとの拡張子 */
export const LANG_EXTENSIONS: Record<string, string> = {
  cpp: ".cpp",
  python: ".py",
  javascript: ".js",
  typescript: ".ts",
  java: ".java",
  c: ".c",
  ruby: ".rb",
  go: ".go",
  rust: ".rs",
  vb: ".vb",
};

/**
 * ファイル名に使えない文字を除去・置換する。
 * Windows / macOS / iOS で問題になる文字（ \ / : * ? " < > | ）と
 * 制御文字を "_" に置換し、前後の空白・ドットを整える。
 */
export function sanitizeFileName(name: string): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|]/g, "_")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .replace(/^\.+/, "")
    .replace(/[. ]+$/, "");
  return cleaned.slice(0, 120);
}

/** 保存アイテム名から書き出し用ファイル名の初期値を作る（名前＋言語の拡張子） */
export function defaultFileNameForItem(itemName: string, langId: string): string {
  const ext = LANG_EXTENSIONS[langId] ?? ".txt";
  const base = sanitizeFileName(itemName) || "program";
  return base.toLowerCase().endsWith(ext.toLowerCase()) ? base : base + ext;
}

/** 拡張子が付いていなければ言語の拡張子を補う */
export function ensureExtension(fileName: string, langId: string): string {
  const ext = LANG_EXTENSIONS[langId];
  if (!ext) return fileName;
  return fileName.toLowerCase().endsWith(ext.toLowerCase())
    ? fileName
    : fileName + ext;
}

export type ExportResult = "shared" | "downloaded" | "cancelled" | "error";

/**
 * コードをファイルとして保存する。
 * まず Web Share API（ファイル共有）を試し、だめならダウンロードする。
 */
export async function exportCodeToFile(
  fileName: string,
  code: string
): Promise<ExportResult> {
  // Web Share API（ファイル共有）— iOS Safari 等
  try {
    const file = new File([code], fileName, {
      type: "text/plain;charset=utf-8",
    });
    const nav = navigator as Navigator & {
      canShare?: (data: { files: File[] }) => boolean;
    };
    if (
      typeof nav.share === "function" &&
      typeof nav.canShare === "function" &&
      nav.canShare({ files: [file] })
    ) {
      try {
        await nav.share({ files: [file] });
        return "shared";
      } catch (e) {
        // ユーザーが共有シートを閉じた場合はキャンセル扱い
        if (e instanceof DOMException && e.name === "AbortError") {
          return "cancelled";
        }
        // それ以外の失敗はダウンロードへフォールバック
      }
    }
  } catch {
    // File が作れない環境ではダウンロードへフォールバック
  }

  // フォールバック：Blob + a[download]
  try {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return "downloaded";
  } catch {
    return "error";
  }
}
