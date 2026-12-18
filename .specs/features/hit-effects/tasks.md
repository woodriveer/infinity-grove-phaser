# Hit Effects Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the per-task cycle. This project has no Verifier: the `test-engineer` author check (T5) and the `ui-artist` review (T6) close Execute (`CLAUDE.md` § Agent team).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Spec**: `.specs/features/hit-effects/spec.md`
**Design**: `.specs/features/hit-effects/design.md`
**Status**: Approved. The owner confirmed spec Q1 to Q16 on 2026-12-18 with no change. Revision 2 (2026-12-18): the `ui-artist` review of T6 asked for changes; its findings 1 to 4 and three of its suggestions are T7 to T9 (spec Q17, Q18; scope decided by the orchestrator). T1 to T6 keep the numbers of revision 1 as they were built; where they differ from the spec, T7 to T9 and the spec win. Revision 3 (2026-12-18): the owner asked for suggestions A and B of the revision 2 review (spec Q19); T10 and T11 take the light path of `CLAUDE.md` (spec Q20: numbers in Vitest only, no e2e change, the `ui-artist` review) and run in the worktree `C:/Users/Internal.IT/Developer/igp-polish` on the branch `ci/hit-effects-polish`, while T8 runs on `ci/hit-effects` in the main checkout; the orchestrator merges the two branches.

Rules for every task:

- Paths are from the repository root `C:/Users/Internal.IT/Developer/infinity-grove-phaser`.
- Before reading code, run `graphify query "<question>"` (CLAUDE.md § graphify); read raw files only for the lines the graph or this file located. After changing code, run `graphify update .`.
- Read the files under **Read first** before editing. Line numbers drift: locate an edit by the quoted text or the test name when the line moved.
- **Branch.** Every task works on the branch `ci/hit-effects` (spec Q16). The first task creates it: `git fetch origin && git switch -c ci/hit-effects origin/main`. Every later task starts with `git switch ci/hit-effects && git pull --rebase origin ci/hit-effects`. Push right after each commit: `git push origin HEAD:ci/hit-effects`. No task pushes to `main`; `gitops` merges once the CI run of the last author check (T8) is green and the last UI review (T9) is APROVADO.
- One task = one commit with the message under **Commit**, checked with `py -3 .claude/skills/tlc-spec-driven/scripts/check_commit.py --message "<msg>"`, ending with the line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Add files by path only, never `git add -A` or `git add .`: the working tree holds the owner's files (`art/`, `PROMPTS_ASSETS_MONSTROS.md`, `.reversa/`) and `graphify-out/`, which no task stages.
- Mark the task `[x]` in this file in the same commit and set its requirement rows in `spec.md` § Requirement Traceability to `Implementing`.
- No existing test changes. If a test the task does not list fails, stop and report it to the orchestrator with `file:line`; do not change it.
- A failing e2e test outside the file of the task is rerun alone twice with `--workers=1`; it counts as a load flake only when it passes both times. Run one Playwright file at a time, never the full e2e suite (CI runs it). No suite runs in the background.
- Game style: 4-space indent, braces on their own line for functions and blocks with a body, `//  ` comments with two spaces, imports pointing inward only (AD-003: `domain` imports nothing from `adapters`). Files stay UTF-8.
- The desktop is the target. No task adds phone behaviour.

Shared vocabulary:

- **C** is the hit point of an effect; **half** is `() => 0.5`; **zero** is `() => 0`.
- A **piece** is one image of an effect, named `hit-fx:<ELEMENT>`.
- `closeTo(v)` means `toBeCloseTo(v, 3)`.

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec. Guidelines found: `CLAUDE.md` (unit + Playwright e2e for every player-visible behaviour; heavy suites only in CI), `.claude/agents/test-engineer.md` (author check, mutants with `scripts/sensor.mjs`), `game/vitest.config.js` (jsdom, `src/**/*.test.js`), `game/playwright.config.js` (Desktop Chrome, fake backend). No coverage thresholds; strong defaults apply.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Game domain (`hitEffects.js`) | unit | Every row of the spec Effect Table (start, end, tint, blend, duration, delay, ease), the random draw counts, every recoil point and the tint window; unknown element | `game/src/domain/combat/*.test.js` | `cd game && npx vitest run src/domain/combat/hitEffects.test.js` |
| Phaser adapter (`hitEffects.js`) | unit | Bake once, images and tweens per piece, cap 6, recoil curve, restart, settle, destroyed targets, clear, default random, never `killTweensOf` on a target | `game/src/adapters/phaser/hitEffects.test.js` | `cd game && npx vitest run src/adapters/phaser/hitEffects.test.js` |
| Game scene (`ClickerGame.js`) | unit | HFX-01 AC 6 to 10 and 12, HFX-02 AC 1 and 2 (targets and rest x), HFX-03 AC 1 to 4, HFX-04 AC 4 to 6 and 9; the unit-only edge cases | `game/src/adapters/phaser/ClickerGame.test.js` | `cd game && npm test` |
| Player-visible behaviour | e2e | Every AC of HFX-01 to HFX-04 in Chrome except the unit-only ones named in spec § Edge Cases; every other edge case (L-039, L-099) | `game/e2e/hitEffects.spec.js` | `cd game && npx playwright test e2e/hitEffects.spec.js` |
| UI review artifact | none | Reviewed by the `ui-artist` | `game/ui-review/hitEffects.shots.js` | `cd game && npm run ui:shots -- hitEffects` |

## Gate Check Commands

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | T1 to T3, T7 | `cd game && npm test && npm run build` |
| Unit | T10 | `cd game && npm test` |
| E2E file | T4, T8 | `cd game && npm test && npx playwright test e2e/hitEffects.spec.js` |
| CI | T5, T8 | `git push origin HEAD:ci/hit-effects` then `node scripts/ci-wait.mjs ci/hit-effects` (foreground, `timeout: 600000`) |

---

## Execution Plan

### Phase 1: Game (game-dev)

```
T1 → T2 → T3
```

### Phase 2: Tests in the browser and author check (test-engineer)

```
T4 → T5
```

### Phase 3: UI review (ui-artist)

```
T6
```

### Phase 4: UI review fixes (game-dev)

```
T7
```

### Phase 5: Re-pin in the browser and author check (test-engineer)

```
T8
```

### Phase 6: UI review, revision 2 (ui-artist)

```
T9
```

### Phase 7: Suggestions A and B, revision 3 (game-dev, then ui-artist; light path)

```
T10 → T11
```

---

## Task Breakdown

### Phase 1: Game

#### T1: The look of a hand click as data [x]

**Owner**: game-dev
**Goal**: A pure module gives the effect kind per element, every piece of an effect with its start, end and timing, and the recoil curve (HFX-01 AC 1 to 5 and 11, HFX-02 AC 1, 3 and 4, HFX-04 AC 8).
**Where**: `game/src/domain/combat/hitEffects.js` (new)
**Files**:
- Also creates: `game/src/domain/combat/hitEffects.test.js`
- Read first: spec § Effect Table; design § `hitEffects` (domain); `game/src/domain/combat/elements.js:1-10`; `game/src/domain/combat/monsterArt.js` (style of a pure visual module and its header comment)
**Depends on**: None
**Requirement**: HFX-01, HFX-02, HFX-04

**Contract** (`hitEffects.js`, header comment `//  The look of a hand click (spec hit-effects): the effect of each element and the recoil of the monster hit. Pure JavaScript: no Phaser.`):

```js
import { DARKNESS, FIRE, LIGHT, NATURE, WATER } from './elements';

export const HIT_EFFECT_KINDS = { [FIRE]: 'slash', [WATER]: 'bubbles', [NATURE]: 'leaves', [LIGHT]: 'flashes', [DARKNESS]: 'smoke' };
export const HIT_EFFECT_DEPTH = 0.95;
export const MAX_LIVE_HIT_EFFECTS = 6;
export const HIT_TEXTURES = {
    'hitfx-slash': { width: 160, height: 16 }, 'hitfx-flame': { width: 12, height: 16 }, 'hitfx-bubble': { width: 24, height: 24 },
    'hitfx-leaf': { width: 18, height: 10 }, 'hitfx-flash': { width: 64, height: 64 }, 'hitfx-spark': { width: 20, height: 20 },
    'hitfx-smoke': { width: 40, height: 40 }
};
export const RECOIL = { points: [ [ 0, 0 ], [ 40, 10 ], [ 80, -5 ], [ 120, 2 ], [ 160, 0 ] ], durationMs: 160, tint: 0xff8080, tintMs: 80 };

export const hitEffectKindOf = (element) => HIT_EFFECT_KINDS[element] ?? null;
//  Piece = { texture, x, y, angle, scaleX, scaleY, alpha, tint (number | null), blend ('NORMAL' | 'ADD'),
//            to: { x, y, angle, scaleX, scaleY, alpha }, duration, delay, ease }
export const hitEffectPieces = (element, { x, y }, random) => { ... };   //  [] for an unknown element
export const hitEffectLifetimeMs = (pieces) => { ... };                  //  max(delay + duration), 0 for []
export const recoilOffsetAt = (ms) => { ... };                           //  0 at ms <= 0 and ms >= 160, linear between RECOIL.points
export const recoilTinted = (ms) => ms >= 0 && ms < RECOIL.tintMs;
```

Pieces (degrees to radians with `Math.PI / 180`; `r` is one `random()` call, drawn in the order listed, piece by piece; `to` carries all six fields, an unchanged one repeating the start):

- **FIRE**: piece 0 `{ texture: 'hitfx-slash', x, y, angle: -35, scaleX: 0.3, scaleY: 1, alpha: 1, tint: null, blend: 'NORMAL', to: { x, y, angle: -35, scaleX: 1.1, scaleY: 1, alpha: 0 }, duration: 260, delay: 0, ease: 'Cubic.easeOut' }` (no random). Then flames i = 0..7: `d = -64 + i * 128 / 7`, start `(x + d * cos(-35°), y + d * sin(-35°))`, `rDrift`, `rRise`: `to.x = start.x + (rDrift - 0.5) * 20`, `to.y = start.y - (30 + rRise * 20)`; texture `hitfx-flame`, angle 0 -> 0, scale 1 -> 0.3 (both axes), alpha 1 -> 0, tint `[ 0xff4500, 0xff8a1f, 0xffd35c ][i % 3]`, blend `NORMAL`, duration 380, delay `40 + 10 * i`, ease `Sine.easeOut`.
- **WATER**: bubbles i = 0..9: `rAngle`, `rRadius`, `rScale`, `rDrift`, `rRise`; `a = 360 * rAngle`; start `(x + cos(a) * 30 * rRadius, y + sin(a) * 30 * rRadius)`; `s = 0.4 + 0.6 * rScale`; texture `hitfx-bubble`, angle 0 -> 0, scale s -> 1.2 s, alpha 0.9 -> 0, `to.x = start.x + (rDrift - 0.5) * 24`, `to.y = start.y - (40 + 30 * rRise)`, tint null, blend `NORMAL`, duration 500, delay `10 * i`, ease `Sine.easeOut`.
- **NATURE**: leaves i = 0..7: `rX`, `rY`, `rAngle`, `rDrift`, `rFall`, `rSpin`; start `(x + (rX - 0.5) * 100, y - 10 - 30 * rY)`, angle `360 * rAngle` -> `angle + (rSpin >= 0.5 ? 180 : -180)`; texture `hitfx-leaf`, scale 1 -> 1, alpha 1 -> 0, `to.x = start.x + (rDrift - 0.5) * 50`, `to.y = start.y + 60 + 30 * rFall`, tint `[ 0x4caf50, 0x8bc34a, 0x2e7d32 ][i % 3]`, blend `NORMAL`, duration 650, delay `20 * i`, ease `Sine.easeIn`.
- **LIGHT**: piece 0 `{ texture: 'hitfx-flash', x, y, angle: 0, scaleX: 0.3, scaleY: 0.3, alpha: 1, tint: null, blend: 'ADD', to: { x, y, angle: 0, scaleX: 1.4, scaleY: 1.4, alpha: 0 }, duration: 220, delay: 0, ease: 'Cubic.easeOut' }`. Then sparkles i = 0..4: `rAngle`, `rRadius`; `a = 360 * rAngle`; start `(x + cos(a) * (15 + 30 * rRadius), y + sin(a) * (15 + 30 * rRadius))`, to the same point; texture `hitfx-spark`, angle 0 -> 90, scale 0.2 -> 1, alpha 1 -> 0, tint null, blend `ADD`, duration 300, delay `30 + 40 * i`, ease `Sine.easeOut`.
- **DARKNESS**: puffs i = 0..6: `rAngle`, `rRadius`, `rDistance`; `a = 360 * rAngle`; start `(x + cos(a) * 20 * rRadius, y + sin(a) * 20 * rRadius)`; `k = 25 + 20 * rDistance`; `to.x = start.x + cos(a) * k`, `to.y = start.y + sin(a) * k - 15`; texture `hitfx-smoke`, angle 0 -> 0, scale 0.5 -> 1.6, alpha 0.8 -> 0, tint `[ 0x2b2236, 0x463a58, 0x1a1420 ][i % 3]`, blend `NORMAL`, duration 600, delay `25 * i`, ease `Sine.easeOut`.

**Steps**:

1. Create the branch (Rules).
2. Write `hitEffects.js` as in the Contract.
3. Write `hitEffects.test.js` with the cases below.
4. Run the gate.

**Tests**: unit
**Test cases** (`game/src/domain/combat/hitEffects.test.js`, `describe('hitEffects')`, C = (670, 440)):

1. `maps the five elements to their kinds and anything else to null`: FIRE `slash`, WATER `bubbles`, NATURE `leaves`, LIGHT `flashes`, DARKNESS `smoke`; `'ICE'`, `undefined`, `null` -> `null`.
2. `FIRE: the streak at C, angle -35, from scaleX 0.3 to 1.1 over 260 ms`: `hitEffectPieces('FIRE', C, half)` has length 9; piece 0 `toEqual` the streak object of the Contract with x 670, y 440.
3. `FIRE: flame 0 starts at (617.574, 476.709) and rises 40 px`: piece 1: texture `hitfx-flame`, x closeTo 617.574, y closeTo 476.709, `to.x` closeTo 617.574, `to.y` closeTo 436.709, scaleX 1, scaleY 1, `to.scaleX` 0.3, `to.scaleY` 0.3, alpha 1, `to.alpha` 0, angle 0, `to.angle` 0, tint `0xff4500`, blend `NORMAL`, duration 380, delay 40, ease `Sine.easeOut`.
4. `FIRE: flame 2 at (647.532, 455.732) is gold and flame 7 at (722.426, 403.291) is orange`: piece 3: x closeTo 647.532, y closeTo 455.732, tint `0xffd35c`, delay 60; piece 8: x closeTo 722.426, y closeTo 403.291, tint `0xff8a1f`, delay 110.
5. `FIRE with zero: a flame drifts 10 px left and rises 30 px`: piece 1 `to.x` closeTo 607.574, `to.y` closeTo 446.709.
6. `WATER: 10 bubbles from (655, 440) at scale 0.7 rising to y 385`: with half every piece: texture `hitfx-bubble`, x closeTo 655, y closeTo 440, scaleX 0.7, scaleY 0.7, alpha 0.9, `to` closeTo `{ x: 655, y: 385, scaleX: 0.84, scaleY: 0.84, alpha: 0, angle: 0 }`, tint null, blend `NORMAL`, duration 500, ease `Sine.easeOut`; delays `[ 0, 10, 20, 30, 40, 50, 60, 70, 80, 90 ]`. With zero: piece 0 x 670, y 440, scaleX 0.4, `to.scaleX` closeTo 0.48, `to.x` 658, `to.y` 400.
7. `NATURE: 8 leaves from (670, 415) falling to y 490, turning +180`: with half every piece: texture `hitfx-leaf`, x 670, y 415, angle 180, `to` `{ x: 670, y: 490, angle: 360, scaleX: 1, scaleY: 1, alpha: 0 }`, alpha 1, blend `NORMAL`, duration 650, ease `Sine.easeIn`; tints `[ 0x4caf50, 0x8bc34a, 0x2e7d32, 0x4caf50, 0x8bc34a, 0x2e7d32, 0x4caf50, 0x8bc34a ]`; delays `[ 0, 20, 40, 60, 80, 100, 120, 140 ]`. With zero: piece 0 x 620, y 430, angle 0, `to.x` 595, `to.y` 490, `to.angle` -180.
8. `LIGHT: the burst at C and 5 sparkles 30 px away`: with half: length 6; piece 0 `toEqual` the burst object of the Contract with x 670, y 440; pieces 1 to 5: texture `hitfx-spark`, x closeTo 640, y closeTo 440, `to.x` closeTo 640, `to.y` closeTo 440, angle 0, `to.angle` 90, scaleX 0.2, `to.scaleX` 1, alpha 1, `to.alpha` 0, tint null, blend `ADD`, duration 300, ease `Sine.easeOut`; delays `[ 30, 70, 110, 150, 190 ]`. With zero: piece 1 x 685, y 440.
9. `DARKNESS: 7 puffs from (660, 440) spreading to (625, 425)`: with half every piece: texture `hitfx-smoke`, x closeTo 660, y closeTo 440, scaleX 0.5, alpha 0.8, `to` closeTo `{ x: 625, y: 425, scaleX: 1.6, scaleY: 1.6, alpha: 0, angle: 0 }`, blend `NORMAL`, duration 600, ease `Sine.easeOut`; tints `[ 0x2b2236, 0x463a58, 0x1a1420, 0x2b2236, 0x463a58, 0x1a1420, 0x2b2236 ]`; delays `[ 0, 25, 50, 75, 100, 125, 150 ]`.
10. `an unknown element has no pieces`: `hitEffectPieces('ICE', C, half)` -> `[]`; the random mock is not called.
11. `random is drawn 16, 50, 48, 10 and 21 times`: a `vi.fn(() => 0.5)` per element: FIRE 16, WATER 50, NATURE 48, LIGHT 10, DARKNESS 21 calls.
12. `lifetimes: FIRE 490, WATER 590, NATURE 790, LIGHT 490, DARKNESS 750 ms`: `hitEffectLifetimeMs(hitEffectPieces(e, C, half))` for each; `hitEffectLifetimeMs([])` 0; every piece of every element has a `texture` that is a key of `HIT_TEXTURES` and a `to` with exactly the keys `x, y, angle, scaleX, scaleY, alpha`.
13. `the recoil offset: +10 at 40, -5 at 80, +2 at 120, 0 at 160`: `recoilOffsetAt` of -10, 0, 20, 40, 60, 80, 100, 120, 140, 160, 1000 -> 0, 0, 5, 10, 2.5, -5, -1.5, 2, 1, 0, 0 (closeTo).
14. `the recoil tint lasts from 0 to 80 ms`: `recoilTinted` of -1, 0, 79, 80, 160 -> false, true, true, false, false; `RECOIL.tint` `0xff8080`; `RECOIL.durationMs` 160; `HIT_EFFECT_DEPTH` 0.95; `MAX_LIVE_HIT_EFFECTS` 6; `Object.keys(HIT_TEXTURES)` has length 7.

