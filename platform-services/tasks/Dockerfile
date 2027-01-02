FROM node:26.12.1-alpine3.24 AS deps

WORKDIR /opt
RUN npm install -g pnpm
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY subgraph/package.json ./subgraph/
COPY tasks/package.json ./tasks/
RUN pnpm install --prod --frozen-lockfile --filter tasks...

FROM node:26.12.1-alpine3.24

WORKDIR /opt/tasks

COPY --from=deps /opt /opt
COPY subgraph/src /opt/subgraph/src
COPY tasks/schema.graphql ./
COPY tasks/migrations ./migrations
COPY tasks/src ./src

USER 10001

ENTRYPOINT ["node", "src/main.ts"]
