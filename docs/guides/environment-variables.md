# 環境変数の管理

xium-mfe v2 では `env.js` パターンでランタイム環境変数を管理します。ビルド時ではなく**実行時に値を注入**できるため、同一ビルド成果物を複数環境（staging, production 等）にデプロイ可能です。

## env.js パターンの仕組み

```mermaid
flowchart LR
    subgraph "ローカル開発"
        A["env.js<br/>（手動記載）"]
    end
    subgraph "k8s / Docker"
        B["env.js.template"] -->|"docker-entrypoint.sh<br/>envsubst"| C["env.js"]
    end
    subgraph "ブラウザ"
        D["index.html"] -->|"script src=/env.js"| E["window.__env"]
        E -->|"createEnv()"| F["env.get('KEY')"]
    end
    A --> D
    C --> D
```

1. `index.html` が `<script src="/env.js">` で `env.js` を読み込む
2. `env.js` が `window.__env` にキーバリューを設定する
3. `createEnv()` が `window.__env` から型安全に値を取得する

## 3つの環境での使い方

### ローカル開発

`public/env.js` に実際の値を直接記載します（`.gitignore` 対象のためコミットされません）。

```javascript
// public/env.js
window.__env = {
  MY_REMOTE_API_URL: "http://localhost:3000",
};
```

### Docker

環境変数を `-e` フラグで渡します。`docker-entrypoint.sh`（ベースイメージに内包）が起動時に `env.js.template` から `envsubst` で `env.js` を生成します。

```bash
docker run -p 80:80 \
  -e MY_REMOTE_API_URL=https://api.example.com \
  my-remote:latest
```

### k8s

Helm の `values.yaml` や Kubernetes Secret/ConfigMap で環境変数を設定します。ベースイメージの `vault-entrypoint` + `docker-entrypoint.sh` がコンテナ起動時に `env.js` を生成します。

## 環境変数の追加手順

新しい環境変数を追加するには、以下の 3 ファイルを編集します。

### 1. `public/env.js.template` にプレースホルダを追加

```javascript
window.__env = {
  MY_REMOTE_API_URL: '${MY_REMOTE_API_URL}',
  MY_REMOTE_FEATURE_FLAG: '${MY_REMOTE_FEATURE_FLAG}',  // 追加
};
```

`${VAR_NAME}` 形式で記載します。`docker-entrypoint.sh` が `envsubst` でシステム環境変数に置換します。

### 2. `src/env.ts` に定義を追加

```typescript
import { createEnv } from '../lib/mfe-env';

export const env = createEnv({
  MY_REMOTE_API_URL: { required: false, default: 'http://localhost:3000' },
  MY_REMOTE_FEATURE_FLAG: { required: false, default: 'false' },  // 追加
});
```

### 3. コード内で使用する

```typescript
import { env } from '../env';

const apiUrl = env.get('MY_REMOTE_API_URL');
const featureEnabled = env.get('MY_REMOTE_FEATURE_FLAG') === 'true';
```

### 4. ローカル開発用に `public/env.js` を更新

```javascript
window.__env = {
  MY_REMOTE_API_URL: "http://localhost:3000",
  MY_REMOTE_FEATURE_FLAG: "true",  // 追加
};
```

## `createEnv()` API リファレンス

`lib/mfe-env.ts` で定義されている環境変数ヘルパーです。

### 定義

```typescript
function createEnv<T extends EnvSchema>(schema: T): EnvHelper<T>;
```

### スキーマの設定

```typescript
type EnvVarConfig = {
  required?: boolean;  // true の場合、値が未設定なら console.error を出力する
  default?: string;    // 値が未設定のときのデフォルト値
};
```

### 値の取得順序

1. `window.__env[key]` --- env.js で設定された値
2. `schema[key].default` --- スキーマで定義したデフォルト値
3. `''`（空文字列）--- いずれも未設定の場合

### メソッド

| メソッド | 戻り値 | 説明 |
|---------|--------|------|
| `env.get(key)` | `string` | 指定したキーの環境変数値を返す |
| `env.getAll()` | `{ [key]: string }` | スキーマで定義した全キーの値をオブジェクトで返す |

### 使用例

```typescript
const env = createEnv({
  API_URL: { required: true },
  FEATURE_FLAG: { required: false, default: 'false' },
});

env.get('API_URL');       // window.__env.API_URL の値、未設定なら '' + console.error
env.get('FEATURE_FLAG');  // window.__env.FEATURE_FLAG の値、未設定なら 'false'
env.getAll();             // { API_URL: '...', FEATURE_FLAG: '...' }
```

---

**次に読む**: [Module Federation](module-federation.md) | [Docker ビルド](docker-build.md)
