# Late Game Rebalance Design

**Spec**: `spec.md`. **Decision**: AD-038 (accepted). **Simulation**: `sim/balance.mjs`; the output of the last run is `sim/results.txt`, the source of every figure here.

## Approach

Five small changes on seams that exist: one constant in the element table, one argument on the path a strike takes to the monster's affix, one more chip, one control removed and one button added in the game; a per-chapter miniboss factor, new seed tables and a data migration in the backend. No new field in any payload, no new table, no new dependency.

## Simulation

### Method

`sim/model.mjs` imports the game's own classes (`SkillCombat`, `Monster`, `AffixState`, `Fight`, `Combo`, `AutoClicker`, `leaderAttacker`, `allyAttacker`, `landTeam`, the passives) and runs a fight frame by frame at 60 frames a second, with seeded critical rolls. `sim/tables.mjs` holds the seed of `Chapter.kt` (section `check` compares it with the source: equal) and the new one. "Active" is 6 clicks a second. It leaves out aim, pauses and, except in the validation, skills: an active player who uses skills is faster than shown.

Run from the repository root: `node .specs/features/late-game-rebalance/sim/balance.mjs [section]`.

### Validation against the reference player

| Check | Recorded | Model | Difference |
| --- | --- | --- | --- |
| Best click power | 498.885 | 498.885 | none |
| Chapter 11 boss, clicks | about 190 | 165 (10th to 90th percentile 143 to 188) | -12.9 % |
| The same, seconds | 30.7 (32.2 less the 1.5 of the entrance) | 27.6 at 6 clicks a second | -10.1 % |
| The same with every skill on cooldown | - | 140 clicks, 23.4 s | -26.2 % in clicks |

The model is a little optimistic: the reported fight sits just above its 90th percentile. Two likely causes, neither proven: clicks that missed, and a shield left up while waiting. The figures below may therefore be about 10 % short for a real player; the margins left under the limits (15 s on a boss, 12 s on a miniboss for the farm kit) cover that. Only one recorded fight has a known click count, so this is one point, not a proof.

### Why today's late game is easy

Expected click of the reference player on the chapter 11 boss, with parts of the kit removed:

| Kit | Share of the click |
| --- | --- |
| Complete | 1.00 (7938) |
| Allies with no stars and no equipment (passives stay) | 1.00 |
| No allies, so no passives | 0.26 |
| No combo talents | 0.25 |
| Equipment without refine | 0.22 |
| No equipment | 0.09 |

Ally hits are 0.3 % of the damage of that fight. The last fit assumed one plain weapon and no team, so its health fits a click of 4988 with four stars, while refine, combo and passives multiply each other. Health is the lever, not the allies.

### Where the curve turns

- Chapters 1 and 2 go **down**: with x0.3 and today's health, Kael (126 % of the limit at 1-7), Orina (149 % at 1-8) and Lyra (152 % at 1-1) would all be stopped in chapter 1. The new values leave each of them at 80 % to 89 % of the limit at worst.
- Chapters 3 to 5 stay. With no equipment at all, the starting hero alone is stopped in chapter 3 by x0.3 (chapter 3 boss: Kael 365 %, Orina 269 %; Lyra 126 % at 3-9). Changing to the chapter 2 hero solves chapters 3 and 4 for all three; the change is free and the new hero is always the one the starting hero needs.
- The chapter 5 boss takes Orina or Kael at 135 % of the limit with talents only, the same as today; with the equipment the campaign has given by then it takes 49 s.
- Chapters 6 to 10 keep the phase monsters and raise the miniboss factor and the boss, so walking through a stage stays quick and the timed fights ask for strength.
- Chapters 11 to 15 raise all three. The factor drops from 16 to 11 at chapter 11 because the two adds there already carry 6 phase monsters of health.

Section `fit` prints the highest factor and boss health that meet a time target for the farm kit; the chosen numbers are at or below it (chapter 6 boss: 150000 against 149324, rounded).

### Early chapters

Worst fight of each chapter as a share of its limit; a new account, talents only, 6 clicks a second (X = lost).

| Rules | Leader | Ch 1 | Ch 2 | Ch 3 | Ch 4 | Ch 5 |
| --- | --- | --- | --- | --- | --- | --- |
| Today | Kael alone | 80 % | 89 % | 116 % X | 141 % X | 136 % X |
| Today | Kael or Lyra | - | 80 % | 61 % | 55 % | 61 % |
| Today | Orina or Kael | - | 88 % | 57 % | 77 % | 135 % X |
| Today | Lyra or Orina | - | 44 % | 33 % | 38 % | 61 % |
| New | Kael alone | 80 % | 89 % | 365 % X | 284 % X | 218 % X |
| New | Kael or Lyra | - | 48 % | 64 % | 61 % | 66 % |
| New | Orina alone | 87 % | 74 % | 161 % X | 269 % X | 262 % X |
| New | Orina or Kael | - | 42 % | 57 % | 77 % | 135 % X |
| New | Lyra alone | 86 % | 85 % | 126 % X | 104 % X | 81 % |
| New | Lyra or Orina | - | 24 % | 33 % | 38 % | 61 % |

