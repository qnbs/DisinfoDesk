# Security Policy

DisinfoDesk takes security seriously. This document explains how to report a vulnerability and what to expect.

## Supported Versions

| Version | Supported          |
|---------|--------------------|
| latest prerelease and `main` | ✅ fixes |
| 2.0.x   | ❌ defective, do not use |
| 1.x     | ❌ end-of-life     |

The project is in development. Fixes are made on `main` and shipped with the next (pre)release.

## Reporting a Vulnerability

**Do not file public GitHub issues for security reports.** Instead, contact the maintainer privately:

- **[Report a vulnerability privately](https://github.com/qnbs/DisinfoDesk/security/advisories/new)** (GitHub private vulnerability reporting)

Please include:

1. A description of the issue and its impact.
2. Reproduction steps (URL, browser, version, console output).
3. Whether the issue is already public anywhere.
4. Your preferred disclosure timeline (default: 90 days).

You will receive an acknowledgement within 7 days and an initial assessment within 14 days. If the report is confirmed, a fix is targeted within 30–90 days depending on severity, with the tightest window for actively exploited issues.

## Disclosure Policy

We follow **coordinated disclosure**: we will work with you on a fix, agree on a publication date, and credit you (if you wish) in the release notes and the GitHub Security Advisory. The default embargo is 90 days from initial report, shortened only if the issue is already public or actively exploited.

## Threat Model

| | |
| --- | --- |
| **What we protect** | API keys, which can cost money; chats, notes and analyses, which can reveal political or health-related interests; the integrity of the catalog and its sources |
| **Whom we expect** | Authors of hostile text that a user pastes or an AI returns; a compromised package or build; other pages on the same origin; people with access to the device |
| **Where trust ends** | Text of users, shared links and AI answers are untrusted until they are validated and sanitized. AI providers read what is sent to them. The desktop shell gives the page no more rights than a browser does |
| **What we rely on** | The browser and its Web Crypto, the operating system, GitHub for source, builds and hosting |
| **What we do not defend against** | A compromised browser, extension or device, and a provider that breaks its own terms. Pinned packages, reviews and attestations make a compromised build less likely and easier to detect. Once such a build runs, it can use the stored keys and data as the app does |

How each threat is met is described in [Hardening](#hardening-already-in-place); what remains open is in [Known and Accepted Limits](#known-and-accepted-limits).

## In Scope

DisinfoDesk is a **client-only PWA** (no backend, no server). Reports are welcome on:

- **Client-side XSS** in any component that renders user-controlled or AI-returned content.
- **CSP bypasses** via inline scripts, plugin XSS, or unsafe `dangerouslySetInnerHTML` usage.
- **Crypto correctness** in `services/secureApiKeyService.ts` (AES-256-GCM, IV randomness, key handling).
- **API-key leakage** through error messages, telemetry, console output, IndexedDB exposure, or storage in `localStorage`/`sessionStorage`.
- **Service Worker poisoning** — cache attacks, SW update bypasses, response tampering.
- **Prompt-injection escapes** in `services/aiGuardService.ts` that allow AI output to bypass DOMPurify.
- **Supply chain** — dependency-confusion, lockfile tampering, malicious post-install hooks.
- **Tauri desktop** — IPC security, `tauri.conf.json` CSP, file-system access boundaries.

## Out of Scope

- **Network-level attacks** against the user's own ISP, browser, or operating system — those are not in our control.
- **Self-exploits** — actions a user takes against their own browser DevTools (Redux DevTools dispatching, IndexedDB editing) are not vulnerabilities.
- **API-provider issues** — bugs in Google Gemini, xAI Grok, Anthropic Claude, OpenRouter, or Ollama. Report those upstream.
- **Theoretical attacks without a concrete reproduction** — please demonstrate impact.
- **Vulnerabilities in unsupported versions** (1.x).
- **Denial of service via large user input** — the app is single-user and client-only; the user can refresh.

## Hardening Already in Place

For context, the following defenses are already shipped:

- AES-256-GCM with a fresh IV per encryption for API keys and vault records. The encryption keys are stored as non-extractable `CryptoKey` objects; browser engines that cannot store those keep the key in readable form.
- CSP injected at build time via `vite.config.ts` `cspPlugin`.
- Container image: response headers including Permissions-Policy (camera, geolocation and payment disabled, microphone limited to voice chat). GitHub Pages cannot send custom headers.
- DOMPurify-based sanitization in `services/aiGuardService.ts` for all AI-returned HTML.
- API-key checks before saving: characters, length and provider (xAI=`xai-*`, Anthropic=`sk-ant-*`, OpenRouter=`sk-or-*`), then a connection test. Logs and vault exports redact keys.
- Router-level Consent Guard enforcing age-gate and privacy-policy acceptance.
- No third-party trackers, no analytics, no cookies.

See `docs/SYSTEM_AUDIT_2026-12-01.md` for the most recent audit.

## Dependency Monitoring

- **Dependabot** watches npm, Cargo (`src-tauri/Cargo.lock`), GitHub Actions and the Docker base image.
- **Snyk** (`.github/workflows/snyk.yml`) scans the npm packages of `pnpm-lock.yaml`, including development packages, every week. It is a signal, not a merge gate. A run without a token is reported as skipped, and a run that read less than 90 % of the locked packages fails as invalid. **It does not cover Rust.**
- Exceptions are listed in `.snyk`, for development packages only, with a reason and an expiry date within 90 days.

## Known and Accepted Limits

- **Shared origin on GitHub Pages.** All Pages projects of one account share one origin, and with it IndexedDB, `localStorage` and caches. A script in another project of this account could use the stored encryption keys, decrypt API keys and vault records, or delete them. Prefixed names prevent accidental collisions, and non-extractable keys prevent copying them where the browser supports such keys; neither is isolation. The owner has accepted this risk (2026-12-01). Desktop app and container have their own origin.
- **Shared caches.** "Delete everything" also removes the three AI models of earlier versions from caches that other projects on the origin can use. Their address does not tell who stored them; another project that uses the same model has to download it again.
- **Scripts in the same origin.** A successful XSS attack can use the keys as the app does. There is no passphrase yet.
- **Device access.** Anyone who can use your browser profile can use the app and its keys.
- **The vault export is readable JSON.** It contains analyses, chats, satires and app state. Saved theory records can carry embedded images or image URLs. The export excludes the separate KeyVault and image-blob store.
- **AI providers** receive what you send to them, in readable form.

## Recognition

Researchers who report valid vulnerabilities are credited in the relevant release notes and GitHub Security Advisory unless they request anonymity.

We do not currently offer monetary bounties.
