# Hit Effects Specification

**Status**: Approved. Q1 to Q16 confirmed by the owner (relayed by the orchestrator, 2026-12-18).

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
| **Q4** Where the effect stands | At the pointer when the pointer is on the body box of the monster it hits (an add's 110 x 125 box, or the main 220 x 250 box); otherwise (a click on no monster, which hits the target) at the target's body centre: (670, 440) for the main monster, (480, 360) or (480, 540) for an add | The blow lands where the player clicked; a click beside the monster still hits the target, so the effect goes where the blow lands. Confirmed by the owner (2026-12-18) | n |
| **Q5** How each effect looks | The recipes of the Effect Table below (shapes, counts, sizes, colours, motion, durations) | Concrete numbers so the effect can be built and checked; every effect ends within 800 ms, the life of a damage number. Confirmed by the owner (2026-12-18) | n |
| **Q6** The recoil | The monster art (or its placeholder body) moves on x only: +10 px (away from the heroes, who stand on the left) at 40 ms, -5 px at 80 ms, +2 px at 120 ms, back at exactly its rest x at 160 ms, straight lines between. The main art is tinted `#ff8080` for the first 80 ms. The health bar, the HP text, the marker and the numbers do not move | A short knock-back reads as a blow without blurring the art; the bar and text stay readable. Confirmed by the owner (2026-12-18) | n |
| **Q7** Fast hand clicking | At most 6 effects alive at once; a 7th removes the oldest at once (its pieces destroyed). The recoil restarts from 0 ms on every hand click and never stacks past +10 px | 6 effects are at most 60 small images, smooth on any PC; a human clicks about 10 times a second and an effect lives at most 790 ms. Confirmed by the owner (2026-12-18) | n |
| **Q8** The click that kills | Its effect plays to its end (at most 790 ms, inside the 1500 ms of fade and respawn); its recoil plays while the monster fades | The killing blow is the one the player most wants to see. Confirmed by the owner (2026-12-18) | n |
| **Q9** How the effects are drawn | Procedurally: 7 textures baked once per game with Phaser Graphics (`generateTexture`), shown as images, each image moved by exactly one tween; no particle emitter, no new art file | Tweens stop with `tweens.paused` (the pause menu and the story scenes) and with the sleeping loop of the e2e tests; particle emitters do not. Confirmed by the owner (2026-12-18) | n |
| **Q10** An add that is hit | Its 110 x 125 body recoils like the main monster, rest x 480; no tint (a rectangle has none) | Same reaction for every monster the click hits. Confirmed by the owner (2026-12-18) | n |
| **Q11** The pause menu and the story scenes | While either is open every live effect and recoil holds still and continues when it closes; a hand click is ignored as today, so it shows nothing | Same rule as every other tween of the fight (AD-036). Confirmed by the owner (2026-12-18) | n |
| **Q12** Encounter change | A new encounter (`showEncounter`, which also runs for a farm start or leave, a realignment and an account reset), a boss timeout and the chapter end destroy every live effect at once and put every recoiling body back at its rest x with no tint | No effect of an old monster may hang over the new one. Confirmed by the owner (2026-12-18) | n |
| **Q13** Depth | The effects draw at depth 0.95: over the monster, its adds, the allies and the target marker (0.9), under the damage numbers (1) | The numbers stay readable on top of the effect. Confirmed by the owner (2026-12-18) | n |
| **Q14** Unknown element | If the element is not one of the five, the hand click shows no effect and the recoil still plays | Cannot happen with today's heroes; no crash if it ever does. Confirmed by the owner (2026-12-18) | n |
| **Q15** A switch to turn the effects off | None | Not asked. Confirmed by the owner (2026-12-18) | n |
| **Q16** Delivery | The feature ships on the branch `ci/hit-effects`; `main` gets it only when the CI run of the author check task is green and the UI review is APROVADO | The new e2e file runs only in CI; the watcher deploys every game commit on `main` (`CLAUDE.md` § Git workflow). Confirmed by the owner (2026-12-18) | n |

**Open questions:** none.

---

## Effect Table

Every effect is centred on the hit point C = (Cx, Cy) of Q4. `r` is a random number in [0, 1) drawn anew for each use (the effects never use the combat roll `services.random`, so critical hits do not change). An angle is in degrees, clockwise from the +x axis (Phaser `angle`). "Start" values are set when the piece is created, "end" values are reached by its one tween. Every piece fades to alpha 0 at its end and is destroyed then. Each piece's tween starts after its delay.

| Element | Kind | Pieces | Texture (size px) and colour | Start | End | Duration, delay, ease |
| --- | --- | --- | --- | --- | --- | --- |
| FIRE | `slash` | 1 streak | `hitfx-slash` (160 x 16): a blade tapered at both ends, outer `#ff8a1f`, inner core `#fff4d6`; no tint | at C, angle -35, scaleX 0.3, scaleY 1, alpha 1 | scaleX 1.1, alpha 0 | 260 ms, delay 0, `Cubic.easeOut` |
| FIRE | `slash` | 8 flames (i = 0..7) | `hitfx-flame` (12 x 16): a white teardrop, tinted by i mod 3: `#ff4500`, `#ff8a1f`, `#ffd35c` | on the streak line at distance d = -64 + i x 128 / 7 from C: (Cx + d cos(-35°), Cy + d sin(-35°)); scale 1, alpha 1 | x + (r - 0.5) x 20, y - (30 + r x 20), scale 0.3, alpha 0 | 380 ms, delay 40 + 10 i, `Sine.easeOut` |
| WATER | `bubbles` | 10 bubbles (i = 0..9) | `hitfx-bubble` (24 x 24): a circle of radius 11 filled `#4fb3ff` at alpha 0.35, a 2 px ring `#bfe9ff`, a white highlight of radius 3 at (8, 8); no tint | at C + (cos a, sin a) x 30 r2, a = 360 r1; scale s = 0.4 + 0.6 r3; alpha 0.9 | x + (r - 0.5) x 24, y - (40 + 30 r), scale 1.2 s, alpha 0 | 500 ms, delay 10 i, `Sine.easeOut` |
| NATURE | `leaves` | 8 leaves (i = 0..7) | `hitfx-leaf` (18 x 10): a white ellipse leaf with a 1 px midrib `#1b5e20`, tinted by i mod 3: `#4caf50`, `#8bc34a`, `#2e7d32` | at (Cx + (r - 0.5) x 100, Cy - 10 - 30 r), angle 360 r, scale 1, alpha 1 | x + (r - 0.5) x 50, y + 60 + 30 r, angle + 180 (r ≥ 0.5) or - 180 (r < 0.5), alpha 0 | 650 ms, delay 20 i, `Sine.easeIn` |
| LIGHT | `flashes` | 1 burst | `hitfx-flash` (64 x 64): concentric circles at the centre, radius 32 `#fff3b0` alpha 0.15, 24 `#fff3b0` alpha 0.3, 16 white alpha 0.6, 8 white alpha 1; blend ADD | at C, scale 0.3, alpha 1 | scale 1.4, alpha 0 | 220 ms, delay 0, `Cubic.easeOut` |
| LIGHT | `flashes` | 5 sparkles (i = 0..4) | `hitfx-spark` (20 x 20): a four-point star `#fff7c2`; blend ADD | at C + (cos a, sin a) x (15 + 30 r2), a = 360 r1; angle 0, scale 0.2, alpha 1 | angle 90, scale 1, alpha 0 | 300 ms, delay 30 + 40 i, `Sine.easeOut` |
| DARKNESS | `smoke` | 7 puffs (i = 0..6) | `hitfx-smoke` (40 x 40): white concentric circles at the centre, radius 20 alpha 0.25, 14 alpha 0.45, 8 alpha 0.7, tinted by i mod 3: `#2b2236`, `#463a58`, `#1a1420` | at C + (cos a, sin a) x 20 r2, a = 360 r1; scale 0.5, alpha 0.8 | x + cos a x (25 + 20 r), y + sin a x (25 + 20 r) - 15, scale 1.6, alpha 0 | 600 ms, delay 25 i, `Sine.easeOut` |

Lifetimes (last delay + duration): FIRE 490 ms, WATER 590 ms, NATURE 790 ms, LIGHT 490 ms, DARKNESS 750 ms. Piece counts: FIRE 9, WATER 10, NATURE 8, LIGHT 6, DARKNESS 7.

Every piece is named `hit-fx:<ELEMENT>` (for example `hit-fx:FIRE`) and drawn at depth 0.95.

---

## Examples

Every example: chapter 5, auto click off, FIRE phase monster of 1000 health with art, defense 0, critical roll 0.99, no team, unless the row says otherwise.

| # | Setup | Action | Result |
| --- | --- | --- | --- |
| X1 | Kael leads | hand click at (700, 420) | one `slash` effect: the streak at (700, 420), angle -35, and 8 flames; 9 pieces named `hit-fx:FIRE`; the art recoils, peak x 680 at 40 ms, back at 670 at 160 ms; health 999 |
| X2 | Orina leads | hand click at (670, 440) | one `bubbles` effect: 10 pieces `hit-fx:WATER`, each within 30 px of (670, 440) |
| X3 | Lyra leads | hand click at (670, 440) | one `leaves` effect: 8 pieces `hit-fx:NATURE`, each between x 620 and 720 and between y 400 and 430 |
| X4 | Seraphine leads | hand click at (670, 440) | one `flashes` effect: 6 pieces `hit-fx:LIGHT`: the burst at (670, 440) and 5 sparkles 15 to 45 px from it |
| X5 | Vex leads | hand click at (670, 440) | one `smoke` effect: 7 pieces `hit-fx:DARKNESS`, each within 20 px of (670, 440) |
| X6 | Kael leads | hand click at (100, 100) (no monster there) | the effect at (670, 440), the main body centre |
| X7 | Kael leads, auto click on at level 0 (500 ms) | 500 ms of fight | health 999; no piece named `hit-fx:*`; the art stays at x 670 |
| X8 | Lyra leads, roll 0 (double click) | hand click at (670, 440) | two orange `1` (two critical hits; NATURE against the FIRE monster deals x0.5, so 1 x 0.5 x 2 = 1 each); health 998; one `leaves` effect (8 pieces); one recoil |
| X9 | Kael leads | 7 hand clicks in a row with the effects frozen | 6 effects alive, 54 pieces `hit-fx:FIRE`; the pieces of the first effect are destroyed |
| X10 | Chapter 11 miniboss with Lacaio 1 (480, 360) and Lacaio 2 (480, 540), Kael leads | hand click at (470, 350) on Lacaio 1 | the effect at (470, 350); Lacaio 1's body recoils (peak x 490, back at 480); the main art stays at 670 |
| X11 | Kael leads, Lyra in slot 1 | hand click at (670, 440) | gold `1`, light-blue `2`; exactly one effect (FIRE); Lyra's sprite steps as today with no effect of its own |
| X12 | Kael leads, monster of 1 health | hand click at (670, 440) | the monster dies; the `slash` effect plays to its end; the art fades to alpha 0 over 500 ms; the next monster shows at x 670 with no `hit-fx:*` piece |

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
7. WHEN a hand click strikes with the pointer on no monster THEN the game SHALL centre the effect at the target's body centre: (670, 440) for the main monster, (480, 360) or (480, 540) for an add (X6).  <!-- event-driven -->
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
3. WHEN the main monster recoils THEN the game SHALL tint its art `#ff8080` from 0 ms until 80 ms and SHALL clear the tint after 80 ms.  <!-- event-driven -->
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

What stays unit-only (L-099): the edge cases "an add that dies from the click", "a farm start or leave", "no art" and "the scene shuts down"; HFX-01 AC 9 (the heroes load within a second of the fight in the browser, so "before they load" cannot be held there) and HFX-01 AC 12 (no hero of the game has another element; the browser cannot produce one). Every other edge case and every AC has an e2e scenario (tasks T4).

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
