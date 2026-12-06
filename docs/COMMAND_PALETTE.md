# Command Palette Registration Contract

This document defines how DisinfoDesk routes register contextual actions in the app-wide Command Palette (`Ctrl+K` / `Cmd+K`, `#474`).

## Architecture Overview

- **Global routes & workspace commands** live in [`apps/web/utils/commandRegistry.ts`](../apps/web/utils/commandRegistry.ts). Every canonical route in `NAV_GROUPS` is mapped automatically to a `nav-<id>` command with bilingual DE/EN aliases.
- **Route-scoped contextual commands** live in [`apps/web/utils/contextualCommands.ts`](../apps/web/utils/contextualCommands.ts) and are composed per route in [`apps/web/hooks/useRouteCommands.ts`](../apps/web/hooks/useRouteCommands.ts) (Archive, Theory Detail, Author Library, Media & Culture, Media Detail) and [`apps/web/hooks/useWorkspaceRouteCommands.ts`](../apps/web/hooks/useWorkspaceRouteCommands.ts) (Generator, The Vault, Settings).
- **Presentation & keyboard orchestration** live in [`apps/web/hooks/useCommandPalette.ts`](../apps/web/hooks/useCommandPalette.ts) and [`apps/web/components/OmniSearch.tsx`](../apps/web/components/OmniSearch.tsx).

## Registering Route Commands

Use `useRegisterContextualCommands(commands)` inside a route-specific hook (see `useArchiveRouteCommands` in `useRouteCommands.ts`):

1. **Memoize** the `commands` array with `useMemo` and wrap action callbacks in `useCallback` so unrelated renders do not churn the external store.
2. **Use unique `ctx-<route>-<action>` IDs.** Duplicates are ignored by the registry snapshot.
3. **Only register genuinely supported actions.** Never register dead controls, unverified shortcuts, destructive resets without confirmation, or automatic billable AI calls.
4. **Gate conditional actions honestly.** For example, only register "Clear Active Filters" when at least one filter is active, or "Edit in Theory Lab" when `theory.isUserCreated` is true.
5. **Provide bilingual DE/EN aliases** alongside localized `title` and `subtitle` keys from `apps/web/locales/{en,de}/search.json`.

## Execution Safety & Privacy Boundaries

- **Automatic unmount cleanup:** `useRegisterContextualCommands` unregisters its `Symbol` source when the route unmounts.
- **Live execution-time recheck:** `executeContextualCommand(id)` looks up the command from the live mounted registry immediately before invoking `execute()`. If a route unmounted between render and activation, execution safely becomes a no-op.
- **Recent command storage:** Only validated global IDs in `KNOWN_COMMAND_IDS` are persisted in `disinfodesk:recent-commands` (bounded to 5 entries). Ephemeral contextual commands and user search text are never written to `localStorage`.
- **Untrusted query rendering:** Match highlighting uses pure React text slicing (`renderHighlightedText`) and `<mark>` nodes without `dangerouslySetInnerHTML`.
- **No automatic virtual keyboard pop-up:** Opening the palette focuses the non-editable dialog panel (`tabIndex={-1}`) rather than the `<input>`, so mobile/touch virtual keyboards stay closed until the user taps the search field. Arrow/Enter navigation and printable-key type-to-search still work immediately from a hardware keyboard.

## Local Ranking Order

`rankCommands` scores matches deterministically without network calls:

1. Exact title / ID / alias / subtitle match
2. Prefix and word-prefix match
3. Substring match
4. Multi-token match across title, subtitle, and aliases
5. Bounded 1-edit Damerau-Levenshtein typo fallback (for tokens with length `>= 4`)
6. Stable tie-break by `order`, then `id`
