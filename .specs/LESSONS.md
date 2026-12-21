# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Specify/Design)

Corroborated across multiple features. Safe to apply as guidance.

### L-010 - State the exact on-screen text of every message and countdown a criterion adds, or tests pin a wording the spec never chose
- signal: `spec_precision_gap` · recurrence: 2 feature(s) · scope: `game` · harmful: 0
- features: stages, characters
- evidence: STG-19, STG-22 (validation.md G1, G2) (game) (+1 more)
- last seen: 2026-10-18T11:47:40Z

### L-039 - Give every spec edge case its own test in the feature diff, even when existing behavior is expected to satisfy it
- signal: `ac_gap` · recurrence: 2 feature(s) · scope: `tests` · harmful: 0
- features: account-reset, blue-green-deploy
- evidence: spec.md edge case farm after reset; validation.md Edge cases (indirect via FarmServiceTest.kt:101) (tests) (+1 more)
- last seen: 2026-10-28T09:23:26Z

### L-098 - When an AC lists several triggers for one outcome, give each trigger its own test; a shared code path covered by another trigger is not evidence for the rest.
- signal: `ac_gap` · recurrence: 2 feature(s) · scope: `game/adapters` · harmful: 0
- features: boss-replay-chapters, hero-team
- evidence: validation.md round 2 G3 (P1-Choose AC 14, HeroUi.js:725) (game/adapters) (+1 more)
- last seen: 2026-11-19T16:52:18Z

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-067 - Assert the colour and the share of every CSS gradient that encodes a value, through computed style, not only the rule that declares it
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `css` · harmful: 0
- features: ui-redesign
- evidence: validation.md sensor M01-M02: game/public/style.css:680 timer ring colour and share (css)
- last seen: 2026-11-13T18:12:54Z

### L-068 - Assert every token-driven background layer of a shared recipe, one case per token, not only the first token that the tests happen to set
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `css-tokens` · harmful: 0
- features: ui-redesign
- evidence: validation.md sensor M03: game/public/style.css:77 wood texture layer of the frame recipe (css-tokens)
- last seen: 2026-11-13T18:12:55Z

### L-069 - Test a keyboard shortcut against every blocking overlay its handler checks, one case per overlay, not only the most common one
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `game-input` · harmful: 0
- features: ui-redesign
- evidence: validation.md sensor M14: game/src/adapters/phaser/ClickerGame.js:341 reset dialog guard of the shortcut (game-input)
- last seen: 2026-11-13T18:12:55Z

### L-070 - Cover every element type that a text-entry guard names with its own test case, not only the input element
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `game-input` · harmful: 0
- features: ui-redesign
- evidence: validation.md sensor M15: game/src/adapters/phaser/ClickerGame.js:87 isTextField selector list (game-input)
- last seen: 2026-11-13T18:12:55Z

### L-071 - Test that an open panel closes when its enabling state changes while it is open, not only that it stays closed when the state starts off
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `game-ui` · harmful: 0
- features: ui-redesign
- evidence: validation.md sensor M16: game/src/adapters/phaser/ClickerGame.js:288 close-on-lock branch; UIR-19 AC17 (game-ui)
- last seen: 2026-11-13T18:12:55Z

### L-072 - Assert every row of a contrast table against the rendered colours of its own selector, not a sample of the rows
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `css-contrast` · harmful: 0
- features: ui-redesign
- evidence: validation.md UIR-03 AC14: design.md Contrast rows 10, 13 and 14 have no colour pin (css-contrast)
- last seen: 2026-11-13T18:12:55Z

### L-073 - Test a centred element as the distance between its centre and the container centre with a stated pixel tolerance, never as an overlap check
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `geometry` · harmful: 0
- features: ui-redesign
- evidence: validation.md UIR-08 AC6: centred chip criterion has no tolerance and no test (geometry)
- last seen: 2026-11-13T18:12:56Z

### L-074 - Assert each control a criterion names in a list, not one representative, because a shared rule does not prove the per-control overrides
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `css-recipes` · harmful: 0
- features: ui-redesign
- evidence: validation.md UIR-02 AC7 to AC10: only Fechar, Login and Fundir asserted of the named button lists (css-recipes)
- last seen: 2026-11-13T18:12:56Z

