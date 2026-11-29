// 「学ぶ」コーナーのコンテンツ型定義。
// 各言語のデータは app/learn/<lang>.json にこの形で入っている。

export type Lesson = {
  /** レッスンの見出し（例: "Hello World：文字を表示する"） */
  title: string;
  /** 平易な日本語の説明（段落ごとの配列） */
  body: string[];
  /** そのまま実行できるサンプルコード */
  code: string;
  /** 実行時に必要な標準入力の例（不要なら省略） */
  stdin?: string;
  /** 実行すると表示されるはずの出力（目安） */
  output?: string;
};

export type RefSection = {
  /** セクション見出し（例: "データ型"） */
  heading: string;
  /** [書き方, 意味・使い方] のペアの表 */
  rows: [string, string][];
};

export type LangLearn = {
  /** page.tsx の言語IDと一致させる（cpp / python / javascript / typescript / java / c / ruby / go / rust / vb） */
  id: string;
  /** 表示名（例: "C++"） */
  label: string;
  lessons: Lesson[];
  reference: RefSection[];
};
