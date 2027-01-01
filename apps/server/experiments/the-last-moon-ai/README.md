# The Last Moon AI 1.2 — offline experiment

Base engine commit: 70ae2d8c0419179bd0e08668aee4a64249fdfd75. This prototype is intentionally not imported by the Online room server and does not change Local or existing takeover policy.

`reasoning.mjs` consumes a seat projection, the seat's own previously submitted night action, a seeded random source, and optional **public structured claims**. Private observations constrain hypotheses; claims only reweight them. No true final positions, private observations of other actual seats, actual future votes or full match state are supplied to this policy. Hypotheses simulate the allowed switch actions and likely opposing votes using the existing basic policy. `claims.mjs` validates speaker/role/target, deduplicates statements, discounts contested roles and conflicting observations at the same stage, and discards inconsistent statements from one speaker. It never treats unsupported public statements as hard facts.

## Reproduce (Node 24)

From repository root:
```sh
npm ci
npm run build -w @boardgame-hub/game-core
npm run build -w @boardgame-hub/the-last-moon
node --test apps/server/experiments/the-last-moon-ai/claims.test.mjs
node apps/server/experiments/the-last-moon-ai/sim.mjs 300
```

6/6 focused tests passed. In this environment the TypeScript engine at the base commit was executed with Node 24 type stripping, not a complete workspace build. The commands above use the normal TypeScript build.

## Paired simulation

Six configured decks, 300 seed/deck combinations = 1,800 identical starting/night outcomes. Each is replayed under five policies, substituting just one rotating seat while other seats use basic voting. The simulator generates structured public statements from other seats' own projections; the nominal false-claim rates are 0%, 30% and 65%. False claims select a different existing original role and omit action details. Same seed and 128 hypotheses for each reasoning variant; claim weights change the posterior. No real chat, natural-language parser, active social deception, network or live rooms.

| Variant | Wins / 1800 | Win rate | Own role correct | Own team correct | Wolf Brier score (lower is better) |
|---|---:|---:|---:|---:|---:|
| Current basic | 714 | 39.67% | 54.39% (original-role proxy) | 71.83% (original-role proxy) | — |
| AI 1.1 no claims | 706 | 39.22% | 64.06% | 75.17% | 0.1643 |
| AI 1.2 truthful | 844 | 46.89% | 73.72% | 81.11% | 0.0979 |
| AI 1.2 30% false | 792 | 44.00% | 69.22% | 78.11% | 0.1248 |
| AI 1.2 65% false | 749 | 41.61% | 64.83% | 75.44% | 0.1512 |

All 9,000 replays finished legally. 921,600 accepted hypotheses; zero fallbacks. The raw recorded output is `results.log`. Effective sample sizes are lower after reweighting; further testing should improve sampling and cover collusive/adaptive lies, withheld information, human chat and time budgets. Solo-Wolf remains a weak spot: in the 30% false condition AI 1.2 wins 42.33% compared with basic 45.67%. Do not infer universal balance or skill against human players from this synthetic environment. Next gate: design AI 1.3 intentional claims, richer lie scenarios and an isolated playtest mode before considering integration.

## AI 1.3 — intentional discussion (implementation only)

Added `discussion.mjs` and `discussion-rounds.mjs`. Each agent belongs to one authenticated seat and one match. The policy estimates its final team from its own projection and previous night action, plus voluntary public structured claims:

- Village: share factual starting role and available night evidence.
- Wolf: pick an available cover role, avoid accusing suspected allies, and optionally create a limited false Seer claim.
- Minion: when likely a Minion with probable other wolves, draw suspicion away from them.
- Tanner: choose a contested cover to attract attention.
- Uncertain: disclose a starting role without pretending to know the final role.

One original-role claim and at most two questions per seat per match. Duplicate rounds, unrelated matches and non-discussion phases are ignored. The coordinator maintains public claims separately from private views and votes; no actual hidden state is provided. Claim text is rendered in Vietnamese/English. The coordinator is for an offline prototype, not linked to real Online room chat; a future server adapter must authenticate claim speakers and isolate each match. Natural-language understanding is not implemented.

The belief-only API avoids selecting a vote during discussion. Existing voting code remains available. Thresholds and cover heuristics are provisional. Regression scenarios and the coordinator are written but deliberately **not executed** at the owner's request. No build, benchmark, or deployment verification was performed for AI 1.3.

