import path from 'node:path';
import { execSync } from 'node:child_process';
import fs from 'fs-extra';
import type { ScaffoldAnswers } from './prompts.js';

/**
 * テンプレートを展開し、プレースホルダを置換して新規リモートを生成する
 */
export async function scaffold(
  remoteName: string,
  targetDir: string,
  answers: ScaffoldAnswers,
): Promise<void> {
  // npm publish 時: cli/template/ にコピーされる（package.json files フィールド参照）
  // 開発時（monorepo）: cli/../template/ を参照
  const pkgRoot = path.resolve(import.meta.dirname, '..'); // dist/ → cli/
  const publishedTemplate = path.join(pkgRoot, 'template');
  const monorepoTemplate = path.resolve(pkgRoot, '..', 'template');
  const templateDir = fs.existsSync(publishedTemplate)
    ? publishedTemplate
    : monorepoTemplate;

  // 1. テンプレートディレクトリを対象ディレクトリにコピー
  await fs.copy(templateDir, targetDir);

  // 2. プレースホルダ置換
  await replaceInPackageJson(targetDir, remoteName, answers);
  await replaceInViteConfig(targetDir, remoteName, answers);
  await replaceInPlaywrightConfig(targetDir, answers);
  await replaceInApp(targetDir, remoteName, answers);
  await replaceInEnv(targetDir, remoteName);
  await renameExposesComponent(targetDir, answers);
  await renameE2eSpec(targetDir, answers);

  // 3. 条件付き除去
  if (!answers.useTailwind) {
    await removeTailwind(targetDir);
  }
  // 4. pnpm install
  execSync('pnpm install', { cwd: targetDir, stdio: 'ignore' });

  // 5. git init
  execSync('git init', { cwd: targetDir, stdio: 'ignore' });
}

// ── package.json ──

async function replaceInPackageJson(
  targetDir: string,
  remoteName: string,
  _answers: ScaffoldAnswers,
): Promise<void> {
  const filePath = path.join(targetDir, 'package.json');
  const content = await fs.readJson(filePath);
  content.name = remoteName;
  // devサーバーポートは vite.config.ts が管理するため package.json の scripts は変更不要
  await fs.writeJson(filePath, content, { spaces: 2 });
}

// ── vite.config.ts ──

async function replaceInViteConfig(
  targetDir: string,
  remoteName: string,
  answers: ScaffoldAnswers,
): Promise<void> {
  const filePath = path.join(targetDir, 'vite.config.ts');
  let content = await fs.readFile(filePath, 'utf-8');

  // ポート番号を置換: const port = 3001;
  content = content.replace(
    /const port = \d+;/,
    `const port = ${answers.port};`,
  );

  // name を置換: name: 'sample'
  content = content.replace(
    /name: 'sample'/,
    `name: '${remoteName}'`,
  );

  // exposes のキーとパスを置換: './Sample': './src/exposes/Sample'
  content = content.replace(
    /'\.\/(Sample)': '\.\/src\/exposes\/Sample'/,
    `'./${answers.componentName}': './src/exposes/${answers.componentName}'`,
  );

  await fs.writeFile(filePath, content, 'utf-8');
}

// ── playwright.config.ts ──

async function replaceInPlaywrightConfig(
  targetDir: string,
  answers: ScaffoldAnswers,
): Promise<void> {
  const filePath = path.join(targetDir, 'playwright.config.ts');
  let content = await fs.readFile(filePath, 'utf-8');

  // ポート番号を置換
  content = content.replace(/port: 3001/g, `port: ${answers.port}`);
  content = content.replace(
    /http:\/\/localhost:3001/,
    `http://localhost:${answers.port}`,
  );

  await fs.writeFile(filePath, content, 'utf-8');
}

// ── src/App.tsx ──

