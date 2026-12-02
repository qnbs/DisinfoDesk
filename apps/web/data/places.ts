/**
 * Where entries of the catalog took their origin, as far as their own text names the place (#302). Only places that
 * the title or the short description names in both languages are here (`places.test.ts` checks it); entries without
 * one place, such as Flat Earth or QAnon, have none. Positions are rounded to a tenth of a degree: they mark the named
 * place, not the exact spot of an event.
 */
export interface CatalogPlace {
  lat: number;
  lon: number;
  name: { en: string; de: string };
  /** The word in the entry's text that names the place, per language. */
  named: { en: string; de: string };
}

interface PlaceOptions {
  /** The German name, if it differs. */
  de?: string;
  /** The word that the entry's text uses, if it is not the name; per language if they differ. */
  named?: string | { en: string; de: string };
}

const place = ([lat, lon]: readonly [number, number], en: string, { de = en, named = en }: PlaceOptions = {}): CatalogPlace => ({
  lat,
  lon,
  name: { en, de },
  named: typeof named === 'string' ? { en: named, de: named } : named,
});

export const CATALOG_PLACES: Readonly<Record<string, CatalogPlace>> = {
  t8: place([52.0, 8.5], 'Bielefeld'),
  t17: place([33.4, -104.5], 'Roswell, New Mexico', { named: 'Roswell' }),
  t21: place([62.4, -145.2], 'Alaska'),
  t25: place([39.9, -104.7], 'Denver'),
  t27: place([41.6, -93.6], 'Drake University', { de: 'Drake-Universität', named: { en: 'Drake University', de: 'Drake-Universität' } }),
  t32: place([57.3, -4.5], 'Loch Ness'),
  t33: place([28.0, 86.9], 'Himalaya'),
  t34: place([51.5, -0.1], 'England (Grand Lodge, London)', { de: 'England (Großloge, London)', named: 'England' }),
  t42: place([37.2, -115.8], 'Groom Lake, Nevada', { named: 'Groom Lake' }),
  t44: place([39.9, -75.2], 'Philadelphia'),
  t45: place([41.3, -72.9], 'Yale, New Haven', { named: 'Yale' }),
  t46: place([38.5, -123.0], 'Bohemian Grove, California', { de: 'Bohemian Grove, Kalifornien', named: 'Bohemian Grove' }),
  t50: place([30.0, 31.1], 'Giza', { de: 'Gizeh', named: { en: 'Giza', de: 'Gizeh' } }),
  t52: place([25.0, -71.0], 'Bermuda Triangle', { de: 'Bermudadreieck', named: 'Bermuda' }),
  t55: place([60.9, 101.9], 'Tunguska'),
  t60: place([52.2, -1.7], 'Stratford-upon-Avon', { named: 'Stratford' }),
  t62: place([46.2, 6.1], 'CERN, Geneva', { de: 'CERN, Genf', named: 'CERN' }),
  t63: place([-15.8, -47.9], 'Brazil', { de: 'Brasilien', named: { en: 'Brazil', de: 'brasilian' } }),
  t65: place([30.4, -84.3], 'Florida'),
  t67: place([45.1, 7.7], 'Turin'),
  t69: place([52.4, -2.7], 'English landscape', { de: 'Englische Landschaft', named: { en: 'English', de: 'englisch' } }),
  t71: place([21.4, -157.9], 'Pearl Harbor'),
  t72: place([33.8, -117.9], 'Disneyland, Anaheim', { named: 'Disneyland' }),
  t73: place([45.5, -122.7], 'Portland, Oregon', { named: 'Portland' }),
};
