import { expect, test } from './support/coverage';
import { mockBackend } from './support/fakeBackend';
import { activeSceneKeys, fillCredentials, openMainMenu } from './support/game';
import { openLeaderList } from './support/leader';

//  Hit effects (spec hit-effects): every hand click shows the effect of the leader's element where it lands and the monster it hits recoils;
//  the auto click, the team and the skills show nothing. The auto click is switched off while the game loads (chapter 5 opens it). Unless a
//  scenario says `stop: false` the Phaser loop sleeps once the game has loaded: no tween moves, so the pieces of an effect stand at their start
//  values and every click is a call of the scene (hitMonster). `stop: false` keeps the loop awake for a real mouse click and for the scenarios
//  that watch an effect or a recoil run.
const HERO_IDS = [ 'kael', 'lyra', 'orina', 'seraphine', 'vex' ];
const GOLD = '#ffd35c';
const ORANGE = '#ff8a1f';
const ALLY = '#7fd4ff';
//  Phaser.BlendModes.ADD and NORMAL
const ADD = 1;
const NORMAL = 0;
//  The sprites of the effect pieces: the colours of the Effect Table's tint column
const FLAME_TINTS = [ 0xff4500, 0xff8a1f, 0xffd35c ];
const LEAF_TINTS = [ 0x4caf50, 0x8bc34a, 0x2e7d32 ];
const PUFF_TINTS = [ 0x2b2236, 0x8a78a8, 0x6b5a85 ];

//  A monster of the payload: the defense and both legacy columns equal
const monsterOf = (element, defense = 0, critResistance = 0) => ({ element, defense, critResistance });

//  One stage whose phase monsters and miniboss have `health`, the chapter boss 1000
const chapter = (monster, health = 1000, miniboss = monster) => ({
    bossHealth: 1000,
    bossTimeLimitMs: 60_000,
    boss: monster,
    bossDropRuleId: 3,
    stages: [ {
        number: 1, phasesPerStage: 5, monsterHealth: health, minibossHealth: health, minibossTimeLimitMs: 60_000, monster, miniboss, monsterDropRuleId: 1, minibossDropRuleId: 2
    } ]
});

//  A miniboss with two adds (the fixture of minibossAddsTarget.spec.js)
const ADD_MONSTER = { health: 30, defenseBuff: 30 };
const addsChapter = ({ adds = [ ADD_MONSTER, ADD_MONSTER ], defense = 49, minibossHealth = 100, element = 'FIRE', monsterDefense = 0 } = {}) => ({
    bossHealth: 1000, bossTimeLimitMs: 60_000, boss: monsterOf(element, 30, 30), bossDropRuleId: 3,
    stages: [ 1, 2 ].map((number) => ({
        number, phasesPerStage: 5, monsterHealth: 10, minibossHealth, minibossTimeLimitMs: 30_000,
        monster: monsterOf(element, monsterDefense), miniboss: monsterOf(element, defense), monsterDropRuleId: 1, minibossDropRuleId: 2, adds
    }))
});

const scene = (page, read) => page.evaluate(`(${read})(window.__PHASER_GAME__.scene.getScene('ClickerGame'))`);
const health = (page) => scene(page, '(s) => s.monster?.health');
const advance = (page, ms) => page.evaluate((delta) => window.__PHASER_GAME__.scene.getScene('ClickerGame').update(0, delta), ms);
//  The numbers of one colour that are on screen, oldest first
const textsOf = async (page, color) => (await scene(page, `(s) => s.children.list.filter((o) => o.type === "Text" && o.style.color === "${color}").map((o) => o.text)`));

//  Stops and wakes the loop
const freeze = (page) => page.evaluate(() => window.__PHASER_GAME__.loop.sleep());
const wake = (page) => page.evaluate(() => window.__PHASER_GAME__.loop.wake());
//  Records the main monster at the moment each encounter is shown, inside showEncounter: a respawned monster is read from this record, never
//  from the live scene (L-112, TD-012)
const recordShownMonsters = (page) => page.evaluate(() => {
    const game = window.__PHASER_GAME__.scene.getScene('ClickerGame');
    const show = game.showEncounter.bind(game);

    window.__shownMonsters = [];
    game.showEncounter = (encounter) => {
        show(encounter);
        window.__shownMonsters.push(game.monster ? { health: game.monster.health, dead: game.monster.dead } : null);
    };
});
const shownMonsters = (page) => page.evaluate(() => window.__shownMonsters);

