FROM oven/bun:1-alpine AS base
WORKDIR /app

# Install production dependencies using lockfile
FROM base AS deps
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

# Runtime image
FROM base AS runner
ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY src ./src

RUN mkdir -p /app/downloads/twitter /app/data \
  && chown -R bun:bun /app

USER bun

CMD ["bun", "run", "src/index.ts"]
