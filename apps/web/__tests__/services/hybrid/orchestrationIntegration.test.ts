import { describe, expect, it, vi } from 'vitest';
import { THEORIES_EN_FULL } from '@/data/enriched';
import { analyzeTheoryRouted } from '@/services/aiOrchestrationService';
import { streamRoutedChat } from '@/services/chatRoutingService';

describe('hybrid orchestration & chat routing integration (#435, #436, #437)', () => {
  it('runs analyzeTheoryRouted in heuristics-only mode with ZERO fetch calls and CURATED/NOTICE provenance', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const t4 = THEORIES_EN_FULL.find((t) => t.id === 't4');
    if (!t4) throw new Error('Missing t4');

    const detail = await analyzeTheoryRouted(t4, 'en', {
      provider: 'gemini',
      hybridExecutionMode: 'heuristics-only',
      forceRefresh: true,
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(detail.id).toBe('t4');
    expect(detail.evidenceTier).toBe('LIMITED');
    expect(detail.sources.some((s) => s.provenance === 'CURATED')).toBe(true);
    expect(detail.sources.at(-1)?.provenance).toBe('NOTICE');
    fetchSpy.mockRestore();
  });

  it('blocks LAN/remote Ollama endpoints in local-only mode without transmitting off-device', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const t8 = THEORIES_EN_FULL.find((t) => t.id === 't8');
    if (!t8) throw new Error('Missing t8');

    const detail = await analyzeTheoryRouted(t8, 'en', {
      provider: 'ollama',
      ollamaEndpoint: 'http://192.168.1.50:11434',
      hybridExecutionMode: 'local-only',
      forceRefresh: true,
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(detail.id).toBe('t8');
    expect(detail.sources.some((s) => s.provenance === 'CURATED')).toBe(true);
    fetchSpy.mockRestore();
  });

  it('streams offline Debunk-Bot research brief in heuristics-only mode with ZERO network calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    let output = '';

    for await (const chunk of streamRoutedChat(
      [],
      'What primary archive documents exist for Area 51 U-2 2013?',
      'en',
      {
        provider: 'gemini',
        hybridExecutionMode: 'heuristics-only',
      },
    )) {
      output += chunk;
    }

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(output).toContain('not AI inference');
    expect(output).toContain('/archive/t42');
    fetchSpy.mockRestore();
  });

  it('falls back to offline Debunk-Bot assistant in opt-in-hybrid mode when provider call fails', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Failed to fetch'));
    let output = '';

    for await (const chunk of streamRoutedChat(
      [],
      'Tunguska 1908 Nature asteroid',
      'en',
      {
        provider: 'ollama',
        ollamaEndpoint: 'http://localhost:11434',
        hybridExecutionMode: 'opt-in-hybrid',
      },
    )) {
      output += chunk;
    }

    expect(output).toContain('/archive/t55');
    expect(output).toContain('not AI inference');
    fetchSpy.mockRestore();
  });

  it('includes user-created theories passed via config.theories in offline Debunk-Bot retrieval', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    let output = '';

    for await (const chunk of streamRoutedChat(
      [],
      'Check the Orbital Kelp Relay note',
      'en',
      {
        provider: 'gemini',
        hybridExecutionMode: 'heuristics-only',
        theories: [
          {
            id: 'user-draft-kelp-1',
            title: 'Orbital Kelp Relay Draft',
            shortDescription: 'Personal workspace draft investigating an orbital kelp relay claim.',
            category: 'MODERN_MYTHS',
            dangerLevel: 'Low',
            popularity: 15,
            tags: ['kelp', 'orbital'],
            isUserCreated: true,
          },
        ],
      },
    )) {
      output += chunk;
    }

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(output).toContain('/archive/user-draft-kelp-1');
    expect(output).toContain('not AI inference');
    fetchSpy.mockRestore();
  });

  it('does not append an offline brief after a provider stream has already yielded partial chunks', async () => {
    const chromeMod = await import('@/services/chromeBuiltInService');
    const spy = vi.spyOn(chromeMod, 'streamChromeBuiltInChat').mockImplementation(async function* () {
      yield 'Partial AI reply ';
      throw new Error('Failed to fetch');
    });

    const received: string[] = [];
    await expect(async () => {
      for await (const chunk of streamRoutedChat([], 'Area 51 U-2 2013', 'en', {
        provider: 'chrome',
        hybridExecutionMode: 'opt-in-hybrid',
      })) {
        received.push(chunk);
      }
    }).rejects.toThrow('Failed to fetch');

    expect(received).toEqual(['Partial AI reply ']);
    spy.mockRestore();
  });
});