//  Records every effect and recoil the scene asks for at the moment it asks (the way recordNumbers wraps showDamage)
const recordEffects = (page) => page.evaluate(() => {
    const effects = window.__PHASER_GAME__.scene.getScene('ClickerGame').hitEffects;
    const play = effects.play.bind(effects);
    const recoil = effects.recoil.bind(effects);

    window.__plays = [];
    window.__recoils = [];
    effects.play = (element, x, y) => {
        const result = play(element, x, y);

        window.__plays.push({ element, x, y, kind: result?.kind ?? null, parts: result?.parts.length ?? 0 });

        return result;
    };
    effects.recoil = (targets, restX) => {
        recoil(targets, restX);
        window.__recoils.push({ restX });
    };
});
const plays = (page) => page.evaluate(() => window.__plays);
const recoils = (page) => page.evaluate(() => window.__recoils);

//  Records `read(scene)` after every frame
const recordX = (page, read) => page.evaluate(`(() => {
    const s = window.__PHASER_GAME__.scene.getScene('ClickerGame');

    window.__xs = [];
    s.events.on('postupdate', () => window.__xs.push((${read})(s)));
})()`);
const xs = (page) => page.evaluate(() => window.__xs);

//  Every piece of every effect on the scene, oldest first
const pieces = (page) => scene(page, '(s) => s.children.list.filter((o) => o.name?.startsWith("hit-fx:")).map((o) => ({ name: o.name, texture: o.texture.key, x: o.x, y: o.y, angle: o.angle, depth: o.depth, alpha: o.alpha, scaleX: o.scaleX, tint: o.isTinted ? o.tintTopLeft : null, blend: o.blendMode }))');
const distance = (p, x, y) => Math.hypot(p.x - x, p.y - y);
//  The recoil of the last hand click, moved about `ms` in at once (the loop sleeps, so nothing else moves it)
const seekRecoil = (page, ms) => scene(page, `(s) => { [ ...s.hitEffects.recoils.values() ].forEach((entry) => entry.tween.seek(${ms}, 16.6, true)); }`);
//  The recoil of the last hand click moved to `ms` (Phaser spends the first step of a seek on the start of the tween, hence the extra 16.6), then
//  the counter, the art and the body as they stand
const recoilAt = (page, ms) => scene(page, `(s) => {
    const entry = [ ...s.hitEffects.recoils.values() ][0];

    entry.tween.seek(${ms} + 16.6, 16.6, true);

    return { counter: entry.tween.getValue(), x: s.monsterArt.x, bodyX: s.monsterBody.x, tinted: s.monsterArt.isTinted };
}`);
//  The curve of the spec (Q6): +10 at 40 ms, -5 at 80, +2 at 120, 0 at 160, straight lines between
const specOffset = (ms) => {
    const points = [ [ 0, 0 ], [ 40, 10 ], [ 80, -5 ], [ 120, 2 ], [ 160, 0 ] ];

    if (ms <= 0 || ms >= 160)
    {
        return 0;
    }

    const next = points.findIndex(([ at ]) => at > ms);
    const [ t0, v0 ] = points[next - 1];
    const [ t1, v1 ] = points[next];

    return v0 + ((v1 - v0) * (ms - t0)) / (t1 - t0);
};

