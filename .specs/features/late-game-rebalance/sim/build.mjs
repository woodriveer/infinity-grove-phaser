// Kits a player can reach and the talents a careful player buys (spec late-game-rebalance, design § Simulation)
import { expectedClick, piece } from './model.mjs';

const GRADED = [ 'CLICK_FLAT_DAMAGE', 'CLICK_DAMAGE', 'CRIT_CHANCE', 'CRIT_DAMAGE', 'COMBO', 'PHYSICAL_BREAK', 'ARMOR_PIERCE', 'BOSS_DAMAGE' ];

// Spends `points` on the levels that raise the expected click against `enemies` the most per point; a grade opens at level 10 of the one
// before, so a whole grade is weighed too. `Reiniciar pontos` is free (AD-017), so a careful player holds this build at every chapter.
export const greedy = (kit, points, enemies, levels = {}) =>
{
    const score = (talents) => enemies.reduce((sum, enemy) => sum + Math.log(Math.max(1e-9, expectedClick({ ...kit, talents }, enemy))), 0);

    for (;;)
    {
        const now = score(levels);
        let best = null;

        for (const id of GRADED)
        {
            const g = [ 1, 2, 3 ].find((grade) => (levels[grade === 1 ? id : `${id}_G${grade}`] ?? 0) < 10);
            const key = g === 1 ? id : `${id}_G${g}`;
            const level = levels[key] ?? 0;

            for (const count of g ? [ 1, 10 - level ] : [])
            {
                const cost = count * g;
                const gain = cost <= points ? (score({ ...levels, [key]: level + count }) - now) / cost : 0;

                if (gain > (best?.gain ?? 1e-9)) best = { key, count, cost, gain };
            }
        }

        if (!best) return levels;
        levels = { ...levels, [best.key]: (levels[best.key] ?? 0) + best.count };
        points -= best.cost;
    }
};

const [ C, R, D, B, P ] = [ 'CLICK_DAMAGE_PCT', 'CRIT_CHANCE', 'CRIT_DAMAGE_PCT', 'BOSS_DAMAGE_PCT', 'ARMOR_PIERCE_PCT' ];
// The middle of every band by rarity index (Equipment.kt AffixType, PieceRoller weaponClickRanges), rounded down
const MIDDLE = [ null, { [C]: 7, [R]: 1, [D]: 14, [B]: 7, [P]: 7, w: 2 }, { [C]: 12, [R]: 3, [D]: 24, [B]: 12, [P]: 12, w: 4 }, { [C]: 17, [R]: 5, [D]: 34, [B]: 17, [P]: 17, w: 6 },
    { [C]: 22, [R]: 7, [D]: 44, [B]: 22, [P]: 22, w: 8 }, { [C]: 27, [R]: 9, [D]: 55, [B]: 27, [P]: 27, w: 11 } ];
// The affixes a player keeps, best first (a piece holds as many as its rarity); a reroll (5000 copper from +5) reaches them
export const KEEP = { WEAPON: [ D, B, R, P ], ARMOR: [ D, C, B, R ], RING: [ R, D, B, C ], AMULET: [ D, B, C, R ] };
export const RARITY = { comum: 1, incomum: 2, raro: 3, épico: 4, lendário: 5 };
export const gear = (rarity, refine, slots = [ 'WEAPON', 'ARMOR', 'RING', 'AMULET' ]) => slots.map((slot) =>
{
    const r = RARITY[rarity];

    return piece(slot, refine, Object.fromEntries(KEEP[slot].slice(0, Math.min(4, r)).map((type) => [ type, MIDDLE[r][type] ])), slot === 'WEAPON' ? MIDDLE[r].w : null);
});

// Allies of chapter c: slot n opens on the chapter 4 + n boss (AD-018); the passives come in this order; no ally gear
const ORDER = [ 'vex', 'orina', 'lyra', 'kael', 'seraphine' ];
export const team = (leader, c, stars) => ORDER.filter((id) => id !== leader).slice(0, Math.max(0, Math.min(4, c - 5))).map((id) => ({ id, stars }));
export const pointsAt = (c, n = 1) => 25 * (c - 1) + 2 * (n - 1);

// ---- The kits of the profiles ----
const NEUTRAL = (c, db, boss) => [
    { stats: { element: 'DARKNESS', defense: 0, critResistance: 0 } },
    { stats: { element: 'DARKNESS', defense: Math.min(80, 15 + db(c)), critResistance: c <= 5 ? 4 + 8 * (c - 1) : Math.min(70, 20 + db(c)) }, boss: true }, boss
];
// The build of a careful player at chapter c: the talent points of the campaign up to its stage 6, spent against that chapter
export const careful = (kit, c, { db, boss }) => ({ ...kit, talents: greedy(kit, pointsAt(c, 6), NEUTRAL(c, db, boss)) });
// The farm line: what a player who farms holds on each chapter ([leader stars, rarity, refine]; allies one star lower, no ally gear)
export const LINE = { 6: [ 1, 'incomum', 2 ], 7: [ 1, 'incomum', 4 ], 8: [ 2, 'incomum', 5 ], 9: [ 2, 'raro', 3 ], 10: [ 2, 'raro', 4 ],
    11: [ 3, 'raro', 5 ], 12: [ 3, 'raro', 7 ], 13: [ 4, 'raro', 9 ], 14: [ 4, 'épico', 8 ], 15: [ 5, 'épico', 10 ] };
export const kitOf = (leader, c, stars, rarity, refine) => ({ leader, stars, pieces: rarity ? gear(rarity, refine) : [], allies: team(leader, c, Math.max(0, stars - 1)), talents: {} });
