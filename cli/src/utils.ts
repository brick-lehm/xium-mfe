import { existsSync } from 'node:fs';
import path from 'node:path';

const REMOTE_NAME_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const PORT_MIN = 1024;
const PORT_MAX = 65535;

/**
 * リモート名のバリデーション
 * 英小文字・数字・ハイフンのみ許可（先頭は英小文字）
 */
export function validateRemoteName(name: string): string | true {
  if (!name) {
    return 'リモート名を指定してください';
  }
  if (!REMOTE_NAME_PATTERN.test(name)) {
    return 'リモート名は英小文字・数字・ハイフンのみ使用可能です（例: my-checkout）';
  }
  return true;
}

/**
 * ポート番号のバリデーション
 */
export function validatePort(port: number): string | true {
  if (!Number.isInteger(port)) {
    return 'ポート番号は整数で指定してください';
  }
  if (port < PORT_MIN || port > PORT_MAX) {
    return `ポート番号は ${PORT_MIN}〜${PORT_MAX} の範囲で指定してください`;
  }
  return true;
}

/**
 * 出力先ディレクトリの存在チェック
 * 既に存在する場合はエラーメッセージを返す
 */
export function checkDirectoryAvailable(targetDir: string): string | true {
  if (existsSync(targetDir)) {
    return `ディレクトリ "${path.basename(targetDir)}" は既に存在します`;
  }
  return true;
}
