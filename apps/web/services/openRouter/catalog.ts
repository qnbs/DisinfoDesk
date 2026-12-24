/**
 * The public list of models of OpenRouter. It is requested without the key, so what is stored says nothing about the
 * user or the account. "Delete all data" removes it.
 */
import { OPENROUTER_CATALOG_KEY } from '../../config/storageNames';

export interface CatalogModel {
  id: string;
  name: string;
  /** Tokens for question and answer together. */
  context: number;
  /** US dollars per million tokens. */
  input: number;
  output: number;
  /** Nothing costs anything, fees per request included. The ending ":free" alone proves nothing. */
  free: boolean;
  /** Keeps to a given format, which the analyses need. */
  structured: boolean;
  /** The day on which OpenRouter removes the model. */
  endsOn?: string;
}

export interface Catalog {
  loadedAt: number;
  models: CatalogModel[];
}

export const CATALOG_MAX_AGE_MS = 6 * 60 * 60_000;
/** Far more than there are (489 on 2026-12-23); protects against an answer without end. */
const MAX_MODELS = 3000;
const CHAT_ENDPOINT = '/api/v1/chat/completions';
const TOKENS_PER_PRICE = 1_000_000;

interface ListedModel {
  id?: unknown;
  name?: unknown;
  context_length?: unknown;
  architecture?: { output_modalities?: unknown };
  pricing?: Record<string, unknown>;
  supported_parameters?: unknown;
  endpoints?: unknown;
  expiration_date?: unknown;
}

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** The app needs answers that are text only. */
function writesText({ architecture, endpoints }: ListedModel): boolean {
  const output = list(architecture?.output_modalities);
  const paths = list(endpoints);
  return output.length === 1 && output[0] === 'text' && (paths.length === 0 || paths.includes(CHAT_ENDPOINT));
}

/** All prices as numbers. Null if one is missing or negative: routers use -1 because they choose the model themselves. */
function pricesOf({ pricing = {} }: ListedModel): { input: number; output: number; free: boolean } | null {
  // "overrides" holds a list of further prices, for example for very long inputs.
  const amounts = Object.values(pricing).filter((price) => typeof price === 'string').map(Number);
  const [input, output] = [pricing.prompt, pricing.completion].map((price) => Number(price ?? NaN) * TOKENS_PER_PRICE);
  if (![input, output, ...amounts].every((amount) => amount >= 0)) return null;
  return { input, output, free: amounts.every((amount) => amount === 0) && list(pricing.overrides).length === 0 };
}

/** Null for everything the app could not use or describe honestly. An id with "~" stands for changing models. */
function toModel(entry: unknown): CatalogModel | null {
  const listed = (entry ?? {}) as ListedModel;
  const { id, name, context_length: context, expiration_date: endsOn } = listed;
  if (typeof id !== 'string' || typeof context !== 'number') return null;
  const prices = pricesOf(listed);
  const usable = writesText(listed) && !id.startsWith('~');
  if (!prices || !usable) return null;
  return {
    id,
    name: typeof name === 'string' ? name : id,
    context,
    ...prices,
    structured: list(listed.supported_parameters).includes('structured_outputs'),
    ...(typeof endsOn === 'string' && { endsOn }),
  };
}

/** OpenRouter's own entries stand for a choice among models of others, for example "openrouter/free". */
export const choosesModel = ({ id }: Pick<CatalogModel, 'id'>): boolean => id.startsWith('openrouter/');

/** Free models first, then by name; what chooses among models comes last in its group. */
export function parseCatalog(answer: unknown): CatalogModel[] {
  const entries = list((answer as { data?: unknown } | null)?.data).slice(0, MAX_MODELS);
  const models = new Map(entries.map(toModel).filter((model) => model !== null).map((model) => [model.id, model]));
  return [...models.values()].sort((a, b) => Number(b.free) - Number(a.free) || Number(choosesModel(a)) - Number(choosesModel(b)) || a.name.localeCompare(b.name, 'en'));
}

export interface CatalogFilter {
  search: string;
  /** The highest price for a million tokens of the answer; 0 shows only what is free. */
  maxPrice: number | null;
  minContext: number;
  structured: boolean;
}

/** Every word must occur in the name or the id. */
export function filterCatalog(models: CatalogModel[], { search, maxPrice, minContext, structured }: CatalogFilter): CatalogModel[] {
  const words = search.toLowerCase().split(/\s+/);
  const affordable = ({ free, output }: CatalogModel) => maxPrice === null || (maxPrice === 0 ? free : output <= maxPrice);
  const named = ({ id, name }: CatalogModel) => words.every((word) => `${name} ${id}`.toLowerCase().includes(word));
  return models.filter((model) =>
    affordable(model) && model.context >= minContext && (model.structured || !structured) && named(model));
}

/** The stored list, however old, or null. */
export function storedCatalog(): Catalog | null {
  try {
    const { loadedAt, models } = JSON.parse(localStorage.getItem(OPENROUTER_CATALOG_KEY) || 'null') as Catalog;
    return typeof loadedAt === 'number' && Array.isArray(models) && models.length > 0 ? { loadedAt, models } : null;
  } catch {
    return null;
  }
}

/** The model in the stored list, or undefined if it is not known. */
export const listedModel = (id: string): CatalogModel | undefined => storedCatalog()?.models.find((model) => model.id === id);

/** A date in the future comes from a clock that was set back. */
export const isFresh = ({ loadedAt }: Catalog, now = Date.now()): boolean => loadedAt <= now && now - loadedAt < CATALOG_MAX_AGE_MS;

/** Marks the place, so that a deletion during the request is noticed. */
function reserve(): void {
  try {
    if (localStorage.getItem(OPENROUTER_CATALOG_KEY) === null) localStorage.setItem(OPENROUTER_CATALOG_KEY, '');
  } catch {
    // The list then lasts as long as the page.
  }
}

function store(catalog: Catalog): void {
  try {
    if (localStorage.getItem(OPENROUTER_CATALOG_KEY) !== null) localStorage.setItem(OPENROUTER_CATALOG_KEY, JSON.stringify(catalog));
  } catch {
    // As above.
  }
}

let running: Promise<Catalog> | null = null;

async function load(request: () => Promise<unknown>): Promise<Catalog> {
  reserve();
  const models = parseCatalog(await request());
  // An empty list would hide every model; the one from before is more useful.
  if (models.length === 0) throw new Error('PROVIDER_UNAVAILABLE: no usable model in the list');
  const catalog = { loadedAt: Date.now(), models };
  store(catalog);
  return catalog;
}

/** One request at a time, however many places ask. Fails if the list cannot be loaded; `storedCatalog` still works then. */
export function loadCatalog(request: () => Promise<unknown>): Promise<Catalog> {
  running ??= load(request).finally(() => {
    running = null;
  });
  return running;
}
