import type { ClaimRelation, DocumentedHarm, SourceVerificationStatus, Theory, TheoryClaim, TheorySource } from '../types';
import { CATALOG_REFERENCES } from './references';

export interface CatalogAssessment {
  readonly assessedClaims: readonly TheoryClaim[];
  readonly documentedHarm?: DocumentedHarm;
}

/** Stable IDs of the four complete worked examples introduced in Step 6.4 (#569). */
export const WORKED_EXAMPLE_IDS = ['t79', 't15', 't16', 't2'] as const;
export type WorkedExampleId = (typeof WORKED_EXAMPLE_IDS)[number];

interface ClaimSourceOverride {
  readonly claimRelation: ClaimRelation;
  readonly claimScopeDe: string;
  readonly claimScopeEn: string;
  readonly verificationStatus?: SourceVerificationStatus;
}

/** Reuses a verified catalog reference with claim-specific direction and scope (single source of truth). */
function cite(entryId: string, url: string, override?: ClaimSourceOverride): TheorySource {
  const base = (CATALOG_REFERENCES[entryId] ?? []).find((source) => source.url === url);
  if (!base) {
    throw new Error(`Missing catalog reference ${url} for entry ${entryId}`);
  }
  return override ? { ...base, ...override } : base;
}

const MKULTRA_SIMS = 'https://www.law.cornell.edu/supremecourt/text/471/159';
const MKULTRA_SENATE = 'https://www.govinfo.gov/app/details/CHRG-95shrg96408O';
const MKULTRA_NSA_2024 = 'https://nsarchive.gwu.edu/briefing-book/dnsa-intelligence/2024-12-23/cia-behavior-control-experiments-focus-new-scholarly';
const MKULTRA_NSA_2025 = 'https://nsarchive.gwu.edu/briefing-book/dnsa-intelligence/2025-10-30/top-secret-testimony-cias-mkultra-chief-50-years-later';

const RV_AIR = 'https://irp.fas.org/program/collect/air1995.pdf';
const RV_UCDAVIS = 'https://www.ucdavis.edu/news/psychic-spying-research-produces-credible-evidence';
const RV_BBC = 'https://www.bbc.com/news/world-us-canada-38663522';

const JFK_WARREN = 'https://www.archives.gov/research/jfk/warren-commission-report/chapter-1.html';
const JFK_HSCA = 'https://www.archives.gov/research/jfk/select-committee-report/summary.html';
const JFK_OJP = 'https://www.ojp.gov/ncjrs/virtual-library/abstracts/acoustic-gunshot-analysis-kennedy-assassination-and-beyond';
const JFK_ARRB = 'https://www.archives.gov/research/jfk/review-board';
const JFK_MUSEUM = 'https://www.jfk.org/timeline-events/warren-commission-report/';
const JFK_UVA = 'https://news.virginia.edu/content/declassified-jfk-papers-reveal-intelligence-operations-and-secrets';

const CHEM_SHEARER = 'https://iopscience.iop.org/article/10.1088/1748-9326/11/8/084011';
const CHEM_EPA = 'https://www.epa.gov/regulations-emissions-vehicles-and-engines/Contrails';
const CHEM_UBA = 'https://www.umweltbundesamt.de/publikationen/chemtrails-gefaehrliche-experimente-atmosphaere';

