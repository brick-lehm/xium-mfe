# 実装例: プラン選択フォーム

`src/sandbox/plan-selector/` にある実際のリモート実装を例に、xium-mfe v2 テンプレートでの開発の流れを解説します。

## 概要

プラン選択フォームは、SaaS の料金プラン一覧を API から取得して表示し、ユーザーがプランを選択できるコンポーネントです。API が到達不可能な場合はモックデータでフォールバック表示します。

## 開発の流れ

### 1. scaffold でプロジェクトを生成

```bash
npx create-xium-mfe@latest plan-selector
```

プロンプトでコンポーネント名を `PlanSelector` に設定します。

### 2. 型定義を作成する

まず API レスポンスの型を定義します。

```typescript
// src/types/plan.ts
export type Plan = {
  planId: string;
  planName: string;
  features: string[];
  totalAmount: number;
};

export type PlansResponse = {
  plans: Plan[];
};
```

### 3. 環境変数を設定する

API の URL と認証トークンを環境変数として定義します。

`src/env.ts`:

```typescript
import { createEnv } from '../lib/mfe-env';

export const env = createEnv({
  PLAN_SELECTOR_API_URL: { required: false, default: 'http://catalog-api.payment.dev.local' },
  PLAN_SELECTOR_AUTH_TOKEN: { required: false, default: '' },
});
```

`public/env.js.template`（k8s 用）:

```javascript
window.__env = {
  PLAN_SELECTOR_API_URL: '${PLAN_SELECTOR_API_URL}',
  PLAN_SELECTOR_AUTH_TOKEN: '${PLAN_SELECTOR_AUTH_TOKEN}',
};
```

`public/env.js`（ローカル開発用）:

```javascript
window.__env = {
  PLAN_SELECTOR_API_URL: 'http://catalog-api.payment.dev.local',
  PLAN_SELECTOR_AUTH_TOKEN: '',
};
```

### 4. コンポーネントを実装する

`src/exposes/PlanSelector.tsx` の要所を解説します。

#### props の設計

```typescript
export type PlanSelectorProps = {
  onSelectPlan?: (planId: string) => void;
};
```

ホスト側がプラン選択イベントを受け取るための `onSelectPlan` コールバックを定義しています。オプショナルにすることで、Dev Preview でも props なしで動作確認できます。

#### SWR による API データ取得

```typescript
const fetcher = async (url: string): Promise<PlansResponse> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = env.get('PLAN_SELECTOR_AUTH_TOKEN');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json() as Promise<PlansResponse>;
};
```

- `env.get()` で環境変数から API URL と認証トークンを取得
- トークンが設定されていれば Authorization ヘッダーを付与

#### フォールバック対応

```typescript
const MOCK_PLANS: Plan[] = [
  { planId: 'price_...', planName: 'Pro', features: [...], totalAmount: 3300 },
  // ...
];

const { data, error, isLoading } = useSWR<PlansResponse>(apiUrl, fetcher, {
  revalidateOnFocus: false,
  shouldRetryOnError: false,
});

const rawPlans = data?.plans ?? (error ? MOCK_PLANS : undefined);
```

API に接続できない場合はモックデータにフォールバックし、警告バナーを表示します。これにより Dev Preview やオフライン環境でもコンポーネントの動作確認が可能です。

#### ローディングスケルトン

API レスポンス待ちの間、プランカードのスケルトン UI を表示します。`animate-pulse` クラスを使ったプレースホルダにより、ユーザーにレイアウトの骨格を先に見せます。

### 5. Dev Preview で確認する

`src/App.tsx`:

```typescript
import PlanSelector from './exposes/PlanSelector';

function App() {
  return (
    <div className="min-h-screen bg-gray-50 py-16 px-4">
      <p className="mb-12 text-center text-xs font-medium uppercase tracking-widest text-gray-400">
        [Dev Preview] plan-selector remote
      </p>
      <PlanSelector onSelectPlan={(planId) => console.log('Selected plan:', planId)} />
    </div>
  );
}
```

`pnpm dev` で起動し、ブラウザで確認します。`onSelectPlan` に `console.log` を渡すことで、プラン選択時にブラウザコンソールで planId を確認できます。

### 6. vite.config.ts で exposes を設定する

```typescript
createFederation({
  name: 'plan-selector',
  exposes: {
    './PlanSelector': './src/exposes/PlanSelector',
  },
  port,
}),
```

## ポイントまとめ

この実装例から学べる v2 テンプレートの特徴:

- **`exposes` にコンポーネントを置くだけ**で Module Federation 経由の公開が完了する
- **`createEnv()` による型安全な環境変数管理**で API URL やトークンをランタイムで注入できる
- **SWR + フォールバックパターン**で API 依存のコンポーネントもオフラインで開発可能
- **Dev Preview（App.tsx）**で app-shell なしにコンポーネントを単体テストできる
- **`onXxx` コールバック props** でホスト側との疎結合な連携を実現

---

**次に読む**: [コンポーネント開発](../guides/developing-components.md) | [環境変数の管理](../guides/environment-variables.md)
