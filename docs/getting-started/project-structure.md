# プロジェクト構成

CLI で生成されるリモートプロジェクトのディレクトリ構成と、各ファイルの役割を解説します。

## ディレクトリツリー

```
<remote-name>/
├── deploy/
│   ├── Dockerfile          # マルチステージ Docker ビルド
│   └── nginx.conf          # nginx 設定（CORS・キャッシュ・ヘルスチェック）
├── e2e/
│   └── sample.spec.ts      # Playwright E2E テスト
├── lib/
│   ├── federation.ts       # Module Federation 設定ヘルパー（createFederation / createMfeConfig）
│   └── mfe-env.ts          # ランタイム環境変数ヘルパー（createEnv）
├── public/
│   ├── env.js              # ローカル環境変数（gitignore 対象）
│   └── env.js.template     # k8s 用環境変数テンプレート
├── src/
│   ├── exposes/            # 外部公開コンポーネント（★ 主な編集対象）
│   │   └── Sample.tsx
│   ├── App.tsx             # Dev Preview 用ルートコンポーネント
│   ├── env.ts              # 環境変数定義（★ 環境変数追加時に編集）
│   ├── index.css           # グローバルCSS（Tailwind ディレクティブ）
│   ├── main.tsx            # React エントリーポイント
│   └── vite-env.d.ts       # Vite 型定義
├── .gitignore
├── eslint.config.js        # ESLint 設定
├── index.html              # HTML テンプレート（env.js の読み込み含む）
├── package.json
├── playwright.config.ts    # Playwright E2E テスト設定
├── tsconfig.json           # TypeScript 設定（strict モード有効）
└── vite.config.ts          # Vite + Module Federation 設定（★ exposes 追加時に編集）
```

## 触るファイル / 触らないファイル

### 日常的に触るファイル

| ファイル | 編集タイミング |
|---------|-------------|
| `src/exposes/*.tsx` | コンポーネントの追加・実装 |
| `vite.config.ts` | 新しい exposes の登録 |
| `src/env.ts` | 環境変数の追加 |
| `src/App.tsx` | Dev Preview に新しいコンポーネントを追加 |
| `public/env.js` | ローカル開発用の環境変数値を設定 |
| `public/env.js.template` | k8s 用の環境変数プレースホルダを追加 |
| `e2e/*.spec.ts` | E2E テストの追加・修正 |

### 基本的に触らないファイル

| ファイル | 理由 |
|---------|------|
| `lib/federation.ts` | Module Federation の設定ロジック。変更は全リモートに影響する |
| `lib/mfe-env.ts` | 環境変数ヘルパー。API は安定しており変更不要 |
| `deploy/Dockerfile` | Docker ビルド設定。APP_NAME のみ引数で変更可能 |
| `deploy/nginx.conf` | nginx 設定。CORS・キャッシュポリシーは標準で最適化済み |
| `index.html` | env.js の読み込みが含まれるため構造を変えない |
| `src/main.tsx` | React のエントリーポイント。通常変更不要 |

---

**次に読む**: [コンポーネント開発](../guides/developing-components.md) | [環境変数の管理](../guides/environment-variables.md)
