import { describe, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import {
  DEFAULT_SATIRE_ARCHETYPE,
  DEFAULT_SATIRE_SUBJECT,
  LEGACY_SATIRE_SUBJECT_IDS,
  MEDIA_LITERACY_REFERENCES,
  observeTextSignals,
  resolveSatireArchetypeLabel,
  resolveSatireSubjectLabel,
  resolveSatireSubjectPremise,
  SATIRE_ARCHETYPE_IDS,
  SATIRE_SUBJECT_GROUPS,
  SATIRE_SUBJECT_META,
} from '@/components/generator/satireCatalog';
import en from '@/locales/en/satire.json';
import de from '@/locales/de/satire.json';

describe('satireCatalog (#372)', () => {
  it('replaces banal default subjects while preserving read compatibility for all legacy IDs', async () => {
    expect(LEGACY_SATIRE_SUBJECT_IDS).not.toContain(DEFAULT_SATIRE_SUBJECT);
    expect(SATIRE_SUBJECT_META.length).toBe(12);
    expect(SATIRE_SUBJECT_GROUPS.length).toBe(6);

    await i18n.changeLanguage('en');
    const tEn = i18n.t.bind(i18n);
    for (const subject of SATIRE_SUBJECT_META) {
      expect(resolveSatireSubjectLabel(subject.id, tEn)).toBe(en.subjects[subject.id].label);
      expect(resolveSatireSubjectPremise(subject.id, tEn)).toBe(en.subjects[subject.id].premise);
    }
    for (const legacyId of LEGACY_SATIRE_SUBJECT_IDS) {
      expect(resolveSatireSubjectLabel(legacyId, tEn)).toBe(en.legacySubjects[legacyId]);
      expect(resolveSatireSubjectPremise(legacyId, tEn)).toBeNull();
    }
    expect(resolveSatireSubjectLabel('CUSTOM_UNKNOWN', tEn)).toBe('CUSTOM_UNKNOWN');

    await i18n.changeLanguage('de');
    const tDe = i18n.t.bind(i18n);
    expect(resolveSatireSubjectLabel('CATS', tDe)).toBe(de.legacySubjects.CATS);
    expect(resolveSatireSubjectLabel(DEFAULT_SATIRE_SUBJECT, tDe)).toBe(de.subjects[DEFAULT_SATIRE_SUBJECT].label);
  });

  it('preserves the four established archetypes and defines four distinct additions with bilingual debriefs', async () => {
    expect(SATIRE_ARCHETYPE_IDS).toEqual([
      'ANCIENT', 'CYBER', 'GOV', 'BIO', 'COSMIC', 'PSEUDOSCIENCE', 'CHRONOLOGY', 'EPISTEMIC',
    ]);
    expect(SATIRE_ARCHETYPE_IDS).toContain(DEFAULT_SATIRE_ARCHETYPE);

    await i18n.changeLanguage('en');
    const tEn = i18n.t.bind(i18n);
    for (const id of SATIRE_ARCHETYPE_IDS) {
      expect(resolveSatireArchetypeLabel(id, tEn)).toBe(en.archetypes[id].label);
      expect(en.literacy.archetypes[id].title.length).toBeGreaterThan(0);
      expect(de.literacy.archetypes[id].title.length).toBeGreaterThan(0);
    }
    expect(resolveSatireArchetypeLabel('UNKNOWN_ARCHETYPE', tEn)).toBe('UNKNOWN_ARCHETYPE');
  });

  it('detects observable surface rhetorical cues deterministically in both EN and DE text', () => {
    expect(observeTextSignals(en.specimens.LEAK.title, en.specimens.LEAK.content)).toEqual(
      expect.arrayContaining(['ALL_CAPS_URGENCY', 'INSIDER_SECRECY']),
    );
    expect(observeTextSignals(en.specimens.FORUM.title, en.specimens.FORUM.content)).toContain('RHETORICAL_QUESTIONING');
    expect(observeTextSignals(en.specimens.ARTICLE.title, en.specimens.ARTICLE.content)).toContain('EXCLAMATION_PRESSURE');
    expect(observeTextSignals(en.specimens.BROADCAST.title, en.specimens.BROADCAST.content)).toContain('TRANSCRIPT_DIALOGUE');
    expect(observeTextSignals(de.specimens.BROADCAST.title, de.specimens.BROADCAST.content)).toContain('TRANSCRIPT_DIALOGUE');
    expect(observeTextSignals('Calm summary', 'A plain fictional note without urgency markers.')).toEqual([]);
  });

  it('exposes independently verifiable media-literacy references with HTTPS URLs', () => {
    expect(MEDIA_LITERACY_REFERENCES.length).toBeGreaterThanOrEqual(4);
    for (const ref of MEDIA_LITERACY_REFERENCES) {
      expect(ref.url).toMatch(/^https:\/\//);
      expect(en.literacy.references.items[ref.id].length).toBeGreaterThan(10);
      expect(de.literacy.references.items[ref.id].length).toBeGreaterThan(10);
    }
  });
});
