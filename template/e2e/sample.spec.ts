import { test, expect } from '@playwright/test';

test('Sample コンポーネントが表示される', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('text=[Dev Preview]')).toBeVisible();
});

test('remoteEntry.js が配信される（ビルド後）', async ({ page }) => {
  // preview モードでのテスト
  const response = await page.goto('/assets/remoteEntry.js');
  expect(response?.status()).toBe(200);
});
