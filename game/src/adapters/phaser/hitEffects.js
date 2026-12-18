//  The hit effects of hand clicks and the recoil of the monster hit (spec hit-effects). Every piece is an image of a texture baked once
//  per game, moved by exactly one tween, so the pause menu and the story scenes (tweens.paused) hold it. No particle emitter.
import {
    HIT_EFFECT_DEPTH, HIT_TEXTURES, MAX_LIVE_HIT_EFFECTS, RECOIL,
    hitEffectKindOf, hitEffectPieces, recoilOffsetAt, recoilTinted
} from '../../domain/combat/hitEffects';

//  How each texture of HIT_TEXTURES is drawn, in the box of its own size
const DRAW = {
    'hitfx-slash': (graphics) =>
    {
        graphics.fillStyle(0xff8a1f, 1);
        graphics.fillPoints([ { x: 0, y: 12 }, { x: 80, y: 0 }, { x: 160, y: 12 }, { x: 80, y: 24 } ], true);
        graphics.fillStyle(0xfff4d6, 1);
        graphics.fillPoints([ { x: 10, y: 12 }, { x: 80, y: 6 }, { x: 150, y: 12 }, { x: 80, y: 18 } ], true);
    },
    'hitfx-flame': (graphics) =>
    {
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(9, 15, 9);
        graphics.fillTriangle(0, 15, 18, 15, 9, 0);
    },
    'hitfx-bubble': (graphics) =>
    {
        graphics.fillStyle(0x4fb3ff, 0.5);
        graphics.fillCircle(12, 12, 11);
        graphics.lineStyle(2, 0xe6f7ff, 1);
        graphics.strokeCircle(12, 12, 11);
        graphics.fillStyle(0xffffff, 0.9);
        graphics.fillCircle(8, 8, 3);
    },
    'hitfx-leaf': (graphics) =>
    {
        graphics.fillStyle(0xffffff, 1);
        graphics.fillEllipse(9, 5, 18, 10);
        graphics.lineStyle(1, 0x1b5e20, 1);
        graphics.lineBetween(1, 5, 17, 5);
    },
    'hitfx-flash': (graphics) =>
    {
        graphics.fillStyle(0xfff3b0, 0.3);
        graphics.fillCircle(32, 32, 32);
        graphics.fillStyle(0xfff3b0, 0.55);
        graphics.fillCircle(32, 32, 24);
        graphics.fillStyle(0xffffff, 0.85);
        graphics.fillCircle(32, 32, 16);
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(32, 32, 10);
    },
    'hitfx-spark': (graphics) =>
    {
        const points = [
            { x: 16, y: 2 }, { x: 19.5, y: 12.5 }, { x: 30, y: 16 }, { x: 19.5, y: 19.5 },
            { x: 16, y: 30 }, { x: 12.5, y: 19.5 }, { x: 2, y: 16 }, { x: 12.5, y: 12.5 }
        ];

        graphics.fillStyle(0xfff7c2, 1);
        graphics.fillPoints(points, true);
        graphics.lineStyle(2, 0xf2b705, 1);
        graphics.strokePoints(points, true);
    },
    'hitfx-smoke': (graphics) =>
    {
        //  A soft puff: a rim of alpha 0.35, then 5 rings of 0.12 that stack to 0.657 at the centre, no hard dark core (spec hit-effects Q19, revision 3)
        graphics.fillStyle(0xffffff, 0.35);
        graphics.fillCircle(28, 28, 28);

        for (const radius of [ 24, 20, 16, 12, 8 ])
        {
            graphics.fillStyle(0xffffff, 0.12);
            graphics.fillCircle(28, 28, radius);
        }
    }
};

export class HitEffects
{
    constructor (scene, random = Math.random)
    {
        this.scene = scene;
        this.random = random;
        this.live = [];                //  the effects alive, oldest first
        this.recoils = new Map();      //  key: the first target of a recoil; value: { tween, targets, restX }
    }

    //  Draws each missing texture of HIT_TEXTURES once per game
    bake ()
    {
        for (const [ key, { width, height } ] of Object.entries(HIT_TEXTURES))
        {
            if (this.scene.textures.exists(key))
            {
                continue;
            }

            const graphics = this.scene.make.graphics({ add: false });

            DRAW[key](graphics);
            graphics.generateTexture(key, width, height);
            graphics.destroy();
        }
    }