const start = async (page, {
    chapter: campaignChapter = 5, stage = 1, encounter = 'PHASE', completed, cleared = [ 5 ], team, leader = 'kael', stars = {},
    monster = monsterOf('FIRE'), health: monsterHealth = 1000, roll, stop = true, autoClick = false, countRolls = false
} = {}) => {
    const copies = {
        ...Object.fromEntries(HERO_IDS.map((id) => [ `${id}:0`, 1 ])),
        ...Object.fromEntries(Object.entries(stars).map(([ id, count ]) => [ `${id}:${count}`, 1 ]))
    };

    await mockBackend(page, {
        users: { yan: 'secret123' },
        definition: chapter(monster, monsterHealth),
        cards: { yan: { leader, cleared, copies } },
        progress: { yan: { chapter: campaignChapter, stage, encounter, phase: 1, ...(completed && { completed }) } },
        wallets: { yan: 0 },
        team: team ? { yan: team } : {}
    });

    await page.addInitScript(() => localStorage.setItem('infinity-grove.auto-click', 'off'));

    const menu = await openMainMenu(page, roll === undefined ? {} : { random: roll });

    if (countRolls)
    {
        //  The scene reads services.random when it is created, after this
        await page.evaluate(() => {
            const services = window.__PHASER_GAME__.registry.get('services');
            const random = services.random;

            window.__rolls = 0;
            services.random = () => {
                window.__rolls += 1;

                return random();
            };
        });
    }

    await fillCredentials(menu, 'yan', 'secret123');
    await menu.loginButton.click();
    await expect(menu.message).toHaveText('Bem-vindo de volta, yan!');
    await menu.canvas.click();
    await expect.poll(() => activeSceneKeys(page)).toContain('ClickerGame');

    if (stop)
    {
        await freeze(page);
    }

    //  The heroes load in the background; the skill bar of the leader is the sign that they did
    await expect(page.getByTestId('skill-slot-1')).toBeVisible();

    if (stop)
    {
        //  Nothing may hit before the test acts
        await expect.poll(() => health(page)).toBe(monsterHealth);
    }

    if (autoClick)
    {
        await scene(page, '(s) => s.switchAutoClick(true)');
    }
};

//  Logs in at chapter 11 stage 1 MINIBOSS with two adds, Kael as leader (the startAdds of minibossAddsTarget.spec.js)
const startAdds = async (page, { definition = addsChapter(), stop = true } = {}) => {
    const copies = Object.fromEntries(HERO_IDS.map((id) => [ `${id}:0`, 1 ]));

    await mockBackend(page, {
        users: { yan: 'secret123' },
        definition,
        cards: { yan: { leader: 'kael', cleared: [ 5 ], copies } },
        progress: { yan: { phase: 1, chapter: 11, stage: 1, encounter: 'MINIBOSS' } },
        team: {}
    });

    await page.addInitScript(() => localStorage.setItem('infinity-grove.auto-click', 'off'));

    const menu = await openMainMenu(page);

    await fillCredentials(menu, 'yan', 'secret123');
    await menu.loginButton.click();
    await expect(menu.message).toHaveText('Bem-vindo de volta, yan!');
    await menu.canvas.click();
    await expect.poll(() => activeSceneKeys(page)).toContain('ClickerGame');
    await expect(page.getByTestId('skill-slot-1')).toBeVisible();
    await expect.poll(() => scene(page, '(s) => s.monster?.health ?? 0')).toBeGreaterThan(0);

    if (stop)
    {
        await freeze(page);
    }
};

const useSkill = (page, slot) => page.evaluate((number) => window.__PHASER_GAME__.scene.getScene('ClickerGame').useSkill(number), slot);
const strike = (page) => page.evaluate(() => window.__PHASER_GAME__.scene.getScene('ClickerGame').strike(670));
const hitAt = (page, x, y) => page.evaluate(([ px, py ]) => window.__PHASER_GAME__.scene.getScene('ClickerGame').hitMonster({ x: px, y: py }), [ x, y ]);

//  A real mouse click at scene px
const clickAt = async (page, x, y) => {
    const box = await page.locator('canvas').boundingBox();

    await page.mouse.click(box.x + (x * box.width) / 1024, box.y + (y * box.height) / 768);
};

const LYRA_IN_SLOT_1 = { boughtSlots: 1, allies: [ 'lyra', null, null, null ] };

const prologue = '(s) => s.storyScenes.find((x) => x.id === "prologue")';

