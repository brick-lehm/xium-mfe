# xium-mfe v2 ドキュメント

xium-mfe v2 は、Vite + React + Module Federation で構成されるマイクロフロントエンド（MFE）リモートアプリケーションの開発基盤です。CLI ツール `create-xium-mfe` でプロジェクトを生成し、`exposes` にコンポーネントを追加するだけで、Next.js ホストアプリから Module Federation 経由で利用できるリモートを構築できます。

## v1 からの主な変更点

- **リモート単体で独立**: pnpm workspace・app-shell が不要になり、リモート単体で開発・ビルド・デプロイが完結する
- **CLI によるプロジェクト生成**: `npx create-xium-mfe@latest <name>` で対話式にプロジェクトを scaffold
- **Federation プラグイン刷新**: `@originjs/vite-plugin-federation` から `@module-federation/vite` に移行
- **shared 設定の自動化**: `createFederation()` ヘルパーが singleton パッケージの shared 設定を自動推論。開発者は `exposes` だけ書けばよい
- **Dockerfile 単体完結**: リモートディレクトリだけで `docker build` が完結（workspace ルートからのビルド不要）

## アーキテクチャ

```mermaid
graph TB
    subgraph "Next.js ホストアプリ（別リポ）"
        HOST[Next.js App]
        MF_LOADER["Module Federation<br/>CSR ロード"]
    end

    subgraph "xium-mfe v2 リモート（独立リポ）"
        REMOTE_A["Remote A<br/>Vite + React"]
        REMOTE_B["Remote B<br/>Vite + React"]
    end

    HOST --> MF_LOADER
    MF_LOADER -->|"HTTP fetch<br/>remoteEntry.js"| REMOTE_A
    MF_LOADER -->|"HTTP fetch<br/>remoteEntry.js"| REMOTE_B

    subgraph "create-xium-mfe CLI"
        CLI["npx create-xium-mfe@latest"]
    end

    CLI -->|"scaffold"| REMOTE_A
    CLI -->|"scaffold"| REMOTE_B
```

## 目次

### はじめに

- [クイックスタート](getting-started/quick-start.md) --- 3ステップで開発を始める
- [前提条件](getting-started/prerequisites.md) --- 必要なツールのインストール
- [プロジェクト構成](getting-started/project-structure.md) --- ディレクトリ構成と各ファイルの役割

### ガイド

- [リモートの作成](guides/creating-remote.md) --- CLI でリモートを scaffold する手順
- [コンポーネント開発](guides/developing-components.md) --- exposes の追加・props 設計・API 連携
- [環境変数の管理](guides/environment-variables.md) --- env.js パターンの仕組みと使い方
- [Module Federation](guides/module-federation.md) --- createFederation() の設定と仕組み
- [Next.js ホスト統合](guides/nextjs-integration.md) --- Next.js から Module Federation リモートを CSR ロードする方法
- [E2E テスト](guides/testing.md) --- Playwright によるテスト
- [Docker ビルド](guides/docker-build.md) --- Dockerfile の構成とマルチプラットフォーム対応

### 移行

- [v1 からの移行ガイド](migration/from-v1.md) --- v1 → v2 の移行手順

### 実装例

- [プラン選択フォーム](examples/plan-selector.md) --- sandbox の実装例を解説

---

**まずはここから**: [クイックスタート](getting-started/quick-start.md) で 3ステップでリモートを作成・起動してみましょう。
