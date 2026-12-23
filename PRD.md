# PRD - DisinfoDesk

## 1. Product overview

DisinfoDesk is an offline-first PWA for analysing disinformation, conspiracy narratives and media sources with AI-supported workflows.
The product combines research, debunking, fact-checking, structured knowledge and teaching material.

## 2. Vision

Users recognise manipulative content faster, place it in context and refute it factually, without handing over their sensitive data.

DisinfoDesk is a distinctive, sophisticated, futuristic, visually impressive and scientifically responsible infotainment
and critical-research application, not a generic minimalist dashboard. It combines scientific integrity, functional
honesty and professional engineering with high-quality infotainment, creative expression, cinematic presentation, a
futuristic visual identity, engaging interactions and excellent usability (owner direction of 2026-12-02, #302).

## 3. Goals (business and product)

- Provide trustworthy, traceable analysis processes.
- Ensure local data sovereignty by default.
- Use AI support without carrying uncontrolled hallucinations into decisions.
- Keep performance and reliability high, also with weak or no connectivity.
- Preserve and elevate the app's creative personality: atmosphere, humour and showcase value are product qualities, as long as they deceive no one.

## 4. Non-goals

- No social network and no viral content platform.
- No server-side profiling or tracking infrastructure.
- No fully automatic "truth scoring" without a transparent derivation.

## 5. Audiences

- Media-literacy trainers, journalists, researchers, education.
- Critically minded users who need structured source checking.
- Teams that must work with sensitive analysis content locally and securely.

## 6. Core problems

- A heavy load of information of uneven source quality.
- The difficulty of connecting narratives, actors and mechanisms of spread.
- Little transparency in many AI answers, without a properly documented context.

## 7. Value proposition

- Structured analysis instead of mere prompting.
- Security by default (encrypted local storage).
- Deterministic workflows for repeatable results.
- Bilingual (German, English) output formats suitable for teaching.
- A memorable, engaging presentation that makes critical thinking attractive.

## 8. Functional requirements

### 8.1 Analysis of theories and narratives

- Capture, categorise, search and compare theories.
- Show the potential for harm and the dynamics of spread.
- Keep source references and counterarguments explicit.

### 8.2 AI interaction

- Support for several providers, with clear fallback paths.
- Streaming answers and traceable control of prompts.
- Validate AI output before it is stored or processed further.

### 8.3 Fact-check workflow

- A step-by-step wizard with a structure of evidence.
- A claim of the user's own is compared with the archive on the device and ends in a worksheet without a verdict.
- Exportable reports (for example PDF) for communication and archiving.

### 8.4 Data management

- A local vault with encryption, integrity checks and retention.
- Secure key management without hard-coded secrets.

### 8.5 UX and accessibility

- Responsive, mobile-first, operable by keyboard, clear focus states.
- Consistent UI semantics and comprehensible interaction patterns.
- Cinematic and animated elements are skippable and respect reduced motion.

## 9. Non-functional requirements

### 9.1 Security

- No secrets in source code, logs or unprotected storage.
- Store sensitive data only encrypted.
- Strict error handling without data leaks.

### 9.2 Performance

- Fast first interaction on average consumer hardware.
- Lazy loading, chunking and workers for compute-heavy tasks.

### 9.3 Reliability

- Deterministic tests (unit, integration, E2E).
- The build and test pipeline must never be made green by disabling tests.

### 9.4 Maintainability

- A modular architecture with KISS and DRY.
- File sizes within the target range (200–700 lines, where a split makes sense).

## 10. Architecture frame (high level)

- A frontend-first SPA (React, TypeScript, Vite).
- State orchestrated by the store (Redux Toolkit, RTK Query).
- A service layer for external integrations and persistence.
- A PWA layer for offline use and caching.
- A desktop wrapper with Tauri.
- Optional for development, no runtime dependency: the **graphify** knowledge graph in `graphify-out/` with its MCP server, and a local codegraph index; canonical guide: `docs/GRAPHIFY_MCP.md`.

## 11. Measures of success (KPIs)

- Test stability: flaky rate below 2 %.
- Build success rate on `main`: above 98 %.
- Mean time to resolve critical defects: below 48 hours.
- UX baseline: core accessibility checks without critical violations.
- Performance baseline: stable load times and no regressive peaks in bundle size.

## 12. Risks and countermeasures

- **AI hallucinations:** validation of answers, disclaimers, a duty to cite sources.
- **Growing complexity:** strict governance of rules and module boundaries.
- **Security regressions:** security rules and regular review gates.
- **Documentation drift:** fixed review dates for the PRD and the instructions.
- **Sterile de-slopping:** remove only deception, fabricated functionality, unsupported claims, defects and genuinely unnecessary complexity; never the creative identity (see `AGENTS.md`).

## 13. Release and quality criteria

- Lint, typecheck, unit and integration tests and E2E pass, or carry an explicit acceptance of the risk.
- No open blockers in security or data integrity.
- Updated documentation for relevant changes to the architecture or workflows.

## 14. Dependencies

- Availability of the AI providers and stability of their API contracts.
- Browser APIs (IndexedDB, WebCrypto, service worker) on the target platforms.
- Stability of CI/CD and compatibility of the toolchain.

## 15. Change management

- Document every larger architecture decision in an issue or pull request.
- When the scope changes: update the PRD first, then start the implementation.
