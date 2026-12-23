# Late Game Rebalance Specification

## Problem Statement

A strong account crosses the middle and the end of the campaign without effort. Under today's rules a kit that farms (design § Profiles) beats the chapter 12 boss in 10 s, the chapter 14 boss in 5 s and the chapter 15 boss in 10 s of a 90 s limit, and a player who only leaves the free 500 ms auto click on beats every miniboss and boss of chapters 8 to 15. Strength and farming buy nothing, because nothing asks for them. Three things around it also need work: a disadvantaged element still deals half, so the leader's element barely matters; an `Escudo de golpes` loses one charge for each hit of the team, so five heroes break it five times faster than one; and the enemy line says `Fraco: Natureza`, which can be read as "the enemy is weak" or as "Nature is weak". The HUD also has two ways to farm a miniboss (the `Farmar chefe` switch and the Mapa).

## Facts From the Code and the Simulation (not decisions)

Checked on the working tree at `1b380b39` (v0.19.0). Every figure comes from `sim/balance.mjs`, whose output is `sim/results.txt`.

- The multipliers live only in `game/src/domain/combat/elements.js` (`STRONG` 2, `WEAK` 0.5). The backend has no copy, and the click power ranking does not use the element.
- `AffixState.land` (`game/src/domain/combat/monsterAffix.js`) spends one charge per strike: click, each hit of a double click, each ally, each skill hit and each tick.
- Chapter numbers are seeded by `ChapterDefinition.of` (`backend/.../domain/Chapter.kt`). `ChapterSeeder` never overwrites a stored chapter, so stored rows change only by a Flyway migration. The latest one is `V21__rankings.sql`.
- **The team's hits are not what makes the game easy.** On the chapter 11 boss they are 0.3 % of the reference player's damage. What carries that player is refined equipment (without the refine a click deals 0.22 of the damage), combo talents (0.25 without them) and the allies' *passives* (0.26 without allies). The previous fit (`early-game-rebalance`) assumed a kit with one plain weapon and no team, so it never saw them.
- A miniboss that was just beaten can be fought again from the Mapa at once, so removing the switch removes no capability.
- After the switch goes, the only way to leave a farm fight by hand is Esc, `2. Sair da luta`, `Sim, sair`, under a text that says it counts as a defeat (it does not in a farm).

## Goals

- [ ] For the player who farms (design § Profiles, 6 clicks a second), chapter bosses from chapter 6 on take 37 to 75 s of the 90 s limit (today 5 to 44 s) and the slowest miniboss of each chapter takes 16 to 33 s of the 45 s limit (today 5 to 16 s).
- [ ] From chapter 6 on, the free 500 ms auto click alone fails at least one fight of every chapter, both with the kit the campaign leaves and with the farm kit.
- [ ] Every fight of chapters 6 to 15 is won by the farm kit, so no wall is out of reach of farming.
- [ ] Chapters 1 and 2 are won by each starting hero alone; chapters 3 to 5 by the starting hero or the hero of chapter 2, whichever has the better element, once the player holds the equipment the campaign gives by then.
- [ ] Chapters 1 to 5 take no longer than today in total (52.3 min of fights against 55.1, Kael at 6 clicks a second).

## Out of Scope

| Feature | Reason |
| --- | --- |
| Automatic focus on miniboss adds | Withdrawn by the owner |
| Targeting and the position of damage numbers | Owner: do not change |
| Lower ally damage | It is 0.3 % of the damage (Q5) |
| Time limits, defenses, critical resistances, phases, add buffs, shield charges, drops, prices, talents | The fit moves health only |
| The x2, x1.8, x0.9 and x1 multipliers | Not asked |
| The text `Isso conta como derrota.` when the player leaves a farm fight through the pause menu | Exists today; the new button (LGR-07) gives a path without it |
| Paid auto click levels | Q8: they keep their value; only reported |
| Phone layout | The game targets PC only |