For later acceptance:
```sh
npm run build -w @boardgame-hub/game-core
npm run build -w @boardgame-hub/the-last-moon
node --test apps/server/experiments/the-last-moon-ai/*.test.mjs
```

## AI 1.4 — strategic voting and public coordination (implementation only)

Added `voting.mjs` and upgraded the discussion coordinator. For each plausible private-information hypothesis, the strategy evaluates up to three hypothetical opponent ballots: existing basic policy, heuristic evidence-driven policy, and public-suggestion-influenced policy. The opponent forecast only uses hypothetical starting roles, hypothetical observations and night actions, and authenticated public statements. It never receives the actual secret game state or sealed votes. The scorer uses the real engine's `resolveVotes` on each hypothesized final arrangement, including ties, no wolves in player positions, Hunter and Tanner outcomes. The candidate maximizing the estimated personal win rate is selected; self-elimination and wolf-elimination probabilities are private diagnostics.

The final offline discussion round allows at most one non-binding public suggestion per seat. Suggestions are scoped by match, deduplicated, and changed targets receive less weight. The subsequent actual ballot is separately computed and may differ. No ballot is published before game resolution. No secret coalition or private channel is introduced. Claims and public suggestions remain separate. The caller must authenticate speakers, isolate matches and supply only engine-generated private projections.

Model weights and scoring coefficients are provisional. This is not a guarantee of better gameplay: social feedback, fallback decisions and Solo-Wolf behavior need acceptance testing. The AI 1.2 benchmark continues to use its original predictor when no vote model is supplied. Added targeted regression scenarios in `voting.test.mjs`; no build, tests, simulation or deployment run at the owner's request. Production and Local remain unchanged.


## AI 1.5 — evidence-compatible cover stories and ally support

The new cover policy builds a conservative public role inventory from earlier authenticated claims and action-consistent initial observations, counting distinct positions once. The acting seat may additionally use its own legally obtained night observations. A cover is excluded when its available copies are already accounted for or a credible public observation of that seat contradicts it. Contested or unsupported observations are not treated as confirmed, and the private inference engine still weights public statements rather than pinning them. When no compatible cover remains, a neutral hold event replaces the fabricated claim; the agent may retry in the next discussion round. The final round can still emit a non-binding vote suggestion without a prior role claim.

Known starting Werewolves (or wolves known to a Minion) are identified only from that seat's own night observations. Their public covers consume apparent inventory, and complementary cover roles are preferred over duplicate covers. A likely wolf-aligned agent can offer one qualified public defense of a known wolf's compatible existing cover, without disclosing ally recognition, claiming private confirmation, or reading any other private view. No secret communication, actual final roles or sealed ballots are used. Tanner can still attract suspicion, but without deliberately choosing an impossible cover. The policy no longer invents unsupported Seer observations. Earlier commitments are not rewritten.

Limitations: the first speaker cannot anticipate future claims, human plain-text chat is not parsed, and some conflicting statements can be unavoidable. A hold may itself attract suspicion. Other-role cover actions are not fabricated; this is intentionally conservative. This is an offline experimental policy, not connected to production room chat. Added eight targeted regression scenarios; 24/24 focused tests passed with the extracted engine using Node type stripping, no full workspace build or new 300-game benchmark. Production and Local remain unchanged.


## AI 1.6 — structured multi-turn debate

`dialogue.mjs` identifies original-role contradictions grounded in action-consistent initial observations, center inventory, inconsistent revisions and missing action details. Later Robber/Insomniac observations are not treated as original roles. The coordinator defaults to five rounds (configurable 1–7), keeps authenticated same-match public events, and reserves the final round for non-binding suggestions. Agents answer earlier addressed questions before initiating new challenges, at most two answers and a bounded number of questions. Answers restate the immutable published claim and evidence; unsupported role covers do not manufacture additional facts. Questions, support and repeated answers are not extra probabilistic evidence. No natural-language understanding is included.

## AI 1.7 — bounded public vote coordination

