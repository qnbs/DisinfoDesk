import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import { Help } from '@/components/Help';
import settingsReducer from '@/store/slices/settingsSlice';
import uiReducer from '@/store/slices/uiSlice';
import deHelp from '@/locales/de/help.json';
import enHelp from '@/locales/en/help.json';

const HELP_LOCALES = [
  ['en', enHelp],
  ['de', deHelp],
] as const;

afterEach(cleanup);

describe.each(HELP_LOCALES)('Help page (%s)', (language, copy) => {
  const renderHelp = async () => {
    await i18n.changeLanguage(language);
    const store = configureStore({ reducer: { ui: uiReducer, settings: settingsReducer } });
    return render(
      <Provider store={store}>
        <MemoryRouter>
          <Help />
        </MemoryRouter>
      </Provider>,
    );
  };

  it('renders an accessible tablist with visible labels (never hidden on mobile) and keyboard navigation', async () => {
    await renderHelp();
    const tablist = screen.getByRole('tablist', { name: copy.pageTitle });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs).toHaveLength(5);

    const expectedLabels = [
      copy.content.tabs.GUIDE,
      copy.content.tabs.DANGER_LEVELS,
      copy.content.tabs.GLOSSARY,
      copy.content.tabs.DOCS,
      copy.content.tabs.FAQ,
    ];

    tabs.forEach((tab, index) => {
      expect(tab).toHaveAccessibleName(expectedLabels[index]);
      const labelSpan = within(tab).getByText(expectedLabels[index]);
      expect(labelSpan.className).not.toContain('hidden');
    });

    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: expectedLabels[0] })).toBeInTheDocument();

    // Keyboard ArrowRight advances active tab & moves focus
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[1]).toHaveFocus();
    expect(screen.getByRole('tabpanel', { name: expectedLabels[1] })).toBeInTheDocument();

    // End jumps to final tab; ArrowRight wraps back to first tab
    fireEvent.keyDown(tabs[1], { key: 'End' });
    expect(tabs[4]).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(tabs[4], { key: 'ArrowRight' });
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('exposes Guide steps as semantic toggle buttons with aria-pressed state', async () => {
    await renderHelp();
    const firstStep = copy.content.guide.steps[0];
    const stepButton = screen.getByRole('button', { name: new RegExp(firstStep.title) });
    expect(stepButton).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(stepButton);
    expect(stepButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('allows tap/click inspection of Threat Matrix protocols without requiring mouse hover', async () => {
    await renderHelp();
    fireEvent.click(screen.getByRole('tab', { name: copy.content.tabs.DANGER_LEVELS }));
    expect(screen.getByText(copy.protocol.awaitingInput)).toBeInTheDocument();

    const highBtn = screen.getByRole('button', { name: new RegExp(copy.content.dangerProtocols.HIGH.label) });
    expect(highBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(highBtn);
    expect(highBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(copy.content.dangerProtocols.HIGH.desc)).toBeInTheDocument();
  });
});
