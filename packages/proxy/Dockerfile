# ============================================================
# Stage 1: Dependencies
# Install all workspace dependencies via pnpm.
# ============================================================
FROM node:22-alpine AS deps

RUN corepack enable && corepack prepare pnpm@10.23.0 --activate

WORKDIR /app

# Copy monorepo manifest files first (cache layer)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json ./

# Copy package manifests for all workspace packages
COPY packages/shared/package.json ./packages/shared/
COPY packages/proxy/package.json ./packages/proxy/
COPY packages/dashboard/package.json ./packages/dashboard/

# Install all workspace dependencies
RUN pnpm install --frozen-lockfile

# ============================================================
# Stage 2: Build shared package
# ============================================================
FROM deps AS build-shared

WORKDIR /app

COPY packages/shared/ ./packages/shared/

# Build shared: prisma generate + tsc
RUN pnpm --filter @resonance-proxy/shared run build

# ============================================================
# Stage 3: Build proxy (TypeScript → dist/)
# ============================================================
FROM build-shared AS build-proxy

WORKDIR /app

COPY packages/proxy/ ./packages/proxy/
COPY policies/ ./policies/

RUN pnpm --filter @resonance-proxy/proxy run build

# ============================================================
# Stage 4: Production runtime
# ============================================================
FROM node:22-alpine AS runner

RUN corepack enable && corepack prepare pnpm@10.23.0 --activate

WORKDIR /app

# Security: run as non-root
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 proxyuser

ENV NODE_ENV=production

# Copy monorepo package manifests (needed for workspace resolution)
COPY --from=build-proxy /app/package.json ./
COPY --from=build-proxy /app/pnpm-workspace.yaml ./

# Copy shared package (built dist + prisma client + package-level node_modules)
COPY --from=build-proxy /app/packages/shared/dist ./packages/shared/dist
COPY --from=build-proxy /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=build-proxy /app/packages/shared/prisma ./packages/shared/prisma
COPY --from=build-proxy /app/packages/shared/node_modules ./packages/shared/node_modules

# Copy proxy built output + package-level node_modules (pnpm isolated linker)
COPY --from=build-proxy /app/packages/proxy/dist ./packages/proxy/dist
COPY --from=build-proxy /app/packages/proxy/package.json ./packages/proxy/package.json
COPY --from=build-proxy /app/packages/proxy/node_modules ./packages/proxy/node_modules

# Copy root node_modules (.pnpm virtual store + hoisted deps)
COPY --from=build-proxy /app/node_modules ./node_modules

# Copy governance policy files (default.yaml required at startup)
COPY --from=build-proxy /app/policies ./policies

RUN chown -R proxyuser:nodejs /app

USER proxyuser

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:3001/health 2>/dev/null || exit 1

CMD ["node", "packages/proxy/dist/server.js"]
