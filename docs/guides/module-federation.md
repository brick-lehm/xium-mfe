# Module Federation

xium-mfe v2 の Module Federation の設定と仕組みを解説します。

## 基本概念

Module Federation は、独立してビルド・デプロイされた複数のアプリケーション間で JavaScript モジュールを動的に共有する仕組みです。

- **ホスト（Host）**: リモートのモジュールを読み込む側（Next.js アプリ）
- **リモート（Remote）**: モジュールを公開する側（xium-mfe v2 テンプレートで作成するアプリ）
- **remoteEntry.js**: リモートが公開するモジュールのマニフェストファイル。ホストはこのファイルを HTTP で取得し、リモートのコンポーネントを動的にロードする

xium-mfe v2 では `@module-federation/vite` プラグインを使用し、`lib/federation.ts` の `createFederation()` ヘルパーで設定を簡潔に記述できます。

## `createFederation()` の仕組み

### 基本的な使い方

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createFederation, createMfeConfig } from './lib/federation';

const port = 3001;

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    createFederation({
      name: 'sample',
      exposes: {
        './Sample': './src/exposes/Sample',
      },
      port,
    }),
  ],
  ...createMfeConfig(port),
});
```

開発者が書くのは `name` と `exposes` だけです。shared 設定・ビルド設定・サーバー設定は自動処理されます。

### オプション

| プロパティ | 型 | デフォルト | 説明 |
|-----------|---|----------|------|
| `name` | `string` | --- | Module Federation のモジュール名（英数字・ハイフン） |
| `exposes` | `Record<string, string>` | --- | 外部公開コンポーネントのマッピング |
| `port` | `number` | `3001` | 開発サーバーのポート番号 |
| `shared` | `Record<string, SharedConfig>` | `{}` | 追加の shared 設定（後述） |

### SINGLETON_PACKAGES の自動推論

`createFederation()` は以下のパッケージを自動的に `singleton: true` に設定します。

```typescript
const SINGLETON_PACKAGES = [
  'react',
  'react-dom',
  'react-dom/client',
  'swr',
  '@mui/material',
  '@emotion/react',
  '@emotion/styled',
] as const;
```

これらのパッケージはホストとリモートで**単一インスタンスを共有**します。複数インスタンスが存在すると React コンテキストの不整合やスタイルの二重適用が発生するためです。

### shared に追加のパッケージを加える方法

SINGLETON_PACKAGES 以外にも shared したいパッケージがある場合は、`shared` オプションで追加します。

```typescript
createFederation({
  name: 'my-remote',
  exposes: {
    './MyWidget': './src/exposes/MyWidget',
  },
  shared: {
    'my-shared-lib': { singleton: true },
  },
}),
```

`shared` で指定した設定は SINGLETON_PACKAGES の自動設定とマージされます。同一パッケージを指定した場合はユーザー指定が優先されます。

## `createMfeConfig()` の設定内容

`createMfeConfig()` は Vite の `server`, `preview`, `build`, `resolve` 設定を返します。

```typescript
export default defineConfig({
  plugins: [/* ... */],
  ...createMfeConfig(port),  // server + preview + build + resolve を展開
});
```

### 設定内容の詳細

| カテゴリ | 設定 | 説明 |
|---------|------|------|
| `server` | `port`, `strictPort: true` | 開発サーバーのポート固定 |
| `server` | `origin: http://localhost:${port}` | アセットの origin を明示（MFE で必須） |
| `server` | `hmr.clientPort` | HMR の WebSocket ポートを一致させる |
| `server` | `Access-Control-Allow-Origin: *` | クロスオリジンアクセスを許可（MFE で必須） |
| `preview` | `port`, `strictPort: true`, CORS | プレビューサーバーも同様の設定 |
| `build` | `target: esnext`, `minify: false` | Module Federation 互換のビルド設定 |
| `build` | `modulePreload: false` | MFE ではホスト側がロードを制御するため無効化 |
| `build` | `cssCodeSplit: false` | CSS を単一ファイルにバンドル |
| `resolve` | `dedupe: [SINGLETON_PACKAGES]` | 重複パッケージの解決を強制 |

## ホスト側（Next.js）での読み込み方法

ホスト側の Next.js アプリは、Module Federation を使ってリモートのコンポーネントを CSR（Client-Side Rendering）でロードします。

xium-mfe v2 では `@module-federation/nextjs-mf` は使用せず、ESM の `import()` でリモートの `remoteEntry.js` を直接ロードする方式を採用しています。これは Next.js 16（Turbopack）/ React 19 との互換性を確保するためです。

```typescript
// ホスト側のリモートロード（概要）
import { loadRemoteModule } from '@/lib/load-remote';

const mod = await loadRemoteModule<{ default: ComponentType }>(
  'http://localhost:3001/remoteEntry.js',
  './PlanSelector',
);
const PlanSelector = mod.default;
```

主な注意点:

- ホストの React を `container.init()` の shared scope で渡す必要がある（複数 React インスタンス問題の回避）
- リモートの CSS は別途 `<link>` タグで注入が必要
- リモートは `pnpm dev` ではなく `pnpm build && vite preview` で配信する（dev mode の `remoteEntry.js` は Vite 固有のパスに依存するため）

**詳細は [Next.js ホスト統合ガイド](nextjs-integration.md) を参照してください。** 動作するサンプルが `src/sandbox/nextjs-host/` にあります。

---

**次に読む**: [Next.js ホスト統合](nextjs-integration.md) | [E2E テスト](testing.md) | [コンポーネント開発](developing-components.md)
