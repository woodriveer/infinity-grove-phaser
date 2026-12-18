import { describe, expect, it, vi } from 'vitest';
import {
    HIT_EFFECT_DEPTH, HIT_TEXTURES, MAX_LIVE_HIT_EFFECTS, RECOIL,
    hitEffectKindOf, hitEffectLifetimeMs, hitEffectPieces, recoilOffsetAt, recoilTinted
} from './hitEffects';

const C = { x: 670, y: 440 };
const half = () => 0.5;
const zero = () => 0;
const closeTo = (value) => expect.closeTo(value, 3);

describe('hitEffects', () =>
{
    it('maps the five elements to their kinds and anything else to null', () =>
    {
        expect(hitEffectKindOf('FIRE')).toBe('slash');
        expect(hitEffectKindOf('WATER')).toBe('bubbles');
        expect(hitEffectKindOf('NATURE')).toBe('leaves');
        expect(hitEffectKindOf('LIGHT')).toBe('flashes');
        expect(hitEffectKindOf('DARKNESS')).toBe('smoke');
        expect(hitEffectKindOf('ICE')).toBeNull();
        expect(hitEffectKindOf(undefined)).toBeNull();
        expect(hitEffectKindOf(null)).toBeNull();
    });

    it('FIRE: the streak at C, angle -35, full width, held 120 ms then fading over 180 ms', () =>
    {
        const pieces = hitEffectPieces('FIRE', C, half);

        expect(pieces).toHaveLength(9);
        expect(pieces[0]).toEqual({
            texture: 'hitfx-slash', x: 670, y: 440, angle: -35, scaleX: 1, scaleY: 1, alpha: 1, tint: null, blend: 'NORMAL', alphaEase: null,
            to: { x: 670, y: 440, angle: -35, scaleX: 1.15, scaleY: 0.5, alpha: 0 }, duration: 180, delay: 120, ease: 'Sine.easeIn'
        });
    });

    it('FIRE: flame 0 starts at (617.574, 476.709) and rises 40 px', () =>
    {
        const flame = hitEffectPieces('FIRE', C, half)[1];

        expect(flame.texture).toBe('hitfx-flame');
        expect(flame.x).toBeCloseTo(617.574, 3);
        expect(flame.y).toBeCloseTo(476.709, 3);
        expect(flame.to.x).toBeCloseTo(617.574, 3);
        expect(flame.to.y).toBeCloseTo(436.709, 3);
        expect(flame.scaleX).toBe(1);
        expect(flame.scaleY).toBe(1);
        expect(flame.to.scaleX).toBe(0.3);
        expect(flame.to.scaleY).toBe(0.3);
        expect(flame.alpha).toBe(1);
        expect(flame.to.alpha).toBe(0);
        expect(flame.angle).toBe(0);
        expect(flame.to.angle).toBe(0);
        expect(flame.tint).toBe(0xff4500);
        expect(flame.blend).toBe('NORMAL');
        expect(flame.alphaEase).toBeNull();
        expect(flame.duration).toBe(380);
        expect(flame.delay).toBe(40);
        expect(flame.ease).toBe('Sine.easeOut');
    });

    it('FIRE: flame 2 at (647.532, 455.732) is gold and flame 7 at (722.426, 403.291) is orange', () =>
    {
        const pieces = hitEffectPieces('FIRE', C, half);

        expect(pieces[3].x).toBeCloseTo(647.532, 3);
        expect(pieces[3].y).toBeCloseTo(455.732, 3);
        expect(pieces[3].tint).toBe(0xffd35c);
        expect(pieces[3].delay).toBe(60);
        expect(pieces[8].x).toBeCloseTo(722.426, 3);
        expect(pieces[8].y).toBeCloseTo(403.291, 3);
        expect(pieces[8].tint).toBe(0xff8a1f);
        expect(pieces[8].delay).toBe(110);
    });

    it('FIRE with zero: flame 0 at scale 0.7, 10 px above the streak, drifts 10 px left and rises 30 px', () =>
    {
        const pieces = hitEffectPieces('FIRE', C, zero);
        const flame = pieces[1];
        const last = pieces[8];

        expect(flame.x).toBeCloseTo(611.8385, 3);
        expect(flame.y).toBeCloseTo(468.5174, 3);
        expect(flame.to.x).toBeCloseTo(601.8385, 3);
        expect(flame.to.y).toBeCloseTo(438.5174, 3);
        expect(flame.scaleX).toBeCloseTo(0.7, 3);
        expect(flame.scaleY).toBeCloseTo(0.7, 3);
        expect(flame.to.scaleX).toBeCloseTo(0.21, 3);
        expect(flame.to.scaleY).toBeCloseTo(0.21, 3);
        expect(Math.hypot(flame.x - 670, flame.y - 440)).toBeCloseTo(64.7765, 3);
        expect(Math.hypot(flame.x - 670, flame.y - 440)).toBeLessThanOrEqual(65);
        expect(last.x).toBeCloseTo(716.69, 3);
        expect(last.y).toBeCloseTo(395.0996, 3);
        expect(last.scaleX).toBeCloseTo(0.7, 3);
    });

    it('FIRE: each flame draws drift, rise, size, side; sizes 0.7 to 1.225, sides +7.5 to -10 px across the streak', () =>
    {
        const draws = [];

        for (let i = 0; i < 8; i++)
        {
            draws.push(0.5, 0.5, i / 8, (7 - i) / 8);
        }

        const random = vi.fn(() => draws.shift());
        const flames = hitEffectPieces('FIRE', C, random).slice(1);
        const onStreak = hitEffectPieces('FIRE', C, half).slice(1);
        const SIDE = { x: 0.573576, y: 0.819152 };
        const ALONG = { x: 0.819152, y: -0.573576 };
        const scales = [ 0.7, 0.775, 0.85, 0.925, 1, 1.075, 1.15, 1.225 ];
        const endScales = [ 0.21, 0.2325, 0.255, 0.2775, 0.3, 0.3225, 0.345, 0.3675 ];
        const sides = [ 7.5, 5, 2.5, 0, -2.5, -5, -7.5, -10 ];
        const tints = [ 0xff4500, 0xff8a1f, 0xffd35c, 0xff4500, 0xff8a1f, 0xffd35c, 0xff4500, 0xff8a1f ];

        expect(random).toHaveBeenCalledTimes(32);
        expect(flames).toHaveLength(8);

        flames.forEach((flame, i) =>
        {
            const dx = flame.x - onStreak[i].x;
            const dy = flame.y - onStreak[i].y;

            expect(flame.scaleX).toBeCloseTo(scales[i], 3);
            expect(flame.scaleY).toBeCloseTo(scales[i], 3);
            expect(flame.to.scaleX).toBeCloseTo(endScales[i], 3);
            expect(flame.to.scaleY).toBeCloseTo(endScales[i], 3);
            expect(dx * SIDE.x + dy * SIDE.y).toBeCloseTo(sides[i], 3);
            expect(dx * ALONG.x + dy * ALONG.y).toBeCloseTo(0, 3);
            expect(flame.to.x).toBeCloseTo(flame.x, 3);
            expect(flame.to.y).toBeCloseTo(flame.y - 40, 3);
            expect(flame.tint).toBe(tints[i]);
            expect(flame.delay).toBe(40 + 10 * i);
            expect(flame.duration).toBe(380);
            expect(flame.ease).toBe('Sine.easeOut');
            expect(flame.texture).toBe('hitfx-flame');
        });
    });

    it('WATER: 10 bubbles from (655, 440) at scale 1 rising to y 385', () =>
    {
        const pieces = hitEffectPieces('WATER', C, half);

        expect(pieces).toHaveLength(10);

        for (const bubble of pieces)
        {
            expect(bubble.texture).toBe('hitfx-bubble');
            expect(bubble.x).toBeCloseTo(655, 3);
            expect(bubble.y).toBeCloseTo(440, 3);
            expect(bubble.scaleX).toBeCloseTo(1, 3);
            expect(bubble.scaleY).toBeCloseTo(1, 3);
            expect(bubble.alpha).toBe(1);
            expect(bubble.alphaEase).toBeNull();
            expect(bubble.to).toEqual({ x: closeTo(655), y: closeTo(385), scaleX: closeTo(1.2), scaleY: closeTo(1.2), alpha: 0, angle: 0 });
            expect(bubble.tint).toBeNull();
            expect(bubble.blend).toBe('NORMAL');
            expect(bubble.duration).toBe(500);
            expect(bubble.ease).toBe('Sine.easeOut');
        }

        expect(pieces.map((bubble) => bubble.delay)).toEqual([ 0, 10, 20, 30, 40, 50, 60, 70, 80, 90 ]);

        const first = hitEffectPieces('WATER', C, zero)[0];

        expect(first.x).toBe(670);
        expect(first.y).toBe(440);
        expect(first.scaleX).toBeCloseTo(0.6, 3);
        expect(first.to.scaleX).toBeCloseTo(0.72, 3);
        expect(first.to.x).toBe(658);
        expect(first.to.y).toBe(400);
    });

    it('NATURE: 8 leaves from (670, 415) falling to y 490, turning +180', () =>
    {
        const pieces = hitEffectPieces('NATURE', C, half);

        expect(pieces).toHaveLength(8);

        for (const leaf of pieces)
        {
            expect(leaf.texture).toBe('hitfx-leaf');
            expect(leaf.x).toBe(670);
            expect(leaf.y).toBe(415);
            expect(leaf.angle).toBe(180);
            expect(leaf.scaleX).toBe(1.25);
            expect(leaf.scaleY).toBe(1.25);
            expect(leaf.to).toEqual({ x: 670, y: 490, angle: 360, scaleX: 1.25, scaleY: 1.25, alpha: 0 });
            expect(leaf.alpha).toBe(1);
            expect(leaf.alphaEase).toBeNull();
            expect(leaf.blend).toBe('NORMAL');
            expect(leaf.duration).toBe(650);
            expect(leaf.ease).toBe('Sine.easeIn');
        }

        expect(pieces.map((leaf) => leaf.tint)).toEqual([ 0x4caf50, 0x8bc34a, 0x2e7d32, 0x4caf50, 0x8bc34a, 0x2e7d32, 0x4caf50, 0x8bc34a ]);
        expect(pieces.map((leaf) => leaf.delay)).toEqual([ 0, 20, 40, 60, 80, 100, 120, 140 ]);

        const first = hitEffectPieces('NATURE', C, zero)[0];

        expect(first.x).toBe(620);
        expect(first.y).toBe(430);
        expect(first.angle).toBe(0);
        expect(first.scaleX).toBe(1.25);
        expect(first.to.x).toBe(595);
        expect(first.to.y).toBe(490);
        expect(first.to.angle).toBe(-180);
    });

    it('LIGHT: the burst at C and 5 sparkles 37.5 px away', () =>
    {
        const pieces = hitEffectPieces('LIGHT', C, half);

        expect(pieces).toHaveLength(6);
        expect(pieces[0]).toEqual({
            texture: 'hitfx-flash', x: 670, y: 440, angle: 0, scaleX: 0.6, scaleY: 0.6, alpha: 1, tint: null, blend: 'ADD', alphaEase: 'Quad.easeIn',
            to: { x: 670, y: 440, angle: 0, scaleX: 2, scaleY: 2, alpha: 0 }, duration: 260, delay: 0, ease: 'Cubic.easeOut'
        });

        for (const spark of pieces.slice(1))
        {
            expect(spark.texture).toBe('hitfx-spark');
            expect(spark.x).toBeCloseTo(632.5, 3);
            expect(spark.y).toBeCloseTo(440, 3);
            expect(spark.to.x).toBeCloseTo(632.5, 3);
            expect(spark.to.y).toBeCloseTo(440, 3);
            expect(spark.angle).toBe(0);
            expect(spark.to.angle).toBe(90);
            expect(spark.scaleX).toBe(0.3);
            expect(spark.scaleY).toBe(0.3);
            expect(spark.to.scaleX).toBe(1.5);
            expect(spark.to.scaleY).toBe(1.5);
            expect(spark.alpha).toBe(1);
            expect(spark.to.alpha).toBe(0);
            expect(spark.tint).toBeNull();
            expect(spark.blend).toBe('NORMAL');
            expect(spark.alphaEase).toBe('Quad.easeIn');
            expect(spark.duration).toBe(300);
            expect(spark.ease).toBe('Sine.easeOut');
        }

        expect(pieces.slice(1).map((spark) => spark.delay)).toEqual([ 30, 70, 110, 150, 190 ]);

        const first = hitEffectPieces('LIGHT', C, zero)[1];

        expect(first.x).toBe(690);
        expect(first.y).toBe(440);
    });

    it('DARKNESS: 7 puffs from (660, 440) spreading to (625, 425), alpha 1 fading late', () =>
    {
        const pieces = hitEffectPieces('DARKNESS', C, half);

        expect(pieces).toHaveLength(7);

        for (const puff of pieces)
        {
            expect(puff.texture).toBe('hitfx-smoke');
            expect(puff.x).toBeCloseTo(660, 3);
            expect(puff.y).toBeCloseTo(440, 3);
            expect(puff.scaleX).toBe(0.6);
            expect(puff.scaleY).toBe(0.6);
            expect(puff.alpha).toBe(1);
            expect(puff.alphaEase).toBe('Quad.easeIn');
            expect(puff.to).toEqual({ x: closeTo(625), y: closeTo(425), scaleX: 1.8, scaleY: 1.8, alpha: 0, angle: 0 });
            expect(puff.blend).toBe('NORMAL');
            expect(puff.duration).toBe(600);
            expect(puff.ease).toBe('Sine.easeOut');
        }

        expect(pieces.map((puff) => puff.tint)).toEqual([ 0x2b2236, 0x8a78a8, 0x6b5a85, 0x2b2236, 0x8a78a8, 0x6b5a85, 0x2b2236 ]);
        expect(pieces.map((puff) => puff.delay)).toEqual([ 0, 25, 50, 75, 100, 125, 150 ]);
    });

    it('an unknown element has no pieces', () =>
    {
        const random = vi.fn(() => 0.5);

        expect(hitEffectPieces('ICE', C, random)).toEqual([]);
        expect(random).not.toHaveBeenCalled();
    });

    it('random is drawn 32, 50, 48, 10 and 21 times', () =>
    {
        const draws = { FIRE: 32, WATER: 50, NATURE: 48, LIGHT: 10, DARKNESS: 21 };

        for (const [ element, count ] of Object.entries(draws))
        {
            const random = vi.fn(() => 0.5);

            hitEffectPieces(element, C, random);

            expect(random, element).toHaveBeenCalledTimes(count);
        }
    });

    it('lifetimes: FIRE 490, WATER 590, NATURE 790, LIGHT 490, DARKNESS 750 ms', () =>
    {
        const lifetimes = { FIRE: 490, WATER: 590, NATURE: 790, LIGHT: 490, DARKNESS: 750 };
        const alphaEases = { FIRE: null, WATER: null, NATURE: null, LIGHT: 'Quad.easeIn', DARKNESS: 'Quad.easeIn' };

        for (const [ element, ms ] of Object.entries(lifetimes))
        {
            const pieces = hitEffectPieces(element, C, half);

            expect(hitEffectLifetimeMs(pieces), element).toBe(ms);

            for (const p of pieces)
            {
                expect(Object.keys(HIT_TEXTURES)).toContain(p.texture);
                expect(Object.keys(p.to).sort()).toEqual([ 'alpha', 'angle', 'scaleX', 'scaleY', 'x', 'y' ]);
                expect(Object.keys(p)).toContain('alphaEase');
            }

            //  FIRE streak and flames, WATER and NATURE follow ease; the LIGHT flash and sparkles and the DARKNESS puffs keep alpha late
            expect(pieces.map((p) => p.alphaEase), element).toEqual(pieces.map(() => alphaEases[element]));
        }

        expect(hitEffectLifetimeMs([])).toBe(0);
    });

    it('the recoil offset: +10 at 40, -5 at 80, +2 at 120, 0 at 160', () =>
    {
        const at = [ -10, 0, 20, 40, 60, 80, 100, 120, 140, 160, 1000 ];
        const offsets = [ 0, 0, 5, 10, 2.5, -5, -1.5, 2, 1, 0, 0 ];

        at.forEach((ms, i) => expect(recoilOffsetAt(ms), `${ms} ms`).toBeCloseTo(offsets[i], 3));
    });

    it('the recoil tint lasts from 0 to 50 ms', () =>
    {
        expect([ -1, 0, 49, 50, 80, 160 ].map(recoilTinted)).toEqual([ false, true, true, false, false, false ]);
        expect(RECOIL.tintMs).toBe(50);
        expect(RECOIL.tint).toBe(0xff8080);
        expect(RECOIL.durationMs).toBe(160);
        expect(HIT_EFFECT_DEPTH).toBe(0.95);
        expect(MAX_LIVE_HIT_EFFECTS).toBe(6);
        expect(HIT_TEXTURES).toEqual({
            'hitfx-slash': { width: 160, height: 24 }, 'hitfx-flame': { width: 18, height: 24 }, 'hitfx-bubble': { width: 24, height: 24 },
            'hitfx-leaf': { width: 18, height: 10 }, 'hitfx-flash': { width: 64, height: 64 }, 'hitfx-spark': { width: 32, height: 32 },
            'hitfx-smoke': { width: 56, height: 56 }
        });
    });
});
