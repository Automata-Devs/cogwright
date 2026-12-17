# syntax=docker/dockerfile:1

FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-fund --no-audit
COPY drizzle ./drizzle
COPY src ./src
USER node
CMD ["node", "src/index.ts"]
