# Late Game Rebalance Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. This project has no Verifier: the `ui-artist` review (T8) and the `test-engineer` author check (T12) close Execute (`CLAUDE.md` § Agent team). Mutants are off: no task writes or runs any.

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Spec**: `.specs/features/late-game-rebalance/spec.md`
**Design**: `.specs/features/late-game-rebalance/design.md`
**Status**: Approved by the owner on 2026-12-23, every question on its default. If an answer later differs from the default, the product owner revises first: Q1 -> T3; Q2, Q3, Q4 -> T5, T9, T11; Q6 -> T1, T2, T9; Q7 -> T7, T11; Q9 -> a new migration task; Q11 -> T6, T10.

Rules for every task:

- Paths are from the repository root `C:/Users/Internal.IT/Developer/infinity-grove-phaser`. Backend test paths are shortened: `BT/` = `backend/src/test/kotlin/br/com/woodriver/infinity_grove_ws/`.
- Before reading code, run `graphify query "<question>"`; read raw files only for the lines the graph or this file located. After changing code, run `graphify update .`.
- Line numbers drift: locate an edit by the quoted text or the test name when the line moved.
- **Branch.** Every task works on `ci/late-game-rebalance`. T1 creates it: `git fetch origin && git switch -c ci/late-game-rebalance origin/main`. Every later task starts with `git switch ci/late-game-rebalance && git pull --rebase origin ci/late-game-rebalance`. Push right after each commit: `git push origin HEAD:ci/late-game-rebalance`. No task pushes to `main`; T13 merges.
- One task = one commit with the message under **Commit**, checked with `py -3 .claude/skills/tlc-spec-driven/scripts/check_commit.py --message "<msg>"`, ending with the line `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. Add files by path, never `git add -A` or `git add .`: the working tree holds the owner's files and `graphify-out/`, which no task stages.
- Mark the task `[x]` in this file in the same commit and set its rows in `spec.md` § Requirement Traceability to `Implementing`.
- **Re-pinning.** Change an existing test only where the task lists it, only to the value given. If a test that is not listed fails, stop and report it, with one exception: a test that fails only because a hit with a disadvantaged element now deals 0.3 where it dealt 0.5 may be re-pinned to the new product; name it in the commit body.
- The full backend suite, every `*IT` test and the full e2e suite run only in CI: push, then call `node scripts/ci-wait.mjs ci/late-game-rebalance` once in the foreground with `timeout: 600000` (call again only if the Bash call times out). Locally run at most one Playwright file at a time.
- Between T3 and T11 the `e2e` job of CI is red on the tests T9 and T10 re-pin; that is expected. T12 needs every job green.
- Game style: 4-space indent, braces on their own line for functions with a body, `//  ` comments with two spaces, imports pointing inward only (AD-003). Player text in Portuguese exactly as spec § Player-Facing Texts; files stay UTF-8. The game targets PC only.

---

## Test Coverage Matrix

> Guidelines found: `CLAUDE.md` (unit + Playwright e2e for every player-visible behaviour, heavy suites only in CI), `.claude/agents/test-engineer.md` (author check), `game/vitest.config.js`, `game/playwright.config.js`. No coverage thresholds; strong defaults apply.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Backend domain (`Chapter.kt`) | unit | Every number of the Chapter Table | `BT/domain/ChapterTest.kt` | `cd backend && ./gradlew ktlintCheck test --tests "*ChapterTest"` |
| Backend migration (`V22`) | integration | LGR-05 AC 4 to 7 | `BT/adapter/repository/LateGameRebalanceMigrationIT.kt` and the ITs of T2 | CI |
| Game domain | unit | LGR-01, LGR-03, `resistanceOf` | `game/src/domain/**/*.test.js` | `cd game && npm test` |
| Game scene and views | unit | LGR-02, LGR-03, LGR-06, LGR-07 | `game/src/adapters/phaser/**/*.test.js` | `cd game && npm test` |
| Player-visible behaviour | e2e | Every AC of LGR-01 to LGR-03, LGR-06, LGR-07 in Chrome | `game/e2e/lateGameRebalance.spec.js` and the files of T9 and T10 | `cd game && npx playwright test e2e/<file>` |
| UI review | none | Reviewed by the `ui-artist` | `game/ui-review/lateGameRebalance.shots.js` | `cd game && npm run ui:shots -- lateGameRebalance` |

## Gate Check Commands

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Backend quick | T1 | `cd backend && ./gradlew ktlintCheck test --tests "*ChapterTest"` |
| Game quick | T3 to T7 | `cd game && npm test && npm run build` |
| E2E file | T9 to T11 | `cd game && npm test && npx playwright test e2e/<one file>` (each file of the task in turn) |
| CI | T2, T12, T13 | `node scripts/ci-wait.mjs ci/late-game-rebalance` (foreground, `timeout: 600000`) |

---

## Execution Plan

### Phase 1: Backend (kotlin-backend-dev)

```
T1 → T2
```

### Phase 2: Game (game-dev)

```
T3 → T4 → T5 → T6 → T7
```

### Phase 3: UI review (ui-artist)

```
T8 → T8a
```

### Phase 4: Browser tests and author check (test-engineer)

```
T9 → T10 → T11 → T12
```

### Phase 5: Release (gitops)

```
T13
```

---

## Task Breakdown

### Phase 1: Backend

#### T1: Seed the new chapter table [x]

**Owner**: kotlin-backend-dev
**Goal**: `ChapterDefinition.of` seeds the health of the spec Chapter Table (LGR-04 AC 1 to 3).
**Where**: `backend/src/main/kotlin/br/com/woodriver/infinity_grove_ws/domain/Chapter.kt`
**Files**:
- Also changes: `BT/domain/ChapterTest.kt`
- Read first: spec § Chapter Table; `Chapter.kt:125-178` (constants and tables), `:327-385` (`of`); `ChapterTest.kt:93-120`, `:140-210`, `:298-370`, `:500-550`, `:638-647`
**Depends on**: None
**Requirement**: LGR-04

**Contract** (`Chapter.kt`, companion object):

- Replace `private const val MINIBOSS_HEALTH_FACTOR = 3` with:
  ```kotlin
  /** Miniboss health in phase monsters of its stage, chapters 1 to 15 (spec late-game-rebalance, Chapter Table). */
  private val MINIBOSS_HEALTH_FACTORS: List<Int> = listOf(3, 3, 3, 3, 3, 5, 5, 8, 10, 16, 11, 18, 28, 42, 48)
  ```
- `PHASE_HEALTH`: replace the lists of these chapters; chapters 3 to 10 do not change:
  - 1: `listOf(40L, 53L, 71L, 94L, 125L, 166L, 221L, 294L, 392L, 521L)`
  - 2: `listOf(260L, 304L, 356L, 416L, 487L, 570L, 667L, 780L, 913L, 1068L)`
  - 11: `listOf(138000L, 143520L, 149261L, 155231L, 161440L, 167898L, 174614L, 181599L, 188863L, 196417L)`
  - 12: `listOf(165000L, 171600L, 178464L, 185603L, 193027L, 200748L, 208778L, 217129L, 225814L, 234846L)`
  - 13: `listOf(198000L, 205920L, 214157L, 222723L, 231632L, 240897L, 250533L, 260554L, 270977L, 281816L)`
  - 14: `listOf(257000L, 267280L, 277971L, 289090L, 300654L, 312680L, 325187L, 338194L, 351722L, 365791L)`
  - 15: `listOf(337000L, 350480L, 364499L, 379079L, 394242L, 410012L, 426413L, 443469L, 461208L, 479656L)`
