# コンポーネント開発

公開コンポーネント（exposes）の追加方法、props の設計パターン、API 連携の方法を解説します。

## 公開コンポーネントの追加手順

### 1. `src/exposes/` にコンポーネントを作成する

```typescript
// src/exposes/MyWidget.tsx
import type { FC } from 'react';

export type MyWidgetProps = {
  title?: string;
  onAction?: (id: string) => void;
};

const MyWidget: FC<MyWidgetProps> = ({ title = 'Default Title', onAction }) => {
  return (
    <div>
      <h2>{title}</h2>
      <button onClick={() => onAction?.('sample-id')}>
        アクション実行
      </button>
    </div>
  );
};

export default MyWidget;
```

### 2. `vite.config.ts` の exposes に登録する

```typescript
// vite.config.ts
createFederation({
  name: 'my-remote',
  exposes: {
    './Sample': './src/exposes/Sample',
    './MyWidget': './src/exposes/MyWidget',  // 追加
  },
  port,
}),
```

exposes のキーは `'./<ComponentName>'` の形式です。ホスト側は `'my-remote/MyWidget'` でインポートします。

### 3. `src/App.tsx` で Dev Preview に追加する

```typescript
// src/App.tsx
import Sample from './exposes/Sample';
import MyWidget from './exposes/MyWidget';

function App() {
  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">
        [Dev Preview] my-remote remote
      </h1>
      <Sample />
      <hr className="my-4" />
      <MyWidget
        title="テスト"
        onAction={(id) => console.log('Action:', id)}
      />
    </div>
  );
}

export default App;
```

`pnpm dev` で開発サーバーを起動すると、ブラウザで Dev Preview を確認できます。本番環境ではこの App.tsx は使用されず、ホストアプリが exposes を直接ロードします。

## props の設計パターン

### onXxx コールバックでホスト側からイベントを受け取る

リモートコンポーネントがホストにイベントを通知するには、`onXxx` コールバック props を定義します。

```typescript
export type PlanSelectorProps = {
  /** ホスト側がプラン選択イベントを受け取るコールバック */
  onSelectPlan?: (planId: string) => void;
};
```

ホスト側（Next.js）での使用例:

```typescript
<PlanSelector onSelectPlan={(planId) => router.push(`/checkout/${planId}`)} />
```

### 設計指針

- **props はシンプルに**: 必須 props は最小限にし、`?` でオプショナルにする
- **コールバックは `onXxx` 命名**: `onClick`, `onSelectPlan`, `onSubmit` 等
- **ホスト依存のロジックを含めない**: ルーティング・グローバルストア等はコールバック経由でホストに委譲する
- **デフォルト値を設定する**: Dev Preview で props なしでも動作確認できるようにする

## SWR を使った API 連携

テンプレートには `swr` が含まれています。API データの取得には SWR を使用します。

```typescript
import useSWR from 'swr';
import { env } from '../env';

const fetcher = async (url: string) => {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
};

const MyComponent: FC = () => {
  const apiUrl = `${env.get('MY_REMOTE_API_URL')}/items`;
  const { data, error, isLoading } = useSWR(apiUrl, fetcher);

  if (isLoading) return <div>読み込み中...</div>;
  if (error) return <div>エラーが発生しました</div>;

  return <div>{/* data を使った表示 */}</div>;
};
```

- API の URL は環境変数から取得する（[環境変数の管理](environment-variables.md) 参照）
- `swr` は `singleton: true` で shared されるため、ホストとリモートでキャッシュが共有される

## 型定義の提供

リモートの exposes 型をホスト側（Next.js）に提供するには、`d.ts` ファイルを手動作成して共有します。

```typescript
// types/remote-my-remote.d.ts
declare module 'my-remote/MyWidget' {
  import type { FC } from 'react';
  export type MyWidgetProps = {
    title?: string;
    onAction?: (id: string) => void;
  };
  const MyWidget: FC<MyWidgetProps>;
  export default MyWidget;
}
```

この `d.ts` ファイルは npm パッケージとして配布するか、git submodule で共有します。

---

**次に読む**: [環境変数の管理](environment-variables.md) | [Module Federation](module-federation.md)