Minutes of fights per chapter (campaign kit, active, defeats and farm not counted):

| Rules | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Today | 17.8 | 10.9 | 7.9 | 9.3 | 9.2 | 6.9 | 8.8 | 7.6 | 7.8 | 7.5 | 5.1 | 5.7 | 6.4 | 7.9 | 8.9 |
| New | 13.8 | 7.9 | 9.7 | 10.6 | 10.3 | 7.7 | 10.5 | 9.6 | 10.2 | 10.4 | 12.6 | 12.9 | 14.5 | 18.3 | 23.3 |

### Profiles

Each cell is today -> new, in clicks (cl) and seconds; `X` = the limit runs out first. Limits: 45 s a miniboss, 90 s a boss, plus the 5 s of Kael's passive when he is in the team. Today = x0.5 and every hit spends a charge; new = x0.3 and one charge a click.

**1. Reference player, today's kit and talents, always led by the best hero they own for the fight**

| Ch | Phase monster, today -> new | Median miniboss | Slowest miniboss | Minibosses lost, new | Boss |
| --- | --- | --- | --- | --- | --- |
| 10 | 12 cl 1.9 s -> 12 cl 1.9 s | 22 cl 4 s -> 65 cl 11 s | 10-10 31 cl 5 s -> 10-10 92 cl 15 s | none | 94 cl 16 s -> 263 cl 44 s |
| 11 | 7 cl 1.2 s -> 19 cl 3.2 s | 24 cl 4 s -> 111 cl 19 s | 11-10 34 cl 6 s -> 11-10 147 cl 25 s | none | 83 cl 14 s -> 427 cl 71 s |
| 12 | 10 cl 1.7 s -> 22 cl 3.7 s | 39 cl 7 s -> 183 cl 30 s | 12-10 46 cl 8 s -> 12-10 295 cl 49 s | none | 168 cl 28 s -> 1412 cl 235 s X |
| 13 | 14 cl 2.3 s -> 25 cl 4.2 s | 46 cl 8 s -> 313 cl 52 s | 13-8 57 cl 9 s -> 13-9 517 cl 86 s X | 5 of 10 | 77 cl 13 s -> 1340 cl 223 s X |
| 14 | 18 cl 3.1 s -> 30 cl 5.0 s | 61 cl 10 s -> 596 cl 99 s X | 14-10 73 cl 12 s -> 14-8 967 cl 161 s X | 9 of 10 | 315 cl 53 s -> >2399 cl 400 s X |
| 15 | 22 cl 3.6 s -> 36 cl 6.0 s | 71 cl 12 s -> 890 cl 148 s X | 15-10 92 cl 15 s -> 15-7 1415 cl 236 s X | 10 of 10 | 362 cl 60 s -> >2399 cl 400 s X |

Without changing the leader (Kael always), the new rules stop this player earlier: the chapter 10 boss (541 clicks, 90 s), 11-2, 11-7, 11-10, the chapter 11 boss, and 8 of 10 minibosses of chapter 12.

**2. Player who farms (the farm kit), active**

