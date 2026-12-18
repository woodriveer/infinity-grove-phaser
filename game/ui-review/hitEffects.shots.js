import { expect, test } from '@playwright/test';
import { join } from 'node:path';
import { mockBackend } from '../e2e/support/fakeBackend';
import { activeSceneKeys, fillCredentials, openMainMenu } from '../e2e/support/game';
import { shot } from './support/shots';

//  Screenshots of the hit effects (.specs/features/hit-effects/ui-review/): the five elements, the recoil, rapid clicking, a critical number,
//  an add and a monster without art. Every shot puts the loop to sleep, makes the hand clicks through the scene, draws frames by hand until the
//  instant of the shot and shoots, so the effect stands still in the picture.
const HERO_IDS = [ 'kael', 'lyra', 'orina', 'seraphine', 'vex' ];
const monsterOf = (element, defense = 0) => ({ element, defense, critResistance: defense });

const chapter = (monster, health = 1000, miniboss = monster, adds) => ({
    bossHealth: 1000, bossTimeLimitMs: 60_000, boss: monster, bossDropRuleId: 3,
    stages: [ 1, 2 ].map((number) => ({
        number, phasesPerStage: 5, monsterHealth: health, minibossHealth: health, minibossTimeLimitMs: 60_000, monster, miniboss,
        monsterDropRuleId: 1, minibossDropRuleId: 2, ...(adds && { adds })
    }))
});

const scene = (page, read) => page.evaluate(`(${read})(window.__PHASER_GAME__.scene.getScene('ClickerGame'))`);

const start = async (page, { leader = 'kael', progress = { chapter: 5, stage: 1, encounter: 'PHASE' }, definition = chapter(monsterOf('FIRE')), roll = 0.99 } = {}) => {
        const copies = Object.fromEntries(HERO_IDS.map((id) => [ `${id}:0`, 1 ]));

    await mockBackend(page, {
        users: { yan: 'secret123' }, definition, cards: { yan: { leader, cleared: [ 5 ], copies } },
        progress: { yan: { phase: 1, ...progress } }, wallets: { yan: 0 }, team: {}
    });
    await page.addInitScript(() => localStorage.setItem('infinity-grove.auto-click', 'off'));

    const menu = await openMainMenu(page, { random: roll });

    await fillCredentials(menu, 'yan', 'secret123');
    await menu.loginButton.click();
    await expect(menu.message).toHaveText('Bem-vindo de volta, yan!');
    await menu.canvas.click();
    await expect.poll(() => activeSceneKeys(page)).toContain('ClickerGame');
    await expect(page.getByTestId('skill-slot-1')).toBeVisible();
    await expect.poll(() => scene(page, '(s) => s.monster?.health ?? 0')).toBeGreaterThan(0);
    await page.waitForTimeout(800);
    await page.evaluate(() => window.__PHASER_GAME__.loop.sleep());
};

//  Hand clicks at each point (the loop stays asleep), then frames drawn by hand with game.step. The Phaser tween manager reads Date.now, not the
//  delta of a frame, so Date.now is replaced by a clock that moves 16.6 ms per frame: the tweens stand exactly `ms` after the last click.
//  (Tween.seek of this Phaser build throws the pieces far off their path, so it is not used.)
const hitAndStep = (page, points, ms) => page.evaluate(([ clicks, at ]) => {
    const game = window.__PHASER_GAME__;
    const s = game.scene.getScene('ClickerGame');
    const realNow = Date.now;
    //  Start the clock where the tween manager stopped, or its first frame would swallow the time the loop slept
    let clock = s.tweens.prevTime;
    let now = performance.now();

    Date.now = () => clock;
    clicks.forEach(([ x, y ]) => s.hitMonster({ x, y }));
    //  The first frame only starts the tweens
    game.step(now, 0);

    for (let left = at; left > 0; left -= 16.6)
    {
        const delta = Math.min(16.6, left);

        clock += delta;
        now += delta;
        game.step(now, delta);
    }

    Date.now = realNow;

    return { artX: s.monsterArt.x, tinted: s.monsterArt.isTinted, pieces: s.children.list.filter((o) => o.name?.startsWith('hit-fx:')).length };
}, [ points, ms ]);

