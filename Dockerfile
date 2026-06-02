# syntax=docker/dockerfile:1.7
# ╔══════════════════════════════════════════════════════════════════╗
# ║  DisinfoDesk — Production Docker Image                         ║
# ║  Serves the CI-built Vite bundle via nginx (no in-image build)   ║
# ╚══════════════════════════════════════════════════════════════════╝
#
# Local: pnpm run build && docker build -t disinfodesk:local .
# CI:   downloads apps/web/dist artifact, then builds this image.

FROM nginx:1.27-alpine AS production

# Security: run as non-root
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup

COPY nginx.conf /etc/nginx/conf.d/default.conf

# Pre-built PWA bundle (from pnpm run build / CI artifact)
COPY apps/web/dist /usr/share/nginx/html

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