| Ch | Phase monster, today -> new | Median miniboss | Slowest miniboss | Minibosses lost, new | Boss |
| --- | --- | --- | --- | --- | --- |
| 6 | 10 cl 1.8 s -> 10 cl 1.8 s | 31 cl 5 s -> 48 cl 8 s | 6-10 64 cl 11 s -> 6-10 95 cl 16 s | none | 266 cl 44 s -> 301 cl 50 s |
| 7 | 17 cl 2.8 s -> 17 cl 2.8 s | 38 cl 6 s -> 58 cl 10 s | 7-9 97 cl 16 s -> 7-9 140 cl 23 s | none | 74 cl 12 s -> 293 cl 49 s |
| 8 | 15 cl 2.5 s -> 15 cl 2.5 s | 43 cl 7 s -> 93 cl 16 s | 8-8 63 cl 11 s -> 8-8 133 cl 22 s | none | 83 cl 14 s -> 236 cl 39 s |
| 9 | 16 cl 2.7 s -> 16 cl 2.7 s | 32 cl 5 s -> 85 cl 14 s | 9-6 54 cl 9 s -> 9-6 179 cl 30 s | none | 65 cl 11 s -> 221 cl 37 s |
| 10 | 16 cl 2.7 s -> 16 cl 2.7 s | 25 cl 4 s -> 109 cl 18 s | 10-10 45 cl 8 s -> 10-10 162 cl 27 s | none | 157 cl 26 s -> 355 cl 59 s |
| 11 | 6 cl 1.0 s -> 20 cl 3.3 s | 20 cl 3 s -> 105 cl 18 s | 11-10 41 cl 7 s -> 11-10 190 cl 32 s | none | 109 cl 18 s -> 383 cl 64 s |
| 12 | 8 cl 1.4 s -> 19 cl 3.2 s | 23 cl 4 s -> 113 cl 19 s | 12-9 43 cl 7 s -> 12-9 196 cl 33 s | none | 62 cl 10 s -> 310 cl 52 s |
| 13 | 10 cl 1.6 s -> 19 cl 3.2 s | 22 cl 4 s -> 126 cl 21 s | 13-8 39 cl 7 s -> 13-8 197 cl 33 s | none | 42 cl 7 s -> 343 cl 57 s |
| 14 | 11 cl 1.8 s -> 19 cl 3.2 s | 19 cl 3 s -> 127 cl 21 s | 14-7 33 cl 6 s -> 14-7 193 cl 32 s | none | 31 cl 5 s -> 257 cl 43 s |
| 15 | 10 cl 1.7 s -> 19 cl 3.2 s | 15 cl 3 s -> 122 cl 20 s | 15-10 28 cl 5 s -> 15-10 193 cl 32 s | none | 60 cl 10 s -> 447 cl 75 s |

**3. Idle: only the free 500 ms auto click, with the kit the campaign leaves**

| Ch | Phase monster, today -> new | Median miniboss | Slowest miniboss | Minibosses lost, new | Boss |
| --- | --- | --- | --- | --- | --- |
| 2 | 10 cl 4.9 s -> 9 cl 4.5 s | 52 cl 26 s -> 58 cl 29 s | 2-9 335 cl 167 s X -> 2-6 268 cl 134 s X | 2-6 2-9 | 708 cl 354 s X -> 425 cl 212 s X |
| 3 | 10 cl 5.2 s -> 13 cl 6.4 s | 53 cl 26 s -> 53 cl 26 s | 3-10 149 cl 74 s X -> 3-10 241 cl 121 s X | 3-5 3-10 | 250 cl 125 s X -> 497 cl 249 s X |
| 4 | 20 cl 9.9 s -> 23 cl 11.7 s | 60 cl 30 s -> 60 cl 30 s | 4-9 182 cl 91 s X -> 4-9 389 cl 195 s X | 4-4 4-9 | 83 cl 41 s -> 83 cl 41 s |
| 5 | 18 cl 8.9 s -> 21 cl 10.5 s | 59 cl 30 s -> 59 cl 30 s | 5-3 110 cl 55 s X -> 5-3 167 cl 83 s X | 5-3 5-8 | 296 cl 148 s X -> 296 cl 148 s X |
| 6 | 11 cl 5.4 s -> 11 cl 5.4 s | 35 cl 17 s -> 53 cl 27 s | 6-10 71 cl 35 s -> 6-3 120 cl 60 s X | 6-3 6-9 6-10 | 296 cl 148 s X -> 336 cl 168 s X |
| 7 | 19 cl 9.3 s -> 19 cl 9.3 s | 51 cl 26 s -> 81 cl 40 s | 7-9 123 cl 61 s X -> 7-9 176 cl 88 s X | 7-3 7-4 7-8 7-9 | 123 cl 62 s -> 707 cl 354 s X |
| 8 | 16 cl 8.0 s -> 16 cl 8.0 s | 43 cl 22 s -> 93 cl 46 s X | 8-8 63 cl 32 s -> 8-9 208 cl 104 s X | 6 of 10 | 85 cl 42 s -> 240 cl 120 s X |
| 9 | 17 cl 8.6 s -> 17 cl 8.6 s | 37 cl 19 s -> 96 cl 48 s | 9-6 75 cl 38 s -> 9-6 320 cl 160 s X | 9-1 9-2 9-6 9-7 | 79 cl 40 s -> 284 cl 142 s X |
| 10 | 16 cl 8.0 s -> 16 cl 8.0 s | 28 cl 14 s -> 124 cl 62 s X | 10-10 45 cl 23 s -> 10-3 203 cl 102 s X | 6 of 10 | 157 cl 78 s -> 355 cl 177 s X |
| 11 | 7 cl 3.4 s -> 22 cl 10.9 s | 23 cl 11 s -> 115 cl 57 s X | 11-10 45 cl 23 s -> 11-10 207 cl 103 s X | 7 of 10 | 147 cl 73 s -> 736 cl 368 s X |
| 12 | 9 cl 4.5 s -> 22 cl 10.8 s | 27 cl 13 s -> 134 cl 67 s X | 12-9 51 cl 26 s -> 12-9 228 cl 114 s X | 10 of 10 | 77 cl 39 s -> 371 cl 186 s X |
| 13 | 12 cl 5.9 s -> 24 cl 12.0 s | 31 cl 15 s -> 167 cl 84 s X | 13-8 55 cl 28 s -> 13-8 256 cl 128 s X | 10 of 10 | 61 cl 31 s -> 657 cl 329 s X |
| 14 | 17 cl 8.3 s -> 30 cl 14.9 s | 42 cl 21 s -> 237 cl 119 s X | 14-7 69 cl 35 s -> 14-7 350 cl 175 s X | 10 of 10 | 80 cl 40 s -> 580 cl 290 s X |
| 15 | 20 cl 9.9 s -> 37 cl 18.7 s | 42 cl 21 s -> 265 cl 133 s X | 15-10 71 cl 36 s -> 15-10 412 cl 206 s X | 10 of 10 | 180 cl 90 s -> >800 cl 400 s X |

