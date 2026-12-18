# Hit Effects Design

**Spec**: `.specs/features/hit-effects/spec.md`
**Status**: Approved (spec Q1 to Q16 confirmed by the owner, 2026-12-18). Revision 2 (2026-12-18, after the `ui-artist` review, spec Q17): texture sizes, `alphaEase`, the default point of the main monster (`monsterArtShown`), the 50 ms tint and the shot stepping below. Revision 3 (2026-12-18, suggestions A and B of the revision 2 review, spec Q19 and Q20): the FIRE flames get a size and a side offset each (2 more draws per flame) and `hitfx-smoke` is drawn as 6 soft rings; light path, Vitest only.

---

## Architecture Overview

The change is game-only and visual. A pure domain module decides **what** an effect is (which pieces, where, how they move, for how long) and what the recoil offset is at any instant. A thin Phaser adapter, `HitEffects`, bakes the textures, turns pieces into images with one tween each, keeps at most 6 effects alive, runs the recoil on a counter tween and clears everything on demand. `ClickerGame.hitMonster` is the only caller: the auto click (`autoClickFrame` -> `strike`), the team strike, the skills and their ticks never reach it. The backend, the API, the damage and the numbers do not change.

```mermaid
graph TD
    P[pointerdown] --> H[ClickerGame.hitMonster pointer]
    H -->|ignored: paused, hero screen, no living monster| X[nothing]
    H --> E[ClickerGame.showHitEffect x, y, monster]
    E --> PL[HitEffects.play leaderAttacker.element, x, y]
    PL --> D1[domain hitEffectPieces element, point, random]
    PL --> IMG[scene.add.image per piece + one tween each, depth 0.95]
    E --> RC[HitEffects.recoil targets, restX]
    RC --> D2[domain recoilOffsetAt ms, recoilTinted ms]
    RC --> CT[scene.tweens.addCounter 0..160 ms]
    H --> S[ClickerGame.strike x, monster: unchanged]
    A[update -> autoClickFrame] --> S
    CA[ClickerGame.clearAdds: showEncounter, bossTimedOut, completeChapter] --> CL[HitEffects.clear]
    SD[scene shutdown] --> CL
```

Order inside a hand click: `showHitEffect` first (while an add the click may kill still has its parts in `addParts`), then `strike` as today. The effect is drawn under the damage numbers (depth 0.95 < 1), so it never hides them.

Why tweens and not particle emitters: `pauseFight` and `playStory` hold the fight with `tweens.paused`; Phaser 3.90 particle emitters run on the scene update list and would keep moving. One tween per image also freezes with the sleeping loop of the e2e tests, so a test can count the pieces right after the click.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `leaderAttacker()` | `game/src/adapters/phaser/ClickerGame.js:1389` | `.element` picks the effect (FIRE before the heroes load) |
| `addAt`, `onMiniboss`, `centreXOf`, `fight.addOf` | `ClickerGame.js:1677-1704` | The branch of `hitMonster` already tells which monster the pointer is on; `addOf` gives the add's slot for its body and rest x |
| `ADD_BOXES`, `MONSTER` | `ClickerGame.js:52`, `:64` | Rest x and body centres: main (670, 440), adds (480, 360) and (480, 540) |
| `clearAdds` | `ClickerGame.js:1100` | Already runs on every encounter change, boss timeout and chapter end: one `this.hitEffects.clear()` line covers all three |
| `Splash.bake` | `game/src/adapters/phaser/Splash.js:111` | Pattern for baking a texture once per game with `make.graphics({ add: false })` + `generateTexture` |
| Element constants | `game/src/domain/combat/elements.js` | Keys of the kind table |
| `monsterArt.js` | `game/src/domain/combat/monsterArt.js` | Precedent for a pure visual-choice module in `domain/combat` |
| e2e scene access | `game/e2e/teamClickDamage.spec.js:30-140` (`scene`, `advance`, `freeze`, `recordNumbers`, `recordShownMonsters`, `startTeam`, `hitAt`, `clickAt`, `useSkill`) | Copied into the new e2e file; `recordEffects` wraps `hitEffects.play` and `hitEffects.recoil` the way `recordNumbers` wraps `showDamage` |
| Adds e2e fixture | `game/e2e/minibossAddsTarget.spec.js:13-80` (`addsChapter`, `startAdds`) | Copied for the add scenarios |
| Shot stepping | `game/ui-review/hitEffects.shots.js:48-73` (`hitAndStep`): the loop asleep, `Date.now` replaced by a clock that moves 16.6 ms per `game.step` | The Phaser tween manager reads `Date.now`, so the shots and the revision 2 e2e timing scenarios (`stepBy`) move every tween to an exact instant. `Tween.seek` is not used on effect images: in Phaser 3.90 it throws them off their path (seen by the review); `seek` on the recoil counter (`e2e/hitEffects.spec.js` `recoilAt`) works |

