# syntax=docker/dockerfile:1.7
# ╔══════════════════════════════════════════════════════════════════╗
# ║  DisinfoDesk — Production Docker Image (pnpm v11)              ║
# ║  Multi-stage build: deps → build → nginx serve                 ║
# ╚══════════════════════════════════════════════════════════════════╝

# Stage 1: Dependencies
# Use glibc (bookworm-slim), not Alpine: Vite 8 / Rolldown needs @rolldown/binding-*-gnu
FROM node:22-bookworm-slim AS deps
WORKDIR /app

RUN corepack enable

# Copy dependency files first for layer caching
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store && \
    pnpm install --frozen-lockfile

# Stage 2: Build
FROM node:22-bookworm-slim AS builder
WORKDIR /app

RUN corepack enable

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml ./
COPY . .

# Build production bundle
RUN pnpm run build

# Stage 3: Serve with Nginx
FROM nginx:1.27-alpine AS production

# Security: run as non-root
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup

# Custom nginx config for SPA + security headers
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy build output
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

# Set correct ownership
RUN chown -R appuser:appgroup /usr/share/nginx/html && \
    chown -R appuser:appgroup /var/cache/nginx && \
    chown -R appuser:appgroup /var/log/nginx && \
    touch /var/run/nginx.pid && \
    chown appuser:appgroup /var/run/nginx.pid

USER appuser

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
