# Next.js ホストからの統合ガイド

Next.js アプリ（ホスト）から xium-mfe v2 リモートを Module Federation 経由で CSR ロードする方法を解説します。

> **実装例**: `src/sandbox/nextjs-host/` に動作する完全なサンプルがあります。

## 前提

| 項目 | 値 |
|------|-----|
| Next.js | 16 以降（App Router） |
| React | 19 |
| バンドラー | Turbopack（Next.js 16 デフォルト） |
| リモート | `@module-federation/vite` で ESM 出力 |
| ロード方式 | CSR のみ（SSR 非対応） |

## なぜ `@module-federation/nextjs-mf` を使わないのか

`@module-federation/nextjs-mf` は Webpack ベースの Next.js 向けプラグインです。以下の理由で xium-mfe v2 では採用していません。

1. **Turbopack 非対応**: Next.js 16 はデフォルトで Turbopack を使用する。`@module-federation/nextjs-mf` は Webpack の `config.plugins.push()` に依存しており、Turbopack 環境では動作しない
2. **React 19 互換性**: React 19 のランタイム変更に対する追従が遅れている
3. **ESM 形式との不整合**: xium-mfe v2 リモートは `@module-federation/vite` で ESM 形式の `remoteEntry.js` を出力する。`@module-federation/nextjs-mf` は UMD/CJS 形式を前提とした設計

代わりに、ESM の `import()` を直接使う軽量な方式を採用しています。ライブラリへの依存がなく、バンドラーに非依存です。

## アーキテクチャ概要

```mermaid
sequenceDiagram
    participant Browser
    participant NextJS as Next.js Host<br/>(port 3000)
    participant Remote as Vite Remote<br/>(port 3001)

    Browser->>NextJS: GET /plans
    NextJS-->>Browser: HTML + JS（CSR）
    Browser->>Remote: import() remoteEntry.js
    Remote-->>Browser: MF コンテナ（ESM）
    Browser->>Browser: container.init(sharedScope)
    Browser->>Browser: container.get('./PlanSelector')
    Browser->>Remote: fetch CSS
    Remote-->>Browser: style.css
    Browser->>Browser: React.createElement(PlanSelector)
```

## 実装手順

### Step 1: Next.js アプリの作成

```bash
npx create-next-app@latest nextjs-host \
  --typescript --tailwind --app --src-dir --use-pnpm
```

### Step 2: リモートローダーの実装（`load-remote.ts`）

リモートの `remoteEntry.js` を ESM として動的 import し、Module Federation コンテナの `init()` / `get()` API を呼び出すユーティリティです。

```typescript
// src/lib/load-remote.ts
import React from 'react';
import ReactDOM from 'react-dom';

type ShareScope = Record<string, Record<string, any>>;

type MfContainer = {
  init: (shared: ShareScope, initScope?: unknown[]) => Promise<unknown>;
  get: (moduleName: string) => Promise<() => Record<string, unknown>>;
};

const containerCache = new Map<string, Promise<MfContainer>>();
let initialized = false;

/**
 * ホスト側の React / ReactDOM を MF shared scope 形式で構築する。
 */
function buildSharedScope(): ShareScope {
  return {
    react: {
      [React.version]: {
        get: () => Promise.resolve(() => React),
        loaded: 1,
        from: 'host',
        eager: false,
      },
    },
    'react-dom': {
      [ReactDOM.version]: {
        get: () => Promise.resolve(() => ReactDOM),
        loaded: 1,
        from: 'host',
        eager: false,
      },
    },
    'react-dom/client': {
      [ReactDOM.version]: {
        get: () => import('react-dom/client').then((m) => () => m),
        loaded: 1,
        from: 'host',
        eager: false,
      },
    },
  };
}

function loadContainer(remoteEntryUrl: string): Promise<MfContainer> {
  const cached = containerCache.get(remoteEntryUrl);
  if (cached) return cached;
  const promise = import(/* webpackIgnore: true */ remoteEntryUrl) as Promise<MfContainer>;
  containerCache.set(remoteEntryUrl, promise);
  return promise;
}

export async function loadRemoteModule<T = Record<string, unknown>>(
  remoteEntryUrl: string,
  moduleName: string,
): Promise<T> {
  const container = await loadContainer(remoteEntryUrl);
  if (!initialized) {
    const sharedScope = buildSharedScope();
    await container.init(sharedScope);
    initialized = true;
  }
  const factory = await container.get(moduleName);
  const mod = factory();
  return mod as T;
}
```

### コード解説

#### ESM 動的 import

```typescript
const promise = import(/* webpackIgnore: true */ remoteEntryUrl) as Promise<MfContainer>;
```

- `import()` でリモートの `remoteEntry.js` を ESM として動的ロードする
- `/* webpackIgnore: true */` コメントは、Webpack/Turbopack がこの import をバンドル対象にしないためのマジックコメント
- `remoteEntry.js` は `init()` と `get()` を named export しており、MF コンテナとして機能する