async function replaceInApp(
  targetDir: string,
  remoteName: string,
  answers: ScaffoldAnswers,
): Promise<void> {
  const filePath = path.join(targetDir, 'src', 'App.tsx');
  let content = await fs.readFile(filePath, 'utf-8');

  // import 文を置換
  content = content.replace(
    /import Sample from '\.\/exposes\/Sample'/,
    `import ${answers.componentName} from './exposes/${answers.componentName}'`,
  );

  // JSX 内のコンポーネント使用を置換
  content = content.replace(/<Sample \/>/g, `<${answers.componentName} />`);

  // Dev Preview のリモート名を置換
  content = content.replace(
    /\[Dev Preview\] sample remote/,
    `[Dev Preview] ${remoteName} remote`,
  );

  await fs.writeFile(filePath, content, 'utf-8');
}

// ── src/env.ts ──

async function replaceInEnv(
  targetDir: string,
  remoteName: string,
): Promise<void> {
  const filePath = path.join(targetDir, 'src', 'env.ts');
  let content = await fs.readFile(filePath, 'utf-8');

  // 環境変数のプレフィックスを置換: SAMPLE_ → REMOTE_NAME_（大文字・ハイフンをアンダースコアに）
  const envPrefix = remoteName.toUpperCase().replace(/-/g, '_');
  content = content.replace(/SAMPLE_/g, `${envPrefix}_`);

  await fs.writeFile(filePath, content, 'utf-8');
}

// ── exposes コンポーネントのリネーム ──

async function renameExposesComponent(
  targetDir: string,
  answers: ScaffoldAnswers,
): Promise<void> {
  if (answers.componentName === 'Sample') return;

  const srcFile = path.join(targetDir, 'src', 'exposes', 'Sample.tsx');
  const destFile = path.join(targetDir, 'src', 'exposes', `${answers.componentName}.tsx`);

  let content = await fs.readFile(srcFile, 'utf-8');

  // 型名・コンポーネント名・JSDoc を置換
  content = content.replace(/SampleProps/g, `${answers.componentName}Props`);
  content = content.replace(/const Sample:/g, `const ${answers.componentName}:`);
  content = content.replace(/export default Sample/g, `export default ${answers.componentName}`);
  content = content.replace(/サンプル公開コンポーネント/, `${answers.componentName} 公開コンポーネント`);

  await fs.writeFile(destFile, content, 'utf-8');
  await fs.remove(srcFile);
}

// ── e2e テストのリネーム ──

async function renameE2eSpec(
  targetDir: string,
  answers: ScaffoldAnswers,
): Promise<void> {
  if (answers.componentName === 'Sample') return;

  const componentLower = answers.componentName.toLowerCase();
  const srcFile = path.join(targetDir, 'e2e', 'sample.spec.ts');
  const destFile = path.join(targetDir, 'e2e', `${componentLower}.spec.ts`);

  let content = await fs.readFile(srcFile, 'utf-8');

  // テスト名のコンポーネント名を置換
  content = content.replace(/Sample/g, answers.componentName);

  await fs.writeFile(destFile, content, 'utf-8');
  await fs.remove(srcFile);
}

// ── Tailwind CSS 除去 ──

async function removeTailwind(targetDir: string): Promise<void> {
  // vite.config.ts から tailwindcss プラグインを除去
  const viteConfigPath = path.join(targetDir, 'vite.config.ts');
  let viteContent = await fs.readFile(viteConfigPath, 'utf-8');

  // import 行を除去
  viteContent = viteContent.replace(
    /import tailwindcss from '@tailwindcss\/vite';\n/,
    '',
  );
  // plugins 配列から tailwindcss() を除去
  viteContent = viteContent.replace(/\s*tailwindcss\(\),?\n/, '\n');

  await fs.writeFile(viteConfigPath, viteContent, 'utf-8');

  // package.json から tailwind 関連依存を除去
  const pkgPath = path.join(targetDir, 'package.json');
  const pkg = await fs.readJson(pkgPath);
  delete pkg.dependencies?.['tailwindcss'];
  delete pkg.dependencies?.['@tailwindcss/vite'];
  await fs.writeJson(pkgPath, pkg, { spaces: 2 });
}

