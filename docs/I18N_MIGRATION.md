# i18next migration (incremental)

## Current state

- **Source of truth (interim):** `apps/web/utils/translations.ts` — nested `de` / `en` objects
- **Runtime:** `apps/web/i18n/init.ts` loads both locales into i18next (`translation` namespace)
- **App bridge:** `LanguageContext` keeps `t` typed from `translations.de` and calls `i18n.changeLanguage` when Redux language changes

## Using i18next in new code

```tsx
import { useTranslation } from 'react-i18next';

const { t } = useTranslation();
// Keys match nested paths, e.g. t('settings.headerTitle')
```

Existing components can keep `useLanguage().t` until migrated.

## Next steps (P2+)

1. Split `translations.ts` into `apps/web/locales/de/*.json` and `en/*.json` by domain (nav, settings, list, …)
2. Migrate high-churn screens first (Settings sections, Layout nav)
3. Remove monolithic `translations.ts` once coverage is complete
4. Add Vitest tests for missing keys (de/en parity)
