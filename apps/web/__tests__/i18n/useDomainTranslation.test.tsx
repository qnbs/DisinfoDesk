import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useDomainTranslation } from '../../i18n/useDomainTranslation';

const useTranslationMock = vi.fn((..._args: unknown[]) => ({ t: (key: string) => key, i18n: {} }));

vi.mock('react-i18next', () => ({
  useTranslation: (...args: unknown[]) => useTranslationMock(...args),
}));

describe('useDomainTranslation', () => {
  it('delegates to useTranslation with the requested namespace', () => {
    renderHook(() => useDomainTranslation('settings'));

    expect(useTranslationMock).toHaveBeenCalledWith('settings');
  });
});
