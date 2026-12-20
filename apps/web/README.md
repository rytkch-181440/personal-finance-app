# web

家計簿アプリのフロントエンド。SolidStart（SolidJS）+ TypeScript + Tailwind CSS v4 で構築している。

## セットアップ

```bash
bun install
```

## 開発サーバー

```bash
bun run dev
```

http://localhost:3000 で起動する。

## スクリプト

- `bun run dev` — 開発サーバー（Vite）
- `bun run build` — 本番ビルド（Nitro。出力先は `.output/`）
- `bun run start` — ビルド済みサーバーの起動
- `bun run lint` — ESLint（eslint-plugin-solid）
- `bun run format` — Prettier でフォーマット
- `bun run format:check` — フォーマット差分のチェック

## API接続設定

カテゴリ画面ではメールアドレスとパスワードで `POST /auth/token` を実行し、取得したアクセストークンを使って各APIを呼び出す。APIのベースURLは `PUBLIC_API_BASE_URL` で設定できる（`.env` に記述）。未設定時は `http://127.0.0.1:8000` を使用する。バックエンド側では許可するフロントエンドのオリジンを `FRONTEND_ORIGINS` に設定すること。

## ディレクトリ構成

- `src/routes/` — ファイルベースルーティングの画面定義
- `src/app.tsx` — ルートコンポーネント（Router / MetaProvider / AppShell）
- `src/app.css` — Tailwind CSS v4 とデザイントークン
- `src/components/` — UIコンポーネント（`ui/` プリミティブ、`shell/` レイアウト、ドメイン別）
- `src/lib/` — APIクライアント・ドメインロジック・ユーティリティ