### Integration Points

| System | Integration Method |
| --- | --- |
| Backend | None |
| Auto click | None: it calls `strike`, never `hitMonster` |
| Team strike, skills, ticks | None: they run inside `strike` and `update`, never `hitMonster` |
| Pause menu, story scenes | `tweens.paused` holds every effect and recoil tween; `hitMonster` already ignores clicks while paused |
| Death fade | The recoil is a counter tween on its own object, so `killTweensOf(this.monsterParts)` (farm start/leave) never kills it and the recoil never calls `killTweensOf` on the monster parts, so the fade and its `onComplete` stay intact |

---

## Components

### `hitEffects` (domain, new)

- **Purpose**: The look of a hand click as data: the kind per element, the pieces of an effect, the recoil curve. Pure JavaScript: no Phaser.
- **Location**: `game/src/domain/combat/hitEffects.js`
- **Interfaces**:
  - `HIT_EFFECT_KINDS`: `{ FIRE: 'slash', WATER: 'bubbles', NATURE: 'leaves', LIGHT: 'flashes', DARKNESS: 'smoke' }`
  - `HIT_EFFECT_DEPTH = 0.95`, `MAX_LIVE_HIT_EFFECTS = 6`
  - `HIT_TEXTURES`: `{ 'hitfx-slash': { width: 160, height: 24 }, 'hitfx-flame': { width: 18, height: 24 }, 'hitfx-bubble': { width: 24, height: 24 }, 'hitfx-leaf': { width: 18, height: 10 }, 'hitfx-flash': { width: 64, height: 64 }, 'hitfx-spark': { width: 32, height: 32 }, 'hitfx-smoke': { width: 56, height: 56 } }` (revision 2)
  - `hitEffectKindOf(element): string | null` (null for anything not in the table)
  - `hitEffectPieces(element, { x, y }, random): Piece[]` (`[]` for an unknown element), where
    `Piece = { texture, x, y, angle, scaleX, scaleY, alpha, tint: number | null, blend: 'NORMAL' | 'ADD', alphaEase: string | null, to: { x, y, angle, scaleX, scaleY, alpha }, duration, delay, ease }`. `to` always carries all six fields (an unchanged field repeats its start value), so the adapter passes it to the tween as is. `alphaEase` (revision 2) is null when the alpha follows `ease`; `'Quad.easeIn'` for the LIGHT burst and sparkles and the DARKNESS puffs.
  - `hitEffectLifetimeMs(pieces): number` (largest `delay + duration`, 0 for `[]`)
  - `RECOIL = { points: [ [ 0, 0 ], [ 40, 10 ], [ 80, -5 ], [ 120, 2 ], [ 160, 0 ] ], durationMs: 160, tint: 0xff8080, tintMs: 50 }` (tint 50 ms since revision 2)
  - `recoilOffsetAt(ms): number`: 0 for `ms <= 0` and `ms >= 160`; linear between the points otherwise (20 -> 5, 60 -> 2.5, 100 -> -1.5, 140 -> 1).
  - `recoilTinted(ms): boolean`: `ms >= 0 && ms < 50`.
