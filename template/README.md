# xium MFE v2 Remote Template

xium マイクロフロントエンド v2 のリモートアプリケーションテンプレート。
Vite + React + Module Federation で構成され、CLI (`create-xium-mfe`) で生成される。

## セットアップ

```bash
# 1. CLI でプロジェクトを生成
npx create-xium-mfe my-remote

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

## 環境変数

ランタイム環境変数は `env.js` パターンで管理する。ビルド時ではなく実行時に値を注入できるため、同一ビルド成果物を複数環境にデプロイ可能。

### ローカル開発

`public/env.js` に直接値を記載する（gitignore 対象）:

```javascript
window.__env = {
  SAMPLE_API_URL: "http://localhost:3000",
};
```

### k8s / Docker 環境

`public/env.js.template` に `${VAR_NAME}` 形式でプレースホルダを記載する。
`docker-entrypoint.sh` が起動時に `envsubst` で `env.js` を生成する。

### 環境変数の追加方法

1. `public/env.js.template` にプレースホルダを追加:
   ```javascript
   window.__env = {
     MY_REMOTE_API_URL: "${MY_REMOTE_API_URL}",
   };
   ```
2. `src/env.ts` に定義を追加:
   ```typescript
   export const env = createEnv({
     MY_REMOTE_API_URL: { required: false, default: 'http://localhost:3000' },
   });
   ```
3. コード内で `env.MY_REMOTE_API_URL` として参照する

## Module Federation 設定

`vite.config.ts` で `createFederation()` ヘルパーを使用する。

### 公開コンポーネントの追加

1. `src/exposes/` にコンポーネントを作成:
   ```tsx
   // src/exposes/MyWidget.tsx
   const MyWidget = () => <div>My Widget</div>;
   export default MyWidget;
   ```

2. `vite.config.ts` の `exposes` に追加:
   ```typescript
   createFederation({
     name: 'my-remote',
     exposes: {
       './Sample': './src/exposes/Sample',
       './MyWidget': './src/exposes/MyWidget', // 追加
     },
     port,
   }),
   ```

### シングルトン共有パッケージ

`react`, `react-dom`, `swr`, `@mui/material`, `@emotion/react`, `@emotion/styled` は自動的に `singleton: true` に設定される。ホストとリモートで単一インスタンスを共有し、コンテキスト不整合を防止する。

## v1 からの移行手順

1. このテンプレートで新規プロジェクトを生成する
2. v1 の `src/exposes/` 配下のコンポーネントを新プロジェクトの `src/exposes/` にコピーする
3. import パスを変更する（v1 の相対パス → v2 の `src/exposes/` ベース）
4. `vite.config.ts` の `exposes` マッピングを更新する
5. `pnpm dev` で動作確認する

> v2 では `vite.config.ts` の Federation 設定が `lib/federation.ts` に集約されているため、v1 で記述していた shared 設定は不要。

## Docker ビルド

```bash
# ビルド
docker build \
  -f deploy/Dockerfile \
  --build-arg APP_NAME=my-remote \
  -t my-remote:latest \
  .

# 実行
docker run -p 80:80 \
  -e MY_REMOTE_API_URL=https://api.example.com \
  my-remote:latest
```

`deploy/Dockerfile` はマルチステージビルドで構成:
- **Stage 1 (builder)**: pnpm install + vite build
- **Stage 2 (runtime)**: `xiumjp/xium-mfe` ベースイメージで nginx 配信

## ディレクトリ構成

```
.
├── deploy/
│   ├── Dockerfile          # マルチステージ Docker ビルド
│   └── nginx.conf          # nginx 設定
├── e2e/
│   └── sample.spec.ts      # Playwright E2E テスト
├── lib/
│   ├── federation.ts       # Module Federation 設定ヘルパー
│   └── mfe-env.ts          # ランタイム環境変数ヘルパー
├── public/
│   ├── env.js              # ローカル環境変数（gitignore 対象）
│   └── env.js.template     # k8s 用テンプレート
├── src/
│   ├── exposes/            # 外部公開コンポーネント
│   │   └── Sample.tsx
│   ├── App.tsx             # Dev Preview 用ルートコンポーネント
│   ├── env.ts              # 環境変数定義
│   ├── main.tsx            # エントリーポイント
│   └── vite-env.d.ts       # Vite 型定義
├── eslint.config.js
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```
