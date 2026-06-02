# i18next migration

## Source of truth

| Path | Role |
|------|------|
| `apps/web/locales/de/*.json` | German strings by domain (19 namespaces) |
| `apps/web/locales/en/*.json` | English strings (must match de key paths) |
| `apps/web/locales/resources.ts` | `import.meta.glob` → `translations` object |
| `apps/web/utils/translations.ts` | Re-export barrel (existing imports keep working) |

Namespaces: `common`, `layout`, `nav`, `settings`, `list`, `chat`, `dashboard`, …

## Runtime

- `apps/web/i18n/init.ts` — i18next loads merged `translation` namespace per language
- `LanguageContext` — `language` / `setLanguage` + `i18n.changeLanguage` synced with Redux; legacy `t` object still available for unmigrated components

## Regenerate JSON from legacy TS (if needed)

```bash
node scripts/extract-locales.mjs
```

Only use when migrating bulk edits from an old monolithic file; normal workflow is edit JSON directly.

## New strings

1. Add key to **both** `locales/de/<namespace>.json` and `locales/en/<namespace>.json`
2. Run `pnpm run test:ci` — `translationParity.test.ts` fails on missing keys

## Using i18next in components

```tsx
import { useTranslation } from 'react-i18next';

const { t } = useTranslation();
t('settings.headerTitle'); // dot-separated path
```

**Migrated (PR #56):** `Layout.tsx`, entire `components/settings/*` stack, and all main pages:

`TheoryList`, `TheoryDetail`, `DebunkChat`, `Dashboard`, `Help`, `MediaCulture`, `MediaDetail`, `DatabaseManager`, `DangerousNarratives`, `ViralAnalysis`, `SatireGenerator`, `AuthorLibrary`, `AuthorDetail`, `TheoryEditor`, `OmniSearch`, `OnboardingTour`, `ReferencesModal`.

Still on `useLanguage()` only (language / setLanguage, no `t` object): `PrivacyPolicy`, `WhatsNewModal`, `FactCheckWizard`, `MyAnalyses`.

## Next steps

- Optional: migrate remaining hardcoded strings in `FactCheckWizard` / `MyAnalyses` to locale JSON
- Optional: per-namespace i18next `ns` instead of single merged tree
- Remove `scripts/extract-locales.mjs` once JSON is authoritative in git history
