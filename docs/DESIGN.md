# Design on one page

The app looks like a console for intelligence work: dark, luminous, precise, with humour. Why, and what must be kept, is in
[AGENTS.md](../AGENTS.md) (*Creative identity*) and the [creative audit](CREATIVE_AUDIT_2026-12-02.md). How to build it is in the
[design skill](../.agents/skills/disinfodesk-creative-remaster/SKILL.md).

## Rules

1. **Character over minimalism.** Keep names, icons, the skull, the globe and the boot console. "Cleaner" is not a reason.
2. **Effects may play, never deceive.** Decoration must not look like measured data.
3. **Dark and light are equal.** Use the tokens in [`theme.css`](../packages/ui/src/theme.css); no colour works only by luck in one of them.
4. **Readable first.** Contrast at WCAG 2.2 AA, measured by `contrast.test.ts` and axe. Colour is never the only signal.
5. **Phone and desktop are equal.** Nothing is cut off or scrolls sideways at 390 pixels. Targets are easy to hit with a thumb.
6. **Motion has a calm version.** With reduced motion, the content is there at once.
7. **Usable without a mouse.** Visible focus, sensible order, names for screen readers, changes announced.
8. **German and English say the same,** in short sentences and at the same temperature. Leave room for longer German words.
9. **Every state is designed:** empty, loading, error, offline, without a key. An error says what the user can do.
10. **Reuse before inventing.** Take the building blocks from [`components/ui`](../apps/web/components/ui/).

A visible change is finished when it was tried in the real app: skill [`verify`](../.agents/skills/verify/SKILL.md).
