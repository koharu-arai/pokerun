"use client";

import { useState } from "react";
import {
  ensureExtension,
  exportCodeToFile,
  sanitizeFileName,
} from "./export-file";

type Props = {
  /** 書き出すコード */
  code: string;
  /** 対象言語の id（拡張子の補完に使う） */
  langId: string;
  /** ファイル名欄の初期値 */
  defaultFileName: string;
  /** primary: コード画面用の大きめボタン / mini: 保存ページ用の小さめボタン */
  variant?: "primary" | "mini";
  /** ボタンのラベル */
  label?: string;
};

/**
 * 「📄 ファイルに保存」ボタン＋ファイル名編集パネル。
 * コードモードと保存ページで共通利用する。
 * 押すとファイル名を編集できる小さなパネルが開き、
 * 「この名前で保存」で共有シート／ダウンロードを実行する。
 */
export default function ExportFileButton({
  code,
  langId,
  defaultFileName,
  variant = "primary",
  label = "📄 ファイルに保存",
}: Props) {
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const openPanel = () => {
    setFileName(defaultFileName);
    setNotice(null);
    setOpen(true);
  };

  const handleExport = async () => {
    if (busy) return;
    setBusy(true);
    const cleaned = sanitizeFileName(fileName);
    const name = ensureExtension(cleaned || defaultFileName, langId);
    const result = await exportCodeToFile(name, code);
    setBusy(false);
    if (result === "cancelled") {
      // 共有シートを閉じただけなので何も表示しない
      setOpen(false);
      return;
    }
    if (result === "error") {
      setNotice("保存に失敗しました。もう一度お試しください。");
      return;
    }
    setNotice(
      result === "shared"
        ? "共有しました ✓"
        : "ファイルを保存しました ✓"
    );
    window.setTimeout(() => {
      setOpen(false);
      setNotice(null);
    }, 1800);
  };

  return (
    <div
      className={
        variant === "mini" ? "export-wrap export-wrap-mini" : "export-wrap"
      }
    >
      <button
        type="button"
        className={variant === "mini" ? "mini-btn" : "export-btn"}
        onClick={openPanel}
      >
        {label}
      </button>
      {open && (
        <div className="export-dialog">
          <span className="saved-field-label">ファイル名</span>
          <input
            className="saved-input"
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={120}
            aria-label="ファイル名"
          />
          <p className="hint-text">
            共有画面が出たら「ファイルに保存」を選ぶと、スマホの「ファイル」アプリに保存できます（文字コードは
            UTF-8）。
          </p>
          <div className="export-actions">
            <button
              type="button"
              className="saved-sub-btn"
              onClick={handleExport}
              disabled={busy}
            >
              この名前で保存
            </button>
            <button
              type="button"
              className="mini-btn"
              onClick={() => setOpen(false)}
            >
              キャンセル
            </button>
          </div>
          {notice && <p className="saved-notice">{notice}</p>}
        </div>
      )}
    </div>
  );
}