- `BOSS_HEALTH_TABLE`: `6000L, 7_500L, 13_000L, 34_000L, 80_000L, 150_000L, 600_000L, 1_400_000L, 2_400_000L, 3_100_000L, 4_000_000L, 18_000_000L, 32_000_000L, 48_000_000L, 50_000_000L`.
- In `of`: `minibossHealth = monsterHealth * MINIBOSS_HEALTH_FACTORS[number - 1]`.
- KDoc: `PHASE_HEALTH` and `BOSS_HEALTH_TABLE` name the spec late-game-rebalance; `first()` says 40 health a phase monster; `of` says "[MINIBOSS_HEALTH_FACTORS] times that for the minibosses".

**Steps**:

1. Replace the factor constant. 2. Replace the seven lists of `PHASE_HEALTH`. 3. Replace `BOSS_HEALTH_TABLE`. 4. Use the factor list in `of`. 5. Update the four KDoc texts. 6. Re-pin `ChapterTest.kt` with the table below and add the two new cases. 7. Run the gate.

**Tests**: unit
**Test cases** (`BT/domain/ChapterTest.kt`):

New:
1. `the minibosses have the factor of their chapter times the phase monster health`: for c in 1..15, with factors `listOf(3, 3, 3, 3, 3, 5, 5, 8, 10, 16, 11, 18, 28, 42, 48)`, `stages.map { it.minibossHealth }` equals `stages.map { it.monsterHealth * factor }`, and `minibossTimeLimitMs` is `45_000L` in every stage. It replaces `the seeded miniboss has 3 times the phase monster health and a 45 second limit`.
2. `the chapter bosses have the health of the table`: `(1..15).map { ChapterDefinition.of(it).bossHealth }` equals the 15 values of the Contract.

Re-pin:

| Test | Change |
| --- | --- |
| `the seeded phase monster health of chapter 1 grows from 69 to 898` | name `... from 40 to 521`; the list of chapter 1 above |
| `chapter 6 starts where chapter 5 ends` | boss `130_000L` -> `150_000L` |
| `chapter 10 follows the chapter table` | boss `900_000L` -> `3_100_000L`; miniboss 10 `303_165L` -> `1_616_880L` |
| `chapter 15 follows the chapter table` | boss `50_000_000L`; stage 1 `337_000L`; stage 10 `479_656L`; miniboss 10 `23_023_488L` |
| `chapters 1 to 5 seed the table` | `69L` -> `40L` |
| `chapterTable` rows (columns boss, phase 1, phase 10, miniboss 10) | 1: `6_000, 40, 521, 1_563`; 2: `7_500, 260, 1_068, 3_204`; 6: `150_000, 10_000, 14_233, 71_165`; 7: `600_000, 28_000, 39_853, 199_265`; 8: `1_400_000, 36_000, 51_239, 409_912`; 9: `2_400_000, 58_000, 82_552, 825_520`; 10: `3_100_000, 71_000, 101_055, 1_616_880`; 11: `4_000_000, 138_000, 196_417, 2_160_587`; 12: `18_000_000, 165_000, 234_846, 4_227_228`; 13: `32_000_000, 198_000, 281_816, 7_890_848`; 14: `48_000_000, 257_000, 365_791, 15_363_222`; 15: `50_000_000, 337_000, 479_656, 23_023_488` |
| `tablePhaseHealth` | chapters 1, 2, 11 to 15: the lists of the Contract |
| `chapter 11 seeds two adds of 30 ...` | `114_000` -> `414_000`; `162_258` -> `589_251` |
| `chapter 15 stage 1 seeds adds of 483000 health` | name `... of 1011000 health`; `483_000` -> `1_011_000` |
| `miniboss 1-1 asks 207 health in 45 seconds with critical resistance 0` | name `... asks 120 health ...`; `207L` -> `120L` |
| `chapters 11 to 15 seed an affix on the boss only` | `shell(365)` -> `shell(940)` |
| `every stage of chapters 6 to 15 follows the table` (helper `assertStageFormulas`) | miniboss health `3L * phaseHealth` -> the factor of the chapter times `phaseHealth` |

**Gate**: `cd backend && ./gradlew ktlintCheck test --tests "*ChapterTest"`
**Done when**:

- [x] The 2 new cases and every re-pinned case pass.
- [x] `node .specs/features/late-game-rebalance/sim/balance.mjs check` prints `= tabela nova: true`.

**Commit**: `feat(backend): seed the late game rebalance chapter table`

---

#### T2: Migrate the stored chapters [x]

**Owner**: kotlin-backend-dev
**Goal**: A stored database gets the new numbers on every row that still holds today's seed (LGR-05).
**Where**: `backend/src/main/resources/db/migration/V22__late_game_rebalance.sql`
**Files**:
- Creates: `BT/adapter/repository/LateGameRebalanceMigrationIT.kt`
- Also changes: `BT/adapter/repository/EarlyGameRebalanceMigrationIT.kt`, `MonsterAffixesMigrationIT.kt`, `StageAddsMigrationIT.kt`, `PreviousBackendCompatibilityIT.kt`, `ChapterRepositoryIT.kt` (same folder), `BT/adapter/config/ChapterSeederIT.kt`, `BT/adapter/web/FarmControllerIT.kt`, `BT/adapter/web/ProgressControllerIT.kt`
- Read first: design § Migration (the full SQL); `EarlyGameRebalanceMigrationIT.kt` (pattern: replay, restore, tuned rows, second run)
**Depends on**: T1
**Requirement**: LGR-05

**Contract**: the file holds exactly the SQL block of design § Migration, statements 1 to 5 in that order. It was checked on PostgreSQL (PGlite) with the seed of today: today -> new, second run unchanged, new seed unchanged, tuned rows kept. If another feature took V22 first, use the next free number and change every mention in this task.

**Steps**:

1. Create the migration by copying the SQL block.
2. Create `LateGameRebalanceMigrationIT` (`IntegrationTestBase`, `JdbcTemplate`): `migrate()` runs the file from the class path; `writeOldSeed()` writes today's values: for chapters 1, 2, 11 to 15 the old phase health (the third value of each row of the SQL's first `values` list), miniboss 3 times it, adds 3 times it; chapters 6 to 10 miniboss = 3 times the stored phase health; the 11 old boss values; `chapter_affixes` amount 365 for chapter 12. `@AfterTest restore()` = `writeOldSeed(); migrate()`.
3. `EarlyGameRebalanceMigrationIT.restore()`: after `oldSeedThenMigrate()` also run V22. The assertions of its tests keep the V16 values.
4. `MonsterAffixesMigrationIT.migrate()`: run V17, then V22 (so chapter 12 ends at 940).
5. Apply the re-pin table. 6. Push and run the gate.

**Tests**: integration
**Test cases** (`LateGameRebalanceMigrationIT`):

1. `the migration gives chapters 1, 2 and 11 to 15 the new phase and miniboss health`: after `writeOldSeed(); migrate()`: `1/1` -> 40 and 120; `1/10` -> 521 and 1563; `2/10` -> 1068 and 3204; `11/1` -> 138000 and 1518000; `12/3` -> 178464 and 3212352; `15/10` -> 479656 and 23023488.
2. `chapters 3 to 5 stay`: `3/5` -> 1811 and 5433; `5/10` -> 10319 and 30957.
3. `chapters 6 to 10 keep the phase health and get the new minibosses`: `6/1` -> 10000 and 50000; `7/1` -> 28000 and 140000; `8/10` -> 51239 and 409912; `9/10` -> 82552 and 825520; `10/10` -> 101055 and 1616880.
4. `the adds of chapters 11 to 15 have 3 times the new phase health`: `11/1/1` -> 414000 with buff 30; `15/10/2` -> 1438968 with buff 50.
5. `the chapter bosses get the table health`: chapters 1 to 15 -> 6000, 7500, 13000, 34000, 80000, 150000, 600000, 1400000, 2400000, 3100000, 4000000, 18000000, 32000000, 48000000, 50000000.
6. `the chapter 12 shell goes from 365 to 940`.
7. `tuned values stay`: after `writeOldSeed()` set phase of `1/2` to 999, miniboss of `8/3` to 777, add `12/1/1` to 77, boss 2 to 7777, chapter 12 amount to 5; migrate -> all five keep their value, `12/1` has 165000 and `12/1/2` has 495000.
8. `a second run changes nothing`: snapshots of `stages`, `chapters`, `stage_adds`, `chapter_affixes` are equal before and after a second `migrate()`.
9. `the migrated rows are the seed of the domain`: for c in 1..15 the stored phase, miniboss and boss health equal `ChapterDefinition.of(c)`.

