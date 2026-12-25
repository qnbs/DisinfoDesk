import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AssessedClaimsPanel } from '@/components/theory/AssessedClaimsPanel';
import { DocumentedHarmPanel } from '@/components/theory/DocumentedHarmPanel';
import { EvidenceRubricPanel } from '@/components/theory/EvidenceRubricPanel';
import type { DocumentedHarm, TheoryClaim, TheorySource } from '@/types';

const makeSource = (overrides: Partial<TheorySource> = {}): TheorySource => ({
  url: 'https://www.govinfo.gov/record-1',
  titleDe: 'Senatsanhörung 1977',
  titleEn: '1977 Senate Hearing',
  publisher: 'U.S. Senate',
  publishedYear: 1977,
  verificationStatus: 'PRIMARY',
  kind: 'official',
  claimRelation: 'supports',
  ...overrides,
});

describe('Step 6.3 directional evidence profile and claim panels (#569)', () => {
  it('renders explicit direction on EvidenceRubricPanel for supporting vs refuting sources', () => {
    const { rerender } = render(
      <EvidenceRubricPanel
        references={[
          makeSource({ url: 'https://a.example/1', publisher: 'Archive A', claimRelation: 'supports' }),
          makeSource({ url: 'https://b.example/2', publisher: 'Archive B', claimRelation: 'supports' }),
        ]}
      />,
    );
    expect(screen.getByText(/^(Sources support|Quellen stützen)$/i)).toBeInTheDocument();

    rerender(
      <EvidenceRubricPanel
        references={[
          makeSource({ url: 'https://a.example/1', publisher: 'Journal A', claimRelation: 'refutes' }),
          makeSource({ url: 'https://b.example/2', publisher: 'Journal B', claimRelation: 'refutes' }),
        ]}
      />,
    );
    expect(screen.getByText(/^(Sources contradict|Quellen widersprechen)$/i)).toBeInTheDocument();
  });

  it('keeps documented core and refuted embellishment separated without collapsing to competing findings', () => {
    const claims: TheoryClaim[] = [
      {
        id: 'core-1',
        role: 'core',
        textDe: 'Geheime Versuche fanden statt.',
        textEn: 'Secret experiments took place.',
        result: 'documented',
        reasonDe: 'Belegt durch Senatsakten und Justizunterlagen.',
        reasonEn: 'Documented by Senate hearings and DOJ records.',
        wouldChangeDe: 'Neue Gegenakten.',
        wouldChangeEn: 'New counter-records.',
        checkedOn: '2026-12-25',
        sources: [
          makeSource({ url: 'https://www.govinfo.gov/1', publisher: 'U.S. Senate', claimRelation: 'supports' }),
          makeSource({ url: 'https://www.justice.gov/2', publisher: 'U.S. DOJ', claimRelation: 'supports' }),
        ],
      },
      {
        id: 'emb-1',
        role: 'embellishment',
        textDe: 'Vollständige Fernsteuerung von Menschen gelang.',
        textEn: 'Complete remote mind control succeeded.',
        result: 'refuted',
        reasonDe: 'Beide Untersuchungen zeigen das Scheitern dieser Ziele.',
        reasonEn: 'Both inquiries show those goals failed.',
        wouldChangeDe: 'Reproduzierbare Primärbelege.',
        wouldChangeEn: 'Reproducible primary evidence.',
        checkedOn: '2026-12-25',
        sources: [
          makeSource({ url: 'https://journal-a.example/1', publisher: 'Journal A', claimRelation: 'refutes' }),
          makeSource({ url: 'https://journal-b.example/2', publisher: 'Journal B', claimRelation: 'refutes' }),
        ],
      },
      {
        id: 'open-1',
        role: 'embellishment',
        textDe: 'Einzelne weitere Aktenbestände.',
        textEn: 'Specific further file holdings.',
        result: 'unsupported',
        searchNoteDe: 'Geprüft in National Archives und FOIA-Reading-Room.',
        searchNoteEn: 'Searched National Archives and FOIA Reading Room.',
        reasonDe: 'Keine Belege in zugänglichen Beständen.',
        reasonEn: 'No records in accessible holdings.',
        wouldChangeDe: 'Neu freigegebene Akten.',
        wouldChangeEn: 'Newly declassified files.',
        checkedOn: '2026-12-25',
        sources: [],
      },
      {
        id: 'pending-1',
        role: 'embellishment',
        textDe: 'Noch offene Einzelbehauptung.',
        textEn: 'Pending detail claim.',
        result: 'pending',
        reasonDe: 'Prüfung steht noch aus.',
        reasonEn: 'Review is still pending.',
        wouldChangeDe: 'Erste Quellenprüfung.',
        wouldChangeEn: 'Initial source review.',
        checkedOn: '2026-12-25',
        sources: [],
      },
    ];

    render(
      <>
        <AssessedClaimsPanel entryType="documented_case" assessedClaims={claims} language="en" />
        <EvidenceRubricPanel references={[]} assessedClaims={claims} />
      </>,
    );

    expect(screen.getByText(/Documented case|Belegter Fall/i)).toBeInTheDocument();
    expect(screen.getByText(/Evaluated per claim|Nach Behauptung getrennt/i)).toBeInTheDocument();
    expect(screen.queryByText(/Competing findings|Konkurrierende Befunde/i)).not.toBeInTheDocument();
    expect(screen.getByText('Secret experiments took place.')).toBeInTheDocument();
    expect(screen.getByText('Complete remote mind control succeeded.')).toBeInTheDocument();
    expect(screen.getByText(/Searched National Archives and FOIA Reading Room\./)).toBeInTheDocument();
    expect(screen.getByText(/Not yet reviewed|Noch nicht geprüft/i)).toBeInTheDocument();
  });

  it('renders DocumentedHarmPanel with affected, responsible, consequences, and primary records', () => {
    const harm: DocumentedHarm = {
      harmedDe: 'Unwissende Versuchspersonen in Kliniken und Gefängnissen.',
      harmedEn: 'Unwitting human subjects in hospitals and prisons.',
      responsibleDe: 'CIA-Projektverantwortliche und beteiligte Auftragnehmer.',
      responsibleEn: 'CIA project officials and participating contractors.',
      outcomeDe: 'Senatsuntersuchungen 1975–1977 und neue Ethikregeln.',
      outcomeEn: '1975–1977 Senate hearings and revised oversight rules.',
      sources: [makeSource()],
    };

    render(<DocumentedHarmPanel harm={harm} language="en" />);
    expect(screen.getByText('Unwitting human subjects in hospitals and prisons.')).toBeInTheDocument();
    expect(screen.getByText('CIA project officials and participating contractors.')).toBeInTheDocument();
    expect(screen.getByText('1975–1977 Senate hearings and revised oversight rules.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /1977 Senate Hearing/i })).toHaveAttribute(
      'href',
      'https://www.govinfo.gov/record-1',
    );
  });

  it('blocks non-http(s) URLs with toWebUrl and displays source scope, note, and limitations', () => {
    const claims: TheoryClaim[] = [
      {
        id: 'c-guard',
        role: 'core',
        textDe: 'Prüft sichere Links.',
        textEn: 'Checks safe links.',
        result: 'documented',
        reasonDe: 'Begründung.',
        reasonEn: 'Reason.',
        wouldChangeDe: 'Neue Akten.',
        wouldChangeEn: 'New files.',
        sources: [
          makeSource({
            url: 'javascript:alert(1)',
            titleEn: 'Unsafe scheme source',
            titleDe: 'Unsafe scheme source',
            claimScopeEn: 'Covers archival hearing scope only.',
            noteEn: 'Explains committee findings.',
            limitationsEn: 'Records from 1973 were partially destroyed.',
          }),
        ],
      },
    ];

    render(<AssessedClaimsPanel entryType="documented_case" assessedClaims={claims} language="en" />);
    expect(screen.queryByRole('link', { name: /Unsafe scheme source/i })).not.toBeInTheDocument();
    expect(screen.getByText('Unsafe scheme source')).toBeInTheDocument();
    expect(screen.getByText(/Covers archival hearing scope only\./)).toBeInTheDocument();
    expect(screen.getByText(/Explains committee findings\./)).toBeInTheDocument();
    expect(screen.getByText(/Records from 1973 were partially destroyed\./)).toBeInTheDocument();
  });
});