---

## Chapter Table

Bold cells change. Limits (45 s, 90 s), 8 phases, defenses and critical resistances stay. Adds of chapters 11 to 15 stay at 3 times the phase health.

**Phase monster health.** Chapters 3 to 10 keep today's values.

| Chapter | Stage 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **1** | 40 | 53 | 71 | 94 | 125 | 166 | 221 | 294 | 392 | 521 |
| **2** | 260 | 304 | 356 | 416 | 487 | 570 | 667 | 780 | 913 | 1068 |
| **11** | 138000 | 143520 | 149261 | 155231 | 161440 | 167898 | 174614 | 181599 | 188863 | 196417 |
| **12** | 165000 | 171600 | 178464 | 185603 | 193027 | 200748 | 208778 | 217129 | 225814 | 234846 |
| **13** | 198000 | 205920 | 214157 | 222723 | 231632 | 240897 | 250533 | 260554 | 270977 | 281816 |
| **14** | 257000 | 267280 | 277971 | 289090 | 300654 | 312680 | 325187 | 338194 | 351722 | 365791 |
| **15** | 337000 | 350480 | 364499 | 379079 | 394242 | 410012 | 426413 | 443469 | 461208 | 479656 |

**Miniboss factor and chapter boss.** Miniboss health = factor x phase health of its stage (today the factor is 3 in every chapter).

| Chapter | Factor | Miniboss stage 1 to 10 | Today | Chapter boss | Today |
| --- | --- | --- | --- | --- | --- |
| 1 | 3 | **120 to 1563** | 207 to 2694 | 6000 | 6000 |
| 2 | 3 | **780 to 3204** | 795 to 7866 | **7500** | 12500 |
| 3 | 3 | 3000 to 11409 | 3000 to 11409 | 13000 | 13000 |
| 4 | 3 | 14250 to 20283 | 14250 to 20283 | 34000 | 34000 |
| 5 | 3 | 21750 to 30957 | 21750 to 30957 | 80000 | 80000 |
| 6 | **5** | **50000 to 71165** | 30000 to 42699 | **150000** | 130000 |
| 7 | **5** | **140000 to 199265** | 84000 to 119559 | **600000** | 139000 |
| 8 | **8** | **288000 to 409912** | 108000 to 153717 | **1400000** | 313000 |
| 9 | **10** | **580000 to 825520** | 174000 to 247656 | **2400000** | 475000 |
| 10 | **16** | **1136000 to 1616880** | 213000 to 303165 | **3100000** | 900000 |
| 11 | **11** | **1518000 to 2160587** | 114000 to 162258 | **4000000** | 956000 |
| 12 | **18** | **2970000 to 4227228** | 192000 to 273276 | **18000000** | 1850000 |
| 13 | **28** | **5544000 to 7890848** | 270000 to 384294 | **32000000** | 1940000 |
| 14 | **42** | **10794000 to 15363222** | 399000 to 567900 | **48000000** | 2837000 |
| 15 | **48** | **16176000 to 23023488** | 483000 to 687459 | **50000000** | 4265000 |

The `Carapaça` amount is 4 per mille of the phase health, rounded up. Only one stored amount changes: the chapter 12 boss, 365 to **940**.

## Player-Facing Texts

| Where | Text |
| --- | --- |
| Weak chip (`weak-chip`) | `Fraco contra Água x2`, `Fraco contra Natureza x2`, `Fraco contra Fogo x2` |
| Resist chip (`resist-chip`) | `Resiste a Natureza x0,3`, `Resiste a Fogo x0,3`, `Resiste a Água x0,3` |
| Element wheel rule | `Fogo vence Natureza, Natureza vence Água, Água vence Fogo: x2. Ao contrário: x0,3` |
| Button of the Mapa | `Voltar à campanha` |
| Removed | `Farmar chefe` |

