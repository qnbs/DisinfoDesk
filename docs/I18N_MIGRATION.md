# i18next migration

## Source of truth

| Path | Role |
|------|------|
| `apps/web/locales/de/*.json` | German strings by domain namespace |
| `apps/web/locales/en/*.json` | English strings (must match de key paths) |
| `apps/web/locales/resources.ts` | `import.meta.glob` loader → `translations` object |
| `apps/web/utils/translations.ts` | Re-export barrel (existing imports keep working) |

Namespaces are loaded automatically from JSON filenames (23+ domains).

## Runtime

- `apps/web/i18n/init.ts` — i18next loads all namespaces merged into one `translation` tree per language (`keySeparator: '.'` → `t('settings.headerTitle')`)
- `LanguageContext` — **only** `language` / `setLanguage` synced with Redux + `i18n.changeLanguage`; no legacy `t` object

## Bilingual static data

For content fields like `descriptionDe` / `descriptionEn`, use:

```tsx
import { pickLocalized } from '@/utils/localizedContent';
pickLocalized(language, item.descriptionDe, item.descriptionEn);
```

## Regenerate JSON from legacy TS (if needed)

```bash
node scripts/extract-locales.mjs
```

Only use when migrating bulk edits from an old monolithic file; normal workflow is edit JSON directly.

## New strings

1. Add key to **both** `locales/de/<namespace>.json` and `locales/en/<namespace>.json`
2. Run `pnpm run test:ci` — `translationParity.test.ts` fails on missing keys

No manual import in `resources.ts` — new JSON files are picked up via glob.

## Using i18next in components

```tsx
import { useTranslation } from 'react-i18next';

const { t } = useTranslation();
t('settings.headerTitle');
```

**Migrated:** all UI surfaces including Layout, Settings, Help content, pages, modals, Onboarding, `AIDisclaimer`, OmniSearch, Dashboard situation report. Service prompts in `geminiService`, `aiOrchestrationService`, routing/fallback layers. Static bilingual data fields use `pickLocalized()` (`MediaDetail`, `MediaCulture`, `AuthorLibrary`, `TheoryEditor`, `OmniSearch`, `AuthorDetail`).

## Non-React code (services)

```ts
import { translate, buildDrVeritasSystemInstruction } from '@/i18n/translate';

translate('services.routing.missingGeminiKey', {}, language);
buildDrVeritasSystemInstruction(language, contextBrief);
```

Strings live in `locales/*/services.json`. Vitest loads i18n via `vitest.setup.ts`.

## Optional follow-ups

- True per-namespace i18next `ns` loading (currently merged tree — simpler key paths)
- Dual theory stores (`THEORIES_DE_FULL` / `entitiesDe`) — architectural, not i18n strings
