FROM node:26.12.1-alpine3.24 AS deps

WORKDIR /opt
RUN npm install -g pnpm
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY subgraph/package.json ./subgraph/
COPY bridge/package.json ./bridge/
RUN pnpm install --prod --frozen-lockfile --filter bridge...

FROM node:26.12.1-alpine3.24

WORKDIR /opt/bridge

COPY --from=deps /opt /opt
COPY subgraph/src /opt/subgraph/src
COPY bridge/schema.graphql ./
COPY bridge/src ./src

USER 10001

ENTRYPOINT ["node", "src/main.ts"]
