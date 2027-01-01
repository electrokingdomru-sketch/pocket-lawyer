FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build && npm test && npm run bench && npm prune --omit=dev --ignore-scripts --no-audit --no-fund
FROM node:24-bookworm-slim
WORKDIR /app
ENV POCKET_CONTAINER=1
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/packages ./packages
COPY --from=build /app/scripts/parser.ts ./scripts/parser.ts
COPY --from=build /app/docs/licenses ./docs/licenses
COPY server.ts package.json LICENSE NOTICE THIRD_PARTY_NOTICES.md ./
USER node
CMD ["node", "server.ts"]