Re-pin:

| File | Change |
| --- | --- |
| `MonsterAffixesMigrationIT` | `chapterRow(12)` amount `365L` -> `940L` |
| `StageAddsMigrationIT` | `restore()`: `69222` -> `178464`; first add `114_000L` -> `414_000L`; last add `687_459L` -> `1_438_968L` |
| `PreviousBackendCompatibilityIT` | boss 10 `3_100_000L`, boss 15 `50_000_000L`; stage 10 of chapter 10 `101_055L to 1_616_880L`, of 15 `479_656L to 23_023_488L` |
| `ChapterRepositoryIT` | `114_000` -> `414_000`; `483_000` -> `1_011_000` |
| `ChapterSeederIT` | `4_265_000L` -> `50_000_000L`; `303_165L` -> `1_616_880L` |
| `FarmControllerIT` | `795` -> `780`; `114_000` -> `414_000`; chapter 2 `bossHealth` `12500` -> `7500` |
| `ProgressControllerIT` | `69` -> `40`; `207` -> `120`; `898` -> `521`; both `130_000` -> `150_000`; both `114_000` -> `414_000`; `162_258` -> `589_251`; `483_000` -> `1_011_000`; chapter 2 `bossHealth` `12500` -> `7500`; `stages[9].minibossHealth` `2694` -> `1563`; the same new values in the three test names that quote the old ones |
| `MonsterHealthMigrationIT` | stage 1 of chapter 1 `69L` -> `40L` |
| `PreviousBackendCompatibilityIT` (V22 is one more migration) | `futureMigrations` of `lastVersion` 12, 13, 14, 15, 17, 18, 19, 20: 9, 8, 7, 6, 4, 3, 2, 1 -> 10, 9, 8, 7, 5, 4, 3, 2; new case `the release before the late game rebalance starts on the migrated schema and its validation ignores V22` (`lastVersion = 21`, `futureMigrations = 1`) |

**Gate**: `cd backend && ./gradlew ktlintCheck compileTestKotlin`, then push and `node scripts/ci-wait.mjs ci/late-game-rebalance`
**Done when**:

- [x] The CI run of the commit has the `backend` job green, with the 9 new cases in it.

**Commit**: `feat(backend): migrate stored chapters to the late game health`

---

### Phase 2: Game

#### T3: Disadvantage deals 0.3 [x]

**Owner**: game-dev
**Goal**: A disadvantaged element deals 0.3, the domain can say which element a defender resists, and the wheel says both numbers (LGR-01; LGR-02 AC 6).
**Where**: `game/src/domain/combat/elements.js`
**Files**:
- Also changes: `game/src/adapters/phaser/views/elementWheel.js`; tests `game/src/domain/combat/elements.test.js`, `damage.test.js`, `game/src/domain/skills/skillCombat.test.js`, `game/src/adapters/phaser/ClickerGame.test.js`, `game/src/adapters/phaser/views/elementWheel.test.js`
- Read first: `elements.js` (68 lines), `elementWheel.js:15-20`, `:65-84`
**Depends on**: T2
**Requirement**: LGR-01, LGR-02

**Contract**:

- `const WEAK = 0.3;`; the header comment says `hits for double and is hit for 30 %`.
- After `weaknessOf`:
  ```js
  //  The element whose hit `defender` takes at 30 %, or null: LIGHT and DARKNESS resist no element (spec late-game-rebalance LGR-02)
  export const resistanceOf = (defender) => { ... };   // same shape as weaknessOf, comparing with WEAK
  ```
- `elementWheel.js`: `export const times` (same body); the rule text ends with `` `: ${times(elementMultiplier(FIRE, NATURE))}. Ao contrário: ${times(elementMultiplier(NATURE, FIRE))}` `` instead of `: dano em dobro`.

**Steps**: 1. Change `WEAK` and the comment. 2. Add `resistanceOf`. 3. Export `times` and change the rule text. 4. Apply the tests below. 5. Run the gate.

**Tests**: unit
**Test cases**:

New in `elements.test.js`, `describe('resistanceOf')`: FIRE -> `'NATURE'`; WATER -> `'FIRE'`; NATURE -> `'WATER'`; LIGHT -> null; DARKNESS -> null; `resistanceOf('EARTH')` throws `Unknown element: EARTH` (six cases).

Re-pin:

| Test | Change |
| --- | --- |
| `elements.test.js` `TABLE` | the three `0.5` -> `0.3` |
| `damage.test.js` `does not round: defense 90 against a half-damage element deals 0.05` | name `... against a disadvantaged element deals 0.03`; `toBeCloseTo(0.03, 10)` |
| `damage.test.js` `the bonus does nothing against WATER: 5` | name `... WATER: 3`; `toBeCloseTo(3, 10)` |
| `skillCombat.test.js` `E15: ... WATER deals 1 to a NATURE monster` | `WATER deals 0.6`; `toBeCloseTo(0.6, 9)` |
| `ClickerGame.test.js` `shows the damage with at most one decimal ...` | `maxHealth - 0.05` -> `maxHealth - 0.03` |
| `ClickerGame.test.js` `hits with the element of the leader: nature on a fire monster deals half ...` | `deals 0.3`; `maxHealth - 0.5` -> `maxHealth - 0.3` |
| `ClickerGame.test.js` `a leader change switches the element of the next team strike` | last health `7` -> `7.4`; the comment says 0.6 |
| `ClickerGame.test.js` `Lyra's double click plays one effect and one recoil` | both `'1'` -> `'0.6'`; the comment says 0.6 |
| `elementWheel.test.js` rule text | `Fogo vence Natureza, Natureza vence Água, Água vence Fogo: x2. Ao contrário: x0,3` |

**Gate**: `cd game && npm test && npm run build`
**Done when**:

- [x] The six new cases and the re-pinned ones pass; no other test changed.

**Commit**: `feat(game): make a disadvantaged element deal 30 percent`

---

#### T4: Say what the enemy is weak to and what it resists [x]

**Owner**: game-dev
**Goal**: Two chips above the enemy line name the weakness and the resistance with their multipliers (LGR-02 AC 1 to 5).
**Where**: `game/src/adapters/phaser/ClickerGame.js`
**Files**:
- Also changes: `game/public/style.css`, `game/src/adapters/phaser/ClickerGame.test.js`
- Read first: design § Enemy line; `ClickerGame.js:12`, `:131`, `:1204-1240`, and where `this.weakChip` is read from the host; `style.css:548-600`, `:860-880`; `ClickerGame.test.js:2348-2413`
**Depends on**: T3
**Requirement**: LGR-02

**Contract**:

