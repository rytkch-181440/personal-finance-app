.PHONY: help dev dev-be dev-web dev-mobile dev-ios dev-android

.DEFAULT_GOAL := help

help: ## 利用可能なコマンド一覧を表示
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z0-9_-]+:.*## / {printf "  make %-12s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

dev: ## Web（apps/web）と Backend（backend）を同時起動
	@./scripts/dev.sh

dev-be: ## Backend（backend）を単体起動（air を自動検出）
	@./scripts/dev.sh backend

dev-web: ## Web（apps/web）を単体起動
	@./scripts/dev.sh web

dev-mobile: ## モバイル（apps/mobile）開発サーバーを起動
	@./scripts/dev.sh mobile

dev-ios: ## モバイル（apps/mobile）を iOS シミュレータで起動
	@./scripts/dev.sh mobile-ios

dev-android: ## モバイル（apps/mobile）を Android エミュレータで起動
	@./scripts/dev.sh mobile-android
