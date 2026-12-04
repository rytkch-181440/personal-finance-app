# be（Go バックエンド）

FastAPI 版（`backend/`）と同じ API を Gin で実装したバックエンドです。Supabase Auth / PostgREST を直接呼び出します。

## 起動方法

開発時は `air` を使うと `.go` ファイルの保存時に自動でリビルド・再起動します。

```bash
cd be
# 初回のみ: air をインストール（最新の air は Go 1.26+ が必要）
go install github.com/air-verse/air@latest

# `air` が見つからない場合は GOPATH/bin を PATH に追加するか、フルパスで実行
export PATH="$PATH:$(go env GOPATH)/bin"
# "$(go env GOPATH)/bin/air" でも実行できます

# be/.env を作成し、SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY を設定
air
```

`air` を使わない場合は `go run .` でも起動できます。

デフォルトでは `http://127.0.0.1:8000` で起動します。ヘルスチェックは `GET /health` です。

## 環境変数

| 変数 | 説明 |
| --- | --- |
| `SUPABASE_URL` | Supabase プロジェクトの URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase の Publishable Key |
| `FRONTEND_ORIGINS` | CORS で許可するオリジン（カンマ区切り） |
| `HOST` | バインドアドレス（デフォルト: `127.0.0.1`） |
| `PORT` | ポート（デフォルト: `8000`） |

`.env` は Git 管理対象外です。環境変数が既に設定されている場合はそちらが優先されます。

## テスト

```bash
go test ./...
```
