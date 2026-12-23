import { describe, expect, it } from 'vitest';
import { anthropicBody, anthropicText, modelIds, openAIBody, openAIText } from '../../services/providerMessages';

const messages = [{ role: 'system' as const, content: 'S' }, { role: 'user' as const, content: 'U' }];

describe('Anthropic', () => {
  // Current models answer 400 to sampling parameters, and reasoning counts towards max_tokens.
  it.each(['claude-sonnet-5-6', 'claude-opus-5-6', 'claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'])('sends %s only parameters that it accepts', (model) => {
    expect(anthropicBody(messages, { temperature: 0.4, maxTokens: 2048, thinkingBudget: 2048 }, model)).toEqual({
      model, max_tokens: 16000, system: 'S', messages: [{ role: 'user', content: 'U' }], output_config: { effort: 'medium' },
    });
  });

  it('sends unknown models no effort and keeps a higher limit', () => {
    const body = anthropicBody([messages[1]], { maxTokens: 20000 }, 'claude-future-9');
    expect(body).toEqual({ model: 'claude-future-9', max_tokens: 20000, messages: [{ role: 'user', content: 'U' }] });
  });

  it('returns the text and skips reasoning', () => {
    const content = [{ type: 'thinking', thinking: 'x' }, { type: 'text', text: 'a' }, { type: 'text', text: 'b' }];
    expect(anthropicText({ stop_reason: 'end_turn', content })).toBe('ab');
  });

  it.each([['refusal', 'PROVIDER_REFUSED'], ['max_tokens', 'PROVIDER_TRUNCATED']])('does not pass off %s as an answer', (stop_reason, error) => {
    expect(() => anthropicText({ stop_reason, content: [{ type: 'text', text: 'Partial' }] })).toThrow(error);
  });
});

describe('OpenAI-compatible providers', () => {
  it('sends temperature to Ollama only', () => {
    expect(openAIBody('ollama', messages, { temperature: 0.2, maxTokens: 512 }, 'llama3.2')).toEqual({ model: 'llama3.2', messages, temperature: 0.2, max_tokens: 512 });
    expect(openAIBody('xai', messages, { temperature: 0.2, maxTokens: 512 }, 'grok-4.3')).toEqual({ model: 'grok-4.3', messages, max_tokens: 16000 });
  });

  it('asks for JSON', () => {
    expect(openAIBody('xai', messages, { responseFormat: 'json' }, 'grok-4.3')).toHaveProperty('response_format', { type: 'json_object' });
  });

  it('reads the answer', () => {
    expect(openAIText({ choices: [{ message: { content: 'x' } }] })).toBe('x');
    expect(openAIText({})).toBe('');
    expect(openAIText({ choices: [{ message: { content: 'x', refusal: null } }] })).toBe('x');
  });

  it('does not pass off a refusal as an answer', () => {
    expect(() => openAIText({ choices: [{ message: { content: null, refusal: 'I cannot help' } }] })).toThrow('PROVIDER_REFUSED');
  });
});

describe('modelIds', () => {
  it('reads the list of each provider', () => {
    const gemini = [
      { name: 'models/a', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/embed', supportedGenerationMethods: ['embedContent'] },
      { name: 'models/b' },
    ];
    expect(modelIds('gemini', { models: gemini })).toEqual(['a', 'b']);
    expect(modelIds('anthropic', { data: [{ id: 'c' }] })).toEqual(['c']);
    expect(modelIds('xai', { data: [{ id: 'd' }] })).toEqual(['d']);
    expect(modelIds('ollama', { models: [{ name: 'llama3.2:latest' }, { name: 'qwen3:8b' }] })).toEqual(['llama3.2', 'qwen3:8b']);
    expect(modelIds('anthropic', {})).toEqual([]);
  });
});