| Enemy | Weak chip | Resist chip |
| --- | --- | --- |
| FIRE | `Fraco contra Água x2` | `Resiste a Natureza x0,3` |
| WATER | `Fraco contra Natureza x2` | `Resiste a Fogo x0,3` |
| NATURE | `Fraco contra Fogo x2` | `Resiste a Água x0,3` |
| LIGHT, DARKNESS | none | none |

---

## Assumptions & Open Questions

The tasks are written on the defaults. A row marked "no" waits for the owner.

| # | Question | Default | Rationale | Confirmed? |
| --- | --- | --- | --- | --- |
| Q1 | Does the weaker reduction hold for the whole triad, or only fire against water? | Whole triad: every disadvantaged hit goes from x0.5 to x0.3 | The owner gave one example; a rule for one pair would need its own text and break the symmetry of the wheel | no |
| Q2 | While the shield is up, what do the team, skills and ticks do? | They deal 0 and spend no charge | Same rule for everyone and the shield stays a wall for clicks. Letting them through changes nothing measurable: the chapter 11 boss takes 41 s either way | no |
| Q3 | How many charges does Lyra's double click spend? | 1. If it breaks the shield, the second hit and the team hits of that click land | The owner said "one charge per click" | no |
| Q4 | Does an auto click spend a charge? | Yes, one, like a manual click | One strike path (AD-014, AD-035). At 500 ms the 30 charges take 15 s, so idling is already slow against a shield | no |
| Q5 | Lower the allies' damage, or only raise health? | Only raise health | Ally hits are 0.3 % of the damage on the chapter 11 boss; a nerf would punish the team and change nothing | no |
| Q6 | How long should a boss take, and from which chapter is it a grind? | Health rises from chapter 6. For the farm kit at 6 clicks a second a boss takes 221 to 447 clicks (37 to 75 s). A campaign-only player with well-spent talents is first stopped in chapter 14; one with loosely spent talents in chapter 12 | Chapters 1 to 5 stay quick, and from chapter 8 on today's idle player passes everything, so the rise has to start before that; from 12 the refine and the stars of a farm exceed what the campaign gives. Alternatives: factor and boss 30 % lower (softer), or a second fit with a stronger kit so that the forced farm starts at 12 for everyone | no |
| Q7 | Without the switch, how does the player leave a farm fight? | A `Voltar à campanha` button in the Mapa while a farm fight runs | Otherwise the only exit is the pause menu, whose text says the fight counts as a defeat | no |
| Q8 | The paid auto click still carries an idle player: at 50 ms (185 crystals) it passes chapters 6 to 15 even without farming, at 150 ms (35 crystals) with the farm kit. Change it? | No | The crystals come from account resets, so it is a reward for playing the campaign again; a change takes back something players bought | no |
| Q9 | What happens to the boss times already recorded in the ranking? | They stay (AD-037) | Nothing is deleted. The old times of chapters 6 to 15 were set against 1.2 to 16.9 times less boss health, so they become much harder to beat and those boards may freeze; chapter 2 gets easier. Archiving and clearing them is possible later in its own migration, and is safer once no open page still fights with the old health | no |
| Q10 | Tell players that talents can be bought again for free? | Only in the release notes | A free `Reiniciar pontos` multiplies the reference player's click by 5.0 on the chapter 11 boss and by 7.2 on the chapter 12 boss; the button exists. An in-game notice is a separate feature | no |
| Q11 | Where does the auto click button go once its neighbour is gone? | From x 867 to x 887, centred in the free end of the bar; its window stays where it is | Leaves no hole at the right end; the window cannot move because of the hero rail | no |
| Q12 | Do LIGHT and DARKNESS enemies get chips? | No, as today | No element hits them above x1 and none falls below x0.9, so there is nothing to choose | no |
| A1 | Open fights during the deploy | The page keeps the numbers it loaded until it loads the chapter again | Same rule as `early-game-rebalance`; no player loses a position | n/a |

