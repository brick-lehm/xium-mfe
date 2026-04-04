#!/usr/bin/env node

import path from 'node:path';
import chalk from 'chalk';
import { validateRemoteName, checkDirectoryAvailable } from './utils.js';
import { askQuestions } from './prompts.js';
import { scaffold } from './scaffold.js';

async function main(): Promise<void> {
  const remoteName = process.argv[2];

  // リモート名の検証
  if (!remoteName) {
    console.error(chalk.red('エラー: リモート名を指定してください'));
    console.error('');
    console.error('使用方法:');
    console.error('  npx create-xium-mfe <remote-name>');
    console.error('');
    console.error('例:');
    console.error('  npx create-xium-mfe my-checkout');
    process.exit(1);
  }

  const nameValidation = validateRemoteName(remoteName);
  if (nameValidation !== true) {
    console.error(chalk.red(`エラー: ${nameValidation}`));
    process.exit(1);
  }

  const targetDir = path.resolve(process.cwd(), remoteName);
  const dirCheck = checkDirectoryAvailable(targetDir);
  if (dirCheck !== true) {
    console.error(chalk.red(`エラー: ${dirCheck}`));
    process.exit(1);
  }

  console.log('');
  console.log(chalk.bold('  xium MFE リモートを作成します'));
  console.log('');

  // 対話式プロンプト
  const answers = await askQuestions();
  if (!answers) {
    console.log('');
    console.log(chalk.yellow('キャンセルしました'));
    process.exit(0);
  }

  console.log('');

  // scaffold 実行
  try {
    await scaffold(remoteName, targetDir, answers);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(chalk.red(`エラー: scaffold に失敗しました — ${message}`));
    process.exit(1);
  }

  // 完了メッセージ
  console.log(chalk.green(`  ✓ ${remoteName}/ を作成しました`));
  console.log(chalk.green('  ✓ 依存関係をインストールしました'));
  console.log('');
  console.log('  次のステップ:');
  console.log(chalk.cyan(`    cd ${remoteName}`));
  console.log(chalk.cyan(`    pnpm dev          # 開発サーバー起動（http://localhost:${answers.port}）`));
  console.log('');
}

main();