- `ENEMY_STATS_HTML`: replace the `weak-chip` div with `<div class="element-matchup" data-testid="element-matchup" hidden><div class="weak-chip" data-testid="weak-chip"></div><div class="resist-chip" data-testid="resist-chip"></div></div>`. Keep `this.weakChip`; add `this.resistChip` and `this.matchup`, read the same way.
- New method `showMatchup (element)`: with `weak = weaknessOf(element)` and `resisted = resistanceOf(element)` (both null for LIGHT, DARKNESS and a null element):
  - weak chip text `` `Fraco contra ${ELEMENT_LABELS[weak]} ${times(elementMultiplier(weak, element))}` ``, resist chip text `` `Resiste a ${ELEMENT_LABELS[resisted]} ${times(elementMultiplier(resisted, element))}` ``; `''` when null;
  - `data-element` = the element named, `''` when null;
  - `this.matchup.hidden = weak === null`.
- `showEnemyStats` calls `this.showMatchup(element)` instead of its last four lines; `clearEnemyStats` calls `this.showMatchup(null)` instead of emptying `weakChip`. `showMatchup` must not call `weaknessOf` with null (it throws).
- `style.css`:
  - `.element-matchup { display: flex; align-items: center; gap: 6px; }` and `.element-matchup[hidden] { display: none; }`;
  - the `.weak-chip` rule becomes `:is(.weak-chip, .resist-chip)` with the same declarations, except the border: `border: 1px solid var(--matchup-color);`; `.weak-chip { --matchup-color: #7ac74f; }`, `.resist-chip { --matchup-color: #d64541; }`; the `:empty` rule covers both;
  - every `:is(.tag-element, .weak-chip)` becomes `:is(.tag-element, .weak-chip, .resist-chip)`;
  - after the `.hud-enemy:has(.target-chip:not(:empty))` rule: `.hud-enemy:has(.target-chip:not(:empty)) .element-matchup { align-self: flex-start; margin-left: 96px; }` with a comment: the row starts at x 536, right of Lacaio 2 (x 535).

**Steps**: 1. Change the HTML constant and read the two new nodes. 2. Add `showMatchup`. 3. Call it from the two methods. 4. Change the CSS. 5. Tests. 6. Gate.

**Tests**: unit
**Test cases** (`ClickerGame.test.js`; add `const resist = (ctx) => ctx.hud('.resist-chip');` next to `weak`):

| Test | Change |
| --- | --- |
| `shows Fraco: Água for a FIRE monster` | name `shows Fraco contra Água x2 and Resiste a Natureza x0,3 for a FIRE monster`; weak text and `data-element` `WATER`; resist text and `data-element` `NATURE`; `.element-matchup` `hidden` false |
| `shows Fraco: Natureza for a WATER monster` | `Fraco contra Natureza x2` / `NATURE`; `Resiste a Fogo x0,3` / `FIRE` |
| `shows Fraco: Fogo for a NATURE monster` | `Fraco contra Fogo x2` / `FIRE`; `Resiste a Água x0,3` / `WATER` |
| `shows no weak element for a LIGHT miniboss` and `... DARKNESS chapter boss` | also resist text `''` and `.element-matchup` `hidden` true |
| `empties the weak element chip when the monster dies` | both texts `''` and `hidden` true; after the respawn `Fraco contra Fogo x2` and `Resiste a Água x0,3` |
| `empties ... when the boss runs out of time`, `... when the chapter is complete` | both texts `''` and `hidden` true |
| `keeps the weak element chip in the click-through enemy element` | also `.resist-chip` inside the same element |

**Gate**: `cd game && npm test && npm run build`
**Done when**:

- [x] The changed cases pass; `git grep -n "Fraco: " game/src` prints nothing.

**Commit**: `feat(game): show the weakness and the resistance of the enemy`

---

#### T5: The hit shield counts clicks [x]

**Owner**: game-dev
**Goal**: Only the first hit of a click spends a charge; every other strike deals 0 while charges are left (LGR-03).
**Where**: `game/src/domain/combat/monsterAffix.js`
**Files**:
- Also changes: `game/src/domain/combat/monster.js`, `game/src/domain/skills/skillCombat.js`, `game/src/adapters/phaser/ClickerGame.js`; tests `monsterAffix.test.js`, `monster.test.js` (same folder), `skillCombat.test.js`, `ClickerGame.test.js`
- Read first: design § Shield; `monsterAffix.js:52-84`, `monster.js:54-67`, `skillCombat.js:168-184`, `ClickerGame.js` `strike`; `monsterAffix.test.js:63-119`, `skillCombat.test.js:1538-1570`
**Depends on**: T4
**Requirement**: LGR-03

**Contract**:

- `AffixState.land (damage, { spendsCharge = false } = {})`: in the `HIT_SHIELD` branch with charges left, `if (spendsCharge) { this.charges -= 1; if (this.charges === 0) { this.rechargeMs = periodMs; } }` then `return 0;`. Comment: only the first hit of a click spends a charge (spec late-game-rebalance).
- `Monster.land (damage, strike)`: passes `strike` on: `this.affix.land(damage, strike)`.
- `SkillCombat.click ({ ..., spendsCharge = true })`: `monster.land(result.damage, { spendsCharge })`. `allyHit`, `use`, `landCast` and `tickHit` do not change.
- `ClickerGame.strike`: the `this.skills.click({ ... })` call gets `spendsCharge: hit === 0`.

**Steps**: 1. `AffixState.land`. 2. `Monster.land`. 3. `SkillCombat.click`. 4. `ClickerGame.strike`. 5. Tests. 6. Gate.

**Tests**: unit
**Test cases**:

New:
1. `monsterAffix.test.js` `a strike that spends no charge lands 0 and keeps the charges`: `shield(2)`: `land(7)` -> 0, `charges` 2, `rechargeMs` 0.
2. `monsterAffix.test.js` `after the last charge a strike that spends none lands its damage`: `shield(1)`: `land(7, { spendsCharge: true })` -> 0, then `land(5)` -> 5.
3. `skillCombat.test.js` `a click on a shielded monster takes a charge and one with spendsCharge false takes none`: `withAffix(shield(3))`: a click -> damage 0, charges 2; a click with `spendsCharge: false` -> damage 0, charges 2; health 1000.
4. `skillCombat.test.js` `a damage-over-time tick on a shielded monster deals 0 and takes no charge`: Orina slot 2 as in the Carapaça tick case, `shield(2)`, `advance(1000)` -> hits `[ { damage: 0, critical: false } ]`, charges 2.
5. `ClickerGame.test.js` `Lyra's double click takes one charge`: leader lyra, `dice.value = 0`, miniboss with a 3-charge shield, no team: one click -> chip `Escudo de golpes: 2/3`, health at its maximum.
6. `ClickerGame.test.js` `the click that breaks the shield lets the second hit of Lyra and the team land`: the same with 1 charge and `kael` in slot 1 -> chip `Escudo de golpes: volta em 6 s`; two numbers of the click, `0` first and a second above 0; one light-blue number above 0; health below the maximum.
7. `ClickerGame.test.js` `an auto click takes one charge`: 3-charge shield, auto click on at 500 ms, `scene.update(0, 500)` -> `Escudo de golpes: 2/3`.

Re-pin:

| Test | Change |
| --- | --- |
| `monsterAffix.test.js`, `describe('HIT_SHIELD')`: every existing case, and in `affixText` the two shield cases | every `state.land(n)` that must spend becomes `state.land(n, { spendsCharge: true })`; values stay |
| `monster.test.js` `a shielded monster loses no health while charges are left` | the two first `land(5)` -> `land(5, { spendsCharge: true })` |
| `skillCombat.test.js` `an ally hit on a shielded monster takes a charge and returns 0` | name `... takes no charge and returns 0`; charges 1; the second ally hit deals 0; health 1000 |
| `skillCombat.test.js` `each hit of Flecha Dupla takes one charge in order` | name `the hits of Flecha Dupla deal 0 on a shield and take no charge`; hits two times `{ damage: 0, critical: false }`; charges 1; health 1000 |
| `ClickerGame.test.js` `a click on a shielded miniboss takes one charge for the click and one for Lyra ... 3/3 to 1/3` | name `a click on a shielded miniboss takes one charge, whatever the team: Escudo de golpes 3/3 to 2/3`; `2/3` |