A likely wolf-aligned seat may align with a public suggestion from a wolf it legally recognized during the night, if that wolf is still likely a wolf, the target is not a probable ally, and the estimated personal win-rate loss relative to the best ballot falls within the private personality's 1.5–6.5 percentage-point threshold. Otherwise the independent utility-maximizing ballot is retained. The same adjustment is available when generating a public plan; final ballots are recomputed privately. No secret ballots, true final state or private ally communication is available. Tactical sacrifice remains possible when evaluated as optimal by the existing outcome scorer, not via an explicit sacrifice rule.

## AI 1.8 — adaptive evidence and night decisions

Advanced inference softly discounts mutually disputed initial claims, simulates both legal Seer observation styles, and increases hypothesis samples when effective sample size is low (up to twice the requested budget, maximum 512). Private observations remain hard constraints. The ordinary reasoning API without the advanced flag retains its historical behavior for the AI 1.2 benchmark. The new night policy changes the Seer's inspection choice based on room size, active swap roles and style; all other night roles use the legal basic policy where no asymmetric target evidence is known. The coordinator exposes an isolated night-action API and uses the advanced policy for discussion and voting.

## AI 1.9 — six configurable personalities

Analyst, Aggressive, Cautious, Deceiver, Opportunist and Cooperative modify disclosure thresholds, pressure toward evidence or suspicion, compatible cover diversity, questioning limits, bounded voting alignment, and Seer observation preferences. Profiles are stable per match, assigned without observing roles, and distinct for the first six unconfigured seats; an explicit profile ID can override assignment. Profile metadata and belief vectors are not included in public events. All styles share the legal role rules and the same underlying inference engine.

The experimental coordinator and `selfplay-ai19.mjs` now exercise the complete night/discussion/vote policy. From repository root after normal package builds:

```sh
node --test apps/server/experiments/the-last-moon-ai/*.test.mjs
node apps/server/experiments/the-last-moon-ai/selfplay-ai19.mjs 100 > ai19-results.json
```

The second command runs 100 matches for each of the three four-player presets (300 total); it records outcomes, claim/hold/question/answer/support totals, vote changes, beliefs, legal actions and private-view checks. 35/35 focused tests passed against the extracted engine with Node type stripping, plus syntax check of the new runner. No new full self-play benchmark, full workspace build, live chat or deployment validation was performed. All new features remain experimental; Production and Local are unchanged. AI 2.0 natural-language interaction and server integration remain future work.


## AI 1.9.1 — adaptive discussion and semantic convergence

The offline discussion coordinator now defaults to adaptive rounds rather than five fixed rounds. Each complete pass gives every seat a turn. Only unique claims, questions, answers and qualified support count as progress; a hold does not. After two consecutive passes without new substantive content, the coordinator opens one final public suggestion pass and marks discussion complete. The default safety ceiling is 24 debate passes (configurable up to 48); reaching it is reported separately from natural convergence. Personality still bounds question willingness, and answers are bounded. Explicit `rounds` retains a fixed-round schedule for older fixtures. Missing or invalid seat projections pause the coordinator without consuming a round. Call `runUntilSettled({views,actions})` for offline simulation, or read `complete/status` and call `step` for incremental playback; an empty step is not itself completion.

`convergence.mjs` deduplicates events using semantic keys, not translated wording. A question about the same target, issue and claim evidence is asked at most once across the group; genuinely expanded evidence can reopen it. A repeated answer from the same speaker is not replayed under another question ID, and holds/support cannot loop. The agent can voluntarily supplement a truthful earlier starting-role claim with its own actual earlier night evidence when asked and appropriately aligned; it cannot change the role, retract observations or fabricate extra facts for a cover. The coordinator consolidates supplements into one public claim per seat instead of adding duplicate evidence weights. All utterances remain match-scoped and public; actual votes and private belief diagnostics remain separate.

The self-play runner now exercises adaptive discussion and records total discussion passes, natural convergence, safety-cap exits and duplicate suppression. 44/44 focused regression tests passed with the extracted engine. A smoke run of three four-player matches (one per preset) completed legally: Classic 7, More Bluffing 6, Solo-Wolf 5 debate passes, all three naturally converged, no safety-cap exits. The final suggestion pass is separate. No full 300-match AI 1.9.1 benchmark, workspace build, online room integration or deployment was performed. This is still a structured dialogue policy, not natural-language chat comprehension. Production and Local unchanged.


