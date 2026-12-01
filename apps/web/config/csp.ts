/**
 * Shared Content-Security-Policy directives (Web PWA + Tauri).
 */
export function buildContentSecurityPolicy(
  options?: { includeDevConnect?: boolean; delivery?: 'header' | 'meta' },
): string {
  const connectSrc = [
    "'self'",
    'https://generativelanguage.googleapis.com',
    'https://api.x.ai',
    'https://api.anthropic.com',
    'https://api.openai.com',
    'https://huggingface.co',
    'https://cdn-lfs.huggingface.co',
    'https://cdn-lfs-us-1.huggingface.co',
    // Ollama (local LLM) — user-configured endpoint, typically localhost
    'http://127.0.0.1:*',
    'http://localhost:*',
    'ws://127.0.0.1:*',
    'ws://localhost:*',
  ];

  if (options?.includeDevConnect) {
    connectSrc.push('ws://0.0.0.0:*', 'http://0.0.0.0:*');
  }

  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.githubusercontent.com",
    `connect-src ${connectSrc.join(' ')}`,
    "worker-src 'self' blob:",
    // Browsers ignore frame-ancestors in a meta tag and report it as an error.
    ...(options?.delivery === 'meta' ? [] : ["frame-ancestors 'none'"]),
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

export const PERMISSIONS_POLICY =
  'camera=(), microphone=(), geolocation=(), payment=()';
