# Hit Effects Specification

**Status**: Approved. Q1 to Q16 confirmed by the owner (relayed by the orchestrator, 2026-12-18). Revision 2 (2026-12-18): the Effect Table, Q4, Q6, X1 to X6, X13, HFX-01 AC 7 and HFX-02 AC 3 retuned after the `ui-artist` review (`ui-review.html`, CHANGES REQUESTED, findings 1 to 4 and suggestions), Q17 and Q18. Revision 3 (2026-12-18): the FIRE flames row, the DARKNESS texture and the FIRE random draws retuned for suggestions A and B of the revision 2 review (Q19, Q20); it takes the light path of `CLAUDE.md` (Agent team, "Light path for visual-only features").

Owner request of 2026-12-18 (translated from Portuguese): "When I click on the monster, depending on the element, show a special effect. Fire: a sword slash with flames, just like a streak/slash line. Water: some water bubbles. Nature: some leaves falling. Light: some flashes of light. Darkness: a smoke effect. And give the character a shake, as if it is taking the hit."

## Problem Statement

A hand click on a monster shows only a damage number: nothing on screen tells the player which element hit, and the monster does not react. The owner wants every hand click to read as a blow: an effect of the leader's element where the click lands and a short recoil of the monster that takes it.

## Facts From the Code (not decisions)

Checked on `main` at `4966bc6f` (2026-12-18).

- **The hand click.** `pointerdown` on the canvas calls `ClickerGame.hitMonster(pointer)` (`game/src/adapters/phaser/ClickerGame.js:1646`). It returns at once while `this.paused` (pause menu, story scene), while a hero screen is open (`this.heroUi.isOpen`) or with no living main monster. Otherwise it has three branches: the pointer on a living add's body (`addAt`, box 110 x 125 centred on `ADD_BOXES`, `:1677`) strikes that add at `pointer.x`; the pointer on the main monster box (`onMiniboss`, 220 x 250 centred on (670, 440), `:1683`) strikes the main monster at `pointer.x`; any other point strikes the current target at its centre x (`centreXOf`, `:1700`: 670, or the add's x 480).
- **One path for every click.** `strike(x, monster)` (`:1723`) lands the click hit(s), the team strike and the kill path once. The auto click calls the same `strike` from `autoClickFrame` (`:603`) at the target's centre x; nothing else in the scene tells a hand click from an auto click.
- **Lyra's double click.** `clickHits` (`game/src/domain/heroes/leaderBonus.js`) makes one click land two critical hits when Lyra leads; the second does not land when the first kills.
- **The leader's element.** `leaderAttacker()` (`:1389`) returns the attacker of the click; its `element` is the leader's element, or FIRE (the default `PLAYER` of `game/src/domain/combat/damage.js:7`) before the heroes load. Hero elements (fake backend `game/e2e/support/fakeBackend.js:85-101`): Kael FIRE, Orina WATER, Lyra NATURE, Seraphine LIGHT, Vex DARKNESS. Elements: `game/src/domain/combat/elements.js` (`FIRE`, `WATER`, `NATURE`, `LIGHT`, `DARKNESS`).
- **What the monster is on screen.** The main monster is `this.monsterBody` (a 220 x 250 cream rectangle at (670, 440), alpha 0 when art is shown) and `this.monsterArt` (an image, origin (0.5, 1), at (670, 565), scaled into its rank box), both in `this.monsterParts` with the health bar back and fill (`:232-245`). Adds have no art: each is a 110 x 125 rectangle `body` at `ADD_BOXES` (480, 360) and (480, 540) with its own bar, fill and buff label (`showAdds`, `:1043`).
- **Where the art stands (checked for revision 2).** `this.monsterArt` has origin (0.5, 1) at y 565 (`MONSTER.y + MONSTER.height / 2`, `:237`); `showMonsterArt` (`:1069`) scales it with `fitScale` into `MONSTER_ART_BOX` of its rank (common 190 x 210, miniboss 260 x 250, boss 320 x 265, `:56`). The art files are trimmed (their opaque box is the whole image), so the visual centre of the art is y = 565 - height x scale / 2. The act 1 FIRE phase monster of phase 1 (`a1-fire-monster.png`, 512 x 411, scale 190 / 512 = 0.37109375) stands from y 412.5 to 565: centre (670, 488.74). Its v2 (512 x 505) centre is (670, 471.30). The box centre (670, 440) is above the fox's head, as the review saw. Adds have no art: their 110 x 125 body is what the player sees, so its centre is their visual centre.
- **Tweens that touch the monster.** On a kill `fadeOutMonster` (`:1999`) tweens the alpha of `monsterParts` to 0 over 500 ms and, on complete, shows the next encounter 1000 ms later (`showAfterDelay`). `startFarm` (`:1858`) and `leaveFarm` (`:1939`) call `this.tweens.killTweensOf(this.monsterParts)`; a killed fade tween never calls its `onComplete`. `clearAdds` (`:1100`) kills the tweens of every add part and destroys them; it runs from `showEncounter` (`:935`), `completeChapter` (`:1258`) and `bossTimedOut` (`:1525`).
- **Pause.** `pauseFight` (`:807`) and `playStory` (`:975`) set `this.paused`, `this.time.paused` and `this.tweens.paused`; resuming clears all three. Phaser particle emitters are updated by the scene's update list, not by the tween manager, so `tweens.paused` would not stop them.
- **Depths.** Damage numbers are at depth 1 (`showDamage`, `:2027`), the target marker at 0.9, ally sprites at 0.3 to 0.5, the monster parts at 0.
- **Procedural textures.** `Splash.bake` (`game/src/adapters/phaser/Splash.js:111`) draws a picture once per game with `this.make.graphics({ add: false })` and `generateTexture(key, width, height)`. The game runs `Phaser.AUTO` (`game/src/main.js:15`), so Chrome renders with WebGL, where image tints work.
- **How e2e observes the scene.** `game/e2e/teamClickDamage.spec.js` puts the loop to sleep (`window.__PHASER_GAME__.loop.sleep()`), calls scene methods (`hitMonster({ x, y })`, `strike`, `update(0, ms)`), reads `scene.children.list` and wraps scene methods to record what they show (`recordNumbers` wraps `showDamage`).