Idle with the farm kit also loses every boss of chapters 6 to 15 and between 2 and 10 minibosses in each; today it loses one miniboss (7-9) and the chapter 6 boss. With the best kit in the game (nine stars, legendary +10) the 500 ms auto click passes chapters 6 to 14: strength, not patience, is what moves it.

**Also measured: campaign only, active, talents well spent**

| Ch | Phase monster, today -> new | Median miniboss | Slowest miniboss | Minibosses lost, new | Boss |
| --- | --- | --- | --- | --- | --- |
| 2 | 10 cl 1.6 s -> 9 cl 1.5 s | 46 cl 8 s -> 37 cl 6 s | 2-9 225 cl 37 s -> 2-6 178 cl 30 s | none | 476 cl 79 s -> 289 cl 48 s |
| 3 | 10 cl 1.7 s -> 13 cl 2.2 s | 35 cl 6 s -> 35 cl 6 s | 3-10 149 cl 25 s -> 3-10 241 cl 40 s | none | 250 cl 42 s -> 497 cl 83 s |
| 4 | 20 cl 3.3 s -> 23 cl 3.9 s | 56 cl 9 s -> 56 cl 9 s | 4-9 143 cl 24 s -> 4-9 243 cl 40 s | none | 79 cl 13 s -> 79 cl 13 s |
| 5 | 18 cl 3.0 s -> 21 cl 3.5 s | 59 cl 10 s -> 59 cl 10 s | 5-3 110 cl 18 s -> 5-3 167 cl 28 s | none | 296 cl 49 s -> 296 cl 49 s |
| 6 | 11 cl 1.8 s -> 11 cl 1.8 s | 35 cl 6 s -> 53 cl 9 s | 6-10 71 cl 12 s -> 6-10 103 cl 17 s | none | 296 cl 49 s -> 336 cl 56 s |
| 7 | 19 cl 3.1 s -> 19 cl 3.1 s | 50 cl 8 s -> 75 cl 12 s | 7-9 123 cl 20 s -> 7-9 176 cl 29 s | none | 91 cl 15 s -> 376 cl 63 s |
| 8 | 16 cl 2.7 s -> 16 cl 2.7 s | 43 cl 7 s -> 93 cl 16 s | 8-8 63 cl 11 s -> 8-8 132 cl 22 s | none | 85 cl 14 s -> 240 cl 40 s |
| 9 | 17 cl 2.9 s -> 17 cl 2.9 s | 37 cl 6 s -> 96 cl 16 s | 9-6 60 cl 10 s -> 9-6 190 cl 32 s | none | 75 cl 13 s -> 248 cl 41 s |
| 10 | 16 cl 2.7 s -> 16 cl 2.7 s | 25 cl 4 s -> 109 cl 18 s | 10-10 45 cl 8 s -> 10-10 162 cl 27 s | none | 157 cl 26 s -> 355 cl 59 s |
| 11 | 7 cl 1.2 s -> 22 cl 3.7 s | 23 cl 4 s -> 115 cl 19 s | 11-10 45 cl 8 s -> 11-10 207 cl 34 s | none | 118 cl 20 s -> 433 cl 72 s |
| 12 | 9 cl 1.5 s -> 22 cl 3.6 s | 27 cl 5 s -> 134 cl 22 s | 12-9 51 cl 9 s -> 12-9 228 cl 38 s | none | 77 cl 13 s -> 371 cl 62 s |
| 13 | 12 cl 2.0 s -> 24 cl 4.0 s | 31 cl 5 s -> 167 cl 28 s | 13-8 55 cl 9 s -> 13-8 256 cl 43 s | none | 59 cl 10 s -> 473 cl 79 s |
| 14 | 17 cl 2.8 s -> 30 cl 5.0 s | 42 cl 7 s -> 237 cl 40 s | 14-7 69 cl 12 s -> 14-7 350 cl 58 s X | 14-2 14-6 14-7 | 80 cl 13 s -> 580 cl 97 s X |
| 15 | 20 cl 3.3 s -> 37 cl 6.3 s | 42 cl 7 s -> 265 cl 44 s | 15-10 71 cl 12 s -> 15-10 412 cl 69 s X | 15-1 15-5 15-6 15-10 | 147 cl 25 s -> 1284 cl 214 s X |

