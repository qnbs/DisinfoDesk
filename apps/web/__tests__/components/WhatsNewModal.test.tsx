import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import settingsReducer from '@/store/slices/settingsSlice';
import { WhatsNewModal } from '@/components/ui/WhatsNewModal';
import { Card } from '@/components/ui/common/primitives';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'de' },
    t: (key: string, opts?: { returnObjects?: boolean }) => {
      if (key === 'whatsNew.entries' && opts?.returnObjects) {
        return [
          {
            version: '2.1.0',
            date: '2026-12-02',
            title: 'Erweiterte Sicherheits- und Transparenz-Updates',
            badge: 'new',
            items: ['Deterministische Build-Identität im Status-Strip.'],
          },
          {
            version: '2.0.0',
            date: '2026-10-01',
            title: 'Lokales Analyse-Archiv',
            badge: 'improved',
            items: ['IndexedDB KeyVault integriert.'],
          },
        ];
      }
      return key;
    },
  }),
}));

describe('WhatsNewModal & Card contentClassName', () => {
  it('renders accessible dialog semantics, dismisses on Escape, and preserves shrink-0 close button', () => {
    const onClose = vi.fn();
    const onDismiss = vi.fn();

    render(<WhatsNewModal isOpen={true} onClose={onClose} onDismiss={onDismiss} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'whats-new-modal-title');
    expect(dialog.className).toContain('max-w-none');

    const closeButtons = screen.getAllByRole('button', { name: 'common.close' });
    expect(closeButtons[0].className).toContain('shrink-0');
    expect(closeButtons[0].className).toContain('min-w-[44px]');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'whatsNew.gotIt' }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('applies Card contentClassName to the inner z-10 content wrapper', () => {
    const store = configureStore({ reducer: { settings: settingsReducer } });
    const { container } = render(
      <Provider store={store}>
        <Card className="p-4" contentClassName="flex items-center gap-4">
          <span>A</span>
          <span>B</span>
        </Card>
      </Provider>,
    );

    const inner = container.querySelector('.z-10');
    expect(inner).not.toBeNull();
    expect(inner?.className).toContain('flex');
    expect(inner?.className).toContain('items-center');
    expect(inner?.className).toContain('gap-4');
  });
});