**Gate**: `cd game && npm test && npm run build`
**Done when**:

- [x] The 7 new cases and the re-pinned ones pass.

**Commit**: `feat(game): spend one shield charge per click`

---

#### T6: Remove the Farmar chefe switch [x]

**Owner**: game-dev
**Goal**: The battle bar has no farm switch and the auto click button takes the middle of the free space (LGR-06).
**Where**: `game/src/adapters/phaser/ClickerGame.js`
**Files**:
- Also changes: `game/public/style.css`, `game/src/adapters/phaser/ClickerGame.test.js`
- Read first: `ClickerGame.js:135-149`, `:194`, `:306-312`, `clearEncounter`, `startFarm`, `winFarm`, `nextFarmEncounter`, `leaveFarm`; `style.css` `.hud-farm`, `.farm-toggle`, `.auto-click-popover`
**Depends on**: T5
**Requirement**: LGR-06

**Contract**:

- Delete `FARM_TOGGLE` and its comment, `FARM_TOGGLE_HTML`, `this.farmToggle`, `this.farmBySwitch` (every use) and the method `nextFarmEncounter`; `winFarm` ends with `return this.farmEncounterFor(this.farmBoss);`. In `clearEncounter` delete the `if (this.farmToggle.checked && ...)` block with its comment and return `next`; drop the variable `won` if nothing else reads it.
- `AUTO_CLICK_HUD = { x: 887, y: 686 }`.
- `style.css`: delete `.hud-farm` and every `.farm-toggle` rule; keep the shared look for `.auto-click-button` (`.farm-toggle input, .auto-click-button` becomes `.auto-click-button`). `.auto-click-popover` `right: 4px` -> `right: 24px`; its `::after` `right: 28px` -> `right: 8px`. Update the comment (24 px inside the box, so the window stays left of the rail).
- Keep the test id `hud-farm`: it is the Mapa button of the rail.

**Steps**: 1. Constants and the creation call. 2. The scene logic. 3. The auto click position. 4. CSS. 5. Tests. 6. Gate.

**Tests**: unit
**Test cases** (`ClickerGame.test.js`):

| Test | Change |
| --- | --- |
| `places the round farm button at 951, 686` | name `shows no farm switch`; no `ctx.doms` node has `.farm-toggle` |
| `the farm switch label reads Farmar chefe` | delete |
| `reports the miniboss win when farming is on and brings it back as a farm fight`, `reports every later win of the switched farm ...`, `goes back to the campaign after the next win once the switch is turned off` | delete (farm wins started from the Mapa have their own cases) |
| `still moves on after a phase monster when farming is on` | delete (covered by the campaign cases) |
| `moves on after a boss kill when farming is off` | name `moves on after a miniboss win and starts no farm`; also `ctx.scene.farmBoss` null |
| `goes back to phase 5 and then to the boss again when the farmed boss times out` | drop the line that checks the switch; name without `farmed` |
| `keeps the attributes on a farmed boss that respawns` | replace the switch line with `ctx.scene.startFarm({ kind: 'MINIBOSS', stage: 1 });`; the assertion stays |
| `places the round auto click button at 867, 686 ...` | `887`, in the name and the value |

**Gate**: `cd game && npm test && npm run build`
**Done when**:

- [x] `git grep -n "farm-toggle\|farmToggle\|farmBySwitch\|FARM_TOGGLE\|Farmar chefe" game/src game/public` prints only the new `shows no farm switch` case.

**Commit**: `feat(game): remove the farm switch from the battle bar`

---

#### T7: Go back to the campaign from the Mapa [x]

**Owner**: game-dev
**Goal**: While a farm fight runs, the Mapa shows `Voltar à campanha`, which ends the farm (LGR-07).
**Where**: `game/src/adapters/phaser/views/farmView.js`
**Files**:
- Also changes: `game/src/adapters/phaser/HeroUi.js` (`render_farm`), `game/src/adapters/phaser/ClickerGame.js` (`createHeroUi` hooks), `game/public/style.css`; tests `views/farmView.test.js`, `HeroUi.test.js`, `ClickerGame.test.js`
- Read first: `farmView.js:103-165`, `HeroUi.js:1171-1203`, `ClickerGame.js:650-672` and `leaveFarm`; `HeroUi.test.js:81` and `:700-707`; `style.css` `.farm-map-title`, `.farm-story`, `.auto-click-upgrade`
**Depends on**: T6
**Requirement**: LGR-07

**Contract**:

- `renderFarm(..., { ..., onLeave = null })`: the `h3` goes into `el('div', 'farm-head')`; when `onLeave` is a function the same row also gets `el('button', 'farm-leave', 'Voltar à campanha', { type: 'button', testid: 'farm-leave' })`, whose click calls `onLeave()`.
- `HeroUi.render_farm` passes `onLeave: this.hooks.farming?.() ? () => { this.close(); this.hooks.leaveFarm(); } : null`.
- `ClickerGame` hooks, next to `startFarm`: `farming: () => this.farmBoss !== null` and `leaveFarm: () => { if (this.farmBoss) { this.leaveFarm(); } }`.
- `style.css`: `.farm-head { display: flex; align-items: center; gap: 12px; min-height: 30px; }`; `.farm-leave`: padding `4px 14px`, `font: inherit`, `font-size: 13px`, `font-weight: 700`, border `2px solid var(--gold-400)`, radius `999px`, `background: var(--btn-primary-bg)`, `background-color: var(--ember-700)`, color `var(--parchment-100)`, `box-shadow: var(--btn-shadow)`, `cursor: pointer`.

**Steps**: 1. `farmView.js`. 2. `HeroUi.js`. 3. The two hooks. 4. CSS. 5. Tests. 6. Gate.

**Tests**: unit
**Test cases**:

1. `farmView.test.js` `shows Voltar à campanha beside the title and calls onLeave`: with `onLeave: vi.fn()` the button of test id `farm-leave` reads `Voltar à campanha`, its parent also holds `farm-map-title`; a click calls `onLeave` once and `onPick` never.
2. `farmView.test.js` `shows no Voltar à campanha without onLeave`: no node with test id `farm-leave`.
3. `HeroUi.test.js` `Voltar à campanha closes the Mapa and leaves the farm`: hooks `farming: () => true`, `leaveFarm: vi.fn()`; open Mapa, click -> the screen is closed and `leaveFarm` was called once.
4. `HeroUi.test.js` `the Mapa has no Voltar à campanha while no farm runs`: `farming: () => false` -> no `farm-leave`.
5. `ClickerGame.test.js` `Voltar à campanha brings the campaign encounter back and reports nothing`: `createScene({ start: progress(4, 'PHASE', 2) })`, `farmGateway.get` with minibosses 1 to 3 (pattern: `reads where the player stands from the campaign`), `scene.startFarm({ kind: 'MINIBOSS', stage: 1 })`, open Mapa, click the button -> `scene.farmBoss` null, stage label `Estágio 4/10  Fase 2/5`, `monster.health` equals `monster.maxHealth`, `campaignGateway.report` and `farmGateway.win` not called.

**Gate**: `cd game && npm test && npm run build`
**Done when**:

- [x] The 5 cases pass and every existing case of the three files passes unchanged, except two of `views/farmView.test.js` re-pinned from `farm-map-title` to `farm-head` because the title now sits in the head row: `the row sits between the title and the map` and `sits right after the map title`. Both also assert that `farm-map-title` is inside `farm-head`.

**Commit**: `feat(game): add a way back to the campaign in the Mapa`