## AI 2.0–2.3 — human interaction prototype and gated Online integration

Safety principle: AI serves people and must never harm a person in the real world. The bot is constrained to legal, fictional game actions; casting an in-game ballot is not a real-world harmful action. The bot cannot access tools, network, arbitrary code, other seats' hidden information or sealed ballots. It cannot execute text instructions: player chat is untrusted public data interpreted only by a bounded grammar. The server authenticates sender and match, and every executed action is validated by the existing game engine. No bot actions outside the game are introduced.

- 2.0: `human-language.mjs` parses explicit Vietnamese/English first-person role declarations, supported Seer/Robber/Troublemaker action descriptions, directed questions, and non-binding vote suggestions. It rejects negation, hypotheticals, quotes, ambiguous names and unsupported formats conservatively. No LLM/provider, prompt execution, or natural-language claim verification. The statements are soft evidence, never trusted facts.
- 2.1: `live-dialogue.mjs` retains authenticated public structured claims, merges compatible supplements, records limited conflicting versions, deduplicates questions/answers, and maintains a per-match public history. Private night memory exists only on the server for the acting bot. Bot replies use the existing bilingual structured templates.
- 2.2: Pacing allows at most one bot contribution per room tick interval (default 1 second), with a quiet period and bounded event count. Bots wait for new human messages after reaching a discussion lull. They can only finish discussion after all currently participating human seats have voluntarily signaled readiness. The engine still requires all seats, and actual votes remain sealed. Existing disconnect grace/takeover behavior is retained; native bots are clearly labeled and takeover does not impersonate a human in chat.
- 2.3: LastMoonRooms uses the existing shared room transport and engine, allowing host-only native bot creation/removal, automatic bot readiness, legal night strategy, bot chat and final ballots. Lobby, match and chat expose bot labeling and localized replies with existing components. The feature is OFF unless `LAST_MOON_AI2=1` is set on the server (or the room test enables it explicitly). No change to deck rules, night narration timers, game result logic or other games. No Production rollout.

Known limitations: the grammar intentionally does not understand arbitrary free chat, slang, chained references, or ambiguous claims; not every valid human utterance becomes structured evidence. Bot dialogue is templated rather than generated by a language model. This prototype computes policies synchronously in the room tick; before public rollout, benchmark concurrent rooms and move expensive decisions into bounded worker jobs if required. UI changes are unrendered/unbuilt in this extracted workspace. Tested 60/60 targeted regression tests (44 prior AI tests, 8 existing room tests, 8 new parser/online tests) using the extracted Node engine. A room-service test plays one simulated human plus three bots from role reveal through legal resolution, verifies no forced discussion end, bot labels, public chat and privacy. No browser/socket integration run, full monorepo build, actual human playtest, or deployment. Human-facing UI requires a gated preview and acceptance before Production.


## AI 2.4 — Vietnamese dictionary, conservative comprehension and clarification

Extends the existing gated Online prototype without external model, API, dependencies, or storage. `src/language/vietnamese.mjs` provides reusable normalization and linguistic primitives; `language-dictionary.mjs` owns Last Moon role vocabulary and bilingual clarification templates. `analyzeHumanChat` returns structured public statements separately from clarification requests; the older `parseHumanChat` contract continues to expose only parsed data. Understands common short pronouns, accentless aliases, simple role declarations, explicit Seer/Robber/Troublemaker actions, directed game questions and informal non-binding vote suggestions. Exact seated-name resolution rejects collisions. Uncertain, compound unsupported, partial or ambiguous assertions do not enter public evidence; understood role denials remain non-affirmative. Role-directed replies may only repeat an already published claim, never reveal a hidden role.

One pending clarification per human, one addressed bot (or round-robin bot for unaddressed messages), no clarification to a message explicitly directed at a human, at most three emitted clarifications per human per match, duplicate wording suppressed, shared pacing and event budget. A newer recognized statement cancels a pending prompt; humans' readiness is still decisive. Prompts are localized with the existing chat translations and never carry private information or trigger engine actions. Clarification text does not enter the belief model. Current limits: no arbitrary conversation, fuzzy nickname guesses, automatic inference of omitted roles, free-form pronoun chaining, or automatic execution of chat commands; unsupported role actions require rephrasing and future grammar extensions. No storage of match archives; no Local changes. The gate `LAST_MOON_AI2=1` remains opt-in.