**Gate**: `cd game && npm test && npm run build`
**Done when**:

- [x] The 14 cases pass with the values above; every existing test still passes.
- [x] Gate passes.

**Commit**: `feat(game): describe the hit effect of each element as data`

---

#### T2: `HitEffects` draws the effects and the recoil with Phaser [x]

**Owner**: game-dev
**Goal**: A Phaser adapter bakes the 7 textures once, draws each piece as an image with one tween, keeps at most 6 effects, runs a restartable recoil that ends at the rest x, and clears everything on demand (HFX-01 AC 1 to 5, 11 and 12, HFX-02 AC 1 and 3 to 5, HFX-04 AC 1, 8 and 9).
**Where**: `game/src/adapters/phaser/hitEffects.js` (new)
**Files**:
- Also creates: `game/src/adapters/phaser/hitEffects.test.js`
- Read first: design § `HitEffects`; `game/src/adapters/phaser/Splash.js:110-120` (`bake`); `game/node_modules/phaser/src/tweens/TweenManager.js:518` (`addCounter`), `game/node_modules/phaser/src/tweens/tween/BaseTween.js:507` (`stop`), `game/node_modules/phaser/src/tweens/tween/Tween.js:247` (`getValue`); T1's `hitEffects.js`
**Depends on**: T1
**Requirement**: HFX-01, HFX-02, HFX-04

**Contract**:

```js
//  The hit effects of hand clicks and the recoil of the monster hit (spec hit-effects). Every piece is an image of a texture baked once
//  per game, moved by exactly one tween, so the pause menu and the story scenes (tweens.paused) hold it. No particle emitter.
import { HIT_EFFECT_DEPTH, HIT_TEXTURES, MAX_LIVE_HIT_EFFECTS, RECOIL, hitEffectKindOf, hitEffectPieces, recoilOffsetAt, recoilTinted } from '../../domain/combat/hitEffects';

export class HitEffects
{
    constructor (scene, random = Math.random)   //  this.scene, this.random, this.live = [] (oldest first), this.recoils = new Map()
    bake ()                                      //  draws each missing key of HIT_TEXTURES once
    play (element, x, y)                         //  -> { element, kind, x, y, parts } | null
    recoil (targets, restX)                      //  key targets[0]; restarts a running recoil of that key
    clear ()                                     //  destroys every live effect, settles every recoil
}
```

