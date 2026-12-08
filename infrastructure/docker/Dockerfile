# syntax=docker/dockerfile:1
# Build context: repository root. Build targets: website, management, api, discord-bot.
FROM node:26.13.1-slim AS dependencies
WORKDIR /workspace
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm install --global pnpm@12.26.0
COPY . .
RUN pnpm install --frozen-lockfile

FROM dependencies AS website-build
RUN pnpm exec turbo run build --filter=@carter-family/website...
RUN mkdir -p apps/website/public

FROM node:26.13.1-slim AS website
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=website-build --chown=node:node /workspace/apps/website/.next/standalone ./
COPY --from=website-build --chown=node:node /workspace/apps/website/.next/static ./apps/website/.next/static
COPY --from=website-build --chown=node:node /workspace/apps/website/public ./apps/website/public
USER node
EXPOSE 3000
CMD ["node", "apps/website/server.js"]

FROM dependencies AS management-build
RUN pnpm exec turbo run build --filter=@carter-family/management...
RUN mkdir -p apps/management/public

FROM node:26.13.1-slim AS management
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3001
COPY --from=management-build --chown=node:node /workspace/apps/management/.next/standalone ./
COPY --from=management-build --chown=node:node /workspace/apps/management/.next/static ./apps/management/.next/static
COPY --from=management-build --chown=node:node /workspace/apps/management/public ./apps/management/public
USER node
EXPOSE 3001
CMD ["node", "apps/management/server.js"]

FROM dependencies AS api-build
RUN pnpm exec turbo run build --filter=@carter-family/api...
RUN pnpm --filter @carter-family/api deploy --prod /out

FROM node:26.13.1-slim AS api
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4000
COPY --from=api-build --chown=node:node /out ./
USER node
EXPOSE 4000
CMD ["node", "dist/index.js"]

FROM dependencies AS discord-bot-build
RUN pnpm exec turbo run build --filter=@carter-family/discord-bot...
RUN pnpm --filter @carter-family/discord-bot deploy --prod /out

FROM node:26.13.1-slim AS discord-bot
WORKDIR /app
ENV NODE_ENV=production
COPY --from=discord-bot-build --chown=node:node /out ./
USER node
# Phase 02: the program intentionally never calls Discord client.login().
CMD ["node", "dist/index.js"]
