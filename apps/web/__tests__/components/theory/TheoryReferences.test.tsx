/** The theory page lists its sources with kind, note and the day they were read (#368). */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import i18n from '@/i18n/init';
import { TheoryReferences } from '@/components/theory/TheoryReferences';
import { CATALOG_REFERENCES } from '@/data/references';
import de from '@/locales/de/detail.json';
import en from '@/locales/en/detail.json';

afterEach(cleanup);

describe.each([['de', de], ['en', en]] as const)('theory references (%s)', (language, texts) => {
  it('links each source safely and shows its kind, note and check date', async () => {
    await i18n.changeLanguage(language);
    const sources = CATALOG_REFERENCES.t55;
    render(<TheoryReferences references={sources} language={language} />);
    const region = within(screen.getByRole('region', { name: texts.furtherReading }));
    const links = region.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(sources.map(({ url }) => url));
    for (const link of links) expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(region.getByText(texts.sourceKind.scholarly)).toBeInTheDocument();
    expect(region.getByText(language === 'de' ? sources[0].noteDe ?? '' : sources[0].noteEn ?? '')).toBeInTheDocument();
    expect(region.getByText(/doi:10\.1038\/361040a0/)).toBeInTheDocument();
    const [before] = texts.checkedOn.split('{{date}}');
    expect(region.getByText((content) => content.startsWith(before))).toBeInTheDocument();
  });

  it('leaves out an impossible check date instead of breaking the page', async () => {
    await i18n.changeLanguage(language);
    const [source] = CATALOG_REFERENCES.t55;
    render(<TheoryReferences references={[{ ...source, checkedOn: '2026-99-99' }]} language={language} />);
    expect(screen.getByRole('link')).toBeInTheDocument();
    const [before] = texts.checkedOn.split('{{date}}');
    expect(screen.queryByText((content) => content.startsWith(before))).toBeNull();
  });

  it('omits classification labels when a source has no kind', async () => {
    await i18n.changeLanguage(language);
    const [{ kind: _omitted, ...withoutKind }] = CATALOG_REFERENCES.t55;
    render(<TheoryReferences references={[withoutKind]} language={language} />);
    expect(screen.getByRole('link')).toBeInTheDocument();
    for (const label of Object.values(texts.sourceKind)) {
      expect(screen.queryByText(label)).toBeNull();
    }
  });

  it('shows claim relations, narrower claim scope, contested status, source limitations, and neutralizes unsafe URLs (#145, #401)', async () => {
    await i18n.changeLanguage(language);
    const [firestone] = CATALOG_REFERENCES.t11;
    render(
      <TheoryReferences
        references={[
          firestone,
          { ...firestone, url: 'javascript:alert(1)', titleDe: 'Unsafe Entry', titleEn: 'Unsafe Entry' },
        ]}
        language={language}
      />,
    );
    const region = within(screen.getByRole('region', { name: texts.furtherReading }));
    expect(region.getAllByText(texts.claimRelation.contextualizes)).toHaveLength(2);
    expect(region.getAllByText((content) => content.includes(texts.claimScopeLabel))).toHaveLength(2);
    expect(region.getAllByText(texts.sourceStatus.CONTESTED)).toHaveLength(2);
    expect(region.getAllByText((content) => content.includes(texts.sourceLimitationsLabel))).toHaveLength(2);
    expect(region.getAllByRole('link')).toHaveLength(1);
    expect(region.getByText('Unsafe Entry')).toBeInTheDocument();
  });
});
