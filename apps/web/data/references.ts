import type { TheorySource } from '../types';

/**
 * Sources for entries of the catalog (#368). Every source was opened and read on the day in `checkedOn`, and its note
 * says only what the source itself states. Titles stay as published. Sources that could not be read (paywalls,
 * blocked pages) are not listed, however well known they are.
 */
export const CATALOG_REFERENCES: Readonly<Record<string, readonly TheorySource[]>> = {
  t4: [
    {
      kind: 'official',
      url: 'https://svs.gsfc.nasa.gov/10818/',
      titleEn: 'New LRO Images Offer Sharper Views of Apollo 12, 14, and 17 Sites',
      titleDe: 'New LRO Images Offer Sharper Views of Apollo 12, 14, and 17 Sites',
      publisher: 'NASA Goddard Scientific Visualization Studio',
      publishedYear: 2011,
      noteEn: 'Images from the Lunar Reconnaissance Orbiter, released on 6 September 2011, show the descent stages, the paths of the astronauts and of the rover, and equipment left at three Apollo landing sites.',
      noteDe: 'Aufnahmen des Lunar Reconnaissance Orbiter, veröffentlicht am 6. September 2011, zeigen an drei Apollo-Landestellen die Abstiegsstufen, die Wege der Astronauten und des Rovers sowie zurückgelassene Geräte.',
      verificationStatus: 'PRIMARY',
      checkedOn: '2026-12-02',
    },
  ],
  t8: [
    {
      kind: 'journalism',
      url: 'https://www.nationalgeographic.com/travel/article/does-bielefeld-germany-exist-conspiracy',
      titleEn: "This German city doesn't exist, according to a decades-long conspiracy theory",
      titleDe: "This German city doesn't exist, according to a decades-long conspiracy theory",
      publisher: 'National Geographic Traveller',
      publishedYear: 2024,
      authors: 'Andrew Lloyd',
      noteEn: 'Achim Held posted the claim on Usenet in May 1994 and calls it a joke that grew out of control. In 2019 the city offered one million euros for proof that it does not exist and, after more than 2,000 submissions, declared itself real.',
      noteDe: 'Achim Held stellte die Behauptung im Mai 1994 ins Usenet und nennt sie einen Witz, der außer Kontrolle geriet. 2019 bot die Stadt eine Million Euro für den Beweis, dass es sie nicht gibt, und erklärte sich nach mehr als 2.000 Einsendungen für real.',
      verificationStatus: 'VERIFIED',
      checkedOn: '2026-12-02',
    },
  ],
  t42: [
    {
      kind: 'primary',
      url: 'https://nsarchive2.gwu.edu/NSAEBB/NSAEBB434/',
      titleEn: 'The Secret History of the U-2 — and Area 51 (National Security Archive Electronic Briefing Book No. 434)',
      titleDe: 'The Secret History of the U-2 — and Area 51 (National Security Archive Electronic Briefing Book No. 434)',
      publisher: 'National Security Archive, George Washington University',
      publishedYear: 2013,
      authors: 'Jeffrey T. Richelson (ed.)',
      noteEn: "Publishes the CIA's 1992 history of the U-2 and OXCART reconnaissance programs by Gregory W. Pedlow and Donald E. Welzenbach, approved for release in June 2013 after a request under the Freedom of Information Act, with numerous references to Area 51 and Groom Lake and a map of the area.",
      noteDe: 'Veröffentlicht die Geschichte der Aufklärungsprogramme U-2 und OXCART, die die CIA-Historiker Gregory W. Pedlow und Donald E. Welzenbach 1992 schrieben und die nach einer Anfrage nach dem Freedom of Information Act im Juni 2013 freigegeben wurde, mit zahlreichen Erwähnungen von Area 51 und Groom Lake und einer Karte des Geländes.',
      verificationStatus: 'PRIMARY',
      checkedOn: '2026-12-02',
    },
  ],
  t55: [
    {
      kind: 'scholarly',
      url: 'https://ntrs.nasa.gov/citations/19930040324',
      doi: '10.1038/361040a0',
      titleEn: 'The 1908 Tunguska explosion: atmospheric disruption of a stony asteroid',
      titleDe: 'The 1908 Tunguska explosion: atmospheric disruption of a stony asteroid',
      publisher: 'Nature 361 (6407)',
      publishedYear: 1993,
      authors: 'C. F. Chyba, P. J. Thomas, K. J. Zahnle',
      noteEn: 'Models the explosion as a stony asteroid tens of metres across that broke up about 10 km above the ground and released 10 to 20 megatons; the authors call this a typical fate for such bodies.',
      noteDe: 'Modelliert die Explosion als Steinasteroiden von einigen Dutzend Metern, der etwa 10 km über dem Boden zerbrach und 10 bis 20 Megatonnen freisetzte; die Autoren nennen das ein typisches Schicksal solcher Körper.',
      verificationStatus: 'VERIFIED',
      checkedOn: '2026-12-02',
    },
  ],
};
