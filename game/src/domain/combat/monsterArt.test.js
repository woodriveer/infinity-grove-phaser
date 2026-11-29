import { describe, expect, it } from 'vitest';
import { CHAPTER_BOSS, FARM, MINIBOSS, PHASE } from '../campaign/campaign';
import { actOf, MONSTER_ART, monsterArtOf, monsterTextureKey } from './monsterArt';

const phase = (element, number) => ({ kind: PHASE, phase: number, stats: { element } });
const miniboss = (element) => ({ kind: MINIBOSS, phase: 1, stats: { element } });
const boss = { kind: CHAPTER_BOSS, phase: 1, stats: { element: 'DARKNESS' } };

describe('monsterArtOf', () => {
    it('shows the common creature of the element on odd phases and the v2 variation on even phases', () => {
        expect(monsterArtOf(phase('FIRE', 1), 1)).toBe('a1-fire-monster');
        expect(monsterArtOf(phase('FIRE', 2), 1)).toBe('a1-fire-monster-v2');
        expect(monsterArtOf(phase('DARKNESS', 4), 5)).toBe('a1-darkness-monster-v2');
    });

    it('keeps the common creature when the element has no v2 yet', () => {
        expect(monsterArtOf(phase('WATER', 2), 3)).toBe('a1-water-monster');
    });

    it('shows the miniboss of the element', () => {
        expect(monsterArtOf(miniboss('NATURE'), 2)).toBe('a1-nature-miniboss');
        expect(monsterArtOf(miniboss('LIGHT'), 4)).toBe('a1-light-miniboss');
    });

    it('shows the boss of the chapter', () => {
        expect(monsterArtOf(boss, 1)).toBe('boss-c01');
        expect(monsterArtOf(boss, 5)).toBe('boss-c05');
    });

    it('answers null where there is no art yet: act 2 and later', () => {
        expect(monsterArtOf(phase('FIRE', 1), 6)).toBeNull();
        expect(monsterArtOf(miniboss('FIRE'), 11)).toBeNull();
        expect(monsterArtOf(boss, 6)).toBeNull();
    });

    it('answers null for no encounter, an unknown element or no chapter', () => {
        expect(monsterArtOf(null, 1)).toBeNull();
        expect(monsterArtOf(phase('ICE', 1), 1)).toBeNull();
        expect(monsterArtOf(phase('FIRE', 1), null)).toBeNull();
    });

    it('shows a farmed chapter boss with the art of its own chapter', () => {
        const farm = { kind: FARM, phase: 1, stats: { element: 'FIRE' }, boss: { kind: CHAPTER_BOSS, chapter: 2 } };

        expect(monsterArtOf(farm, 4)).toBe('boss-c02');
    });

    it('shows a farmed miniboss with the miniboss art of its element in the current chapter', () => {
        const farm = { kind: FARM, phase: 1, stats: { element: 'WATER' }, boss: { kind: MINIBOSS, stage: 2 } };

        expect(monsterArtOf(farm, 3)).toBe('a1-water-miniboss');
    });
});

describe('monster art helpers', () => {
    it('puts chapters 1 to 5 in act 1 and 6 to 10 in act 2', () => {
        expect(actOf(1)).toBe(1);
        expect(actOf(5)).toBe(1);
        expect(actOf(6)).toBe(2);
    });

    it('prefixes the texture keys and lists every act 1 file', () => {
        expect(monsterTextureKey('boss-c01')).toBe('monster_boss-c01');
        expect(MONSTER_ART).toHaveLength(19);
    });
});