### Walls and the farm that clears them

Fights lost by the reference player under the new rules (best leader per fight), out of 11 a chapter:

| Step | Ch 11 | Ch 12 | Ch 13 | Ch 14 | Ch 15 |
| --- | --- | --- | --- | --- | --- |
| Today's kit and talents | 0 | 1 (boss) | 7 | 10 | 11 |
| Ring to +10 | 0 | 1 (boss) | 4 | 10 | 11 |
| Four stars, rare +10 | 0 | 1 (boss) | 1 (boss) | 9 | 10 |
| Five stars, epic +10 | 0 | 0 | 0 | 0 | 1 (boss) |
| Six stars, legendary +10 | 0 | 0 | 0 | 0 | 0 |
| **Talents bought again (free)**, today's kit | 0 | 0 | 0 | 1 (14-7) | 4 |
| Talents again, ring to +10 | 0 | 0 | 0 | 0 | 4 |
| Talents again, four stars, rare +10 | 0 | 0 | 0 | 0 | 1 (boss) |
| Talents again, five stars, epic +10 | 0 | 0 | 0 | 0 | 0 |

No fight is out of reach of farming, with or without new talents. The reference player's talents buy no critical chance; buying them again costs nothing and multiplies the expected click by 5.0 on the chapter 11 boss.

What the farm costs (mean wins; a miniboss win can be paid every 5 s, the chapter boss 10 times a UTC day):

| Goal | Cost |
| --- | --- |
| Four pieces, rare or better | 167 miniboss wins, or 14 chapter boss wins (2 days) |
| Four pieces, epic or better | 42 chapter boss wins (5 days) |
| Four pieces, legendary | 169 chapter boss wins (17 days) |
| Four rare pieces to +10 | 1719360 copper |
| Four epic pieces to +10 | 2865600 copper, 640 miniboss wins in chapter 14 |
| Four legendary pieces to +10 | 4584960 copper |
| Rerolling four pieces to the wanted attributes | 13 rerolls (rare) or 8 (epic, legendary) of 5000 copper |
| Four / five / six stars of one hero | 116 / 348 / 1042 wins on a stage 10 miniboss (70 % a card) |

### The kit of the farm profile

| Ch | Leader stars | Four pieces | Copper of the refine | Miniboss wins that pay it, in the chapter before |
| --- | --- | --- | --- | --- |
| 6 | 1 | uncommon +2 | 10800 | 49 |
| 7 | 1 | uncommon +4 | 42000 | 94 |
| 8 | 2 | uncommon +5 | 75408 | 85 |
| 9 | 2 | rare +3 | 33528 | 19 |
| 10 | 2 | rare +4 | 63000 | 29 |
| 11 | 3 | rare +5 | 113112 | 43 |
| 12 | 3 | rare +7 | 343116 | 110 |
| 13 | 4 | rare +9 | 1007844 | 282 |
| 14 | 4 | epic +8 | 982180 | 244 |
| 15 | 5 | epic +10 | 2865600 | 640 |

Allies have one star less and no equipment; the leader is Seraphine; talents are the campaign's points at stage 6, spent for that chapter's boss. This kit is a choice of the product owner, not a record of real players: only one real account was available.

### Paid auto click

| Interval | Crystals (total) | Campaign kit passes | Farm kit passes |
| --- | --- | --- | --- |
| 500 ms | 0 | none of 6 to 15 | none of 6 to 15 |
| 250 ms | 10 | 6, 8, 10 | 6 to 8, 10, 12 to 14 |
| 150 ms | 35 | 6 to 13 | 6 to 15 |
| 100 ms | 85 | 6 to 14 | 6 to 15 |
| 50 ms | 185 | 6 to 15 | 6 to 15 |

