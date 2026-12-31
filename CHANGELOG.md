# Changelog

All notable changes to DisinfoDesk are recorded here. The format follows
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), versions follow
[Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

A version gets its section in the commit that is tagged, because the release workflow takes its notes from there.
The date is the date of the tag. "Prepared" means that the
version number is in the repository, "released" that a GitHub release was published, "verified" that the published
packages were checked. Entries describe what a change does for users; purely internal work is marked *Internal*.

## [Unreleased]

### Added

- **Local read-aloud of claims, evidence, uncertainty, and sources on entry pages:** entries can now be read aloud in
  labeled sections (overview, documented harm, attributed claims, assessment, supporting/contradicting sources, unknowns,
  and optional full source notes without raw URLs) in English and German using local browser speech synthesis, with
  Start, Pause, Resume, Stop, Previous, Repeat, Next, Jump-to-evidence, strict local-only voice checks, and single-owner
  audio coordination with DebunkChat Live Audio ([#619], [#622]).
- **Four complete worked examples for "Documented or invented?" (Step 6.4):** added Project MKUltra (`t79`, documented
  case with documented harm and no threat level) alongside full single-claim assessments for Remote Viewing (`t15`, true
  core), JFK Assassination (`t16`, open question), and Chemtrails (`t2`, without evidence), backed by directly verified
  primary, official, and independent sources in German and English ([#569], [#621]).
- **Modern `<CyberSelect>` dropdowns and Media & Culture header polish.** All eleven native `<select>` menus across
  Media & Culture, Archive, Threats, Saved Analyses, Theory Editor, and AI Settings now use the shared `<CyberSelect>`
  component with progressive `appearance: base-select` / `::picker(select)` styling, Dark/Light parity, active-filter
  highlighting, and a calm reduced-motion fallback. Localized Media verdicts, updated the Media page title to "Media &
  Culture" / "Medien & Kultur", and added `text-wrap: balance`/`pretty` typography refinements ([#606]).
- **Directional evidence profile and per-claim assessments on entry pages.** The Evidence Profile now states explicitly
  whether sources support or contradict a claim, evaluates entries with assessed claims per claim so a documented core
  and a refuted embellishment never collapse into competing findings, and displays per-claim assessments and documented
  harm records with icon-and-text labels distinguishable without color ([#605]).
- **Final seven context-only scene books in the media section**, completing all 87 selected media works: "We Never Went
  to the Moon", "The Philadelphia Experiment", "The Holy Blood and the Holy Grail", "Crossfire", "Behold a Pale Horse",
  "Fingerprints of the Gods" and "Das erfundene Mittelalter", each with at least two independent explanatory sources and
  no purchase or text links ([#602]).
- **First eight context-only scene books in the media section**, among them "The Protocols of the Elders of Zion" (with
  the antisemitic forgery background explained on the card and explanatory links only), "Worlds in Collision",
  "Erinnerungen an die Zukunft" and "The 12th Planet", each with at least two independent explanatory sources and no
  purchase or text links ([#601]).
- **Six novels and five explanatory non-fiction books in the media section**, among them "The Coming Race", "Libra",
  "Il cimitero di Praga", "The Paranoid Style in American Politics", "The Demon-Haunted World" and "Fake Facts", each
  checked against at least two independent sources ([#600]).
- **Four comics and four games in the media section**, among them "Vol 714 pour Sydney", "Watchmen", "The Department of
  Truth", "Illuminati: New World Order" and "Bad News", each checked against at least two independent sources ([#599]).
- **Final five feature films and seven television series in the media section**, among them "The Men Who Stare at
  Goats", "Kill the Messenger", "The Lone Gunmen", "Person of Interest" and "Project Blue Book", each checked against at
  least two independent sources ([#598]).
- **Second ten feature films in the media section**, among them "Men in Black", "Enemy of the State", "Das Leben der
  Anderen" and "Angels & Demons", each checked against at least two independent sources ([#597]).
- **First ten feature films in the media section**, among them "The Manchurian Candidate", "Welt am Draht", "All the
  President's Men" and "Stargate", each checked against at least two independent sources ([#596]).
- **Eleven more documentaries in the media section**, among them "Zeitgeist: The Movie", "Wormwood" and "Q: Into the Storm",
  each checked against at least two independent sources. Five of them spread unsupported claims and carry the notice
  ([#595]).
- **Radio plays, documentaries and famous hoaxes in the media section.** The first ten works, among them "The War of the
  Worlds" of 1938, the Great Moon Hoax and "Plandemic", each with sources and a note on what is true. New buttons filter by
  radio, documentaries, hoaxes and comics. Films that spread false claims carry a notice, and the app does not link to places
  to watch or buy them. Entries and profiles show the works about them ([#589]).
- **Five more channels, podcasts and shows:** ExoMagazin, Dark Journalist, Reality Check, Coast to Coast AM and Ancient
  Aliens, with ten episodes. Formats that stand for the narratives themselves are marked "Scene" ([#588]).
- **Channels, podcasts and shows** have their own place on the media page: The Why Files, The Joe Rogan Experience and the
  Danny Jones Podcast. 13 episodes are linked at the entries and profiles they fit, in a box "Watch and listen" apart
  from the sources, because they are no evidence. The app only links them and loads nothing from YouTube ([#576]).
- **The app asks the browser to keep your data**, once, after you saved something. Without this, a browser may delete stored
  data when the device runs out of space. Settings show whether the browser agreed and can ask again ([#575]).
- **A quiet reminder of a copy.** If at least three items were saved since the last export, the start page says so in one line
  below your analyses. After "Later" or an export it stays away for 30 days ([#578]).
- **An export can be read back in.** Settings show first what would be new, then add only what is missing. Nothing is
  overwritten or deleted. Analyses with notes, media analyses, chats, satire, own entries and favorites come back;
  settings, keys and pictures do not ([#577]).
- **OpenRouter as a provider.** With your own key you can use models of many companies, including free ones; a free model
  is preset. Your text goes to OpenRouter and to the company that runs the model. The app demands companies that,
  according to OpenRouter, do not collect it for training, and never switches to another model on its own. OpenRouter is
  off until you choose it, and the privacy notice asks for your consent again ([#579]).
- **All models of OpenRouter to choose from.** The list shows price, length and planned removals, and can be searched and
  filtered, for example by free models. It is loaded without your key. A model that is no longer listed is reported, not
  replaced ([#580]).
- **Costs of OpenRouter with a monthly limit.** Settings show what OpenRouter reported as cost in this browser this month and
  an estimate for the chosen model, and can ask for the limits of your key. If you set a monthly limit, the app stops
  requests that cost money once it is reached; free models still work ([#582]).
- **You decide who receives your inputs with OpenRouter:** only hosts that store nothing, no hosts that collect inputs for
  training (the default), or all hosts ([#583]).
- **Analyses with OpenRouter name the company that ran the model and the cost**, if OpenRouter reports them, in the app and
  in the exported report ([#584]).
- **What the chosen provider cannot do is locked and says why.** Pictures need Google Gemini. The note leads to the
  settings, and nothing is switched for you ([#590]).
- **The help explains OpenRouter:** key, model, hosts, costs and what does not work with it ([#591]).
- **Films and books can be analyzed with OpenRouter too**, and the button names the provider that receives the request
  ([#590]).
- **Sign in at OpenRouter instead of copying a key**, in the browser. The key is created at OpenRouter for this app and stored
  encrypted like any other. The desktop app still takes a key by hand ([#585]).
- **Channels, podcasts and shows** have their own place on the media page: The Why Files, The Joe Rogan Experience and the
  Danny Jones Podcast. 13 episodes are linked at the entries and profiles they fit, in a box "Watch and listen" apart
  from the sources, because they are no evidence. The app only links them and loads nothing from YouTube ([#576]).
- **Chat replies and satire name the model that wrote them**, with OpenRouter also the host and the reported cost, in the
  app, the storage and the exports. Gemini and the model built into Chrome do not have this note yet ([#587]).
- **New logo: an eye in an open triangle, its pupil is a magnifying glass.** One drawing is the source for the app, the start
  screen, the browser tab, phones and the desktop app; the old icons had cut-off letters. Shared links have a preview picture
  of their own ([#586]).

### Fixed

- **"What's new" no longer pops up immediately for new users or after deleting all data.** Completing the first-time
  introduction now records the current version without covering the start page; release notes still open once after an
  update from an older version and remain reachable via the version button in the navigation menu. The decorative header
  address line also fades gently on narrow mobile screens instead of clipping mid-character ([#611], [#618]).
- **OpenRouter pauses less often and says why a request was declined.** A repeated request counts once, choosing another model
  ends the pause, and the message tells the limit of the day, the limit per minute and a busy host apart ([#594]).
- **The list of OpenRouter models says when the mode blocks it.** It names the mode, for example "Local Only", and leads to the
  setting; before, it only said that loading failed ([#593]).
- **Requests are counted once.** Analyses, satire and enhancements with every provider except Google Gemini counted twice, so
  the hourly limit was reached after half the requests ([#590]).
- **Before an analysis with OpenRouter, the entry says where its text goes:** to OpenRouter and to the host of the model.
  Until now, it wrongly said that the text does not leave the device ([#583]).
- **Settings with a screen reader or a keyboard:** headings follow each other without gaps, and the system output can be
  scrolled with the keyboard ([#583]).
- **The check of your own claim recognizes other words.** It now finds the entry for "The population is to be replaced by
  immigrants" or "Planes are spraying chemicals on us", and no longer offers entries for everyday sentences because of
  one shared word, such as "water" or "history". A plain fact about a subject, such as the Agenda 2030, is no claim
  either. If nothing is recognized, the app says so and offers the search of the archive. It works with fixed rules on your device and still says nothing about
  whether a claim is true. It will miss some ways to put a claim ([#573]).
- **Radio buttons and checkboxes were far too large on phones**, for example under "Appearance" ([#580]).
- A date such as "11. September" no longer splits a German sentence in two ([#573]).
- **Two German spelling mistakes** in the descriptions of films and games ([#572]).

### Removed

- **The "virality" percentage of the archive**, its average and its sort order. Nobody had measured it. The archive now says
  whether an entry has sources that were read, counts these entries and sorts by title. Entries of your own keep the
  stored number, but the editor no longer asks for it ([#574]).
- **Seven entries that are jokes or celebrity legends:** flat Earth, the Bielefeld conspiracy, Birds Aren't Real, Paul is
  dead, Avril Lavigne, Walt Disney and Polybius. The archive now holds 69 entries, 50 of them with sources. Stored
  analyses, notes and favorites are kept. Old links explain that the entry is gone and show your stored analysis. The
  check of your own claim has no entry for a flat Earth any more ([#567]).
- **The "reality index" of films, books and games**, its average and its chart. The percentages had no method behind them.
  Files with the old value can still be imported ([#572]).

### Security

- **`ws` is pinned to 8.23.4 or newer.** This closes four high-severity denial-of-service advisories in the WebSocket
  library used by the Gemini SDK and by the Lighthouse tooling
  ([GHSA-rx28-c24h-x234](https://github.com/advisories/GHSA-rx28-c24h-x234),
  [GHSA-w7p6-25gg-jppr](https://github.com/advisories/GHSA-w7p6-25gg-jppr),
  [GHSA-8862-65x6-997w](https://github.com/advisories/GHSA-8862-65x6-997w),
  [GHSA-25qv-j4h4-x525](https://github.com/advisories/GHSA-25qv-j4h4-x525); [#623]).

## [2.3.1] - 2026-12-23

Known limits:

- The desktop packages are not signed, macOS packages are not notarized, and there is no automatic updater. Install a
  new version by hand.
- The way back to an older version is not tested. Export your data before you upgrade ([#214]).
- 24 of the 76 entries have no sources yet. The danger rating has no documented method, and no specialist has reviewed
  the content ([#368], [#146]).
- The comparison of a claim of your own finds similar words, not the same meaning, and says nothing about whether the
  claim is true.
- Analysis, chat, voice mode and images were tested with simulated answers of the providers, not with real keys.

### Added

- **Sources for four more entries:** the Electric Universe, ancient astronauts, the Black Knight satellite and Loch Ness
  now cite sources that were read, and chemtrails have a second one. Their descriptions say only what these sources
  support ([#562]).

### Changed

- The app asks Google with every text and image request not to store it in the logs of your project. For paid projects
  created since 26 October 2026, Google stores requests otherwise. The privacy notice names what Google keeps anyway and
  asks for your consent again ([#560]).

### Fixed

- "Load more" adds one batch of entries. Pressed right after scrolling, it could add two ([#563]).
- The chat with Gemini sends its instructions, the safety settings and the chosen effort with every message. They were
  missing in 2.1.0, 2.2.0 and 2.3.0, so the model answered without the role and the rules of the app ([#560]).
- "Delete all data" now also removes the texts of the fact check in other open tabs of the app, even in tabs that the
  browser had suspended. In a suspended tab, a text that you last changed in an earlier version stays until you close
  the tab ([#559]).

## [2.3.0] - 2026-12-23

Known limits:

- The desktop packages are not signed, macOS packages are not notarized, and there is no automatic updater. Install a
  new version by hand.
- The way back to an older version is not tested. Export your data before you upgrade ([#214]).
- 28 of the 76 entries have no sources yet. The danger rating has no documented method, and no specialist has reviewed
  the content ([#368], [#146]).
- The comparison of a claim of your own finds similar words, not the same meaning, and says nothing about whether the
  claim is true.
- "Delete all data" removes the texts of the fact check in the tab in which you use it. Another open tab of the app
  keeps its own texts until you close it.
- Analysis, chat, voice mode and images were tested with simulated answers of the providers, not with real keys.

### Added

- **Sources for more entries:** flat Earth, 5G, HAARP, Atlantis, fluoride, the "insect agenda," water memory, Majestic
  12, Roswell, the Greys, the Men in Black, the Philadelphia Experiment, the Bermuda Triangle, ley lines, the Titanic
  switch, phantom time, Tartaria, the Piri Reis map, Shakespeare's authorship, the lost cosmonauts and Pearl Harbor now
  cite sources that were read. Their descriptions were corrected where no source supports a statement ([#552], [#553],
  [#554]).
- **Sources for eight esoteric entries:** reptilians, hollow Earth, remote viewing, the simulation hypothesis, Nibiru, the
  Akashic records, CERN and starseeds now cite sources that were read ([#556]).
- The fact check accepts a claim of your own. The app compares the text with the archive on the device, lists similar
  entries with the number of sources read, and ends in a worksheet marked "Not checked · no verdict". Nothing is sent.
  The worksheet can be copied or saved as a file ([#555]).

### Fixed

- "Delete all data" now also removes the draft and the notes of the fact check. They used to stay in the open tab
  until it was closed ([#555]).

### Removed

- **Correctiv** is no longer a source: the entry on the Great Reset loses that reference together with the statement
  that rested on it alone, and the list of research portals now has 32 entries ([#557]).

## [2.2.0] - 2026-12-23

Known limits:

- The desktop packages are not signed, macOS packages are not notarized, and there is no automatic updater. Install a
  new version by hand.
- The way back to an older version is not tested. Export your data before you upgrade ([#214]).
- Most entries have no sources yet. The danger rating has no documented method, and no specialist has reviewed the
  content ([#368], [#146]).
- Analysis, chat, voice mode and images were tested with simulated answers of the providers, not with real keys.

### Added

- **Working without an API key.** The fact check, the analysis of an entry, the chat, the generator, the Theory Lab
  and the illustration of an entry say that a key is missing before anything is sent. Where the app can help without
  AI, "Continue without AI" does so for this one request; "Set up key" opens the right field. Results of the fixed
  rules are marked as such on screen, in saved records and in exports ([#539], [#541]).
- **Dark, Light and System appearance** in the settings. Existing installations stay dark ([#469]).
- **Current AI models.** With a stored key, the settings load the models of Gemini, xAI and Anthropic from the
  provider. The built-in list is up to date, with Claude Sonnet 5.6 as the new default for Anthropic; a stored choice
  is kept ([#537], [#538]).
- **Command Palette.** `Ctrl+K` / `Cmd+K`, or the button at the top right, reaches every page, offers actions for the
  page you are on, finds entries despite a typing error and remembers recent commands on this device, but never what
  you typed ([#486], [#488], [#490], [#519]).
- **Back where you were.** Going back from an entry restores filters, search, view, position and focus in the
  Archive, the Author Library, Media & Culture and Saved Analyses. Long lists, also in The Vault, load the next
  entries as you scroll, with a button as an alternative ([#483], [#487], [#491], [#505], [#506]).
- **Archive:** a rubric of evidence and uncertainty, a list of 33 research portals that is only contacted when you
  follow a link, and read sources for Chemtrails, the Younger Dryas impact and the JFK assassination, including works
  that contradict each other ([#508]).
- **Sources for all twelve claims rated as dangerous:** the pandemic as a plan, med beds, adrenochrome, the "Great
  Replacement," QAnon, the New World Order, the Great Reset, the 2030 Agenda, 15-minute cities, 9/11 as an inside job,
  the Vril Society and Earth as a prison planet now cite studies, official reports and other references, each with its
  limits. Their descriptions were corrected where the sources
  contradict them: the patent cited for the pandemic is about a cryptocurrency, not a vaccine. Genuine criticism, for
  example of the Great Reset, is kept apart from the narrative ([#545], [#546], [#547],
  [#549]).
- **Generator:** twelve invented research premises, eight instead of four narrative archetypes, eight ready-made
  examples that work offline, and a shelf to reopen saved pieces. Earlier pieces stay readable ([#484], [#507]).

### Changed

- The app loads less at the start: the texts of the sources load with the page that shows them ([#551]).
- **License:** DisinfoDesk is now under Apache-2.0. Version 2.1.0 and earlier remain under the MIT license. The
  privacy notice mentions this and asks for your consent again ([#496]).
- English is the default and fallback language. Your own choice comes first, then the language of the browser or
  system ([#524]).
- The Vault asks before unsaved edits are lost, tells an empty search from an empty bank, and selects all visible
  records at once ([#509]).
- The globe on the start page is easier to use by touch and keyboard, and its labels stay inside the picture ([#512]).
- The Author Library shows which profiles have checked sources. Its network graph can be used by keyboard and screen
  reader and says that a shared topic is no evidence of a relationship. Author pages mark generated portraits and
  link the entries that mention a person ([#492]).
- The app loads less script at the start: the texts of the generator, the help and the release notes now load with
  those pages ([#536]).
- *Internal:* Node 26, native TypeScript 7, Vite 8.4, i18next 27 and pnpm 12.29; fewer runtime packages, a pinned Rust
  toolchain, signed container provenance with software bills of materials, a CodeScene check and an upgrade rehearsal
  from v2.1.0 ([#465], [#478], [#480], [#481], [#511], [#513], [#514], [#515], [#527], [#542]).

### Fixed

- New Gemini API keys that start with `AQ.` are accepted. The connection test decides, and a key that could not be
  tested is no longer reported as validated ([#534]).
- Fixed rules no longer pass for an AI model, and no longer count a source that refutes a claim in its favour. Without
  a source the result is "not sufficiently supported". They never replace a stored analysis by a model ([#539]).
- Errors and other messages of the app no longer look like AI answers in the chat, and are not saved, exported or sent
  to a provider. Questions show their time, and bold text shows no asterisks ([#541]).
- On phones, the bottom navigation no longer covers the input of the chat ([#541]).
- **Gemini with a free key:** Google's price list names no web search and no pictures for the free quota. If Google
  refuses the search, the analysis is now made without it and says so. A used-up quota, a rejected key and the hourly
  limit of the app are explained in words in the analysis, the chat, the generator, the pictures and the voice mode
  ([#550]).
- A failed analysis of a film, book or game shows a message; before, nothing happened ([#550]).
- Long messages stay on the screen long enough to read them ([#550]).
- The guides for API keys no longer promise free quotas that the providers do not confirm ([#537]).
- A damaged offline copy of the app repairs itself, and a failed start shows a way to reload instead of an empty page.
  Your local data stays untouched ([#517], [#518]).
- After an upgrade, the release notes wait until you accept the current privacy notice ([#528]).
- Pages work better with keyboard and screen reader, buttons are large enough for touch, and long German words and
  filter buttons no longer overflow on narrow screens ([#468], [#492], [#493]).
- Small text in the help, the settings and the page headers is easier to read in the light appearance, and the Theory
  Lab has one main heading for screen readers ([#548]).
- The boot console moves the page less while it loads, and pauses if a check fails ([#476]).

### Security

- Vault exports and logs no longer contain provider keys, not even keys that were pasted into chats, analyses or
  satires ([#534], [#535]).
- Text of entries and media is separated more strictly from the instructions to an AI model. This lowers the risk of
  injected instructions but cannot rule it out ([#511]).
- Updated `fflate`, `semver`, `minimatch`, Node and nginx, some of them because of known vulnerabilities.
  *Internal:* a weekly Snyk scan covers the npm packages ([#477], [#525], [#526], [#532], [#535]).

## [2.1.0] - 2026-12-04

### Added

- Settings offers five execution modes for supported AI operations, with Selected Provider as the default. Local-only
  and Eco block unverified off-device inference; Heuristics Only uses deterministic methods without model inference or
  provider requests. New theory analyses record their actual engine and rule or model version ([#453]).
- The global command-search overlay ranks bundled catalog entries and user drafts with bilingual local retrieval,
  without a model request ([#451]).
- Theory analysis can use deterministic evidence assessment, and Debunk-Bot can give a bounded, bilingual offline
  research response with catalog references ([#452]).
- The Help page and theory reports expose the build commit and date to identify the running app version ([#448]).

- Generator Studio adds a fourth fictional genre — **Pirate Radio** (`BROADCAST`, complete with shortwave tuner,
  waveform bars with a calm reduced-motion fallback, and Printer Bay silhouette) — alongside curated offline fictional
  specimens for all four genres, a collapsible deterministic **Rhetorical Mechanics Breakdown** explaining framing
  devices and real-world spotting cues, watermarked Copy / `.txt` export, mobile result-first reveal, and
  provider-level `AbortSignal` cancellation for in-flight requests ([#415]).
- Catalog entries can carry sources, and the first four do: the Moon landings (NASA's LRO images of 2011), Bielefeld
  (National Geographic on the origin of the joke and the city's 2019 prize), Area 51 (the CIA history released in
  2013) and Tunguska (Chyba, Thomas and Zahnle in Nature, 1993). The theory page lists them under "Sources and further
  reading" with their kind, what each documents and the day it was read ([#370]).
- The Author Library shows living people again, one checked profile at a time: David Icke, Graham Hancock, Alex Jones,
  Bob Lazar and Andrew Wakefield. Each profile was checked against two sources on different sites, which it lists with
  the date of the check, and every statement in it is found in at least one of them; the page says that no specialist
  has reviewed it yet ([#363]).
- Four more living people, with the same rule (two sources on different sites per profile, every statement in at
  least one of them): Jacques Vallée, Whitley Strieber, Judy Mikovits and Daniele Ganser ([#369]).

### Changed

- The initial app load now defers the AI runtime and shell dialogs, and removes unused CSS. The current JavaScript and
  CSS budgets remain enforced by CI ([#427]).
- Claim assessment (`/factcheck`), Saved Analyses (`/analyses`), and Shared Records (`/shared`) add session draft
  recovery without automatic AI calls, prevent billable AI requests when switching theories after navigating back,
  add optional researcher notes, Markdown (`.md`) and clipboard summary exports, failure recovery actions (Retry,
  Settings, Archive), `https?://` link guards on AI sources, Back navigation from Export, touch- and keyboard-visible
  saved-analysis actions with inline delete confirmation, description search with filter-reset empty states, and
  cohesive responsive framing on shared links ([#426]).
- Debunk-Bot (`/chat`) adds real in-flight stream cancellation (Stop button aborting the active request and cleanly
  finalizing partial responses), disables `PDF`, `Archive Session`, and `Reset` when empty, displays the active AI
  provider (`Local` vs. `Cloud`) with a shortcut to Settings, provides three localized research starter prompts and
  localized German/English follow-up quick-action payloads, adds a Copy action on completed AI responses, and improves
  keyboard/screen-reader labels and reduced-motion behavior ([#424]).
- Settings (`/settings`) restores its side-by-side desktop 2-pane control console inside `<Card>` and upgrades category
  navigation to a WAI-ARIA `tablist`/`tab`/`tabpanel` with roving focus and arrow/Home/End keyboard support; Privacy
  (`/privacy`) now renders semantic `<h2>` section headings directly under the page `<h1>` ([#423]).
- The Vault (`/database`) removes the artificial 600 ms decryption delay, fixes the mobile inspector Close button so it
  closes in-place instead of navigating away from `/database`, disables **Delete Selected** when nothing is selected,
  fully localizes its UI and notifications in German and English, and exposes accessible `tablist`/`tab` banks and
  keyboard-focusable record cards ([#422]).
- The Help page (`/help`) now shows readable localized tab labels at all mobile widths (fixing icon-only mobile tabs),
  implements WAI-ARIA `tablist`/`tab`/`tabpanel` keyboard navigation, and converts Guide steps and Threat Matrix cards
  into semantic toggle buttons usable by touch and keyboard without mouse hover; Settings language buttons also stack
  cleanly on narrow screens with `aria-pressed` state ([#420]).
- The Dashboard places the runtime status summary (`StatusStrip`) directly below the Catalog Globe hero grid and above
  the Command Interface across mobile, tablet, and desktop viewports, keeping the Catalog Globe first in visual and DOM
  reading order while styling the status bar as a compact secondary telemetry strip ([#419]).
- The mobile bottom bar now uses six equal-width ergonomic slots — preserving Dashboard, Archive (scroll), Authors
  (feather), Media, and Generator (💀) in order — plus a sixth localized **Menu / Menü** control that opens a
  thumb-reachable modal bottom sheet exposing every route and group with keyboard focus trapping, Escape/backdrop
  dismissal, safe-area support, and reduced-motion handling, retiring the redundant top-right hamburger button ([#418]).
- The Virality Simulator (`/virality`) is remastered around a reliable DPR canvas SEIR engine (`seirEngine.ts`), fixing
  the frozen black OffscreenCanvas bug on slider/pause/mode updates and the initial `R0` formula mismatch (`0.50` →
  `4.10`). It now pairs an honest educational model notice with live SEIR population chips, Network Graph and Contagion
  Heatmap modes, a node/role legend, full slider/toolbar accessibility, reduced-motion step controls, and a 3-curve
  population chart ([#416]).
- The Threats / Consequential Narratives page is a cyber-intelligence console again, backed strictly by real catalog
  data: interactive tier count tiles, a clickable category distribution breakdown, keyword search, and tier-coloured
  dossier cards with origin years, tags and linked-entry counts, while keeping the methodology notice, alphabetical
  ordering and outcome-open AI prompts unchanged ([#413]).
- The Archive uses the scroll icon across the navigation bar, mobile bottom bar, command deck and page header, keeping
  its route, title and the five mobile destinations unchanged ([#412]).
- The Generator's output side is a printer bay: before anything is fabricated, the chosen artifact peeks out of a lit
  slot as a silhouette (the memo with its stamp, the forum thread, the tabloid's masthead) with the chosen subject as
  its headline, and a fabrication order reads out the four choices; both change with every choice. The finished text
  leaves the printer ([#411]).
- The bar at the bottom of small screens holds the five places to explore: Dashboard, Archive, Authors, Media and the
  Generator with its skull; every other page stays in the menu. The Author Library has its feather again and Virality
  its pulse, the original's icons, also on the command deck ([#390]).
- Every page opens with the console header of the original again, remastered: a glass panel with a lit edge, a
  drifting oscilloscope trace, the page's address decoding itself above the title, the icon in its tile, the title in
  display capitals and the real connection state, where the original showed "ONLINE" whatever the state ([#365]).
- The atmosphere is back behind every page: a fine grid, a vignette and three slowly breathing lights. The navigation is
  glass again, with a lit edge, the globe in its tile, console labels and a glowing mark on the current page; the bars
  on small screens, the offline notice and the loading rings follow ([#353]).
- The start page is the Situation Report of the original console again, with real data only: the catalog as a turning
  sphere, one point per entry coloured by its danger level; the share rated severe; the categories; the state of the app
  (connection, provider, whether a key is stored, version); the command deck to every part of the app; and a ticker of
  the catalog's titles. Invented values of the original (uplink, latency, load, DEFCON) stay gone ([#357]).
- The globe of the Situation Report is an Earth again, more beautiful than the original's: the continents as glowing
  points (Natural Earth, public domain, bundled), a lit atmosphere, a translucent sea through which the far side
  shimmers, and a dotted graticule. Entries glow and pulse at the places that their own texts name (24, checked by a
  test); arcs with travelling lights join related entries; the entries without one place circle in orbit. Pointing at
  a place shows the entry, a click opens it, and a list links every place. The original placed its points at invented
  coordinates and loaded its map from Wikimedia ([#358]).

### Fixed

- Mobile updates the What's New modal at 320px and narrow-card layouts no longer overflow their containers ([#450]).
- Theory result reuse now follows the claim and execution inputs, including language, model settings, catalog tags and
  origin year. A result for an earlier claim or catalog revision cannot replace the current one ([#428], [#453]).
- The catalog uses dated wording for events that had been described as current. An unreviewed author profile was
  removed from the living-person catalogue ([#414], [#447]).
- Help names the danger levels as the catalog shows them, from Harmless to Threat to Democracy, and explains
  that they are the authors' estimates of reach without a documented method, not validated harm ratings. FAQ
  answers open to their full length on small screens instead of being cut off ([#417]).
- The Generator works with keyboard and touch: it no longer waits for mouse movement to fill an entropy bar, which
  never fed the result. The field is the skull's reactor now, play that changes nothing. While the provider writes, the
  log tells its jokes in both languages, names the provider it waits for, and lets you cancel. Failures (including
  failed regenerations) show their reason and a retry while marking any retained previous artifact; a second click no
  longer sends a second request; reset or cancel drops a late answer; finished artifacts persist their format and
  generation parameters across reloads and save those exact parameters under collision-resistant Vault IDs ([#399]).
- Erich von Däniken died in January 2026; his profile is no longer listed as a living person's, and it now names
  his 1970 conviction for fraud and his sources. Andrew Wakefield was born in 1956, not 1957 ([#363]).
- The archive reads its entries' danger levels again: "Active threats" and every card looked for the words "High" and
  "Extreme", which no entry uses, so the count was always 0 and every badge was green. The badges now have one colour
  per level and their full name ("Threat to Democracy" was cut to "Threat"). The card beside the count said "ONLINE"
  whatever the state; it shows the connection now ([#366]).
- Text colours apply again: global rules outside Tailwind's layers forced every paragraph, list item and span to one grey
  and overrode the sizes of headings, so accents never showed, and the satire's newspaper printed its body text light
  grey on white paper ([#353]).
- Coloured text reads at 4.5:1 or more on the dark cards: the violet accent is one step lighter, and five labels of the
  chat, the help, the settings and the editor that were too faint are brighter. A test now measures every text colour
  of the components the way axe does ([#353]).
- The chat's thinking indicator speaks German too; it was fixed English ([#353]).

### Known limitations

- An Ollama loopback URL identifies the first network hop only; the daemon may forward inference elsewhere.
- The chat header shows the configured provider and selected mode, not the engine used for each response after an eligible hybrid fallback.
- Desktop packages are unsigned and have no automatic updater; users install updates manually.
- Debian sorts the `2.1.0-rc.2` package after `2.1.0`. To replace that prerelease with the stable Linux package, install the downloaded `.deb` with `sudo apt-get --allow-downgrades install ./DisinfoDesk_2.1.0_amd64.deb`.

## [2.1.0-rc.2] - 2026-12-02

Prerelease. Contains the changes of 2.1.0-rc.1, which was prepared on 2026-12-01 ([#279]) but neither tagged nor released.
Open findings are in [the system audit](docs/SYSTEM_AUDIT_2026-12-01.md).

*Upgrading from 2.0.x:* nothing that earlier versions wrote to the local database can be recovered, because it was
never stored (see Fixed).

### Security

- *Internal:* tauri 2.13 brings glib 0.22; `cargo audit` finds no vulnerable or unsound crate in the desktop app
  any more. Two Dependabot alerts remain open, both in build tools ([#339]).
- *Internal:* cross-spawn 7.1.0 fixes a command injection in build tools on Windows; CI fails if a file of the
  app is missing in the offline cache of a web build ([#316]).
- Text of users is delimited in every prompt and cannot imitate the delimiters ([#314]).
- The web app refuses to run inside other pages, which could lay something over its buttons ([#318]).
- The on-device AI brought 10 of the 13 known vulnerabilities and is gone; the content security policy no longer allows
  Hugging Face and OpenAI ([#313]).
- Most known vulnerabilities in npm packages and Rust crates are fixed ([#259], [#266]). Three Dependabot alerts are open
  as of 2026-12-01: two in build tools, one in the desktop app. Node 22.12 or newer is required.
- Every GitHub Action is pinned to a full commit, and workflow permissions are limited ([#254]).
- The container sends all security headers ([#256]).
- A shared link can no longer show any text as a statement of DisinfoDesk. Catalog entries are shown from the bundled
  data; free text exists only for own theories, behind a notice, and can no longer be exported as a report ([#292]).
- The keys that encrypt API keys and saved data can no longer be exported by scripts, unless the browser cannot store
  such keys. Existing data stays readable. The hash that claimed to detect tampering protected nothing and is gone ([#299]).
- "Delete everything" also deletes API keys, encryption keys, settings, costs and caches, and nothing of other projects
  on the same origin ([#299]).
- Errors are no longer written to storage, where they contained addresses with shared content ([#299]).
- The README and the security policy state what the encryption does not protect against ([#299]).
- The Gemini key is sent in a header instead of the URL when it is tested ([#295]).
- Four CodeQL alerts are resolved ([#78]).

### Added

- The licenses of all bundled packages, fonts and Rust crates are shipped and shown in the settings ([#282]).
- Sources state where they come from: retrieved by a search, suggested by a model, or curated ([#253]).
- Desktop packages are built, started and listed with checksums, SBOM and attestations before a draft release can
  exist; a run without a tag publishes nothing ([#278]).
- Chrome Built-in AI as a provider ([#52]).
- The privacy notice has a version; a change asks for consent again ([#67]).
- *Internal:* a system audit that replaces the assessment of June 2026 ([#284]).

### Changed

- The navigation carries its original names again: The Archive, Author Library, Debunk-Bot, Threats, Dashboard,
  The Vault, Theory Lab, 💀 Generator, Media & Culture and Virality; #331 had renamed them to sound conventional
  ([#352]).
- The first start opens with the intro console again, "DisinfoDesk OS // Boot". Its lines report the state of this
  browser (secure context, whether IndexedDB and Web Crypto are available, the archive with its real count, the AI
  uplink on demand) instead of invented system values. A button or Escape skips it; with reduced motion it shows all lines at once. The
  consent that follows takes the look of the console and still cannot be skipped ([#350]).
- The Generator carries its skull again in the navigation; it rattles when its link is pointed at or focused, unless
  motion is reduced ([#349]).
- *Internal:* development and CI run on Node 24, named once in `.node-version`. Required: Node 22 from 22.22.2, Node 24
  from 24.15, or Node 26 and later, as jsdom 30 and later need; pnpm 11.29 enforces it ([#345]).
- *Internal:* the Gemini SDK 3. The app keeps asking for the API version `v1beta`, which the Live API and
  preview models need; SDK 3 would use `v1` ([#273]).
- *Internal:* dependency updates, among them React 19.3, Redux Toolkit 2.15, recharts 3.11, vite-plugin-pwa 2,
  jsdom 31, Playwright 1.65 and ESLint 10.16 ([#340], [#342], [#344], [#347]).
- *Internal:* GitHub Actions on their current versions (Node 24); artifacts are checked against their digest when
  they are downloaded. Dependabot also updates Rust crates, waits three days like pnpm, and groups minor updates
  ([#333]).
- The web app offers a new version instead of switching to it on its own, and does not reload other tabs ([#317]).
- Opening an entry no longer sends it to an AI provider. An analysis is made on request, after the app has said where the
  text goes and that it can cost money; a stored one is shown without a request ([#331]).
- Analyses no longer presuppose a result. They list the claims, what speaks for and against them, what experts say and what
  is unknown, with a strength of the evidence that is marked as the estimate of a model. Analyses of the earlier method say
  so ([#314]).
- The chat gives reasons before a verdict, knows "documented" as a verdict, and says when an answer was cut off ([#314]).
- Sources are listed only if a search returned them ([#314]).
- Satire carries the mark "SATIRE · AI-GENERATED" in its text; pictures are asked not to look like photographs ([#314]).
- The app loads 58 % less JavaScript at the start, measured before compression: 1.04 instead of 2.48 MB. Charts, PDF
  export and the Gemini SDK are loaded when they are needed ([#301]).
- The privacy notice states what providers and GitHub receive, what the encryption does not protect against, and that
  there is no import. It asks for consent again ([#297]).
- AI models: the retired defaults are replaced by models that the providers list. Stored settings are migrated, and the
  settings show the replacement, the price with its date, and the models that the key may use ([#295]).
- Temperature is sent to Ollama only, because current cloud models refuse or ignore it. The reasoning budget became an
  effort with three levels ([#295]).
- Fonts are part of the app. Nothing is requested from third parties before consent ([#280]).
- Texts that were not reviewed independently say so ([#281]).
- *Internal:* all interface texts use i18next ([#58], [#59], [#60]).
- *Internal:* the application moved to `apps/web` in a pnpm workspace (2026-05-08, commit `a476175`).
- *Internal:* build tools: Vite 8, React Router 7, TypeScript 6, Vitest 4 ([#53], [#54], [#77]).
- *Internal:* the container image only contains nginx and the bundle that CI built ([#71]).
- *Internal:* a failed Pages deployment can be repeated ([#296]).
- *Internal:* only the newest three GitHub Pages deployment records are kept ([#258]).
- *Internal:* peer dependencies of the service worker build are declared ([#283]).
- *Internal:* many unit tests were added in June 2026 ([#61], [#62], [#65], [#69], [#70], [#75], [#80]). The coverage
  gate that those changes describe did not run in CI until [#254].

### Removed

- The "spread" of an entry, said to be based on search queries, and a danger bar that was always at 75 %. The network of
  related entries is a list of links, usable with the keyboard ([#331]).
- Invented content: a timeline that computed events for every narrative ("+ 5 years: viral threshold"), a globe with fake
  hot spots, an alarm level from the number of entries, charts and rankings of people from undocumented scores, a staged
  "deployment", and the status "online" or "classified" in page headers ([#331]).
- 31 settings without any effect, among them "Incognito", "Safety level", "Telemetry" and "Backup". "Backup now" only stored a
  date, and with "Incognito" everything was stored nevertheless; whoever used them is told ([#319]).
- Capabilities that the web app announced to the operating system without handling them: receiving shared content, opening
  files, its own link type, and a scope that covered the whole shared origin ([#317]).
- The on-device AI based on Transformers.js, which the content security policy prevented from working. Whoever had chosen
  it now has Chrome Built-in AI; a cloud provider is never chosen automatically. Failed requests are reported and no
  longer answered by a small model ([#313]).
- The "confidence" of 89 to 99 % next to every verdict in the chat. It was computed from the length of the text ([#300]).
- "Virality prediction" and "threat index" in the editor, a process id in the search, and statistics that were always
  zero ([#300]).
- Claims that were not true: signal strength, uptime and "AES-256" in the voice chat, "encrypted" in the chat header, and
  "100% SECURE", an invented activity curve, an assumed quota and a fixed version in the database ([#297]).
- 42 profiles of people who are alive, or of whom it is not known, until they have been reviewed. 28 profiles of
  deceased people remain, marked as not reviewed ([#285]).
- The "psychological profile" of people: random numbers, shown as an AI analysis ([#277]).
- Displays with random or constant values: latency, load, uptime, AI confidence, "live" feeds, trends and the global
  alert level ([#277]).
- Templated facts and influence scores about roughly 70 real people, and 24 video links that did not work ([#281]).
- The label "academic source" for titles that an AI model had merely named ([#253]).

### Fixed

- The setting "Reduced motion" stops the animations of the whole app, including the scrambling text of the Generator
  and the vault; before, only the chat followed it ([#349]).
- A page that fails says why, in the language of the app, and offers to reload ([#334]).
- The link that skips the navigation leads to the content; it led to the start page. Gray text is readable on every
  background ([#331]).
- "Examine a claim" and "Saved analyses" can be reached through the navigation, which groups all pages by purpose. Visited
  pages are no longer written to the stored log ([#331]).
- The start page shows what exists: tasks, saved analyses, and how much of the collection has references. In German, its
  number of "threats" had always been wrong ([#331]).
- The privacy notice can be read before it is accepted. Its summary no longer says that everything stays on the device:
  texts for the AI go to the chosen provider. A staged start ("Identity confirmed", "Mem: 64TB OK") and a tour that
  explained nothing are gone ([#319]).
- Two tabs that start at the same time no longer create different encryption keys for the API keys ([#299]).
- The delete button works with the keyboard, and again after a cancelled confirmation ([#299]).
- Requests to Claude, Gemini and Grok work again: they used models that no longer exist ([#295]).
- Refused and cut-off answers are named instead of being shown as answers, and a missing model is named as the cause
  ([#295]).
- Costs of models without a known price are no longer invented ([#295]).
- Data is stored. Until this change, nothing written to the local database survived a reload, in any version and on
  any platform: analyses, chats, settings, favorites and custom theories ([#257]).
- Deleting the vault is complete, reaches other open tabs, and does nothing if it is cancelled ([#257]).
- Desktop apps start: 2.0.2 requested its files under a path that the packages do not contain ([#256]); on macOS the
  icons made it crash ([#278]).
- The container serves the app under its own path and reports its health ([#256]).

### Known limitations

- The content has not been reviewed independently and contains no references. The scores for spread, danger and
  reliability have no documented method.
- How real models answer the new prompts has not been evaluated.
- Two open tabs overwrite each other's settings. An export cannot be imported again.
- On GitHub Pages, all projects of the account share one origin.
- Help, satire and some other pages still contain texts that pretend to be a control system.
- Desktop packages are not signed. There is no automatic update.
- Not tested: upgrading from 2.0.2, screen readers, Firefox and Safari.

## [2.0.2] - 2026-05-08

Released on 2026-05-08. **Defective, do not install:** the desktop apps do not start, and no data is stored. The
release was marked accordingly on 2026-12-01. Contains the changes of 2.0.1, which was never tagged.

### Changed

- The tone of 16 entries on pseudoscience and esotericism was revised (commit `154f48b`).

### Fixed

- The Tauri configuration no longer contains a key that Tauri rejects (2.0.1, commit `f18fdcf`).
- The Windows icon was regenerated with 8 bits per channel (commit `fdfa6f3`).

## [2.0.0] - 2026-05-08

Tagged on 2026-05-08. No GitHub release was published. The version number had been in the repository since
2026-03-12. The list follows the tag message and the commits; it was not checked against a running build.

### Added

- Configuration and icons for desktop apps (Windows, macOS, Linux).
- A check of age and privacy consent before any page is shown.
- AI disclaimers in fact check, analyses, viral analysis and media views.
- PNG icons for the installation prompt on Android.
- Contribution, conduct and security documents, issue and pull request templates.

### Changed

- Imported theories are validated.
- The build uses pnpm 11 ([#26]).

### Known limitations

Found later, and contrary to the tag message:

- "Satire content now persists across reloads": no version before [#257] stored anything.
- "150+ theories": the data contained 76 entries in two languages, 152 records.

## Before 2.0.0

There are no tags and no releases, so there are no version sections. The repository starts on 2025-12-03. The
version number in `package.json` was 0.0.0 from then, 1.0.0 from 2026-03-02 and 2.0.0 from 2026-03-12. Commit messages
of March 2026 describe the PWA, search and settings, tests, the Docker, Tauri and CI setup, more AI providers, and an
on-device provider. These descriptions were not verified and are not repeated here as facts. A reconstruction from the
commits is open ([#293]).

[Unreleased]: https://github.com/qnbs/DisinfoDesk/compare/v2.3.1...HEAD
[2.3.1]: https://github.com/qnbs/DisinfoDesk/compare/v2.3.0...v2.3.1
[2.3.0]: https://github.com/qnbs/DisinfoDesk/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/qnbs/DisinfoDesk/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/qnbs/DisinfoDesk/compare/v2.1.0-rc.2...v2.1.0
[2.1.0-rc.2]: https://github.com/qnbs/DisinfoDesk/compare/v2.0.2...v2.1.0-rc.2
[2.0.2]: https://github.com/qnbs/DisinfoDesk/compare/v2.0.0...v2.0.2
[2.0.0]: https://github.com/qnbs/DisinfoDesk/tree/v2.0.0
[#26]: https://github.com/qnbs/DisinfoDesk/pull/26
[#52]: https://github.com/qnbs/DisinfoDesk/pull/52
[#53]: https://github.com/qnbs/DisinfoDesk/pull/53
[#54]: https://github.com/qnbs/DisinfoDesk/pull/54
[#58]: https://github.com/qnbs/DisinfoDesk/pull/58
[#59]: https://github.com/qnbs/DisinfoDesk/pull/59
[#60]: https://github.com/qnbs/DisinfoDesk/pull/60
[#61]: https://github.com/qnbs/DisinfoDesk/pull/61
[#62]: https://github.com/qnbs/DisinfoDesk/pull/62
[#65]: https://github.com/qnbs/DisinfoDesk/pull/65
[#67]: https://github.com/qnbs/DisinfoDesk/pull/67
[#69]: https://github.com/qnbs/DisinfoDesk/pull/69
[#70]: https://github.com/qnbs/DisinfoDesk/pull/70
[#71]: https://github.com/qnbs/DisinfoDesk/pull/71
[#75]: https://github.com/qnbs/DisinfoDesk/pull/75
[#77]: https://github.com/qnbs/DisinfoDesk/pull/77
[#78]: https://github.com/qnbs/DisinfoDesk/pull/78
[#80]: https://github.com/qnbs/DisinfoDesk/pull/80
[#253]: https://github.com/qnbs/DisinfoDesk/pull/253
[#254]: https://github.com/qnbs/DisinfoDesk/pull/254
[#256]: https://github.com/qnbs/DisinfoDesk/pull/256
[#257]: https://github.com/qnbs/DisinfoDesk/pull/257
[#258]: https://github.com/qnbs/DisinfoDesk/pull/258
[#259]: https://github.com/qnbs/DisinfoDesk/pull/259
[#266]: https://github.com/qnbs/DisinfoDesk/pull/266
[#273]: https://github.com/qnbs/DisinfoDesk/pull/273
[#277]: https://github.com/qnbs/DisinfoDesk/pull/277
[#278]: https://github.com/qnbs/DisinfoDesk/pull/278
[#279]: https://github.com/qnbs/DisinfoDesk/pull/279
[#280]: https://github.com/qnbs/DisinfoDesk/pull/280
[#281]: https://github.com/qnbs/DisinfoDesk/pull/281
[#282]: https://github.com/qnbs/DisinfoDesk/pull/282
[#283]: https://github.com/qnbs/DisinfoDesk/pull/283
[#284]: https://github.com/qnbs/DisinfoDesk/pull/284
[#285]: https://github.com/qnbs/DisinfoDesk/pull/285
[#292]: https://github.com/qnbs/DisinfoDesk/pull/292
[#293]: https://github.com/qnbs/DisinfoDesk/issues/293
[#295]: https://github.com/qnbs/DisinfoDesk/pull/295
[#296]: https://github.com/qnbs/DisinfoDesk/pull/296
[#297]: https://github.com/qnbs/DisinfoDesk/pull/297
[#299]: https://github.com/qnbs/DisinfoDesk/pull/299
[#300]: https://github.com/qnbs/DisinfoDesk/pull/300
[#301]: https://github.com/qnbs/DisinfoDesk/pull/301
[#313]: https://github.com/qnbs/DisinfoDesk/pull/313
[#314]: https://github.com/qnbs/DisinfoDesk/pull/314
[#316]: https://github.com/qnbs/DisinfoDesk/pull/316
[#317]: https://github.com/qnbs/DisinfoDesk/pull/317
[#318]: https://github.com/qnbs/DisinfoDesk/pull/318
[#319]: https://github.com/qnbs/DisinfoDesk/pull/319
[#331]: https://github.com/qnbs/DisinfoDesk/pull/331
[#333]: https://github.com/qnbs/DisinfoDesk/pull/333
[#334]: https://github.com/qnbs/DisinfoDesk/pull/334
[#339]: https://github.com/qnbs/DisinfoDesk/pull/339
[#340]: https://github.com/qnbs/DisinfoDesk/pull/340
[#342]: https://github.com/qnbs/DisinfoDesk/pull/342
[#344]: https://github.com/qnbs/DisinfoDesk/pull/344
[#345]: https://github.com/qnbs/DisinfoDesk/pull/345
[#347]: https://github.com/qnbs/DisinfoDesk/pull/347
[#349]: https://github.com/qnbs/DisinfoDesk/pull/349
[#350]: https://github.com/qnbs/DisinfoDesk/pull/350
[#352]: https://github.com/qnbs/DisinfoDesk/pull/352
[#353]: https://github.com/qnbs/DisinfoDesk/pull/353
[#357]: https://github.com/qnbs/DisinfoDesk/pull/357
[#358]: https://github.com/qnbs/DisinfoDesk/pull/358
[#363]: https://github.com/qnbs/DisinfoDesk/pull/363
[#365]: https://github.com/qnbs/DisinfoDesk/pull/365
[#366]: https://github.com/qnbs/DisinfoDesk/pull/366
[#369]: https://github.com/qnbs/DisinfoDesk/pull/369
[#370]: https://github.com/qnbs/DisinfoDesk/pull/370
[#390]: https://github.com/qnbs/DisinfoDesk/pull/390
[#399]: https://github.com/qnbs/DisinfoDesk/pull/399
[#411]: https://github.com/qnbs/DisinfoDesk/pull/411
[#412]: https://github.com/qnbs/DisinfoDesk/pull/412
[#413]: https://github.com/qnbs/DisinfoDesk/pull/413
[#414]: https://github.com/qnbs/DisinfoDesk/pull/414
[#415]: https://github.com/qnbs/DisinfoDesk/pull/415
[#416]: https://github.com/qnbs/DisinfoDesk/pull/416
[#417]: https://github.com/qnbs/DisinfoDesk/pull/417
[#418]: https://github.com/qnbs/DisinfoDesk/pull/418
[#419]: https://github.com/qnbs/DisinfoDesk/pull/419
[#420]: https://github.com/qnbs/DisinfoDesk/pull/420
[#422]: https://github.com/qnbs/DisinfoDesk/pull/422
[#423]: https://github.com/qnbs/DisinfoDesk/pull/423
[#424]: https://github.com/qnbs/DisinfoDesk/pull/424
[#426]: https://github.com/qnbs/DisinfoDesk/pull/426
[#427]: https://github.com/qnbs/DisinfoDesk/pull/427
[#428]: https://github.com/qnbs/DisinfoDesk/pull/428
[#447]: https://github.com/qnbs/DisinfoDesk/pull/447
[#448]: https://github.com/qnbs/DisinfoDesk/pull/448
[#450]: https://github.com/qnbs/DisinfoDesk/pull/450
[#451]: https://github.com/qnbs/DisinfoDesk/pull/451
[#452]: https://github.com/qnbs/DisinfoDesk/pull/452
[#453]: https://github.com/qnbs/DisinfoDesk/pull/453
[#146]: https://github.com/qnbs/DisinfoDesk/issues/146
[#214]: https://github.com/qnbs/DisinfoDesk/issues/214
[#368]: https://github.com/qnbs/DisinfoDesk/issues/368
[#465]: https://github.com/qnbs/DisinfoDesk/pull/465
[#468]: https://github.com/qnbs/DisinfoDesk/pull/468
[#469]: https://github.com/qnbs/DisinfoDesk/pull/469
[#476]: https://github.com/qnbs/DisinfoDesk/pull/476
[#477]: https://github.com/qnbs/DisinfoDesk/pull/477
[#478]: https://github.com/qnbs/DisinfoDesk/pull/478
[#480]: https://github.com/qnbs/DisinfoDesk/pull/480
[#481]: https://github.com/qnbs/DisinfoDesk/pull/481
[#483]: https://github.com/qnbs/DisinfoDesk/pull/483
[#484]: https://github.com/qnbs/DisinfoDesk/pull/484
[#486]: https://github.com/qnbs/DisinfoDesk/pull/486
[#487]: https://github.com/qnbs/DisinfoDesk/pull/487
[#488]: https://github.com/qnbs/DisinfoDesk/pull/488
[#490]: https://github.com/qnbs/DisinfoDesk/pull/490
[#491]: https://github.com/qnbs/DisinfoDesk/pull/491
[#492]: https://github.com/qnbs/DisinfoDesk/pull/492
[#493]: https://github.com/qnbs/DisinfoDesk/pull/493
[#496]: https://github.com/qnbs/DisinfoDesk/pull/496
[#505]: https://github.com/qnbs/DisinfoDesk/pull/505
[#506]: https://github.com/qnbs/DisinfoDesk/pull/506
[#507]: https://github.com/qnbs/DisinfoDesk/pull/507
[#508]: https://github.com/qnbs/DisinfoDesk/pull/508
[#509]: https://github.com/qnbs/DisinfoDesk/pull/509
[#511]: https://github.com/qnbs/DisinfoDesk/pull/511
[#512]: https://github.com/qnbs/DisinfoDesk/pull/512
[#513]: https://github.com/qnbs/DisinfoDesk/pull/513
[#514]: https://github.com/qnbs/DisinfoDesk/pull/514
[#515]: https://github.com/qnbs/DisinfoDesk/pull/515
[#517]: https://github.com/qnbs/DisinfoDesk/pull/517
[#518]: https://github.com/qnbs/DisinfoDesk/pull/518
[#519]: https://github.com/qnbs/DisinfoDesk/pull/519
[#524]: https://github.com/qnbs/DisinfoDesk/pull/524
[#525]: https://github.com/qnbs/DisinfoDesk/pull/525
[#526]: https://github.com/qnbs/DisinfoDesk/pull/526
[#527]: https://github.com/qnbs/DisinfoDesk/pull/527
[#528]: https://github.com/qnbs/DisinfoDesk/pull/528
[#532]: https://github.com/qnbs/DisinfoDesk/pull/532
[#534]: https://github.com/qnbs/DisinfoDesk/pull/534
[#535]: https://github.com/qnbs/DisinfoDesk/pull/535
[#536]: https://github.com/qnbs/DisinfoDesk/pull/536
[#537]: https://github.com/qnbs/DisinfoDesk/pull/537
[#538]: https://github.com/qnbs/DisinfoDesk/pull/538
[#539]: https://github.com/qnbs/DisinfoDesk/pull/539
[#541]: https://github.com/qnbs/DisinfoDesk/pull/541
[#542]: https://github.com/qnbs/DisinfoDesk/pull/542
[#545]: https://github.com/qnbs/DisinfoDesk/pull/545
[#546]: https://github.com/qnbs/DisinfoDesk/pull/546
[#547]: https://github.com/qnbs/DisinfoDesk/pull/547
[#548]: https://github.com/qnbs/DisinfoDesk/pull/548
[#549]: https://github.com/qnbs/DisinfoDesk/pull/549
[#550]: https://github.com/qnbs/DisinfoDesk/pull/550
[#551]: https://github.com/qnbs/DisinfoDesk/pull/551
[#552]: https://github.com/qnbs/DisinfoDesk/pull/552
[#553]: https://github.com/qnbs/DisinfoDesk/pull/553
[#554]: https://github.com/qnbs/DisinfoDesk/pull/554
[#555]: https://github.com/qnbs/DisinfoDesk/pull/555
[#556]: https://github.com/qnbs/DisinfoDesk/pull/556
[#557]: https://github.com/qnbs/DisinfoDesk/pull/557
[#559]: https://github.com/qnbs/DisinfoDesk/pull/559
[#560]: https://github.com/qnbs/DisinfoDesk/pull/560
[#562]: https://github.com/qnbs/DisinfoDesk/pull/562
[#563]: https://github.com/qnbs/DisinfoDesk/pull/563
[#567]: https://github.com/qnbs/DisinfoDesk/pull/567
[#572]: https://github.com/qnbs/DisinfoDesk/pull/572
[#574]: https://github.com/qnbs/DisinfoDesk/pull/574
[#575]: https://github.com/qnbs/DisinfoDesk/pull/575
[#578]: https://github.com/qnbs/DisinfoDesk/pull/578
[#573]: https://github.com/qnbs/DisinfoDesk/pull/573
[#577]: https://github.com/qnbs/DisinfoDesk/pull/577
[#579]: https://github.com/qnbs/DisinfoDesk/pull/579
[#580]: https://github.com/qnbs/DisinfoDesk/pull/580
[#582]: https://github.com/qnbs/DisinfoDesk/pull/582
[#583]: https://github.com/qnbs/DisinfoDesk/pull/583
[#584]: https://github.com/qnbs/DisinfoDesk/pull/584
[#576]: https://github.com/qnbs/DisinfoDesk/pull/576
[#585]: https://github.com/qnbs/DisinfoDesk/pull/585
[#586]: https://github.com/qnbs/DisinfoDesk/pull/586
[#587]: https://github.com/qnbs/DisinfoDesk/pull/587
[#588]: https://github.com/qnbs/DisinfoDesk/pull/588
[#589]: https://github.com/qnbs/DisinfoDesk/pull/589
[#595]: https://github.com/qnbs/DisinfoDesk/pull/595
[#596]: https://github.com/qnbs/DisinfoDesk/pull/596
[#597]: https://github.com/qnbs/DisinfoDesk/pull/597
[#598]: https://github.com/qnbs/DisinfoDesk/pull/598
[#599]: https://github.com/qnbs/DisinfoDesk/pull/599
[#600]: https://github.com/qnbs/DisinfoDesk/pull/600
[#601]: https://github.com/qnbs/DisinfoDesk/pull/601
[#602]: https://github.com/qnbs/DisinfoDesk/pull/602
[#590]: https://github.com/qnbs/DisinfoDesk/pull/590
[#591]: https://github.com/qnbs/DisinfoDesk/pull/591
[#593]: https://github.com/qnbs/DisinfoDesk/pull/593
[#594]: https://github.com/qnbs/DisinfoDesk/pull/594
[#605]: https://github.com/qnbs/DisinfoDesk/pull/605
[#606]: https://github.com/qnbs/DisinfoDesk/pull/606
[#611]: https://github.com/qnbs/DisinfoDesk/issues/611
[#618]: https://github.com/qnbs/DisinfoDesk/pull/618
[#569]: https://github.com/qnbs/DisinfoDesk/issues/569
[#621]: https://github.com/qnbs/DisinfoDesk/pull/621
[#619]: https://github.com/qnbs/DisinfoDesk/issues/619
[#622]: https://github.com/qnbs/DisinfoDesk/pull/622
[#623]: https://github.com/qnbs/DisinfoDesk/pull/623
