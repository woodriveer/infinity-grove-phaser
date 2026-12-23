// The reference player (spec late-game-rebalance): the real kit of a player at chapter 12, base values as rolled
import { piece } from './model.mjs';

const [ CLICK, CRIT, CRITD, BOSS, TIME, PIERCE ] = [ 'CLICK_DAMAGE_PCT', 'CRIT_CHANCE', 'CRIT_DAMAGE_PCT', 'BOSS_DAMAGE_PCT', 'BOSS_TIME_SECONDS', 'ARMOR_PIERCE_PCT' ];

export const REFERENCE_TALENTS = {
    COMBO: 10, COMBO_G2: 10, COMBO_G3: 10, COMBO_FURY: 4, CLICK_DAMAGE: 10, CLICK_DAMAGE_G2: 10, CLICK_DAMAGE_G3: 10,
    CLICK_FLAT_DAMAGE: 10, CLICK_FLAT_DAMAGE_G2: 10, CLICK_FLAT_DAMAGE_G3: 10, BOSS_DAMAGE: 10, BOSS_DAMAGE_G2: 5, CRIT_DAMAGE: 10, CRIT_DAMAGE_G2: 10, PHYSICAL_BREAK: 7
};
export const REFERENCE = {
    leader: 'kael', stars: 3, talents: REFERENCE_TALENTS,
    pieces: [
        piece('WEAPON', 10, { [CRITD]: 31, [BOSS]: 17, [CRIT]: 5 }, 6),
        piece('ARMOR', 10, { [CRITD]: 36, [BOSS]: 15, [CLICK]: 17 }),
        piece('AMULET', 10, { [CRITD]: 39, [BOSS]: 18, [CLICK]: 17 }),
        piece('RING', 0, { [CRIT]: 4, [BOSS]: 11 })
    ],
    allies: [
        { id: 'lyra', stars: 2 },
        { id: 'orina', stars: 3, pieces: [ piece('AMULET', 0, { [CLICK]: 18, [PIERCE]: 15, [CRITD]: 32 }) ] },
        { id: 'seraphine', stars: 3, pieces: [
            piece('AMULET', 0, { [CLICK]: 16, [CRITD]: 31, [TIME]: 3 }), piece('ARMOR', 0, { [CRITD]: 36, [CLICK]: 15, [TIME]: 3 }),
            piece('RING', 5, { [PIERCE]: 18, [CRIT]: 6, [CRITD]: 30 }) ] },
        { id: 'vex', stars: 2, pieces: [ piece('AMULET', 0, { [CLICK]: 19, [PIERCE]: 18, [CRIT]: 5 }) ] }
    ]
};
