/**
 * Shared JSON extraction for AI provider responses (theory/satire analysis).
 */
import { sanitizeAIOutput } from '../services/aiGuardService';

export function cleanJsonOutput(text: string): string {
  if (!text) return '{}';

  let cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace >= firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }

  // eslint-disable-next-line no-control-regex
  cleaned = cleaned.replace(/[\x00-\x1F\x7F-\x9F]/g, '');

  return cleaned;
}

export function flattenToString(val: unknown): string {
  if (val === undefined || val === null) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) return val.map((item) => flattenToString(item)).join('\n\n');
  if (typeof val === 'object') {
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => {
        const readableKey = k.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase());
        return `**${readableKey}**: ${flattenToString(v)}`;
      })
      .join('\n\n');
  }
  return String(val);
}

export function sanitizeTheoryFields<T extends Record<string, unknown>>(data: T): T {
  const out = { ...data };
  for (const key of Object.keys(out)) {
    if (typeof out[key] === 'string') {
      (out as Record<string, unknown>)[key] = sanitizeAIOutput(out[key] as string);
    }
  }
  return out;
}