test.describe('The effect of the leader element (HFX-01)', () => {
    test('a real mouse click at (700, 420) plays the FIRE effect there', async ({ page }) => {
        await start(page, { stop: false });
        await recordEffects(page);

        await clickAt(page, 700, 420);

        await expect.poll(async () => (await plays(page)).length).toBe(1);

        const [ played ] = await plays(page);

        expect(played.element).toBe('FIRE');
        expect(Math.abs(played.x - 700)).toBeLessThanOrEqual(1);
        expect(Math.abs(played.y - 420)).toBeLessThanOrEqual(1);
        expect(played.parts).toBe(9);
    });

    test('Kael: 9 pieces hit-fx:FIRE, the streak at the click, angle -35', async ({ page }) => {
        await start(page);
        await recordEffects(page);

        await hitAt(page, 670, 440);

        const all = await pieces(page);
        const streaks = all.filter(({ texture }) => texture === 'hitfx-slash');
        const flames = all.filter(({ texture }) => texture === 'hitfx-flame');

        expect((await plays(page)).map(({ kind }) => kind)).toEqual([ 'slash' ]);
        expect(all).toHaveLength(9);
        expect(all.every(({ name, depth }) => name === 'hit-fx:FIRE' && depth === 0.95)).toBe(true);
        expect(streaks).toHaveLength(1);
        expect(streaks[0].x).toBeCloseTo(670, 3);
        expect(streaks[0].y).toBeCloseTo(440, 3);
        expect(streaks[0].angle).toBeCloseTo(-35, 3);
        expect(flames).toHaveLength(8);
        expect(flames.every((flame) => distance(flame, 670, 440) <= 65)).toBe(true);
        //  The flames are tinted by their index modulo 3
        expect(flames.map(({ tint }) => tint)).toEqual([ 0, 1, 2, 3, 4, 5, 6, 7 ].map((i) => FLAME_TINTS[i % 3]));
    });

    test('Orina: 10 bubbles hit-fx:WATER within 30 px', async ({ page }) => {
        await start(page, { leader: 'orina' });
        await recordEffects(page);

        await hitAt(page, 670, 440);

        const all = await pieces(page);

        expect((await plays(page)).map(({ kind }) => kind)).toEqual([ 'bubbles' ]);
        expect(all).toHaveLength(10);
        expect(all.every(({ name, texture }) => name === 'hit-fx:WATER' && texture === 'hitfx-bubble')).toBe(true);
        expect(all.every((bubble) => distance(bubble, 670, 440) <= 30)).toBe(true);
    });

    test('Lyra: 8 leaves hit-fx:NATURE above the click', async ({ page }) => {
        await start(page, { leader: 'lyra' });
        await recordEffects(page);

        await hitAt(page, 670, 440);

        const all = await pieces(page);

        expect((await plays(page)).map(({ kind }) => kind)).toEqual([ 'leaves' ]);
        expect(all).toHaveLength(8);
        expect(all.every(({ name, texture }) => name === 'hit-fx:NATURE' && texture === 'hitfx-leaf')).toBe(true);
        expect(all.every(({ x, y }) => x >= 620 && x <= 720 && y >= 400 && y <= 430)).toBe(true);
        expect(all.map(({ tint }) => tint)).toEqual([ 0, 1, 2, 3, 4, 5, 6, 7 ].map((i) => LEAF_TINTS[i % 3]));
    });

    test('Seraphine: a burst (ADD) and 5 sparkles (NORMAL) hit-fx:LIGHT', async ({ page }) => {
        await start(page, { leader: 'seraphine' });
        await recordEffects(page);

        await hitAt(page, 670, 440);

        const all = await pieces(page);
        const bursts = all.filter(({ texture }) => texture === 'hitfx-flash');
        const sparks = all.filter(({ texture }) => texture === 'hitfx-spark');

        expect((await plays(page)).map(({ kind }) => kind)).toEqual([ 'flashes' ]);
        expect(all).toHaveLength(6);
        expect(all.every(({ name }) => name === 'hit-fx:LIGHT')).toBe(true);
        expect(bursts).toHaveLength(1);
        expect(bursts[0].blend).toBe(ADD);
        expect(bursts[0].x).toBeCloseTo(670, 3);
        expect(bursts[0].y).toBeCloseTo(440, 3);
        expect(sparks).toHaveLength(5);
        //  The sparkles are drawn with normal blend so they read on a light background (spec Q17)
        expect(sparks.every(({ blend }) => blend === NORMAL)).toBe(true);
        expect(sparks.every((spark) => distance(spark, 670, 440) >= 20 && distance(spark, 670, 440) <= 55)).toBe(true);
    });

    test('Vex: 7 puffs hit-fx:DARKNESS within 20 px', async ({ page }) => {
        await start(page, { leader: 'vex' });
        await recordEffects(page);

        await hitAt(page, 670, 440);

        const all = await pieces(page);

        expect((await plays(page)).map(({ kind }) => kind)).toEqual([ 'smoke' ]);
        expect(all).toHaveLength(7);
        expect(all.every(({ name, texture }) => name === 'hit-fx:DARKNESS' && texture === 'hitfx-smoke')).toBe(true);
        expect(all.every((puff) => distance(puff, 670, 440) <= 20)).toBe(true);
        expect(all.map(({ tint }) => tint)).toEqual([ 0, 1, 2, 3, 4, 5, 6 ].map((i) => PUFF_TINTS[i % 3]));
    });

    test('a click on no monster plays at the art\'s visual centre (670, 489)', async ({ page }) => {
        await start(page);

        //  The monster stands with its art, whose centre is below the centre of its box
        expect(await scene(page, '(s) => s.monsterArt.texture.key')).toBe('monster_a1-fire-monster');

        await hitAt(page, 100, 100);

        const streaks = (await pieces(page)).filter(({ texture }) => texture === 'hitfx-slash');

        expect(streaks).toHaveLength(1);
        expect(streaks[0].x).toBeCloseTo(670, 3);
        expect(streaks[0].y).toBe(489);
    });

    test('a click on no monster without art plays at the box centre (670, 440)', async ({ page }) => {
        //  Chapter 6 has no art: the placeholder body is what the player sees
        await start(page, { chapter: 6 });

        expect(await scene(page, '(s) => s.monsterArt.alpha')).toBe(0);
        expect(await scene(page, '(s) => s.monsterBody.alpha')).toBe(1);

        await hitAt(page, 100, 100);

        const streaks = (await pieces(page)).filter(({ texture }) => texture === 'hitfx-slash');

        expect(streaks).toHaveLength(1);
        expect(streaks[0].x).toBeCloseTo(670, 3);
        expect(streaks[0].y).toBe(440);
    });

    test('a leader change between two clicks changes the effect', async ({ page }) => {
        await start(page, { stop: false });
        await recordEffects(page);

        await hitAt(page, 670, 440);
        await openLeaderList(page);
        await page.getByTestId('leader-entry-vex').click();
        await expect.poll(() => scene(page, '(s) => s.heroes.leaderId()')).toBe('vex');
        await page.getByTestId('hero-close').click();
        await expect(page.getByTestId('team-screen')).toBeHidden();
        await hitAt(page, 670, 440);

        expect((await plays(page)).map(({ element }) => element)).toEqual([ 'FIRE', 'DARKNESS' ]);
    });

    test('a hand click in a farm fight plays the effect and the recoil as in the campaign', async ({ page }) => {
        await start(page, { completed: true, encounter: 'CHAPTER_BOSS', stop: false });
        await page.getByTestId('hud-farm').click();
        await page.getByTestId('farm-entry-miniboss-1').click();
        await expect(page.locator('.stage-hud')).toHaveText('Rever chefe: Miniboss 1');
        await freeze(page);
        await recordEffects(page);

        await hitAt(page, 700, 420);

        const played = await plays(page);

        expect(played).toHaveLength(1);
        expect(played[0]).toMatchObject({ element: 'FIRE', x: 700, y: 420, parts: 9 });
        expect(await recoils(page)).toEqual([ { restX: 670 } ]);
        expect(await pieces(page)).toHaveLength(9);
    });

    test('Lyra\'s double click shows one effect and one recoil', async ({ page }) => {
        await start(page, { leader: 'lyra', roll: 0 });
        await recordEffects(page);

        await hitAt(page, 670, 440);

        //  Two critical hits: NATURE against the FIRE monster deals x0.3, so 1 x 0.3 x 2 = 0.6 each
        expect(await textsOf(page, ORANGE)).toEqual([ '0.6', '0.6' ]);
        expect(await health(page)).toBeCloseTo(998.8, 5);

        const all = await pieces(page);

        expect(all).toHaveLength(8);
        expect(all.every(({ name }) => name === 'hit-fx:NATURE')).toBe(true);
        expect(await plays(page)).toHaveLength(1);
        expect(await recoils(page)).toHaveLength(1);
    });

    test('an effect is gone within its lifetime', async ({ page }) => {
        //  Lyra's leaves live the longest: 790 ms
        await start(page, { leader: 'lyra', stop: false });
        await recordEffects(page);

        await clickAt(page, 670, 440);

        await expect.poll(async () => (await plays(page)).length).toBe(1);
        expect((await plays(page))[0].parts).toBe(8);
        await expect.poll(async () => (await pieces(page)).length, { timeout: 2000 }).toBe(0);
    });
});

