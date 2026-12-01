#!/usr/bin/env bash
# Verifies status, MIME type and security headers of a running container.
# Usage: container-headers.sh http://localhost:8080
set -euo pipefail
base="${1:?base URL required}"
fail=0

check() { # path expected-status expected-type expected-cache
  local path="$1" status="$2" type="$3" cache="$4" headers
  headers="$(curl -sS -o /dev/null -D - "$base$path" | tr -d '\r')"
  expect() { # description regex
    if ! grep -qiE "$2" <<<"$headers"; then echo "FAIL $path: $1"; fail=1; fi
  }
  expect "status $status" "^HTTP/[0-9.]+ $status"
  [ -z "$type" ] || expect "type $type" "^content-type: $type"
  [ -z "$cache" ] || expect "cache $cache" "^cache-control: .*$cache"
  expect "X-Frame-Options" '^x-frame-options: DENY$'
  expect "nosniff" '^x-content-type-options: nosniff$'
  expect "Referrer-Policy" '^referrer-policy: strict-origin-when-cross-origin$'
  expect "Permissions-Policy" '^permissions-policy: '
  expect "frame-ancestors" "^content-security-policy: frame-ancestors 'none'$"
  expect "Cross-Origin-Opener-Policy" '^cross-origin-opener-policy: same-origin$'
  if grep -qiE '^server: nginx/' <<<"$headers"; then echo "FAIL $path: server version exposed"; fail=1; fi
  echo "checked $path"
}

html="$(curl -sS "$base/")"
js="$(grep -oE '/assets/[^"]+\.js' <<<"$html" | head -1)"
css="$(grep -oE '/assets/[^"]+\.css' <<<"$html" | head -1)"
[ -n "$js" ] && [ -n "$css" ] || { echo "FAIL index.html references no root-based assets"; exit 1; }

check / 200 text/html no-cache
check "$js" 200 '(application|text)/javascript' immutable
check "$css" 200 text/css immutable
check /sw.js 200 '(application|text)/javascript' no-cache
check /registerSW.js 200 '(application|text)/javascript' no-cache
check /manifest.webmanifest 200 'application/manifest\+json' no-cache
check /icons/icon-192.png 200 image/png ''
check /some/app/route 200 text/html no-cache
check /assets/missing-00000000.js 404 '' ''
check /missing.js 404 '' ''
check /.env 404 '' ''
check /.git/config 404 '' ''

# A conditional request must keep the headers as well.
etag="$(curl -sS -o /dev/null -D - "$base$js" | tr -d '\r' | sed -n 's/^[Ee][Tt]ag: //p')"
not_modified="$(curl -sS -o /dev/null -D - -H "If-None-Match: $etag" "$base$js" | tr -d '\r')"
grep -qE '^HTTP/[0-9.]+ 304' <<<"$not_modified" || { echo 'FAIL expected 304'; fail=1; }
grep -qi '^x-content-type-options: nosniff$' <<<"$not_modified" || { echo 'FAIL 304 without nosniff'; fail=1; }

exit "$fail"
