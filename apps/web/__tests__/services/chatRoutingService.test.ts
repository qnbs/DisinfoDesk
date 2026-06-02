import { describe, it, expect } from 'vitest';
import { getChatErrorMessage } from '../../services/chatRoutingService';

describe('chatRoutingService', () => {
  it('maps missing gemini key to localized message', () => {
    const msg = getChatErrorMessage(
      new Error('MISSING_GEMINI_API_KEY'),
      'de',
      'gemini'
    );
    expect(msg).toContain('Gemini');
  });

  it('maps chrome unsupported errors', () => {
    const msg = getChatErrorMessage(
      new Error('CHROME_AI_UNSUPPORTED'),
      'en',
      'chrome'
    );
    expect(msg.toLowerCase()).toContain('chrome');
  });
});
