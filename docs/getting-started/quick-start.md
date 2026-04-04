# クイックスタート

3ステップで xium-mfe v2 リモートを作成し、開発サーバーを起動します。

## ステップ 1: プロジェクトを生成する

```bash
npx create-xium-mfe@latest my-remote
```

対話式プロンプトが表示されます。

```
  xium MFE リモートを作成します

? ポート番号 (3001): 3001
? 初期 exposes コンポーネント名 (Sample): Sample
? Tailwind CSS を使用しますか？ (Y/n): Y
```

- **ポート番号**: 開発サーバーのポート（複数リモートを同時開発する場合は重複しないように設定）
- **初期 exposes コンポーネント名**: 最初に生成されるコンポーネント名（大文字始まりの英数字）
- **Tailwind CSS**: 不要な場合は `n` を選択すると関連設定が除去される

## ステップ 2: ディレクトリに移動する

```bash
cd my-remote
```

## ステップ 3: 開発サーバーを起動する

```bash
pnpm dev
```

ブラウザで `http://localhost:3001` を開くと Dev Preview が表示されます。`[Dev Preview] my-remote remote` というタイトルの下に、生成されたサンプルコンポーネントが表示されていれば成功です。

## 開発コマンド

| コマンド | 説明 |
|---------|------|
| `pnpm dev` | 開発サーバー起動（HMR 有効） |
| `pnpm build` | TypeScript コンパイル + Vite ビルド |
| `pnpm preview` | ビルド + プレビューサーバー起動 |
| `pnpm test:e2e` | Playwright E2E テスト実行 |
| `pnpm lint` | ESLint によるコード検査 |

## 次のステップ

開発サーバーが起動したら、以下のガイドに進んでください。

- [プロジェクト構成](project-structure.md) --- ディレクトリ構成と各ファイルの役割を理解する
- [コンポーネント開発](../guides/developing-components.md) --- 公開コンポーネントを追加・実装する
- [環境変数の管理](../guides/environment-variables.md) --- API URL 等の環境変数を設定する