test.describe('The recoil (HFX-02)', () => {
    test('the art recoils right and stops at exactly 670; the bar does not move', async ({ page }) => {
        await start(page, { stop: false });
        await recordX(page, '(s) => ({ art: s.monsterArt.x, bar: s.monsterParts[1].x })');

        await clickAt(page, 670, 440);
        await page.waitForTimeout(400);

        const seen = await xs(page);
        const arts = seen.map(({ art }) => art);

        expect(Math.max(...arts)).toBeGreaterThan(670);
        expect(Math.max(...arts)).toBeLessThanOrEqual(680);
        expect(Math.min(...arts)).toBeGreaterThanOrEqual(665);
        expect(arts.at(-1)).toBe(670);
        expect(seen.every(({ bar }) => bar === 550)).toBe(true);
    });

    test('the art and the body follow the curve of the spec: +10 at 40 ms, -5 at 80, +2 at 120, tinted before 50', async ({ page }) => {
        await start(page);

        for (const ms of [ 20, 40, 60, 80, 100, 120, 140 ])
        {
            await hitAt(page, 670, 440);

            const at = await recoilAt(page, ms);

            expect(Math.abs(at.counter - ms)).toBeLessThanOrEqual(1);
            expect(at.x).toBeCloseTo(670 + specOffset(at.counter), 3);
            expect(at.bodyX).toBe(at.x);
            expect(at.tinted).toBe(at.counter < 50);
        }
    });

    test('the art is tinted #ff8080 at the click and not after the recoil', async ({ page }) => {
        await start(page);

        await hitAt(page, 670, 440);

        expect(await scene(page, '(s) => s.monsterArt.isTinted')).toBe(true);
        expect(await scene(page, '(s) => s.monsterArt.tintTopLeft')).toBe(0xff8080);

        await wake(page);
        await page.waitForTimeout(400);

        expect(await scene(page, '(s) => s.monsterArt.isTinted')).toBe(false);
        expect(await scene(page, '(s) => s.monsterArt.x')).toBe(670);
    });

    test('an add recoils from 480 and the main art stays at 670', async ({ page }) => {
        await startAdds(page, { stop: false });
        await recordX(page, '(s) => ({ add: s.addParts.get(1)?.body.x, art: s.monsterArt.x })');

        await clickAt(page, 470, 350);
        await page.waitForTimeout(400);

        const seen = await xs(page);
        const adds = seen.map(({ add }) => add);

        expect(adds.every((x) => x !== undefined)).toBe(true);
        expect(Math.max(...adds)).toBeGreaterThan(480);
        expect(Math.max(...adds)).toBeLessThanOrEqual(490);
        expect(adds.at(-1)).toBe(480);
        expect(seen.every(({ art }) => art === 670)).toBe(true);
    });

    test('two clicks 20 ms apart never push the art past 680 or 665', async ({ page }) => {
        await start(page, { stop: false });
        await recordX(page, '(s) => s.monsterArt.x');

        await hitAt(page, 670, 440);
        await page.waitForTimeout(20);
        await hitAt(page, 670, 440);
        await page.waitForTimeout(400);

        const arts = await xs(page);

        expect(Math.max(...arts)).toBeLessThanOrEqual(680);
        expect(Math.min(...arts)).toBeGreaterThanOrEqual(665);
        expect(arts.at(-1)).toBe(670);
    });

    test('a killing click: the fade ends and the next monster stands at 670 with no effect', async ({ page }) => {
        await start(page, { health: 1, stop: false });
        await recordShownMonsters(page);
        await recordEffects(page);

        await clickAt(page, 670, 440);

        await expect.poll(async () => (await plays(page)).length).toBe(1);
        await expect.poll(() => shownMonsters(page), { timeout: 5000 }).toEqual([ { health: 1, dead: false } ]);
        expect(await scene(page, '(s) => s.monsterArt.x')).toBe(670);
        expect(await scene(page, '(s) => s.monsterArt.alpha')).toBe(1);
        expect(await pieces(page)).toEqual([]);
    });
});

