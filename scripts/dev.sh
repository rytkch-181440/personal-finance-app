#!/usr/bin/env bash
# 開発サーバー起動スクリプト
# - air が PATH に通っていない場合でも GOPATH/bin や GOBIN から自動検出する
# - デフォルト（引数なし / all）で Backend と Web を同時起動し、Ctrl+C で一括停止する

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

if [ -t 1 ]; then
  COLOR_BACKEND='\033[36m'
  COLOR_WEB='\033[35m'
  COLOR_INFO='\033[33m'
  COLOR_RESET='\033[0m'
else
  COLOR_BACKEND=''
  COLOR_WEB=''
  COLOR_INFO=''
  COLOR_RESET=''
fi

BACKEND_PID=""
WEB_PID=""
CLEANED_UP=0
INTERRUPTED=0

require_cmd() {
  local cmd="$1"
  if ! command -v "$cmd" >/dev/null 2>&1; then
    printf 'エラー: %s コマンドが見つかりません。インストール後に再実行してください。\n' "$cmd" >&2
    exit 1
  fi
}

resolve_air() {
  if command -v air >/dev/null 2>&1; then
    command -v air
    return 0
  fi

  local gobin
  gobin="$(go env GOBIN 2>/dev/null || true)"
  if [ -n "$gobin" ] && [ -x "$gobin/air" ]; then
    printf '%s\n' "$gobin/air"
    return 0
  fi

  local gopath
  gopath="$(go env GOPATH 2>/dev/null || true)"
  if [ -n "$gopath" ]; then
    local old_ifs="$IFS"
    IFS=':'
    local dir
    for dir in $gopath; do
      if [ -x "$dir/bin/air" ]; then
        IFS="$old_ifs"
        printf '%s\n' "$dir/bin/air"
        return 0
      fi
    done
    IFS="$old_ifs"
  fi

  return 1
}

prefix_output() {
  local label="$1"
  local color="$2"
  local line
  while IFS= read -r line || [ -n "$line" ]; do
    printf '%b[%s]%b %s\n' "$color" "$label" "$COLOR_RESET" "$line"
  done
}

kill_descendants() {
  local parent_pid="$1"
  local sig="$2"
  local child_pid
  for child_pid in $(pgrep -P "$parent_pid" 2>/dev/null || true); do
    kill_descendants "$child_pid" "$sig"
    kill "-$sig" "$child_pid" 2>/dev/null || true
  done
}

stop_process() {
  local pid="$1"
  if [ -z "$pid" ]; then
    return 0
  fi
  if ! kill -0 "$pid" 2>/dev/null; then
    return 0
  fi

  # まず親プロセスに SIGTERM を送り、air 等の終了フック（tmp 削除など）が走る余地を作る
  kill -TERM "$pid" 2>/dev/null || true
  kill_descendants "$pid" TERM

  local i=0
  while kill -0 "$pid" 2>/dev/null && [ "$i" -lt 20 ]; do
    sleep 0.1
    i=$((i + 1))
  done

  if kill -0 "$pid" 2>/dev/null; then
    kill_descendants "$pid" KILL
    kill -KILL "$pid" 2>/dev/null || true
  fi
}

cleanup() {
  if [ "$CLEANED_UP" -eq 1 ]; then
    return 0
  fi
  CLEANED_UP=1
  set +e

  if [ -n "$BACKEND_PID" ] || [ -n "$WEB_PID" ]; then
    printf '%b[dev]%b 開発サーバーを停止しています...\n' "$COLOR_INFO" "$COLOR_RESET"
  fi

  stop_process "$BACKEND_PID"
  stop_process "$WEB_PID"

  [ -n "$BACKEND_PID" ] && wait "$BACKEND_PID" 2>/dev/null || true
  [ -n "$WEB_PID" ] && wait "$WEB_PID" 2>/dev/null || true
}

on_signal() {
  INTERRUPTED=1
  cleanup
  exit 130
}

