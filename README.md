# personal-finance-app

個人の資産・収支を管理する家計簿アプリケーションです。日々の支出・収入の記録、資産状況の可視化を目的とし、クレジットカード利用明細などの金融情報を扱います。

## 技術スタック

| 領域 | 技術 |
| --- | --- |
| フロントエンド | Next.js / TypeScript / Tailwind CSS v4 / Bun |
| モバイル | NitroUI / React / TypeScript / Bun（`apps/mobile/`、iOS・Android） |
| バックエンド | Go / Gin（`backend/`） |
| データベース | Supabase（PostgreSQL + Auth） |
| インフラ | Vercel（デプロイ先の想定） |

## ディレクトリ構成

```
.
├── apps/web/          # Next.js フロントエンド
├── apps/mobile/       # NitroUI モバイルアプリ（iOS / Android）
├── backend/           # Go バックエンド（モジュール名: be）
├── scripts/           # 開発用スクリプト（dev.sh など）
├── supabase/          # Supabase ローカル開発設定・マイグレーション
├── design/            # UI デザインモック（Git 管理対象外）
├── Makefile           # 開発サーバー起動などのショートカットコマンド
└── AGENTS.md          # 開発ルール・設計方針
```

## 前提条件

- [Bun](https://bun.sh/)（フロントエンド・モバイルのパッケージマネージャ）
- [Go](https://go.dev/)（1.20 以上）
- [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)（ローカル DB を使う場合）
- 任意: [air](https://github.com/air-verse/air)（Go のホットリロード）
- モバイルアプリをビルド・実行する場合: Xcode（iOS）/ Android Studio・Android SDK（Android）

## 環境構築

### 1. データベース（Supabase）

#### ローカル Supabase を使う場合

```bash
supabase start
```

起動後、ローカル API キーと URL を取得してバックエンドの `.env` に設定します。

#### クラウド Supabase を使う場合

Supabase プロジェクトを作成し、Publishable Key を取得します。マイグレーションは `supabase/migrations/` を適用してください。

### 2. バックエンド（`backend/`）

```bash
cd backend
# backend/.env を作成し、下記の環境変数を設定
```

`.env` に以下を設定します（`.env` は Git 管理対象外です）。

| 変数 | 説明 | デフォルト |
| --- | --- | --- |
| `SUPABASE_URL` | Supabase プロジェクトの URL | 必須 |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase の Publishable Key | 必須 |
| `FRONTEND_ORIGINS` | CORS で許可するオリジン（カンマ区切り） | `http://localhost:3000,http://127.0.0.1:3000` |
| `HOST` | バインドアドレス | `127.0.0.1` |
| `PORT` | ポート | `8000` |

起動:

```bash
# プロジェクトルートから起動（air に PATH が通っていなくても GOPATH/bin から自動検出）
make dev-be

# または backend/ で直接実行
cd backend
air        # ホットリロード付き（推奨）
# または
go run .
```

`http://127.0.0.1:8000` で起動し、ヘルスチェックは `GET /health` です。

### 3. フロントエンド（`apps/web/`）

```bash
cd apps/web
bun install
bun run dev
```

`http://localhost:3000` で起動します。

API のベース URL は環境変数 `NEXT_PUBLIC_API_BASE_URL` で変更できます。未設定時は `http://127.0.0.1:8000` を使用します。バックエンド側の `FRONTEND_ORIGINS` にフロントエンドのオリジンを設定してください。

### 4. モバイル（`apps/mobile/`）

```bash
cd apps/mobile
bun install
bun run ios      # iOS シミュレータで起動
# または
bun run android  # Android エミュレータで起動
```

`bun install` 時に `postinstall` で `nitro-ui prepare` が自動実行されます。

API の接続先は `apps/mobile/src/lib/api/client.ts` の `API_BASE_URL`（デフォルト: `http://127.0.0.1:8000`）を使用します。ネイティブモジュール設定やスペックを変更した場合は `bun run nitro-ui prepare` を実行してください（生成物である `.nitro/` は直接編集しないでください）。詳細は [apps/mobile/AGENTS.md](apps/mobile/AGENTS.md) を参照してください。

## 開発コマンド

プロジェクトルートから `make` で一括・単体起動できます（`air` が `PATH` に通っていなくても `GOBIN` / `GOPATH/bin` から自動検出し、未導入時は `go run .` にフォールバックします）。

```bash
make dev           # Web（apps/web）と Backend（backend）を同時起動（Ctrl+C で一括停止）
make dev-be        # Backend（backend）を単体起動
make dev-web       # Web（apps/web）を単体起動
make dev-mobile    # モバイル（apps/mobile）開発サーバーを起動
make dev-ios       # モバイル（apps/mobile）を iOS シミュレータで起動
make dev-android   # モバイル（apps/mobile）を Android エミュレータで起動
make help          # 利用可能なコマンド一覧を表示
```

各プロジェクト個別のコマンド:

```bash
# フロントエンド
cd apps/web
bun run dev      # 開発サーバー
bun run build    # 本番ビルド
bun run lint     # ESLint

# モバイル
cd apps/mobile
bun run start      # 開発サーバー（NitroUI）
bun run ios        # iOS ビルド・起動
bun run android    # Android ビルド・起動
bun run typecheck  # TypeScript 型チェック

# バックエンド
cd backend
go run .        # 起動
go test ./...    # テスト
gofmt -w .       # フォーマット
```

## テスト

- バックエンド: `cd backend && go test ./...`
- 新規機能の実装時は、対応するテストも併せて実装します（詳細は `AGENTS.md` 参照）。

## 開発ルール

コーディング規約・ディレクトリ構成・セキュリティ方針などの開発ルールは [AGENTS.md](AGENTS.md) に定義しています。変更前に必ず確認してください。

主要なポイント:

- フロントエンドは `app/`（ルート・画面固有）、`components/ui/`（汎用プリミティブ）、`components/<domain>/`（共有 UI）、`lib/`（ドメインロジック）で構成
- UI スタイリングは Tailwind CSS v4、デザイントークンは `apps/web/app/globals.css` の `@theme`
- PC 版 UI は `design/` のデザインモックを忠実に再現する（`design/` は Git 管理対象外）
- モバイルアプリ固有の開発ルール・NitroUI の運用手順は [apps/mobile/AGENTS.md](apps/mobile/AGENTS.md) に定義
- 個人の金融情報を扱うため、セキュリティとプライバシーを最優先する