test.describe('Only hand clicks (HFX-03)', () => {
    test('the auto click plays nothing', async ({ page }) => {
        await start(page, { autoClick: true });
        await recordEffects(page);

        await advance(page, 500);

        expect(await health(page)).toBe(999);
        expect(await plays(page)).toEqual([]);
        expect(await recoils(page)).toEqual([]);
        expect(await pieces(page)).toEqual([]);
        expect(await scene(page, '(s) => s.monsterArt.x')).toBe(670);
    });

    test('the team strike adds no effect', async ({ page }) => {
        await start(page, { team: LYRA_IN_SLOT_1 });
        await recordEffects(page);

        await hitAt(page, 670, 440);

        expect(await textsOf(page, GOLD)).toEqual([ '1' ]);
        expect(await textsOf(page, ALLY)).toEqual([ '2' ]);

        const played = await plays(page);

        expect(played).toHaveLength(1);
        expect(played[0].element).toBe('FIRE');
        expect(await pieces(page)).toHaveLength(9);
    });

    test('a skill adds no effect', async ({ page }) => {
        await start(page, { stars: { kael: 1 }, team: LYRA_IN_SLOT_1 });
        await recordEffects(page);

        await useSkill(page, 1);

        expect(await health(page)).toBeLessThan(1000);
        expect(await plays(page)).toEqual([]);
        expect(await recoils(page)).toEqual([]);
        expect(await pieces(page)).toEqual([]);
    });

    test('a damage-over-time tick adds no effect', async ({ page }) => {
        await start(page, { leader: 'orina', stars: { orina: 3 }, monster: monsterOf('WATER'), team: LYRA_IN_SLOT_1 });
        await recordEffects(page);

        await useSkill(page, 2);
        await advance(page, 3_000);

        expect(await health(page)).toBeLessThan(1000);
        expect(await plays(page)).toEqual([]);
        expect(await recoils(page)).toEqual([]);
        expect(await pieces(page)).toEqual([]);
    });

    test('a click with the pause menu open plays nothing', async ({ page }) => {
        await start(page);
        await scene(page, '(s) => s.pauseFight()');
        await recordEffects(page);

        await hitAt(page, 670, 440);

        expect(await plays(page)).toEqual([]);
        expect(await recoils(page)).toEqual([]);
        expect(await pieces(page)).toEqual([]);
    });

    test('a click with a story scene open plays nothing', async ({ page }) => {
        await start(page);
        //  Not awaited: the promise ends when the scene closes
        await scene(page, `(s) => { s.playStory((${prologue})(s)); }`);
        await recordEffects(page);

        await hitAt(page, 670, 440);

        expect(await plays(page)).toEqual([]);
        expect(await recoils(page)).toEqual([]);
        expect(await pieces(page)).toEqual([]);
    });

    test('a click with a hero screen open plays nothing', async ({ page }) => {
        await start(page);
        await page.getByTestId('hud-team').click();
        await expect(page.getByTestId('team-screen')).toBeVisible();
        await recordEffects(page);

        await hitAt(page, 670, 440);

        expect(await plays(page)).toEqual([]);
        expect(await recoils(page)).toEqual([]);
        expect(await pieces(page)).toEqual([]);
    });

    test('a click on a dead monster plays nothing', async ({ page }) => {
        await start(page, { health: 1 });

        //  The kill goes through the scene's strike, which has no effect
        await strike(page);

        expect(await scene(page, '(s) => s.monster.dead')).toBe(true);

        await recordEffects(page);
        await hitAt(page, 670, 440);

        expect(await plays(page)).toEqual([]);
        expect(await recoils(page)).toEqual([]);
        expect(await pieces(page)).toEqual([]);
    });
});

