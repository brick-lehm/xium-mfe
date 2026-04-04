# 前提条件

xium-mfe v2 の開発に必要なツールの一覧とインストール方法です。

## 必須

### Node.js 20+

```bash
# バージョン確認
node -v

# nvm でインストールする場合
nvm install 20
nvm use 20
```

### pnpm

パッケージマネージャーとして pnpm を使用します。

```bash
# corepack 経由でインストール（推奨）
corepack enable
corepack prepare pnpm@latest --activate

# バージョン確認
pnpm -v
```

## オプション

### Docker

Docker ビルドやコンテナ実行を行う場合に必要です。

```bash
# バージョン確認
docker -v

# macOS の場合は Docker Desktop をインストール
# https://www.docker.com/products/docker-desktop/
```

マルチプラットフォームビルド（arm64/amd64）を行う場合は Docker Buildx も必要です。Docker Desktop に同梱されています。

### Playwright

E2E テストを実行する場合に必要です。

```bash
# プロジェクト生成後にブラウザをインストール
cd my-remote
npx playwright install
```

Playwright はテンプレートの `devDependencies` に含まれるため、`pnpm install` で自動的にインストールされます。ブラウザのみ別途インストールが必要です。

---

**次に読む**: [クイックスタート](quick-start.md) | [プロジェクト構成](project-structure.md)