---

### Phase 3: UI review

#### T8: Review the changed screens [x]

**Owner**: ui-artist
**Goal**: The chips, the wheel, the battle bar and the Mapa button are readable, clear of each other and on style (LGR-02, LGR-06, LGR-07).
**Where**: `game/ui-review/lateGameRebalance.shots.js`
**Files**:
- Creates: `.specs/features/late-game-rebalance/ui-review.html` (from `.claude/templates/ui-review.html`) and `.specs/features/late-game-rebalance/ui-review/*.png`
- Also changes: `game/ui-review/uiRedesign.shots.js` (delete the `.farm-toggle input` line and the `13-farm-on` shot after it), `game/ui-review/portugueseText.shots.js` (delete `farm: box('.farm-toggle'),`; in `09-11 pause menu, confirmation and farm switch` delete the `.farm-toggle` expect, the `report(page, 'farm')` call and the `11-farm-switch` shot, and rename the test `09-10 pause menu and confirmation`)
- Read first: design § Enemy line, § Battle bar, § `Voltar à campanha`; `game/ui-review/minibossAdds.shots.js`, `game/ui-review/bossReplayChapters.shots.js`
**Depends on**: T7
**Requirement**: LGR-02, LGR-06, LGR-07

**Contract**: desktop shots only: `01-chips-fire`, `02-chips-water`, `03-chips-nature`, `04-no-chips-darkness`, `05-chips-with-adds` (target `Lacaio 2`), `06-shield-chip` (after a click with four allies), `07-battle-bar`, `08-auto-click-window`, `09-wheel`, `10-map-farm-running` (campaign completed, so every story chip and chapter shows), `11-map-no-farm`.

**Steps**: 1. Write the shot file. 2. Fix the two old shot files. 3. Run the gate. 4. Review against the design and write `ui-review.html` with the verdict; each finding becomes a task for `game-dev`.

**Tests**: none (UI review artifact)
**Gate**: `cd game && npm run ui:shots -- lateGameRebalance`
**Done when**:

- [x] `ui-review.html` has every shot and the verdict APROVADO.
- [x] It answers these points: do two chips read as "weak to" and "resists" without the colour; does the row keep clear of `Lacaio 2`, the monster's feet and the rail; does the wheel rule fit in two lines; does the auto click button look centred and does the tail of its window point at it; does `Voltar à campanha` keep clear of the História chips.

**Commit**: `docs(ui): review the late game rebalance screens`

---

#### T8a: Give Voltar à campanha hover and pressed states [x]

**Owner**: game-dev
**Goal**: The Mapa button answers the pointer like the other buttons (finding 1 of the T8 review, LGR-07).
**Where**: `game/public/style.css`
**Files**:
- Creates: `game/src/farmLeaveStates.test.js` (pattern: `game/src/rarityFrames.test.js`)
**After**: T8 (finding 1 of its review)
**Requirement**: LGR-07

**Contract**: next to `.farm-leave`, `.farm-leave:hover:not(:disabled)` has `filter: brightness(1.15)` and `.farm-leave:active:not(:disabled)` has `filter: brightness(0.9)`.

**Tests**: unit
**Test cases** (`game/src/farmLeaveStates.test.js`): `brightens while hovered`; `darkens while pressed`.

**Gate**: `cd game && npm test && npm run build`
**Done when**:

- [x] The 2 cases pass.

**Commit**: `fix(game): give Voltar à campanha hover and pressed states`

---

### Phase 4: Browser tests and author check

#### T9: Re-pin the combat e2e [x]

**Owner**: test-engineer
**Goal**: The existing combat scenarios hold the new multiplier, shield rule and chapter 1 health (LGR-01, LGR-03, LGR-04).
**Where**: `game/e2e/earlyGameRebalance.spec.js`
**Files**:
- Also changes: `game/e2e/monsterAffixes.spec.js`, `teamClickDamage.spec.js`, `heroTeamCombat.spec.js`, `hitEffects.spec.js` (same folder)
- Read first: the tests named below
**Depends on**: T8
**Requirement**: LGR-01, LGR-03, LGR-04

**Steps**: 1 to 5. Apply one row of the table per edit. 6. Run the gate for each file in turn.

**Tests**: e2e
**Test cases** (re-pin):

| File and test | Change |
| --- | --- |
| `earlyGameRebalance.spec.js` `PHASE_HEALTH` and the header comment | `[ 40, 53, 71, 94, 125, 166, 221, 294, 392, 521 ]` |
| the same: `miniboss 1-1 starts at HP 207/207 ...` and the last test | `HP 120/120`, also in the name |
| the same: `... against miniboss 1-10` | `HP 1.6K/1.6K`; `maxHealth` 1563 |
| the same: `a phase monster of stage 1 starts at HP 69/69 ...` and `phase 8 of stage 1 ...` | `HP 40/40`, also in the name |
| `monsterAffixes.spec.js` `an ally hit on a shielded miniboss takes a charge` | name `... takes no charge and deals 0`; the chip stays `Escudo de golpes: 3/3`; health 100 |
| `teamClickDamage.spec.js` `a click on a shielded miniboss takes a charge for the click and one for Lyra` | name `a click on a shielded miniboss takes one charge, whatever the team`; `2/3` |
| `heroTeamCombat.spec.js` `an ally hit uses the new leader's element after a leader change` | `toBeCloseTo(4.6, 5)`; last ally text `'0.6'` |
| `hitEffects.spec.js` `Lyra's double click shows one effect and one recoil` | orange `[ '0.6', '0.6' ]`; health `998.8` (`toBeCloseTo(998.8, 5)`); the comment says x0.3 |

**Gate**: `cd game && npm test && npx playwright test e2e/<one file>`, each of the five files in turn
**Done when**:

- [x] The five files pass.

**Commit**: `test(game): re-pin the combat scenarios to the new rules`

---

#### T10: Re-pin the HUD e2e [x]

**Owner**: test-engineer
**Goal**: The HUD scenarios hold the two chips, the bar without the switch and the farm without it (LGR-02, LGR-06).
**Where**: `game/e2e/uiRedesign.spec.js`
**Files**:
- Also changes: `game/e2e/farm.spec.js`, `portugueseText.spec.js`, `minibossAddsTarget.spec.js` (same folder)
- Read first: the tests named below
**Depends on**: T9
**Requirement**: LGR-02, LGR-06

**Steps**: 1 to 4. Apply the rows of one file per edit. 5. Run the gate for each file in turn.

**Tests**: e2e
**Test cases** (re-pin):

| File and test | Change |
| --- | --- |
| `uiRedesign.spec.js` ``shows ${text} for the ${element} enemy`` | texts `Fraco contra Água x2`, `Fraco contra Natureza x2`, `Fraco contra Fogo x2` |
| the same: ``shows no weak element for the ${element} enemy`` | also `resist-chip` hidden with text `''` |
| the same: ``centres the weak chip of the ${element} enemy over the enemy line within 1 scene px`` | name `centres the element chips ...`; measure `element-matchup` instead of `weak-chip`; `expectStyle` of `weak-chip` with `border-top-color` `rgb(122, 199, 79)` and of `resist-chip` with `rgb(214, 69, 65)`, other values equal |
| the same: `keeps the weak chip and the enemy line clear of the bar and the rail` | name `keeps the element chips ...`; measure `element-matchup` |
| the same: `keeps the battle HUD on the scene anchors of the baseline` | `Fraco: Água` -> `Fraco contra Água x2` |
| the same: `shows the round auto click button in the bar with A and 500 ms ...` | centre `867` -> `887` |
| the same: `keeps the bar's boxes apart and the window left of the rail` | drop `farm` from `boxes` and `names` |
| the same: `places the skill bar, the auto click and the farm button at their scene ranges` | name `places the skill bar and the auto click at their scene ranges`; `.hud-auto-click` 847 to 927; no `.hud-farm` |
| the same: `draws the farm switch as a round skull button with an ember ring when on` | delete |
| `farm.spec.js` `describe('Farmar chefe switch')` | delete the describe (T11 covers the absence) |
| `portugueseText.spec.js` `the farm switch label reads Farmar chefe on one line` | delete |
| `minibossAddsTarget.spec.js`, the test that reads `boxes.weak` | also read `resist: toScene(document.querySelector('[data-testid="resist-chip"]'))` and expect `clear(boxes.resist)` true, `boxes.weak.left` at least 535 and `boxes.resist.right` below 907 |