test.describe('Light and tidy (HFX-04)', () => {
    test('seven clicks keep six effects: 54 pieces', async ({ page }) => {
        await start(page);

        for (let click = 0; click < 7; click++)
        {
            await hitAt(page, 670, 440);
        }

        expect(await pieces(page)).toHaveLength(54);
        expect(await scene(page, '(s) => s.hitEffects.live.length')).toBe(6);
    });

    test('the pause menu holds the effect; it ends after resume', async ({ page }) => {
        await start(page, { stop: false });

        await scene(page, '(s) => { s.hitMonster({ x: 670, y: 440 }); s.pauseFight(); }');

        const held = await pieces(page);

        expect(held).toHaveLength(9);

        await page.waitForTimeout(600);

        expect(await pieces(page)).toEqual(held);

        await scene(page, '(s) => s.resumeFight()');

        await expect.poll(async () => (await pieces(page)).length, { timeout: 3000 }).toBe(0);
    });

    test('a story scene holds the effect; it ends after the scene closes', async ({ page }) => {
        await start(page, { leader: 'lyra', stop: false });

        await scene(page, `(s) => { s.hitMonster({ x: 670, y: 440 }); s.playStory((${prologue})(s)); }`);

        const held = await pieces(page);

        expect(held).toHaveLength(8);

        await page.waitForTimeout(600);

        expect(await pieces(page)).toEqual(held);

        await page.getByTestId('story-skip').click();

        await expect.poll(async () => (await pieces(page)).length, { timeout: 3000 }).toBe(0);
    });

    test('a new encounter clears the effects and the recoil', async ({ page }) => {
        await start(page);

        await hitAt(page, 670, 440);
        await seekRecoil(page, 40);

        //  The recoil is about 40 ms in: the art stands right of 670 and is tinted
        expect(await scene(page, '(s) => s.monsterArt.x')).toBeGreaterThan(670);
        expect(await scene(page, '(s) => s.monsterArt.isTinted')).toBe(true);

        await scene(page, '(s) => s.showEncounter(s.session.encounter())');

        expect(await pieces(page)).toEqual([]);
        expect(await scene(page, '(s) => s.monsterArt.x')).toBe(670);
        expect(await scene(page, '(s) => s.monsterArt.isTinted')).toBe(false);
    });

    test('a boss timeout clears the effects', async ({ page }) => {
        await start(page, { encounter: 'MINIBOSS' });

        await hitAt(page, 670, 440);
        await seekRecoil(page, 40);

        expect(await scene(page, '(s) => s.monsterArt.x')).toBeGreaterThan(670);

        await scene(page, '(s) => s.bossTimedOut()');

        expect(await pieces(page)).toEqual([]);
        expect(await scene(page, '(s) => s.monsterArt.x')).toBe(670);
    });

    test('the chapter end clears the effects', async ({ page }) => {
        await start(page);

        await hitAt(page, 670, 440);

        expect(await pieces(page)).toHaveLength(9);

        await scene(page, '(s) => s.showEncounter(null)');

        expect(await pieces(page)).toEqual([]);
    });

    test('the 7 textures are baked and no particle emitter exists', async ({ page }) => {
        await start(page);

        await hitAt(page, 670, 440);

        for (const key of [ 'hitfx-slash', 'hitfx-flame', 'hitfx-bubble', 'hitfx-leaf', 'hitfx-flash', 'hitfx-spark', 'hitfx-smoke' ])
        {
            expect(await scene(page, `(s) => s.textures.exists("${key}")`)).toBe(true);
        }

        expect(await scene(page, '(s) => s.children.list.some((o) => o.type === "ParticleEmitter")')).toBe(false);
    });

    test('the effects never draw from the combat roll', async ({ page }) => {
        await start(page, { countRolls: true });

        const rolls = () => page.evaluate(() => window.__rolls);
        const beforeHand = await rolls();

        await hitAt(page, 670, 440);

        const hand = (await rolls()) - beforeHand;

        await scene(page, '(s) => s.switchAutoClick(true)');

        const beforeAuto = await rolls();

        //  Exactly one auto click lands in 500 ms
        await advance(page, 500);

        const auto = (await rolls()) - beforeAuto;

        expect(hand).toBeGreaterThan(0);
        expect(hand).toBe(auto);
    });
});
