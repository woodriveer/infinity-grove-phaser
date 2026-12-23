// What the campaign and the farm pay (spec late-game-rebalance, design § Farm). The rules and rates of PieceRoller.kt, CardDrops.kt,
// Equipment.kt, Chapter.kt (coinFactor) and application.yaml: a miniboss of stage n drops the chapter's hero at 7 % x n, a chapter boss
// the next chapter's at 80 % (100 % the first time); a miniboss drops a piece at 50 %, a chapter boss always; 10 farmed chapter boss wins
// a UTC day; farm wins at least 5 s apart.
import { rng } from './model.mjs';
import { KEEP } from './build.mjs';

const SLOTS = [ 'WEAPON', 'ARMOR', 'RING', 'AMULET' ];
const WEIGHTS = {
    miniboss: (c) => (c >= 4 ? [ 60, 30, 10 ] : [ 65, 35 ]),
    boss: (c) => (c >= 5 ? [ 0, 40, 40, 15, 5 ] : c >= 4 ? [ 0, 40, 60 ] : [ 30, 70 ])
};
const COST = [ 0, 1, 2, 3, 5, 8 ];
export const refineTotal = (rarity, to) => Array.from({ length: to }, (_, r) => Math.floor(500 * 1.7 ** r) * COST[rarity]).reduce((a, b) => a + b, 0);
export const coinFactor = (c) => (c <= 8 ? 2 ** (c - 1) : 128 + 32 * (c - 8));
export const COPPER = { phase: 4, miniboss: 14, boss: 50 }; // the middle of 2..6, 8..20, 30..70
const pick = (weights, roll) => { let point = roll * weights.reduce((a, b) => a + b, 0); return weights.findIndex((w) => (point -= w) < 0) + 1; };

// The median kit the campaign alone leaves on entering chapter c: no farm. Ally slots are bought as they open; the rest of the copper refines
// the four best pieces evenly.
export const campaignKit = (c, runs = 1001) =>
{
    const all = Array.from({ length: runs }, (_, i) =>
    {
        const roll = rng(77 + i * 104729);
        const best = Object.fromEntries(SLOTS.map((s) => [ s, 0 ]));
        const cards = [ 1, 0, 0, 0, 0 ];
        let copper = 0;

        for (let k = 1; k < c; k++)
        {
            for (let n = 1; n <= 10; n++)
            {
                if (roll() < 0.07 * n) cards[(k - 1) % 5] += 1;
                if (roll() < 0.5) { const r = pick(WEIGHTS.miniboss(k), roll()); const s = SLOTS[Math.floor(roll() * 4)]; best[s] = Math.max(best[s], r); }
            }
            cards[k % 5] += 1;
            const r = pick(WEIGHTS.boss(k), roll()); const s = SLOTS[Math.floor(roll() * 4)]; best[s] = Math.max(best[s], r);
            copper += (80 * COPPER.phase + 10 * COPPER.miniboss + COPPER.boss) * coinFactor(k);
        }
        copper -= [ 10000, 20000, 30000, 40000 ].slice(0, Math.max(0, Math.min(4, c - 5))).reduce((a, b) => a + b, 0);
        const rarities = SLOTS.map((s) => best[s]);
        let refine = 0;
        while (refine < 10 && rarities.reduce((sum, r) => sum + (r ? refineTotal(r, refine + 1) : 0), 0) <= copper) refine += 1;

        return { cards, rarities: [ ...rarities ].sort(), refine, copper };
    });
    const median = (values) => [ ...values ].sort((a, b) => a - b)[Math.floor(runs / 2)];

    return {
        cards: [ 0, 1, 2, 3, 4 ].map((h) => median(all.map((r) => r.cards[h]))), rarity: median(all.map((r) => r.rarities[1])), rarities: [ 0, 1, 2, 3 ].map((i) => median(all.map((r) => r.rarities[i]))),
        refine: median(all.map((r) => r.refine)), copper: median(all.map((r) => r.copper))
    };
};

// Mean wins until every slot holds a piece of at least `rarity`, from the farm of a miniboss or of the chapter boss of chapter 5 or later
export const winsForSet = (kind, rarity, runs = 4000) =>
{
    const roll = rng(5);
    const weights = WEIGHTS[kind](5);
    let total = 0;

    for (let i = 0; i < runs; i++)
    {
        const have = new Set();
        while (have.size < 4) { total += 1; if (kind === 'boss' || roll() < 0.5) { const r = pick(weights, roll()); const s = Math.floor(roll() * 4); if (r >= rarity) have.add(s); } }
    }

    return total / runs;
};

// Mean rerolls until a rolled piece of `slot` and `rarity` holds only affixes of its KEEP list (Piece.rerolled: a type it does not hold)
export const rerollsFor = (slot, rarity, runs = 4000) =>
{
    const roll = rng(9);
    const types = [ 'CLICK_DAMAGE_PCT', 'CRIT_CHANCE', 'CRIT_DAMAGE_PCT', 'BOSS_DAMAGE_PCT', 'BOSS_TIME_SECONDS', 'ARMOR_PIERCE_PCT' ].filter((t) => slot !== 'WEAPON' || t !== 'CLICK_DAMAGE_PCT');
    const size = Math.min(4, rarity);
    const wanted = KEEP[slot].slice(0, size);
    let total = 0;

    for (let i = 0; i < runs; i++)
    {
        const free = [ ...types ];
        const held = Array.from({ length: size }, () => free.splice(Math.floor(roll() * free.length), 1)[0]);
        for (let bad = held.findIndex((t) => !wanted.includes(t)); bad >= 0; bad = held.findIndex((t) => !wanted.includes(t)))
        {
            const candidates = types.filter((t) => !held.includes(t));
            held[bad] = candidates[Math.floor(roll() * candidates.length)];
            total += 1;
        }
    }

    return total / runs;
};

export const cardsFor = (stars) => 3 ** stars;
