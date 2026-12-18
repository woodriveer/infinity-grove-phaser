//  The look of a hand click (spec hit-effects): the effect of each element and the recoil of the monster hit. Pure JavaScript: no Phaser.
import { DARKNESS, FIRE, LIGHT, NATURE, WATER } from './elements';

export const HIT_EFFECT_KINDS = { [FIRE]: 'slash', [WATER]: 'bubbles', [NATURE]: 'leaves', [LIGHT]: 'flashes', [DARKNESS]: 'smoke' };
export const HIT_EFFECT_DEPTH = 0.95;
export const MAX_LIVE_HIT_EFFECTS = 6;
export const HIT_TEXTURES = {
    'hitfx-slash': { width: 160, height: 16 }, 'hitfx-flame': { width: 12, height: 16 }, 'hitfx-bubble': { width: 24, height: 24 },
    'hitfx-leaf': { width: 18, height: 10 }, 'hitfx-flash': { width: 64, height: 64 }, 'hitfx-spark': { width: 20, height: 20 },
    'hitfx-smoke': { width: 40, height: 40 }
};
export const RECOIL = { points: [ [ 0, 0 ], [ 40, 10 ], [ 80, -5 ], [ 120, 2 ], [ 160, 0 ] ], durationMs: 160, tint: 0xff8080, tintMs: 80 };

const RADIANS = Math.PI / 180;
const NORMAL = 'NORMAL';
const ADD = 'ADD';

const FLAME_TINTS = [ 0xff4500, 0xff8a1f, 0xffd35c ];
const LEAF_TINTS = [ 0x4caf50, 0x8bc34a, 0x2e7d32 ];
const SMOKE_TINTS = [ 0x2b2236, 0x463a58, 0x1a1420 ];

const SLASH_ANGLE = -35;

export const hitEffectKindOf = (element) => HIT_EFFECT_KINDS[element] ?? null;

//  A piece moves from its start values to `to` (all six fields; an unchanged one repeats its start)
const piece = (start, to, look) => ({
    texture: look.texture,
    x: start.x,
    y: start.y,
    angle: start.angle ?? 0,
    scaleX: start.scaleX ?? 1,
    scaleY: start.scaleY ?? start.scaleX ?? 1,
    alpha: start.alpha ?? 1,
    tint: look.tint ?? null,
    blend: look.blend ?? NORMAL,
    to: {
        x: to.x ?? start.x,
        y: to.y ?? start.y,
        angle: to.angle ?? start.angle ?? 0,
        scaleX: to.scaleX ?? start.scaleX ?? 1,
        scaleY: to.scaleY ?? to.scaleX ?? start.scaleY ?? start.scaleX ?? 1,
        alpha: to.alpha ?? 0
    },
    duration: look.duration,
    delay: look.delay,
    ease: look.ease
});

const fire = ({ x, y }, random) =>
{
    const pieces = [ piece(
        { x, y, angle: SLASH_ANGLE, scaleX: 0.3, scaleY: 1, alpha: 1 },
        { angle: SLASH_ANGLE, scaleX: 1.1, scaleY: 1, alpha: 0 },
        { texture: 'hitfx-slash', duration: 260, delay: 0, ease: 'Cubic.easeOut' }
    ) ];

    for (let i = 0; i < 8; i++)
    {
        const d = -64 + i * 128 / 7;
        const start = { x: x + d * Math.cos(SLASH_ANGLE * RADIANS), y: y + d * Math.sin(SLASH_ANGLE * RADIANS) };
        const drift = random();
        const rise = random();

        pieces.push(piece(
            { ...start, scaleX: 1, scaleY: 1 },
            { x: start.x + (drift - 0.5) * 20, y: start.y - (30 + rise * 20), scaleX: 0.3, scaleY: 0.3 },
            { texture: 'hitfx-flame', tint: FLAME_TINTS[i % 3], duration: 380, delay: 40 + 10 * i, ease: 'Sine.easeOut' }
        ));
    }

    return pieces;
};

const water = ({ x, y }, random) =>
{
    const pieces = [];

    for (let i = 0; i < 10; i++)
    {
        const a = 360 * random() * RADIANS;
        const radius = random();
        const s = 0.4 + 0.6 * random();
        const drift = random();
        const rise = random();
        const start = { x: x + Math.cos(a) * 30 * radius, y: y + Math.sin(a) * 30 * radius };

        pieces.push(piece(
            { ...start, scaleX: s, scaleY: s, alpha: 0.9 },
            { x: start.x + (drift - 0.5) * 24, y: start.y - (40 + 30 * rise), scaleX: 1.2 * s, scaleY: 1.2 * s },
            { texture: 'hitfx-bubble', duration: 500, delay: 10 * i, ease: 'Sine.easeOut' }
        ));
    }

    return pieces;
};