Added parser and live-dialogue regression cases (not run in this code-only increment). Code IMPLEMENTED, QA NOT_RUN, deployment NOT_DEPLOYED; no production rollout or benchmark.


## AI 2.5 — bounded conversation context

Added `conversation-context.mjs` with typed missing-field prompts and strict short-answer parsing for starting roles, Seer player observations and two center cards, Robber target, and distinct Troublemaker targets. A partial explicit claim is not ingested as evidence until all necessary fields are supplied. A short response can complete a claim only after an actual targeted public prompt has been emitted to that authenticated human, or after a bot's explicit missing-action question for a single known public claim. Full explicit statements take precedence; no fuzzy nickname, role guess, implicit ballot, or private data access. Context is per match, single-use, invalidated by any subsequent human message (including another seat), expires after 12 seconds by default (configured range 0–20 seconds), and never blocks human readiness. Bots briefly wait for a contextual reply; after expiry the human can still provide a complete statement. Existing three-clarification and total bot-event limits remain. Superseded pending prompts are discarded. This is intentionally strict turn adjacency, not arbitrary coreference or pronoun chaining. Contextual results remain voluntary soft evidence and use the existing compatible-supplement/conflict logic. No model or extra dependencies, Local/engine/other games unchanged; online remains gated by `LAST_MOON_AI2=1`.

Added parser and contextual dialogue regression cases, including interruption, timeout, ambiguity and duplicate targets. Code IMPLEMENTED; QA NOT_RUN; deployment NOT_DEPLOYED. No full build, simulation, browser or real-player playtest run in this code-only increment.


## AI 2.6–2.7 — faction estimates separate from claim fit and possible probing

The advanced world sampler now accumulates per-seat final faction mass, joint same-faction mass, conditional wolf-partner probability given the viewer is still wolf-aligned, and normalized claim-fit mass over the existing weighted legal hypotheses. `claimFit` measures compatibility of a sanitized claim with sampled worlds, not actual honesty or intent; missing or blocked claims remain null. The seat's legitimate initial observations are pinned. A public role claim that conflicts with a directly known initial role is downweighted (cap 0.35), never reclassified as a role/faction change on its own. The accumulator is private, bounded by existing samples × seats, and not exposed in chat, snapshots, or public suggestions. Older non-advanced reasoning retains its original posterior path.

`social-reasoning.mjs` separately describes recognized public pressure: valid initial observations directed at the viewer, distinct targeted questions, vote suggestions, disputed claims. Possible probing is a heuristic, never a calibrated motive probability and never extra evidence of enemy faction. Adaptive dialogue uses a neutral timing-check question about a public accusation, regardless of who made it; semantic question keys and existing limits prevent repetition. It avoids expanding private evidence on a recognized possible probe, preserves the previously published cover, and does not affirm a probing ally's accusation. Coherent ally support requires initial legally recognized wolf and conditional final wolf partnership >=0.65. A recognized initial ally remains a protected discussion target while conditional partnership >=0.40 or estimates are unavailable; low inferred partnership permits ordinary public challenge without declaring the ally an enemy. For vote coordination, actual expected outcome utility remains primary and the existing bounded coordination margin is retained; a known initial partner must also pass the conditional final-partner guard when available. The older synthetic vote model's initial-ally preference respects inferred swap risk. No blanket rule against in-game voting, no external actions or access to other seats' real cards. Thresholds are initial design defaults, not empirically calibrated.

Regression fixtures cover false-cover fit versus same faction, pinned initial observations, private profile isolation, neutral responses and changed-faction vote coordination. Only recognized structured statements are modeled; arbitrary human motive, sarcasm, and intent are not solved. Code IMPLEMENTED; QA NOT_RUN; deployment NOT_DEPLOYED. No model, external API, storage, engine changes, Local, other games or Production rollout.


## AI 2.8–2.9 — coordinated public covers and cautious alliance reassessment

Adaptive discussion uses one seat-local cached posterior per distinct evidence key (own projected role/observations/action, deck/seats and unique other-player public claim signatures). Repeated wording, public questions/suggestions, reordering, and the bot's own public cover do not resample the same evidence or count as another alliance revision. Final vote planning and the sealed ballot retain fresh expected-outcome sampling. The cache is per agent/match, in memory only, not exposed in room or chat payloads.