A reset pays the chapter reached (at most 15), so 185 crystals are at least 13 resets. This is spec Q8.

### Shield options

Chapter 11 boss with today's health, reference player, 6 clicks a second: every hit spends a charge (today) 27 s; only the click spends and the rest deals 0, 41 s; only the click spends and the rest goes through, 41 s.

## Components

### `elements.js`

`WEAK` becomes 0.3; the header comment says "is hit for 30 %". New `resistanceOf(defender)`: the element whose hit is `WEAK` against `defender`, or null for LIGHT and DARKNESS (FIRE -> NATURE, WATER -> FIRE, NATURE -> WATER).

### Shield: `spendsCharge`

```
strike -> SkillCombat.click({ ..., spendsCharge: hit === 0 }) -> Monster.land(damage, { spendsCharge }) -> AffixState.land(damage, { spendsCharge })
allyHit, use, landCast, tickHit                              -> Monster.land(damage)               (spendsCharge false)
```

While `charges > 0`, `AffixState.land` returns 0; it lowers `charges` only when `spendsCharge` is true. `SkillCombat.click` defaults to `spendsCharge = true`; `ClickerGame.strike` passes `hit === 0`, so the second hit of Lyra never spends. Because the charge is spent before the later hits of the same click are read, a click that breaks the shield lets them land (LGR-03 AC 4). `Carapaça`, `Regeneração` and `Blindado` do not change.

### Enemy line

```
.hud-enemy (460 x 80, centre 670, 596)
  [target chip]                                     only with adds
  [● Fraco contra Natureza x2] [● Resiste a Fogo x0,3]     .element-matchup, a row with gap 6 px
  [● Água] [Defesa 10%] [Seu crítico: 28%]          unchanged
```

- Both chips use today's chip recipe: 22 px tall, Figtree 700 12 px, `--parchment-100` on `--chip-bg`, padding 3 px 10 px, radius 999 px, a 10 px dot in the colour of the element they name. Border 1 px: weak `#7ac74f` (green), resist `#d64541` (red). The words carry the meaning; the colour repeats it.
- Measured widths in Chrome with Figtree: 155.0 and 166.6 px (FIRE enemy), 176.7 and 143.7 (WATER), 153.8 and 145.0 (NATURE). The widest row is 327.6 px, so it spans x 506 to 834 around x 670.
- With adds, `Lacaio 2` covers x 425 to 535 down to y 602.5. A centred row would start at 506 and cover it, so there the row starts at x 536 (`margin-left: 96px` from the box edge 440) and ends at 864, left of the rail (907).
- LIGHT and DARKNESS: the row is `hidden`, so the enemy line stays centred on y 596 as today.

### Battle bar

`Farmar chefe` and its CSS go. The auto click button moves from x 867 to 887, the middle of the free end of the bar. Its window keeps its place (right edge x 903): `right` 4 px -> 24 px, and the tail `right` 28 px -> 8 px, so it still points at the button.

### `Voltar à campanha`

The title of the Mapa and the button share a new row `.farm-head` (flex, gap 12 px). The button is an ember pill (the recipe of `.auto-click-upgrade`), 13 px bold, padding 4 px 14 px, test id `farm-leave`. It shows while `ClickerGame.farmBoss` is set, and calls the existing `leaveFarm()`, the same path as the pause menu.

### Backend

`Chapter.kt`: `MINIBOSS_HEALTH_FACTOR` becomes the list `MINIBOSS_HEALTH_FACTORS` (one per chapter); `PHASE_HEALTH` and `BOSS_HEALTH_TABLE` take the new numbers. Adds and `Carapaça` follow from the phase health.

## Migration `V22__late_game_rebalance.sql`

Data only, expand/contract safe (AD-016): the previous backend reads the same columns. On a new database the tables are empty, so it does nothing and the seeder writes the new numbers.

