import { describe, expect, it, vi } from 'vitest';
import { AUTHORS_FULL, THEORIES_DE_FULL, THEORIES_EN_FULL } from '@/data/enriched';
import { MEDIA_ITEMS } from '@/constants';
import {
  composeOfflineResearchBrief,
  createHeuristicRegistry,
  registerOfflineAssistantTasks,
  streamOfflineAssistantResponse,
  validateHybridEnvelope,
  type CorpusSnapshot,
  type OfflineAssistantBrief,
  type OfflineAssistantInput,
} from '@/services/hybrid';

function makeSnapshot(language: 'de' | 'en'): CorpusSnapshot {
  return {
    language,
    theories: language === 'de' ? THEORIES_DE_FULL : THEORIES_EN_FULL,
    authors: AUTHORS_FULL,
    media: MEDIA_ITEMS,
  };
}

describe('hybrid offlineAssistant (#436)', () => {
  it('composes a grounded bilingual research brief with explicit non-AI disclosure and curated links', () => {
    const enBrief = composeOfflineResearchBrief({
      message: 'What primary evidence exists for Area 51 and U-2 from 2013?',
      language: 'en',
      snapshot: makeSnapshot('en'),
    });

    expect(enBrief.abstained).toBe(false);
    expect(enBrief.sourceIds).toContain('t42');
    expect(enBrief.markdown).toContain('not AI inference');
    expect(enBrief.markdown).toContain('/archive/t42');
    expect(enBrief.verificationChecklist.some((item) => item.includes('2013'))).toBe(true);

    const deBrief = composeOfflineResearchBrief({
      message: 'Tunguska 1908 Nature asteroid',
      language: 'de',
      snapshot: makeSnapshot('de'),
    });
    expect(deBrief.abstained).toBe(false);
    expect(deBrief.sourceIds).toContain('t55');
    expect(deBrief.markdown).toContain('/archive/t55');
  });

  it('abstains honestly when no local catalog records match the question', () => {
    const brief = composeOfflineResearchBrief({
      message: 'xylophonograph99999 zzzqwertz',
      language: 'en',
      snapshot: makeSnapshot('en'),
    });

    expect(brief.abstained).toBe(true);
    expect(brief.matchedHits).toEqual([]);
    expect(brief.sourceIds).toEqual([]);
    expect(brief.markdown).toMatch(/No local catalog entry/i);
    expect(brief.verificationChecklist.length).toBeGreaterThanOrEqual(2);
  });

  it('searches terms and quoted phrases appearing past 512 characters in long messages', () => {
    const filler = 'background context paragraph repeating harmless filler words. '.repeat(14);
    expect(filler.length).toBeGreaterThan(600);
    const brief = composeOfflineResearchBrief({
      message: `${filler} Please check "Lunar Reconnaissance Orbiter" Apollo evidence.`,
      language: 'en',
      snapshot: makeSnapshot('en'),
    });

    expect(brief.abstained).toBe(false);
    expect(brief.sourceIds).toContain('t4');
  });

  it('includes primary-source guidance when lexical hits lack supporting references', () => {
    const customSnapshot: CorpusSnapshot = {
      language: 'en',
      theories: [
        {
          id: 'user-draft-apollo-99',
          title: 'Draft Apollo Telemetry Rumor',
          shortDescription: 'Unverified user note about Apollo telemetry tapes with no attached citations.',
          category: 'MODERN_MYTHS',
          dangerLevel: 'Low',
          popularity: 10,
          tags: ['apollo', 'telemetry'],
          isUserCreated: true,
        },
      ],
      authors: [],
      media: [],
    };

    const brief = composeOfflineResearchBrief({
      message: 'What about the Apollo telemetry rumor?',
      language: 'en',
      snapshot: customSnapshot,
    });

    expect(brief.abstained).toBe(false);
    expect(brief.sourceIds).toEqual(['user-draft-apollo-99']);
    expect(brief.verificationChecklist.some((item) => /independent primary document/i.test(item))).toBe(true);
  });

  it('streams chunks cleanly and stops immediately when AbortSignal fires', async () => {
    const input: OfflineAssistantInput = {
      message: 'Lunar Reconnaissance Orbiter Apollo',
      language: 'en',
      snapshot: makeSnapshot('en'),
    };

    let full = '';
    for await (const chunk of streamOfflineAssistantResponse({ input, chunkSize: 40 })) {
      full += chunk;
    }
    expect(full).toContain('/archive/t4');

    const controller = new AbortController();
    const collected: string[] = [];
    await expect(async () => {
      for await (const chunk of streamOfflineAssistantResponse({
        input,
        signal: controller.signal,
        chunkSize: 16,
      })) {
        collected.push(chunk);
        controller.abort();
      }
    }).rejects.toThrow(/aborted/i);
    expect(collected.length).toBe(1);
  });

  it('executes debunkChat basic & advanced tiers via HeuristicRegistry with zero network calls', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const registry = createHeuristicRegistry();
    registerOfflineAssistantTasks(registry);

    const input: OfflineAssistantInput = {
      message: 'Roswell 1947 New Mexico',
      language: 'en',
      snapshot: makeSnapshot('en'),
    };

    const adv = registry.run<OfflineAssistantInput, OfflineAssistantBrief>(
      'debunkChat',
      input,
      { language: 'en' },
      'advanced',
    );
    expect(adv.abstained).toBe(false);
    expect(adv.tier).toBe('advanced');
    expect(adv.retrievalMode).toBe('local-lexical');
    expect(adv.sourceIds).toContain('t17');
    expect(validateHybridEnvelope(adv)).toEqual([]);

    const basic = registry.run<OfflineAssistantInput, OfflineAssistantBrief>(
      'debunkChat',
      input,
      { language: 'en' },
      'basic',
    );
    expect(basic.tier).toBe('basic');
    expect((basic.data?.matchedHits.length ?? 0) <= 2).toBe(true);
    expect(validateHybridEnvelope(basic)).toEqual([]);

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
