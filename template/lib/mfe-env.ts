// lib/mfe-env.ts
// v1 の @xium/mfe-env と同等の機能をローカルファイルとして提供する。
// workspace 参照が不要になり、リモート単体で動作する。
//
// 移行: import { createEnv } from '@xium/mfe-env'
//     → import { createEnv } from '../lib/mfe-env'
//   API は完全互換。

type EnvVarConfig = {
  /** true の場合、値が未設定なら console.error を出力する */
  required?: boolean;
  /** 値が未設定のときのデフォルト値 */
  default?: string;
};

type EnvSchema = Record<string, EnvVarConfig>;

type EnvHelper<T extends EnvSchema> = {
  /** 指定したキーの環境変数値を返す */
  get<K extends keyof T>(key: K): string;
  /** スキーマで定義した全キーの値をまとめて返す */
  getAll(): { [K in keyof T]: string };
};

declare global {
  interface Window {
    __env?: Record<string, string | undefined>;
  }
}

/**
 * 型安全な環境変数ヘルパーを生成する。
 *
 * 取得順序: window.__env[key] → schema[key].default → ''
 *
 * @example
 * ```typescript
 * const env = createEnv({
 *   API_URL: { required: true },
 *   FEATURE_FLAG: { required: false, default: 'false' },
 * });
 * env.get('API_URL');  // 型安全にアクセス
 * ```
 */
export function createEnv<T extends EnvSchema>(schema: T): EnvHelper<T> {
  const getWindowEnv = (): Record<string, string | undefined> => {
    if (typeof window === 'undefined') return {};
    return window.__env ?? {};
  };

  const resolve = (key: string): string => {
    const windowEnv = getWindowEnv();
    const windowValue = windowEnv[key];
    if (windowValue !== undefined && windowValue !== '') return windowValue;

    const config = schema[key];
    if (config?.default !== undefined) return config.default;

    if (config?.required === true) {
      console.error(
        `[mfe-env] 必須の環境変数 "${key}" が設定されていません。` +
          ' window.__env を確認してください（env.js が正しく配信されているか確認）。'
      );
    }
    return '';
  };

  return {
    get<K extends keyof T>(key: K): string {
      return resolve(key as string);
    },
    getAll(): { [K in keyof T]: string } {
      const result = {} as { [K in keyof T]: string };
      for (const key of Object.keys(schema) as Array<keyof T>) {
        result[key] = resolve(key as string);
      }
      return result;
    },
  };
}