- **Rules of `hitEffectPieces`** (spec § Effect Table; `cos`/`sin` take degrees converted with `Math.PI / 180`; each `random()` call below is one `r`, drawn in the order written, piece by piece):
  - FIRE: piece 0 the streak (no random); pieces 1 to 8 the flames i = 0..7, each `rDrift`, `rRise`, then (revision 3) `rSize`, `rSide`: 4 draws per flame, 32 per effect. `s = 1 + (rSize - 0.5) * 0.6`, `o = (rSide - 0.5) * 20`; the side direction is the streak direction turned +90 degrees on screen, `SIDE = { x: -Math.sin(SLASH_ANGLE * RADIANS), y: Math.cos(SLASH_ANGLE * RADIANS) }` = (0.573576, 0.819152). The two new draws come after the old two, so drift and rise keep their draws; with `r = 0.5` every flame stands where revision 2 put it, at scale 1.
  - WATER: bubbles i = 0..9, each `rAngle`, `rRadius`, `rScale`, `rDrift`, `rRise`.
  - NATURE: leaves i = 0..7, each `rX`, `rY`, `rAngle`, `rDrift`, `rFall`, `rSpin` (`rSpin >= 0.5` turns +180, else -180).
  - LIGHT: piece 0 the burst (no random); pieces 1 to 5 the sparkles i = 0..4, each `rAngle`, `rRadius`.
  - DARKNESS: puffs i = 0..6, each `rAngle`, `rRadius`, `rDistance`.
- **Dependencies**: `./elements` (constants only).

### `HitEffects` (Phaser adapter, new)

- **Purpose**: Draws effects and recoils with Phaser and cleans them up.
- **Location**: `game/src/adapters/phaser/hitEffects.js`
- **Interfaces**:
  - `constructor(scene, random = Math.random)`: stores both; `this.live = []` (oldest first), `this.recoils = new Map()` (key: the first target object). Draws nothing.
  - `bake(): void`: for each key of `HIT_TEXTURES` that `scene.textures.exists` reports missing, draws it with `scene.make.graphics({ add: false })`, `generateTexture(key, width, height)`, `destroy()`. Drawing per key in task T2, retuned in T7; `hitfx-smoke` since revision 3 (T10): `fillStyle(0xffffff, 0.35)` + `fillCircle(28, 28, 28)`, then for each radius of 24, 20, 16, 12, 8: `fillStyle(0xffffff, 0.12)` + `fillCircle(28, 28, radius)`. `Graphics.generateTexture` draws on a canvas (source-over), so the rings stack to alpha 0.35, 0.428, 0.497, 0.557, 0.610, 0.657 from the rim in (spec § Effect Table).
  - `play(element, x, y): { element, kind, x, y, parts } | null`: null (and nothing drawn) for an unknown element. Otherwise `bake()`; while `live.length >= MAX_LIVE_HIT_EFFECTS` drop the oldest (`scene.tweens.killTweensOf(parts)`, `destroy()` each part, `shift()`); then one image per piece: `scene.add.image(p.x, p.y, p.texture).setName('hit-fx:' + element).setDepth(HIT_EFFECT_DEPTH).setAngle(p.angle).setScale(p.scaleX, p.scaleY).setAlpha(p.alpha).setBlendMode(p.blend)`, plus `.setTint(p.tint)` when `p.tint !== null`, and one `scene.tweens.add({ targets: image, ...p.to, alpha, duration: p.duration, delay: p.delay, ease: p.ease, onComplete })` with `alpha = p.alphaEase === null ? p.to.alpha : { value: p.to.alpha, ease: p.alphaEase }` (Phaser 3.90 `TweenBuilder` reads a per-property `ease`, `node_modules/phaser/src/tweens/builders/TweenBuilder.js:132`) whose `onComplete` destroys the image and removes the effect from `live` when its last image is gone. Pushes the effect on `live` and returns it.
  - `recoil(targets, restX): void`: key `targets[0]`. A running recoil on that key is stopped (`tween.stop()`) and its targets put back (`x = restX`, `clearTint()` where the target has it). Then `apply(0)` at once and `scene.tweens.addCounter({ from: 0, to: RECOIL.durationMs, duration: RECOIL.durationMs, onUpdate: (tween) => apply(tween.getValue()), onComplete: () => settle })`. `apply(ms)`: for every target whose `scene` is set (not destroyed): `x = restX + recoilOffsetAt(ms)`; when it has `setTint`: `recoilTinted(ms) ? setTint(RECOIL.tint) : clearTint()`. `settle`: `x = restX`, `clearTint()` where it exists, delete the key.
  - `clear(): void`: every live effect: `scene.tweens.killTweensOf(parts)`, `destroy()` each part; `live = []`. Every recoil: `tween.stop()`, settle its targets; `recoils.clear()`.
