# ============================================================
# Stage 1: Dependencies
# Install all dependencies (including dev) for the build step.
# We copy the full monorepo structure so pnpm workspaces resolve.
# ============================================================
FROM node:22-alpine AS deps

RUN corepack enable && corepack prepare pnpm@10.23.0 --activate

WORKDIR /app

# Copy monorepo manifest files first (cache layer)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json ./

# Copy package manifests for all workspace packages
COPY packages/shared/package.json ./packages/shared/
COPY packages/dashboard/package.json ./packages/dashboard/
COPY packages/proxy/package.json ./packages/proxy/

# Install all workspace dependencies
RUN pnpm install --frozen-lockfile

# ============================================================
# Stage 2: Build shared package (Prisma generate + tsc)
# ============================================================
FROM deps AS build-shared

WORKDIR /app

# Copy shared source + prisma schema
COPY packages/shared/ ./packages/shared/

# Build shared: prisma generate + tsc → produces dist/
RUN pnpm --filter @resonance-proxy/shared run build

# ============================================================
# Stage 3: Build dashboard (next build)
# ============================================================
FROM build-shared AS build-dashboard

WORKDIR /app

# Copy dashboard source
COPY packages/dashboard/ ./packages/dashboard/

# Set dummy DATABASE_URL so prisma client import doesn't crash during next build
# The real value is injected at runtime
ENV DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"
ENV NEXT_TELEMETRY_DISABLED=1

RUN pnpm --filter @resonance-proxy/dashboard run build

# ============================================================
# Stage 4: Production runtime
# ============================================================
FROM node:22-alpine AS runner

RUN corepack enable && corepack prepare pnpm@10.23.0 --activate

WORKDIR /app

# Security: run as non-root
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Copy built shared dist (Prisma client included)
COPY --from=build-dashboard /app/packages/shared/dist ./packages/shared/dist
COPY --from=build-dashboard /app/packages/shared/package.json ./packages/shared/package.json
# Copy Prisma schema
COPY --from=build-dashboard /app/packages/shared/prisma ./packages/shared/prisma
# Copy package-level node_modules (pnpm isolated linker)
COPY --from=build-dashboard /app/packages/shared/node_modules ./packages/shared/node_modules
# Copy root node_modules (.pnpm virtual store)
COPY --from=build-dashboard /app/node_modules ./node_modules

# Copy Next.js build output
COPY --from=build-dashboard /app/packages/dashboard/.next/standalone ./packages/dashboard/.next/standalone
COPY --from=build-dashboard /app/packages/dashboard/.next/static ./packages/dashboard/.next/standalone/packages/dashboard/.next/static

COPY --from=build-dashboard /app/packages/dashboard/package.json ./packages/dashboard/package.json
COPY --from=build-dashboard /app/package.json ./package.json

RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health 2>/dev/null || exit 1

# Next.js standalone server
CMD ["node", "packages/dashboard/.next/standalone/packages/dashboard/server.js"]
