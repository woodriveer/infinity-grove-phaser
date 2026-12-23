// The chapters as the backend seeds them (ChapterDefinition.of, Chapter.kt): `today` is release v0.19.0, `next` the numbers of this spec.
import { E } from './model.mjs';

export const db = (c) => (c <= 5 ? 5 * (c - 1) : 20 + 3 * (c - 5));
const ROTATION = [ 'HIT_SHIELD', 'SHELL', 'REGENERATION', 'ARMORED' ];
const S = 'HIT_SHIELD', H = 'SHELL', R = 'REGENERATION', A = 'ARMORED';
export const AFFIXES = {
    2: [ S, S, S, S ], 3: [ H, S, H, H ], 4: [ R, H, R, R ], 5: [ A, R, A, A ],
    ...Object.fromEntries([ 6, 7, 8, 9, 10 ].map((c) => [ c, [ 6, 5, 4, 3 ].map((d) => ROTATION[(c - d) % 4]) ])),
    ...Object.fromEntries([ 11, 12, 13, 14, 15 ].map((c) => [ c, [ null, null, null, ROTATION[(c - 3) % 4] ] ]))
};
export const ADD_BUFFS = { 11: 30, 12: 35, 13: 40, 14: 45, 15: 50 };
const curve = (B, g) => Array.from({ length: 10 }, (_, i) => Math.round(B * g ** i));

export const TODAY = {
    phase: [ [ 69, 1.33 ], [ 265, 1.29 ], [ 1000, 1.16 ], [ 4750, 1.04 ], [ 7250, 1.04 ], [ 10000, 1.04 ], [ 28000, 1.04 ], [ 36000, 1.04 ], [ 58000, 1.04 ], [ 71000, 1.04 ],
        [ 38000, 1.04 ], [ 64000, 1.04 ], [ 90000, 1.04 ], [ 133000, 1.04 ], [ 161000, 1.04 ] ].map(([ B, g ]) => curve(B, g)),
    factor: Array(15).fill(3),
    boss: [ 6000, 12500, 13000, 34000, 80000, 130000, 139000, 313000, 475000, 900000, 956000, 1850000, 1940000, 2837000, 4265000 ]
};

const affix = (type, c, phaseHealth, boss) => ({
    HIT_SHIELD: { type, amount: 10 + 5 * Math.min(c - 2, 4), periodMs: 6000 }, SHELL: { type, amount: Math.ceil(phaseHealth * 4 / 1000), periodMs: null },
    REGENERATION: { type, amount: boss ? 25 : 50, periodMs: null }, ARMORED: { type, amount: 20, periodMs: null }
})[type] ?? null;

export const stageElement = (c, n) => E[(n - 1 + c - 1) % 5];
export const bossElement = (c) => E[(c + 3) % 5];
export const phaseMonster = (t, c, n) => ({ health: t.phase[c - 1][n - 1], stats: { element: stageElement(c, n), defense: 0, critResistance: 0 }, affix: null, boss: false });
export const miniboss = (t, c, n) =>
{
    const health = t.phase[c - 1][n - 1];
    const slot = [ 3, 6, 9 ].indexOf(n);
    const stats = { element: stageElement(c, n), defense: Math.min(10 + n + db(c), 80), critResistance: c <= 5 ? n - 1 + 8 * (c - 1) : Math.min(10 + 2 * n + db(c), 70) };

    return {
        health: health * t.factor[c - 1], stats, limitMs: 45000, boss: true, miniboss: true, affix: slot < 0 ? null : affix(AFFIXES[c]?.[slot], c, health, false),
        adds: ADD_BUFFS[c] ? Array.from({ length: 2 }, () => ({ health: 3 * health, defenseBuff: ADD_BUFFS[c], stats: { element: stageElement(c, n), defense: 0, critResistance: 0 } })) : []
    };
};
export const chapterBoss = (t, c) => ({
    health: t.boss[c - 1], stats: { element: bossElement(c), defense: Math.min(30 + db(c), 80), critResistance: c <= 5 ? 10 * c - 5 : Math.min(30 + db(c), 70) },
    affix: affix(AFFIXES[c]?.[3], c, t.phase[c - 1][9], true), limitMs: 90000, boss: true
});

// The numbers of this spec (§ Chapter Table). Chapters 3 to 10 keep the phase health of today; the minibosses grow through the factor.
export const NEXT = {
    phase: [ curve(40, 1.33), curve(260, 1.17), ...TODAY.phase.slice(2, 10), ...[ [ 138000, 1.04 ], [ 165000, 1.04 ], [ 198000, 1.04 ], [ 257000, 1.04 ], [ 337000, 1.04 ] ].map(([ B, g ]) => curve(B, g)) ],
    factor: [ 3, 3, 3, 3, 3, 5, 5, 8, 10, 16, 11, 18, 28, 42, 48 ],
    boss: [ 6000, 7500, 13000, 34000, 80000, 150000, 600000, 1400000, 2400000, 3100000, 4000000, 18000000, 32000000, 48000000, 50000000 ]
};
