/** Author Library Slice B regressions: verification badges, 44px view toggles, reduced-motion network graph, and accessible node index (#376). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import '@/i18n/init';
import { AuthorLibrary } from '@/components/AuthorLibrary';
import {
  buildAuthorNetworkModel,
  stepAuthorNetworkPhysics,
} from '@/utils/authorNetworkModel';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { DECEASED_AUTHORS } from '@/data/authors';
import { CHECKED_LIVING_AUTHORS } from '@/data/authors.checked';
import de from '@/locales/de/authors.json';
import en from '@/locales/en/authors.json';
import authorsReducer from '@/store/slices/authorsSlice';
import settingsReducer, { setLanguage, updateSetting } from '@/store/slices/settingsSlice';

const mockCanvasContext = () => ({
  setTransform: vi.fn(),
  clearRect: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  lineWidth: 1,
  strokeStyle: '',
  fillStyle: '',
  shadowColor: '',
  shadowBlur: 0,
});

const AuthorRouteProbe = () => {
  const { authorId } = useParams<{ authorId: string }>();
  return <div data-testid="author-destination">{authorId}</div>;
};

function renderLibrary(language: 'de' | 'en', reducedMotion = false) {
  const store = configureStore({
    reducer: { settings: settingsReducer, authors: authorsReducer },
  });
  store.dispatch(setLanguage(language));
  store.dispatch(updateSetting({ key: 'reducedMotion', value: reducedMotion }));

  return render(
    <Provider store={store}>
      <LanguageProvider>
        <MemoryRouter initialEntries={['/authors']}>
          <Routes>
            <Route path="/authors" element={<AuthorLibrary />} />
            <Route path="/authors/:authorId" element={<AuthorRouteProbe />} />
          </Routes>
        </MemoryRouter>
      </LanguageProvider>
    </Provider>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AuthorNetworkGraph deterministic model (#376)', () => {
  it('produces identical coordinates across repeated builds and never generates NaN during settling', () => {
    const sample = [...CHECKED_LIVING_AUTHORS, ...DECEASED_AUTHORS.slice(0, 8)];
    const first = buildAuthorNetworkModel(sample, 640, 420);
    const second = buildAuthorNetworkModel(sample, 640, 420);

    expect(first.nodes.map(({ id, x, y }) => ({ id, x, y }))).toEqual(
      second.nodes.map(({ id, x, y }) => ({ id, x, y })),
    );

    stepAuthorNetworkPhysics(first.nodes, first.links, 640, 420, 80);
    for (const node of first.nodes) {
      expect(Number.isFinite(node.x)).toBe(true);
      expect(Number.isFinite(node.y)).toBe(true);
      expect(node.x).toBeGreaterThanOrEqual(24);
      expect(node.x).toBeLessThanOrEqual(640 - 24);
      expect(node.y).toBeGreaterThanOrEqual(24);
      expect(node.y).toBeLessThanOrEqual(420 - 24);
    }
  });
});

describe.each([['de', de], ['en', en]] as const)('AuthorLibrary (%s)', (language, texts) => {
  it('exposes 44px view-mode toggles, 5 non-crushed category buttons, and factual verification badges on Grid and List cards', async () => {
    renderLibrary(language, true);

    const gridBtn = await screen.findByRole('button', { name: texts.viewGrid });
    const listBtn = screen.getByRole('button', { name: texts.viewList });
    const networkBtn = screen.getByRole('button', { name: texts.viewNetwork });
    for (const toggle of [gridBtn, listBtn, networkBtn]) {
      expect(toggle.className).toContain('min-h-11');
      expect(toggle.className).toContain('min-w-11');
      expect(toggle).toHaveAttribute('aria-pressed');
    }

    const pressedButtons = screen.getAllByRole('button').filter((btn) => btn.hasAttribute('aria-pressed'));
    expect(pressedButtons).toHaveLength(8);

    // Checked living profile carries the factual verification badge; unreviewed profiles keep the unreviewed badge.
    const checkedAuthor = CHECKED_LIVING_AUTHORS[0];
    const searchInput = screen.getByPlaceholderText(texts.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: checkedAuthor.name } });
    await waitFor(() => {
      const anchors = document.querySelectorAll('[data-navigation-anchor]');
      expect(anchors).toHaveLength(1);
    });
    const checkedCard = document.querySelector(`[data-navigation-anchor="${checkedAuthor.id}"]`) as HTMLElement;
    expect(within(checkedCard).getByText(texts.detail.sourceCheckedBadge)).toBeInTheDocument();

    fireEvent.click(listBtn);
    expect(listBtn).toHaveAttribute('aria-pressed', 'true');
    const checkedRow = document.querySelector(`[data-navigation-anchor="${checkedAuthor.id}"]`) as HTMLElement;
    expect(within(checkedRow).getByText(texts.detail.sourceCheckedBadge)).toBeInTheDocument();

    const unreviewedAuthor = DECEASED_AUTHORS.find(({ sources }) => !sources)!;
    fireEvent.change(searchInput, { target: { value: unreviewedAuthor.name } });
    await waitFor(() => {
      const row = document.querySelector(`[data-navigation-anchor="${unreviewedAuthor.id}"]`);
      expect(row).not.toBeNull();
    });
    const unreviewedRow = document.querySelector(`[data-navigation-anchor="${unreviewedAuthor.id}"]`) as HTMLElement;
    expect(within(unreviewedRow).getByText(texts.detail.unreviewedBadge)).toBeInTheDocument();
  });

  it('renders a static reduced-motion network graph without rAF looping and provides a keyboard-accessible node index', async () => {
    const ctx = mockCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');

    renderLibrary(language, true);
    const networkBtn = await screen.findByRole('button', { name: texts.viewNetwork });
    rafSpy.mockClear();

    fireEvent.click(networkBtn);

    expect(screen.getByRole('img', { name: texts.graphLabel })).toBeInTheDocument();
    expect(screen.getByText(texts.networkReducedMotion)).toBeInTheDocument();
    expect(rafSpy).not.toHaveBeenCalled();
    expect(ctx.arc).toHaveBeenCalled();

    const indexSection = screen.getByRole('region', { name: texts.networkIndexTitle });
    const firstAuthor = CHECKED_LIVING_AUTHORS[0];
    const profileButton = within(indexSection).getByRole('button', {
      name: texts.networkOpenProfile.replace('{{name}}', firstAuthor.name),
    });
    expect(profileButton.className).toContain('min-h-11');

    fireEvent.focus(profileButton);
    expect(screen.getByRole('status')).toHaveTextContent(firstAuthor.name);

    fireEvent.click(profileButton);
    expect(await screen.findByTestId('author-destination')).toHaveTextContent(firstAuthor.id);
  });

  it('disables 3D holographic card mouse-tilt transforms when reducedMotion is enabled', async () => {
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    renderLibrary(language, true);

    const targetAuthor = CHECKED_LIVING_AUTHORS[0];
    const searchInput = await screen.findByPlaceholderText(texts.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: targetAuthor.name } });
    await waitFor(() => {
      const anchors = document.querySelectorAll('[data-navigation-anchor]');
      expect(anchors).toHaveLength(1);
    });

    const card = document.querySelector(`[data-navigation-anchor="${targetAuthor.id}"]`) as HTMLElement;
    expect(card).not.toBeNull();
    rafSpy.mockClear();

    fireEvent.mouseMove(card, { clientX: 50, clientY: 50 });
    expect(rafSpy).not.toHaveBeenCalled();
    expect(card.style.transform).toBe('');
  });
});