## Goals

- [ ] Every hand click that hits shows the effect of the leader's element at the point it hits, and the monster it hits recoils.
- [ ] The auto click, the team, the skills and their ticks show no effect and no recoil.
- [ ] Fast hand clicking keeps at most 6 effects alive; effects stop with the pause and the story scenes and never leave the monster out of place.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Effects or recoil for the auto click | Q2 (owner) |
| New effects for the team strike or the skills | Q2 (owner): they stay as they are |
| Sounds | Not asked |
| New art files (sprite sheets, PNGs) | Q9: every effect is drawn by code |
| A setting to turn the effects off | Q15: not asked |
| Changes to damage, numbers, combo, kill path or balance | The effect is visual only |
| Backend, API, migrations | Nothing is stored or sent |
| Phone layout | PC only |

---

## Assumptions & Open Questions

Q1 to Q16 were confirmed by the owner on 2026-12-18.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| **Q1** Whose element picks the effect | The element of the leader hero at the moment of the click (`leaderAttacker().element`): FIRE, WATER, NATURE, LIGHT or DARKNESS; the monster hit (main monster or a miniboss add) recoils | The leader is the attacker of the click | y (owner, 2026-12-18) |
| **Q2** Which clicks show it | Only hand clicks (`hitMonster` that strikes). The auto click shows no effect and no recoil. The team strike, the skills and their ticks keep their current look and get no effect and no recoil | Owner decision | y (owner, 2026-12-18) |
| **Q3** Lyra's double click | One effect and one recoil per hand click, even when Lyra's click lands two hits | One gesture, one blow; two effects would double the cost for nothing the player chose. Confirmed by the owner (2026-12-18) | n |
| **Q4** Where the effect stands | At the pointer when the pointer is on the body box of the monster it hits (an add's 110 x 125 box, or the main 220 x 250 box); otherwise (a click on no monster, which hits the target) at the target's visual centre: for the main monster with its art shown (670, round(565 - art height x art scale / 2)), which is (670, 489) for the act 1 FIRE phase monster and (670, 471) for its v2; for the main monster without art (placeholder box) the box centre (670, 440); for an add its body centre (480, 360) or (480, 540) | The blow lands where the player clicked; a click beside the monster still hits the target, so the effect goes where the blow lands. Revision 2 (UI review suggestion): the art stands on the bottom of the box, so the box centre floated the effect above the monster's head. Confirmed by the owner (2026-12-18); point retuned by the orchestrator after the UI review (2026-12-18) | n |
| **Q5** How each effect looks | The recipes of the Effect Table below (shapes, counts, sizes, colours, motion, durations) | Concrete numbers so the effect can be built and checked; every effect ends within 800 ms, the life of a damage number. Confirmed by the owner (2026-12-18) | n |
| **Q6** The recoil | The monster art (or its placeholder body) moves on x only: +10 px (away from the heroes, who stand on the left) at 40 ms, -5 px at 80 ms, +2 px at 120 ms, back at exactly its rest x at 160 ms, straight lines between. The main art is tinted `#ff8080` for the first 50 ms. The health bar, the HP text, the marker and the numbers do not move | A short knock-back reads as a blow without blurring the art; the bar and text stay readable. Revision 2 (UI review suggestion): the tint lasted 80 ms and hid the orange of the fire effect on the art; 50 ms keeps the flash of the blow. Confirmed by the owner (2026-12-18); tint retuned by the orchestrator after the UI review (2026-12-18) | n |
| **Q7** Fast hand clicking | At most 6 effects alive at once; a 7th removes the oldest at once (its pieces destroyed). The recoil restarts from 0 ms on every hand click and never stacks past +10 px | 6 effects are at most 60 small images, smooth on any PC; a human clicks about 10 times a second and an effect lives at most 790 ms. Confirmed by the owner (2026-12-18) | n |
| **Q8** The click that kills | Its effect plays to its end (at most 790 ms, inside the 1500 ms of fade and respawn); its recoil plays while the monster fades | The killing blow is the one the player most wants to see. Confirmed by the owner (2026-12-18) | n |
| **Q9** How the effects are drawn | Procedurally: 7 textures baked once per game with Phaser Graphics (`generateTexture`), shown as images, each image moved by exactly one tween (its alpha may follow its own ease inside that tween, Effect Table); no particle emitter, no new art file | Tweens stop with `tweens.paused` (the pause menu and the story scenes) and with the sleeping loop of the e2e tests; particle emitters do not. Confirmed by the owner (2026-12-18) | n |
| **Q10** An add that is hit | Its 110 x 125 body recoils like the main monster, rest x 480; no tint (a rectangle has none) | Same reaction for every monster the click hits. Confirmed by the owner (2026-12-18) | n |
| **Q11** The pause menu and the story scenes | While either is open every live effect and recoil holds still and continues when it closes; a hand click is ignored as today, so it shows nothing | Same rule as every other tween of the fight (AD-036). Confirmed by the owner (2026-12-18) | n |
| **Q12** Encounter change | A new encounter (`showEncounter`, which also runs for a farm start or leave, a realignment and an account reset), a boss timeout and the chapter end destroy every live effect at once and put every recoiling body back at its rest x with no tint | No effect of an old monster may hang over the new one. Confirmed by the owner (2026-12-18) | n |
| **Q13** Depth | The effects draw at depth 0.95: over the monster, its adds, the allies and the target marker (0.9), under the damage numbers (1) | The numbers stay readable on top of the effect. Confirmed by the owner (2026-12-18) | n |
| **Q14** Unknown element | If the element is not one of the five, the hand click shows no effect and the recoil still plays | Cannot happen with today's heroes; no crash if it ever does. Confirmed by the owner (2026-12-18) | n |
| **Q15** A switch to turn the effects off | None | Not asked. Confirmed by the owner (2026-12-18) | n |
| **Q16** Delivery | The feature ships on the branch `ci/hit-effects`; `main` gets it only when the CI run of the author check task is green and the UI review is APROVADO | The new e2e file runs only in CI; the watcher deploys every game commit on `main` (`CLAUDE.md` § Git workflow). Confirmed by the owner (2026-12-18) | n |
| **Q17** What the numbers serve | The goal is the owner's request: fire is a sword slash streak with flames, water shows bubbles, nature falling leaves, light flashes, darkness smoke. The numbers of the Effect Table, Q4 and Q6 are the means and were retuned after the `ui-artist` review of 2026-12-18 (revision 2): the slash is a full 160 x 24 blade held for 120 ms before it fades, with 18 x 24 flames (finding 1); the smoke is 56 px, starts at alpha 1, keeps its alpha late (`Quad.easeIn` on alpha) and mixes lighter purples `#8a78a8` and `#6b5a85` with the dark `#2b2236` (finding 2); the light burst starts at scale 0.6 and ends at 2 with a larger white core, the sparkles are 28 px stars with a 2 px gold outline `#f2b705`, drawn with normal blend so they read on a light background (finding 3); the bubbles scale 0.6 to 1.4, start at alpha 1, filled at alpha 0.5 with a lighter ring `#e6f7ff` (finding 4); the leaves are drawn 25% larger (scale 1.25); the default point is the art's visual centre (Q4); the tint lasts 50 ms (Q6). Further tuning after a later review changes numbers, not the goal | The owner asked for looks, not numbers; the numbers stay precise so the effect can be built and checked. Scope of revision 2 decided by the orchestrator (2026-12-18) | y (orchestrator, 2026-12-18) |
| **Q18** Cap of live effects | Stays at 6 (Q7). The review's suggestion of 4 is not taken | Six effects over the head of the monster were judged acceptable by the review itself (shot 07); orchestrator decision (2026-12-18) | y (orchestrator, 2026-12-18) |
| **Q19** Suggestions A and B of the revision 2 review (revision 3) | The owner asked for both on 2026-12-18. **A**: each FIRE flame gets its own size s = 1 + (r - 0.5) x 0.6 (0.7 to 1.3, so 12.6 x 16.8 to 23.4 x 31.2 px) and its own side offset o = (r - 0.5) x 20 (-10 to +10 px, perpendicular to the blade), so the 8 flames no longer stand in one straight row of equal drops ("skewer"); they still sit at the same 8 points along the blade, end at scale 0.3 s, and keep their tints, drift, rise, duration and delay. Each flame draws 2 more `r` (FIRE 32 draws instead of 16), from the effects' own random (`Math.random`), never the combat roll. **B**: the `hitfx-smoke` texture is drawn as 6 rings instead of 3 so its alpha climbs in small steps from 0.35 at the rim to 0.66 at the centre (was 0.35, 0.74, 0.97): no hard-edged near-opaque core that reads as an ink hole. The rim (alpha 0.35, radius 28), the texture size, the 3 tints, the scales and the piece alphas do not change, so the puffs stay visible on the forest (revision 1 finding 2) | Suggestions A and B of `ui-review.html` (revision 2), owner request. With r = 0.5 every flame keeps its revision 2 start point and scale 1, so the revision 2 pins at r = 0.5 stay valid. The numbers are the product owner's means for the owner's request (Q17 rule); the `ui-artist` checks them in task T11 and a later round changes numbers, not the goal. If the dark tint `#2b2236` still reads as an ink hole after B, lightening that tint is the next lever (a new question to the owner, not taken now) | y (owner, 2026-12-18) |
| **Q21** Smoke over the no-art placeholder box (revision 3 finding 1) | Stays as is: the dark tint `#2b2236` is not lightened | The placeholder box is temporary until those monsters get art; over the art and the forest the smoke is soft and visible. The owner chose to leave it | y (owner, 2026-12-18) |
| **Q20** Test path of revision 3 | Light path (`CLAUDE.md`, Agent team): a visual-only change. The new numbers are pinned in Vitest only; no e2e scenario is added or changed. The `ui-artist` reviews (T11) | No e2e assertion of `game/e2e/hitEffects.spec.js` reads a flame's size, a flame's side offset at r other than 0.5, or the pixels of a texture; the farthest flame stays within 64.78 px of C (the e2e bound is 65 px) | y (orchestrator, 2026-12-18) |

**Open questions:** none.

---

## Effect Table

Every effect is centred on the hit point C = (Cx, Cy) of Q4. `r` is a random number in [0, 1) drawn anew for each use (the effects never use the combat roll `services.random`, so critical hits do not change). An angle is in degrees, clockwise from the +x axis (Phaser `angle`). "Start" values are set when the piece is created, "end" values are reached by its one tween. Every piece fades to alpha 0 at its end and is destroyed then. Each piece's tween starts after its delay; during the delay the piece stands still at its start values (this is how the FIRE streak holds for 120 ms). "alpha `Quad.easeIn`" in the last column means the alpha of that piece follows `Quad.easeIn` while its other values follow the ease of the row, inside the same one tween (Phaser per-property ease): the piece keeps 75% of its alpha half-way through its tween. Revision 2 (Q17): every number of this table was retuned after the UI review. Revision 3 (Q19): the FIRE flames row and the DARKNESS texture.

| Element | Kind | Pieces | Texture (size px) and colour | Start | End | Duration, delay, ease |
| --- | --- | --- | --- | --- | --- | --- |
| FIRE | `slash` | 1 streak | `hitfx-slash` (160 x 24): a blade tapered at both ends, outer `#ff8a1f` (diamond (0, 12), (80, 0), (160, 12), (80, 24)), inner core `#fff4d6` (diamond (10, 12), (80, 6), (150, 12), (80, 18)); no tint | at C, angle -35, scaleX 1, scaleY 1, alpha 1 (the full 160 px blade from the first frame) | scaleX 1.15, scaleY 0.5, alpha 0 | 180 ms, delay 120 (held at full width and alpha 1 for 120 ms), `Sine.easeIn` |
| FIRE | `slash` | 8 flames (i = 0..7) | `hitfx-flame` (18 x 24): a white teardrop (circle of radius 9 at (9, 15), triangle (0, 15), (18, 15), (9, 0)), tinted by i mod 3: `#ff4500`, `#ff8a1f`, `#ffd35c` | at distance d = -64 + i x 128 / 7 from C along the streak, moved o = (r - 0.5) x 20 px (-10 to +10) across it (positive o is down-right, the direction (sin 35°, cos 35°) = (0.573576, 0.819152)): (Cx + d cos(-35°) + o sin(35°), Cy + d sin(-35°) + o cos(35°)); scale s = 1 + (r - 0.5) x 0.6 (0.7 to 1.3), alpha 1 | x + (r - 0.5) x 20, y - (30 + r x 20), scale 0.3 s, alpha 0 | 380 ms, delay 40 + 10 i, `Sine.easeOut` |
| WATER | `bubbles` | 10 bubbles (i = 0..9) | `hitfx-bubble` (24 x 24): a circle of radius 11 filled `#4fb3ff` at alpha 0.5, a 2 px ring `#e6f7ff`, a white highlight of radius 3 at (8, 8) at alpha 0.9; no tint | at C + (cos a, sin a) x 30 r2, a = 360 r1; scale s = 0.6 + 0.8 r3 (0.6 to 1.4); alpha 1 | x + (r - 0.5) x 24, y - (40 + 30 r), scale 1.2 s, alpha 0 | 500 ms, delay 10 i, `Sine.easeOut` |
| NATURE | `leaves` | 8 leaves (i = 0..7) | `hitfx-leaf` (18 x 10): a white ellipse leaf with a 1 px midrib `#1b5e20`, tinted by i mod 3: `#4caf50`, `#8bc34a`, `#2e7d32` | at (Cx + (r - 0.5) x 100, Cy - 10 - 30 r), angle 360 r, scale 1.25 (22.5 x 12.5 px on screen), alpha 1 | x + (r - 0.5) x 50, y + 60 + 30 r, angle + 180 (r ≥ 0.5) or - 180 (r < 0.5), scale 1.25, alpha 0 | 650 ms, delay 20 i, `Sine.easeIn` |
| LIGHT | `flashes` | 1 burst | `hitfx-flash` (64 x 64): concentric circles at the centre, radius 32 `#fff3b0` alpha 0.3, 24 `#fff3b0` alpha 0.55, 16 white alpha 0.85, 10 white alpha 1; blend ADD | at C, scale 0.6, alpha 1 | scale 2, alpha 0 | 260 ms, delay 0, `Cubic.easeOut`; alpha `Quad.easeIn` |
| LIGHT | `flashes` | 5 sparkles (i = 0..4) | `hitfx-spark` (32 x 32): a four-point star of 28 px filled `#fff7c2` with a 2 px outline `#f2b705`, points (16, 2), (19.5, 12.5), (30, 16), (19.5, 19.5), (16, 30), (12.5, 19.5), (2, 16), (12.5, 12.5); blend NORMAL | at C + (cos a, sin a) x (20 + 35 r2), a = 360 r1; angle 0, scale 0.3, alpha 1 | angle 90, scale 1.5, alpha 0 | 300 ms, delay 30 + 40 i, `Sine.easeOut`; alpha `Quad.easeIn` |
| DARKNESS | `smoke` | 7 puffs (i = 0..6) | `hitfx-smoke` (56 x 56): white concentric circles at the centre, drawn outermost first: radius 28 alpha 0.35, then radius 24, 20, 16, 12 and 8 each alpha 0.12; stacked, the texture's alpha is 0.35 for r 24 to 28, 0.428, 0.497, 0.557, 0.610 and 0.657 for r < 8 (revision 3; was 0.35, 0.74, 0.97), tinted by i mod 3: `#2b2236`, `#8a78a8`, `#6b5a85` | at C + (cos a, sin a) x 20 r2, a = 360 r1; scale 0.6, alpha 1 | x + cos a x (25 + 20 r), y + sin a x (25 + 20 r) - 15, scale 1.8, alpha 0 | 600 ms, delay 25 i, `Sine.easeOut`; alpha `Quad.easeIn` |

Lifetimes (largest delay + duration): FIRE 490 ms (streak 120 + 180 = 300, last flame 110 + 380 = 490), WATER 590 ms, NATURE 790 ms, LIGHT 490 ms (burst 260, last sparkle 190 + 300 = 490), DARKNESS 750 ms. Piece counts: FIRE 9, WATER 10, NATURE 8, LIGHT 6, DARKNESS 7. Random draws per effect: FIRE 32 (revision 3; 16 before), WATER 50, NATURE 48, LIGHT 10, DARKNESS 21. Each flame draws its 4 `r` in this order: drift, rise, size, side (design § `hitEffects`). Revision 2 changes none of these three lines; revision 3 changes only the FIRE draws.

The stacked alpha of a ring is the canvas source-over rule: after the rings drawn so far with alphas a1, a2, ..., the texture's alpha is 1 - (1 - a1)(1 - a2)...; each step from one ring to the next is at most 0.08.

On screen at a glance (revision 2, what the `ui-artist` checks): the FIRE streak is a 160 x 24 px orange blade with a cream core crossing C at -35°, at full strength until 120 ms and gone at 300 ms; its flames are 18 x 24 px (revision 3: 12.6 x 16.8 to 23.4 x 31.2 px, each up to 10 px to either side of the blade, so they no longer form a straight row of equal drops). The WATER bubbles are 14 to 34 px at the start. The NATURE leaves are 22.5 x 12.5 px. The LIGHT burst is 38 px wide at the start and 128 px at its end, still at alpha 0.75 at 130 ms; the sparkles grow from 8 to 42 px. The DARKNESS puffs are 34 px at the start and 101 px at the end, still at alpha 0.75 at 300 ms; revision 3: each puff is a soft disc whose opacity climbs in small steps from the rim (0.35) to the centre (0.66), with no hard-edged dark core.

Every piece is named `hit-fx:<ELEMENT>` (for example `hit-fx:FIRE`) and drawn at depth 0.95.

---

## Examples

Every example: chapter 5, auto click off, FIRE phase monster of 1000 health with art, defense 0, critical roll 0.99, no team, unless the row says otherwise.

| # | Setup | Action | Result |
| --- | --- | --- | --- |
| X1 | Kael leads | hand click at (700, 420) | one `slash` effect: the streak at (700, 420), angle -35, scaleX 1, alpha 1, still scaleX 1 and alpha 1 at 100 ms, fading at 200 ms, gone at 320 ms, and 8 flames; 9 pieces named `hit-fx:FIRE`; the art recoils, peak x 680 at 40 ms, back at 670 at 160 ms, tinted `#ff8080` until 50 ms; health 999 |
| X2 | Orina leads | hand click at (670, 440) | one `bubbles` effect: 10 pieces `hit-fx:WATER`, each within 30 px of (670, 440), scale 0.6 to 1.4, alpha 1 (with r always 0.5: each at (655, 440), scale 1) |
| X3 | Lyra leads | hand click at (670, 440) | one `leaves` effect: 8 pieces `hit-fx:NATURE`, each between x 620 and 720 and between y 400 and 430, scale 1.25 (with r always 0.5: each at (670, 415)) |
| X4 | Seraphine leads | hand click at (670, 440) | one `flashes` effect: 6 pieces `hit-fx:LIGHT`: the burst at (670, 440), scale 0.6, blend ADD, and 5 sparkles 20 to 55 px from it, scale 0.3, blend NORMAL (with r always 0.5: each at (632.5, 440)); the burst still at alpha 0.75 at 130 ms |
| X5 | Vex leads | hand click at (670, 440) | one `smoke` effect: 7 pieces `hit-fx:DARKNESS`, each within 20 px of (670, 440), scale 0.6, alpha 1, tints `#2b2236`, `#8a78a8`, `#6b5a85` by i mod 3 (with r always 0.5: each at (660, 440)); the first puff still at alpha 0.75 at 300 ms |
| X6 | Kael leads, the act 1 FIRE phase monster of phase 1 shown (art 512 x 411) | hand click at (100, 100) (no monster there) | the effect at (670, 489), the visual centre of the art |
| X7 | Kael leads, auto click on at level 0 (500 ms) | 500 ms of fight | health 999; no piece named `hit-fx:*`; the art stays at x 670 |
| X8 | Lyra leads, roll 0 (double click) | hand click at (670, 440) | two orange `1` (two critical hits; NATURE against the FIRE monster deals x0.5, so 1 x 0.5 x 2 = 1 each); health 998; one `leaves` effect (8 pieces); one recoil |
| X9 | Kael leads | 7 hand clicks in a row with the effects frozen | 6 effects alive, 54 pieces `hit-fx:FIRE`; the pieces of the first effect are destroyed |
| X10 | Chapter 11 miniboss with Lacaio 1 (480, 360) and Lacaio 2 (480, 540), Kael leads | hand click at (470, 350) on Lacaio 1 | the effect at (470, 350); Lacaio 1's body recoils (peak x 490, back at 480); the main art stays at 670 |
| X11 | Kael leads, Lyra in slot 1 | hand click at (670, 440) | gold `1`, light-blue `2`; exactly one effect (FIRE); Lyra's sprite steps as today with no effect of its own |
| X12 | Kael leads, monster of 1 health | hand click at (670, 440) | the monster dies; the `slash` effect plays to its end; the art fades to alpha 0 over 500 ms; the next monster shows at x 670 with no `hit-fx:*` piece |
| X13 | Kael leads, chapter 6 (act 2: no art, the placeholder box) | hand click at (100, 100) | the effect at (670, 440), the centre of the box |

---

## User Stories

### P1: A hand click shows the effect of the leader's element ⭐ MVP

**User Story**: As a player, I want each of my clicks to show the element my leader strikes with so that the click feels like a blow of that hero.

**Why P1**: It is the feature.

**Acceptance Criteria**:

1. WHEN a hand click strikes while the leader's element is FIRE THEN the game SHALL show one `slash` effect of the Effect Table: 1 streak and 8 flames, 9 pieces named `hit-fx:FIRE` (X1).  <!-- event-driven -->
2. WHEN a hand click strikes while the leader's element is WATER THEN the game SHALL show one `bubbles` effect: 10 pieces named `hit-fx:WATER` (X2).  <!-- event-driven -->
3. WHEN a hand click strikes while the leader's element is NATURE THEN the game SHALL show one `leaves` effect: 8 pieces named `hit-fx:NATURE` (X3).  <!-- event-driven -->
4. WHEN a hand click strikes while the leader's element is LIGHT THEN the game SHALL show one `flashes` effect: 1 burst and 5 sparkles, 6 pieces named `hit-fx:LIGHT` (X4).  <!-- event-driven -->
5. WHEN a hand click strikes while the leader's element is DARKNESS THEN the game SHALL show one `smoke` effect: 7 pieces named `hit-fx:DARKNESS` (X5).  <!-- event-driven -->
6. WHEN a hand click strikes with the pointer on the body box of the monster it hits THEN the game SHALL centre the effect at the pointer (X1, X10).  <!-- event-driven -->
7. WHEN a hand click strikes with the pointer on no monster THEN the game SHALL centre the effect at the target's visual centre (Q4): (670, round(565 - art height x art scale / 2)) for the main monster with its art shown, (670, 440) for the main monster without art, (480, 360) or (480, 540) for an add (X6, X13).  <!-- event-driven -->
8. WHEN the leader changes between two hand clicks THEN the second click SHALL show the effect of the new leader's element.  <!-- event-driven -->
9. WHILE the heroes have not loaded the game SHALL show the FIRE effect on a hand click (the default attacker's element).  <!-- state-driven -->
10. WHEN Lyra's leader bonus makes a hand click land two hits THEN the game SHALL show exactly one effect for that click (X8).  <!-- event-driven -->
11. The game SHALL draw every piece of an effect at depth 0.95 and SHALL end every effect within its lifetime of the Effect Table (FIRE 490 ms, WATER 590 ms, NATURE 790 ms, LIGHT 490 ms, DARKNESS 750 ms), destroying each piece when its tween ends.  <!-- ubiquitous -->
12. IF the leader's element is none of the five THEN the game SHALL show no effect and SHALL still play the recoil.  <!-- unwanted-behavior -->

**Independent Test**: In the browser with Vex leading, one hand click on the monster at (670, 440) leaves 7 pieces named `hit-fx:DARKNESS` on the scene, each within 20 px of the click.

---

### P1: The monster hit by a hand click recoils ⭐ MVP

**User Story**: As a player, I want the monster to flinch when I hit it so that the blow feels like it landed.

**Why P1**: Owner request ("as if it is taking the hit").

**Acceptance Criteria**:

1. WHEN a hand click strikes the main monster THEN the game SHALL move its art and its placeholder body on x by the recoil offset: +10 px at 40 ms, -5 px at 80 ms, +2 px at 120 ms and 0 at 160 ms, linear between those points, from the rest x 670 (X1).  <!-- event-driven -->
2. WHEN a hand click strikes an add THEN the game SHALL move that add's body on x by the same offset from its rest x 480, and SHALL NOT move the main monster (X10).  <!-- event-driven -->
3. WHEN the main monster recoils THEN the game SHALL tint its art `#ff8080` from 0 ms until 50 ms and SHALL clear the tint from 50 ms on.  <!-- event-driven -->
4. WHEN a recoil ends THEN the body that recoiled SHALL stand exactly at its rest x (670 for the main art and body, 480 for an add) with no tint.  <!-- event-driven -->
5. WHEN a hand click strikes a monster that is still recoiling THEN the game SHALL restart its recoil from 0 ms at the rest x, so the offset never exceeds +10 px or -5 px.  <!-- event-driven -->
6. The recoil SHALL move neither the health bars, the HP text, the target marker nor the damage numbers.  <!-- ubiquitous -->
7. WHEN a hand click kills the main monster THEN its recoil SHALL play while the death fade runs, the fade SHALL still bring the monster parts to alpha 0 in 500 ms and the next encounter SHALL still show 1000 ms later with its art at x 670 (X12).  <!-- event-driven -->

**Independent Test**: In the browser with the loop running, one hand click on the monster moves `monsterArt.x` above 670 within 160 ms and leaves it at exactly 670 after 400 ms.

---

### P1: Only hand clicks show effects ⭐ MVP

**User Story**: As a player, I want the effects to answer my own clicks so that the screen does not fill with effects I did not make.

**Why P1**: Owner decision Q2.

**Acceptance Criteria**:

1. WHEN the auto click strikes THEN the game SHALL show no effect and play no recoil (X7).  <!-- event-driven -->
2. WHEN the team strikes with a click THEN the game SHALL show no effect and play no recoil for the team's hits; the click's own effect stays one (X11).  <!-- event-driven -->
3. WHEN a skill is used or a damage-over-time tick lands THEN the game SHALL show no effect and play no recoil.  <!-- event-driven -->
4. IF a hand click is ignored (the pause menu or a story scene open, a hero screen open, no living main monster) THEN the game SHALL show no effect and play no recoil.  <!-- unwanted-behavior -->

**Independent Test**: In the browser with the auto click on, 500 ms of fight lower the monster's health and leave no piece named `hit-fx:*`.

---

### P1: Effects stay light and follow the fight ⭐ MVP

**User Story**: As a player, I want the effects to stay smooth when I click fast and to stop when the fight stops so that they never get in the way.

**Why P1**: Rapid clicking is the core gesture of a clicker; a pause that does not hold the effects, or an effect left over a new monster, would read as a bug.

**Acceptance Criteria**:

1. WHEN a hand click would make a 7th live effect THEN the game SHALL first destroy every piece of the oldest live effect, so at most 6 effects are alive (X9).  <!-- event-driven -->
2. WHILE the pause menu is open the game SHALL hold every live effect and recoil still (no piece moves, fades or is destroyed) and SHALL continue them when the fight resumes.  <!-- state-driven -->
3. WHILE a story scene plays the game SHALL hold every live effect and recoil still and SHALL continue them when the scene closes.  <!-- state-driven -->
4. WHEN a new encounter shows THEN the game SHALL destroy every live effect at once and put every recoiling body back at its rest x with no tint (X12).  <!-- event-driven -->
5. WHEN a boss's time runs out THEN the game SHALL destroy every live effect at once and put every recoiling body back at its rest x with no tint.  <!-- event-driven -->
6. WHEN the chapter ends (no next encounter) THEN the game SHALL destroy every live effect at once and put every recoiling body back at its rest x with no tint.  <!-- event-driven -->
7. WHEN a hand click kills the main monster THEN its effect SHALL play to its end (Q8) and no piece of it SHALL remain when the next encounter shows (X12).  <!-- event-driven -->
8. The effects SHALL be drawn from 7 textures generated once per game (`hitfx-slash`, `hitfx-flame`, `hitfx-bubble`, `hitfx-leaf`, `hitfx-flash`, `hitfx-spark`, `hitfx-smoke`), each piece moved by exactly one tween; no particle emitter and no new file under `game/public/assets/`.  <!-- ubiquitous -->
9. The effects SHALL use their own random source, never the combat roll: a run with the roll fixed at 0.99 lands the same damage and critical hits with and without the effects.  <!-- ubiquitous -->

**Independent Test**: In the browser, a hand click followed by the pause menu leaves the effect's pieces unchanged for 600 ms; after resuming they are gone within 2 s.

---

## Edge Cases

- WHEN a hand click strikes an add that dies from it THEN the effect SHALL play at the pointer and the add's body SHALL recoil while it fades (unit only: the fade and the recoil are both pinned in the browser by HFX-02 AC 2 and HFX-04 AC 7).
- WHEN a hand click strikes during a farm fight (Rever chefes, Farmar chefe) THEN the effect and the recoil SHALL play as in the campaign.
- WHEN a farm fight starts or ends (`startFarm`, `leaveFarm` kill the tweens of `monsterParts`) THEN the art SHALL stand at x 670 on the encounter that shows (HFX-04 AC 4 covers it: both paths run `showEncounter`).
- WHEN two hand clicks land 20 ms apart THEN the art SHALL never stand right of 680 or left of 665.
- WHEN the art is missing (an encounter without art: act 2 and later) THEN the placeholder body SHALL recoil the same way.
- WHEN the scene shuts down (logout) THEN every live effect and recoil SHALL be cleared.

What stays unit-only (L-099): the edge cases "an add that dies from the click", "a farm start or leave", "no art" and "the scene shuts down"; HFX-01 AC 9 (the heroes load within a second of the fight in the browser, so "before they load" cannot be held there) and HFX-01 AC 12 (no hero of the game has another element; the browser cannot produce one). Every other edge case and every AC has an e2e scenario (tasks T4; the revision 2 numbers re-pinned by T8). The revision 3 numbers (Q19) are pinned in Vitest only (Q20, task T10); no e2e scenario changes for them. The default point of a monster without art (X13) has its own e2e scenario; only the recoil of the placeholder body stays unit-only.

---

## Player-Facing Texts

None. The feature adds no text.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| HFX-01 | P1: A hand click shows the effect of the leader's element | Tasks | Implementing |
| HFX-02 | P1: The monster hit by a hand click recoils | Tasks | Implementing |
| HFX-03 | P1: Only hand clicks show effects | Tasks | Implementing |
| HFX-04 | P1: Effects stay light and follow the fight | Tasks | Implementing |

**Coverage:** 4 total, 4 mapped to tasks, 0 unmapped.

---

## Success Criteria

- [ ] Every scenario of `game/e2e/hitEffects.spec.js` and every existing e2e file passes in the CI run of the release commit.
- [ ] `git grep -n "particles\|createEmitter" game/src` prints nothing (no particle emitter).
- [ ] `git diff --stat origin/main...HEAD -- game/public/assets` prints nothing (no new art file).
- [ ] The `ui-artist` review of the five effects and the recoil is APROVADO.
