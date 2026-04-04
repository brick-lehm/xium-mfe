# リモートの作成

`create-xium-mfe` CLI を使って新しいリモートプロジェクトを scaffold する手順を解説します。

## 実行フロー

```mermaid
sequenceDiagram
    actor Dev as 開発者
    participant CLI as create-xium-mfe
    participant FS as ファイルシステム
    participant PM as pnpm

    Dev->>CLI: npx create-xium-mfe@latest my-remote
    CLI->>Dev: 対話式プロンプト（ポート、exposes 等）
    Dev->>CLI: 回答
    CLI->>FS: テンプレートを展開・プレースホルダ置換
    CLI->>PM: pnpm install
    CLI->>FS: git init
    CLI->>Dev: 完了メッセージ + 次のステップ
```

## コマンド

```bash
npx create-xium-mfe@latest <remote-name>
```

リモート名は**英小文字・数字・ハイフンのみ**使用可能です（先頭は英小文字）。

```
✓ my-checkout
✓ plan-selector
✓ user-profile
✗ MyCheckout      （大文字不可）
✗ 1st-remote      （先頭は英小文字）
✗ my_checkout     （アンダースコア不可）
```

## 対話式プロンプト

```
$ npx create-xium-mfe@latest my-checkout

  xium MFE リモートを作成します

? ポート番号 (3001): 3002
? 初期 exposes コンポーネント名 (Sample): Checkout
? Tailwind CSS を使用しますか？ (Y/n): Y

  ✓ my-checkout/ を作成しました
  ✓ 依存関係をインストールしました

  次のステップ:
    cd my-checkout
    pnpm dev          # 開発サーバー起動（http://localhost:3002）
```

### 各項目の説明

| 項目 | デフォルト | 説明 |
|------|----------|------|
| ポート番号 | `3001` | Vite 開発サーバーのポート。1024〜65535 の範囲で指定。複数リモートを同時開発する場合は重複しないように設定する |
| 初期 exposes コンポーネント名 | `Sample` | 最初に生成される公開コンポーネントの名前。大文字始まりの英数字（PascalCase）で指定する |
| Tailwind CSS | `Yes` | `No` を選択すると `@tailwindcss/vite` と `tailwindcss` が `package.json` と `vite.config.ts` から除去される |

## 生成されるファイル

CLI は以下の処理を行います。

1. **テンプレートをコピー**: `template/` の内容をターゲットディレクトリにコピー
2. **プレースホルダを置換**:
   - `package.json` の `name` → リモート名
   - `vite.config.ts` の `name`, `port`, `exposes` → 入力値
   - `playwright.config.ts` のポート番号 → 入力値
   - `src/App.tsx` の import 文・コンポーネント名・Dev Preview タイトル → 入力値
   - `src/env.ts` の環境変数プレフィックス → リモート名（大文字・ハイフンをアンダースコアに変換）
   - `src/exposes/Sample.tsx` → コンポーネント名でリネーム（型名・変数名も置換）
   - `e2e/sample.spec.ts` → コンポーネント名でリネーム
3. **条件付き除去**: Tailwind CSS 不使用時に関連ファイル・設定を除去
4. **`pnpm install`** を実行
5. **`git init`** で Git リポジトリを初期化

### 環境変数プレフィックスの変換例

リモート名が `my-checkout` の場合:

- `SAMPLE_API_URL` → `MY_CHECKOUT_API_URL`

---

**次に読む**: [コンポーネント開発](developing-components.md) | [プロジェクト構成](../getting-started/project-structure.md)
