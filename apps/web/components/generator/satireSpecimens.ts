import type { Language, SatireParams, SatireResponse } from '../../types';
import type { SatireFormat } from '../../store/slices/satireSlice';

export interface OfflineSpecimen {
  readonly data: SatireResponse;
  readonly format: SatireFormat;
  readonly params: SatireParams;
}

/**
 * Curated offline fictional specimens for all four Generator formats (#372).
 * Deliberately absurd, harmless, and free of real-person targeting so users can inspect
 * every artifact genre, the printed reveal, and the rhetorical-device breakdown without an API key.
 */
const SPECIMENS: Record<Language, Record<SatireFormat, OfflineSpecimen>> = {
  en: {
    LEAK: {
      format: 'LEAK',
      params: { subject: 'CATS', archetype: 'CYBER', paranoia: 78, format: 'LEAK' },
      data: {
        title: 'PROJECT PURR-NET: FELINES CONTROL RESIDENTIAL WI-FI',
        content:
          'INTERNAL MEMO // EYES ONLY.\n\nSub-Committee 42B has confirmed that household cats do not sit on warm routers for thermal comfort. Field telemetry shows rhythmic tail swishes modulate 5 GHz packets whenever a human tries to cancel a subscription.\n\nRECOMMENDATION: Maintain normal kibble distribution until firmware patch v9.2 ("Laser Dot Distraction") completes peer review. Do not make eye contact with ginger tabbies near fiber cabinets.',
      },
    },
    FORUM: {
      format: 'FORUM',
      params: { subject: 'SOCKS', archetype: 'GOV', paranoia: 84, format: 'FORUM' },
      data: {
        title: 'WAKE UP: The Single-Sock Quota Is Written Into Appliance Law',
        content:
          'Think about it. Have you EVER seen two matching socks leave a spin cycle without paying the Lint Tax? Every washing machine shipped since 1998 contains a tiny bureaucratic valve regulated by the Federal Haberdashery Board.\n\nI measured my laundry basket for six months. Eleven left socks vanished on Tuesdays. Coincidence? Ask yourself who benefits when you buy a fresh 12-pack every autumn.',
      },
    },
    ARTICLE: {
      format: 'ARTICLE',
      params: { subject: 'CLOUDS', archetype: 'ANCIENT', paranoia: 62, format: 'ARTICLE' },
      data: {
        title: 'CUMULUS CARTEL CAUGHT RECYCLING MEDIEVAL WEATHER',
        content:
          'SHOCKING DISCOVERY: Amateur skywatchers with vintage binoculars report that the exact same anvil-shaped cloud seen over York in 1412 reappeared above a municipal car park last Thursday.\n\nInsiders whisper that an ancient guild of barometer keepers has been renting out a fleet of seven reusable clouds to save on atmospheric condensation fees. Official meteorologists declined to comment while suspiciously adjusting their umbrellas.',
      },
    },
    BROADCAST: {
      format: 'BROADCAST',
      params: { subject: 'TIME', archetype: 'BIO', paranoia: 91, format: 'BROADCAST' },
      data: {
        title: 'MIDNIGHT FREQUENCY: WHERE DID THE MISSING HOUR GO?',
        content:
          '[HOST — 02:14 LOCAL]: You are tuned to Sub-Harmonic 108.4. Every spring they tell you to spring forward — one whole hour, gone like mist.\n\n[CALLER #4 — "CLOCKSMITH"]: Check the houseplants, man! My fern grew two extra leaves during Daylight Saving shift. They are siphoning sixty minutes of human sleep to speed-grow ornamental moss in subterranean greenhouses.\n\n[HOST]: Stay awake, folks. Keep an analog pocket watch under your pillow.',
      },
    },
  },
  de: {
    LEAK: {
      format: 'LEAK',
      params: { subject: 'CATS', archetype: 'CYBER', paranoia: 78, format: 'LEAK' },
      data: {
        title: 'PROJEKT SCHNURR-NET: KATZEN STEUERN DAS HEIM-WLAN',
        content:
          'INTERNES MEMO // NUR FÜR DEN DIENSTGEBRAUCH.\n\nUnterausschuss 42B bestätigt: Hauskatzen sitzen nicht aus Wärmebedarf auf Routern. Feldmessungen zeigen, dass rhythmisches Schwanzwedeln 5-GHz-Pakete drosselt, sobald Menschen ein Abo kündigen wollen.\n\nEMPFEHLUNG: Reguläre Futterausgabe fortsetzen, bis Firmware-Patch v9.2 („Laserpunkt-Ablenkung“) freigegeben ist. Direkten Blickkontakt mit getigerten Exemplaren nahe Glasfaserverteilern vermeiden.',
      },
    },
    FORUM: {
      format: 'FORUM',
      params: { subject: 'SOCKS', archetype: 'GOV', paranoia: 84, format: 'FORUM' },
      data: {
        title: 'WACHT AUF: Die Einzelsocken-Quote steht in der Geräteverordnung',
        content:
          'Denkt doch mal nach. Habt ihr JEMALS erlebt, dass zwei passende Socken den Schleudergang ohne Flusensteuer überstehen? Jede Waschmaschine seit 1998 besitzt ein winziges Behördenventil der Bundesstelle für Textilsymmetrie.\n\nIch habe sechs Monate lang Buch geführt: Elf linke Socken verschwanden ausgerechnet dienstags. Zufall? Fragt euch, wer profitiert, wenn ihr jeden Herbst ein frisches Zwölferpack kauft.',
      },
    },
    ARTICLE: {
      format: 'ARTICLE',
      params: { subject: 'CLOUDS', archetype: 'ANCIENT', paranoia: 62, format: 'ARTICLE' },
      data: {
        title: 'KUMULUS-KARTELL RECYCELT MITTELALTERLICHES WETTER!',
        content:
          'ENTHÜLLUNG: Hobby-Himmelsbeobachter mit Fernglas berichten, dass exakt dieselbe Amboss-Wolke aus dem Jahr 1412 am vergangenen Donnerstag erneut über einem Baumarktparkplatz schwebte.\n\nInsider flüstern, eine uralte Gilde der Barometerwächter vermiete eine Flotte aus sieben Mehrweg-Wolken, um Kondensationsgebühren zu sparen. Offizielle Wetterdienste schwiegen auffällig und spannten demonstrativ ihre Schirme auf.',
      },
    },
    BROADCAST: {
      format: 'BROADCAST',
      params: { subject: 'TIME', archetype: 'BIO', paranoia: 91, format: 'BROADCAST' },
      data: {
        title: 'NACHTFREQUENZ: WO BLEIBT DIE GESTOHLENE STUNDE?',
        content:
          '[MODERATION — 02:14 ORTSZEIT]: Ihr hört Sub-Harmonie 108,4. Jeden Frühling heißt es: Uhr vorstellen — eine ganze Stunde einfach verschwunden.\n\n[ANRUFER #4 — „UHRENMACHER“]: Schaut euch die Zimmerpflanzen an! Mein Farn hat in der Zeitumstellungsnacht zwei neue Wedel getrieben. Sie zapfen sechzig Minuten Schlaf ab, um unterirdisches Ziermoos im Zeitraffer zu züchten.\n\n[MODERATION]: Bleibt wach, Leute. Legt eine mechanische Taschenuhr unters Kopfkissen.',
      },
    },
  },
};

export function getOfflineSpecimen(language: Language, format: SatireFormat): OfflineSpecimen {
  return SPECIMENS[language][format];
}

export interface SafeExportLabels {
  readonly banner: string;
  readonly footer: string;
  readonly formatLabel: string;
}

/**
 * Wraps copied or exported Generator text with an unmistakable fictional-satire watermark
 * so satire artifacts cannot be detached from their media-literacy framing (#372).
 */
export function formatSafeExportText(
  satire: SatireResponse,
  labels: SafeExportLabels,
): string {
  const divider = '='.repeat(60);
  return [
    divider,
    labels.banner,
    `[${labels.formatLabel}]`,
    divider,
    '',
    satire.title,
    '',
    satire.content,
    '',
    divider,
    labels.footer,
    divider,
  ].join('\n');
}