- **Never** calls `killTweensOf` on anything but its own effect images.

### `ClickerGame` (adapter, changed)

- **Location**: `game/src/adapters/phaser/ClickerGame.js`
- `import { HitEffects } from './hitEffects';`
- `create`: right after `this.monsterParts.forEach((part) => part.setAlpha(0));` add `this.hitEffects = new HitEffects(this);` (no second argument: the effects never draw from `this.random`).
- `hitMonster` (`:1646`): each strike branch calls `showHitEffect` right before its `strike`:
  - add branch: `this.showHitEffect(pointer.x, pointer.y, add.monster);`
  - main box branch: `this.showHitEffect(pointer.x, pointer.y, this.monster);`
  - no-monster branch: `const { x, y } = this.bodyCentreOf(target); this.showHitEffect(x, y, target);`
- New `bodyCentreOf(monster)`: `{ x: ADD_BOXES[slot].x, y: ADD_BOXES[slot].y }` for an add; revision 2: `{ x: MONSTER.x, y: Math.round(this.monsterArt.y - this.monsterArt.height * this.monsterArt.scale / 2) }` for the main monster while `this.monsterArtShown` (the art's visual centre: (670, 489) for `a1-fire-monster`), `{ x: MONSTER.x, y: MONSTER.y }` otherwise. `monsterArtShown` is set by `showMonsterArt`: `false` in its no-art branch, `true` after `setTexture`. `height * scale` is used instead of `displayHeight` because a Phaser Image has both `height` and `scale` (`Transform.js:125`) and the unit fake of `ClickerGame.test.js` has them too.
- New `showHitEffect(x, y, monster)`: `this.hitEffects.play(this.leaderAttacker().element, x, y);` then the recoil: for an add (`this.fight?.addOf(monster)`) with parts in `this.addParts`, `this.hitEffects.recoil([ parts.body ], ADD_BOXES[add.slot].x)`; for an add without parts, nothing; otherwise `this.hitEffects.recoil([ this.monsterArt, this.monsterBody ], MONSTER.x)`.
- `clearAdds` (`:1100`): first statement `this.hitEffects.clear();`.
- `create`'s `shutdown` handler: add `this.hitEffects.clear();`.

---

## Data Models

None. Nothing is stored or sent.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| Unknown element | `play` returns null; the recoil still runs | No effect, monster still flinches |
| Heroes not loaded | `leaderAttacker().element` is FIRE | FIRE effect, matching the FIRE damage dealt |
| An add destroyed during its recoil (`clearAdds`) | `clear()` runs first in `clearAdds`; `apply` also skips a target whose `scene` is unset | No error, no write to a destroyed object |
| A recoil cut by a farm start/leave (`killTweensOf(monsterParts)`) | The counter tween is not a monster part, so it is not killed; `showEncounter` -> `clearAdds` -> `clear()` puts the art at 670 | The new encounter's art stands at its rest x |
| More than 6 effects | The oldest is destroyed before the new one is drawn | At most 60 images alive |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| A recoil that killed the monster fade (`killTweensOf(this.monsterArt)`) would never call `fadeOutMonster`'s `onComplete`: the next encounter would never show | `ClickerGame.js:1999` | Soft-lock of the fight | The recoil runs on a counter tween and stops only its own tween; T2 unit test pins that `killTweensOf` is never called with a monster part; T4 e2e pins that the next encounter shows after a killing hand click |
| ~70 unit tests of `ClickerGame.test.js` count `tweens`, read `tweens[0]` or find the first tween with array targets | `ClickerGame.test.js:325-360`, `:615-645`, `:406` and others | Extra tweens from a hand click would shift those indexes; the fake scene has no `make`/`addCounter`/`setName` | `ClickerGame.test.js` mocks `./hitEffects` (`vi.mock`) with a recording fake, so the scene tests see no new tween; `HitEffects` has its own test file with its own fake scene |
| e2e files that filter tweens or children | `heroTeamField.spec.js:188`, `minibossAdds.spec.js:83-86`, `:136`, `teamClickDamage.spec.js:198`, `:419` | A filter could catch an effect image or the counter | Those filters match `hero_*` texture keys, `Rectangle`, `Text`, `Triangle` and `Sprite` objects; effect images are `Image` with `hitfx-*` textures and the counter has no texture: no match. T5 runs every e2e file in CI |
| Tints only render under WebGL | `game/src/main.js:15` (`Phaser.AUTO`) | Under the Canvas renderer the flames, leaves and smoke would be white and the recoil tint invisible | Chrome uses WebGL; the ui-artist checks the colours in the shots |
| Phaser API used for the first time in this game: `tweens.addCounter`, `tween.getValue()`, `tween.stop()`, `setBlendMode('ADD')`, `setName` | `game/package.json` (`phaser ^3.80.1`, 3.90.0 installed): `TweenManager.addCounter` (`node_modules/phaser/src/tweens/TweenManager.js:518`), `BaseTween.stop` (`BaseTween.js:507`), `Tween.getValue` (`Tween.js:247`) exist | A wrong call would throw on the first hand click | T4's real-click e2e exercises every one |
| Rapid clicking cost | `hitEffects.js` | Frame drops | Cap 6 effects (max 60 images, 60 tweens); the ui-artist shoots 10 rapid clicks |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Where the hand click is told apart | `hitMonster`, the pointer handler; `strike` unchanged | `strike` is shared with the auto click; `hitMonster` is reached only by a pointer |
| Effect pieces | Images of baked textures, one tween each | Freezes with `tweens.paused` and the sleeping e2e loop; no new art files |
| Recoil mechanism | Counter tween from 0 to 160 ms applying `recoilOffsetAt` | Never touches the alpha fade of the monster parts; restartable; ends at exactly the rest x |
| Random source | `Math.random` inside `HitEffects`, never `services.random` | Combat rolls (critical hits, Lyra's double click) stay unchanged |
| Call before `strike` | Yes | An add killed by the click still has its body in `addParts` for the recoil |
| Test seam for e2e | Pieces named `hit-fx:<ELEMENT>`; `scene.hitEffects` reachable from the page | The e2e reads `children.list` and wraps `hitEffects.play`, like `recordNumbers` |
| A piece that holds, then fades (revision 2) | The FIRE streak waits at its start values through its tween `delay` (120 ms); the LIGHT and DARKNESS alphas follow `Quad.easeIn` through a per-property ease | Keeps one tween per image (spec Q9, HFX-04 AC 8), so the pause and the sleeping e2e loop still hold every piece |
| Default point of the main monster (revision 2) | The art's visual centre from its y, height and scale; the box centre without art | The art stands on the bottom of the 220 x 250 box; the review saw the effect float above the fox's head |
| Flames that do not form a row (revision 3) | Each flame draws a size and a side offset from the effects' own random, after its drift and rise | The look of suggestion A with one tween per image kept; `r = 0.5` keeps the revision 2 start of every flame, so the e2e pins taken at `r = 0.5` (T8) stay valid; the combat roll is untouched (HFX-04 AC 9) |
| A soft smoke core (revision 3) | 6 rings of low alpha instead of 3 rings up to 0.9; no radial gradient | Phaser Graphics has no radial gradient fill for circles; stacked rings with steps of at most 0.08 read as a soft gradient. The rim stays 0.35 at radius 28, so the size seen on the forest does not change (revision 1 finding 2) |
| e2e seam for exact start values (revision 2) | The e2e sets `scene.hitEffects.random = () => 0.5` before a click | `play` reads `this.random` at each call, so every row of the Effect Table gets an exact assertion in the browser (L-081) without touching the combat roll |

No conflict with an active AD (checked AD-003, AD-014, AD-022, AD-035, AD-036); no new AD.