const MKULTRA_ASSESSMENT: CatalogAssessment = {
  documentedHarm: {
    harmedDe: 'Ahnungslose Versuchspersonen in den USA und Kanada — darunter Psychiatriepatientinnen und -patienten (etwa am Allan Memorial Institute in Montreal), Krankenhauspatienten, Inhaftierte sowie Beschäftigte von Militär und CIA wie der Biochemiker Frank Olson. Der U.S. Supreme Court hielt 1985 fest, dass mindestens zwei Menschen infolge von MKULTRA-Versuchen starben und weitere gesundheitliche Schäden erlitten haben können.',
    harmedEn: 'Unwitting subjects in the United States and Canada — including psychiatric patients (such as at the Allan Memorial Institute in Montreal), hospital patients, prisoners, and military or CIA personnel such as biochemist Frank Olson. In 1985, the U.S. Supreme Court noted that at least two people died as a result of MKULTRA experiments and that others may have suffered impaired health.',
    responsibleDe: 'Die Central Intelligence Agency (CIA), insbesondere die Technical Services Division unter Leitung von Sidney Gottlieb im Verantwortungsbereich der CIA-Führung um Richard Helms, umgesetzt über rund 149 Teilprojekte an mindestens 80 Einrichtungen mit 185 privaten Forschenden.',
    responsibleEn: 'The Central Intelligence Agency (CIA), specifically its Technical Services Division directed by Sidney Gottlieb under senior agency leadership including Richard Helms, carried out through roughly 149 subprojects across at least 80 institutions and 185 private researchers.',
    outcomeDe: '1973 ordneten Helms und Gottlieb die Vernichtung der meisten Originalakten an. Nach Enthüllungen der Rockefeller-Kommission (1975), des Church Committee (1975–1976) und der Senatsanhörung von 1977 verbot Executive Order 12333 (§ 2.10) heimliche Menschenversuche durch US-Geheimdienste ausdrücklich. Im Urteil CIA v. Sims (1985) erlaubte der Supreme Court der CIA jedoch, Namen beteiligter Forscher nach FOIA unter Verschluss zu halten.',
    outcomeEn: 'In 1973, Helms and Gottlieb ordered most original files destroyed. Following disclosures by the Rockefeller Commission (1975), the Church Committee (1975–1976), and the 1977 Senate hearings, Executive Order 12333 (§ 2.10) expressly prohibited non-consensual human experimentation by U.S. intelligence agencies. In CIA v. Sims (1985), however, the Supreme Court allowed the CIA to withhold researcher names under FOIA.',
    sources: [
      cite('t79', MKULTRA_SIMS),
      cite('t79', MKULTRA_SENATE),
      cite('t79', MKULTRA_NSA_2024),
    ],
  },
  assessedClaims: [
    {
      id: 't79-c1',
      textDe: 'Die CIA finanzierte zwischen 1953 und den 1960er Jahren unter dem Codenamen MKULTRA ein verdecktes Programm zur Verhaltensbeeinflussung, in dem auch ahnungslosen Menschen heimlich LSD und andere Substanzen verabreicht wurden.',
      textEn: 'Between 1953 and the 1960s, the CIA financed a covert behavioral-modification program code-named MKULTRA that included surreptitiously administering LSD and other drugs to unwitting human subjects.',
      role: 'core',
      result: 'documented',
      sources: [
        cite('t79', MKULTRA_SIMS, {
          claimRelation: 'supports',
          claimScopeDe: 'Bestätigt Zeitraum (1953–1966), rund 149 Teilprojekte an mindestens 80 Einrichtungen, heimliche LSD-Gaben an Ahnungslose und mindestens zwei Todesfälle.',
          claimScopeEn: 'Confirms the 1953–1966 timeframe, roughly 149 subprojects at at least 80 institutions, surreptitious LSD dosing of unwitting subjects, and at least two deaths.',
        }),
        cite('t79', MKULTRA_SENATE, {
          claimRelation: 'supports',
          claimScopeDe: 'Amtliche US-Senatsanhörung von 1977 zum CIA-Verhaltensforschungsprogramm MKULTRA.',
          claimScopeEn: 'Official 1977 U.S. Senate joint hearing record on the CIA’s MKULTRA behavioral-modification program.',
        }),
        cite('t79', MKULTRA_NSA_2024, {
          claimRelation: 'supports',
          claimScopeDe: 'Dokumentiert über 1.200 freigegebene Akten zu MKULTRA-Safehouses in New York und San Francisco sowie zu Versuchen in Montreal und Georgetown.',
          claimScopeEn: 'Documents over 1,200 declassified records covering MKULTRA safehouses in New York and San Francisco as well as experiments in Montreal and Georgetown.',
        }),
      ],
      reasonDe: 'Durch ein Urteil des U.S. Supreme Court, amtliche Anhörungsprotokolle des US-Senats und unabhängig edierte Archivdokumente übereinstimmend belegt.',
      reasonEn: 'Corroborated across a U.S. Supreme Court opinion, official U.S. Senate hearing records, and independently edited archival records.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Die Kernexistenz des Programms ist amtlich anerkannt; neue Akten können lediglich Umfang, einzelne Teilprojekte oder weitere Betroffene präzisieren.',
      wouldChangeEn: 'The program’s core existence is officially established; newly released records could only refine its scale, specific subprojects, or additional affected people.',
    },
    {
      id: 't79-c2',
      textDe: 'CIA-Direktor Richard Helms ließ 1973 den Großteil der ursprünglichen MKULTRA-Akten vernichten, sodass spätere Untersuchungen auf erhaltene Finanzunterlagen und Zeugenaussagen angewiesen waren.',
      textEn: 'In 1973, CIA Director Richard Helms ordered most original MKULTRA files destroyed, leaving later inquiries reliant on surviving financial records and testimony.',
      role: 'core',
      result: 'documented',
      sources: [
        cite('t79', MKULTRA_SENATE, {
          claimRelation: 'supports',
          claimScopeDe: 'Dokumentiert die parlamentarische Aufarbeitung auf Basis der 1977 wiederentdeckten Finanzakten nach der Aktenvernichtung.',
          claimScopeEn: 'Documents congressional reconstruction from financial records uncovered in 1977 after file destruction.',
        }),
        cite('t79', MKULTRA_NSA_2024, {
          claimRelation: 'supports',
          claimScopeDe: 'Bestätigt, dass Richard Helms 1973 als CIA-Direktor die Vernichtung der MKULTRA-Akten anordnete.',
          claimScopeEn: 'Confirms that Richard Helms ordered the destruction of the CIA’s MKULTRA files as DCI in 1973.',
        }),
        cite('t79', MKULTRA_NSA_2025, {
          claimRelation: 'supports',
          claimScopeDe: 'Dokumentiert die Aktenvernichtung durch Helms und Gottlieb als Hindernis für das Church Committee.',
          claimScopeEn: 'Documents the 1973 file destruction by Helms and Gottlieb as a major obstacle for the Church Committee.',
        }),
      ],
      reasonDe: 'Sowohl die Kongressunterlagen als auch freigegebene Archivakten des National Security Archive bestätigen den Vernichtungsbefehl von 1973.',
      reasonEn: 'Both congressional records and declassified National Security Archive collections confirm the 1973 destruction order.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Neue Aktenfunde könnten zeigen, welche Unterlagen die Vernichtung überdauerten, nicht aber die dokumentierte Vernichtungsanordnung widerlegen.',
      wouldChangeEn: 'Additional surviving files could clarify what escaped destruction, but would not overturn the documented 1973 destruction order.',
    },
    {
      id: 't79-c3',
      textDe: 'Der Armee-Biochemiker Frank Olson, dem die CIA im November 1953 heimlich LSD verabreichte und der neun Tage später aus einem New Yorker Hotelfenster stürzte, wurde ermordet, um Geheimprogramme zu vertuschen.',
      textEn: 'Army biochemist Frank Olson, who was secretly given LSD by the CIA in November 1953 and fell to his death from a New York hotel window nine days later, was murdered to cover up secret programs.',
      role: 'embellishment',
      result: 'disputed',
      sources: [
        cite('t79', MKULTRA_NSA_2025, {
          claimRelation: 'contextualizes',
          claimScopeDe: 'Belegt die Befragung Sidney Gottliebs durch Mitarbeiter des Church Committee zum Tod von Frank Olson nach den Enthüllungen der Rockefeller-Kommission.',
          claimScopeEn: 'Documents Church Committee staff questioning of Sidney Gottlieb regarding Frank Olson’s death following Rockefeller Commission disclosures.',
        }),
        cite('t79', MKULTRA_SIMS, {
          claimRelation: 'contextualizes',
          claimScopeDe: 'Hält amtlich fest, dass mindestens zwei Menschen infolge von MKULTRA-Versuchen starben, ohne über Mord oder Suizid im Einzelfall zu urteilen.',
          claimScopeEn: 'Officially notes that at least two people died as a result of MKULTRA experiments without adjudicating homicide versus suicide in an individual case.',
        }),
      ],
      reasonDe: 'Die heimliche LSD-Gabe und der Zusammenhang mit MKULTRA sind dokumentiert; ob der Sturz ein Suizid infolge der Vergiftung oder ein Tötungsdelikt war, ist bis heute gerichtlich ungeklärt und zwischen Behörden, Familie und Fachleuten umstritten.',
      reasonEn: 'The covert LSD dosing and link to MKULTRA are documented, but whether Olson’s fatal fall was a suicide following the dosing or a homicide has never been settled in court and remains disputed.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Ein rechtskräftiges Ermittlungs- oder Gerichtsergebnis oder neu freigegebene Primärakten, die den Ablauf im Hotelzimmer zweifelsfrei belegen.',
      wouldChangeEn: 'A formal judicial or prosecutorial determination, or newly declassified primary records establishing what occurred inside the hotel room beyond reasonable dispute.',
    },
    {
      id: 't79-c4',
      textDe: 'Mit MKULTRA gelang der CIA eine zuverlässige Bewusstseinskontrolle, mit der sich Menschen auf Abruf wie programmierte Attentäter steuern ließen.',
      textEn: 'MKULTRA enabled the CIA to build reliable mind-control programming capable of turning people into remote-controlled assassins on cue.',
      role: 'embellishment',
      result: 'unsupported',
      sources: [
        cite('t79', MKULTRA_NSA_2025, {
          claimRelation: 'contextualizes',
          claimScopeDe: 'In seiner freigegebenen Senatsaussage von 1975 erklärte Sidney Gottlieb zu den LSD- und Drogenversuchen, sie hätten ebenso viele Misserfolge wie Erfolge gehabt und seien wohl kein lohnendes Programm gewesen.',
          claimScopeEn: 'In declassified 1975 Senate testimony on the CIA’s LSD and drug trials, Sidney Gottlieb stated they saw “as many failures as successes” and were “probably not a high pay-off program.”',
        }),
        cite('t79', MKULTRA_SENATE, {
          claimRelation: 'contextualizes',
          claimScopeDe: 'Dokumentiert das breite Scheitern operativer Ziele trotz schwerer Menschenrechtsverletzungen.',
          claimScopeEn: 'Documents the program’s broad operational shortcomings alongside severe abuses of human subjects.',
        }),
      ],
      searchNoteDe: 'Geprüft wurden das Urteil CIA v. Sims (1985), die US-Senatsanhörung zu MKULTRA (1977) sowie die Briefing Books #880 und #907 des National Security Archive (2024/2025): Die zugänglichen Akten belegen gefährliche Drogen- und Verhaltensexperimente, enthalten aber keinen Nachweis für eine zuverlässige Fernsteuerung von Menschen auf Abruf.',
      searchNoteEn: 'Reviewed CIA v. Sims (1985), the 1977 U.S. Senate MKULTRA hearing record, and National Security Archive Briefing Books #880 and #907 (2024/2025): available records document abusive drug and behavioral experiments but contain no evidence of reliable remote-controlled assassin programming.',
      reasonDe: 'In den freigegebenen Kongress- und Archivunterlagen gibt es keinen Beleg für eine zuverlässige Gedankensteuerung im Stil des „Manchurian Candidate“; selbst Programmleiter Sidney Gottlieb bewertete den Nutzen der LSD- und Drogenversuche als gering.',
      reasonEn: 'Declassified congressional and archival records provide no evidence of reliable “Manchurian Candidate” mind control; even program chief Sidney Gottlieb assessed the operational payoff of the LSD and drug trials as low.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Verifizierbare Primärdokumente und unabhängig replizierte verhaltenswissenschaftliche Belege dafür, dass eine solche Fernsteuerung tatsächlich erreicht wurde.',
      wouldChangeEn: 'Verifiable primary documentation and independently replicated behavioral-science evidence demonstrating that reliable remote programming was actually achieved.',
    },
  ],
};