const nature = ({ x, y }, random) =>
{
    const pieces = [];

    for (let i = 0; i < 8; i++)
    {
        const rX = random();
        const rY = random();
        const angle = 360 * random();
        const drift = random();
        const fall = random();
        const spin = random();
        const start = { x: x + (rX - 0.5) * 100, y: y - 10 - 30 * rY };

        pieces.push(piece(
            { ...start, angle },
            { x: start.x + (drift - 0.5) * 50, y: start.y + 60 + 30 * fall, angle: angle + (spin >= 0.5 ? 180 : -180) },
            { texture: 'hitfx-leaf', tint: LEAF_TINTS[i % 3], duration: 650, delay: 20 * i, ease: 'Sine.easeIn' }
        ));
    }

    return pieces;
};

const light = ({ x, y }, random) =>
{
    const pieces = [ piece(
        { x, y, scaleX: 0.3, scaleY: 0.3, alpha: 1 },
        { scaleX: 1.4, scaleY: 1.4, alpha: 0 },
        { texture: 'hitfx-flash', blend: ADD, duration: 220, delay: 0, ease: 'Cubic.easeOut' }
    ) ];

    for (let i = 0; i < 5; i++)
    {
        const a = 360 * random() * RADIANS;
        const reach = 15 + 30 * random();
        const start = { x: x + Math.cos(a) * reach, y: y + Math.sin(a) * reach };

        pieces.push(piece(
            { ...start, angle: 0, scaleX: 0.2, scaleY: 0.2, alpha: 1 },
            { angle: 90, scaleX: 1, scaleY: 1, alpha: 0 },
            { texture: 'hitfx-spark', blend: ADD, duration: 300, delay: 30 + 40 * i, ease: 'Sine.easeOut' }
        ));
    }

    return pieces;
};

const darkness = ({ x, y }, random) =>
{
    const pieces = [];

    for (let i = 0; i < 7; i++)
    {
        const a = 360 * random() * RADIANS;
        const radius = random();
        const k = 25 + 20 * random();
        const start = { x: x + Math.cos(a) * 20 * radius, y: y + Math.sin(a) * 20 * radius };

        pieces.push(piece(
            { ...start, scaleX: 0.5, scaleY: 0.5, alpha: 0.8 },
            { x: start.x + Math.cos(a) * k, y: start.y + Math.sin(a) * k - 15, scaleX: 1.6, scaleY: 1.6 },
            { texture: 'hitfx-smoke', tint: SMOKE_TINTS[i % 3], duration: 600, delay: 25 * i, ease: 'Sine.easeOut' }
        ));
    }

    return pieces;
};

const BUILDERS = { [FIRE]: fire, [WATER]: water, [NATURE]: nature, [LIGHT]: light, [DARKNESS]: darkness };

//  Piece = { texture, x, y, angle, scaleX, scaleY, alpha, tint (number | null), blend ('NORMAL' | 'ADD'),
//            to: { x, y, angle, scaleX, scaleY, alpha }, duration, delay, ease }
//  `random` is any () => [0, 1); it is drawn piece by piece in the order of the spec Effect Table. [] for an unknown element.
export const hitEffectPieces = (element, point, random) =>
{
    const build = Object.hasOwn(BUILDERS, element) ? BUILDERS[element] : null;

    return build ? build(point, random) : [];
};

//  The largest delay + duration of the pieces: when the effect is over
export const hitEffectLifetimeMs = (pieces) => pieces.reduce((end, p) => Math.max(end, p.delay + p.duration), 0);

//  The x offset of the monster hit, `ms` after the click: straight lines between the points of RECOIL, 0 outside them
export const recoilOffsetAt = (ms) =>
{
    if (ms <= 0 || ms >= RECOIL.durationMs)
    {
        return 0;
    }

    const next = RECOIL.points.findIndex(([ at ]) => at >= ms);
    const [ fromAt, fromOffset ] = RECOIL.points[next - 1];
    const [ toAt, toOffset ] = RECOIL.points[next];

    return fromOffset + (toOffset - fromOffset) * (ms - fromAt) / (toAt - fromAt);
};

//  The main art is tinted for the first RECOIL.tintMs of the recoil
export const recoilTinted = (ms) => ms >= 0 && ms < RECOIL.tintMs;
