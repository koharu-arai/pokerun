// 名前付き保存（保存ページ）のデータ管理。
// 言語別の自動保存（pokerun:code:<lang> 等）とは別枠で、
// pokerun:saved:v1 にフォルダと保存アイテムをまとめて保持する。

export type SavedFolder = {
  id: string;
  name: string;
  createdAt: number;
};

export type SavedItem = {
  id: string;
  name: string;
  langId: string;
  code: string;
  stdin: string;
  /** 所属フォルダの id。null は「未分類」 */
  folderId: string | null;
  updatedAt: number;
};

export type SavedStore = {
  folders: SavedFolder[];
  items: SavedItem[];
};

const STORAGE_KEY = "pokerun:saved:v1";

export function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadStore(): SavedStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { folders: [], items: [] };
    const parsed = JSON.parse(raw) as Partial<SavedStore>;
    return {
      folders: Array.isArray(parsed.folders) ? parsed.folders : [],
      items: Array.isArray(parsed.items) ? parsed.items : [],
    };
  } catch {
    return { folders: [], items: [] };
  }
}

export function saveStore(store: SavedStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // 保存に失敗しても画面の表示は続行する
  }
}
