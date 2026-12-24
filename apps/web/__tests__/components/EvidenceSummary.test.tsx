import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import i18n from '@/i18n/init';
import settingsReducer from '@/store/slices/settingsSlice';
import { EvidenceParts } from '@/components/EvidenceParts';
import { EvidenceSummary } from '@/components/EvidenceSummary';
import de from '@/locales/de/evidence.json';
import en from '@/locales/en/evidence.json';
import { toTheoryDetail } from '@/services/analysisResult';
import { EVIDENCE_TIERS, type TheoryDetail } from '@/types';
import { getStaticTheories } from '@/utils/theoryCatalog';

const store = configureStore({ reducer: { settings: settingsReducer } });
const detail = toTheoryDetail(getStaticTheories('en')[0], {
  text: JSON.stringify({ claims: ['C1', 'C2'], fullDescription: 'D', evidenceFor: 'F', evidenceAgainst: 'A', expertView: 'E', uncertainty: 'U', evidenceTier: 'DOCUMENTED' }),
  provider: 'anthropic', model: 'some-model',
});
const show = (node: React.ReactNode) => render(<Provider store={store}>{node}</Provider>).container.textContent ?? '';

afterEach(cleanup);

describe.each([['de', de], ['en', en]] as const)('EvidenceSummary (%s)', (language, strings) => {
  it.each(EVIDENCE_TIERS)('explains %s and says that nobody has verified it', async (evidenceTier) => {
    await i18n.changeLanguage(language);
    const text = show(<EvidenceSummary detail={{ ...detail, evidenceTier }} />);
    expect(text).toContain(strings.tiers[evidenceTier].label);
    expect(text).toContain(strings.tiers[evidenceTier].text);
    expect(text).toContain('some-model');
    expect(text).toMatch(/Niemand hat sie geprüft|Nobody has verified it/);
    expect(text).toContain(strings.notRetrieved);
  });

  it('lists the claims and says when a search was used', async () => {
    await i18n.changeLanguage(language);
    const text = show(<EvidenceSummary detail={{ ...detail, origin: { ...detail.origin!, retrieved: true } }} />);
    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['C1', 'C2']);
    expect(text).toContain(strings.retrieved);
    expect(text).not.toContain(strings.outdated);
  });

  it('names host and cost only if they were reported', async () => {
    await i18n.changeLanguage(language);
    const heading = (text: string) => text.split('{{')[0];
    const text = show(<EvidenceSummary detail={{ ...detail, origin: { ...detail.origin!, provider: 'openrouter', host: 'Example Host', costUsd: 0.00042 } }} />);
    expect(text).toContain('OpenRouter');
    expect(text).toContain(strings.madeBy.host.replace('{{host}}', 'Example Host'));
    expect(text).toMatch(/0[.,]00042/);
    cleanup();
    const without = show(<EvidenceSummary detail={detail} />);
    expect(without).not.toContain(heading(strings.madeBy.host));
    expect(without).not.toContain(heading(strings.madeBy.cost));
  });

  it('marks analyses of the earlier method, and invents no assessment for them', async () => {
    await i18n.changeLanguage(language);
    const { claims, evidenceTier, origin, ...old } = detail;
    expect([claims, evidenceTier, origin].every(Boolean)).toBe(true);
    const text = show(<EvidenceSummary detail={old as TheoryDetail} />);
    expect(text).toContain(strings.outdated);
    expect(text).toContain(strings.retrievalUnknown);
    expect(text).not.toContain(strings.notRetrieved);
    expect(text).not.toContain(strings.tierLabel);
  });
});

describe('EvidenceParts', () => {
  it('shows evidence in favour and against in the same way', async () => {
    await i18n.changeLanguage('en');
    show(<EvidenceParts detail={detail} />);
    const cards = screen.getAllByRole('heading').map((heading) => heading.parentElement!);
    expect(cards.map(({ textContent }) => textContent)).toEqual([
      `${en.evidenceFor}F`, `${en.evidenceAgainst}A`, `${en.experts}E`, `${en.uncertainty}U`,
    ]);
    expect(new Set(cards.map(({ className }) => className)).size).toBe(1);
  });
});
