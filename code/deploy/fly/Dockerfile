# API Mira cho Fly.io. Build từ thư mục code/ (workspace npm):
#   fly deploy --config deploy/fly/fly.toml --dockerfile deploy/fly/Dockerfile .
#
# Máy chủ chạy bằng ts-node như trên máy (package.json: "start"), chỉ bỏ bước kiểm kiểu
# để khởi động nhanh: kiểm kiểu đã chạy ở `npm run typecheck` trước khi deploy.

FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY contract/package.json contract/
COPY api-client/package.json api-client/
COPY web/package.json web/
COPY be/package.json be/
RUN npm ci --workspace mira-be --include-workspace-root=false --ignore-scripts
COPY contract contract
COPY be/src be/src
COPY be/tsconfig.json be/tsconfig.json

WORKDIR /app/be
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8787 TS_NODE_TRANSPILE_ONLY=1
EXPOSE 8787
USER node
CMD ["npx", "ts-node", "src/index.ts"]