Texture drawing in `bake` (one `scene.make.graphics({ add: false })` per missing key, then `generateTexture(key, width, height)` and `destroy()`; all coordinates in the texture's own box):

- `hitfx-slash` (160 x 16): `fillStyle(0xff8a1f, 1)`, `fillPoints([ (0, 8), (80, 0), (160, 8), (80, 16) ], true)`; `fillStyle(0xfff4d6, 1)`, `fillPoints([ (12, 8), (80, 5), (148, 8), (80, 11) ], true)` (points as `{ x, y }`).
- `hitfx-flame` (12 x 16): `fillStyle(0xffffff, 1)`, `fillCircle(6, 10, 6)`, `fillTriangle(0, 10, 12, 10, 6, 0)`.
- `hitfx-bubble` (24 x 24): `fillStyle(0x4fb3ff, 0.35)`, `fillCircle(12, 12, 11)`; `lineStyle(2, 0xbfe9ff, 1)`, `strokeCircle(12, 12, 11)`; `fillStyle(0xffffff, 0.9)`, `fillCircle(8, 8, 3)`.
- `hitfx-leaf` (18 x 10): `fillStyle(0xffffff, 1)`, `fillEllipse(9, 5, 18, 10)`; `lineStyle(1, 0x1b5e20, 1)`, `lineBetween(1, 5, 17, 5)`.
- `hitfx-flash` (64 x 64): `fillStyle(0xfff3b0, 0.15)`, `fillCircle(32, 32, 32)`; `fillStyle(0xfff3b0, 0.3)`, `fillCircle(32, 32, 24)`; `fillStyle(0xffffff, 0.6)`, `fillCircle(32, 32, 16)`; `fillStyle(0xffffff, 1)`, `fillCircle(32, 32, 8)`.
- `hitfx-spark` (20 x 20): `fillStyle(0xfff7c2, 1)`, `fillPoints([ (10, 0), (12.5, 7.5), (20, 10), (12.5, 12.5), (10, 20), (7.5, 12.5), (0, 10), (7.5, 7.5) ], true)`.
- `hitfx-smoke` (40 x 40): `fillStyle(0xffffff, 0.25)`, `fillCircle(20, 20, 20)`; `fillStyle(0xffffff, 0.45)`, `fillCircle(20, 20, 14)`; `fillStyle(0xffffff, 0.7)`, `fillCircle(20, 20, 8)`.

`play`, `recoil` and `clear` exactly as design § `HitEffects`. `play` creates each image with `scene.add.image(p.x, p.y, p.texture).setName(\`hit-fx:${element}\`).setDepth(HIT_EFFECT_DEPTH).setAngle(p.angle).setScale(p.scaleX, p.scaleY).setAlpha(p.alpha).setBlendMode(p.blend)` then `.setTint(p.tint)` only when `p.tint !== null`, and its tween `scene.tweens.add({ targets: image, ...p.to, duration: p.duration, delay: p.delay, ease: p.ease, onComplete })`. The recoil counter is `scene.tweens.addCounter({ from: 0, to: RECOIL.durationMs, duration: RECOIL.durationMs, onUpdate: (tween) => apply(tween.getValue()), onComplete })`; `apply(0)` runs right before it is added. `apply` skips a target whose `scene` is falsy (destroyed) and calls `setTint` / `clearTint` only on a target that has `setTint`.

**Steps**:

1. Write `hitEffects.js` as in the Contract.
2. Write `hitEffects.test.js` with a fake scene (below) and the cases below.
3. Run the gate.

**Fake scene** (in the test file): `textures.exists(key)` reads a `Set` that `generateTexture(key, w, h)` fills and records `{ key, width, height }` in `baked`; `make.graphics` is a `vi.fn` returning an object whose `fillStyle`, `fillPoints`, `fillCircle`, `fillTriangle`, `fillEllipse`, `lineStyle`, `strokeCircle`, `lineBetween` are chainable `vi.fn`s and `destroy` a `vi.fn`; `add.image(x, y, key)` returns `{ x, y, key, scene: {}, name, depth, angle, scaleX, scaleY, alpha, tint: null, blend }` with chainable setters (`setName`, `setDepth`, `setAngle`, `setScale(sx, sy)`, `setAlpha`, `setBlendMode`, `setTint`) and `destroy: vi.fn(() => { image.scene = undefined; })`; `tweens.add` pushes its config into `tweens`; `tweens.addCounter` pushes `{ ...config, stop: vi.fn() }` into `counters` and returns it; `tweens.killTweensOf` is a `vi.fn`. A monster art fake is `{ x: 670, scene: {}, setTint: vi.fn(), clearTint: vi.fn() }`; a body fake `{ x: 670, scene: {} }`; an add body fake `{ x: 480, scene: {} }`. `step(counter, ms)` calls `counter.onUpdate({ getValue: () => ms })`.

**Tests**: unit
**Test cases** (`game/src/adapters/phaser/hitEffects.test.js`, `describe('HitEffects')`, random half unless named):

1. `bakes the 7 textures with their sizes at the first play, once`: after `new HitEffects(scene, half)` `make.graphics` was not called; after `play('FIRE', 670, 440)` `baked` equals the 7 entries of `HIT_TEXTURES` (key, width, height); after a second `play` `baked` still has 7 entries; each graphics `destroy` was called once.
2. `skips a texture that already exists`: the `Set` holds `hitfx-slash` before the first play -> `baked` has 6 entries, none `hitfx-slash`.
3. `FIRE draws 9 images named hit-fx:FIRE at depth 0.95`: `images` length 9, every `name` `hit-fx:FIRE`, every `depth` 0.95; image 0: key `hitfx-slash`, x 670, y 440, angle -35, scaleX 0.3, scaleY 1, alpha 1, blend `NORMAL`, `setTint` never called on it; image 1: key `hitfx-flame`, tint `0xff4500`.
4. `each image gets one tween with its end values, duration, delay and ease`: `tweens` length 9; `tweens[0]` `toMatchObject({ targets: images[0], x: 670, y: 440, angle: -35, scaleX: 1.1, scaleY: 1, alpha: 0, duration: 260, delay: 0, ease: 'Cubic.easeOut' })`; `tweens[8]` `toMatchObject({ targets: images[8], scaleX: 0.3, alpha: 0, duration: 380, delay: 110, ease: 'Sine.easeOut' })`.
5. `LIGHT draws 6 images with blend ADD; WATER 10 bubbles; NATURE 8 leaves; DARKNESS 7 puffs`: four plays on fresh fakes -> image counts 6, 10, 8, 7; names `hit-fx:LIGHT`, `hit-fx:WATER`, `hit-fx:NATURE`, `hit-fx:DARKNESS`; every LIGHT blend `ADD`; every other blend `NORMAL`.
6. `play returns the effect and keeps it live until its last image ends`: `play('WATER', 600, 400)` returns `{ element: 'WATER', kind: 'bubbles', x: 600, y: 400, parts }` with `parts` the 10 images; `live` has length 1; calling `onComplete` of tweens 0 to 8 destroys images 0 to 8 and leaves `live` length 1; `onComplete` of tween 9 -> `live` length 0; every image's `destroy` called once.
7. `an unknown element draws nothing and returns null`: `play('ICE', 670, 440)` -> null; `images` empty; `make.graphics` not called; `live` empty.
8. `a 7th effect destroys the oldest first`: 7 `play('FIRE', 670, 440)` -> `live` length 6; the 9 images of the first effect each `destroy` called once; `killTweensOf` called once with the first effect's `parts` array; no image of effects 2 to 7 destroyed; `images` length 63.
9. `draws with Math.random by default`: `vi.spyOn(Math, 'random').mockReturnValue(0.5)`; `new HitEffects(scene)`; `play('WATER', 670, 440)` -> image 0 x closeTo 655; `Math.random` called 50 times; restore the spy.
10. `the recoil starts at the rest x with the art tinted #ff8080`: `recoil([ art, body ], 670)` -> art.x 670, body.x 670, `art.setTint` last called with `0xff8080`; `counters` length 1, `toMatchObject({ from: 0, to: 160, duration: 160 })`.
11. `the recoil follows the curve: 680 at 40 ms, 665 at 80, 672 at 120`: `step(counter, 40)` -> art.x 680 and body.x 680; `step(.., 80)` -> 665 and 665; `step(.., 120)` -> 672; `step(.., 20)` -> 675.
12. `the tint holds until 80 ms and clears from 80 ms`: `step(.., 79)` -> `art.setTint` last called with `0xff8080` and `clearTint` not called since the reset of the mock; `step(.., 80)` -> `art.clearTint` called.
13. `the recoil ends at exactly the rest x with no tint`: `step(.., 60)`, then `counter.onComplete()` -> art.x 670, body.x 670, `art.clearTint` called; `recoils.size` 0.
14. `a second recoil of the same monster restarts it`: `recoil([ art, body ], 670)`; `step(first, 40)` (680); `recoil([ art, body ], 670)` -> `first.stop` called once; art.x 670; `counters` length 2; `recoils.size` 1; the second counter steps 40 -> 680.
15. `two monsters recoil side by side`: `recoil([ art, body ], 670)`, `recoil([ addBody ], 480)` -> 2 counters, neither `stop` called; stepping the second to 40 -> addBody.x 490, art.x 670.
16. `a destroyed target is not moved`: `recoil([ art, body ], 670)`; `body.scene = undefined`; `step(.., 40)` -> body.x 670, art.x 680.
17. `the recoil never kills the tweens of its targets`: `play('FIRE', 670, 440)`, `recoil([ art, body ], 670)`, a second `recoil([ art, body ], 670)`, `clear()` -> every `killTweensOf` call's argument is an array of effect images (never `art`, `body`, nor an array holding them).
18. `clear destroys every live effect and settles every recoil`: `play('FIRE', ..)`, `play('WATER', ..)`, `recoil([ art, body ], 670)`, `step(.., 40)`, `clear()` -> all 19 images `destroy` called once, `live` `[]`, `killTweensOf` called with each effect's `parts`, the counter's `stop` called once, art.x 670, body.x 670, `art.clearTint` called, `recoils.size` 0.
19. `clear with nothing alive does nothing`: `clear()` on a new instance -> no throw, `killTweensOf` not called.

**Gate**: `cd game && npm test && npm run build`
**Done when**:

- [x] The 19 cases pass; every existing test still passes.
- [x] `git grep -n "particles\|createEmitter" game/src` prints nothing.
- [x] Gate passes.

**Commit**: `feat(game): draw the hit effects and the recoil with tweens`

---

#### T3: A hand click shows the effect and the recoil [x]

**Owner**: game-dev
**Goal**: `hitMonster` plays the leader's effect at the hit point and recoils the monster it hits, before the strike; nothing else plays one; every encounter change, boss timeout, chapter end and shutdown clears them (HFX-01 AC 6 to 10 and 12, HFX-02 AC 1, 2 and 7, HFX-03, HFX-04 AC 4 to 7 and 9).
**Where**: `game/src/adapters/phaser/ClickerGame.js`
**Files**:
- Also changes: `game/src/adapters/phaser/ClickerGame.test.js`
- Read first: design § `ClickerGame`; `ClickerGame.js:52` (`MONSTER`), `:64` (`ADD_BOXES`), `:232-245` (monster parts in `create`), `:278-285` (`shutdown` handler), `:1100-1121` (`clearAdds`), `:1389` (`leaderAttacker`), `:1646-1704` (`hitMonster` to `centreXOf`); `ClickerGame.test.js:1-60` (mocks), `:86` (`heroesResponse`), `:80-84` (`heroEntry`), `:117-271` (`createScene`), `:299-305` (leader change through `heroesGateway.setLeader`), `:1895` (pause on Esc), `:2471` (click with a hero screen open), `:3186` (skill use), `:3555-3600` (`ClickerGame Lyra double click`, `leaderOf`, the roll), `:4469` (`ClickerGame auto click`), `:5625` (`open` of `ClickerGame hero team`), `:6401-6425` (`addsDefinition`, `addsStart`, `addsScene`, `killAdd`, `partsOf`)
**Depends on**: T2
**Requirement**: HFX-01, HFX-02, HFX-03, HFX-04

**Contract** (`ClickerGame.js`):

- Import after `import { HeroUi } from './HeroUi';`: `import { HitEffects } from './hitEffects';`.
- `create`, right after `this.monsterParts.forEach((part) => part.setAlpha(0));`:
  ```js
  //  The effect and the recoil of a hand click (spec hit-effects); they never draw from the combat roll
  this.hitEffects = new HitEffects(this);
  ```
- `shutdown` handler: add `this.hitEffects.clear();` as its first line.
- `clearAdds`: first statement `this.hitEffects.clear();` with the comment `//  Every effect and recoil goes with the encounter (spec hit-effects HFX-04)`.
- `hitMonster`: the add branch becomes `this.chooseTarget(add.monster); this.showHitEffect(pointer.x, pointer.y, add.monster); this.strike(pointer.x, add.monster);`; the main branch `this.chooseTarget(this.monster); this.showHitEffect(pointer.x, pointer.y, this.monster); this.strike(pointer.x, this.monster);`; the last branch:
  ```js
  const target = this.currentTarget();
  const centre = this.bodyCentreOf(target);

  this.showHitEffect(centre.x, centre.y, target);
  this.strike(this.centreXOf(target), target);
  ```
- New methods after `onMiniboss`:
  ```js
  //  The centre of the body of `monster`: where the effect of a click on no monster stands (spec hit-effects Q4)
  bodyCentreOf (monster)
  {
      const add = this.fight?.addOf(monster);

      return add ? { x: ADD_BOXES[add.slot].x, y: ADD_BOXES[add.slot].y } : { x: MONSTER.x, y: MONSTER.y };
  }

  //  The look of a hand click (spec hit-effects): the effect of the leader's element at (x, y) and the recoil of the monster it hits.
  //  It runs before the strike, while an add the click kills still has its body. The auto click, the team and the skills never call it.
  showHitEffect (x, y, monster)
  {
      this.hitEffects.play(this.leaderAttacker().element, x, y);

      const add = this.fight?.addOf(monster);

      if (add)
      {
          const parts = this.addParts.get(add.slot);

          if (parts)
          {
              this.hitEffects.recoil([ parts.body ], ADD_BOXES[add.slot].x);
          }

          return;
      }

      this.hitEffects.recoil([ this.monsterArt, this.monsterBody ], MONSTER.x);
  }
  ```

**Steps**:

1. `ClickerGame.test.js`: after the `vi.mock('phaser', ...)` block add
   ```js
   //  The hit effects record their calls here; their drawing is tested in hitEffects.test.js (spec hit-effects)
   vi.mock('./hitEffects', () => ({
       HitEffects: vi.fn(function (...args)
       {
           this.args = args;
           this.play = vi.fn(() => null);
           this.recoil = vi.fn();
           this.clear = vi.fn();
       })
   }));
   ```
   and `import { HitEffects } from './hitEffects';` with the other imports.
2. Edit `ClickerGame.js` as in the Contract.
3. Add `describe('ClickerGame hit effects (spec hit-effects)', ...)` at the end of `ClickerGame.test.js` with cases 1 to 20 below; add case 21 inside `describe('ClickerGame hero team')` (it needs its `open`) and cases 22 to 25 inside `describe('ClickerGame miniboss adds')` (they need `addsScene`).
4. Run the gate.

**Tests**: unit
**Test cases** (`game/src/adapters/phaser/ClickerGame.test.js`; `fx(ctx)` = `ctx.scene.hitEffects`; `withLeader(id, element)` = `{ leaderId: id, heroes: [ { ...heroEntry(id, { 0: 1 }), element }, ...(id === 'kael' ? [] : [ heroEntry('kael', { 0: 1 }) ]) ] }`):

1. `creates one HitEffects for the scene and gives it no random`: `HitEffects.mock.calls.at(-1)` `toEqual([ ctx.scene ])`.
2. `a hand click on no monster plays FIRE at the main body centre (670, 440)`: `ctx.click()` (pointer 100, 100) -> `fx(ctx).play.mock.calls` `[ [ 'FIRE', 670, 440 ] ]`.
3. `a hand click on the monster plays at the pointer`: `ctx.click({ x: 700, y: 420 })` -> `[ [ 'FIRE', 700, 420 ] ]`.
4. `the main monster recoils its art and its body from 670`: `ctx.click()` -> `fx(ctx).recoil.mock.calls` `[ [ [ ctx.scene.monsterArt, ctx.scene.monsterBody ], 670 ] ]`; `ctx.scene.monsterBody` is `ctx.monster`.
5. to 9. `the leader's element picks the effect: <id> plays <ELEMENT>`: one case each for `kael` FIRE, `orina` WATER, `lyra` NATURE, `seraphine` LIGHT, `vex` DARKNESS: `createScene({ heroes: withLeader(id, element) })`, `ctx.click()` -> `fx(ctx).play.mock.calls[0][0]` is the element.
10. `before the heroes load the effect is FIRE`: `createScene({ heroes: new Promise(() => {}) })`, `ctx.click()` -> `[ [ 'FIRE', 670, 440 ] ]`.
11. `a leader change between two clicks changes the effect`: heroes `{ leaderId: 'kael', heroes: [ heroEntry('kael', { 0: 1 }), { ...heroEntry('vex', { 0: 1 }), element: 'DARKNESS' } ] }`; `ctx.click()`; `heroesGateway.setLeader.mockResolvedValue({ leaderId: 'vex' })`; `await ctx.scene.heroes.setLeader('vex')`; `ctx.click()` -> elements of the two play calls `[ 'FIRE', 'DARKNESS' ]`.
12. `Lyra's double click plays one effect and one recoil`: `createScene({ heroes: withLeader('lyra', 'NATURE') })`, `ctx.dice.value = 0` (the roll of `describe('ClickerGame Lyra double click')`), `ctx.click()` -> `ctx.texts` as `[ text, colour ]` equal `[ [ '1', '#ff8a1f' ], [ '1', '#ff8a1f' ] ]` (two critical hits; NATURE against the default FIRE monster deals x0.5, so 1 x 0.5 x 2 = 1 each), `play` called once with `'NATURE'`, `recoil` called once.
13. `the effect plays before the strike`: `fx(ctx).play.mockImplementation(() => { seen = ctx.texts.length; return null; })`; `ctx.click()` -> `seen` 0 and `ctx.texts` length 1 afterwards.
14. `the killing click still plays its effect and its recoil`: start with `progress()` (monster of 10) and `COMBO` maxed; click until `ctx.scene.monster.dead` -> `play` called once per click including the last; the last `recoil` call targets `[ monsterArt, monsterBody ]`.
15. `the auto click plays nothing`: `createScene({ start: { ...progress(), chapter: 2 } })` (auto click on by default), `ctx.scene.update(0, 500)` -> `ctx.scene.monster.health` below 10 (one auto click landed), `play` and `recoil` not called.
16. `a skill plays nothing`: the setup of `uses the skill of slot 1 on the key 1` (`:3186`), `ctx.scene.useSkill(1)` -> monster health below its start, `play` and `recoil` not called.
17. `a damage-over-time tick plays nothing`: the same setup with a skill that ticks (grep `tick` in `describe('ClickerGame skills')` for the one that lands ticks), `useSkill`, then `ctx.scene.update(0, 1000)` three times -> health falls, `play` and `recoil` not called.
18. `an ignored click plays nothing: paused, hero screen open, dead monster`: three separate `it`s: (a) `ctx.scene.pauseFight()`, `ctx.click()`; (b) a hero screen opened as in `:2471`, `ctx.click()`; (c) monster killed (`ctx.scene.monster.hit(ctx.scene.monster.health); ctx.scene.afterDamage()`), `fx(ctx).play.mockClear()`, `ctx.click()` -> in each, `play` and `recoil` not called after the setup.
19. `a story scene holds clicks: no effect`: `ctx.scene.playStory(STORY_SCENES[0])` (not awaited), `ctx.click()` -> `play` not called.
20. `every encounter change, boss timeout, chapter end and shutdown clears the effects`: four separate `it`s, each after `fx(ctx).clear.mockClear()`: (a) `ctx.scene.showEncounter(ctx.scene.session.encounter())` -> `clear` called once; (b) a boss start `progress(1, 'MINIBOSS')`, `ctx.scene.bossTimedOut()` -> once; (c) `ctx.scene.showEncounter(null)` -> once; (d) `ctx.eventHandlers.shutdown()` -> once.
21. (in `describe('ClickerGame hero team')`) `the team strike adds no effect: one click with Lyra in slot 1 plays once`: `open([ 'lyra', null, null, null ])`, `ctx.click()` -> gold `1` and light-blue `2` shown, `play` called once with `'FIRE'`, `recoil` once; `team(ctx)` -> still once each.
22. (in `describe('ClickerGame miniboss adds')`) `a hand click on Lacaio 1 plays at the pointer and recoils its body from 480`: `addsScene()`, `const body = ctx.scene.addParts.get(1).body`, `ctx.click({ x: 470, y: 350 })` -> `play` `[ [ 'FIRE', 470, 350 ] ]`, `recoil` `[ [ [ body ], 480 ] ]`.
23. `a click on no monster with Lacaio 2 as target plays at (480, 540)`: `ctx.click({ x: 470, y: 530 })` (choose Lacaio 2), `fx(ctx).play.mockClear()`, `ctx.click()` (100, 100) -> `play` `[ [ 'FIRE', 480, 540 ] ]`; last `recoil` targets `[ ctx.scene.addParts.get(2).body ]` with 480.
24. `a click that kills its add still recoils that add's body`: `addsScene({ adds: [ { health: 1, defenseBuff: 30 }, ADD ] })`, `const body = ctx.scene.addParts.get(1).body`, `ctx.click({ x: 470, y: 350 })` -> the add is dead and `recoil` `[ [ [ body ], 480 ] ]`.
25. `a click on the miniboss recoils the main art, not an add`: `ctx.click({ x: 670, y: 440 })` -> `recoil` `[ [ [ ctx.scene.monsterArt, ctx.scene.monsterBody ], 670 ] ]`.

**Gate**: `cd game && npm test && npm run build`
**Done when**:

- [x] The 25 cases (30 `it`s: case 18 is 3 and case 20 is 4) pass; every existing test still passes unchanged.
- [x] Gate passes.
- [x] `graphify update .` run.

**Commit**: `feat(game): show the hit effect and the recoil of a hand click`

---

### Phase 2: Tests in the browser and author check

#### T4: The hit effects in the browser [x]

**Owner**: test-engineer
**Goal**: Every player-visible AC and edge case of HFX-01 to HFX-04 (except the unit-only ones of spec § Edge Cases) is pinned in Chrome with the spec's values.
**Where**: `game/e2e/hitEffects.spec.js` (new)
**Files**:
- Read first: spec § Effect Table, § Examples, § Edge Cases; `game/e2e/teamClickDamage.spec.js:1-145` (`scene`, `health`, `advance`, `texts`, `freeze`, `wake`, `recordShownMonsters`, `recordNumbers`, `startTeam`, `useSkill`, `strike`, `hitAt`, `clickAt`), `:254-275` (skill and damage-over-time scenarios); `game/e2e/minibossAddsTarget.spec.js:13-85` (`addsChapter`, `startAdds`); `game/e2e/support/leader.js` (`openLeaderList`); `game/e2e/support/game.js` (`openMainMenu`)
**Depends on**: T3
**Requirement**: HFX-01, HFX-02, HFX-03, HFX-04

**Helpers** (in the file; copy `startTeam` as `start` with the same options and `startAdds` as they are, plus):

- `pieces(page)`: `scene(page, '(s) => s.children.list.filter((o) => o.name?.startsWith("hit-fx:")).map((o) => ({ name: o.name, texture: o.texture.key, x: o.x, y: o.y, angle: o.angle, depth: o.depth, alpha: o.alpha, scaleX: o.scaleX }))')`.
- `recordEffects(page)`: wraps `s.hitEffects.play` and `s.hitEffects.recoil` (as `recordNumbers` wraps `showDamage`) pushing `{ element, x, y, parts: result?.parts.length ?? 0 }` into `window.__plays` and `{ restX }` into `window.__recoils`; `plays(page)`, `recoils(page)` read them.
- `recordX(page, read)`: `s.events.on('postupdate', () => window.__xs.push(<read>(s)))` with `read` a string such as `'(s) => ({ art: s.monsterArt.x, bar: s.monsterParts[1].x })'`; `xs(page)` reads `window.__xs`.
- `distance(p, x, y)` = `Math.hypot(p.x - x, p.y - y)`.
- `countRolls(page)`: after `openMainMenu` and before the login click, `page.evaluate` wraps `registry.get('services').random` with a counter in `window.__rolls` (the scene captures it at `create`).

**Test cases** (`test.describe` per requirement; the loop sleeps unless the case says `stop: false`; Kael leads, FIRE monster of 1000 with art, chapter 5, unless named):

`describe('The effect of the leader element (HFX-01)')`:
1. `a real mouse click at (700, 420) plays the FIRE effect there` (`stop: false`): `recordEffects`, `clickAt(page, 700, 420)` -> poll `plays` length 1; `element` `FIRE`; `|x - 700| <= 1`, `|y - 420| <= 1`; `parts` 9.
2. `Kael: 9 pieces hit-fx:FIRE, the streak at the click, angle -35` (X1): `hitAt(page, 670, 440)` -> 9 pieces, all `hit-fx:FIRE`, depth 0.95; exactly one `hitfx-slash` at (670, 440) with angle -35; 8 `hitfx-flame`, each `distance <= 65`.
3. `Orina: 10 bubbles hit-fx:WATER within 30 px` (X2): leader `orina` -> 10 pieces `hit-fx:WATER`, texture `hitfx-bubble`, each `distance <= 30`.
4. `Lyra: 8 leaves hit-fx:NATURE above the click` (X3): leader `lyra` -> 8 pieces `hit-fx:NATURE`, texture `hitfx-leaf`, each x in [620, 720] and y in [400, 430].
5. `Seraphine: a burst and 5 sparkles hit-fx:LIGHT` (X4): leader `seraphine` -> 6 pieces `hit-fx:LIGHT`; one `hitfx-flash` at (670, 440); 5 `hitfx-spark` with `distance` in [15, 45].
6. `Vex: 7 puffs hit-fx:DARKNESS within 20 px` (X5): leader `vex` -> 7 pieces `hit-fx:DARKNESS`, texture `hitfx-smoke`, each `distance <= 20`.
7. `a click on no monster plays at the main body centre (670, 440)` (X6): `hitAt(page, 100, 100)` -> the `hitfx-slash` piece at (670, 440).
8. `a leader change between two clicks changes the effect` (`stop: false`): `recordEffects`; `hitAt`; `openLeaderList(page)`, click `leader-entry-vex`, wait for the leader to be Vex (`scene(page, '(s) => s.heroes.leaderId()')` polls `vex`), close Equipe (click `hud-team`); `hitAt` -> `plays` elements `[ 'FIRE', 'DARKNESS' ]`.
9. `Lyra's double click shows one effect` (X8): leader `lyra` (NATURE in the fake backend), default FIRE monster, roll 0; `recordEffects`; `hitAt(page, 670, 440)` -> orange (`#ff8a1f`) texts `[ '1', '1' ]` (two critical hits; NATURE against FIRE deals x0.5, so 1 x 0.5 x 2 = 1 each); `health` 998; 8 pieces `hit-fx:NATURE`; `plays` length 1; `recoils` length 1.
10. `an effect is gone within its lifetime` (`stop: false`): leader `lyra` (790 ms, the longest); `recordEffects`; `clickAt(page, 670, 440)` -> `plays[0].parts` 8; poll `pieces` length 0 within 2000 ms.

`describe('The recoil (HFX-02)')`:
11. `the art recoils right and stops at exactly 670; the bar does not move` (`stop: false`): `recordX(page, '(s) => ({ art: s.monsterArt.x, bar: s.monsterParts[1].x })')`; `clickAt(page, 670, 440)`; wait 400 ms -> max art in (670, 680]; min art >= 665; last art 670; every bar 550.
12. `the art is tinted #ff8080 at the click and not after the recoil`: `hitAt` -> `s.monsterArt.isTinted` true and `s.monsterArt.tintTopLeft` `0xff8080`; `wake`; wait 400 ms -> `isTinted` false; `s.monsterArt.x` 670.
13. `an add recoils from 480 and the main art stays at 670` (X10, `startAdds` with `stop: false`): `recordX(page, '(s) => ({ add: s.addParts.get(1)?.body.x, art: s.monsterArt.x })')`; `clickAt(page, 470, 350)`; wait 400 ms -> max add in (480, 490]; last add 480; every art 670.
14. `two clicks 20 ms apart never push the art past 680 or 665` (`stop: false`): `recordX` art; `hitAt`; wait 20 ms; `hitAt`; wait 400 ms -> max <= 680, min >= 665, last 670.
15. `a killing click: the fade ends and the next monster stands at 670 with no effect` (X12, health 1, `stop: false`): `recordShownMonsters`; `recordEffects`; `clickAt(page, 670, 440)` -> `plays` length 1; poll `shownMonsters` length 1 within 5000 ms with `{ health: 1, dead: false }`; then `s.monsterArt.x` 670, `s.monsterArt.alpha` 1, `pieces` `[]`.

`describe('Only hand clicks (HFX-03)')`:
16. `the auto click plays nothing` (X7): `autoClick: true`, `recordEffects`, `advance(page, 500)` -> health 999; `plays` `[]`; `recoils` `[]`; `pieces` `[]`; `s.monsterArt.x` 670.
17. `the team strike adds no effect` (X11): `team: { boughtSlots: 1, allies: [ 'lyra', null, null, null ] }`, `recordEffects`, `hitAt` -> gold `[ '1' ]`, light-blue `[ '2' ]`; `plays` length 1 (`FIRE`); 9 pieces.
18. `a skill adds no effect`: the setup of `teamClickDamage.spec.js` scenario at `:254` (skill 1), `recordEffects`, `useSkill(page, 1)` -> health below 1000; `plays` `[]`.
19. `a damage-over-time tick adds no effect`: the setup of `teamClickDamage.spec.js:265` (skill 2 and its ticks), `recordEffects` -> health below 1000 after the ticks; `plays` `[]`.
20. `a click with the pause menu open plays nothing`: `s.pauseFight()`, `recordEffects`, `hitAt` -> `plays` `[]`, `pieces` `[]`.
21. `a click with a story scene open plays nothing`: `s.playStory(s.storyScenes.find((x) => x.id === 'prologue'))` (not awaited), `recordEffects`, `hitAt` -> `plays` `[]`.
22. `a click with a hero screen open plays nothing`: open Equipe (`hud-team`), `recordEffects`, `hitAt` -> `plays` `[]`.
23. `a click on a dead monster plays nothing`: health 1; `strike(page)` (kills, through the scene, no effect); `recordEffects`; `hitAt` -> `plays` `[]`.

`describe('Light and tidy (HFX-04)')`:
24. `seven clicks keep six effects: 54 pieces` (X9): 7 `hitAt(page, 670, 440)` -> `pieces` length 54; `s.hitEffects.live.length` 6.
25. `the pause menu holds the effect; it ends after resume` (`stop: false`): `hitAt`; `s.pauseFight()` in the same `evaluate`; snapshot `pieces`; wait 600 ms -> `pieces` equal to the snapshot; `s.resumeFight()`; poll `pieces` length 0 within 3000 ms.
26. `a story scene holds the effect; it ends after the scene closes` (`stop: false`, leader `lyra`): `hitAt` and `s.playStory(<prologue>)` in the same `evaluate`; snapshot; wait 600 ms -> equal; click `story-skip`; poll `pieces` length 0 within 3000 ms.
27. `a new encounter clears the effects and the recoil`: `hitAt`; `s.showEncounter(s.session.encounter())` -> `pieces` `[]`; `s.monsterArt.x` 670; `s.monsterArt.isTinted` false.
28. `a boss timeout clears the effects`: `encounter: 'MINIBOSS'`; `hitAt`; `s.bossTimedOut()` -> `pieces` `[]`; `s.monsterArt.x` 670.
29. `the chapter end clears the effects`: `hitAt`; `s.showEncounter(null)` -> `pieces` `[]`.
30. `the 7 textures are baked and no particle emitter exists`: `hitAt` -> each of `hitfx-slash`, `hitfx-flame`, `hitfx-bubble`, `hitfx-leaf`, `hitfx-flash`, `hitfx-spark`, `hitfx-smoke` passes `s.textures.exists`; `s.children.list.some((o) => o.type === 'ParticleEmitter')` false.
31. `the effects never draw from the combat roll`: `start` with the auto click off and `countRolls` installed between `openMainMenu` and the login click; rolls before and after one `hitAt` -> `hand`; `s.switchAutoClick(true)`; rolls before and after `advance(page, 500)` (exactly one auto click) -> `auto`; `hand > 0` and `hand === auto`.

**Tests**: e2e
**Gate**: `cd game && npm test && npx playwright test e2e/hitEffects.spec.js`
**Done when**:

- [x] The 31 scenarios pass with the exact values above.
- [x] Gate passes.

**Commit**: `test(game): pin the hit effects and the recoil in the browser`

---

#### T5: Author check of the hit effects [x]

**Owner**: test-engineer
**Goal**: Every AC, example and edge case maps to an exact assertion, the riskiest code kills its mutants, and the CI run of the branch head is green (the feature's test gate).
**Where**: `.specs/features/hit-effects/tasks.md` (§ Author check, appended)
**Files**:
- Read first: `.claude/agents/test-engineer.md` (§ Author check), the spec, the tests of T1 to T4, `scripts/sensor.mjs` (format at its top), `CLAUDE.md` § Agent team 4, `.specs/features/team-click-damage/tasks.md` § Author check (layout)
**Depends on**: T4
**Requirement**: HFX-01, HFX-02, HFX-03, HFX-04

**Steps**:

1. Build the AC to assertion table (unit and e2e columns, `file:line`, exact value) covering HFX-01 AC 1 to 12, HFX-02 AC 1 to 7, HFX-03 AC 1 to 4, HFX-04 AC 1 to 9, X1 to X12 and every Edge Case (unit-only ones as spec § Edge Cases names them).
2. Write a scratch `mutants.json` (not committed) with at least: (M1) `strike` calls `showHitEffect` (the auto click plays; T4 scenario 16); (M2) `RECOIL.points` peak `[ 40, 20 ]` (scenario 11); (M3) the recoil `onComplete` without the settle (art left at 670 + last offset; scenarios 11, 12); (M4) `MAX_LIVE_HIT_EFFECTS = 100` (scenario 24); (M5) `HIT_EFFECT_KINDS` WATER -> `leaves` (scenario 3); (M6) `clearAdds` without `this.hitEffects.clear()` (scenario 27); (M7) `new HitEffects(this, this.random)` (scenario 31); (M8) `recoil` restarting with `scene.tweens.killTweensOf(targets)` (scenario 15: the fade of a killing click never ends); (M9) `HIT_EFFECT_DEPTH = 1.5` (unit T2 case 3 and the ui review); (M10) `showHitEffect` called after `strike` (unit T3 cases 13 and 24).
3. Push (`git push origin HEAD:ci/hit-effects`), run the mutants in CI: `gh workflow run tests.yml --ref ci/hit-effects -f mutants="$(cat mutants.json)" -f suites=false`, then `node scripts/ci-wait.mjs ci/hit-effects --event workflow_dispatch` (foreground, `timeout: 600000`).
4. Run `node scripts/ci-wait.mjs ci/hit-effects` (foreground, `timeout: 600000`) for the push run of the branch head: every job green (backend, game unit, e2e 12 shards, deploy).
5. Append § Author check with the table, the mutant results, the CI run ids and the suite totals; any surviving mutant, AC without an exact assertion or red job becomes a fix task listed there with its owner.

**Tests**: e2e + unit (runs the suites in CI, writes no production code)
**Gate**: `node scripts/ci-wait.mjs ci/hit-effects` exits 0
**Done when**:

- [x] Every AC, example and edge case maps to a test; every mutant is killed or a fix task is listed; the CI run of the branch head is green.

**Commit**: `test: author check of the hit effects`

---

### Phase 3: UI review

#### T6: UI review of the five effects and the recoil [x]

**Owner**: ui-artist
**Goal**: Each effect reads as its element (fire slash, water bubbles, falling leaves, flashes of light, smoke), stays under the damage numbers, never hides the monster's health bar or HP text, and the recoil reads as a blow (HFX-01, HFX-02, HFX-04 AC 1).
**Where**: `game/ui-review/hitEffects.shots.js` (new)
**Files**:
- Also creates: `.specs/features/hit-effects/ui-review.html` (from `.claude/templates/ui-review.html`), `.specs/features/hit-effects/ui-review/*.png`
- Read first: `game/ui-review/monsterArt.shots.js` (start of a fight with art), `game/ui-review/techDebtPolish.shots.js:50-60` (`tick`: loop asleep, `game.step(performance.now(), 0)` draws one frame), `game/ui-review/support/shots.js`, spec § Effect Table, § Examples
**Depends on**: T5
**Requirement**: HFX-01, HFX-02, HFX-04

**How each canvas shot freezes an effect** (corrected after the review: `Tween.seek` of Phaser 3.90 throws the effect pieces off their path, so it is not used): start the fight (chapter 5 stage 1 phase 1, FIRE phase monster of 1000 with its art, the leader named), put the loop to sleep, replace `Date.now` by a clock that starts at `scene.tweens.prevTime` (the tween manager reads `Date.now`, not the frame delta), call `scene.hitMonster({ x, y })`, draw a first frame with `game.step(now, 0)` (it only starts the tweens), then draw frames of 16.6 ms with `game.step(now, delta)`, moving the clock by the same delta, until the instant of the shot; restore `Date.now` and shoot. The effect stands within about 5 ms of the named instant; the recoil shot needs nothing else (the counter's `onUpdate` runs on each frame). This is `hitAndStep` in `game/ui-review/hitEffects.shots.js:48-73`.

**Shots** (desktop 1280 x 720 only):

- `01-fire-slash`: Kael, seek 100 ms.
- `02-water-bubbles`: Orina, seek 200 ms.
- `03-nature-leaves`: Lyra, seek 300 ms.
- `04-light-flashes`: Seraphine, seek 100 ms.
- `05-darkness-smoke`: Vex, seek 250 ms.
- `06-recoil-peak`: Kael, seek 40 ms (art at x 680, tinted `#ff8080`).
- `07-rapid-clicks`: Kael, 10 hand clicks at (650 + 5 i, 430 + 3 i), seek 120 ms: 6 effects alive.
- `08-critical-over-slash`: Kael, roll 0 (orange 48 px critical number), seek 100 ms: the number over the streak.
- `09-add-hit`: chapter 11 miniboss with adds (`minibossAddsTarget.spec.js` fixture), Kael, a click at (470, 350) on Lacaio 1, seek 100 ms.
- `10-no-art-monster`: an act 2 phase monster (chapter 6, placeholder box), Vex, seek 250 ms.

**Check against**: spec § Effect Table (shape, colours, counts); each effect identifiable as its element at a glance; the effect never covers the health bar (y 281 to 297) or the HP text; the damage number stays readable over every effect (depth 0.95 under 1); the light flashes do not wash out the monster art; the smoke stays visible on the forest; the recoil shot shows a clear knock-back without the bar moving; shot 07 stays readable. Write each finding with the shot name.

**Tests**: none (review artifact; findings become tasks)
**Gate**: `cd game && npm run ui:shots -- hitEffects`
**Done when**:

- [x] `ui-review.html` lists the 10 shots with `APROVADO`, or each finding as a new task in this file with its owner. Verdict CHANGES REQUESTED (commit ec3a6be9); findings 1 to 4 and the suggestions became T7 to T9.

**Commit**: `docs(ui): review the hit effects`

---

### Phase 4: UI review fixes

#### T7: The five effects, the default point and the tint retuned after the UI review [x]

**Owner**: game-dev
**Goal**: The effects read as the owner asked (a held sword streak with bigger flames, smoke visible on the forest, strong light flashes, full bubbles, larger leaves), the effect of a click on no monster lands on the art's visual centre and the recoil tint lasts 50 ms (spec revision 2: Effect Table, Q4, Q6, Q17; HFX-01 AC 1 to 5, 7 and 11, HFX-02 AC 3, HFX-04 AC 8).
**Where**: `game/src/domain/combat/hitEffects.js`
**Files**:
- Also changes: `game/src/domain/combat/hitEffects.test.js`, `game/src/adapters/phaser/hitEffects.js`, `game/src/adapters/phaser/hitEffects.test.js`, `game/src/adapters/phaser/ClickerGame.js`, `game/src/adapters/phaser/ClickerGame.test.js`
- Read first: spec § Effect Table (revision 2), Q4, Q6, Q17, X1 to X6, X13; design § `hitEffects`, § `HitEffects`, § `ClickerGame` (revision 2 notes); `.specs/features/hit-effects/ui-review.html` (findings 1 to 4); `game/src/domain/combat/hitEffects.js:7-12` (`HIT_TEXTURES`, `RECOIL`), `:18-20` (tints), `:27-48` (`piece`), `:50-165` (the five builders); `game/src/adapters/phaser/hitEffects.js:9-67` (`DRAW`), `:134-150` (the tween of a piece); `game/src/adapters/phaser/ClickerGame.js:237` (the art at y 565, origin (0.5, 1)), `:1069-1086` (`showMonsterArt`), `:1698-1704` (`bodyCentreOf`); `game/src/adapters/phaser/hitEffects.test.js:7-92` (fake scene and fake graphics); `game/src/adapters/phaser/ClickerGame.test.js:196-209` (fake image: `height` from the texture size, `setScale` stores `scale`), `:569-597` (`describe('ClickerGame monster art')` and its `ART` sizes), `:7466-7500` (`describe('ClickerGame hit effects (spec hit-effects)')`)
**Depends on**: T6
**Requirement**: HFX-01, HFX-02, HFX-04

This task changes the existing unit tests it names below (they pin the numbers of revision 1). No other existing test changes.

**Contract** (every number from spec § Effect Table, revision 2):

`game/src/domain/combat/hitEffects.js`:

```js
export const HIT_TEXTURES = {
    'hitfx-slash': { width: 160, height: 24 }, 'hitfx-flame': { width: 18, height: 24 }, 'hitfx-bubble': { width: 24, height: 24 },
    'hitfx-leaf': { width: 18, height: 10 }, 'hitfx-flash': { width: 64, height: 64 }, 'hitfx-spark': { width: 32, height: 32 },
    'hitfx-smoke': { width: 56, height: 56 }
};
export const RECOIL = { points: [ [ 0, 0 ], [ 40, 10 ], [ 80, -5 ], [ 120, 2 ], [ 160, 0 ] ], durationMs: 160, tint: 0xff8080, tintMs: 50 };

const SMOKE_TINTS = [ 0x2b2236, 0x8a78a8, 0x6b5a85 ];
//  The alpha of a piece that must stay visible late (spec hit-effects Effect Table, "alpha Quad.easeIn"): 75% left half-way through
const FADE_LATE = 'Quad.easeIn';
```

- `piece(start, to, look)`: add the field `alphaEase: look.alphaEase ?? null` right after `blend`. The Piece comment above `hitEffectPieces` becomes `//  Piece = { texture, x, y, angle, scaleX, scaleY, alpha, tint (number | null), blend ('NORMAL' | 'ADD'), alphaEase (string | null: null when the alpha follows ease),` and `//            to: { x, y, angle, scaleX, scaleY, alpha }, duration, delay, ease }`.
- **FIRE** streak (piece 0, no random): start `{ x, y, angle: SLASH_ANGLE, scaleX: 1, scaleY: 1, alpha: 1 }`, to `{ angle: SLASH_ANGLE, scaleX: 1.15, scaleY: 0.5, alpha: 0 }`, look `{ texture: 'hitfx-slash', duration: 180, delay: 120, ease: 'Sine.easeIn' }`, with the comment `//  The full blade from the first frame, held 120 ms (it stands still through its delay), then fading`. The 8 flames do not change.
- **WATER**: `const s = 0.6 + 0.8 * random();` (was `0.4 + 0.6`); start alpha `1` (was 0.9). Nothing else changes.
- **NATURE**: start `{ ...start, angle, scaleX: 1.25, scaleY: 1.25 }`; `to` adds `scaleX: 1.25, scaleY: 1.25`. Nothing else changes.
- **LIGHT** burst: start `{ x, y, scaleX: 0.6, scaleY: 0.6, alpha: 1 }`, to `{ scaleX: 2, scaleY: 2, alpha: 0 }`, look `{ texture: 'hitfx-flash', blend: ADD, alphaEase: FADE_LATE, duration: 260, delay: 0, ease: 'Cubic.easeOut' }`. Sparkles: `const reach = 20 + 35 * random();` (was `15 + 30`), start `{ ...start, angle: 0, scaleX: 0.3, scaleY: 0.3, alpha: 1 }`, to `{ angle: 90, scaleX: 1.5, scaleY: 1.5, alpha: 0 }`, look `{ texture: 'hitfx-spark', alphaEase: FADE_LATE, duration: 300, delay: 30 + 40 * i, ease: 'Sine.easeOut' }` (no `blend`: NORMAL).
- **DARKNESS**: start `{ ...start, scaleX: 0.6, scaleY: 0.6, alpha: 1 }`, `to` scale `1.8` (both axes), look adds `alphaEase: FADE_LATE`. Positions, duration 600, delay `25 * i` and ease `Sine.easeOut` do not change.
- The order and count of `random()` calls do not change (FIRE 16, WATER 50, NATURE 48, LIGHT 10, DARKNESS 21).

`game/src/adapters/phaser/hitEffects.js`, `DRAW` (each texture in its own box; points as `{ x, y }`; `hitfx-leaf` does not change):

- `hitfx-slash` (160 x 24): `fillStyle(0xff8a1f, 1)`, `fillPoints([ (0, 12), (80, 0), (160, 12), (80, 24) ], true)`; `fillStyle(0xfff4d6, 1)`, `fillPoints([ (10, 12), (80, 6), (150, 12), (80, 18) ], true)`.
- `hitfx-flame` (18 x 24): `fillStyle(0xffffff, 1)`, `fillCircle(9, 15, 9)`, `fillTriangle(0, 15, 18, 15, 9, 0)`.
- `hitfx-bubble` (24 x 24): `fillStyle(0x4fb3ff, 0.5)`, `fillCircle(12, 12, 11)`; `lineStyle(2, 0xe6f7ff, 1)`, `strokeCircle(12, 12, 11)`; `fillStyle(0xffffff, 0.9)`, `fillCircle(8, 8, 3)`.
- `hitfx-flash` (64 x 64): `fillStyle(0xfff3b0, 0.3)`, `fillCircle(32, 32, 32)`; `fillStyle(0xfff3b0, 0.55)`, `fillCircle(32, 32, 24)`; `fillStyle(0xffffff, 0.85)`, `fillCircle(32, 32, 16)`; `fillStyle(0xffffff, 1)`, `fillCircle(32, 32, 10)`.
- `hitfx-spark` (32 x 32): `const points = [ (16, 2), (19.5, 12.5), (30, 16), (19.5, 19.5), (16, 30), (12.5, 19.5), (2, 16), (12.5, 12.5) ]`; `fillStyle(0xfff7c2, 1)`, `fillPoints(points, true)`; `lineStyle(2, 0xf2b705, 1)`, `strokePoints(points, true)`.
- `hitfx-smoke` (56 x 56): `fillStyle(0xffffff, 0.35)`, `fillCircle(28, 28, 28)`; `fillStyle(0xffffff, 0.6)`, `fillCircle(28, 28, 20)`; `fillStyle(0xffffff, 0.9)`, `fillCircle(28, 28, 12)`.

`play`, the tween of each piece (the only other change of the adapter):

```js
this.scene.tweens.add({
    targets: image,
    ...p.to,
    //  A piece with its own alpha ease keeps its alpha late inside the same one tween (spec hit-effects Effect Table, revision 2)
    alpha: p.alphaEase === null ? p.to.alpha : { value: p.to.alpha, ease: p.alphaEase },
    duration: p.duration,
    delay: p.delay,
    ease: p.ease,
    onComplete: () => { /* unchanged */ }
});
```

`game/src/adapters/phaser/ClickerGame.js`:

- `create`, right after the line that creates `this.monsterArt` (`:237`): `this.monsterArtShown = false;`.
- `showMonsterArt`: in the no-art branch, before `this.monsterArt.setAlpha(0);`, add `this.monsterArtShown = false;`; after `this.monsterArt.setTexture(monsterTextureKey(name));` add `this.monsterArtShown = true;`.
- `bodyCentreOf` becomes:

```js
//  Where the effect of a click on no monster stands (spec hit-effects Q4): the body centre of an add; the visual centre of the painted
//  art of the main monster, which stands on the bottom of the box (its origin is (0.5, 1)); the box centre while it has no art
bodyCentreOf (monster)
{
    const add = this.fight?.addOf(monster);

    if (add)
    {
        return { x: ADD_BOXES[add.slot].x, y: ADD_BOXES[add.slot].y };
    }

    if (this.monsterArtShown)
    {
        return { x: MONSTER.x, y: Math.round(this.monsterArt.y - (this.monsterArt.height * this.monsterArt.scale) / 2) };
    }

    return { x: MONSTER.x, y: MONSTER.y };
}
```

**Steps**:

1. `git switch ci/hit-effects && git pull --rebase origin ci/hit-effects`.
2. Edit `game/src/domain/combat/hitEffects.js` as in the Contract.
3. Re-pin and add the domain cases below in `game/src/domain/combat/hitEffects.test.js`; run `cd game && npx vitest run src/domain/combat/hitEffects.test.js`.
4. Edit `DRAW` and the tween of `play` in `game/src/adapters/phaser/hitEffects.js`.
5. In `game/src/adapters/phaser/hitEffects.test.js` add `strokePoints: chain(),` to the fake graphics (after `strokeCircle: chain(),`), add the helper `const drawnBy = (scene, key) => scene.graphicsList[scene.baked.findIndex((entry) => entry.key === key)];` after `step`, then re-pin and add the adapter cases below; run `cd game && npx vitest run src/adapters/phaser/hitEffects.test.js`.
6. Edit `ClickerGame.js` as in the Contract.
7. Add the scene cases below to `game/src/adapters/phaser/ClickerGame.test.js`.
8. Run the gate; run `graphify update .`.

**Tests**: unit
**Test cases** (C = (670, 440); `half` = `() => 0.5`, `zero` = `() => 0`; `closeTo` = `toBeCloseTo(v, 3)`):

`game/src/domain/combat/hitEffects.test.js` (a re-pinned case keeps its place; a new name replaces the old one):

1. `FIRE: the streak at C, angle -35, full width, held 120 ms then fading over 180 ms` (replaces `FIRE: the streak at C, angle -35, from scaleX 0.3 to 1.1 over 260 ms`): `hitEffectPieces('FIRE', C, half)` has length 9; piece 0 `toEqual({ texture: 'hitfx-slash', x: 670, y: 440, angle: -35, scaleX: 1, scaleY: 1, alpha: 1, tint: null, blend: 'NORMAL', alphaEase: null, to: { x: 670, y: 440, angle: -35, scaleX: 1.15, scaleY: 0.5, alpha: 0 }, duration: 180, delay: 120, ease: 'Sine.easeIn' })`.
2. `FIRE: flame 0 starts at (617.574, 476.709) and rises 40 px` (kept): add `expect(pieces[1].alphaEase).toBeNull()`; every other value stays.
3. `WATER: 10 bubbles from (655, 440) at scale 1 rising to y 385` (replaces `WATER: 10 bubbles from (655, 440) at scale 0.7 rising to y 385`): with half every piece: texture `hitfx-bubble`, x closeTo 655, y closeTo 440, scaleX 1, scaleY 1, alpha 1, alphaEase null, `to` closeTo `{ x: 655, y: 385, scaleX: 1.2, scaleY: 1.2, alpha: 0, angle: 0 }`, tint null, blend `NORMAL`, duration 500, ease `Sine.easeOut`; delays `[ 0, 10, 20, 30, 40, 50, 60, 70, 80, 90 ]`. With zero: piece 0 x 670, y 440, scaleX 0.6, `to.scaleX` closeTo 0.72, `to.x` 658, `to.y` 400.
4. `NATURE: 8 leaves from (670, 415) falling to y 490, turning +180` (kept name): with half every piece: scaleX 1.25, scaleY 1.25, `to` `{ x: 670, y: 490, angle: 360, scaleX: 1.25, scaleY: 1.25, alpha: 0 }`, alphaEase null; the other values stay (x 670, y 415, angle 180, alpha 1, tints, delays, 650 ms, `Sine.easeIn`). With zero: piece 0 x 620, y 430, angle 0, scaleX 1.25, `to.x` 595, `to.y` 490, `to.angle` -180.
5. `LIGHT: the burst at C and 5 sparkles 37.5 px away` (replaces `LIGHT: the burst at C and 5 sparkles 30 px away`): with half: length 6; piece 0 `toEqual({ texture: 'hitfx-flash', x: 670, y: 440, angle: 0, scaleX: 0.6, scaleY: 0.6, alpha: 1, tint: null, blend: 'ADD', alphaEase: 'Quad.easeIn', to: { x: 670, y: 440, angle: 0, scaleX: 2, scaleY: 2, alpha: 0 }, duration: 260, delay: 0, ease: 'Cubic.easeOut' })`; pieces 1 to 5: texture `hitfx-spark`, x closeTo 632.5, y closeTo 440, `to.x` closeTo 632.5, `to.y` closeTo 440, angle 0, `to.angle` 90, scaleX 0.3, scaleY 0.3, `to.scaleX` 1.5, `to.scaleY` 1.5, alpha 1, `to.alpha` 0, tint null, blend `NORMAL`, alphaEase `Quad.easeIn`, duration 300, ease `Sine.easeOut`; delays `[ 30, 70, 110, 150, 190 ]`. With zero: piece 1 x 690, y 440.
6. `DARKNESS: 7 puffs from (660, 440) spreading to (625, 425), alpha 1 fading late` (replaces `DARKNESS: 7 puffs from (660, 440) spreading to (625, 425)`): with half every piece: texture `hitfx-smoke`, x closeTo 660, y closeTo 440, scaleX 0.6, scaleY 0.6, alpha 1, alphaEase `Quad.easeIn`, `to` closeTo `{ x: 625, y: 425, scaleX: 1.8, scaleY: 1.8, alpha: 0, angle: 0 }`, blend `NORMAL`, duration 600, ease `Sine.easeOut`; tints `[ 0x2b2236, 0x8a78a8, 0x6b5a85, 0x2b2236, 0x8a78a8, 0x6b5a85, 0x2b2236 ]`; delays `[ 0, 25, 50, 75, 100, 125, 150 ]`.
7. `lifetimes: FIRE 490, WATER 590, NATURE 790, LIGHT 490, DARKNESS 750 ms` (kept): inside the loop add `expect(Object.keys(p)).toContain('alphaEase')`; after the loop: the `alphaEase` of every piece is `null` for FIRE, WATER and NATURE and `'Quad.easeIn'` for LIGHT and DARKNESS.
8. `the recoil tint lasts from 0 to 50 ms` (replaces `the recoil tint lasts from 0 to 80 ms`): `recoilTinted` of -1, 0, 49, 50, 80, 160 -> `[ false, true, true, false, false, false ]`; `RECOIL.tintMs` 50; `RECOIL.tint` `0xff8080`; `RECOIL.durationMs` 160; `HIT_EFFECT_DEPTH` 0.95; `MAX_LIVE_HIT_EFFECTS` 6; `HIT_TEXTURES` `toEqual` the map of the Contract written out as a literal (7 keys: 160 x 24, 18 x 24, 24 x 24, 18 x 10, 64 x 64, 32 x 32, 56 x 56).
9. The cases `maps the five elements ...`, `FIRE: flame 2 ...`, `FIRE with zero ...`, `an unknown element has no pieces`, `random is drawn 16, 50, 48, 10 and 21 times` and `the recoil offset ...` stay unchanged and pass.

`game/src/adapters/phaser/hitEffects.test.js`:

10. `FIRE draws 9 images named hit-fx:FIRE at depth 0.95` (kept name): the streak `toMatchObject({ key: 'hitfx-slash', x: 670, y: 440, angle: -35, scaleX: 1, scaleY: 1, alpha: 1, blend: 'NORMAL' })` (was scaleX 0.3).
11. `each image gets one tween with its end values, duration, delay and ease` (kept name): `scene.added[0]` `toMatchObject({ targets: scene.images[0], x: 670, y: 440, angle: -35, scaleX: 1.15, scaleY: 0.5, alpha: 0, duration: 180, delay: 120, ease: 'Sine.easeIn' })`; `scene.added[8]` unchanged.
12. `LIGHT draws 6 images, the burst ADD and the sparkles NORMAL; WATER 10 bubbles; NATURE 8 leaves; DARKNESS 7 puffs` (replaces `LIGHT draws 6 images with blend ADD; WATER 10 bubbles; NATURE 8 leaves; DARKNESS 7 puffs`): counts 6, 10, 8, 7 and names as before; LIGHT image 0 blend `ADD`, LIGHT images 1 to 5 blend `NORMAL`; every WATER, NATURE and DARKNESS blend `NORMAL`.
13. New `a piece with alphaEase tweens its alpha with that ease inside its one tween`: `play('DARKNESS', 670, 440)` -> `scene.added` length 7, each `toMatchObject({ alpha: { value: 0, ease: 'Quad.easeIn' }, ease: 'Sine.easeOut', scaleX: 1.8, duration: 600 })`. On a fresh scene `play('LIGHT', 670, 440)` -> `scene.added[0]` `toMatchObject({ alpha: { value: 0, ease: 'Quad.easeIn' }, ease: 'Cubic.easeOut', scaleX: 2, scaleY: 2, duration: 260, delay: 0 })`; `scene.added[1]` `toMatchObject({ alpha: { value: 0, ease: 'Quad.easeIn' }, scaleX: 1.5, angle: 90 })`. On a fresh scene `play('FIRE', 670, 440)` -> `scene.added[0].alpha` `toBe(0)` (a number).
14. New `draws each texture as the spec says`: `play('FIRE', 670, 440)` on a fresh scene (all 7 baked), then with `g = drawnBy(scene, key)`:
    - `hitfx-slash`: `g.fillStyle.mock.calls` `[ [ 0xff8a1f, 1 ], [ 0xfff4d6, 1 ] ]`; `g.fillPoints.mock.calls` `[ [ [ { x: 0, y: 12 }, { x: 80, y: 0 }, { x: 160, y: 12 }, { x: 80, y: 24 } ], true ], [ [ { x: 10, y: 12 }, { x: 80, y: 6 }, { x: 150, y: 12 }, { x: 80, y: 18 } ], true ] ]`.
    - `hitfx-flame`: `g.fillCircle.mock.calls` `[ [ 9, 15, 9 ] ]`; `g.fillTriangle.mock.calls` `[ [ 0, 15, 18, 15, 9, 0 ] ]`.
    - `hitfx-bubble`: `g.fillStyle.mock.calls` `[ [ 0x4fb3ff, 0.5 ], [ 0xffffff, 0.9 ] ]`; `g.lineStyle.mock.calls` `[ [ 2, 0xe6f7ff, 1 ] ]`; `g.strokeCircle.mock.calls` `[ [ 12, 12, 11 ] ]`.
    - `hitfx-flash`: `g.fillStyle.mock.calls` `[ [ 0xfff3b0, 0.3 ], [ 0xfff3b0, 0.55 ], [ 0xffffff, 0.85 ], [ 0xffffff, 1 ] ]`; `g.fillCircle.mock.calls` `[ [ 32, 32, 32 ], [ 32, 32, 24 ], [ 32, 32, 16 ], [ 32, 32, 10 ] ]`.
    - `hitfx-spark`: with `STAR = [ { x: 16, y: 2 }, { x: 19.5, y: 12.5 }, { x: 30, y: 16 }, { x: 19.5, y: 19.5 }, { x: 16, y: 30 }, { x: 12.5, y: 19.5 }, { x: 2, y: 16 }, { x: 12.5, y: 12.5 } ]`: `g.fillStyle.mock.calls` `[ [ 0xfff7c2, 1 ] ]`; `g.fillPoints.mock.calls` `[ [ STAR, true ] ]`; `g.lineStyle.mock.calls` `[ [ 2, 0xf2b705, 1 ] ]`; `g.strokePoints.mock.calls` `[ [ STAR, true ] ]`.
    - `hitfx-smoke`: `g.fillStyle.mock.calls` `[ [ 0xffffff, 0.35 ], [ 0xffffff, 0.6 ], [ 0xffffff, 0.9 ] ]`; `g.fillCircle.mock.calls` `[ [ 28, 28, 28 ], [ 28, 28, 20 ], [ 28, 28, 12 ] ]`.
    - `hitfx-leaf`: `g.fillEllipse.mock.calls` `[ [ 9, 5, 18, 10 ] ]` (unchanged texture).
    - `scene.baked` `toEqual` the 7 `{ key, width, height }` of the Contract's `HIT_TEXTURES`, written out as literals in the order of the map.
15. `the tint holds until 50 ms and clears from 50 ms` (replaces `the tint holds until 80 ms and clears from 80 ms`): `step(.., 49)` -> `art.setTint` last called with `0xff8080` and `art.clearTint` not called since the mock reset; `step(.., 50)` -> `art.clearTint` called.
16. Every other case of the file stays unchanged and passes (`the recoil follows the curve ...` asserts x only).

`game/src/adapters/phaser/ClickerGame.test.js`, inside `describe('ClickerGame hit effects (spec hit-effects)')` (the existing `a hand click on no monster plays FIRE at the main body centre (670, 440)` stays unchanged: its scene has no art, so the point stays the box centre):

17. `a hand click on no monster plays at the art's visual centre (670, 489)`: `createScene({ textures: { 'monster_a1-fire-monster': { width: 512, height: 411 } } })`; `ctx.scene.monsterArt.alpha` 1 (the art is shown); `ctx.click()` -> `fx(ctx).play.mock.calls` `toEqual([ [ 'FIRE', 670, 489 ] ])` (565 - 411 x 0.37109375 / 2 = 488.74, rounded).
18. `the v2 art of an even phase puts the point at (670, 471)`: `createScene({ textures: { 'monster_a1-fire-monster-v2': { width: 512, height: 505 } }, start: progress(1, 'PHASE', 2) })`, `ctx.click()` -> `[ [ 'FIRE', 670, 471 ] ]` (565 - 505 x 0.37109375 / 2 = 471.30, rounded).
19. `an encounter shown without art puts the point back at the box centre (670, 440)`: the scene of case 17; `ctx.scene.showMonsterArt({ kind: 'PHASE', phase: 1, stats: { element: 'ICE' } })` (no art name: the no-art branch); `ctx.click()` -> `[ [ 'FIRE', 670, 440 ] ]`.
20. `a hand click on the art still plays at the pointer`: the scene of case 17; `ctx.click({ x: 700, y: 520 })` -> `[ [ 'FIRE', 700, 520 ] ]`.

**Gate**: `cd game && npm test && npm run build`
**Done when**:

- [x] Cases 1 to 20 pass with the values above; every other existing test passes unchanged.
- [x] `git grep -n "tintMs: 80\|0x1a1420\|0.4 + 0.6" game/src` prints nothing.
- [x] `git grep -n "particles\|createEmitter" game/src` prints nothing.
- [x] Gate passes; `graphify update .` run.

**Commit**: `fix(game): retune the hit effects after the UI review`

---

### Phase 5: Re-pin in the browser and author check

#### T8: The revision 2 numbers in the browser, mutants and a green CI [ ]

**Owner**: test-engineer
**Goal**: Every number that T7 changed is pinned in Chrome with the spec's revision 2 values (Effect Table rows, X1 to X6, X13; HFX-01 AC 1 to 5 and 7, HFX-02 AC 3, HFX-04 AC 8), the mutants of the changed values are killed and the CI run of the branch head is green.
**Where**: `game/e2e/hitEffects.spec.js`
**Files**:
- Also changes: `.specs/features/hit-effects/tasks.md` (§ Author check (T8, revision 2), appended)
- Read first: spec § Effect Table (revision 2, including "On screen at a glance"), X1 to X6, X13, Q4, Q6; T7's Contract above; `game/e2e/hitEffects.spec.js:1-240` (helpers: `PUFF_TINTS` `:20`, `pieces` `:102`, `distance` `:103`, `recordEffects`, `recoilAt`, `specOffset`, `start`, `hitAt`), `:257-355` (the element scenarios and the click on no monster), `:438-452` (the curve scenario), `:719-730` (the textures scenario); `game/ui-review/hitEffects.shots.js:45-73` (`hitAndStep`: the fake `Date.now` clock); `.claude/agents/test-engineer.md` (§ Author check); `scripts/sensor.mjs` (mutants format at its top); this file § Author check (T5) (layout)
**Depends on**: T7
**Requirement**: HFX-01, HFX-02, HFX-04

This task changes the existing scenarios of `game/e2e/hitEffects.spec.js` it names below. No other existing test changes.

**Helpers** (add to `game/e2e/hitEffects.spec.js`, right after `distance`):

```js
//  The effects draw from this random from the next click on (play reads hitEffects.random at each call): r fixed at `value` makes the start
//  of every piece exact (L-081)
const fixEffectRandom = (page, value) => scene(page, `(s) => { s.hitEffects.random = () => ${value}; }`);
//  Draws frames by hand for `ms` with the loop asleep. The Phaser tween manager reads Date.now, so Date.now is a clock that moves 16.6 ms per
//  frame (hitAndStep of game/ui-review/hitEffects.shots.js without the clicks). Tween.seek is not used on the effect pieces: in Phaser 3.90 it
//  throws them off their path. Each call goes on from where the previous one stopped; the pieces stand within about 5 ms of the instant.
const stepBy = (page, ms) => page.evaluate((at) => {
    const game = window.__PHASER_GAME__;
    const s = game.scene.getScene('ClickerGame');
    const realNow = Date.now;
    let clock = s.tweens.prevTime;
    let now = performance.now();

    Date.now = () => clock;
    game.step(now, 0);

    for (let left = at; left > 0; left -= 16.6)
    {
        const delta = Math.min(16.6, left);

        clock += delta;
        now += delta;
        game.step(now, delta);
    }

    Date.now = realNow;
}, ms);
//  The 8 flames of a FIRE effect at C = (670, 440): d = -64 + i x 128 / 7 along -35 degrees
const FLAMES = [
    [ 617.574, 476.709 ], [ 632.553, 466.221 ], [ 647.532, 455.732 ], [ 662.511, 445.244 ],
    [ 677.489, 434.756 ], [ 692.468, 424.268 ], [ 707.447, 413.779 ], [ 722.426, 403.291 ]
];
//  Phaser.BlendModes.NORMAL
const NORMAL = 0;
```

Also: `PUFF_TINTS` (`:20`) becomes `[ 0x2b2236, 0x8a78a8, 0x6b5a85 ]`; the `pieces` helper (`:102`) also maps `scaleY: o.scaleY`.

**Tests**: e2e
**Test cases** (`game/e2e/hitEffects.spec.js`; the loop sleeps unless a case says `stop: false`; Kael leads, FIRE phase monster of 1000 with its art `a1-fire-monster`, chapter 5, unless named; `closeTo` = `toBeCloseTo(v, 2)`):

1. `Kael: 9 pieces hit-fx:FIRE, the streak at the click, angle -35` (X1, kept name): `fixEffectRandom(page, 0.5)` before `hitAt(page, 670, 440)`; add: the streak scaleX 1, scaleY 1, alpha 1; flame i (in `children.list` order) x closeTo `FLAMES[i][0]`, y closeTo `FLAMES[i][1]`, scaleX 1, alpha 1. Every assertion it has stays.
2. `Orina: 10 bubbles hit-fx:WATER within 30 px, full size and opaque` (X2, replaces `Orina: 10 bubbles hit-fx:WATER within 30 px`): `fixEffectRandom(page, 0.5)`; every piece x closeTo 655, y closeTo 440, scaleX 1, scaleY 1, alpha 1; the existing count, name, texture, kind and 30 px assertions stay.
3. `Lyra: 8 leaves hit-fx:NATURE above the click, 25% larger` (X3, replaces `Lyra: 8 leaves hit-fx:NATURE above the click`): `fixEffectRandom(page, 0.5)`; every piece x closeTo 670, y closeTo 415, `Math.abs(angle)` closeTo 180 (Phaser shows 180 as -180), scaleX 1.25, scaleY 1.25, alpha 1; the existing assertions stay.
4. `Seraphine: a burst (ADD) and 5 sparkles (NORMAL) hit-fx:LIGHT` (X4, replaces `Seraphine: a burst and 5 sparkles hit-fx:LIGHT`): `fixEffectRandom(page, 0.5)`; 6 pieces, all `hit-fx:LIGHT`, kind `flashes`; the burst (`hitfx-flash`) x closeTo 670, y closeTo 440, scaleX 0.6, alpha 1, blend `ADD` (1); 5 `hitfx-spark`, each x closeTo 632.5, y closeTo 440, angle 0, scaleX 0.3, alpha 1, blend `NORMAL` (0), `distance` from (670, 440) in [20, 55]. The old assertion "every piece blend ADD" is removed.
5. `Vex: 7 puffs hit-fx:DARKNESS within 20 px, opaque, with light purples` (X5, replaces `Vex: 7 puffs hit-fx:DARKNESS within 20 px`): `fixEffectRandom(page, 0.5)`; every piece x closeTo 660, y closeTo 440, scaleX 0.6, alpha 1; tints `[ 0, 1, 2, 3, 4, 5, 6 ].map((i) => PUFF_TINTS[i % 3])` with the new `PUFF_TINTS`; the existing count, name, texture, kind and 20 px assertions stay.
6. `a click on no monster plays at the art's visual centre (670, 489)` (X6, replaces `a click on no monster plays at the main body centre (670, 440)`): `scene(page, '(s) => s.monsterArt.texture.key')` is `monster_a1-fire-monster`; `hitAt(page, 100, 100)` -> one `hitfx-slash` piece, x closeTo 670, y `toBe(489)`.
7. New `a click on no monster without art plays at the box centre (670, 440)` (X13): `start(page, { chapter: 6 })`; `s.monsterArt.alpha` 0 and `s.monsterBody.alpha` 1; `hitAt(page, 100, 100)` -> one `hitfx-slash` piece, x closeTo 670, y `toBe(440)`.
8. `the art and the body follow the curve of the spec: +10 at 40 ms, -5 at 80, +2 at 120, tinted before 50` (replaces `... tinted before 80`): the same loop with `expect(at.tinted).toBe(at.counter < 50)`.
9. New `the streak holds full width for 120 ms, then fades and is gone by 320 ms` (X1): `fixEffectRandom(page, 0.5)`; `hitAt(page, 670, 440)`; `stepBy(page, 100)` -> the `hitfx-slash` piece scaleX 1, alpha 1; `stepBy(page, 100)` -> its alpha greater than 0.5 and less than 1 (spec: 0.77 at 200 ms), its scaleX greater than 1; `stepBy(page, 120)` -> no `hitfx-slash` piece and 8 `hitfx-flame` pieces.
10. New `the light burst stays bright half-way: alpha at least 0.7 at 130 ms` (X4): `start(page, { leader: 'seraphine' })`; `hitAt(page, 670, 440)`; `stepBy(page, 130)` -> the `hitfx-flash` piece alpha at least 0.7 and less than 1 (spec: 0.75), scaleX greater than 0.6.
11. New `the smoke stays thick half-way: the first puff at alpha at least 0.7 at 300 ms` (X5): `start(page, { leader: 'vex' })`; `hitAt(page, 670, 440)`; `stepBy(page, 300)` -> the first `hit-fx:DARKNESS` piece alpha at least 0.7 and less than 1 (spec: 0.75), scaleX greater than 0.6.
12. `the 7 textures are baked at their sizes and no particle emitter exists` (replaces `the 7 textures are baked and no particle emitter exists`): for each key `s.textures.exists(key)` true and `s.textures.get(key).getSourceImage()` width and height: `hitfx-slash` 160 x 24, `hitfx-flame` 18 x 24, `hitfx-bubble` 24 x 24, `hitfx-leaf` 18 x 10, `hitfx-flash` 64 x 64, `hitfx-spark` 32 x 32, `hitfx-smoke` 56 x 56; no `ParticleEmitter`.
13. Every other scenario of the file stays unchanged and passes.

**Steps**:

1. `git switch ci/hit-effects && git pull --rebase origin ci/hit-effects`.
2. Add the helpers and change the scenarios as above; run `cd game && npx playwright test e2e/hitEffects.spec.js` until it passes (this one file only).
3. Write a scratch `mutants.json` (not committed) in the format at the top of `scripts/sensor.mjs` with: (M14) the streak `delay: 120` -> `0` (case 9); (M15) the streak start `scaleX: 1` -> `0.3` (case 1); (M16) DARKNESS without `alphaEase` (case 11); (M17) `SMOKE_TINTS[1]` `0x8a78a8` -> `0x463a58` (case 5); (M18) `tintMs: 50` -> `80` (case 8); (M19) `bodyCentreOf` always `{ x: MONSTER.x, y: MONSTER.y }` for the main monster (case 6); (M20) `bodyCentreOf` without the `this.monsterArtShown` check (case 7); (M21) the LIGHT burst without `alphaEase` (case 10); (M22) the sparkles with `blend: ADD` (case 4); (M23) WATER scale `0.4 + 0.6 * random()` (case 2); (M24) NATURE scale 1 (case 3); (M25) `'hitfx-smoke': { width: 40, height: 40 }` (case 12); (M26) the adapter tween with `alpha: p.to.alpha` for every piece (cases 10 and 11; unit T7 case 13).
4. Commit the e2e file (Commit below) and push: `git push origin HEAD:ci/hit-effects`.
5. Run the mutants in CI: `gh workflow run tests.yml --ref ci/hit-effects -f mutants="$(cat mutants.json)" -f suites=false`, then `node scripts/ci-wait.mjs ci/hit-effects --event workflow_dispatch` (foreground, `timeout: 600000`).
6. Run `node scripts/ci-wait.mjs ci/hit-effects` (foreground, `timeout: 600000`) for the push run of the branch head: every job green (backend, game unit, e2e 12 shards, deploy).
7. Append `## Author check (T8, test-engineer, revision 2)` to this file: the revision 2 rows of the AC to assertion table (`file:line`, exact value) for HFX-01 AC 1 to 5, 7 and 11, HFX-02 AC 3, HFX-04 AC 8, X1 to X6 and X13; the mutant table (M14 to M26: change, command, result); the CI run ids and the suite totals. A surviving mutant, an AC without an exact assertion or a red job becomes a fix task listed there with its owner. Mark T8 `[x]`, commit (`test: author check of the hit effects, revision 2`) and push to `ci/hit-effects`.

**Gate**: `cd game && npx playwright test e2e/hitEffects.spec.js` locally, then `node scripts/ci-wait.mjs ci/hit-effects` exits 0
**Done when**:

- [ ] Cases 1 to 12 pass with the values above and every other scenario of the file passes.
- [ ] M14 to M26 are killed, or each survivor is listed as a fix task with its owner (a mutant equivalent in the browser names its unit twin, killed).
- [ ] The push run of the branch head is green on every job; its run id is in § Author check (T8).

**Commit**: `test(game): pin the retuned hit effects in the browser`

---

### Phase 6: UI review, revision 2

#### T9: UI review of the retuned effects (revision 2) [x]

**Owner**: ui-artist
**Goal**: The five effects read as the owner asked (a sword slash streak with flames, bubbles, falling leaves, flashes of light, smoke) with the revision 2 numbers; findings 1 to 4 and the three suggestions taken (spec Q17) are checked one by one; the verdict is APROVADO or each new finding is a task (HFX-01, HFX-02, HFX-04 AC 1).
**Where**: `game/ui-review/hitEffects.shots.js`
**Files**:
- Also changes: `.specs/features/hit-effects/ui-review.html` (rewritten as revision 2 from `.claude/templates/ui-review.html`), `.specs/features/hit-effects/ui-review/*.png` (the shots, overwritten)
- Read first: spec § Effect Table (revision 2, "On screen at a glance"), Q4, Q6, Q17, Q18, X1 to X6, X13; the revision 1 `ui-review.html` (findings 1 to 4, suggestions); `game/ui-review/hitEffects.shots.js` (all: `start`, `hitAndStep`, `crop`, `CASES`)
**Depends on**: T8
**Requirement**: HFX-01, HFX-02, HFX-04

**Shot changes** in `game/ui-review/hitEffects.shots.js` (desktop 1280 x 720 only; every shot keeps `hitAndStep`, never `Tween.seek`):

- `01-fire-slash` to `05-darkness-smoke`, `01c-fire-slash-start`, `06-recoil-peak` and `08-critical-over-slash`: the click moves from (670, 440) to (670, 489), the art's visual centre (a player clicks on the monster). The instants stay: 01 100 ms, 02 200 ms, 03 300 ms, 04 100 ms, 05 250 ms, 01c 30 ms, 06 40 ms, 08 100 ms.
- New `01d-fire-slash-fade`: Kael, click (670, 489), 200 ms, crop only (the streak fading).
- New `06b-recoil-tint-end`: Kael, click (670, 489), 60 ms, full shot (the art at x 672.5 with no tint).
- New `11-click-beside`: Kael, click (100, 100) (on no monster), 100 ms, full shot and crop (the effect on the fox at (670, 489), not above its head).
- `07-rapid-clicks`, `09-add-hit` and `10-no-art-monster` do not change.

**Check against** (each with its shot name in the review):

- Finding 1 (01, 01c, 01d): the streak is a 160 x 24 px blade crossing the click at -35 degrees from the first frame, still at full strength at 100 ms and fading at 200 ms; 18 x 24 px flames rise from it. It reads as a sword slash with flames.
- Finding 2 (05, 10): the puffs are visible on the forest at 250 ms, light purples `#8a78a8` and `#6b5a85` among the dark `#2b2236`; 34 px at the start, up to 101 px.
- Finding 3 (04): the burst is visible at 100 ms over the art (38 to 128 px, larger white core) and the gold-outlined sparkles read on the light background.
- Finding 4 (02): the bubbles have body (fill alpha 0.5, lighter ring `#e6f7ff`), 14 to 34 px at the start.
- Suggestions: the leaves are 25% larger (03); the tint is gone at 60 ms (06b) while the knock-back still reads at 40 ms (06); a click beside the monster puts the effect on the fox's centre (11). The cap of 6 effects stays (spec Q18): shot 07 is judged as in revision 1.
- Unchanged checks: no effect covers the health bar (y 281 to 297) or the HP text; every damage number reads over every effect (08); nothing in English on screen.

**Tests**: none (review artifact; findings become tasks)
**Gate**: `cd game && npm run ui:shots -- hitEffects`
**Done when**:

- [x] `ui-review.html` (revision 2) names each revision 1 finding and taken suggestion with its shot and says resolved or not, and its verdict is APROVADO, or each new finding is a new task in this file with its owner.
- [x] The shots file and the PNGs are committed and pushed to `ci/hit-effects`.

**Commit**: `docs(ui): review the retuned hit effects (revision 2)`

---

### Phase 7: Suggestions A and B, revision 3 (light path)

#### T10: Flames of varied size off the blade line and a soft smoke core [x]

**Owner**: game-dev
**Goal**: The FIRE flames no longer stand in a straight row of equal drops (each gets its own size 0.7 to 1.3 and its own side offset -10 to +10 px across the streak) and the DARKNESS puffs lose their near-opaque core (texture alpha 0.35 at the rim climbing to 0.657 at the centre), with the effects still off the combat roll (spec Q19, Q20, § Effect Table revision 3; HFX-01 AC 1, 5 and 11, HFX-04 AC 8 and 9).
**Where**: `game/src/domain/combat/hitEffects.js`
**Files**:
- Also changes: `game/src/domain/combat/hitEffects.test.js`, `game/src/adapters/phaser/hitEffects.js`, `game/src/adapters/phaser/hitEffects.test.js`, `.specs/features/hit-effects/tasks.md` (T10 ticked)
- Read first: spec § Effect Table (FIRE flames row, DARKNESS row, the random draws line and the stacked alpha rule below the table), Q19, Q20; design § `hitEffects` (FIRE rule, revision 3) and § `HitEffects` (`bake`, revision 3); `game/src/domain/combat/hitEffects.js:14` (`RADIANS`), `:22` (`SLASH_ANGLE`), `:54-78` (`fire`); `game/src/adapters/phaser/hitEffects.js:62-70` (`DRAW['hitfx-smoke']`); `game/src/domain/combat/hitEffects.test.js:7-10` (`C`, `half`, `zero`, `closeTo`), `:37-82` (the FIRE flame cases), `:227-239` (the random draws case); `game/src/adapters/phaser/hitEffects.test.js:98` (`drawnBy`), `:210-264` (`draws each texture as the spec says`, smoke lines `:251-254`)
**Depends on**: T9
**Requirement**: HFX-01, HFX-04

Paths in this task are from the worktree root `C:/Users/Internal.IT/Developer/igp-polish` (branch `ci/hit-effects-polish`); never edit the main checkout `C:/Users/Internal.IT/Developer/infinity-grove-phaser`. This task changes only the existing unit tests it names below. No file under `game/e2e/` or `game/ui-review/` changes, and `game/src/adapters/phaser/ClickerGame.js` and its test do not change (`ClickerGame.test.js` mocks `./hitEffects`).

**Contract** (every number from spec § Effect Table, revision 3):

`game/src/domain/combat/hitEffects.js`, right after `const SLASH_ANGLE = -35;`:

```js
//  The side of the streak: its direction turned +90 degrees on screen, down-right, (0.573576, 0.819152)
const SIDE = { x: -Math.sin(SLASH_ANGLE * RADIANS), y: Math.cos(SLASH_ANGLE * RADIANS) };
```

The flame loop of `fire` becomes (the streak, piece 0, does not change):

```js
for (let i = 0; i < 8; i++)
{
    const d = -64 + i * 128 / 7;
    const drift = random();
    const rise = random();
    //  Each flame its own size and its own side of the streak, so the 8 do not stand in a row (spec hit-effects Q19, revision 3)
    const s = 1 + (random() - 0.5) * 0.6;
    const side = (random() - 0.5) * 20;
    const start = {
        x: x + d * Math.cos(SLASH_ANGLE * RADIANS) + side * SIDE.x,
        y: y + d * Math.sin(SLASH_ANGLE * RADIANS) + side * SIDE.y
    };

    pieces.push(piece(
        { ...start, scaleX: s, scaleY: s },
        { x: start.x + (drift - 0.5) * 20, y: start.y - (30 + rise * 20), scaleX: 0.3 * s, scaleY: 0.3 * s },
        { texture: 'hitfx-flame', tint: FLAME_TINTS[i % 3], duration: 380, delay: 40 + 10 * i, ease: 'Sine.easeOut' }
    ));
}
```

- Draw order per flame: drift, rise, size, side (4 draws; FIRE 32 draws per effect). The draws come only from the `random` argument (in the game the `HitEffects` random, `Math.random`), never `services.random`: no other file changes for this.
- With `r = 0.5`: `s` is exactly 1, `side` exactly 0, so every flame keeps its revision 2 start point, scale 1 and end scale 0.3.
- WATER, NATURE, LIGHT, DARKNESS, the streak, `HIT_TEXTURES`, `RECOIL` and the lifetimes do not change.

`game/src/adapters/phaser/hitEffects.js`, `DRAW['hitfx-smoke']` becomes (no other texture changes):

```js
'hitfx-smoke': (graphics) =>
{
    //  A soft puff: a rim of alpha 0.35, then 5 rings of 0.12 that stack to 0.657 at the centre, no hard dark core (spec hit-effects Q19, revision 3)
    graphics.fillStyle(0xffffff, 0.35);
    graphics.fillCircle(28, 28, 28);

    for (const radius of [ 24, 20, 16, 12, 8 ])
    {
        graphics.fillStyle(0xffffff, 0.12);
        graphics.fillCircle(28, 28, radius);
    }
}
```

**e2e impact** (checked against `game/e2e/hitEffects.spec.js` at `64a1a659`; T10 breaks no e2e line):

- `:264-277` (`Kael: 9 pieces hit-fx:FIRE ...`): `:275` asserts every flame within 65 px of (670, 440); the farthest a flame can stand is sqrt(64² + 10²) = 64.7765 px (d = ±64, side ±10), so it holds for any `r`. `:277` (flame tints) is unchanged.
- `:329-342` (`Vex: 7 puffs ...`): the texture key `hitfx-smoke`, positions and tints do not change.
- `:719-730` (the 7 textures baked): the keys and the 56 x 56 size do not change.
- T8's planned scenarios stay valid: case 1 (`FLAMES` positions, scaleX 1, alpha 1 at `fixEffectRandom(page, 0.5)`: r = 0.5 gives side 0 and scale 1), case 9 (8 flames left at 320 ms: delays and durations unchanged), case 11 (a piece alpha, not the texture), case 12 (`hitfx-smoke` 56 x 56).
- If a scenario of that file fails after the orchestrator merges `ci/hit-effects` and `ci/hit-effects-polish`, report it with `file:line`; do not change it in this task.

**Steps**:

1. `cd C:/Users/Internal.IT/Developer/igp-polish && git switch ci/hit-effects-polish && git pull --rebase origin ci/hit-effects-polish`.
2. Add `SIDE` and replace the flame loop of `fire` in `game/src/domain/combat/hitEffects.js` as in the Contract.
3. In `game/src/domain/combat/hitEffects.test.js` re-pin cases 2 and 4 and add case 3 below (case 3 goes right after case 2); run `cd game && npx vitest run src/domain/combat/hitEffects.test.js`.
4. Replace `DRAW['hitfx-smoke']` in `game/src/adapters/phaser/hitEffects.js` as in the Contract.
5. In `game/src/adapters/phaser/hitEffects.test.js` re-pin case 6 and add case 7 right after it; run `cd game && npx vitest run src/adapters/phaser/hitEffects.test.js`.
6. Run the gate; run `graphify update .` from the worktree root.
7. Mark T10 `[x]` in this file; commit by path (the 4 game files and this file) with the message under **Commit**, checked with `py -3 .claude/skills/tlc-spec-driven/scripts/check_commit.py --message "<msg>"`, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; push: `git push origin HEAD:ci/hit-effects-polish`.

**Tests**: unit
**Test cases** (C = (670, 440); `half` = `() => 0.5`, `zero` = `() => 0`; `closeTo` = `toBeCloseTo(v, 3)`):

`game/src/domain/combat/hitEffects.test.js`:

1. Kept unchanged, must pass: `FIRE: the streak at C, angle -35, full width, held 120 ms then fading over 180 ms`, `FIRE: flame 0 starts at (617.574, 476.709) and rises 40 px` (with half: scaleX 1, scaleY 1, `to.scaleX` 0.3, `to.scaleY` 0.3 by `toBe`), `FIRE: flame 2 at (647.532, 455.732) is gold and flame 7 at (722.426, 403.291) is orange`, `lifetimes: FIRE 490, WATER 590, NATURE 790, LIGHT 490, DARKNESS 750 ms`.
2. `FIRE with zero: flame 0 at scale 0.7, 10 px above the streak, drifts 10 px left and rises 30 px` (replaces `FIRE with zero: a flame drifts 10 px left and rises 30 px`): `const pieces = hitEffectPieces('FIRE', C, zero)`; flame 0 = `pieces[1]`: x closeTo 611.8385, y closeTo 468.5174, `to.x` closeTo 601.8385, `to.y` closeTo 438.5174, scaleX closeTo 0.7, scaleY closeTo 0.7, `to.scaleX` closeTo 0.21, `to.scaleY` closeTo 0.21, `Math.hypot(x - 670, y - 440)` closeTo 64.7765 and at most 65; flame 7 = `pieces[8]`: x closeTo 716.69, y closeTo 395.0996, scaleX closeTo 0.7.
3. New `FIRE: each flame draws drift, rise, size, side; sizes 0.7 to 1.225, sides +7.5 to -10 px across the streak`: the random

    ```js
    const draws = [];

    for (let i = 0; i < 8; i++)
    {
        draws.push(0.5, 0.5, i / 8, (7 - i) / 8);
    }

    const random = vi.fn(() => draws.shift());
    ```

    `const flames = hitEffectPieces('FIRE', C, random).slice(1)`, `const onStreak = hitEffectPieces('FIRE', C, half).slice(1)`, `const SIDE = { x: 0.573576, y: 0.819152 }`, `const ALONG = { x: 0.819152, y: -0.573576 }`. Expect: `random` called 32 times; for each flame i (0 to 7), with `dx = flames[i].x - onStreak[i].x`, `dy = flames[i].y - onStreak[i].y`:
    - scaleX and scaleY closeTo `[ 0.7, 0.775, 0.85, 0.925, 1, 1.075, 1.15, 1.225 ][i]`;
    - `to.scaleX` and `to.scaleY` closeTo `[ 0.21, 0.2325, 0.255, 0.2775, 0.3, 0.3225, 0.345, 0.3675 ][i]`;
    - `dx * SIDE.x + dy * SIDE.y` closeTo `[ 7.5, 5, 2.5, 0, -2.5, -5, -7.5, -10 ][i]` (the side offset);
    - `dx * ALONG.x + dy * ALONG.y` closeTo 0 (no move along the streak);
    - `to.x` closeTo `flames[i].x` (drift 0.5), `to.y` closeTo `flames[i].y - 40` (rise 0.5);
    - tint `[ 0xff4500, 0xff8a1f, 0xffd35c, 0xff4500, 0xff8a1f, 0xffd35c, 0xff4500, 0xff8a1f ][i]`, delay `40 + 10 * i`, duration 380, ease `Sine.easeOut`, texture `hitfx-flame`.
4. `random is drawn 32, 50, 48, 10 and 21 times` (replaces `random is drawn 16, 50, 48, 10 and 21 times`): the same loop with `{ FIRE: 32, WATER: 50, NATURE: 48, LIGHT: 10, DARKNESS: 21 }`.
5. Every other case of the file stays unchanged and passes.

`game/src/adapters/phaser/hitEffects.test.js`:

6. `draws each texture as the spec says` (kept name): only its two `hitfx-smoke` lines change: `smoke.fillStyle.mock.calls` `toEqual([ [ 0xffffff, 0.35 ], [ 0xffffff, 0.12 ], [ 0xffffff, 0.12 ], [ 0xffffff, 0.12 ], [ 0xffffff, 0.12 ], [ 0xffffff, 0.12 ] ])`; `smoke.fillCircle.mock.calls` `toEqual([ [ 28, 28, 28 ], [ 28, 28, 24 ], [ 28, 28, 20 ], [ 28, 28, 16 ], [ 28, 28, 12 ], [ 28, 28, 8 ] ])`. Every other line of the case stays.
7. New `the smoke puff is soft: alpha 0.35 at the rim, at most 0.08 more a ring, 0.657 at the centre`: a fresh `createScene()`, `new HitEffects(scene, half).play('DARKNESS', 670, 440)`, `const smoke = drawnBy(scene, 'hitfx-smoke')`, then the stacked alpha of the spec (canvas source-over):

    ```js
    let clear = 1;
    const stacked = smoke.fillStyle.mock.calls.map(([ , alpha ]) => 1 - (clear *= 1 - alpha));
    ```

    Expect: `stacked` has length 6 and each value closeTo `[ 0.35, 0.428, 0.4966, 0.557, 0.6102, 0.657 ][k]`; for k = 1 to 5 `stacked[k] - stacked[k - 1]` is greater than 0 and at most 0.08; `stacked[5]` less than 0.7 (revision 2 stacked to 0.974); `smoke.fillCircle.mock.calls.map(([ , , radius ]) => radius)` `toEqual([ 28, 24, 20, 16, 12, 8 ])`; every `fillStyle` colour is `0xffffff`.
8. Every other case of the file stays unchanged and passes (`each image gets one tween ...` reads flame 7 at half: scaleX 0.3; `draws with Math.random by default` plays WATER: 50 draws).

**Gate**: `cd game && npm test`
**Done when**:

- [ ] Cases 1 to 8 pass with the values above; every other existing test passes unchanged.
- [ ] `git grep -n "fillStyle(0xffffff, 0.6)" game/src` prints nothing (the old middle ring is gone).
- [ ] `git grep -n "particles\|createEmitter" game/src` prints nothing.
- [ ] `git diff --stat HEAD~1 HEAD -- game/e2e game/ui-review game/src/adapters/phaser/ClickerGame.js game/src/adapters/phaser/ClickerGame.test.js` prints nothing.
- [ ] Gate passes; `graphify update .` run; the commit is pushed to `origin/ci/hit-effects-polish`.

**Commit**: `fix(game): vary the fire flames and soften the darkness smoke`

---

#### T11: UI review of the varied flames and the soft smoke (revision 3) [x]

**Owner**: ui-artist
**Goal**: Suggestion A (flames no longer a straight row of equal drops) and suggestion B (soft smoke, no ink hole) are checked on fresh shots, with revision 1 finding 2 (smoke visible on the forest) still resolved; the verdict is APROVADO or each new finding is a task (spec Q19; HFX-01 AC 1 and 5).
**Where**: `.specs/features/hit-effects/ui-review.html`
**Files**:
- Also changes: `.specs/features/hit-effects/ui-review/01-fire-slash-desktop.png`, `01-fire-slash-crop-desktop.png`, `05-darkness-smoke-desktop.png`, `05-darkness-smoke-crop-desktop.png`, `10-no-art-monster-desktop.png` (overwritten by the shots); `.specs/features/hit-effects/tasks.md` (T11 ticked)
- Read first: spec Q19, § Effect Table (FIRE flames row, DARKNESS row, "On screen at a glance" revision 3); the revision 2 `ui-review.html` (suggestions A and B, finding 2 of revision 1); `game/ui-review/hitEffects.shots.js:81-98` (`CASES`: 01 Kael at 100 ms, 05 Vex at 250 ms, both clicked at (670, 489)), `:159-164` (10: Vex, chapter 6, no art, (670, 440), 250 ms)
**Depends on**: T10
**Requirement**: HFX-01

Works in the worktree `C:/Users/Internal.IT/Developer/igp-polish` on `ci/hit-effects-polish`, on top of T10. The shots file does not change. Only shots 01, 01b (`01-fire-slash-crop`), 05, 05b (`05-darkness-smoke-crop`) and 10 are retaken: `cd game && npm run ui:shots -- hitEffects -g "01-fire-slash|05-darkness-smoke|10-no-art-monster"` (the pattern does not match `01c-fire-slash-start` or `01d-fire-slash-fade`). Every other revision 2 PNG and its verdict stay as they are; `ui-review.html` revision 3 says so.

**Check against** (each with its shot name in the review):

- Suggestion A (01, 01b): at 100 ms the 8 flames differ in size (12.6 x 16.8 to 23.4 x 31.2 px at their start, smaller as they rise) and stand at different distances to either side of the blade (up to 10 px), not one straight row of equal drops; they still read as flames rising from a sword slash; the blade is unchanged (160 x 24 px, -35 degrees, cream core).
- Suggestion B (05, 05b, 10): at 250 ms each puff reads as soft smoke whose opacity climbs gently towards its centre; no dark disc with a hard edge (no ink hole). The puffs stay visible on the forest (05, 05b) and over the placeholder box (10): revision 1 finding 2 stays resolved.
- Unchanged checks: the damage number reads over the effect (01); no effect covers the health bar (y 281 to 297) or the HP text; nothing in English on screen.
- If the dark puffs (`#2b2236`) still read as ink holes, write it as a finding with its shot; the next lever (a lighter dark tint) is an owner question (spec Q19), so the finding goes to the orchestrator, not to `game-dev` directly.

**Tests**: none (review artifact; findings become tasks)
**Gate**: `cd game && npm run ui:shots -- hitEffects -g "01-fire-slash|05-darkness-smoke|10-no-art-monster"`
**Done when**:

- [x] `ui-review.html` (revision 3, from `.claude/templates/ui-review.html`) names suggestion A with shots 01 and 01b and suggestion B with shots 05, 05b and 10, says resolved or not for each, and its verdict is APROVADO, or each new finding is a new task in this file with its owner.
- [x] The 5 PNGs, `ui-review.html` and this file are committed and pushed to `origin/ci/hit-effects-polish`.

**Commit**: `docs(ui): review the varied flames and the soft smoke (revision 3)`

---

## Validation Tables

### Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1 | One pure module and its tests | ✅ Granular |
| T2 | One adapter class and its tests | ✅ Granular |
| T3 | One scene path (`hitMonster`, `showHitEffect`, `clearAdds`, `create`) and its tests | ✅ Granular |
| T4 | One new e2e file | ✅ Granular |
| T5 | Check | ✅ |
| T6 | Review | ✅ |
| T7 | Retune of one feature's numbers: domain values, texture drawing, one scene method, and their unit tests (orchestrator: one game-dev task) | ✅ Granular (one concern) |
| T8 | One e2e file re-pinned, mutants, CI | ✅ |
| T9 | Review, revision 2 | ✅ |
| T10 | Two visual recipes (flame loop, smoke texture) and their unit tests | ✅ Granular (one concern: suggestions A and B) |
| T11 | Review, revision 3 (5 shots) | ✅ |

### Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T1 | None | Phase 1 start | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T3 (phase 1) | Phase 2 start | ✅ Match |
| T5 | T4 | T4 → T5 | ✅ Match |
| T6 | T5 (phase 2) | Phase 3 | ✅ Match |
| T7 | T6 (phase 3) | Phase 4 | ✅ Match |
| T8 | T7 (phase 4) | Phase 5 | ✅ Match |
| T9 | T8 (phase 5) | Phase 6 | ✅ Match |
| T10 | T9 (phase 6) | Phase 7 start | ✅ Match |
| T11 | T10 | T10 → T11 | ✅ Match |

### Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1 | Game domain | unit | unit | ✅ OK |
| T2 | Phaser adapter | unit | unit | ✅ OK |
| T3 | Game scene | unit | unit | ✅ OK (its player-visible behaviour gets e2e in T4) |
| T4 | E2E | e2e | e2e | ✅ OK |
| T5 | check | - | e2e + unit runs | ✅ OK |
| T6 | UI review artifact | none | none | ✅ OK |
| T7 | Game domain, Phaser adapter, game scene | unit | unit | ✅ OK (its player-visible numbers get e2e in T8) |
| T8 | E2E | e2e | e2e | ✅ OK |
| T9 | UI review artifact | none | none | ✅ OK |
| T10 | Game domain, Phaser adapter | unit | unit | ✅ OK (light path, spec Q20: no e2e for the revision 3 numbers) |
| T11 | UI review artifact | none | none | ✅ OK |

---

## Author check (T5, test-engineer, 2026-12-18)

**Status: CLOSED.** F1 resolved by the orchestrator's decision (option b); the CI run 50376739240 of bc45de32 is green on every job.

### Fix tasks

| # | Owner | Finding | Evidence |
| --- | --- | --- | --- |
| F1 | game-dev (decision of the orchestrator: production or re-pin) | The existing `game/e2e/minibossAdds.spec.js:130` (`a dead add fades its body, bar, fill and text out over 500 ms ...`) fails with `TypeError: Cannot read properties of null (reading 'some')` at `:136`, in the push run of 2c81b00f (e2e shard 5/12, 3 of 3 attempts) and twice alone with `--workers=1 --retries=0` on this machine. Cause: the test calls `hitAt` 30 times on Lacaio 1 (`:133`); the 7th effect makes `HitEffects.destroy` (`game/src/adapters/phaser/hitEffects.js:259-263`) call `scene.tweens.killTweensOf(effect.parts)`, which runs `Tween.destroy()` (`node_modules/phaser/src/tweens/TweenManager.js:1062-1069`) and sets `targets = null`; the loop is asleep in the test, so the manager does not drop those tweens and `tweens.getTweens()` still returns them. The design table (Risks, "e2e files that filter tweens") judged this filter safe; it is not. The test is not listed in T4 and is not changed here. | CI run 50369091895 (push of 2c81b00f), "Failed tests" of `ci-wait` |

**F1 resolved (orchestrator decision, 2026-12-18): option (b).** Production stays as is: `killTweensOf` is the normal Phaser call (`ClickerGame` uses it elsewhere); the destroyed tweens linger with null targets only because the e2e loop sleeps, so the fragile part was the old test's assumption. `game/e2e/minibossAdds.spec.js:136` now reads `tween.targets?.some(...)` (the only line of that file that iterates tween targets over all tweens; `:138` maps the targets of tweens the filter kept). Authorised by the orchestrator.

Options considered for F1: (a) production: `destroy` calls `tween.stop()` on the tweens of the parts (`getTweensOf(parts)`) instead of `killTweensOf`, which keeps `targets` until the next frame; this contradicts T2 case 8 (`killTweensOf` called once with the parts array), so that unit case is re-pinned by the orchestrator; (b) re-pin `minibossAdds.spec.js:136` to `tween.targets?.some(...)` (an existing test, so the orchestrator authorises it). After either, the rest of the CI run must be green.

### Added by the author check (beyond T4 as written)

- `hitEffects.spec.js`: `kind` of each effect asserted in the five element scenarios (M5 survived without it); `the art and the body follow the curve of the spec` (M2 survived the sampled scenario: frames sampled by `postupdate` miss the peak on a slow runner); `a hand click in a farm fight ...` (spec Edge Case, no scenario in T4).
- `ClickerGame.test.js`: `the effect plays before the strike when the pointer is on the monster` (M10b survived: case 13 clicks on no monster).

### AC to assertion table

U = unit, E = e2e (`game/e2e/hitEffects.spec.js`). Domain = `game/src/domain/combat/hitEffects.test.js`, Adapter = `game/src/adapters/phaser/hitEffects.test.js`, Scene = `game/src/adapters/phaser/ClickerGame.test.js`.

| AC | Unit (file:line, exact value) | E2E (line, exact value) |
| --- | --- | --- |
| HFX-01 AC1 FIRE 9 pieces `hit-fx:FIRE` (X1) | Domain:26 streak `toEqual` object, 9 pieces; :37 flame 0 (617.574, 476.709); Adapter:128 9 images named `hit-fx:FIRE` | :257 9 pieces, depth 0.95, streak (670, 440) angle -35, 8 flames within 65 px with tints `[0xff4500, 0xff8a1f, 0xffd35c]` by i mod 3, kind `slash`; :241 real click (700, 420), parts 9 |
| AC2 WATER 10 (X2) | Domain:83 10 bubbles (655, 440), scale 0.7, `to.y` 385; Adapter:162 | :280 10 `hit-fx:WATER` within 30 px, kind `bubbles` |
| AC3 NATURE 8 (X3) | Domain:116 8 leaves (670, 415) to y 490, +180; Adapter:162 | :294 8 `hit-fx:NATURE`, x in [620, 720], y in [400, 430], tints by i mod 3, kind `leaves` |
| AC4 LIGHT 6 (X4) | Domain:148 burst + 5 sparkles, delays `[30..190]`; Adapter:162 blend ADD | :309 6 `hit-fx:LIGHT`, burst (670, 440), 5 sparks 15 to 45 px, blend ADD (1), kind `flashes` |
| AC5 DARKNESS 7 (X5) | Domain:185 7 puffs (660, 440) to (625, 425); Adapter:162 | :329 7 `hit-fx:DARKNESS` within 20 px, tints by i mod 3, kind `smoke` |
| AC6 effect at the pointer (X1, X10) | Scene:7489 `[ 'FIRE', 700, 420 ]`; Scene:6469 add `[ 'FIRE', 470, 350 ]` | :241 (700, 420 within 1 px); :469 add click (470, 350) |
| AC7 effect at the body centre (X6) | Scene:7481 `[ 'FIRE', 670, 440 ]`; Scene:6479 `[ 'FIRE', 480, 540 ]` | :344 streak at (670, 440) |
| AC8 leader change | Scene:7524 `[ 'FIRE', 'DARKNESS' ]` | :356 plays `[ 'FIRE', 'DARKNESS' ]` after Vex is chosen in the leader list |
| AC9 FIRE before heroes load | Scene:7516 `[ [ 'FIRE', 670, 440 ] ]` | unit only (spec § Edge Cases, L-099) |
| AC10 Lyra double click one effect (X8) | Scene:7536 two `1` orange, `play` once, `recoil` once | :389 orange `[ '1', '1' ]`, health 998, 8 `hit-fx:NATURE`, plays 1, recoils 1 |
| AC11 depth 0.95 and lifetimes | Domain:230 lifetimes 490/590/790/490/750; Domain:258 `HIT_EFFECT_DEPTH` 0.95; Adapter:128 depth 0.95, :181 destroy on last tween | :257 depth 0.95; :407 Lyra effect gone within 2000 ms, parts 8 |
| AC12 unknown element: no effect, recoil stays | Domain:14 and :208 null / `[]`; Adapter:205 null, nothing drawn | unit only (no hero has another element) |
| HFX-02 AC1 main recoil +10/-5/+2/0 (X1) | Domain:250 offsets; Adapter:269 680, 665, 672 | :438 art and body = 670 + spec curve at 20, 40, 60, 80, 100, 120, 140 ms (3 digits); :421 max in (670, 680], min >= 665, last 670 |
| AC2 add recoils from 480, main stays (X10) | Scene:6469 `[ [ [ body ], 480 ] ]`; Scene:6501 main art for a click on the miniboss | :469 add max in (480, 490], last 480, art always 670 |
| AC3 tint #ff8080 until 80 ms | Domain:258 `RECOIL.tint` 0xff8080, tint window 0..80; Adapter:254, :289 | :438 `isTinted === (counter < 80)`; :454 `tintTopLeft` 0xff8080 at the click, `isTinted` false after |
| AC4 ends at rest x, no tint | Adapter:308 x 670, `clearTint`, `recoils.size` 0 | :421 last art 670; :454 x 670, not tinted |
| AC5 restart, never past +10/-5 | Adapter:326 `first.stop` once, art 670 | :486 two clicks 20 ms apart: max <= 680, min >= 665, last 670 |
| AC6 bar/text/marker/numbers do not move | Scene:7497 targets are art and body only | :421 bar x 550 on every frame |
| AC7 killing click (X12) | Scene:7576 `play` per click, last `recoil` on art and body | :502 `plays` 1, next monster `{ health: 1, dead: false }`, art x 670, alpha 1, no pieces |
| HFX-03 AC1 auto click (X7) | Scene:7577 | :518 health 999, plays/recoils/pieces `[]`, art 670 |
| AC2 team strike (X11) | Scene:5666 `play` once `'FIRE'`, still once after `team` | :531 gold `[ '1' ]`, light-blue `[ '2' ]`, one FIRE play, 9 pieces |
| AC3 skill and tick | Scene:7587, :7598 | :547, :559 health < 1000, plays/recoils/pieces `[]` |
| AC4 ignored clicks | Scene:7616, :7626, :7652 (pause, hero screen, dead), :7651 story | :572 pause, :584 story, :597 hero screen, :610 dead monster: plays/recoils/pieces `[]` |
| HFX-04 AC1 7th effect (X9) | Adapter:216 oldest destroyed, `killTweensOf(parts)`, 63 images | :628 54 pieces, `live.length` 6 |
| AC2 pause holds | Scene (pause path is `tweens.paused`, Adapter:128 one tween per image) | :640 snapshot after 600 ms equals the first (9 pieces), gone within 3000 ms after resume |
| AC3 story holds | same | :658 8 pieces held 600 ms, gone within 3000 ms after `story-skip` |
| AC4 new encounter clears (X12) | Scene:7675 `clear` once; Adapter:409 | :676 pieces `[]`, art > 670 before and 670 after, `isTinted` false |
| AC5 boss timeout | Scene:7688 area (`bossTimedOut` case) | :693 pieces `[]`, art 670 |
| AC6 chapter end | Scene (`showEncounter(null)` case) | :707 pieces `[]` |
| AC7 killing effect plays to its end, none left | Adapter:181 | :502 `pieces` `[]` at the next encounter |
| AC8 7 textures, no emitter, one tween per image | Adapter:100 7 entries once; Adapter:149 one tween per image; `git grep` prints nothing | :719 each key `textures.exists`, no `ParticleEmitter` |
| AC9 own random source | Adapter:235 `Math.random` default, 50 draws; Scene:7473 `[ ctx.scene ]` | :732 hand roll count equals auto roll count and is > 0 |
| Edge: add dies from the click | Scene:6491 | unit only (spec) |
| Edge: farm fight | n/a | :371 `[ 'FIRE', 700, 420 ]`, parts 9, recoil `{ restX: 670 }` |
| Edge: farm start/leave, no art, shutdown | Scene:7675 (encounter), Adapter:374/:388, Scene:7702 | unit only (spec) |
| Edge: 20 ms apart | Adapter:326 | :486 |

### Mutants (sensor in CI, run 50371859005 of 2eba3e09; M2 rerun 50373673212 of ce0d9233)

| Mutant | Change | Command | Result |
| --- | --- | --- | --- |
| M1 | `strike` calls `showHitEffect` | e2e `the auto click plays nothing` | killed |
| M2 | `RECOIL.points` peak 20 | e2e curve + recoil scenarios | survived the first run (sampling); killed after `follow the curve` was added (run 50373673212) |
| M3 | recoil `onComplete` without `settle` | e2e recoil and tint | survived: equivalent in the browser (the last counter value is 160, offset 0, tint cleared by `apply`) |
| M3u | same | `hitEffects.test.js` | killed (Adapter:308) |
| M4 | `MAX_LIVE_HIT_EFFECTS = 100` | e2e `seven clicks keep six` | killed |
| M5 | WATER kind `leaves` | e2e `Orina` | killed (after the `kind` assertions) |
| M6 | `clearAdds` without `clear` | e2e `a new encounter clears` | killed |
| M7 | `new HitEffects(this, this.random)` | e2e `never draw from the combat roll` | killed |
| M8 | restart with `killTweensOf(targets)` | `hitEffects.test.js` | killed |
| M8e | same | e2e `killing click` and `two clicks 20 ms` | survived: equivalent for the player (settle at restart, the old counter only settles to 670 again late in the new recoil) |
| M9 | `HIT_EFFECT_DEPTH = 1.5` | e2e `Kael: 9 pieces` | killed |
| M10 | add branch: effect after strike | `ClickerGame.test.js` | killed |
| M10b | main box branch: effect after strike | `ClickerGame.test.js` | survived; killed after the new case at Scene:7562 (local sensor run) |
| M11 | tint `0xff8081` | e2e `tinted #ff8080` | killed |
| M12 | flame tint `0xffd35d` | e2e `Kael: 9 pieces` | killed |
| M13 | rest x `MONSTER.x + 5` | e2e `the art recoils right` | killed |

16 mutants: 13 killed in CI plus M2 and M10b killed after a test was added; M3 and M8e survive only in the browser and are equivalent there (their unit twins M3u and M8 are killed). No CSS value is named by this spec.

### CI

- Push run 50369091895 of 2c81b00f: backend 1496/1496, game unit 2872/2872, deploy 306/306, e2e 944/945 (F1).
- Green run of the branch head: 50376739240 of bc45de32 (the first attempt lost deploy-scripts, backend and six e2e shards to GitHub checkout network errors, 503 and port 443; the failed jobs were re-run twice, no test failed): backend 1496/1496, game unit 2873/2873, deploy 306/306, e2e 947/947 (12 shards). Coverage: backend lines 98.61% branches 93.91%; game unit lines 98.74% branches 95.18%; e2e lines 93.71% branches 77.97%.
