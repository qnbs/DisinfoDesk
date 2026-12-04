import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import settingsReducer from '@/store/slices/settingsSlice';
import { WhatsNewModal } from '@/components/ui/WhatsNewModal';
import { Card } from '@/components/ui/common/primitives';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'en' },
    t: (key: string, opts?: { returnObjects?: boolean }) => {
      if (key === 'whatsNew.entries' && opts?.returnObjects) {
        return [
          {
            version: '2.1.0',
            date: '2026-12-04',
            title: 'Stable release: local research and explicit AI modes',
            badge: 'improved',
            items: ['Deterministic build identity surfaced in StatusStrip.'],
          },
          {
            version: '2.0.0',
            date: '2026-10-01',
            title: 'Local Analysis Vault',
            badge: 'improved',
            items: ['IndexedDB KeyVault integrated.'],
          },
        ];
      }
      return key;
    },
  }),
}));

describe('WhatsNewModal & Card contentClassName', () => {
  it('moves, traps, and restores focus while preserving shrink-0 close control and Escape dismissal', () => {
    const onClose = vi.fn();
    const onDismiss = vi.fn();

    const trigger = document.createElement('button');
    trigger.textContent = 'Open Changelog';
    document.body.appendChild(trigger);
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    const { rerender } = render(
      <WhatsNewModal isOpen={true} onClose={onClose} onDismiss={onDismiss} />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'whats-new-modal-title');
    expect(dialog.className).toContain('max-w-none');

    const closeButtons = screen.getAllByRole('button', { name: 'common.close' });
    const headerClose = closeButtons[0];
    expect(headerClose.className).toContain('shrink-0');
    expect(headerClose.className).toContain('min-w-[44px]');
    expect(document.activeElement).toBe(headerClose);

    // Shift+Tab from first focusable wraps to the last button inside the modal
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    const gotItButton = screen.getByRole('button', { name: 'whatsNew.gotIt' });
    expect(document.activeElement).toBe(gotItButton);

    // Tab from last focusable wraps back to the first button
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: false });
    expect(document.activeElement).toBe(headerClose);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();

    fireEvent.click(gotItButton);
    expect(onDismiss).toHaveBeenCalledOnce();

    rerender(<WhatsNewModal isOpen={false} onClose={onClose} onDismiss={onDismiss} />);
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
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
