/**
 * 環境変数定義
 * createEnv() で型安全にランタイム環境変数を取得する。
 *
 * 優先度: window.__env（env.js）→ default → ''
 * k8s: docker-entrypoint.sh が env.js.template から env.js を生成
 * ローカル: public/env.js に実際の値を直接記載（gitignore 対象）
 */
import { createEnv } from '../lib/mfe-env';

export const env = createEnv({
  SAMPLE_API_URL: { required: false, default: 'http://localhost:3000' },
});