### L-075 - Assert the border style keyword with the width and colour of every bordered recipe element, because a dashed border passes a colour-only check
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `css-recipes` · harmful: 0
- features: ui-redesign
- evidence: validation.md round 2 N10 and N11 (game/public/style.css:214, :73) (css-recipes)
- last seen: 2026-11-13T21:30:58Z

### L-076 - Test a text-entry guard against every HTML form of the element the spec names, such as an empty or plaintext-only contenteditable, not only the attribute value the spec example uses
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `game-input` · harmful: 0
- features: ui-redesign
- evidence: validation.md round 2 G1 (game/src/adapters/phaser/ClickerGame.js:87) (game-input)
- last seen: 2026-11-13T21:30:58Z

### L-077 - Before a hover or press criterion names an element, check that the element takes a pointer, because a non-interactive text line cannot meet it
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spec` · harmful: 0
- features: ui-redesign
- evidence: validation.md round 2 gap 6 (game/src/adapters/phaser/MainMenu.js:57) (spec)
- last seen: 2026-11-13T21:30:58Z

### L-078 - Assert every row that a data migration rewrites, not a sample, because one unasserted row can change by one digit and ship unseen
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `migrations` · harmful: 0
- features: campaign-chapters
- evidence: M11 backend/src/main/resources/db/migration/V9__coin_drop_rebalance.sql:29 (validation.md sensor) (migrations)
- last seen: 2026-11-14T05:51:11Z

### L-079 - Pin each cap with an input past the cap, because a cap the test data never reaches cannot be told apart from no cap
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `domain-rules` · harmful: 0
- features: campaign-chapters
- evidence: M4 backend/src/main/kotlin/br/com/woodriver/infinity_grove_ws/domain/Chapter.kt:185-186 (validation.md sensor) (domain-rules)
- last seen: 2026-11-14T05:51:11Z

### L-080 - Pin the rollback obligation of an expand migration by running the previous release's start and read path against the migrated database, not only the column types
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `migrations` · harmful: 0
- features: campaign-chapters
- evidence: CHAP-08 AC 5 (validation.md gap 1) (migrations)
- last seen: 2026-11-14T05:51:11Z

### L-081 - Assert every row of a spec table with its own assertion, because sampling a few rows does not meet a criterion that says every number is tested
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `domain-rules` · harmful: 0
- features: campaign-chapters
- evidence: CHAP-04 AC 1 and 2 with the Chapter Table success criterion (validation.md gap 3) (domain-rules)
- last seen: 2026-11-14T05:51:13Z

### L-082 - Write acceptance criteria only over surfaces the feature's own code ships, and move cross-feature surfaces to the owning feature's spec
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spec` · harmful: 0
- features: campaign-chapters
- evidence: CHAP-07 AC 1 team damage texts (validation.md gap 4) (spec)
- last seen: 2026-11-14T05:51:13Z

### L-083 - Assert every field a criterion names, including nested definition fields, because a response that drops one still passes the status check
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `api` · harmful: 0
- features: campaign-chapters
- evidence: CHAP-01 AC 5 backend/src/test/kotlin/br/com/woodriver/infinity_grove_ws/adapter/web/ProgressControllerIT.kt:210 (validation.md gap 8) (api)
- last seen: 2026-11-14T05:51:13Z

### L-084 - Give each player-visible acceptance criterion its own e2e assertion, because a unit test of a formatter does not show the player the value
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `e2e` · harmful: 0
- features: campaign-chapters
- evidence: CHAP-08 AC 3 (validation.md gap 5) (e2e)
- last seen: 2026-11-14T05:51:13Z

### L-085 - Pin every stage of a per-stage formula with its own assertion, not only the first and last stage
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: campaign-chapters
- evidence: validation.md sensor N7 and N8 (ChapterTest.kt:305-365) (tests)
- last seen: 2026-11-14T07:27:40Z

### L-086 - Assert a spec text in every state the spec names, not only in the first state that shows it
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `game` · harmful: 0
- features: campaign-chapters
- evidence: validation.md gap 2 (ClickerGame.test.js:4611) (game)
- last seen: 2026-11-14T07:27:40Z

