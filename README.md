# ポケラン (PokeRun)

スマホで色んな言語のプログラミングを書いて、そのまま実行できる Web アプリです。

## 機能

- **コードモード**: C++ / Python / JavaScript / TypeScript / Java / C / Ruby / Go / Rust / Visual Basic のコードをシンタックスハイライト付きエディタで書いて実行。標準入力 (stdin) 対応、出力はコンソール風画面に表示。
- **フォームモード**: ボタン・ラベル・テキストボックスをドラッグで配置する簡易フォームデザイナ。プロパティ編集、プレビュー（ボタンの動作設定つき）対応。
- コードとフォームは端末の localStorage に自動保存されます。
- ホーム画面に追加するとアプリのように使えます (PWA)。

## 技術

- Next.js (App Router) + CodeMirror 6
- コード実行は無料・キー不要の [Judge0 CE](https://ce.judge0.com) 公開インスタンスをサーバー側 API ルート (`/api/run`) 経由で利用
  - 当初予定していた Piston 公開 API は 2026-02-15 からホワイトリスト制となり利用できないため Judge0 CE に切り替え
- アイコン PNG はリポジトリに base64 テキスト (`assets/*.b64`) で保持し、ビルド前に `scripts/gen-icons.mjs` が復元します（`prebuild` / `predev` で自動実行）