**Open questions:** none. The owner approved the spec on 2026-12-23 with the recommended default of every question. On Q8 the owner decided: the paid auto click stays as it is on purpose, because a player who pays has no time to grind.

---

## User Stories

### P1: The wrong element hurts ⭐ MVP

**User Story**: As a player, I want my leader's element to matter, so that changing the leader is a real choice.

**Independent Test**: A Fire leader with damage 1 hits a Water monster for 0.3.

**Acceptance Criteria**:

1. WHEN a hit of element FIRE lands on WATER, WATER on NATURE or NATURE on FIRE THEN the damage SHALL be multiplied by 0.3.  <!-- LGR-01 -->
2. The system SHALL keep the multipliers 2 (advantage), 1.8 (LIGHT or DARKNESS on the triad), 0.9 (triad on LIGHT or DARKNESS, and LIGHT and DARKNESS on each other) and 1 (same element).  <!-- LGR-01 -->
3. WHEN an ally, a skill or a tick hits with a disadvantaged element THEN the same 0.3 SHALL apply.  <!-- LGR-01 -->

### P1: The enemy says what it is weak to and what it resists ⭐ MVP

**User Story**: As a player, I want to read which element to bring and which to avoid, so that I do not have to guess what `Fraco` refers to.

**Independent Test**: A Water monster shows `Fraco contra Natureza x2` and `Resiste a Fogo x0,3`.

**Acceptance Criteria**:

1. WHILE a FIRE, WATER or NATURE monster is on screen the system SHALL show the weak chip and the resist chip with the texts of § Player-Facing Texts, side by side above the enemy line, weak chip on the left.  <!-- LGR-02 -->
2. WHILE both chips show, each SHALL carry `data-element` with the element it names and a dot in that element's colour.  <!-- LGR-02 -->
3. WHILE a LIGHT or DARKNESS monster is on screen the system SHALL show neither chip and SHALL keep the enemy line centred on scene y 596.  <!-- LGR-02 -->
4. WHEN the monster dies, the boss runs out of time or the chapter is complete THEN both chips SHALL be hidden.  <!-- LGR-02 -->
5. WHILE a miniboss with adds is fought both chips SHALL stay at or right of scene x 535, clear of the second add, and left of scene x 907, clear of the hero rail.  <!-- LGR-02 -->
6. The element wheel SHALL show the rule text of § Player-Facing Texts, with both multipliers read from `elementMultiplier`.  <!-- LGR-02 -->

### P1: The hit shield counts clicks ⭐ MVP

**User Story**: As a player, I want `Escudo de golpes` to lose one charge per click, so that the number on the chip matches what I do.

**Independent Test**: With four allies, one click on a 30-charge shield leaves 29.

**Acceptance Criteria**:

1. WHEN a click lands on a monster whose shield has charges THEN the shield SHALL lose exactly 1 charge and the click SHALL deal 0.  <!-- LGR-03 -->
2. WHILE the shield has charges, hits of allies, skills and ticks SHALL deal 0 and SHALL spend no charge.  <!-- LGR-03 -->
3. WHEN Lyra's double click lands on a shield with 2 or more charges THEN both hits SHALL deal 0 and 1 charge SHALL be spent.  <!-- LGR-03 -->
4. WHEN a click spends the last charge THEN the remaining hits of that click (the second hit of Lyra, then the team) SHALL land with their damage and the 6000 ms recharge SHALL start.  <!-- LGR-03 -->
5. WHEN an auto click lands on a shield with charges THEN it SHALL spend 1 charge, like a manual click.  <!-- LGR-03 -->
6. WHEN a click lands on an add of a shielded miniboss THEN the shield SHALL keep its charges.  <!-- LGR-03 -->

### P1: Health follows the strength of a player who farms ⭐ MVP

**User Story**: As a player, I want the middle and the end of the campaign to ask for strength, so that farming and building a team pay off.