### L-087 - Pin every stage of each chapter range the spec keeps unchanged, not only the stages a table lists
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: campaign-chapters
- evidence: backend/src/test/kotlin/br/com/woodriver/infinity_grove_ws/domain/ChapterTest.kt:397-399 (mutant F4, Chapter.kt:161) (tests)
- last seen: 2026-11-14T11:27:17Z

### L-088 - Write the per-stage enemy formula into the acceptance criterion when a rule says keep the existing rotation, so tests pin a spec value
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spec` · harmful: 0
- features: campaign-chapters
- evidence: backend/src/test/kotlin/br/com/woodriver/infinity_grove_ws/domain/ChapterTest.kt:388-391 (spec)
- last seen: 2026-11-14T11:27:17Z

### L-089 - Pin the computed font weight of each styled tier in the browser test, not only its class and colour
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `css` · harmful: 0
- features: hero-ascension
- evidence: validation.md M9 game/public/style.css:2802 (css)
- last seen: 2026-11-15T16:44:34Z

### L-090 - Assert the computed background of every styled variant (each level and tier) in the browser test, not only one variant
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `css` · harmful: 0
- features: hero-ascension
- evidence: validation.md M10 game/public/style.css:2819 (css)
- last seen: 2026-11-15T16:44:38Z

### L-091 - Assert the damage the spec names as the monster health change, not only the rounded display text
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `game` · harmful: 0
- features: hero-ascension
- evidence: game/src/adapters/phaser/ClickerGame.test.js:4849 (game)
- last seen: 2026-11-15T16:44:44Z

### L-092 - Assert the value a timeout reaches at its call site, not only the exported constant that names it
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `deploy` · harmful: 0
- features: supabase-postgres
- evidence: C5 deploy/cloudrun/cloudRunRelease.mjs:37 (deploy)
- last seen: 2026-11-16T18:46:27Z

### L-093 - Assert the command each workflow job runs, not only its conditions, needs and environment
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `ci` · harmful: 0
- features: supabase-postgres
- evidence: W1 .github/workflows/deploy.yml:150 (ci)
- last seen: 2026-11-16T18:46:27Z

### L-094 - Test a numeric threshold at the boundary value itself, not only with a value far past it
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: supabase-postgres
- evidence: D1 deploy/db/copyToSupabase.mjs:93; D2 deploy/db/copyToSupabase.mjs:82 (tests)
- last seen: 2026-11-16T18:46:28Z

### L-095 - When one boundary value gates several checks, test every gated check at that boundary, not only the first one
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: supabase-postgres
- evidence: D9 deploy/db/copyToSupabase.mjs:89 (tests)
- last seen: 2026-11-16T19:37:06Z

### L-096 - When a screen disables controls while a request is pending, specify and test what closing and reopening the screen does to that pending request
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `game/ui-async` · harmful: 0
- features: boss-replay-chapters
- evidence: game/src/adapters/phaser/HeroUi.js:726 (validation.md F1) (game/ui-async)
- last seen: 2026-11-17T11:44:39Z

### L-097 - When a guard reads a field that the same method overwrites right after (the screen being left, the previous state), test a transition where the old and new values differ; a same-value transition cannot tell the call order apart.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `game/adapters` · harmful: 0
- features: boss-replay-chapters
- evidence: validation.md round 2 S9 (HeroUi.js:156) (game/adapters)
- last seen: 2026-11-17T13:08:29Z

### L-099 - When the spec promises an e2e scenario for every player-visible edge case, the e2e task lists each visible edge case or the spec records which ones stay unit-only.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `tasks` · harmful: 0
- features: boss-replay-chapters
- evidence: validation.md round 2 G2 (TD-009 EC3, EC4) (tasks)
- last seen: 2026-11-17T13:08:29Z

### L-100 - Test a higher-than-before rule with a starting value already at or above the threshold, so the comparison with the old value decides the outcome
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `game` · harmful: 0
- features: hero-bag-cards
- evidence: validation.md G3, G9 (BAG-36, game/src/domain/heroes/bagCards.js raisedSkills) (game)
- last seen: 2026-11-18T15:34:05Z

### L-101 - Assert the exact CSS value an acceptance criterion names, not only a looser geometric consequence of it
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `game-e2e` · harmful: 0
- features: hero-bag-cards
- evidence: validation.md C5 (BAG-01, game/e2e/heroBagCards.spec.js:380) (game-e2e)
- last seen: 2026-11-18T15:34:05Z

### L-102 - Give every player-visible acceptance criterion an e2e assertion, even when it only keeps behaviour that predates the feature
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `game-e2e` · harmful: 0
- features: hero-bag-cards
- evidence: validation.md BAG-39 (no e2e asserts bag-badge) (game-e2e)
- last seen: 2026-11-18T15:34:05Z

### L-103 - When a criterion names several controls or positions, assert each one, not only the first
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: hero-bag-cards
- evidence: validation.md BAG-18 (hero-close not asserted), BAG-04 (badge centring) (tests)
- last seen: 2026-11-18T15:34:05Z

### L-104 - Detect a Phaser scene that is still loading its assets by the objects its init() draws, not by scene.isActive, which stays false until preload completes
- signal: `spec_deviation` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: game-version
- evidence: game/e2e/gameVersion.spec.js:99-100 (tasks.md:375 waitForScene Preloader) (tests)
- last seen: 2026-11-18T21:45:48Z

### L-105 - When an effect must apply to every strike kind, pin it with one test per strike kind, the forced-critical aimed shot included.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `game/domain/skills` · harmful: 0
- features: unified-damage
- evidence: M19, M20 (game/src/domain/skills/skillDamage.js:19) (game/domain/skills)
- last seen: 2026-11-19T06:20:45Z

### L-106 - Normalize a tolerant payload field once at the boundary; a second fallback read behind the normalizer is dead code no test can pin.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `game` · harmful: 0
- features: unified-damage
- evidence: M10 (game/src/adapters/phaser/ClickerGame.js:787) (game)
- last seen: 2026-11-19T06:20:45Z

### L-107 - Write grep-based success criteria that exclude comment lines or name every comment allowed to match.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `specs` · harmful: 0
- features: unified-damage
- evidence: spec.md Success Criteria 2 (campaign.js:9, damage.js:10) (specs)
- last seen: 2026-11-19T06:20:45Z

### L-108 - When a spec gives an end-instant rule for one strike kind, state it for every strike kind that can land at that instant, delayed casts included.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `game/src/domain/skills` · harmful: 0
- features: unified-damage
- evidence: spec.md:283 (end-second rule names ticks only; skillCombat.test.js:617 aimed shot at Prisão's end second) (game/src/domain/skills)
- last seen: 2026-11-19T06:35:49Z

### L-109 - Pin a same-frame ordering rule with a test where the effect ends in the frame the hit lands, because any other timing passes in either order
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `game/adapters` · harmful: 0
- features: hero-team
- evidence: validation.md G24 (ClickerGame.js:940 frame order) (game/adapters)
- last seen: 2026-11-19T16:52:18Z

### L-110 - Compute every worked example with every rule the spec applies to its actors, the actor's own passive included
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spec` · harmful: 0
- features: hero-team
- evidence: spec.md:109 E3 (Allies fight AC 4) (spec)
- last seen: 2026-11-19T16:52:18Z

### L-111 - Stop the scene clock or wait for timed re-renders to finish before an e2e test measures a DOM node that a timer re-renders
- signal: `gate_fail` · recurrence: 1 feature(s) · scope: `game-e2e` · harmful: 0
- features: hero-team
- evidence: game/e2e/heroTeam.spec.js:347 (game-e2e)
- last seen: 2026-11-19T16:52:18Z

### L-112 - Read a state the live loop keeps changing (a monster the allies kill again a second after it respawns) with the loop asleep and stepped by hand, not with a real-time poll
- signal: `gate_fail` · recurrence: 1 feature(s) · scope: `game-e2e` · harmful: 0
- features: hero-team
- evidence: game/e2e/heroTeamCombat.spec.js:340 (game-e2e)
- last seen: 2026-11-19T17:33:58Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
