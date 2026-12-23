import type { CatalogReferences } from './types';

/** Sources for the entries in `../historical.ts`. The rules are in `../references.ts`. */
export const historicalReferences: CatalogReferences = {
  t4: [
    {
      kind: 'official',
      claimRelation: 'refutes',
      url: 'https://svs.gsfc.nasa.gov/10818/',
      titleEn: 'New LRO Images Offer Sharper Views of Apollo 12, 14, and 17 Sites',
      titleDe: 'New LRO Images Offer Sharper Views of Apollo 12, 14, and 17 Sites',
      publisher: 'NASA Goddard Scientific Visualization Studio',
      publishedYear: 2011,
      noteEn: 'Images from the Lunar Reconnaissance Orbiter, released on 6 September 2011, show the descent stages, the paths of the astronauts and of the rover, and equipment left at three Apollo landing sites.',
      noteDe: 'Aufnahmen des Lunar Reconnaissance Orbiter, veröffentlicht am 6. September 2011, zeigen an drei Apollo-Landestellen die Abstiegsstufen, die Wege der Astronauten und des Rovers sowie zurückgelassene Geräte.',
      limitationsEn: 'Published by the space agency that operated the Apollo program; corroboration of Apollo surface evidence also draws on independent lunar orbiters and laboratory analyses of returned samples not yet cataloged here.',
      limitationsDe: 'Veröffentlicht von derselben Raumfahrtbehörde, die das Apollo-Programm durchführte; unabhängige Bestätigungen durch weitere Mondsonden und Laboranalysen von Mondproben sind hier noch nicht ergänzt.',
      verificationStatus: 'PRIMARY',
      checkedOn: '2026-12-02',
    },
  ],
  t16: [
    {
      kind: 'official',
      claimRelation: 'refutes',
      url: 'https://www.archives.gov/research/jfk/warren-commission-report/chapter-1.html',
      titleEn: 'Report of the President’s Commission on the Assassination of President John F. Kennedy — Chapter 1: Summary and Conclusions',
      titleDe: 'Report of the President’s Commission on the Assassination of President John F. Kennedy — Chapter 1: Summary and Conclusions',
      publisher: 'U.S. National Archives (Warren Commission)',
      publishedYear: 1964,
      noteEn: 'Concludes that Lee Harvey Oswald possessed the rifle and capability to commit the assassination, fired the shots that killed President Kennedy and wounded Governor Connally, and also killed Patrolman J. D. Tippit; reports finding no evidence of a conspiracy.',
      noteDe: 'Kommt zu dem Schluss, dass Lee Harvey Oswald das Tatgewehr besaß, die Schüsse abgab, die Präsident Kennedy töteten und Gouverneur Connally verletzten, zudem den Polizisten J. D. Tippit erschoss, und stellt keine Belege für eine Verschwörung fest.',
      limitationsEn: 'Completed within ten months in 1964 without access to CIA and FBI records that were only declassified in later decades under the JFK Records Act.',
      limitationsDe: 'Wurde 1964 innerhalb von zehn Monaten ohne Zugriff auf CIA- und FBI-Akten fertiggestellt, die erst Jahrzehnte später nach dem JFK Records Act freigegeben wurden.',
      verificationStatus: 'PRIMARY',
      checkedOn: '2026-12-13',
    },
    {
      kind: 'official',
      claimRelation: 'supports',
      url: 'https://www.archives.gov/research/jfk/select-committee-report/summary.html',
      titleEn: 'Report of the Select Committee on Assassinations of the U.S. House of Representatives — Summary of Findings and Recommendations',
      titleDe: 'Report of the Select Committee on Assassinations of the U.S. House of Representatives — Summary of Findings and Recommendations',
      publisher: 'U.S. National Archives (HSCA)',
      publishedYear: 1979,
      noteEn: 'Finds that Lee Harvey Oswald fired three shots from the sixth floor of the Texas School Book Depository, two of which struck President Kennedy, but concludes on the basis of acoustical evidence that two gunmen probably fired and that the assassination was probably the result of a conspiracy, while negating several specific conspiracy allegations and identifying no second gunman.',
      noteDe: 'Stellt fest, dass Lee Harvey Oswald drei Schüsse aus dem sechsten Stock des Texas School Book Depository abgab, von denen zwei Präsident Kennedy trafen, schließt jedoch auf Basis akustischer Gutachten auf eine hohe Wahrscheinlichkeit zweier Schützen und einer wahrscheinlichen Verschwörung, weist zugleich mehrere Einzeltheorien zurück und identifiziert keinen zweiten Schützen.',
      limitationsEn: 'Its probable-conspiracy finding relied heavily on police-dictabelt acoustical analysis that was subsequently contested by a 1982 National Academy of Sciences committee; the committee could not identify another gunman or the extent of any conspiracy.',
      limitationsDe: 'Die Annahme einer wahrscheinlichen Verschwörung stützte sich maßgeblich auf eine Polizeifunk-Akustikanalyse, die 1982 von einem Ausschuss der National Academy of Sciences angefochten wurde; weder ein zweiter Schütze noch der Umfang einer Verschwörung wurden identifiziert.',
      verificationStatus: 'CONTESTED',
      checkedOn: '2026-12-13',
    },
  ],
};
