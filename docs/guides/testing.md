# E2E テスト

xium-mfe v2 では Playwright を使って、リモート単体での E2E テストを実行します。v1 のように app-shell を経由する必要はありません。

## テストの実行方法

```bash
# Playwright ブラウザを初回のみインストール
npx playwright install

# E2E テスト実行
pnpm test:e2e
```

Playwright がテスト実行前に自動で `pnpm dev`（開発サーバー）を起動します。手動でサーバーを起動する必要はありません。

## Playwright 設定

`playwright.config.ts` の内容:

```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  webServer: {
    command: 'pnpm dev',
    port: 3001,
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: 'http://localhost:3001',
  },
});
```

- `webServer.command`: テスト前に起動するコマンド
- `webServer.port`: サーバーの起動完了を検知するポート
- `reuseExistingServer`: ローカルでは既存サーバーを再利用（CI では毎回起動）

## テストの書き方

テストファイルは `e2e/` ディレクトリに配置します。

### テンプレートに含まれるテスト

```typescript
// e2e/sample.spec.ts
import { test, expect } from '@playwright/test';

test('Sample コンポーネントが表示される', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('text=[Dev Preview]')).toBeVisible();
});

test('remoteEntry.js が配信される（ビルド後）', async ({ page }) => {
  const response = await page.goto('/assets/remoteEntry.js');
  expect(response?.status()).toBe(200);
});
```

### テストの追加例

```typescript
// e2e/my-widget.spec.ts
import { test, expect } from '@playwright/test';

test('MyWidget のボタンをクリックするとアクションが実行される', async ({ page }) => {
  await page.goto('/');
  await page.click('button:has-text("アクション実行")');
  // Dev Preview の App.tsx で console.log を仕込んでいれば、
  // page.on('console') でログを検証できる
});
```

## Dev Preview を使った手動テスト

`pnpm dev` で開発サーバーを起動し、ブラウザで `http://localhost:3001` にアクセスすると、`src/App.tsx` が表示されます。

App.tsx に新しいコンポーネントを追加することで、手動で動作確認が行えます。HMR（Hot Module Replacement）が有効なため、コード変更が即座にブラウザに反映されます。

## CI での実行

CI 環境では `process.env.CI` が設定されるため、`reuseExistingServer: false` になり毎回サーバーが起動されます。

```yaml
# GitHub Actions の例
- name: Install Playwright Browsers
  run: npx playwright install --with-deps

- name: Run E2E tests
  run: pnpm test:e2e
```

`pnpm preview` コマンドでビルド済みの成果物に対してテストすることも可能です。`remoteEntry.js` の配信テストはビルド後の preview モードで実行してください。

---

**次に読む**: [Docker ビルド](docker-build.md) | [コンポーネント開発](developing-components.md)