const REMOTE_VIEWING_ASSESSMENT: CatalogAssessment = {
  assessedClaims: [
    {
      id: 't15-c1',
      textDe: 'US-Militär und Geheimdienste finanzierten ab den 1970er Jahren bis 1995 parapsychologische Untersuchungen zum sogenannten Remote Viewing, zuletzt unter dem Programmnamen Star Gate.',
      textEn: 'From the 1970s until 1995, U.S. military and intelligence agencies funded parapsychological research into remote viewing, most recently under the program name Star Gate.',
      role: 'core',
      result: 'documented',
      sources: [
        cite('t15', RV_AIR, {
          claimRelation: 'supports',
          claimScopeDe: 'Auftragsgutachten von 1995 zur Bewertung des 20-jährigen US-Regierungsprogramms für Remote Viewing.',
          claimScopeEn: 'Commissioned 1995 evaluation examining the 20-year U.S. government remote-viewing program.',
        }),
        cite('t15', RV_BBC, {
          claimRelation: 'supports',
          claimScopeDe: 'Berichtet über die 2017 erfolgte Online-Freigabe freigegebener CIA-Akten einschließlich des Stargate-Projekts.',
          claimScopeEn: 'Reports on the 2017 public online release of declassified CIA records including the Stargate Project.',
        }),
      ],
      reasonDe: 'Durch das offizielle Bewertungs-Gutachten von 1995 sowie durch die spätere Online-Freigabe der CIA-Akten unabhängig bestätigt.',
      reasonEn: 'Confirmed independently by the commissioned 1995 evaluation report and reporting on the CIA’s public release of declassified Stargate records.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Die staatliche Finanzierung des Programms ist durch freigegebene Akten gesichert; neue Akten können lediglich einzelne Projekte ergänzen.',
      wouldChangeEn: 'Government funding of the program is established by declassified records; further releases could only add operational detail.',
    },
    {
      id: 't15-c2',
      textDe: 'Remote Viewing lieferte US-Geheimdiensten verlässliche, operativ verwertbare Aufklärungsergebnisse.',
      textEn: 'Remote viewing delivered reliable, actionable intelligence for U.S. government operations.',
      role: 'core',
      result: 'refuted',
      sources: [
        cite('t15', RV_AIR, {
          claimRelation: 'refutes',
          claimScopeDe: 'Bewertet die jüngeren Geheimdiensteinsätze und schließt, dass die Angaben zu vage waren und nie eine hinreichende Grundlage für Maßnahmen boten.',
          claimScopeEn: 'Evaluates recent intelligence operations and concludes reports were too vague and never provided an adequate basis for action.',
        }),
      ],
      reasonDe: 'Das 1995 im Auftrag der CIA erstellte AIR-Gutachten kam zu dem Ergebnis, dass ein weiterer Einsatz im Geheimdienst nicht gerechtfertigt war, weil die Angaben zu unbestimmt blieben.',
      reasonEn: 'The 1995 AIR evaluation commissioned for the CIA concluded that continued intelligence use was not warranted because reports remained too vague to act on.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Freigegebene, unabhängig überprüfbare Einsatzprotokolle, die belegen, dass Remote Viewing wiederholt konkrete, anderweitig unbekannte Zielinformationen über Zufallsniveau lieferte.',
      wouldChangeEn: 'Declassified, independently verifiable operational logs showing remote viewing repeatedly supplied specific, otherwise unknown target details above chance.',
    },
    {
      id: 't15-c3',
      textDe: 'Die Laborversuche des Programms wiesen ein echtes übersinnliches Wahrnehmungsphänomen nach.',
      textEn: 'Laboratory experiments under the program demonstrated a genuine paranormal perceptual phenomenon.',
      role: 'core',
      result: 'disputed',
      sources: [
        cite('t15', RV_AIR, {
          claimRelation: 'contextualizes',
          claimScopeDe: 'Hält statistisch auffällige Laborergebnisse fest, betont aber, dass unklar bleibt, ob tatsächlich ein übersinnliches Phänomen gezeigt wurde.',
          claimScopeEn: 'Notes statistically significant laboratory results while concluding it remains unclear whether a paranormal phenomenon was demonstrated.',
        }),
        cite('t15', RV_UCDAVIS, {
          claimRelation: 'contextualizes',
          claimScopeDe: 'Zitiert beide Gutachter: Jessica Utts hielt den Effekt für nachgewiesen, Ray Hyman sah ungeklärte Abweichungen ohne zwingenden Beleg.',
          claimScopeEn: 'Quotes both reviewers: Jessica Utts regarded the effect as proven, while Ray Hyman saw unexplained deviations far from compelling evidence.',
        }),
      ],
      reasonDe: 'Die beiden herangezogenen Gutachter von 1995 zogen gegensätzliche Schlüsse aus denselben Labordaten (Utts pro statistischer Effekt, Hyman contra zwingender Nachweis und Verweis auf methodische Lücken).',
      reasonEn: 'The two 1995 reviewers drew opposing conclusions from the same laboratory record: Utts viewed the statistical effect as established, whereas Hyman cited methodological gaps and saw no compelling proof.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Präregistrierte, unabhängig in mehreren Laboren replizierte Doppelblindstudien mit strenger Kontrolle gegen sensorische Informationslecks und Auswertungsverzerrungen.',
      wouldChangeEn: 'Preregistered, independently replicated double-blind studies across multiple laboratories with strict controls against sensory leakage and scoring bias.',
    },
    {
      id: 't15-c4',
      textDe: 'Freigegebene Star-Gate-Sitzungen belegen die Existenz außerirdischer Stützpunkte oder früherer Zivilisationen auf dem Mars.',
      textEn: 'Declassified Star Gate sessions prove the existence of extraterrestrial bases or past civilizations on Mars.',
      role: 'embellishment',
      result: 'unsupported',
      sources: [],
      searchNoteDe: 'Geprüft wurden das AIR-Gutachten (1995) sowie die Berichterstattung zur Online-Freigabe der CIA-Stargate-Akten (BBC News 2017): Sitzungsprotokolle halten subjektive Eindrücke von Versuchspersonen fest, enthalten aber keine unabhängige naturwissenschaftliche oder planetologische Bestätigung.',
      searchNoteEn: 'Reviewed the 1995 AIR evaluation and reporting on the CIA’s declassified Stargate archive (BBC News 2017): session transcripts record subjective impressions by participants and provide no independent scientific or planetary corroboration.',
      reasonDe: 'Dass ein Protokoll in einem freigegebenen CIA-Archiv liegt, belegt nur, dass eine solche Sitzung stattfand — nicht, dass die beschriebenen Inhalte der Wirklichkeit entsprechen.',
      reasonEn: 'The presence of a session transcript in a declassified CIA archive documents only that a session took place, not that the imagined target exists in reality.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Unabhängige planetologische oder raumfahrtgestützte Messdaten, die solche Strukturen direkt nachweisen.',
      wouldChangeEn: 'Independent planetary-science or spacecraft imaging data directly confirming such structures.',
    },
  ],
};

