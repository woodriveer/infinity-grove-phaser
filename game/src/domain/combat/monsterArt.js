//  Which painted art an encounter shows (PROMPTS_ASSETS_MONSTROS.md). Pure JavaScript: no Phaser.
//  Act 1 is chapters 1 to 5. A phase monster shows the common creature of its element, the v2 variation on even phases;
//  a miniboss shows the alpha of its element; a chapter boss shows the art of its chapter. Anything without art yet
//  (acts 2 and later, adds) keeps the placeholder: the function answers null.
import { CHAPTER_BOSS, FARM, MINIBOSS, PHASE } from '../campaign/campaign';

const ELEMENT_NAMES = { FIRE: 'fire', WATER: 'water', NATURE: 'nature', LIGHT: 'light', DARKNESS: 'darkness' };

//  The art files in game/public/assets/monsters/, without the .png
export const MONSTER_ART = [
    'a1-fire-monster', 'a1-fire-monster-v2', 'a1-fire-miniboss',
    'a1-water-monster', 'a1-water-miniboss',
    'a1-nature-monster', 'a1-nature-monster-v2', 'a1-nature-miniboss',
    'a1-light-monster', 'a1-light-monster-v2', 'a1-light-miniboss',
    'a1-darkness-monster', 'a1-darkness-monster-v2', 'a1-darkness-miniboss',
    'boss-c01', 'boss-c02', 'boss-c03', 'boss-c04', 'boss-c05'
];

const CHAPTERS_PER_ACT = 5;
const has = (name) => MONSTER_ART.includes(name);

export const actOf = (chapter) => Math.ceil(chapter / CHAPTERS_PER_ACT);

//  The texture key of an art name, as the Preloader loads it
export const monsterTextureKey = (name) => `monster_${name}`;

//  The art name of `encounter` fought in `chapter` (a farm fight of a chapter boss uses its own boss.chapter), or null
export const monsterArtOf = (encounter, chapter) =>
{
    if (!encounter)
    {
        return null;
    }

    const kind = encounter.kind === FARM ? encounter.boss?.kind : encounter.kind;
    const bossChapter = encounter.kind === FARM && Number.isInteger(encounter.boss?.chapter) ? encounter.boss.chapter : chapter;

    if (kind === CHAPTER_BOSS)
    {
        const name = `boss-c${String(bossChapter).padStart(2, '0')}`;

        return has(name) ? name : null;
    }

    const element = ELEMENT_NAMES[encounter.stats?.element];

    if (!element || !Number.isInteger(chapter) || chapter < 1)
    {
        return null;
    }

    const base = `a${actOf(chapter)}-${element}`;

    if (kind === MINIBOSS)
    {
        return has(`${base}-miniboss`) ? `${base}-miniboss` : null;
    }

    if (kind === PHASE)
    {
        const variant = `${base}-monster-v2`;

        if (encounter.phase % 2 === 0 && has(variant))
        {
            return variant;
        }

        return has(`${base}-monster`) ? `${base}-monster` : null;
    }

    return null;
};
