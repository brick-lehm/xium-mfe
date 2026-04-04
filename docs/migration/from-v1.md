# v1 からの移行ガイド

xium-mfe v1 から v2 へ移行するための詳細な手順を解説します。

## v1 と v2 の比較表

| 観点 | v1（現行） | v2 |
|------|-----------|-----|
| **構成** | pnpm workspace（app-shell + remote + packages） | リモート単体で独立 |
| **app-shell** | 必須（ローカル開発用ホスト） | **廃止** --- リモート単体で開発可能 |
| **Federation プラグイン** | `@originjs/vite-plugin-federation` | `@module-federation/vite` |
| **shared 依存管理** | `@xium/mfe-shared-deps` パッケージ | `lib/federation.ts` に同梱（`createFederation()` が自動推論） |
| **環境変数ヘルパー** | `@xium/mfe-env` パッケージ（workspace 参照） | `lib/mfe-env.ts` に同梱（API 完全互換） |
| **リモート追加** | `sh scripts/add-remote.sh` + sed 置換 | `npx create-xium-mfe@latest <name>` CLI |
| **Dockerfile** | workspace ルートから `docker build`（packages ビルド含む） | リモートディレクトリ単体で `docker build` 完結 |
| **Helm** | リモートリポに同梱 | 別リポに分離 |
| **E2E テスト** | app-shell 経由（手動） | Playwright でリモート単体テスト |
| **ホストとの統合** | app-shell（Vite federation host） | Next.js Module Federation（CSR ロード） |

## 移行手順

### ステップ 1: 新規プロジェクトを生成する

```bash
npx create-xium-mfe@latest my-remote
```

対話式プロンプトで v1 と同じポート番号・コンポーネント名を設定します。

### ステップ 2: `src/exposes/` をコピーする

v1 の `src/exposes/` 配下のコンポーネントファイルを、新プロジェクトの `src/exposes/` にコピーします。

```bash
cp -r /path/to/v1-remote/src/exposes/*.tsx my-remote/src/exposes/
```

**コンポーネントのビジネスロジックは書き換え不要です。** `src/exposes/` 配下のコードはそのまま移行可能です。

### ステップ 3: import パスを変更する

v1 で `@xium/mfe-env` を使用している場合、import パスを変更します。

```typescript
// v1
import { createEnv } from '@xium/mfe-env';

// v2
import { createEnv } from '../lib/mfe-env';
```

API は完全互換のため、`createEnv()` の引数や使い方に変更はありません。

### ステップ 4: `src/env.ts` を移行する

v1 の `src/env.ts` の内容を新プロジェクトの `src/env.ts` にコピーし、import パスのみ変更します。

```typescript
// v2 の src/env.ts
import { createEnv } from '../lib/mfe-env';  // import パスのみ変更

export const env = createEnv({
  MY_REMOTE_API_URL: { required: false, default: 'http://localhost:3000' },
  // v1 と同じ定義をそのまま使用可能
});
```

### ステップ 5: `public/env.js.template` を移行する

v1 の `env.js.template` の内容をそのままコピーします。フォーマットは同一です。

```javascript
window.__env = {
  MY_REMOTE_API_URL: '${MY_REMOTE_API_URL}',
};
```

### ステップ 6: `vite.config.ts` を確認する

v2 では `createFederation()` + `createMfeConfig()` で設定が大幅に簡略化されています。v1 で手書きしていた `shared`, `build`, `server`, `preview`, `resolve.dedupe` の設定は不要です。

`exposes` のマッピングが正しいことだけ確認してください。

```typescript
// v2 の vite.config.ts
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
      name: 'my-remote',
      exposes: {
        './MyComponent': './src/exposes/MyComponent',
        // v1 の exposes と同じマッピングを設定
      },
      port,
    }),
  ],
  ...createMfeConfig(port),
});
```

### ステップ 7: 動作確認する

```bash
cd my-remote
pnpm dev
```

ブラウザで `http://localhost:3001` にアクセスし、コンポーネントが表示されることを確認します。

### ステップ 8: Docker ビルドを確認する

```bash
docker build \
  -f deploy/Dockerfile \
  --build-arg APP_NAME=my-remote \
  -t my-remote:latest \
  .
```

v2 ではリモートディレクトリ単体でビルドが完結します。v1 のように workspace ルートをビルドコンテキストにする必要はありません。

## import パスの変更一覧

| v1 | v2 | 備考 |
|-----|-----|------|
| `@xium/mfe-env` | `../lib/mfe-env` | API 完全互換 |
| `@xium/mfe-shared-deps` | （不要） | `createFederation()` が自動処理 |

## 移行時のよくある問題と対処法

### `@xium/mfe-env` が見つからない

**原因**: v1 の import パスが残っている。

**対処**: `import { createEnv } from '@xium/mfe-env'` を `import { createEnv } from '../lib/mfe-env'` に変更する。

### shared パッケージの不整合エラー

**原因**: v1 で手動設定していた shared のバージョン指定が残っている。

**対処**: v2 では `createFederation()` が SINGLETON_PACKAGES を自動管理するため、手動の shared 設定は不要。`vite.config.ts` で `createFederation()` を使用していることを確認する。

### 開発サーバーでコンポーネントが表示されない

**原因**: `src/App.tsx` で新しいコンポーネントをインポートしていない。

**対処**: `src/App.tsx` に exposes コンポーネントの import と JSX を追加する。App.tsx は Dev Preview 用であり、本番では使用されない。

### Docker ビルドで `pnpm install` が失敗する

**原因**: プライベート npm レジストリの認証トークンが未設定。

**対処**: `--build-arg NODE_AUTH_TOKEN=${NODE_AUTH_TOKEN}` を指定してビルドする。

### Helm チャートはどこに移行する？

v2 では Helm チャートはリモートリポジトリに含めません。別リポジトリに分離する方針です。

---

**次に読む**: [クイックスタート](../getting-started/quick-start.md) | [プロジェクト構成](../getting-started/project-structure.md)