#### shared scope（React 共有の仕組み）

```typescript
function buildSharedScope(): ShareScope {
  return {
    react: {
      [React.version]: {
        get: () => Promise.resolve(() => React),
        loaded: 1,
        from: 'host',
        eager: false,
      },
    },
    // ...
  };
}
```

Module Federation の shared scope は「パッケージ名 → バージョン → ファクトリ」のネスト構造です。`container.init(sharedScope)` でホストの React をリモートに渡すことで、リモートがバンドルした React ではなくホストの React を使用するようになります。

**なぜこれが必要か**: React の `useContext` / `useState` などの hooks は、React モジュールの内部状態（`__SECRET_INTERNALS`）に依存しています。ホストの React ツリー内でリモートコンポーネントが別の React インスタンスの hooks を呼ぶと `Cannot read properties of null (reading 'useContext')` エラーが発生します。shared scope で同一インスタンスを共有することでこの問題を回避します。

#### コンテナキャッシュ

```typescript
const containerCache = new Map<string, Promise<MfContainer>>();
```

同一リモートの `remoteEntry.js` を複数回ロードしないようにキャッシュしています。`Promise` をキャッシュすることで、並行リクエストでも重複ロードを防ぎます。

### Step 3: CSS 注入

リモートの Tailwind CSS はビルド時に別ファイル（例: `assets/style-xxxx.css`）として出力されます。Module Federation の `get()` ではロードされないため、ホスト側で明示的に `<link>` タグを注入する必要があります。

```typescript
const injectedOrigins = new Set<string>();

function injectRemoteStylesheet(origin: string) {
  if (injectedOrigins.has(origin)) return;
  injectedOrigins.add(origin);

  fetch(origin)
    .then((res) => res.text())
    .then((html) => {
      const cssMatches = html.matchAll(/href="([^"]*\.css)"/g);
      for (const match of cssMatches) {
        const cssPath = match[1];
        const cssUrl = cssPath.startsWith('http') ? cssPath : `${origin}${cssPath}`;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = cssUrl;
        link.setAttribute('data-mfe-origin', origin);
        document.head.appendChild(link);
      }
    })
    .catch((err) => {
      console.warn('[MFE Host] リモート CSS のロードに失敗:', err);
    });
}
```

リモートの HTML ページを fetch し、`<link href="...css">` のパスを正規表現で抽出して `<head>` に注入します。`data-mfe-origin` 属性でどのリモート由来の CSS か識別できます。

### Step 4: CSR ローダーコンポーネント（`RemotePlanSelector`）

リモートコンポーネントの動的ロード・ローディング表示・エラー表示をまとめたラッパーです。

```typescript
// src/lib/RemotePlanSelector.tsx
'use client';

import { useEffect, useState, type FC, type ComponentType } from 'react';
import { loadRemoteModule } from './load-remote';

const REMOTE_ORIGIN = 'http://localhost:3001';
const REMOTE_ENTRY_URL = `${REMOTE_ORIGIN}/remoteEntry.js`;
const MODULE_NAME = './PlanSelector';

type PlanSelectorProps = {
  onSelectPlan?: (planId: string) => void;
};

type LoadState =
  | { status: 'loading' }
  | { status: 'loaded'; Component: ComponentType<PlanSelectorProps> }
  | { status: 'error'; error: Error };

export const RemotePlanSelector: FC<PlanSelectorProps> = (props) => {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    injectRemoteStylesheet(REMOTE_ORIGIN);

    loadRemoteModule<{ default: ComponentType<PlanSelectorProps> }>(
      REMOTE_ENTRY_URL,
      MODULE_NAME,
    )
      .then((mod) => {
        if (!cancelled) {
          setState({ status: 'loaded', Component: mod.default });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error('[MFE Host] リモートコンポーネントのロードに失敗:', error);
          setState({ status: 'error', error });
        }
      });

    return () => { cancelled = true; };
  }, []);

  switch (state.status) {
    case 'loading':
      return <div>リモートコンポーネントを読み込み中...</div>;
    case 'error':
      return <div>コンポーネントの読み込みに失敗しました</div>;
    case 'loaded': {
      const { Component } = state;
      return <Component {...props} />;
    }
  }
};
```

ポイント:

- **`'use client'` ディレクティブ**: Module Federation は CSR 専用。App Router のサーバーコンポーネントでは `import()` や `useEffect` が使えないため必須
- **`useEffect` 内でロード**: SSR 時にはスキップされ、クライアント側でのみ実行される
- **`cancelled` フラグ**: コンポーネントがアンマウントされた後に state を更新しないためのクリーンアップ
- **3 状態の管理**: `loading` / `loaded` / `error` をユニオン型で型安全に管理

### Step 5: ErrorBoundary