**Gate**: `cd game && npm test && npx playwright test e2e/<one file>`, each of the four files in turn
**Done when**:

- [x] The four files pass; `git grep -n "farm-toggle\|Farmar chefe\|Fraco: " game/e2e game/ui-review` prints nothing.

**Commit**: `test(game): re-pin the HUD scenarios to the chips and the bar`

---

#### T11: New scenarios of the feature [x]

**Owner**: test-engineer
**Goal**: Every player-visible rule of the spec has its own scenario in Chrome (LGR-01, LGR-02, LGR-03, LGR-06, LGR-07).
**Where**: `game/e2e/lateGameRebalance.spec.js`
**Files**:
- Read first: `game/e2e/support/affixFight.js` (`startFight`, `affixChapter`, `SHIELD`, `chip`, `health`, `advance`, `monsterOf`), `game/e2e/farm.spec.js:1-37` (fixtures of a farm), `game/e2e/teamClickDamage.spec.js:118-150` (`strike`, `texts`), `game/e2e/minibossAddsTarget.spec.js:340-405`
**Depends on**: T10
**Requirement**: LGR-01, LGR-02, LGR-03, LGR-06, LGR-07

**Steps**: 1. Create the file with the fixtures. 2. One describe per requirement. 3. Run the gate.

**Tests**: e2e
**Test cases** (the default fight is a 100 health miniboss of defense 0; a blank leader deals 1):

1. `a Fire leader deals 0.3 to a Water miniboss`: element WATER, one `strike` -> health 99.7.
2. `a Water leader's ally deals 0.6 to a Nature miniboss`: leader orina, Lyra in slot 1, chapter 5, `team(page)` -> health 99.4.
3. For FIRE, WATER, NATURE: `the <element> enemy shows what it is weak to and what it resists`: the texts and `data-element` of the spec table; the weak chip is left of the resist chip; both on one line (tops within 1 px).
4. `the element dots have the colours of the elements they name`: WATER enemy: `::before` `background-color` `rgb(79, 154, 60)` in the weak chip and `rgb(232, 100, 60)` in the resist chip.
5. `both chips leave with the monster`: kill a phase monster -> both chips hidden while no monster is on screen.
6. `the element wheel tells both multipliers`: `.wheel-rule` reads the text of the spec.
7. `one click with four allies takes one charge`: chapter 9, `cleared: [ 5, 6, 7, 8 ]`, team `{ boughtSlots: 4, allies: [ 'lyra', 'orina', 'seraphine', 'vex' ] }`, `SHIELD(3)`: one `strike` -> `Escudo de golpes: 2/3`, health 100.
8. `Lyra's double click takes one charge`: leader lyra, `roll: 0`, element NATURE, `SHIELD(3)` -> `2/3`, health 100.
9. `the click that breaks the shield lets the rest of the click land`: as 8 with `SHIELD(1)`, chapter 5 and `kael` in slot 1 -> chip `Escudo de golpes: volta em 6 s`, health 96 (second hit 2, Kael 2).
10. `a skill on a shield deals 0 and takes no charge`: leader kael with 1 star, `SHIELD(3)`, use skill 1 -> `3/3`, health 100.
11. `an auto click takes one charge`: chapter 5, `SHIELD(3)`, switch the auto click on in its window, `advance(page, 500)` -> `2/3`.
12. `the battle bar has no farm switch`: at stage 1 phase 1, at a miniboss and with the campaign completed: `.farm-toggle` count 0 and no `Farmar chefe` text on the page.
13. `beating a miniboss moves the campaign on`: `farm.spec.js` fixture at the miniboss, one click -> `backend.progresses.get('yan')` has `encounter: 'CHAPTER_BOSS'`; no `/farm/outcome` call.
14. `the Mapa brings the player back to the campaign`: campaign at the chapter boss, open Mapa, farm miniboss 1, open Mapa, click `farm-leave` -> the Mapa closes, the stage label is the one of before the farm, health at the maximum, no call to `/progress/outcome` nor `/farm/outcome`.
15. `the Mapa has no Voltar à campanha while no farm runs`: count 0.
16. `Voltar à campanha keeps clear of the História chips and the title`: campaign completed, farm running, Mapa open: the box of `farm-leave` does not overlap `farm-story` nor `farm-map-title`.

**Gate**: `cd game && npm test && npx playwright test e2e/lateGameRebalance.spec.js`
**Done when**:

- [x] The 16 scenarios pass (18 tests, with the three elements of case 3).

**Commit**: `test(game): cover the late game rebalance in the browser`

---

#### T12: Author check [x]

**Owner**: test-engineer
**Goal**: Every acceptance criterion has a test with an exact assertion and CI is green.
**Where**: `.specs/features/late-game-rebalance/tasks.md`
**Files**:
- Read first: `.claude/agents/test-engineer.md` (author check); `spec.md`
**Depends on**: T11
**Requirement**: LGR-01, LGR-02, LGR-03, LGR-04, LGR-05, LGR-06, LGR-07

**Steps**: 1. Push and wait for CI. 2. Write the table AC -> unit test, e2e test, value asserted, under this task. 3. Add the CI run id and the totals of each suite. 4. List each gap as a fix task for its owner; without gaps write "none". 5. Run the greps of spec § Success Criteria.

**Tests**: none (review of the tests of T1 to T11)
**Gate**: `node scripts/ci-wait.mjs ci/late-game-rebalance`
**Done when**:

- [x] Every job of the run is green, every AC has a row and there is no gap.

**Commit**: `docs(late-game-rebalance): author check`

**Author check** (mutants off). Paths: `U/` = `game/src/`, `E/` = `game/e2e/`, `LGR` = `E/lateGameRebalance.spec.js`, `BT/` as above.

