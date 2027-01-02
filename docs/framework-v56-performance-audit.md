# Framework V5.6 — Asset, preloader and performance audit

## V5.6.1 — Inventory and baseline (2027-01-03)

Scope: web frontend only; baseline `0b57be96d92d52be1fc35cf65608152fbb39d7be` (main, V5.5.5). No runtime changes, new loader, game rules, protocols, privacy, persistence, asset replacement, manual QA or forced deployment. Existing CI remains authoritative. V5.5.5 closure was documentation-only.

### Reproducible baseline

Framework Compliance workflow [53335711541](https://github.com/munmeow/boardgame-hub/actions/runs/53335711541), job 165176391624, existing fast gate, Vite 8.3.8:

| Artifact | Built kB | gzip kB |
| --- | ---: | ---: |
| index-iLCqwtAv.js | 771.99 | 241.74 |
| index-BQjBYahR.css | 341.81 | 62.20 |
| browser-BHpXYDe7.js | 23.45 | 8.85 |
| index.html | 0.52 | 0.30 |

Entry JS + CSS: 1,113.80 kB, 303.94 kB gzip; browser chunk is listed separately (do not assume all chunks transfer on every visit). Vite reports a chunk exceeding 500 kB after minification. These are build estimates, not transfer measurements, RUM, loading latency, Lighthouse scores or Web Vitals. Compare equivalent CI build artifacts at each stage, distinguishing content-hashed filenames from quantities. All three baseline workflows (Framework Compliance, Last Moon Engine, Astral Dominion Demo) succeeded; GitHub Vercel status success. Provider build-log lookup returned not found; CI logs supply the build baseline.

In the recursive Git tree under apps/web: source asset counts, raw bytes (not bundle/network totals):

| Kind | Count | Bytes |
| --- | ---: | ---: |
| MP3 | 28 | 1,709,897 |
| WOFF2 | 4 | 476,188 |
| WebP | 11 | 468,664 |
| PNG | 1 | 13,057 |
| SVG | 17 | 30,718 |
| Total | 61 | 2,698,524 |

37 CSS files total 395,340 source bytes. All 28 MP3s are public Moon assets; their presence does not imply initial download. Build output lists six Gemstone gem images and four Inter faces; other tracked source images are not automatically proven shipped/unused. Do not delete an atlas based on absence from the printed output; confirm references including CSS and generated/inlined assets first.

### Existing owners and findings

| Consumer | Current dependency | Preserve |
| --- | --- | --- |
| Hub | App.tsx eagerly imports six games, SPL separate modes, Moon separate local/online, SpicyAid and CardPlaytest | hash route resolution, keyed modes, directory and private/resume rooms, profile, single toolbar portal/dock and lightweight covers |
| Abyss Relay | DeepSeaAdventure; GameQuickStart imports movement and constants | dice/motion, route and snapshot commit order |
| Salt, Pepper, Lime | SaltPepperLime/OnlineSPL; guide imports GeometricCards | fixed board toolbar dock, challenge and private cards |
| Rail & Ticket | VietnamRail eager entry | existing responsive board, scores/tickets and connection |
| Mosaic | Mosaic eager entry; LibraryGameGuides imports TileArt | tile visuals, board and result motion |
| Gemstone Dynasty | AstralDominion eager entry; guide imports i18n and six WebP gem images; App imports gemstoneServerUrl from useGemstoneOnline | original art, both modes and distinct backend selection; move only leaf URL configuration if needed |
| The Last Moon | Match/Local eager entries, MoonOnlineGuide; RecordedNarrator/MoonAmbience | public cue timing, sealed information, gesture unlock, mute/volume and reconnect offsets |

**P1 — initial code/CSS:** App's static import graph brings the six game entries and their code/styles into the shared shell. Vite config uses default bundling, with no explicit per-route split. GameQuickStart is imported by both library cards and toolbar, and directly imports actual game modules/LibraryGameGuides; splitting only controllers may leave guide dependencies eager. Existing GuideTrigger must remain the canonical interaction. Hub cover CSS must remain available before lazy routes, even if currently owned by game styles. Inspect import graph before moving CSS; avoid duplicating shared tokens or extracting game logic into the hub. Retain persistent toolbar identity; suspense should localize to selected game/guide content, not replace the whole Hub. Maintain deep links, room invites/resume, current keys, selection and error handling. Use native dynamic imports and cache their promises where appropriate; intent preload only selected route, never all games on mount. Keep loading/error feedback within existing shared primitives and preserve focus.

**P1 — recorded narrator network fan-out:** RecordedNarrator uses a 26-name static list and starts all fetches concurrently with force-cache whenever recorded voice enabled, even if global sound is muted or volume zero. AbortController cancels on effect cleanup. MoonAmbience independently uses preload=none and sets src on active phase; shared synthesized game sound creates audio context on demand. Do not centralize unrelated media state or alter voice assets. Review cue/setup eligibility and cap background concurrency; avoid duplicate fetch jobs; prioritize actual upcoming public cues, respect enabled/permitted/visibility and lifecycle. Keep current audio playback/gesture/resync and authoritative phase durations; never infer or expose hidden roles from prefetch. Preserve existing fallback if network/audio unavailable.

**P2 — fonts and image usage:** typography.css loads four local Inter WOFF2 declarations with font-display:swap; declaration alone does not fetch every face, and index.html has no font preload. Keep Inter, license, VI/EN glyphs and existing weights. Consider targeted preload only after determining actual first-view face needs and duplicate requests; no blanket font preloads or speculative font subsetting. Gemstone source images include gem-icons.webp (128,378 B), gemstone-atlas.webp (127,974 B), three tier art files and six individual gems. Verify actual consumers and existing dimensions; no quality loss or replacement. Retain original approved art and cover identity.

**P2 — rendering:** initial CSS is substantial; route-level CSS ownership/splitting should be assessed with real build output. Check render work only after chunk isolation, based on observed hot paths. No blanket memoization, new animation engine, manual chunk rules without dependency evidence, or speculative game state refetching.

### Execution order and acceptance

- **V5.6.2 — route/guide loading:** isolate eager controllers and rich Guide content using existing routing and guide owners; keep hub shell and shared styles stable. Compare entry JS/CSS raw/gzip, route chunks and Vite warning against baseline. Target a meaningfully smaller entry; 500 kB warning is a build threshold, not a network SLA. Do not declare success based on shifting the same bytes into eagerly preloaded chunks.
- **V5.6.3 — media/font:** bounded conditional audio prefetch plus evidence-led asset/font improvements; preserve original files and VN glyphs, no unrelated redesign. Confirm cache/lifecycle in source review; actual transfer/timing requires authorized profiling.
- **V5.6.4 — rendering and bundle:** review high-cost paths and style sharing, compare retained eager dependency graph and actual CI artifact sizes; address only evidenced regressions; leave board geometry and engine alone.
- **V5.6.5 — closure:** record exact CI and deployment evidence, update shared component documentation and new-game playbook with lazy-route/asset ownership rules; record remaining authorized manual validation separately.

Validation: existing CI tests and isolated six-game smoke continue without modification. Compare actual main-SHA workflow outputs; no manual browser, E2E, Lighthouse, network throttling or device profiling unless requested. Later authorized runtime QA should cover first hub visit, each game/mode and deep link/resume, guide open/close, cold/warm chunk loading, offline error/retry, VI fonts, Moon mute/gesture/resume, and layout on mobile/desktop. CI online smoke is not an end-to-end performance benchmark. Vercel deployment and Render live SHA must be reported separately; do not restart Render for frontend-only work.

Skill routing: static frontend review using repository Vercel Web Design Guidelines compatibility adapter, SKILL entry and local command reference. No UI redesign or animation change, so no UI/UX Pro Max, Impeccable or Emil execution. No upstream tool/CLI execution.

## V5.6.2 — On-demand route and guide loading (2027-01-03)
Baseline `baee4a95`: Framework Compliance, Last Moon Engine and Astral Dominion Demo success; GitHub Vercel status success. App uses module-scope React.lazy for all 11 route entry components (including both mode entries and tools), scoped Suspense and a route-keyed error boundary using RoomNotice. Hub header, directory, covers, selected route keys, invite code and the single toolbar portal/dock are unchanged. Gemstone server URL moved to a dependency-free leaf and re-exported from the existing hook. Gemstone and Mosaic cover selectors live in hub.css rather than waiting on game CSS. Existing native guide dialogs retain IDs, bilingual content and locale state after first open, with one stable GuideTrigger and on-demand imports for legacy, library and Moon groups. The pending trigger cannot activate twice; an obsolete focus/navigation does not open a modal over another screen. The Mosaic/Gemstone guide group loads the existing Mosaic stylesheet for tile art only after guide activation; further CSS granularity can be evaluated during V5.6.4. No speculative whole-library preload, no external dependencies, no manual chunk config. Error recovery uses existing CommonDialog/RoomNotice, native browser refresh and the Hub link. No game rules, persistence, protocol, asset content or animation changes. Static review: Vercel compatibility adapter, SKILL and pinned command reference; checked loading/failed states, focus, preserved IDs and native modal/keyboard semantics, direct route and cover CSS ownership. Added source-render pending trigger regression to existing test suite; no manual/browser QA initiated. CI/deploy and actual size comparison remain separate from implementation; compare build output against V5.6.1.

## V5.6.3 — Media and font delivery (2027-01-03)

### V5.6.2 verified release evidence
Baseline `8f64e14e`: three workflow successes; [Framework Compliance 53343835534](https://github.com/munmeow/boardgame-hub/actions/runs/53343835534) logged 223/223 frontend tests and 12/12 isolated six-game smoke checks (390px / 1440px). Vercel deployment `dpl_5fGw7K6AeLMJM2EdUw1Ni4YhMUxb` confirmed READY production at that SHA. Comparable CI entry artifacts: JS 243.48 kB (76.85 gzip), CSS 26.23 kB (5.82 gzip), versus V5.6.1 JS 771.99 kB / CSS 341.81 kB; Vercel build JS 243.51 kB (76.86 gzip), CSS same. Entry artifact size is not total first-view transfer; split shared dependencies may still load. No manual QA.

### Implementation
- RecordedNarrator uses `nextRecordedClips` and the existing engine `nightSchedule` with **public** sorted deck composition and public night slot/stage only. Client asset-stem lookup maps to the server's existing eight roleVoice file names; no new engine rule or server schedule. Intro: current wake and sleep; wake/action: current sleep and next wake; sleep: next wake; dawn/no valid slot: none. Random intro and dawn variants only load for actual server-selected cue. No request depends on original role, observations, seat or action. Existing playback is invoked before optional background work.
- 26 voice files total 1,528,705 source bytes. Replaces 26 simultaneous speculative fetches with at most two candidates per public window, processed sequentially (max one active background fetch, besides actual playback; upper bound 71,452 source bytes for two candidates). Best-effort force-cache fetch with consumed response body, completed name set per narrator mount; skip current cue, skip in-flight/repeated scheduling on unchanged public keys. Abort on changed candidates, disabled/muted/zero volume, pause/disconnect, blocked autoplay, hidden document or unmount; Save-Data skips speculative requests when reported by browser. Audio playback still uses server-issued cue and offset. Cache reuse by media range requests is browser-dependent, not guaranteed. No new audio, no changes to existing MP3, ambience, speech synthesis or duration. Existing text and autoplay recovery remain.
- Index HTML preloads only the existing first-view Inter-Regular 400 WOFF2 (same origin, anonymous crossorigin, Vite source asset path). Bold/italic remain CSS-selected on demand, font-display:swap unchanged. Retain all four font files/license, weights and VI/EN glyphs. Remove duplicate obsolete favicon declaration, retain existing Hub icon and keep raw files. Verify Vite resolves the preload to the same emitted font on build; no claims of measured LCP improvement.
- Known SVG viewBox 100x100 for all Moon cards, explicit dimension attributes at existing role/guide image sites; only role guide list requests lazy/async decoding. Guide CSS retains its 2:3 layout and object-fit. Gemstone board and rich guide give existing square image boxes explicit dimensions (18px, 26px respectively); board images not lazy and CSS responsive overrides unchanged. No image compression, resizing, binary removal or new art. Repository search for legacy gemstone-atlas/gem-icons found audit references only; mines asset no literal match and current DevelopmentArt is SVG. Retain unused-looking source assets pending conclusive dependency/ownership review; build output is not proof that they are unused in every path.
- Static review (Vercel COMPATIBILITY.md, SKILL.md, references/command.md): native voice controls, disabled/pending/blocked behavior, public data projection, resume timing, font CORS, image dimensions and non-lazy gameplay card reveal. No unrelated visual or motion changes. Four source unit regressions for predictable cues, public role order, bounded list and invalid/no-variant windows; existing CI unchanged. No manual/browser QA or new Render deploy; actual cache/network timing, preload deduplication and layout visual checks remain deferred. Next V5.6.4 rendering/bundle.
