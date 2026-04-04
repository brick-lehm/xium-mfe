# Docker ビルド

xium-mfe v2 の Dockerfile の構成、ビルド方法、マルチプラットフォーム対応、環境変数の注入について解説します。

## Dockerfile の構成

`deploy/Dockerfile` は 2 段階のマルチステージビルドで構成されています。

```mermaid
flowchart TD
    subgraph "Stage 1: Builder（node:20-alpine）"
        A["pnpm install"] --> B["COPY ソースコード"]
        B --> C["env.js.template → env.js コピー"]
        C --> D["pnpm run build"]
    end
    subgraph "Stage 2: Runtime（xiumjp/xium-mfe）"
        E["nginx.conf コピー"]
        F["dist/ を nginx 公開ディレクトリにコピー"]
        G["HEALTHCHECK 設定"]
    end
    D -->|"COPY --from=builder"| F
```

### Stage 1: Builder

```dockerfile
FROM node:20-alpine AS builder
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

COPY package.json pnpm-lock.yaml ./
ARG NODE_AUTH_TOKEN
ENV NODE_AUTH_TOKEN=${NODE_AUTH_TOKEN}
RUN echo "//registry.npmjs.org/:_authToken=${NODE_AUTH_TOKEN}" > .npmrc && \
    pnpm install --frozen-lockfile && \
    rm -f .npmrc

COPY . .
RUN cp public/env.js.template public/env.js
RUN pnpm run build
```

- `package.json` と `pnpm-lock.yaml` を先にコピーして依存関係をインストール（Docker レイヤーキャッシュの活用）
- `NODE_AUTH_TOKEN`: プライベート npm レジストリの認証トークン（ビルド引数で渡す）
- `env.js.template` を `env.js` にコピー（プレースホルダは維持。ランタイムで `envsubst` が展開する）

### Stage 2: Runtime

```dockerfile
FROM xiumjp/xium-mfe:node20-ts5.8-alpine

ARG APP_NAME=app
ENV APP_NAME=${APP_NAME}

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html/${APP_NAME}

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/${APP_NAME}/assets/remoteEntry.js || exit 1

EXPOSE 80
```

- ベースイメージ `xiumjp/xium-mfe:node20-ts5.8-alpine` には nginx, `vault-entrypoint`, `docker-entrypoint.sh`（envsubst 処理）が内包されている
- `APP_NAME`: nginx のルーティングパスとヘルスチェック URL に使用される
- ヘルスチェックは `remoteEntry.js` の配信を確認する

## ビルドコマンド

```bash
docker build \
  -f deploy/Dockerfile \
  --build-arg APP_NAME=my-remote \
  --build-arg NODE_AUTH_TOKEN=${NODE_AUTH_TOKEN} \
  -t my-remote:latest \
  .
```

v2 ではリモートディレクトリ単体で `docker build` が完結します。v1 のように workspace ルートからビルドする必要はありません。

## 実行

```bash
docker run -p 80:80 \
  -e MY_REMOTE_API_URL=https://api.example.com \
  my-remote:latest
```

`-e` フラグで渡した環境変数は、コンテナ起動時に `docker-entrypoint.sh` が `envsubst` で `env.js.template` から `env.js` を生成する際に展開されます。

## マルチプラットフォームビルド

Docker Buildx を使って arm64/amd64 の両アーキテクチャ向けにビルドします。

```bash
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  --build-arg APP_NAME=my-remote \
  --build-arg NODE_AUTH_TOKEN=${NODE_AUTH_TOKEN} \
  -t xiumjp/my-remote:latest \
  --push \
  .
```

- `--platform`: 対象のアーキテクチャを指定
- `--push`: ビルドと同時にレジストリにプッシュ（マルチプラットフォームビルドではローカル保存できないため）

## 環境変数の注入（envsubst パターン）

```
コンテナ起動時の処理フロー:
1. vault-entrypoint（ベースイメージ内蔵）が Vault からシークレットを取得
2. docker-entrypoint.sh が envsubst で env.js.template → env.js を生成
3. nginx が env.js を含む静的ファイルを配信
```

`env.js.template` のプレースホルダ（`${VAR_NAME}`）がシステム環境変数の値に置換されます。

## ヘルスチェック

```
GET http://localhost/${APP_NAME}/assets/remoteEntry.js
```

- 30秒間隔で確認
- タイムアウト: 3秒
- 起動猶予: 5秒
- リトライ: 3回

`remoteEntry.js` が配信されていることを確認します。このファイルが Module Federation の起点となるため、これが配信できていればリモートは正常に機能しています。

## nginx 設定のポイント

`deploy/nginx.conf` の主要な設定:

| 設定 | 説明 |
|------|------|
| `Access-Control-Allow-Origin: *` | ホストアプリからのクロスオリジンアクセスを許可 |
| `remoteEntry.js` のキャッシュ無効化 | `no-store, no-cache` でリモートの最新版を常に取得 |
| 静的アセットの長期キャッシュ | JS/CSS/画像に `expires 1y` + `public, immutable` |
| `/health`, `/ready` | ヘルスチェック・レディネスチェック用エンドポイント |
| `/stub_status` | nginx-prometheus-exporter 用メトリクス |

---

**次に読む**: [環境変数の管理](environment-variables.md) | [v1 からの移行ガイド](../migration/from-v1.md)