const JFK_ASSESSMENT: CatalogAssessment = {
  assessedClaims: [
    {
      id: 't16-c1',
      textDe: 'Lee Harvey Oswald gab am 22. November 1963 aus dem sechsten Stock des Texas School Book Depository Gewehrschüsse ab, die Präsident John F. Kennedy trafen und töteten.',
      textEn: 'On 22 November 1963, Lee Harvey Oswald fired rifle shots from the sixth floor of the Texas School Book Depository that struck and killed President John F. Kennedy.',
      role: 'core',
      result: 'documented',
      sources: [
        cite('t16', JFK_WARREN, {
          claimRelation: 'supports',
          claimScopeDe: 'Abschlussbericht der Warren-Kommission (1964) zu Tatwaffe, Schussposition und Täterschaft Oswalds.',
          claimScopeEn: 'Warren Commission Final Report (1964) on rifle ownership, firing position, and Oswald’s shots.',
        }),
        cite('t16', JFK_HSCA, {
          claimRelation: 'supports',
          verificationStatus: 'PRIMARY',
          claimScopeDe: 'Stellt 1979 erneut fest, dass Oswald drei Schüsse aus dem sechsten Stock abgab, von denen der zweite und dritte Präsident Kennedy trafen.',
          claimScopeEn: 'Reaffirms in 1979 that Oswald fired three shots from the sixth floor, the second and third striking President Kennedy.',
        }),
        cite('t16', JFK_MUSEUM, {
          claimRelation: 'supports',
          claimScopeDe: 'Unabhängiger Museumsüberblick zum Beweisbestand der Warren-Kommission (über 550 Zeugen, mehr als 3.100 Berichte).',
          claimScopeEn: 'Independent museum overview summarizing the Warren Commission’s evidentiary record (over 550 witnesses and 3,100 reports).',
        }),
      ],
      reasonDe: 'Beide großen amtlichen US-Untersuchungen (Warren-Kommission 1964 und Sonderausschuss des Repräsentantenhauses 1979) sowie die historische Fachaufarbeitung stimmen darin überein, dass Oswald die tödlichen Schüsse aus dem sechsten Stock abgab.',
      reasonEn: 'Both major official U.S. inquiries (the 1964 Warren Commission and the 1979 House Select Committee on Assassinations) as well as mainstream historical summaries agree that Oswald fired the fatal shots from the sixth floor.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Verifizierbare neue forensische oder ballistische Primärbelege, die die Zuordnung von Tatwaffe, Projektilen und Schussposition widerlegen.',
      wouldChangeEn: 'Verifiable new primary forensic or ballistic evidence overturning the rifle, projectile, and firing-position findings.',
    },
    {
      id: 't16-c2',
      textDe: 'Ein zweiter Schütze feuerte am Dealey Plaza im Rahmen einer Verschwörung ebenfalls auf Präsident Kennedy.',
      textEn: 'A second gunman also fired at President Kennedy in Dealey Plaza as part of a conspiracy.',
      role: 'core',
      result: 'disputed',
      sources: [
        cite('t16', JFK_WARREN, {
          claimRelation: 'refutes',
          claimScopeDe: 'Fand 1964 keine Belege für einen zweiten Schützen oder eine Verschwörung.',
          claimScopeEn: 'Found no evidence in 1964 of a second gunman or conspiracy.',
        }),
        cite('t16', JFK_HSCA, {
          claimRelation: 'supports',
          claimScopeDe: 'Schloss 1979 aufgrund akustischer Polizeifunk-Gutachten auf eine hohe Wahrscheinlichkeit zweier Schützen und einer wahrscheinlichen Verschwörung, ohne einen zweiten Schützen zu identifizieren.',
          claimScopeEn: 'Concluded in 1979 on the basis of police-radio acoustical evidence that two gunmen probably fired and a conspiracy was probable, without identifying another gunman.',
        }),
        cite('t16', JFK_OJP, {
          claimRelation: 'refutes',
          claimScopeDe: 'Dokumentiert den Bericht des Committee on Ballistic Acoustics der National Academy of Sciences (1982): Die angeblichen Impulse vom Grassy Knoll lagen rund eine Minute nach dem Attentat.',
          claimScopeEn: 'Documents the 1982 National Research Council Committee on Ballistic Acoustics finding that the alleged grassy-knoll impulses occurred roughly one minute after the assassination.',
        }),
        cite('t16', JFK_UVA, {
          claimRelation: 'refutes',
          claimScopeDe: 'Historiker Marc Selverstone (Miller Center) sah auch nach der Freigabe von rund 80.000 Seiten im März 2025 keinen Beleg gegen die Einzeltäter-These.',
          claimScopeEn: 'Miller Center historian Marc Selverstone reported after the March 2025 release of roughly 80,000 pages that nothing overturned the lone-gunman assessment.',
        }),
      ],
      reasonDe: 'Während die Warren-Kommission (1964), die Nachprüfung der National Academy of Sciences (1982) und neuere Aktenauswertungen gegen einen zweiten Schützen sprechen, kam der Kongressausschuss von 1979 zu einer abweichenden amtlichen Einschätzung, deren zentrale Akustikgrundlage später widersprochen wurde.',
      reasonEn: 'While the Warren Commission (1964), the 1982 National Academy of Sciences acoustic review, and recent archival reviews argue against a second gunman, the 1979 House committee reached a conflicting official finding whose central acoustical basis was subsequently challenged.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Eindeutige neue Primärakten oder forensische Belege, die entweder einen zweiten Schützen zweifelsfrei nachweisen oder alle offenen Aktenfragen abschließend klären.',
      wouldChangeEn: 'Decisive new primary records or forensic evidence either positively identifying a second shooter or conclusively closing the remaining archival questions.',
    },
    {
      id: 't16-c3',
      textDe: 'US-Bundesbehörden hielten relevante Unterlagen vor früheren Untersuchungen zurück, bevor der JFK Records Act von 1992 eine systematische Prüfung und Freigabe vorschrieb.',
      textEn: 'U.S. federal agencies withheld relevant records from earlier inquiries before the 1992 JFK Records Act mandated systematic review and public release.',
      role: 'core',
      result: 'documented',
      sources: [
        cite('t16', JFK_HSCA, {
          claimRelation: 'supports',
          verificationStatus: 'PRIMARY',
          claimScopeDe: 'Hält ausdrücklich fest, dass CIA und FBI Informationen unzureichend teilten und die Warren-Kommission nicht alle relevanten Unterlagen erhielt.',
          claimScopeEn: 'Explicitly concludes that the CIA and FBI were deficient in sharing information and that the Warren Commission did not receive all relevant government records.',
        }),
        cite('t16', JFK_ARRB, {
          claimRelation: 'supports',
          claimScopeDe: 'Dokumentiert Auftrag und Arbeit des 1992 per Gesetz geschaffenen Assassination Records Review Board zur Öffnung zurückgehaltener Bundesakten.',
          claimScopeEn: 'Documents the statutory mandate of the Assassination Records Review Board created by the 1992 Act to open withheld federal records.',
        }),
        cite('t16', JFK_UVA, {
          claimRelation: 'supports',
          claimScopeDe: 'Bestätigt die über Jahrzehnte fortgesetzte schrittweise Freigabe zuvor geheim gehaltener Bundesunterlagen bis 2025.',
          claimScopeEn: 'Confirms continuing staged releases of previously withheld federal documents through 2025.',
        }),
      ],
      reasonDe: 'Durch den HSCA-Abschlussbericht, das Bundesgesetz von 1992 samt Review Board sowie die dokumentierten Aktenfreigaben bei den National Archives eindeutig belegt — auch wenn Geheimhaltung allein keine Täterschaft beweist.',
      reasonEn: 'Clearly established by the HSCA report, the 1992 statute and Review Board record, and ongoing National Archives releases — although institutional secrecy by itself does not prove complicity in the shooting.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Dieser historische Befund ist durch Bundesgesetze und Archivprotokolle gesichert.',
      wouldChangeEn: 'This historical record is established by federal statute and archival documentation.',
    },
    {
      id: 't16-c4',
      textDe: 'CIA, FBI, Secret Service, die sowjetische oder die kubanische Regierung organisierten das Attentat als Institution.',
      textEn: 'The CIA, FBI, Secret Service, Soviet government, or Cuban government organized the assassination as an institution.',
      role: 'embellishment',
      result: 'refuted',
      sources: [
        cite('t16', JFK_HSCA, {
          claimRelation: 'refutes',
          verificationStatus: 'PRIMARY',
          claimScopeDe: 'Stellt 1979 ausdrücklich fest, dass weder die sowjetische noch die kubanische Regierung noch Secret Service, FBI oder CIA am Attentat beteiligt waren.',
          claimScopeEn: 'Explicitly concludes in 1979 that the Soviet government, Cuban government, Secret Service, FBI, and CIA were not involved in the assassination.',
        }),
        cite('t16', JFK_WARREN, {
          claimRelation: 'refutes',
          claimScopeDe: 'Fand 1964 keine Belege für eine in- oder ausländische Verschwörung staatlicher Stellen.',
          claimScopeEn: 'Found no evidence in 1964 of any domestic or foreign government conspiracy.',
        }),
      ],
      reasonDe: 'Selbst der Sonderausschuss von 1979, der eine Verschwörung für wahrscheinlich hielt, schloss eine institutionelle Beteiligung von CIA, FBI, Secret Service, Sowjetunion und Kuba auf Basis der Beweislage ausdrücklich aus.',
      reasonEn: 'Even the 1979 House committee that judged a conspiracy probable explicitly concluded that the CIA, FBI, Secret Service, Soviet government, and Cuban government were not involved.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Authentifizierte Primärdokumente oder belastbare Zeugnisse, die eine organisierte Beteiligung einer dieser Institutionen direkt belegen.',
      wouldChangeEn: 'Authenticated primary records or corroborated testimony directly demonstrating institutional involvement by one of those bodies.',
    },
  ],
};