    //  Draws the effect of `element` centred on (x, y); null (and nothing drawn) for an element without one
    play (element, x, y)
    {
        const kind = hitEffectKindOf(element);

        if (!kind)
        {
            return null;
        }

        this.bake();

        while (this.live.length >= MAX_LIVE_HIT_EFFECTS)
        {
            this.destroy(this.live.shift());
        }

        const effect = { element, kind, x, y, parts: [] };
        const pieces = hitEffectPieces(element, { x, y }, this.random);
        let remaining = pieces.length;

        for (const p of pieces)
        {
            const image = this.scene.add.image(p.x, p.y, p.texture)
                .setName(`hit-fx:${element}`)
                .setDepth(HIT_EFFECT_DEPTH)
                .setAngle(p.angle)
                .setScale(p.scaleX, p.scaleY)
                .setAlpha(p.alpha)
                .setBlendMode(p.blend);

            if (p.tint !== null)
            {
                image.setTint(p.tint);
            }

            effect.parts.push(image);
            this.scene.tweens.add({
                targets: image,
                ...p.to,
                //  A piece with its own alpha ease keeps its alpha late inside the same one tween (spec hit-effects Effect Table, revision 2)
                alpha: p.alphaEase === null ? p.to.alpha : { value: p.to.alpha, ease: p.alphaEase },
                duration: p.duration,
                delay: p.delay,
                ease: p.ease,
                onComplete: () =>
                {
                    image.destroy();
                    remaining -= 1;

                    if (remaining === 0)
                    {
                        this.live = this.live.filter((alive) => alive !== effect);
                    }
                }
            });
        }

        this.live.push(effect);

        return effect;
    }

    //  Knocks `targets` back and forth on x around `restX` for RECOIL.durationMs and tints the ones that can be tinted.
    //  A recoil running on the same monster restarts from 0. It runs on its own counter tween and never touches the tweens of
    //  the targets (the death fade of the monster must keep its onComplete).
    recoil (targets, restX)
    {
        const key = targets[0];
        const running = this.recoils.get(key);

        if (running)
        {
            running.tween.stop();
            this.settle(running);
            this.recoils.delete(key);
        }

        const entry = { tween: null, targets, restX };

        this.apply(entry, 0);

        entry.tween = this.scene.tweens.addCounter({
            from: 0,
            to: RECOIL.durationMs,
            duration: RECOIL.durationMs,
            onUpdate: (tween) => this.apply(entry, tween.getValue()),
            onComplete: () =>
            {
                this.settle(entry);

                if (this.recoils.get(key) === entry)
                {
                    this.recoils.delete(key);
                }
            }
        });
        this.recoils.set(key, entry);
    }

    //  Destroys every live effect at once and puts every recoiling body back at its rest x
    clear ()
    {
        for (const effect of this.live)
        {
            this.destroy(effect);
        }

        this.live = [];

        for (const entry of this.recoils.values())
        {
            entry.tween.stop();
            this.settle(entry);
        }

        this.recoils.clear();
    }

    //  The offset and the tint of the recoil `ms` after it started, on the targets that still exist
    apply (entry, ms)
    {
        for (const target of entry.targets)
        {
            if (!target.scene)
            {
                continue;
            }

            target.x = entry.restX + recoilOffsetAt(ms);

            if (typeof target.setTint === 'function')
            {
                if (recoilTinted(ms))
                {
                    target.setTint(RECOIL.tint);
                }
                else
                {
                    target.clearTint();
                }
            }
        }
    }

    //  The targets of a recoil stand at their rest x with no tint
    settle (entry)
    {
        for (const target of entry.targets)
        {
            if (!target.scene)
            {
                continue;
            }

            target.x = entry.restX;

            if (typeof target.clearTint === 'function')
            {
                target.clearTint();
            }
        }
    }

    //  Destroys the pieces of an effect and kills their tweens (the only tweens this class kills)
    destroy (effect)
    {
        this.scene.tweens.killTweensOf(effect.parts);

        for (const part of effect.parts)
        {
            if (part.scene)
            {
                part.destroy();
            }
        }
    }
}
