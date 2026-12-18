import { describe, expect, it, vi } from 'vitest';
import { HIT_TEXTURES } from '../../domain/combat/hitEffects';
import { HitEffects } from './hitEffects';

const half = () => 0.5;

//  A scene that records what the effects ask of Phaser
const createScene = (existing = []) =>
{
    const known = new Set(existing);
    const baked = [];
    const graphicsList = [];
    const images = [];
    const added = [];
    const counters = [];
    const chain = () => vi.fn(function ()
    {
        return this;
    });

    return {
        known,
        baked,
        graphicsList,
        images,
        added,
        counters,
        textures: { exists: (key) => known.has(key) },
        make: {
            graphics: vi.fn(() =>
            {
                const graphics = {
                    fillStyle: chain(),
                    fillPoints: chain(),
                    fillCircle: chain(),
                    fillTriangle: chain(),
                    fillEllipse: chain(),
                    lineStyle: chain(),
                    strokeCircle: chain(),
                    strokePoints: chain(),
                    lineBetween: chain(),
                    generateTexture: vi.fn((key, width, height) =>
                    {
                        known.add(key);
                        baked.push({ key, width, height });
                    }),
                    destroy: vi.fn()
                };

                graphicsList.push(graphics);

                return graphics;
            })
        },
        add: {
            image: (x, y, key) =>
            {
                const image = {
                    x, y, key, scene: {}, name: '', depth: 0, angle: 0, scaleX: 1, scaleY: 1, alpha: 1, tint: null, blend: 'NORMAL',
                    setName (name) { this.name = name; return this; },
                    setDepth (depth) { this.depth = depth; return this; },
                    setAngle (angle) { this.angle = angle; return this; },
                    setScale (sx, sy) { this.scaleX = sx; this.scaleY = sy; return this; },
                    setAlpha (alpha) { this.alpha = alpha; return this; },
                    setBlendMode (blend) { this.blend = blend; return this; },
                    setTint: vi.fn(function (tint) { this.tint = tint; return this; }),
                    destroy: vi.fn(function () { this.scene = undefined; })
                };

                images.push(image);

                return image;
            }
        },
        tweens: {
            add: (config) =>
            {
                added.push(config);

                return config;
            },
            addCounter: (config) =>
            {
                const counter = { ...config, stop: vi.fn() };

                counters.push(counter);

                return counter;
            },
            killTweensOf: vi.fn()
        }
    };
};

const createArt = () => ({ x: 670, scene: {}, setTint: vi.fn(), clearTint: vi.fn() });
const createBody = (x = 670) => ({ x, scene: {} });
const step = (counter, ms) => counter.onUpdate({ getValue: () => ms });
const drawnBy = (scene, key) => scene.graphicsList[scene.baked.findIndex((entry) => entry.key === key)];