const CHEMTRAILS_ASSESSMENT: CatalogAssessment = {
  assessedClaims: [
    {
      id: 't2-c1',
      textDe: 'Zivile oder militärische Flugzeuge führen ein geheimes, großskaliges Programm zum Versprühen von Chemikalien in der Atmosphäre („Chemtrails“) durch.',
      textEn: 'Commercial or military aircraft operate a secret, large-scale atmospheric chemical spraying program (“chemtrails”).',
      role: 'core',
      result: 'refuted',
      sources: [
        cite('t2', CHEM_SHEARER, {
          claimRelation: 'refutes',
          claimScopeDe: 'Peer-reviewte Befragung von 77 Atmosphären- und Geochemikern: 76 von 77 (98,7 %) fanden keine Belege für ein geheimes Sprühprogramm.',
          claimScopeEn: 'Peer-reviewed survey of 77 atmospheric chemists and geochemists: 76 of 77 (98.7%) reported no evidence of a secret large-scale spraying program.',
        }),
        cite('t2', CHEM_EPA, {
          claimRelation: 'refutes',
          claimScopeDe: 'US-Umweltbehörde EPA bezeichnet es als unzutreffend, Kondensstreifen des normalen Flugverkehrs als absichtliches Versprühen von Chemikalien darzustellen.',
          claimScopeEn: 'U.S. EPA states it is inaccurate to describe contrails from routine air traffic as an intentional release of chemicals.',
        }),
        cite('t2', CHEM_UBA, {
          claimRelation: 'refutes',
          claimScopeDe: 'Das Umweltbundesamt bewertet Behauptungen über die Existenz von Chemtrails als nicht zutreffend und nicht glaubwürdig.',
          claimScopeEn: 'The German Federal Environment Agency (UBA) concludes that claims of the existence of chemtrails are neither accurate nor credible.',
        }),
      ],
      reasonDe: 'Peer-reviewte Fachbefragungen sowie Umweltbehörden in den USA und Deutschland kommen übereinstimmend zu dem Schluss, dass kein geheimes großskaliges Sprühprogramm existiert.',
      reasonEn: 'Peer-reviewed expert surveys and environmental agencies in both the United States and Germany independently conclude that no secret large-scale spraying program exists.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Unabhängig geprüfte Luftproben aus Reiseflughöhe mit lückenloser Beweiskette sowie dokumentierte technische Sprühvorrichtungen an Linienflugzeugen.',
      wouldChangeEn: 'Independently audited cruise-altitude air sampling with documented chain of custody alongside verifiable spraying hardware on routine aircraft.',
    },
    {
      id: 't2-c2',
      textDe: 'Langlebige, sich ausbreitende Streifen hinter Verkehrsflugzeugen können keine normalen Kondensstreifen sein und müssen daher zugesetzte Chemikalien enthalten.',
      textEn: 'Persistent, spreading trails behind high-altitude airliners cannot be ordinary condensation trails and must therefore contain sprayed chemical additives.',
      role: 'core',
      result: 'refuted',
      sources: [
        cite('t2', CHEM_EPA, {
          claimRelation: 'refutes',
          claimScopeDe: 'Erklärt, dass Kondensstreifen aus gefrierendem Wasserdampf an Abgaspartikeln entstehen und in feuchter Höhenluft länger als einen Tag bestehen und sich ausbreiten können.',
          claimScopeEn: 'Explains that contrails form as exhaust water vapor freezes on particles and can persist for more than a day and spread in humid upper air.',
        }),
        cite('t2', CHEM_SHEARER, {
          claimRelation: 'refutes',
          claimScopeDe: 'Fachleute erklären die angeführten Fotografien langlebiger Streifen vollständig mit bekannter Kondensstreifenphysik.',
          claimScopeEn: 'Specialists explain cited photographs of persistent trails through established contrail physics.',
        }),
      ],
      reasonDe: 'Wie lange ein Kondensstreifen sichtbar bleibt, hängt von Temperatur und Luftfeuchtigkeit in Reiseflughöhe ab; in feuchter Luft können sich Eiskristall-Streifen stundenlang halten und zu Schleierwolken ausbreiten.',
      reasonEn: 'Contrail persistence depends on upper-atmosphere temperature and humidity; in humid air, ice-crystal contrails naturally last for hours and spread into cirrus-like sheets.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Reproduzierbare atmosphärenphysikalische Messungen, die zeigen, dass solche langlebigen Streifen unter den jeweiligen Feuchte- und Temperaturbedingungen nicht aus Wasserdampf entstehen können.',
      wouldChangeEn: 'Reproducible atmospheric-physics measurements showing persistent trails cannot form from exhaust water vapor under the observed humidity and temperature conditions.',
    },
    {
      id: 't2-c3',
      textDe: 'Messwerte von Aluminium oder Barium in Boden- oder Regenwasserproben belegen heimliche Sprühflüge in großer Höhe.',
      textEn: 'Aluminum or barium readings in soil or rainwater samples prove covert high-altitude spraying by aircraft.',
      role: 'embellishment',
      result: 'unsupported',
      sources: [
        cite('t2', CHEM_SHEARER, {
          claimRelation: 'contextualizes',
          claimScopeDe: 'Ordnet angeführte Boden- und Wasserproben im Rahmen gewöhnlicher Aerosol- und Umweltchemie ein.',
          claimScopeEn: 'Contextualizes cited environmental sample readings within ordinary aerosol and environmental chemistry.',
        }),
      ],
      searchNoteDe: 'Geprüft wurden Shearer et al. (Environmental Research Letters 2016), die EPA-Informationsseite zu Kondensstreifen sowie das UBA-Hintergrundpapier (aktualisiert 2023): Keine anerkannte Messkampagne stellt eine belastbare Verbindung zwischen Boden- oder Regenwasserwerten von Aluminium/Barium und heimlichen Sprühflügen her.',
      searchNoteEn: 'Reviewed Shearer et al. (Environmental Research Letters 2016), the U.S. EPA contrails guidance, and the German UBA background paper (updated 2023): no peer-reviewed or official monitoring campaign links ground aluminum or barium readings to covert high-altitude spraying.',
      reasonDe: 'Aluminium ist eines der häufigsten Elemente in der Erdkruste; einzelne Boden- oder Wasserwerte ohne Vergleichswerte, Kontaminationskontrolle und Herkunftsnachweis belegen kein Versprühen aus Flugzeugen.',
      reasonEn: 'Aluminum is naturally abundant in Earth’s crust; isolated soil or rainwater readings without baseline controls, contamination checks, or source attribution do not prove aerial spraying.',
      checkedOn: '2026-12-30',
      wouldChangeDe: 'Peer-reviewte, blind ausgewertete Messreihen mit Herkunfts-Isotopenanalyse, die erhöhte Werte eindeutig auf Zusätze aus Reiseflughöhe zurückführen.',
      wouldChangeEn: 'Peer-reviewed, blinded sampling studies with isotopic source attribution tying elevated metal levels directly to cruise-altitude aircraft releases.',
    },
  ],
};

/**
 * Curated claim assessments and documented-harm records loaded alongside entry details (#569).
 * Keeping rich claim text and source notes here mirrors `references.ts` so startup bundles stay lean.
 */
export const CATALOG_ASSESSMENTS: Readonly<Record<string, CatalogAssessment>> = {
  t79: MKULTRA_ASSESSMENT,
  t15: REMOTE_VIEWING_ASSESSMENT,
  t16: JFK_ASSESSMENT,
  t2: CHEMTRAILS_ASSESSMENT,
};

/** The assessed claims of an entry: its own inline list, or those curated in the catalog. */
export const assessedClaimsOf = ({ id, assessedClaims }: Pick<Theory, 'id' | 'assessedClaims'>): readonly TheoryClaim[] | undefined =>
  assessedClaims ?? CATALOG_ASSESSMENTS[id]?.assessedClaims;

/** The documented-harm record of an entry: its own inline record, or the curated catalog record. */
export const documentedHarmOf = ({ id, documentedHarm }: Pick<Theory, 'id' | 'documentedHarm'>): DocumentedHarm | undefined =>
  documentedHarm ?? CATALOG_ASSESSMENTS[id]?.documentedHarm;
