FROM node:26.12.1-alpine3.24 AS deps

WORKDIR /opt/tasks
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

FROM node:26.12.1-alpine3.24

WORKDIR /opt/tasks

COPY --from=deps /opt/tasks/node_modules ./node_modules
COPY package.json schema.graphql ./
COPY migrations ./migrations
COPY src ./src

USER 10001

ENTRYPOINT ["node", "src/main.ts"]