```sql
-- late-game-rebalance (AD-038): the health of chapters 1, 2 and 6 to 15 and of their bosses. Data only (AD-016): same columns, so the previous
-- backend keeps reading them. Each update touches only a row that still holds the value the release seeded, so a value tuned in the database
-- survives, and a second run changes nothing.

-- 1. Adds of chapters 11 to 15 first, while their stage still holds the old seed: 3 times the new phase health
with t (chapter, number, old_health, new_health, factor) as (values
        (1, 1, 69, 40, 3), (1, 2, 92, 53, 3), (1, 3, 122, 71, 3), (1, 4, 162, 94, 3), (1, 5, 216, 125, 3), (1, 6, 287, 166, 3), (1, 7, 382, 221, 3), (1, 8, 508, 294, 3), (1, 9, 676, 392, 3), (1, 10, 898, 521, 3),
        (2, 1, 265, 260, 3), (2, 2, 342, 304, 3), (2, 3, 441, 356, 3), (2, 4, 569, 416, 3), (2, 5, 734, 487, 3), (2, 6, 947, 570, 3), (2, 7, 1221, 667, 3), (2, 8, 1575, 780, 3), (2, 9, 2032, 913, 3), (2, 10, 2622, 1068, 3),
        (11, 1, 38000, 138000, 11), (11, 2, 39520, 143520, 11), (11, 3, 41101, 149261, 11), (11, 4, 42745, 155231, 11), (11, 5, 44455, 161440, 11), (11, 6, 46233, 167898, 11), (11, 7, 48082, 174614, 11), (11, 8, 50005, 181599, 11), (11, 9, 52006, 188863, 11), (11, 10, 54086, 196417, 11),
        (12, 1, 64000, 165000, 18), (12, 2, 66560, 171600, 18), (12, 3, 69222, 178464, 18), (12, 4, 71991, 185603, 18), (12, 5, 74871, 193027, 18), (12, 6, 77866, 200748, 18), (12, 7, 80980, 208778, 18), (12, 8, 84220, 217129, 18), (12, 9, 87588, 225814, 18), (12, 10, 91092, 234846, 18),
        (13, 1, 90000, 198000, 28), (13, 2, 93600, 205920, 28), (13, 3, 97344, 214157, 28), (13, 4, 101238, 222723, 28), (13, 5, 105287, 231632, 28), (13, 6, 109499, 240897, 28), (13, 7, 113879, 250533, 28), (13, 8, 118434, 260554, 28), (13, 9, 123171, 270977, 28), (13, 10, 128098, 281816, 28),
        (14, 1, 133000, 257000, 42), (14, 2, 138320, 267280, 42), (14, 3, 143853, 277971, 42), (14, 4, 149607, 289090, 42), (14, 5, 155591, 300654, 42), (14, 6, 161815, 312680, 42), (14, 7, 168287, 325187, 42), (14, 8, 175019, 338194, 42), (14, 9, 182020, 351722, 42), (14, 10, 189300, 365791, 42),
        (15, 1, 161000, 337000, 48), (15, 2, 167440, 350480, 48), (15, 3, 174138, 364499, 48), (15, 4, 181103, 379079, 48), (15, 5, 188347, 394242, 48), (15, 6, 195881, 410012, 48), (15, 7, 203716, 426413, 48), (15, 8, 211865, 443469, 48), (15, 9, 220340, 461208, 48), (15, 10, 229153, 479656, 48)
)
update stage_adds a
   set hit_points = 3 * t.new_health::bigint
  from stages s, t
 where a.stage_id = s.id and s.chapter = t.chapter and s.number = t.number and s.chapter >= 11
   and s.monster_hit_points = t.old_health and a.hit_points = 3 * t.old_health::bigint;

-- 2. Phase monsters and minibosses of chapters 1, 2 and 11 to 15
with t (chapter, number, old_health, new_health, factor) as (values
        (1, 1, 69, 40, 3), (1, 2, 92, 53, 3), (1, 3, 122, 71, 3), (1, 4, 162, 94, 3), (1, 5, 216, 125, 3), (1, 6, 287, 166, 3), (1, 7, 382, 221, 3), (1, 8, 508, 294, 3), (1, 9, 676, 392, 3), (1, 10, 898, 521, 3),
        (2, 1, 265, 260, 3), (2, 2, 342, 304, 3), (2, 3, 441, 356, 3), (2, 4, 569, 416, 3), (2, 5, 734, 487, 3), (2, 6, 947, 570, 3), (2, 7, 1221, 667, 3), (2, 8, 1575, 780, 3), (2, 9, 2032, 913, 3), (2, 10, 2622, 1068, 3),
        (11, 1, 38000, 138000, 11), (11, 2, 39520, 143520, 11), (11, 3, 41101, 149261, 11), (11, 4, 42745, 155231, 11), (11, 5, 44455, 161440, 11), (11, 6, 46233, 167898, 11), (11, 7, 48082, 174614, 11), (11, 8, 50005, 181599, 11), (11, 9, 52006, 188863, 11), (11, 10, 54086, 196417, 11),
        (12, 1, 64000, 165000, 18), (12, 2, 66560, 171600, 18), (12, 3, 69222, 178464, 18), (12, 4, 71991, 185603, 18), (12, 5, 74871, 193027, 18), (12, 6, 77866, 200748, 18), (12, 7, 80980, 208778, 18), (12, 8, 84220, 217129, 18), (12, 9, 87588, 225814, 18), (12, 10, 91092, 234846, 18),
        (13, 1, 90000, 198000, 28), (13, 2, 93600, 205920, 28), (13, 3, 97344, 214157, 28), (13, 4, 101238, 222723, 28), (13, 5, 105287, 231632, 28), (13, 6, 109499, 240897, 28), (13, 7, 113879, 250533, 28), (13, 8, 118434, 260554, 28), (13, 9, 123171, 270977, 28), (13, 10, 128098, 281816, 28),
        (14, 1, 133000, 257000, 42), (14, 2, 138320, 267280, 42), (14, 3, 143853, 277971, 42), (14, 4, 149607, 289090, 42), (14, 5, 155591, 300654, 42), (14, 6, 161815, 312680, 42), (14, 7, 168287, 325187, 42), (14, 8, 175019, 338194, 42), (14, 9, 182020, 351722, 42), (14, 10, 189300, 365791, 42),
        (15, 1, 161000, 337000, 48), (15, 2, 167440, 350480, 48), (15, 3, 174138, 364499, 48), (15, 4, 181103, 379079, 48), (15, 5, 188347, 394242, 48), (15, 6, 195881, 410012, 48), (15, 7, 203716, 426413, 48), (15, 8, 211865, 443469, 48), (15, 9, 220340, 461208, 48), (15, 10, 229153, 479656, 48)
)
update stages s
   set monster_hit_points  = t.new_health,
       miniboss_hit_points = t.factor * t.new_health::bigint
  from t
 where s.chapter = t.chapter and s.number = t.number
   and s.monster_hit_points = t.old_health and s.miniboss_hit_points = 3 * t.old_health::bigint;

-- 3. Minibosses of chapters 6 to 10: the phase monsters stay, the factor grows. A second run finds no miniboss at 3 times its phase monster
update stages s
   set miniboss_hit_points = t.factor * s.monster_hit_points
  from (values (6, 5), (7, 5), (8, 8), (9, 10), (10, 16)) as t (chapter, factor)
 where s.chapter = t.chapter and s.miniboss_hit_points = 3 * s.monster_hit_points;

-- 4. Chapter bosses
update chapters c
   set boss_hit_points = t.new_health
  from (values (2, 12500, 7500), (6, 130000, 150000), (7, 139000, 600000), (8, 313000, 1400000), (9, 475000, 2400000), (10, 900000, 3100000),
               (11, 956000, 4000000), (12, 1850000, 18000000), (13, 1940000, 32000000), (14, 2837000, 48000000), (15, 4265000, 50000000)
       ) as t (number, old_health, new_health)
 where c.number = t.number and c.boss_hit_points = t.old_health;

-- 5. Carapaça of the chapter 12 boss: 4 per mille of the new stage 10 health, rounded up
update chapter_affixes set amount = 940 where chapter = 12 and affix = 'SHELL' and amount = 365;
```

