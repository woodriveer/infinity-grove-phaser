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

        expect(streak).toMatchObject({ key: 'hitfx-slash', x: 670, y: 440, angle: -35, scaleX: 0.3, scaleY: 1, alpha: 1, blend: 'NORMAL' });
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
            targets: scene.images[0], x: 670, y: 440, angle: -35, scaleX: 1.1, scaleY: 1, alpha: 0, duration: 260, delay: 0, ease: 'Cubic.easeOut'
        });
        expect(scene.added[8]).toMatchObject({ targets: scene.images[8], scaleX: 0.3, alpha: 0, duration: 380, delay: 110, ease: 'Sine.easeOut' });
    });

    it('LIGHT draws 6 images with blend ADD; WATER 10 bubbles; NATURE 8 leaves; DARKNESS 7 puffs', () =>
    {
        const expected = { LIGHT: 6, WATER: 10, NATURE: 8, DARKNESS: 7 };

        for (const [ element, count ] of Object.entries(expected))
        {
            const scene = createScene();

            new HitEffects(scene, half).play(element, 670, 440);

            expect(scene.images, element).toHaveLength(count);
            scene.images.forEach((image) =>
            {
                expect(image.name).toBe(`hit-fx:${element}`);
                expect(image.blend).toBe(element === 'LIGHT' ? 'ADD' : 'NORMAL');
            });
        }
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

    it('the tint holds until 80 ms and clears from 80 ms', () =>
    {
        const scene = createScene();
        const art = createArt();

        new HitEffects(scene, half).recoil([ art, createBody() ], 670);
        art.setTint.mockClear();
        art.clearTint.mockClear();

        step(scene.counters[0], 79);

        expect(art.setTint).toHaveBeenLastCalledWith(0xff8080);
        expect(art.clearTint).not.toHaveBeenCalled();

        step(scene.counters[0], 80);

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