**Independent Test**: The chapter 12 boss starts at 18 000 000 health.

**Acceptance Criteria**:

1. The seeded chapters SHALL carry the phase, miniboss and chapter boss health of § Chapter Table.  <!-- LGR-04 -->
2. The seeded adds of chapters 11 to 15 SHALL have 3 times the new phase health and today's defense buffs.  <!-- LGR-04 -->
3. The seeded `Carapaça` of the chapter 12 boss SHALL be 940.  <!-- LGR-04 -->
4. WHEN the backend starts on a database that holds today's numbers THEN the migration SHALL give every stage, add, chapter boss and the chapter 12 `Carapaça` the numbers of § Chapter Table.  <!-- LGR-05 -->
5. IF a stored row holds a value other than today's seed THEN the migration SHALL leave that value as it is.  <!-- LGR-05 -->
6. WHEN the migration runs a second time THEN it SHALL change nothing.  <!-- LGR-05 -->
7. WHILE the previous backend runs on the migrated database it SHALL read and serve the chapters without error.  <!-- LGR-05 -->

### P1: One way to farm ⭐ MVP

**User Story**: As a player, I want to farm bosses only from the Mapa, so that the battle bar has no second control for the same thing.

**Independent Test**: The battle bar has no `Farmar chefe`; beating a miniboss moves on to the next stage.

**Acceptance Criteria**:

1. The system SHALL not show the `Farmar chefe` switch at any point of the campaign.  <!-- LGR-06 -->
2. WHEN a campaign miniboss is beaten THEN the campaign SHALL move to its next encounter.  <!-- LGR-06 -->
3. WHERE the auto click is open to the player its button SHALL be centred on scene x 887 and its window SHALL keep its right edge at scene x 903.  <!-- LGR-06 -->
4. WHILE a farm fight runs the Mapa SHALL show the button `Voltar à campanha` right of the map title.  <!-- LGR-07 -->
5. WHEN the player clicks `Voltar à campanha` THEN the Mapa SHALL close, the farm SHALL end and the campaign encounter the player left SHALL start at full health, with no outcome reported.  <!-- LGR-07 -->
6. WHILE no farm fight runs the Mapa SHALL not show the button `Voltar à campanha`.  <!-- LGR-07 -->

---

## Edge Cases

- A page left open over the deploy keeps the old health and, until it reloads, the old game code. Its wins count as before.
- A player in the middle of a chapter keeps the stage and phase; only the health of the next loaded encounter changes. A player who has already passed a chapter loses nothing.
- Between the switch of the backend and the publish of the game (minutes), the old game plays the new health with x0.5; the new game never waits for a new field, because the payload has the same shape.
- If the farm ends by itself (no chapter boss wins left today) while the Mapa is open, a click on a stale `Voltar à campanha` does nothing.

## Requirement Traceability

| Requirement | Story | Tasks | Status |
| --- | --- | --- | --- |
| LGR-01 | The wrong element hurts | T3, T9 | Implementing |
| LGR-02 | The enemy says what it is weak to | T3, T4, T10, T11 | Implementing |
| LGR-03 | The hit shield counts clicks | T5, T9, T11 | Implementing |
| LGR-04 | Health follows strength (seed) | T1, T9 | Implementing |
| LGR-05 | Health follows strength (stored rows) | T2 | Implementing |
| LGR-06 | One way to farm (switch removed) | T6, T10, T11 | Implementing |
| LGR-07 | One way to farm (back to the campaign) | T7, T11 | Implementing |

## Success Criteria

- [ ] `node .specs/features/late-game-rebalance/sim/balance.mjs check` prints `= tabela nova: true` on the released code.
- [ ] `git grep -n "farm-toggle\|farmBySwitch\|Farmar chefe" game/src game/public game/e2e game/ui-review` prints only assertions that the switch is absent.
- [ ] The CI run of the release commit is green and the `ui-artist` review is APROVADO.
