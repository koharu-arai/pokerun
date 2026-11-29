"use client";

import { useMemo, useState } from "react";
import {
  createId,
  loadStore,
  saveStore,
  type SavedItem,
  type SavedStore,
} from "./saved-store";
import ExportFileButton from "./ExportFileButton";
import { defaultFileNameForItem } from "./export-file";

export type CurrentCode = {
  langId: string;
  langLabel: string;
  code: string;
  stdin: string;
};

type Props = {
  current: CurrentCode;
  langLabel: (langId: string) => string;
  onClose: () => void;
  onLoad: (item: SavedItem) => void;
};

const UNCATEGORIZED = "";

export default function SavedPanel({ current, langLabel, onClose, onLoad }: Props) {
  const [store, setStore] = useState<SavedStore>(() => loadStore());
  const [saveName, setSaveName] = useState("");
  const [saveFolderId, setSaveFolderId] = useState<string>(UNCATEGORIZED);
  const [savedNotice, setSavedNotice] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const update = (next: SavedStore) => {
    setStore(next);
    saveStore(next);
  };

  // フォルダごとにアイテムをまとめる（未分類が先頭）
  const groups = useMemo(() => {
    const byFolder = new Map<string, SavedItem[]>();
    for (const item of store.items) {
      const key = item.folderId ?? UNCATEGORIZED;
      const arr = byFolder.get(key) ?? [];
      arr.push(item);
      byFolder.set(key, arr);
    }
    for (const arr of byFolder.values()) {
      arr.sort((a, b) => b.updatedAt - a.updatedAt);
    }
    const result: { folderId: string; name: string; items: SavedItem[] }[] = [
      {
        folderId: UNCATEGORIZED,
        name: "未分類",
        items: byFolder.get(UNCATEGORIZED) ?? [],
      },
      ...store.folders.map((f) => ({
        folderId: f.id,
        name: f.name,
        items: byFolder.get(f.id) ?? [],
      })),
    ];
    return result;
  }, [store]);

  const totalCount = store.items.length;

  const handleSaveCurrent = () => {
    const name = saveName.trim() || `${current.langLabel} のプログラム`;
    const item: SavedItem = {
      id: createId(),
      name,
      langId: current.langId,
      code: current.code,
      stdin: current.stdin,
      folderId: saveFolderId === UNCATEGORIZED ? null : saveFolderId,
      updatedAt: Date.now(),
    };
    update({ ...store, items: [...store.items, item] });
    setSaveName("");
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleCreateFolder = () => {
    const name = newFolderName.trim();
    if (!name) return;
    const folder = { id: createId(), name, createdAt: Date.now() };
    update({ ...store, folders: [...store.folders, folder] });
    setNewFolderName("");
  };

  const handleRenameFolder = (folderId: string) => {
    const name = renameText.trim();
    if (!name) return;
    update({
      ...store,
      folders: store.folders.map((f) =>
        f.id === folderId ? { ...f, name } : f
      ),
    });
    setRenamingId(null);
  };

  const handleDeleteFolder = (folderId: string) => {
    // フォルダを消しても中身は消さず「未分類」へ移す
    update({
      folders: store.folders.filter((f) => f.id !== folderId),
      items: store.items.map((it) =>
        it.folderId === folderId ? { ...it, folderId: null } : it
      ),
    });
    setConfirmDelete(null);
  };

  const handleDeleteItem = (itemId: string) => {
    update({ ...store, items: store.items.filter((it) => it.id !== itemId) });
    setConfirmDelete(null);
  };

  const handleMoveItem = (itemId: string, folderId: string) => {
    update({
      ...store,
      items: store.items.map((it) =>
        it.id === itemId
          ? {
              ...it,
              folderId: folderId === UNCATEGORIZED ? null : folderId,
              updatedAt: Date.now(),
            }
          : it
      ),
    });
  };

  return (
    <div className="learn-overlay" role="dialog" aria-label="保存ページ">
      <div className="learn-topbar">
        <button type="button" className="learn-back-btn" onClick={onClose}>
          ← もどる
        </button>
        <span className="learn-title">💾 保存</span>
      </div>

      <div className="learn-content">
        {/* 今のコードを保存 */}
        <article className="lesson-card">
          <h3>今のコードを保存する</h3>
          <p className="lesson-body">
            いまエディタで開いている {current.langLabel}{" "}
            のコードを、名前を付けて保存します。標準入力も一緒に保存されるので、
            開けばそのまま実行できます。
          </p>
          <label className="saved-field-label" htmlFor="save-name">
            名前
          </label>
          <input
            id="save-name"
            className="saved-input"
            type="text"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder={`${current.langLabel} のプログラム`}
            maxLength={60}
          />
          <label className="saved-field-label" htmlFor="save-folder">
            フォルダ
          </label>
          <select
            id="save-folder"
            className="saved-input"
            value={saveFolderId}
            onChange={(e) => setSaveFolderId(e.target.value)}
          >
            <option value={UNCATEGORIZED}>未分類</option>
            {store.folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <button type="button" className="try-btn" onClick={handleSaveCurrent}>
            💾 この内容で保存
          </button>
          {savedNotice && <p className="saved-notice">保存しました ✓</p>}
        </article>

        {/* フォルダを作る */}
        <article className="lesson-card">
          <h3>フォルダを作る</h3>
          <div className="saved-inline-row">
            <input
              className="saved-input"
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="フォルダ名（例：学校の課題）"
              maxLength={40}
            />
            <button
              type="button"
              className="saved-sub-btn"
              onClick={handleCreateFolder}
              disabled={!newFolderName.trim()}
            >
              作成
            </button>
          </div>
          <p className="hint-text">
            フォルダを削除しても、中のコードは消えずに「未分類」へ移ります。
          </p>
        </article>

        {/* 保存済み一覧 */}
        <h3 className="saved-list-title">保存済み（{totalCount}件）</h3>
        {totalCount === 0 && (
          <p className="hint-text">
            まだ保存されたコードがありません。上の「今のコードを保存する」から
            保存できます。
          </p>
        )}
        {groups.map((group) => {
          if (group.folderId === UNCATEGORIZED && group.items.length === 0) {
            return null;
          }
          const isFolder = group.folderId !== UNCATEGORIZED;
          const delKey = `folder:${group.folderId}`;
          return (
            <section key={group.folderId || "uncategorized"} className="saved-group">
              <div className="saved-group-head">
                <span className="saved-group-name">
                  {isFolder ? "📁" : "🗂"} {group.name}
                  <span className="saved-group-count">{group.items.length}件</span>
                </span>
                {isFolder && (
                  <span className="saved-group-actions">
                    {renamingId === group.folderId ? (
                      <>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => handleRenameFolder(group.folderId)}
                        >
                          保存
                        </button>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => setRenamingId(null)}
                        >
                          キャンセル
                        </button>
                      </>
                    ) : confirmDelete === delKey ? (
                      <>
                        <button
                          type="button"
                          className="mini-btn mini-btn-danger"
                          onClick={() => handleDeleteFolder(group.folderId)}
                        >
                          本当に削除
                        </button>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => setConfirmDelete(null)}
                        >
                          やめる
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => {
                            setRenamingId(group.folderId);
                            setRenameText(group.name);
                          }}
                        >
                          名前変更
                        </button>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => setConfirmDelete(delKey)}
                        >
                          削除
                        </button>
                      </>
                    )}
                  </span>
                )}
              </div>

              {renamingId === group.folderId && (
                <input
                  className="saved-input"
                  type="text"
                  value={renameText}
                  onChange={(e) => setRenameText(e.target.value)}
                  maxLength={40}
                  autoFocus
                />
              )}

              {group.items.length === 0 && (
                <p className="hint-text">このフォルダは空です。</p>
              )}
              {group.items.map((item) => {
                const itemDelKey = `item:${item.id}`;
                return (
                  <div key={item.id} className="saved-item">
                    <button
                      type="button"
                      className="saved-item-main"
                      onClick={() => onLoad(item)}
                    >
                      <span className="saved-item-name">{item.name}</span>
                      <span className="saved-item-meta">
                        <span className="saved-lang-badge">
                          {langLabel(item.langId)}
                        </span>
                        {new Date(item.updatedAt).toLocaleDateString("ja-JP")}
                        <span className="saved-item-open">タップで開く →</span>
                      </span>
                    </button>
                    <div className="saved-item-controls">
                      <select
                        className="saved-move-select"
                        aria-label="フォルダへ移動"
                        value={item.folderId ?? UNCATEGORIZED}
                        onChange={(e) => handleMoveItem(item.id, e.target.value)}
                      >
                        <option value={UNCATEGORIZED}>未分類</option>
                        {store.folders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                      {confirmDelete === itemDelKey ? (
                        <>
                          <button
                            type="button"
                            className="mini-btn mini-btn-danger"
                            onClick={() => handleDeleteItem(item.id)}
                          >
                            本当に削除
                          </button>
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => setConfirmDelete(null)}
                          >
                            やめる
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => setConfirmDelete(itemDelKey)}
                        >
                          削除
                        </button>
                      )}
                    </div>
                    <ExportFileButton
                      code={item.code}
                      langId={item.langId}
                      defaultFileName={defaultFileNameForItem(
                        item.name,
                        item.langId
                      )}
                      variant="mini"
                      label="📄 ファイル書き出し"
                    />
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
    </div>
  );
}