describe('HitEffects', () =>
{
    it('bakes the 7 textures with their sizes at the first play, once', () =>
    {
        const scene = createScene();
        const effects = new HitEffects(scene, half);

        expect(scene.make.graphics).not.toHaveBeenCalled();

        effects.play('FIRE', 670, 440);

        expect(scene.baked).toEqual(Object.entries(HIT_TEXTURES).map(([ key, { width, height } ]) => ({ key, width, height })));
        expect(scene.baked).toHaveLength(7);

        effects.play('FIRE', 670, 440);

        expect(scene.baked).toHaveLength(7);
        scene.graphicsList.forEach((graphics) => expect(graphics.destroy).toHaveBeenCalledTimes(1));
    });

    it('skips a texture that already exists', () =>
    {
        const scene = createScene([ 'hitfx-slash' ]);

        new HitEffects(scene, half).play('FIRE', 670, 440);

        expect(scene.baked).toHaveLength(6);
        expect(scene.baked.map((entry) => entry.key)).not.toContain('hitfx-slash');
    });

    it('FIRE draws 9 images named hit-fx:FIRE at depth 0.95', () =>
    {
        const scene = createScene();

        new HitEffects(scene, half).play('FIRE', 670, 440);

        expect(scene.images).toHaveLength(9);
        scene.images.forEach((image) =>
        {
            expect(image.name).toBe('hit-fx:FIRE');
            expect(image.depth).toBe(0.95);
        });

        const [ streak, flame ] = scene.images;

        expect(streak).toMatchObject({ key: 'hitfx-slash', x: 670, y: 440, angle: -35, scaleX: 1, scaleY: 1, alpha: 1, blend: 'NORMAL' });
        expect(streak.setTint).not.toHaveBeenCalled();
        expect(flame.key).toBe('hitfx-flame');
        expect(flame.tint).toBe(0xff4500);
    });

    it('each image gets one tween with its end values, duration, delay and ease', () =>
    {
        const scene = createScene();

        new HitEffects(scene, half).play('FIRE', 670, 440);

        expect(scene.added).toHaveLength(9);
        expect(scene.added[0]).toMatchObject({
            targets: scene.images[0], x: 670, y: 440, angle: -35, scaleX: 1.15, scaleY: 0.5, alpha: 0, duration: 180, delay: 120, ease: 'Sine.easeIn'
        });
        expect(scene.added[8]).toMatchObject({ targets: scene.images[8], scaleX: 0.3, alpha: 0, duration: 380, delay: 110, ease: 'Sine.easeOut' });
    });

    it('LIGHT draws 6 images, the burst ADD and the sparkles NORMAL; WATER 10 bubbles; NATURE 8 leaves; DARKNESS 7 puffs', () =>
    {
        const expected = { LIGHT: 6, WATER: 10, NATURE: 8, DARKNESS: 7 };

        for (const [ element, count ] of Object.entries(expected))
        {
            const scene = createScene();

            new HitEffects(scene, half).play(element, 670, 440);

            expect(scene.images, element).toHaveLength(count);
            scene.images.forEach((image, i) =>
            {
                expect(image.name).toBe(`hit-fx:${element}`);
                expect(image.blend).toBe(element === 'LIGHT' && i === 0 ? 'ADD' : 'NORMAL');
            });
        }
    });

    it('a piece with alphaEase tweens its alpha with that ease inside its one tween', () =>
    {
        const smoke = createScene();

        new HitEffects(smoke, half).play('DARKNESS', 670, 440);

        expect(smoke.added).toHaveLength(7);
        smoke.added.forEach((config) => expect(config).toMatchObject({
            alpha: { value: 0, ease: 'Quad.easeIn' }, ease: 'Sine.easeOut', scaleX: 1.8, duration: 600
        }));

        const light = createScene();

        new HitEffects(light, half).play('LIGHT', 670, 440);

        expect(light.added[0]).toMatchObject({
            alpha: { value: 0, ease: 'Quad.easeIn' }, ease: 'Cubic.easeOut', scaleX: 2, scaleY: 2, duration: 260, delay: 0
        });
        expect(light.added[1]).toMatchObject({ alpha: { value: 0, ease: 'Quad.easeIn' }, scaleX: 1.5, angle: 90 });

        const fire = createScene();

        new HitEffects(fire, half).play('FIRE', 670, 440);

        expect(fire.added[0].alpha).toBe(0);
    });

    it('draws each texture as the spec says', () =>
    {
        const scene = createScene();
        const STAR = [
            { x: 16, y: 2 }, { x: 19.5, y: 12.5 }, { x: 30, y: 16 }, { x: 19.5, y: 19.5 },
            { x: 16, y: 30 }, { x: 12.5, y: 19.5 }, { x: 2, y: 16 }, { x: 12.5, y: 12.5 }
        ];

        new HitEffects(scene, half).play('FIRE', 670, 440);

        const slash = drawnBy(scene, 'hitfx-slash');

        expect(slash.fillStyle.mock.calls).toEqual([ [ 0xff8a1f, 1 ], [ 0xfff4d6, 1 ] ]);
        expect(slash.fillPoints.mock.calls).toEqual([
            [ [ { x: 0, y: 12 }, { x: 80, y: 0 }, { x: 160, y: 12 }, { x: 80, y: 24 } ], true ],
            [ [ { x: 10, y: 12 }, { x: 80, y: 6 }, { x: 150, y: 12 }, { x: 80, y: 18 } ], true ]
        ]);

        const flame = drawnBy(scene, 'hitfx-flame');

        expect(flame.fillCircle.mock.calls).toEqual([ [ 9, 15, 9 ] ]);
        expect(flame.fillTriangle.mock.calls).toEqual([ [ 0, 15, 18, 15, 9, 0 ] ]);

        const bubble = drawnBy(scene, 'hitfx-bubble');

        expect(bubble.fillStyle.mock.calls).toEqual([ [ 0x4fb3ff, 0.5 ], [ 0xffffff, 0.9 ] ]);
        expect(bubble.lineStyle.mock.calls).toEqual([ [ 2, 0xe6f7ff, 1 ] ]);
        expect(bubble.strokeCircle.mock.calls).toEqual([ [ 12, 12, 11 ] ]);

        const flash = drawnBy(scene, 'hitfx-flash');

        expect(flash.fillStyle.mock.calls).toEqual([ [ 0xfff3b0, 0.3 ], [ 0xfff3b0, 0.55 ], [ 0xffffff, 0.85 ], [ 0xffffff, 1 ] ]);
        expect(flash.fillCircle.mock.calls).toEqual([ [ 32, 32, 32 ], [ 32, 32, 24 ], [ 32, 32, 16 ], [ 32, 32, 10 ] ]);

        const spark = drawnBy(scene, 'hitfx-spark');

        expect(spark.fillStyle.mock.calls).toEqual([ [ 0xfff7c2, 1 ] ]);
        expect(spark.fillPoints.mock.calls).toEqual([ [ STAR, true ] ]);
        expect(spark.lineStyle.mock.calls).toEqual([ [ 2, 0xf2b705, 1 ] ]);
        expect(spark.strokePoints.mock.calls).toEqual([ [ STAR, true ] ]);

        const smoke = drawnBy(scene, 'hitfx-smoke');

        expect(smoke.fillStyle.mock.calls).toEqual([ [ 0xffffff, 0.35 ], [ 0xffffff, 0.12 ], [ 0xffffff, 0.12 ], [ 0xffffff, 0.12 ], [ 0xffffff, 0.12 ], [ 0xffffff, 0.12 ] ]);
        expect(smoke.fillCircle.mock.calls).toEqual([ [ 28, 28, 28 ], [ 28, 28, 24 ], [ 28, 28, 20 ], [ 28, 28, 16 ], [ 28, 28, 12 ], [ 28, 28, 8 ] ]);

        expect(drawnBy(scene, 'hitfx-leaf').fillEllipse.mock.calls).toEqual([ [ 9, 5, 18, 10 ] ]);

        expect(scene.baked).toEqual([
            { key: 'hitfx-slash', width: 160, height: 24 }, { key: 'hitfx-flame', width: 18, height: 24 },
            { key: 'hitfx-bubble', width: 24, height: 24 }, { key: 'hitfx-leaf', width: 18, height: 10 },
            { key: 'hitfx-flash', width: 64, height: 64 }, { key: 'hitfx-spark', width: 32, height: 32 },
            { key: 'hitfx-smoke', width: 56, height: 56 }
        ]);
    });

    it('the smoke puff is soft: alpha 0.35 at the rim, at most 0.08 more a ring, 0.657 at the centre', () =>
    {
        const scene = createScene();

        new HitEffects(scene, half).play('DARKNESS', 670, 440);

        const smoke = drawnBy(scene, 'hitfx-smoke');
        let clear = 1;
        const stacked = smoke.fillStyle.mock.calls.map(([ , alpha ]) => 1 - (clear *= 1 - alpha));
        const expected = [ 0.35, 0.428, 0.4966, 0.557, 0.6102, 0.657 ];

        expect(stacked).toHaveLength(6);
        stacked.forEach((value, k) => expect(value).toBeCloseTo(expected[k], 3));

        for (let k = 1; k < 6; k++)
        {
            expect(stacked[k] - stacked[k - 1]).toBeGreaterThan(0);
            expect(stacked[k] - stacked[k - 1]).toBeLessThanOrEqual(0.08);
        }

        expect(stacked[5]).toBeLessThan(0.7);
        expect(smoke.fillCircle.mock.calls.map(([ , , radius ]) => radius)).toEqual([ 28, 24, 20, 16, 12, 8 ]);
        smoke.fillStyle.mock.calls.forEach(([ colour ]) => expect(colour).toBe(0xffffff));
    });

    it('play returns the effect and keeps it live until its last image ends', () =>
    {
        const scene = createScene();
        const effects = new HitEffects(scene, half);
        const effect = effects.play('WATER', 600, 400);

        expect(effect).toEqual({ element: 'WATER', kind: 'bubbles', x: 600, y: 400, parts: scene.images });
        expect(effect.parts).toHaveLength(10);
        expect(effects.live).toHaveLength(1);

        for (let i = 0; i < 9; i++)
        {
            scene.added[i].onComplete();
            expect(scene.images[i].destroy).toHaveBeenCalledTimes(1);
        }

        expect(effects.live).toHaveLength(1);

        scene.added[9].onComplete();

        expect(effects.live).toHaveLength(0);
        scene.images.forEach((image) => expect(image.destroy).toHaveBeenCalledTimes(1));
    });

    it('an unknown element draws nothing and returns null', () =>
    {
        const scene = createScene();
        const effects = new HitEffects(scene, half);

        expect(effects.play('ICE', 670, 440)).toBeNull();
        expect(scene.images).toEqual([]);
        expect(scene.make.graphics).not.toHaveBeenCalled();
        expect(effects.live).toEqual([]);
    });

    it('a 7th effect destroys the oldest first', () =>
    {
        const scene = createScene();
        const effects = new HitEffects(scene, half);
        const first = effects.play('FIRE', 670, 440);

        for (let i = 0; i < 6; i++)
        {
            effects.play('FIRE', 670, 440);
        }

        expect(effects.live).toHaveLength(6);
        expect(scene.images).toHaveLength(63);
        first.parts.forEach((image) => expect(image.destroy).toHaveBeenCalledTimes(1));
        expect(scene.tweens.killTweensOf).toHaveBeenCalledTimes(1);
        expect(scene.tweens.killTweensOf).toHaveBeenCalledWith(first.parts);
        scene.images.slice(9).forEach((image) => expect(image.destroy).not.toHaveBeenCalled());
    });

    it('draws with Math.random by default', () =>
    {
        const spy = vi.spyOn(Math, 'random').mockReturnValue(0.5);

        try
        {
            const scene = createScene();

            new HitEffects(scene).play('WATER', 670, 440);

            expect(scene.images[0].x).toBeCloseTo(655, 3);
            expect(spy).toHaveBeenCalledTimes(50);
        }
        finally
        {
            spy.mockRestore();
        }
    });

    it('the recoil starts at the rest x with the art tinted #ff8080', () =>
    {
        const scene = createScene();
        const art = createArt();
        const body = createBody();

        new HitEffects(scene, half).recoil([ art, body ], 670);

        expect(art.x).toBe(670);
        expect(body.x).toBe(670);
        expect(art.setTint).toHaveBeenLastCalledWith(0xff8080);
        expect(scene.counters).toHaveLength(1);
        expect(scene.counters[0]).toMatchObject({ from: 0, to: 160, duration: 160 });
    });

    it('the recoil follows the curve: 680 at 40 ms, 665 at 80, 672 at 120', () =>
    {
        const scene = createScene();
        const art = createArt();
        const body = createBody();

        new HitEffects(scene, half).recoil([ art, body ], 670);

        const [ counter ] = scene.counters;

        step(counter, 40);
        expect([ art.x, body.x ]).toEqual([ 680, 680 ]);
        step(counter, 80);
        expect([ art.x, body.x ]).toEqual([ 665, 665 ]);
        step(counter, 120);
        expect([ art.x, body.x ]).toEqual([ 672, 672 ]);
        step(counter, 20);
        expect([ art.x, body.x ]).toEqual([ 675, 675 ]);
    });

    it('the tint holds until 50 ms and clears from 50 ms', () =>
    {
        const scene = createScene();
        const art = createArt();

        new HitEffects(scene, half).recoil([ art, createBody() ], 670);
        art.setTint.mockClear();
        art.clearTint.mockClear();

        step(scene.counters[0], 49);

        expect(art.setTint).toHaveBeenLastCalledWith(0xff8080);
        expect(art.clearTint).not.toHaveBeenCalled();

        step(scene.counters[0], 50);

        expect(art.clearTint).toHaveBeenCalled();
    });

    it('the recoil ends at exactly the rest x with no tint', () =>
    {
        const scene = createScene();
        const effects = new HitEffects(scene, half);
        const art = createArt();
        const body = createBody();

        effects.recoil([ art, body ], 670);
        step(scene.counters[0], 60);
        art.clearTint.mockClear();
        scene.counters[0].onComplete();

        expect(art.x).toBe(670);
        expect(body.x).toBe(670);
        expect(art.clearTint).toHaveBeenCalled();
        expect(effects.recoils.size).toBe(0);
    });

    it('a second recoil of the same monster restarts it', () =>
    {
        const scene = createScene();
        const effects = new HitEffects(scene, half);
        const art = createArt();
        const body = createBody();

        effects.recoil([ art, body ], 670);

        const [ first ] = scene.counters;

        step(first, 40);

        expect(art.x).toBe(680);

        effects.recoil([ art, body ], 670);

        expect(first.stop).toHaveBeenCalledTimes(1);
        expect(art.x).toBe(670);
        expect(scene.counters).toHaveLength(2);
        expect(effects.recoils.size).toBe(1);

        step(scene.counters[1], 40);

        expect(art.x).toBe(680);
    });

    it('two monsters recoil side by side', () =>
    {
        const scene = createScene();
        const effects = new HitEffects(scene, half);
        const art = createArt();
        const body = createBody();
        const addBody = createBody(480);

        effects.recoil([ art, body ], 670);
        effects.recoil([ addBody ], 480);

        expect(scene.counters).toHaveLength(2);
        expect(scene.counters[0].stop).not.toHaveBeenCalled();
        expect(scene.counters[1].stop).not.toHaveBeenCalled();

        step(scene.counters[1], 40);

        expect(addBody.x).toBe(490);
        expect(art.x).toBe(670);
    });

    it('a destroyed target is not moved', () =>
    {
        const scene = createScene();
        const art = createArt();
        const body = createBody();

        new HitEffects(scene, half).recoil([ art, body ], 670);
        body.scene = undefined;
        step(scene.counters[0], 40);

        expect(body.x).toBe(670);
        expect(art.x).toBe(680);
    });

    it('the recoil never kills the tweens of its targets', () =>
    {
        const scene = createScene();
        const effects = new HitEffects(scene, half);
        const art = createArt();
        const body = createBody();

        effects.play('FIRE', 670, 440);
        effects.recoil([ art, body ], 670);
        effects.recoil([ art, body ], 670);
        effects.clear();

        expect(scene.tweens.killTweensOf).toHaveBeenCalled();

        for (const [ argument ] of scene.tweens.killTweensOf.mock.calls)
        {
            expect(Array.isArray(argument)).toBe(true);
            argument.forEach((target) => expect(scene.images).toContain(target));
        }
    });

    it('clear destroys every live effect and settles every recoil', () =>
    {
        const scene = createScene();
        const effects = new HitEffects(scene, half);
        const art = createArt();
        const body = createBody();
        const fire = effects.play('FIRE', 670, 440);
        const water = effects.play('WATER', 670, 440);

        effects.recoil([ art, body ], 670);
        step(scene.counters[0], 40);
        art.clearTint.mockClear();
        effects.clear();

        expect(scene.images).toHaveLength(19);
        scene.images.forEach((image) => expect(image.destroy).toHaveBeenCalledTimes(1));
        expect(effects.live).toEqual([]);
        expect(scene.tweens.killTweensOf).toHaveBeenCalledWith(fire.parts);
        expect(scene.tweens.killTweensOf).toHaveBeenCalledWith(water.parts);
        expect(scene.counters[0].stop).toHaveBeenCalledTimes(1);
        expect(art.x).toBe(670);
        expect(body.x).toBe(670);
        expect(art.clearTint).toHaveBeenCalled();
        expect(effects.recoils.size).toBe(0);
    });

    it('clear with nothing alive does nothing', () =>
    {
        const scene = createScene();

        expect(() => new HitEffects(scene, half).clear()).not.toThrow();
        expect(scene.tweens.killTweensOf).not.toHaveBeenCalled();
    });
});
