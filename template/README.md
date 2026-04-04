# xium MFE v2 Remote Template

xium マイクロフロントエンド v2 のリモートアプリケーションテンプレート。
Vite + React + Module Federation で構成され、CLI (`create-xium-mfe`) で生成される。

## クイックスタート

```bash
# 1. CLI でプロジェクトを生成
npx @brick-lehm/create-xium-mfe@latest@latest my-remote

# 2. ディレクトリに移動
cd my-remote

# 3. 開発サーバーを起動
pnpm dev
```

## 開発コマンド

| コマンド | 説明 |
|---------|------|
| `pnpm dev` | 開発サーバー起動（HMR 有効） |
| `pnpm build` | TypeScript コンパイル + Vite ビルド |
| `pnpm preview` | ビルド + プレビューサーバー起動 |
| `pnpm test:e2e` | Playwright E2E テスト実行 |
| `pnpm lint` | ESLint によるコード検査 |

## ドキュメント

詳細なドキュメントは [`docs/`](../docs/README.md) を参照してください。

- [クイックスタート](../docs/getting-started/quick-start.md) --- 3ステップで始める
- [プロジェクト構成](../docs/getting-started/project-structure.md) --- ディレクトリ構成の解説
- [コンポーネント開発](../docs/guides/developing-components.md) --- exposes の追加方法
- [環境変数の管理](../docs/guides/environment-variables.md) --- env.js パターンの使い方
- [Module Federation](../docs/guides/module-federation.md) --- createFederation() の設定
- [Docker ビルド](../docs/guides/docker-build.md) --- Dockerfile とマルチプラットフォーム対応
- [v1 からの移行](../docs/migration/from-v1.md) --- 移行手順
