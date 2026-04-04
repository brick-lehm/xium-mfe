# ── Stage 1: Builder ──
# リモート単体で完結するビルドステージ（workspace 不要）
FROM node:20-alpine AS builder

# pnpm セットアップ
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

# 依存関係インストール（キャッシュ活用のため package.json を先にコピー）
COPY package.json pnpm-lock.yaml ./
ARG NODE_AUTH_TOKEN
ENV NODE_AUTH_TOKEN=${NODE_AUTH_TOKEN}
RUN echo "//registry.npmjs.org/:_authToken=${NODE_AUTH_TOKEN}" > .npmrc && \
    pnpm install --frozen-lockfile && \
    rm -f .npmrc

# ソースコードをコピー
COPY . .

# env.js.template → env.js（プレースホルダ維持。ランタイムで envsubst が展開する）
RUN cp public/env.js.template public/env.js

# ビルド
RUN pnpm run build

# ── Stage 2: Runtime ──
# xiumjp/xium-mfe をベースに nginx で静的ファイルを配信する。
# vault-entrypoint と docker-entrypoint.sh はベースイメージに内包済み。
FROM xiumjp/xium-mfe:node20-ts5.8-alpine

# リモート名（nginx ルーティング・ヘルスチェックに使用）
ARG APP_NAME=app
ENV APP_NAME=${APP_NAME}

# nginx 設定
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf

# ビルド成果物を nginx 公開ディレクトリにコピー
COPY --from=builder /app/dist /usr/share/nginx/html/${APP_NAME}

# ヘルスチェック
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/${APP_NAME}/assets/remoteEntry.js || exit 1

EXPOSE 80
