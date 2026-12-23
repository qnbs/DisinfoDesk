# i18next migration

## Source of truth

| Path | Role |
|------|------|
| `apps/web/locales/de/*.json` | German strings by domain namespace |
| `apps/web/locales/en/*.json` | English strings (must match de key paths) |
| `apps/web/locales/resources.ts` | `import.meta.glob` loader → `translations` object |
| `apps/web/utils/translations.ts` | Re-export barrel (existing imports keep working) |

Namespaces are loaded automatically from JSON filenames, except the texts of lazily loaded pages (`help`, `satire`, `whatsNew`): `apps/web/i18n/pages/<namespace>.ts` registers them with the module that uses them, so that they are not part of the first download.

## Runtime

- `apps/web/i18n/init.ts` — registers **per-domain namespaces** (`settings`, `nav`, …) **and** merged `translation` tree for legacy flat keys (`t('settings.headerTitle')`)
- `apps/web/i18n/buildResources.ts` — builds dual registration (`translation` + each JSON file)
- `apps/web/i18n/useDomainTranslation.ts` — scoped hook: `useDomainTranslation('settings')` → `t('headerTitle')`
- `LanguageContext` — **only** `language` / `setLanguage` synced with Redux + `i18n.changeLanguage`

### Key styles (both supported)

```tsx
// Legacy flat (defaultNS = translation)
t('settings.headerTitle');

// Domain-scoped namespace
const { t } = useDomainTranslation('settings');
t('headerTitle');
```

## Bilingual static data

For content fields like `descriptionDe` / `descriptionEn`, use:

```tsx
import { pickLocalized } from '@/utils/localizedContent';
pickLocalized(language, item.descriptionDe, item.descriptionEn);
```

For static theory corpora and locale enums:

```tsx
import { getStaticTheories, getCategoriesForLanguage } from '@/utils/theoryCatalog';
getStaticTheories(language);
```

Redux keeps dual theory entity stores (`entitiesDe` / `entitiesEn`) because `Theory.category` and `Theory.dangerLevel` are locale-specific display strings — not i18n JSON keys.

## Regenerate JSON from legacy TS (if needed)

```bash
node scripts/extract-locales.mjs
```

Only use when migrating bulk edits from an old monolithic file; normal workflow is edit JSON directly.

## New strings

1. Add key to **both** `locales/de/<namespace>.json` and `locales/en/<namespace>.json`
2. Run `pnpm run test:ci` — `translationParity.test.ts` fails on missing keys

No manual import in `resources.ts` — new JSON files are picked up via glob. Put a large namespace that only one lazy page uses under `i18n/pages/` instead, and exclude it in `resources.ts`.

## Using i18next in components

```tsx
import { useTranslation } from 'react-i18next';

const { t } = useTranslation();
t('settings.headerTitle');
```

**Migrated:** all UI surfaces including Layout, Settings, Help, pages, modals, Onboarding, `AIDisclaimer`, OmniSearch, Dashboard. Service prompts in `geminiService`, `aiOrchestrationService`, routing/fallback layers. Static bilingual fields use `pickLocalized()`. Theory locale switching uses `theoryCatalog` + Redux selectors.

## Non-React code (services)

```ts
import { translate, buildDrVeritasSystemInstruction } from '@/i18n/translate';

translate('services.routing.missingGeminiKey', {}, language);
buildDrVeritasSystemInstruction(language, contextBrief);
```

Strings live in `locales/*/services.json`. Vitest loads i18n via `vitest.setup.ts`.

## Optional follow-ups

- Lazy-loaded locale chunks per route (only if bundle size requires it)
- Unified bilingual `Theory` schema (single entity store) — large persist migration