| AC | Unit / integration test | Browser test | Value asserted |
| --- | --- | --- | --- |
| LGR-01 AC1 disadvantage x0.3 | `U/domain/combat/elements.test.js:6` (table), `:22` | `LGR:77`, `LGR:86`, `E/hitEffects.spec.js` `Lyra's double click shows one effect` | 0.3 (health 99.7); 0.6 (99.4); 0.6 + 0.6 (998.8) |
| LGR-01 AC2 other multipliers | `elements.test.js:6`, `:22` (25 pairs) | `E/elements.spec.js`, `E/heroTeamCombat.spec.js:301` | 2, 1.8, 0.9, 1 |
| LGR-01 AC3 ally, skill, tick | `U/domain/skills/skillCombat.test.js:1098`, `:1662`, `:1672` | `LGR:86`, `LGR:98`, `LGR:107` | ally 0.6; skill 4.5 and 6.3; tick 0.6 and 0.84 |
| LGR-02 AC1 two chips, texts, order | `U/adapters/phaser/ClickerGame.test.js:2284`, `:2294`, `:2304` | `LGR:128` (3 elements), `E/uiRedesign.spec.js:894`, `:920` | the six texts; weak left of resist, tops within 1 px, above the enemy line, row centred within 1 px |
| LGR-02 AC2 `data-element` and dot | `ClickerGame.test.js:2288` to `:2310` | `LGR:128`, `LGR:152` | element ids; dot rgb(63, 143, 209), rgb(79, 154, 60), rgb(232, 100, 60); borders rgb(122, 199, 79) and rgb(214, 69, 65) |
| LGR-02 AC3 LIGHT, DARKNESS | `ClickerGame.test.js:2314`, `:2322` | `uiRedesign.spec.js:907`, `:1844` | both hidden and empty; line centred on y 596 |
| LGR-02 AC4 dies, timeout, complete | `ClickerGame.test.js:2330`, `:2344`, `:2354` | `LGR:161`, `LGR:177`, `LGR:188` | both hidden (and empty on death) |
| LGR-02 AC5 with adds | none (layout, not measurable in jsdom) | `E/minibossAddsTarget.spec.js:401` to `:406` | weak left >= 535, resist right < 907, clear of the second add |
| LGR-02 AC6 wheel rule | `U/adapters/phaser/views/elementWheel.test.js:32` | `LGR:201` | the spec sentence |
| LGR-03 AC1 click takes 1, deals 0 | `skillCombat.test.js:1572`, `ClickerGame.test.js:6274` | `LGR:209`, `E/teamClickDamage.spec.js:285`, `E/monsterAffixes.spec.js:38` | 3/3 -> 2/3, health 100 |
| LGR-03 AC2 ally, skill, tick | `skillCombat.test.js:1550`, `:1563`, `:1583` | `LGR:209`, `LGR:250`, `LGR:262`, `monsterAffixes.spec.js:164` | 0 and charges unchanged |
| LGR-03 AC3 Lyra with 2 or more | `ClickerGame.test.js:6285` | `LGR:224` | two 0, 2/3 |
| LGR-03 AC4 the breaking click | `U/domain/combat/monsterAffix.test.js:75`, `ClickerGame.test.js:6296` | `LGR:235` | `volta em 6 s`, health 96 |
| LGR-03 AC5 auto click | `ClickerGame.test.js:6313` | `LGR:273` | 3/3 -> 2/3 |
| LGR-03 AC6 click on an add | `skillCombat.test.js:1593` | `monsterAffixes.spec.js:191` | charges stay 3 |
| LGR-04 AC1 health of the table | `BT/domain/ChapterTest.kt:98`, `:106`, `:116`, `:402`, `BT/adapter/web/ProgressControllerIT.kt` | `E/earlyGameRebalance.spec.js` (chapter 1 payload) | the table values |
| LGR-04 AC2 adds | `ChapterTest.kt:529`, `:549` | none (seeded data, the browser suite fakes the backend) | 3 x phase health, buffs 30 and 50 |
| LGR-04 AC3 Carapaça 940 | `ChapterTest.kt:671` | none (seeded data) | 940 |
| LGR-05 AC4 migration | `BT/adapter/repository/LateGameRebalanceMigrationIT.kt:105` to `:175`, `:215` | none (database) | the table values |
| LGR-05 AC5 tuned rows stay | `LateGameRebalanceMigrationIT.kt:185` | none (database) | 999, 777, 77, 7777, 5 kept |
| LGR-05 AC6 second run | `LateGameRebalanceMigrationIT.kt:205` | none (database) | equal snapshots |
| LGR-05 AC7 previous backend | `BT/adapter/repository/PreviousBackendCompatibilityIT.kt:109`, `:244` | none (database) | it starts and reads chapters 1 to 15 |
| LGR-06 AC1 no switch | `ClickerGame.test.js:294` | `LGR:293` (3 states) | no `.farm-toggle`, no `Farmar chefe` |
| LGR-06 AC2 campaign moves on | `ClickerGame.test.js:2026` | `LGR:303` | `CHAPTER_BOSS`, no `/farm/outcome` |
| LGR-06 AC3 auto click position | `ClickerGame.test.js:4537` (button) | `LGR:315`, `uiRedesign.spec.js:1122`, `:1436` | centre x 887, window right edge x 903 |
| LGR-07 AC4 button right of the title | `U/adapters/phaser/views/farmView.test.js:305` | `LGR:406`, `LGR:430` (look, hover, pressed) | `Voltar à campanha`; brightness 1.15 and 0.9 |
| LGR-07 AC5 click leaves the farm | `U/adapters/phaser/HeroUi.test.js:711`, `ClickerGame.test.js:2741` | `LGR:336`, `LGR:356`, `LGR:378` | Mapa closed, `farmBoss` null, 1000/1000, no outcome; a pending respawn is cancelled |
| LGR-07 AC6 no button without a farm | `HeroUi.test.js:725`, `farmView.test.js:320` | `LGR:396` | count 0 |

**Success criteria greps**: `sim/balance.mjs check` prints `= tabela nova: true`. `git grep -n "farm-toggle\|farmBySwitch\|Farmar chefe" game/src game/public game/e2e game/ui-review` prints four lines, all assertions that the switch is absent (`lateGameRebalance.spec.js` twice, `ClickerGame.test.js`, `lateGameRebalance.shots.js`).

**CI**: run 51424104060 of `eff4360f` (`ci/late-game-rebalance`), every job green. Backend 1508/1508 (JaCoCo lines 98.61 %, branches 93.91 %); game unit 2912/2912 (lines 98.75 %, branches 94.87 %); e2e 979/979 in 12 shards, no retry and no flaky test in the shard logs (lines 93.79 %, branches 77.82 %); deploy and scripts 306/306 (lines 98.47 %, branches 96.79 %); `mutants` skipped (off).

**Gaps**: none. Two limits of the table: LGR-02 AC5 is a layout rule with no unit test (jsdom does not measure), and LGR-04 AC 2 to 3 and LGR-05 have no browser test because the browser suite fakes the backend.

**Local flake**: `E/hitEffects.spec.js` `an add recoils from 480 and the main art stays at 670` failed once with 3 workers (no frame sampled the recoil) and passed twice alone with `--workers=1`. It passed in CI.

---

### Phase 5: Release

#### T13: Merge, deploy and report [x]

**Owner**: gitops
**Goal**: The feature is live and its report is written.
**Where**: `.specs/features/late-game-rebalance/report.html`
**Files**:
- Also changes: `CHANGELOG.md`, `.specs/STATE.md` (AD-038 to accepted, with the answers of the owner; Handoff)
- Read first: `CLAUDE.md` § Release report and § Deploy; `.claude/agents/gitops.md`
**Depends on**: T12
**Requirement**: LGR-04, LGR-05

**Steps**:

1. Check that T1 to T12 are ticked, `ui-review.html` is APROVADO and the CI run is green.
2. `git pull --rebase origin main && git push origin HEAD:main`.
3. Deploy: only on the publish computer (`hostname` `DESKTOP-RCMC353`) make sure `./publish.sh` runs; on any other machine tell the owner the commit is ready.
4. After the switch, check `GET /progress` of a test account at chapter 1: `definition.stages[0].monsterHealth` 40.
5. Write `report.html` in Portuguese with the numbers of the CI run of the release commit, update `CHANGELOG.md` and cut the tag. The release notes (Portuguese) say: the wrong element now deals x0.3; the shield counts clicks; boss health rises from chapter 6; `Reiniciar pontos` is free; ranking times stay.

**Tests**: none (release)
**Gate**: `node scripts/ci-wait.mjs <release commit>`
**Done when**:

- [x] `report.html` is committed and its path was given to the owner; the deploy is live or reported as pending.

Step 4 note: `GET /progress` at chapter 1 was not checked (no signed-in test account at chapter 1 and none was created); production showed the chapter 1 stage 1 miniboss with 120 health (3 x 40) in a Mapa replay.

**Commit**: `docs(release): late-game-rebalance`
