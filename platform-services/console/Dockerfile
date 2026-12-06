# build context is platform-services/: relay-compiler checks against graph/supergraph/schema.graphql
FROM node:26.12.1-slim AS builder
RUN npm install -g corepack@0.36.0 && corepack enable
WORKDIR /app/console

COPY console/package.json console/pnpm-lock.yaml console/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY graph/supergraph/schema.graphql /app/graph/supergraph/
COPY console ./
RUN pnpm build

FROM nginxinc/nginx-unprivileged:1.31-alpine
ENV NGINX_ENVSUBST_OUTPUT_DIR=/tmp CONTAINER_IMAGE_VERSION=dev
COPY console/nginx.conf.template /etc/nginx/templates/default.conf.template
RUN echo 'include /tmp/default.conf;' > /etc/nginx/conf.d/default.conf
COPY --from=builder /app/console/dist /usr/share/nginx/html
EXPOSE 8080