リモートコンポーネントのレンダリング中に発生する予期しないエラーをキャッチし、フォールバック UI を表示します。

```typescript
// src/lib/ErrorBoundary.tsx
'use client';

import { Component, type ReactNode } from 'react';

type Props = {
  fallback: ReactNode;
  children: ReactNode;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
```

CSR ローダー内の `catch` はロード段階のエラーを、ErrorBoundary はレンダリング段階のエラーをそれぞれキャッチします。両方を組み合わせることで、すべてのエラーパスをカバーできます。

### Step 6: ページコンポーネント

```typescript
// src/app/plans/page.tsx
'use client';

import { useState } from 'react';
import { ErrorBoundary } from '@/lib/ErrorBoundary';
import { RemotePlanSelector } from '@/lib/RemotePlanSelector';

export default function PlansPage() {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const handleSelectPlan = (planId: string) => {
    console.log('[Host] プラン選択:', planId);
    setSelectedPlan(planId);
  };

  return (
    <main className="min-h-screen bg-gray-50 py-16">
      {selectedPlan && (
        <div>プラン {selectedPlan} を選択しました</div>
      )}
      <ErrorBoundary fallback={<div>予期しないエラーが発生しました</div>}>
        <RemotePlanSelector onSelectPlan={handleSelectPlan} />
      </ErrorBoundary>
    </main>
  );
}
```

## 重要な注意点: リモートの配信方法

### `pnpm dev` は使えない

リモート側の `pnpm dev`（Vite dev server）が出力する `remoteEntry.js` は、Vite 固有のモジュールパス（`/node_modules/.vite/deps/...`）への ESM import を含みます。これらのパスは Vite dev server からのみ解決可能であり、外部ホスト（Next.js）からの `import()` では解決できません。

### `pnpm build` + `vite preview` を使う

ビルド済みの `remoteEntry.js` はすべての依存を相対パス（`./assets/...`）で参照するため、任意のホストから `import()` できます。

```bash
# リモートのビルド＆配信
cd src/sandbox/plan-selector
pnpm build
npx vite preview --port 3001
```

### 本番環境では

ビルド済みの `dist/` を Nginx や CDN で配信します。

```bash
pnpm build
# dist/ を静的ファイルサーバーで配信
```

## 起動手順

```bash
# 1. リモートをビルドして配信
cd src/sandbox/plan-selector
pnpm build
npx vite preview --port 3001
# → http://localhost:3001/remoteEntry.js が利用可能に

# 2. Next.js ホストを起動（別ターミナル）
cd src/sandbox/nextjs-host
pnpm dev
# → http://localhost:3000 で起動

# 3. ブラウザで確認
open http://localhost:3000/plans
```

**起動順序**: リモート → ホスト。ホストは起動時にリモートを参照しないため順序は厳密ではありませんが、ページアクセス時にリモートが起動していないとフォールバック UI が表示されます。

## トラブルシューティング

### 複数 React インスタンスエラー

**症状**: `Cannot read properties of null (reading 'useContext')`

**原因**: リモートがバンドルした React とホストの React が別インスタンスになっている。

**対処**: `container.init()` にホストの React を含む shared scope を渡す。`load-remote.ts` の `buildSharedScope()` が正しく設定されているか確認する。

```typescript
// shared scope に react, react-dom, react-dom/client を含める
const sharedScope = buildSharedScope();
await container.init(sharedScope);
```

### CSS が適用されない

**症状**: コンポーネントは表示されるが、Tailwind のスタイルが効いていない（SVG が巨大に表示される等）。

**原因**: リモートの CSS は `remoteEntry.js` とは別ファイル（`assets/style-xxxx.css`）として出力される。Module Federation の `get()` では CSS はロードされない。

**対処**: `injectRemoteStylesheet()` でリモートの CSS を `<link>` タグとしてホストの `<head>` に注入する。

### CORS エラー

**症状**: `Access to fetch ... has been blocked by CORS policy`

**原因**: リモートサーバーが `Access-Control-Allow-Origin` ヘッダーを返していない。

**対処**: xium-mfe v2 の `createMfeConfig()` は `Access-Control-Allow-Origin: *` を自動設定します。カスタムサーバーを使う場合は手動で CORS ヘッダーを設定してください。

```typescript
// createMfeConfig() で自動設定される
server: {
  headers: { 'Access-Control-Allow-Origin': '*' },
},
```

### `Failed to fetch dynamically imported module`

**症状**: `import()` 自体が失敗する。

**原因**: リモートサーバーが起動していない、またはポートが異なる。

**対処**:
1. リモートが起動しているか確認: `curl http://localhost:3001/remoteEntry.js`
2. ポート番号が一致しているか確認
3. `pnpm dev` ではなく `pnpm build && vite preview` で配信しているか確認

---

**参照**: [Module Federation](module-federation.md) | [プラン選択フォーム実装例](../examples/plan-selector.md)
