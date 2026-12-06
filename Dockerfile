# syntax=docker/dockerfile:1.7
# ╔══════════════════════════════════════════════════════════════════╗
# ║  DisinfoDesk — Production Docker Image                         ║
# ║  Serves the CI-built Vite bundle via nginx (no in-image build)   ║
# ╚══════════════════════════════════════════════════════════════════╝
#
# Local: pnpm run build:root && docker build -t disinfodesk:local .
# CI:   downloads the dist-root artifact, then builds this image.

# nginx 1.30 stable branch; Dependabot updates tag and digest together.
FROM nginx:1.30.8-alpine@sha256:8eb04fe3b385090e9aa02961f77398ad09b6bf33ab07f6669a5bb7acce22c0d3 AS production

# Security: run as non-root
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf

# Pre-built PWA bundle (root target, from pnpm run build:root / CI artifact)
COPY apps/web/dist-root /usr/share/nginx/html
COPY LICENSE NOTICE /usr/share/doc/disinfodesk/

RUN chown -R appuser:appgroup /usr/share/nginx/html && \
    chown -R appuser:appgroup /var/cache/nginx && \
    chown -R appuser:appgroup /var/log/nginx && \
    touch /var/run/nginx.pid && \
    chown appuser:appgroup /var/run/nginx.pid

USER appuser

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