//  The 320 x 240 pixels around the monster, for a close look (saved next to the full shot)
const crop = (page, testInfo, name) => page.screenshot({
    path: join(testInfo.config.rootDir, '..', '..', '.specs', 'features', 'hit-effects', 'ui-review', `${name}-${testInfo.project.name}.png`),
    clip: { x: 630, y: 330, width: 320, height: 240 }, animations: 'disabled'
});

const CASES = [
    [ '01-fire-slash', { leader: 'kael' }, [ [ 670, 489 ] ], 100 ],
    [ '02-water-bubbles', { leader: 'orina' }, [ [ 670, 489 ] ], 200 ],
    [ '03-nature-leaves', { leader: 'lyra' }, [ [ 670, 489 ] ], 300 ],
    [ '04-light-flashes', { leader: 'seraphine' }, [ [ 670, 489 ] ], 100 ],
    [ '05-darkness-smoke', { leader: 'vex' }, [ [ 670, 489 ] ], 250 ]
];

for (const [ name, options, points, ms ] of CASES)
{
    test(name, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'desktop', 'PC only');
        await start(page, options);
        await hitAndStep(page, points, ms);
        await shot(page, testInfo, name);
        await crop(page, testInfo, `${name}-crop`);
    });
}

test('01c-fire-slash-start', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'PC only');
    await start(page);
    await hitAndStep(page, [ [ 670, 489 ] ], 30);
    await crop(page, testInfo, '01c-fire-slash-start-crop');
});

test('01d-fire-slash-fade', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'PC only');
    await start(page);
    await hitAndStep(page, [ [ 670, 489 ] ], 200);
    await crop(page, testInfo, '01d-fire-slash-fade-crop');
});

test('06b-recoil-tint-end', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'PC only');
    await start(page);
    console.log('tint-end', await hitAndStep(page, [ [ 670, 489 ] ], 60));
    await shot(page, testInfo, '06b-recoil-tint-end');
});

test('11-click-beside', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'PC only');
    await start(page);
    await hitAndStep(page, [ [ 100, 100 ] ], 100);
    await shot(page, testInfo, '11-click-beside');
    await crop(page, testInfo, '11-click-beside-crop');
});

test('06-recoil-peak', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'PC only');
    await start(page);
    console.log('recoil', await hitAndStep(page, [ [ 670, 489 ] ], 40));
    await shot(page, testInfo, '06-recoil-peak');
});

test('07-rapid-clicks', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'PC only');
    await start(page);
    await hitAndStep(page, Array.from({ length: 10 }, (_, i) => [ 650 + 5 * i, 430 + 3 * i ]), 120);
    await shot(page, testInfo, '07-rapid-clicks');
});

test('08-critical-over-slash', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'PC only');
    await start(page, { roll: 0 });
    await hitAndStep(page, [ [ 670, 489 ] ], 100);
    await shot(page, testInfo, '08-critical-over-slash');
});

test('09-add-hit', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'PC only');
    const adds = [ { health: 30, defenseBuff: 30 }, { health: 30, defenseBuff: 30 } ];

    await start(page, { progress: { chapter: 11, stage: 1, encounter: 'MINIBOSS' }, definition: chapter(monsterOf('FIRE'), 100, monsterOf('FIRE', 49), adds) });
    await hitAndStep(page, [ [ 470, 350 ] ], 100);
    await shot(page, testInfo, '09-add-hit');
});

test('10-no-art-monster', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'PC only');
    await start(page, { leader: 'vex', progress: { chapter: 6, stage: 1, encounter: 'PHASE' } });
    await hitAndStep(page, [ [ 670, 440 ] ], 250);
    await shot(page, testInfo, '10-no-art-monster');
});