If the deploy fails after the migration, the previous backend serves the new health with the old game: fights get harder and nothing breaks.

## Existing players, rankings and the deploy

- **Position**: chapter, stage and phase stay. Nobody is sent back and no reward is taken.
- **Mid-campaign in chapters 11 to 15**: the health of the next loaded encounter is higher. The reference player, at 12-3 today, still beats every miniboss of chapter 12 when changing the leader per fight, and is stopped by its boss until the talents are bought again or the kit grows (table above).
- **Open fights**: a page keeps the chapter it loaded, and the old game code, until it loads again. The backend accepts its wins (it does not check health).
- **Order**: the watcher switches the backend first, then publishes the game. For those minutes the old game (x0.5) plays the new health.
- **Boss time ranking (AD-037)**: the best times stay. They were set against 1.2 to 16.9 times less health in chapters 6 to 15, and more health in chapter 2. A page left open can still record a time against the old health after the deploy, which is why clearing the boards in the same release would not be clean (spec Q9). The click power and story rankings do not depend on health.

## Risks

| Risk | Answer |
| --- | --- |
| Validated on one real fight | The farm kit keeps at least 15 s on every boss and 12 s on every miniboss; the numbers are seeds, so a later fit is one more migration |
| A player reads the new wall as a bug | The chips say which element to bring; release notes mention the free `Reiniciar pontos` |
| Migration tests share one database | T2 replays V22 after every older migration a test replays |

## Not verified

- No player other than the reference one was measured, and only one fight has a known click count.
- The width of the chips was measured in isolation, not inside the game; T8 (`ui-artist`) and T11 (e2e) check it in place.
- Which e2e tests outside the lists of T9 and T10 pin the old values: the unit tests were checked with a prototype in a scratch copy, the e2e suite was read, not run.
