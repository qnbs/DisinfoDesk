/** Author Library Slice B regressions: verification badges, 44px targets, reduced-motion network graph, and accessible node index (#376). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

  const view = render(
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
  return { store, view };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AuthorNetworkGraph deterministic model (#376)', () => {
  it('produces identical coordinates across repeated builds and never generates NaN during settling', () => {
    const sample = [...CHECKED_LIVING_AUTHORS, ...DECEASED_AUTHORS.slice(0, 8)];
    const bounds = { width: 640, height: 420 };
    const first = buildAuthorNetworkModel(sample, bounds);
    const second = buildAuthorNetworkModel(sample, bounds);

    expect(first.nodes.map(({ id, x, y }) => ({ id, x, y }))).toEqual(
      second.nodes.map(({ id, x, y }) => ({ id, x, y })),
    );

    const residualEnergy = stepAuthorNetworkPhysics(first, bounds, 80);
    expect(Number.isFinite(residualEnergy)).toBe(true);
    for (const node of first.nodes) {
      expect(Number.isFinite(node.x)).toBe(true);
      expect(Number.isFinite(node.y)).toBe(true);
      expect(node.x).toBeGreaterThanOrEqual(24);
      expect(node.x).toBeLessThanOrEqual(bounds.width - 24);
      expect(node.y).toBeGreaterThanOrEqual(24);
      expect(node.y).toBeLessThanOrEqual(bounds.height - 24);
    }
  });
});

describe.each([['de', de], ['en', en]] as const)('AuthorLibrary (%s)', (language, texts) => {
  it('exposes 44px controls, 5 non-crushed category buttons, and factual verification badges on Grid and List cards', async () => {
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

    const checkedAuthor = CHECKED_LIVING_AUTHORS[0];
    const searchInput = screen.getByPlaceholderText(texts.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: checkedAuthor.name } });
    const clearBtn = screen.getByRole('button', { name: texts.clearSearch });
    expect(clearBtn.className).toContain('min-h-11');
    expect(clearBtn.className).toContain('min-w-11');

    await waitFor(() => {
      expect(document.querySelectorAll('[data-navigation-anchor]')).toHaveLength(1);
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
      expect(document.querySelector(`[data-navigation-anchor="${unreviewedAuthor.id}"]`)).not.toBeNull();
    });
    const unreviewedRow = document.querySelector(`[data-navigation-anchor="${unreviewedAuthor.id}"]`) as HTMLElement;
    expect(within(unreviewedRow).getByText(texts.detail.unreviewedBadge)).toBeInTheDocument();
  });

  it('renders a static reduced-motion network graph with pre-mounted status region, preserved focus highlight, and accessible verification status', async () => {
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

    // Status live region is mounted before any hover/focus occurs.
    const statusRegion = screen.getByRole('status');
    expect(statusRegion).toHaveTextContent('');

    const indexSection = screen.getByRole('region', { name: texts.networkIndexTitle });
    const firstAuthor = CHECKED_LIVING_AUTHORS[0];
    const secondAuthor = DECEASED_AUTHORS[0];
    const firstButton = within(indexSection).getByRole('button', {
      name: (name) => name.includes(firstAuthor.name) && name.includes(texts.detail.sourceCheckedBadge),
    });
    const secondButton = within(indexSection).getByRole('button', {
      name: (name) => name.includes(secondAuthor.name),
    });
    expect(firstButton.className).toContain('min-h-11');

    // Focus first profile, hover second profile, then leave pointer — keyboard focus highlight persists.
    fireEvent.focus(firstButton);
    expect(statusRegion).toHaveTextContent(firstAuthor.name);
    fireEvent.mouseEnter(secondButton);
    expect(statusRegion).toHaveTextContent(secondAuthor.name);
    fireEvent.mouseLeave(secondButton);
    expect(statusRegion).toHaveTextContent(firstAuthor.name);

    fireEvent.click(firstButton);
    expect(await screen.findByTestId('author-destination')).toHaveTextContent(firstAuthor.id);
  });

  it('clears applied 3D card tilt immediately when reducedMotion turns on live', async () => {
    const { store } = renderLibrary(language, false);

    const targetAuthor = CHECKED_LIVING_AUTHORS[0];
    const searchInput = await screen.findByPlaceholderText(texts.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: targetAuthor.name } });
    await waitFor(() => {
      expect(document.querySelectorAll('[data-navigation-anchor]')).toHaveLength(1);
    });

    const card = document.querySelector(`[data-navigation-anchor="${targetAuthor.id}"]`) as HTMLElement;
    expect(card).not.toBeNull();
    card.style.transform = 'perspective(1000px) rotateX(2deg)';

    act(() => {
      store.dispatch(updateSetting({ key: 'reducedMotion', value: true }));
    });
    expect(card.style.transform).toBe('');

    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    fireEvent.mouseMove(card, { clientX: 50, clientY: 50 });
    expect(rafSpy).not.toHaveBeenCalled();
  });
});