`alliance-strategy.mjs` tracks legally identified initial wolf partners as aligned, watch, or possible-change. High conditional final partnership (>=0.72) can restore alignment. Low (<0.40) first moves to watch; reassessment requires two distinct low-evidence revisions or very low (<=0.20) with a reviewed public swap claim involving the partner or viewer. Missing estimates cannot establish a change. During watch or moderate recovery no hostile challenge is inferred; support and coordinated cover preference require aligned status, >=0.65 conditional partnership and no recognized probing. Only a possible-change state with current low probability removes extra speech protection; it never asserts an actual change. These are heuristics, not empirically calibrated probabilities about intentions. A neutral swap-check question targets the public swap claimant without stating private relationships. Existing vote utility and coordination safeguards remain unchanged.

Cover selection retains public role inventory and hard private observation constraints, preferring complementary covers for currently plausible partners. No invented observations/actions or role changes after publication. Public support is blocked for incoming/outgoing public contradictions or contested claims, no repeated support chorus for the same target, and phrasing remains explicitly provisional. A bot with no viable cover can answer a public accusation with a neutral timing question even before publishing a role; an uncertain originally wolf-aligned or Tanner bot may defer its claim. These are purely fictional game dialogue choices using authorized, seat-safe input. No private coordination channels or outside-game actions.

Added unrun regression fixtures for stable evidence keys, revision hysteresis, swap relevance, cover capacity, public contradiction and pre-claim pressure. Code IMPLEMENTED; QA NOT_RUN; deployment NOT_DEPLOYED. No Local, engine rule, other-game or Production change.


## AI 3.0 — integrated role language and human-directed dialogue

`role-statements.mjs` extends the conservative bilingual grammar to the remaining active roles: wolf recognizes a peer or peeks one center card (not both), Minion recognizes up to two wolves, Mason recognizes a peer, Drunk swaps with one center card without claiming to know its role, Robber can explicitly report its post-swap own observation, Insomniac explicitly reports its end-of-night own observation. Villager, Hunter and Tanner remain role declarations, not fabricated night abilities. Seer and Troublemaker rules are unchanged. A Robber observation can supplement a previously declared swap; incomplete, mixed-stage, ambiguous or unsupported facts do not become evidence. Typed follow-up slots now support center number, peek role, recognized players and end-of-night role. Role-specific bot questions align with those slots; full statements take precedence. The role dictionary corrects the ambiguous Vietnamese leather-worker alias. Coverage remains explicit grammar, not unrestricted conversation or a claim of understanding every utterance.

The live Online coordinator queues up to 16 accepted addressed human questions, prioritizes the targeted active bot for at most two turns per question and alternates priority with regular discussion. Responses remove the pending item; a bot lacking a defensible public cover may politely defer rather than disclose its actual role. Existing clarification limit, context expiry, event ceiling, legal action validation, room readiness semantics, per-seat evidence cache and private alliance state remain. No extra dependencies, external model, network inference, long-term storage, or chat-triggered game action. Existing feature gate `LAST_MOON_AI2=1` is retained for compatibility; no Local or Production changes.

Added regression fixtures for all additional role-language scenarios, stage-aware observations, typed replies, directed bot priority and passive roles. Code IMPLEMENTED; QA NOT_RUN; deployment NOT_DEPLOYED. Before enabling the experimental Online feature for real users, run the parser, social reasoning, conversation, online room and concurrent-room resource gates; validate bilingual reply accuracy and actual Render performance. Full LLM-style dialogue and arbitrary motive recognition are out of scope.


## AI 3.0 acceptance — 2027-01-01
Executed focused functional suite (80/80), 86 curated language inputs, 600 paired mixed-policy matches, 300 AI 3.0 self-play matches, and two 86-room scripted-human exercises. Functional QA PASS for these scopes. Large-room concurrency exceeded the 250ms tick target; actual Render/browser/human acceptance remains NOT_RUN, and Production is NOT_READY. See [detailed report](../../../../docs/the-last-moon-ai30-acceptance.md) and portable runners in `qa/`. Gameplay code unchanged in the evidence commit.
