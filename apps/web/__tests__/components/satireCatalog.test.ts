import { describe, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import {
  ARCHETYPE_EXAMPLE_SUBJECTS,
  DEFAULT_SATIRE_ARCHETYPE,
  DEFAULT_SATIRE_SUBJECT,
  LEGACY_SATIRE_SUBJECT_IDS,
  MEDIA_LITERACY_REFERENCES,
  observeTextSignals,
  resolveSatireArchetypeLabel,
  resolveSatireOriginLabel,
  resolveSatireSubjectLabel,
  resolveSatireSubjectPremise,
  SATIRE_ARCHETYPE_IDS,
  SATIRE_SUBJECT_GROUPS,
  SATIRE_SUBJECT_META,
} from '@/utils/satireCatalog';
import {
  CURATED_SPECIMENS,
  getOfflineSpecimen,
  getOfflineSpecimenById,
} from '@/components/generator/satireSpecimens';
import { SATIRE_FORMATS } from '@/store/slices/satireSlice';
import en from '@/locales/en/satire.json';
import de from '@/locales/de/satire.json';

describe('satireCatalog (#372)', () => {
  it('replaces banal default subjects with unique IDs while preserving read compatibility for all legacy IDs', async () => {
    const subjectIds = SATIRE_SUBJECT_META.map((item) => item.id);
    expect(LEGACY_SATIRE_SUBJECT_IDS).not.toContain(DEFAULT_SATIRE_SUBJECT);
    expect(subjectIds.length).toBe(12);
    expect(new Set(subjectIds).size).toBe(12);
    expect(SATIRE_SUBJECT_GROUPS.length).toBe(6);
    expect(new Set(SATIRE_SUBJECT_GROUPS).size).toBe(6);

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
    expect(resolveSatireOriginLabel('specimen', tEn)).toBe(en.ui.specimenOrigin);
    expect(resolveSatireOriginLabel('provider', tEn)).toBe(en.ui.providerOrigin);
    expect(resolveSatireOriginLabel(undefined, tEn)).toBeNull();

    await i18n.changeLanguage('de');
    const tDe = i18n.t.bind(i18n);
    expect(resolveSatireSubjectLabel('CATS', tDe)).toBe(de.legacySubjects.CATS);
    expect(resolveSatireSubjectLabel(DEFAULT_SATIRE_SUBJECT, tDe)).toBe(de.subjects[DEFAULT_SATIRE_SUBJECT].label);
  });

  it('preserves the four established archetypes and defines four distinct additions with bilingual debriefs and example pairings', async () => {
    expect(SATIRE_ARCHETYPE_IDS).toEqual([
      'ANCIENT', 'CYBER', 'GOV', 'BIO', 'COSMIC', 'PSEUDOSCIENCE', 'CHRONOLOGY', 'EPISTEMIC',
    ]);
    expect(new Set(SATIRE_ARCHETYPE_IDS).size).toBe(8);
    expect(SATIRE_ARCHETYPE_IDS).toContain(DEFAULT_SATIRE_ARCHETYPE);

    await i18n.changeLanguage('en');
    const tEn = i18n.t.bind(i18n);
    const activeIds = new Set<string>(SATIRE_SUBJECT_META.map((item) => item.id));
    for (const id of SATIRE_ARCHETYPE_IDS) {
      expect(resolveSatireArchetypeLabel(id, tEn)).toBe(en.archetypes[id].label);
      expect(en.literacy.archetypes[id].title.length).toBeGreaterThan(0);
      expect(de.literacy.archetypes[id].title.length).toBeGreaterThan(0);
      const examples = ARCHETYPE_EXAMPLE_SUBJECTS[id];
      expect(new Set(examples).size).toBe(2);
      for (const exampleId of examples) {
        expect(activeIds.has(exampleId)).toBe(true);
      }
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

  it('covers all 8 narrative archetypes and all 4 formats across 8 bilingual offline curated specimens (#372)', async () => {
    expect(CURATED_SPECIMENS).toHaveLength(8);
    expect(new Set(CURATED_SPECIMENS.map((item) => item.id)).size).toBe(8);
    expect(new Set(CURATED_SPECIMENS.map((item) => item.params.archetype))).toEqual(new Set(SATIRE_ARCHETYPE_IDS));
    expect(new Set(CURATED_SPECIMENS.map((item) => item.format))).toEqual(new Set(SATIRE_FORMATS));

    for (const language of ['en', 'de'] as const) {
      await i18n.changeLanguage(language);
      const t = i18n.t.bind(i18n);
      for (const meta of CURATED_SPECIMENS) {
        const specimen = getOfflineSpecimenById(meta.id, t);
        expect(specimen.params.origin).toBe('specimen');
        expect(specimen.data.title.length).toBeGreaterThan(10);
        expect(specimen.data.content.length).toBeGreaterThan(40);
        expect(observeTextSignals(specimen.data.title, specimen.data.content).length).toBeGreaterThan(0);
      }

      // Archetype-aware resolution picks exact format+archetype pair when available
      expect(getOfflineSpecimen('ARTICLE', t, 'ANCIENT').id).toBe('ARTICLE_ANCIENT');
      expect(getOfflineSpecimen('FORUM', t, 'CYBER').id).toBe('FORUM_CYBER');
      expect(getOfflineSpecimen('LEAK', t, 'PSEUDOSCIENCE').id).toBe('LEAK_PSEUDOSCIENCE');
      expect(getOfflineSpecimen('BROADCAST', t, 'BIO').id).toBe('BROADCAST_BIO');
      // Falls back cleanly to canonical format specimen when archetype belongs to another format
      expect(getOfflineSpecimen('LEAK', t, 'COSMIC').id).toBe('LEAK_GOV');
    }
  });
});