run_backend_fg() {
  require_cmd go
  cd "$ROOT_DIR/backend"

  local air_bin
  if air_bin="$(resolve_air)"; then
    printf '%b[backend]%b %s を起動します\n' "$COLOR_BACKEND" "$COLOR_RESET" "$air_bin"
    exec "$air_bin"
  else
    printf '%b[backend]%b air が見つからないため go run . で起動します（導入: go install github.com/air-verse/air@latest）\n' "$COLOR_INFO" "$COLOR_RESET"
    exec go run .
  fi
}

run_web_fg() {
  require_cmd bun
  cd "$ROOT_DIR/apps/web"
  exec bun run dev
}

run_mobile_fg() {
  local script_name="$1"
  require_cmd bun
  cd "$ROOT_DIR/apps/mobile"
  exec bun run "$script_name"
}

run_all() {
  require_cmd go
  require_cmd bun

  trap on_signal INT TERM
  trap cleanup EXIT

  local air_bin=""
  if air_bin="$(resolve_air)"; then
    printf '%b[dev]%b Backend を %s で起動します\n' "$COLOR_INFO" "$COLOR_RESET" "$air_bin"
    (
      cd "$ROOT_DIR/backend"
      exec "$air_bin"
    ) > >(prefix_output "backend" "$COLOR_BACKEND") 2>&1 &
    BACKEND_PID=$!
  else
    printf '%b[dev]%b air が見つからないため Backend を go run . で起動します（導入: go install github.com/air-verse/air@latest）\n' "$COLOR_INFO" "$COLOR_RESET"
    (
      cd "$ROOT_DIR/backend"
      exec go run .
    ) > >(prefix_output "backend" "$COLOR_BACKEND") 2>&1 &
    BACKEND_PID=$!
  fi

  printf '%b[dev]%b Web を bun run dev で起動します\n' "$COLOR_INFO" "$COLOR_RESET"
  (
    cd "$ROOT_DIR/apps/web"
    exec bun run dev
  ) > >(prefix_output "web" "$COLOR_WEB") 2>&1 &
  WEB_PID=$!

  while kill -0 "$BACKEND_PID" 2>/dev/null && kill -0 "$WEB_PID" 2>/dev/null; do
    sleep 0.5
  done

  if [ "$INTERRUPTED" -eq 1 ]; then
    exit 130
  fi

  local exit_code=0
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    wait "$BACKEND_PID" || exit_code=$?
    printf '%b[dev]%b Backend が終了しました（exit code: %d）。Web も停止します。\n' "$COLOR_INFO" "$COLOR_RESET" "$exit_code" >&2
  elif ! kill -0 "$WEB_PID" 2>/dev/null; then
    wait "$WEB_PID" || exit_code=$?
    printf '%b[dev]%b Web が終了しました（exit code: %d）。Backend も停止します。\n' "$COLOR_INFO" "$COLOR_RESET" "$exit_code" >&2
  fi

  exit "$exit_code"
}

usage() {
  cat <<'EOF'
使い方: ./scripts/dev.sh [target]

target:
  all             Web と Backend を同時起動（デフォルト）
  backend | be    Backend を単体起動（air を自動検出）
  web             Web を単体起動
  mobile          モバイル開発サーバーを起動
  mobile-ios      モバイルを iOS シミュレータで起動
  mobile-android  モバイルを Android エミュレータで起動
EOF
}

case "${1:-all}" in
  all)
    run_all
    ;;
  backend | be)
    run_backend_fg
    ;;
  web)
    run_web_fg
    ;;
  mobile)
    run_mobile_fg "start"
    ;;
  mobile-ios | ios)
    run_mobile_fg "ios"
    ;;
  mobile-android | android)
    run_mobile_fg "android"
    ;;
  -h | --help | help)
    usage
    ;;
  *)
    printf 'エラー: 不明なターゲットです: %s\n\n' "$1" >&2
    usage >&2
    exit 1
    ;;
esac
