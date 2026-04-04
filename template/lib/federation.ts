// lib/federation.ts
// xium MFE v2 — Module Federation 設定ヘルパー
// v1 の vite.config.ts に散在していた設定を集約し、開発者は exposes だけ書けば動作する。

import { federation } from '@module-federation/vite';
import type { PluginOption } from 'vite';

// ── シングルトン強制パッケージリスト ──
// React ランタイムや UI ライブラリは複数インスタンスが存在すると
// コンテキスト不整合・スタイル二重適用が発生するため、必ず singleton: true にする。
const SINGLETON_PACKAGES = [
  'react',
  'react-dom',
  'react-dom/client',
  'swr',
  '@mui/material',
  '@emotion/react',
  '@emotion/styled',
] as const;

type FederationOptions = {
  /** Module Federation のモジュール名（英数字・ハイフン） */
  name: string;
  /** 外部公開コンポーネントのマッピング */
  exposes: Record<string, string>;
  /** 開発サーバーのポート番号（デフォルト: 3001） */
  port?: number;
  /** 追加の shared 設定（SINGLETON_PACKAGES は常に含まれる） */
  shared?: Record<string, SharedConfig>;
};

type SharedConfig = {
  singleton?: boolean;
  requiredVersion?: string;
  version?: string;
};

/**
 * xium MFE リモート用の Module Federation プラグインを生成する。
 *
 * - SINGLETON_PACKAGES は自動で singleton: true に設定される
 * - ユーザー指定の shared でオーバーライド可能
 *
 * @example
 * ```typescript
 * createFederation({
 *   name: 'checkout',
 *   exposes: { './Cart': './src/exposes/Cart' },
 * })
 * ```
 */
export function createFederation(options: FederationOptions): PluginOption {
  const { name, exposes, shared = {} } = options;

  // SINGLETON_PACKAGES から shared 設定を自動生成
  const autoShared: Record<string, SharedConfig> = {};
  for (const pkg of SINGLETON_PACKAGES) {
    autoShared[pkg] = { singleton: true };
  }

  // ユーザー指定の shared でオーバーライド可能
  const mergedShared = { ...autoShared, ...shared };

  return federation({
    name,
    filename: 'remoteEntry.js',
    exposes,
    shared: mergedShared,
  });
}

/**
 * createFederation() で使用するポートに基づく Vite サーバー・ビルド設定を返す。
 * vite.config.ts の server / preview / build / resolve に展開して使う。
 *
 * @example
 * ```typescript
 * export default defineConfig({
 *   plugins: [react(), createFederation({ ... })],
 *   ...createMfeConfig(3001),
 * })
 * ```
 */
export function createMfeConfig(port: number = 3001) {
  return {
    server: {
      port,
      strictPort: true,
      origin: `http://localhost:${port}`,
      hmr: { clientPort: port },
      headers: { 'Access-Control-Allow-Origin': '*' },
    },
    preview: {
      port,
      strictPort: true,
      headers: { 'Access-Control-Allow-Origin': '*' },
    },
    build: {
      assetsDir: 'assets',
      modulePreload: false,
      target: 'esnext' as const,
      minify: false,
      cssCodeSplit: false,
      rollupOptions: {
        output: { manualChunks: undefined },
      },
    },
    resolve: {
      dedupe: [...SINGLETON_PACKAGES],
    },
  };
}
