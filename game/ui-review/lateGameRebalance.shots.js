import { expect, test } from '@playwright/test';
import { ARMORED, REGENERATION, SHELL, SHIELD, affixChapter, monsterOf, scene, startFight } from '../e2e/support/affixFight';
import { STORY_SCENES } from '../src/domain/story/storyCatalog.js';
import { shot } from './support/shots';

//  Screenshots of the late-game-rebalance review (.specs/features/late-game-rebalance/ui-review/, task T8). Fake backend of the e2e suite, nothing stubbed.
//  The chips, the Mapa button and the battle bar are read with the loop asleep; snap() wakes it for a few frames so the canvas is drawn.
//  The phone project of the config is skipped: the game targets PC only.
test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'PC only');
    await page.addInitScript((seen) => localStorage.setItem('infinity-grove.story-seen.yan', seen), JSON.stringify(STORY_SCENES.map((item) => item.id)));
    page.on('console', (message) => {
        if ([ 'error', 'warning' ].includes(message.type())) { console.log(`CONSOLE ${testInfo.title}: ${message.type()} ${message.text()}`); }
    });
    page.on('pageerror', (error) => console.log(`CONSOLE ${testInfo.title}: pageerror ${error.message}`));
    page.on('response', (response) => {
        if (response.status() >= 400) { console.log(`CONSOLE ${testInfo.title}: http ${response.status()} ${response.url()}`); }
    });
});

const freeze = (page) => page.evaluate(() => window.__PHASER_GAME__.loop.sleep());
const wake = (page) => page.evaluate(() => window.__PHASER_GAME__.loop.wake());

const start = async (page, options = {}) => {
    await startFight(page, { stop: false, ...options });
    await page.waitForTimeout(900);
    await freeze(page);
};

const snap = async (page, testInfo, name, { ms = 60, target = page } = {}) => {
    await page.waitForFunction(() => [ ...document.images ].every((img) => img.complete));
    await wake(page);
    await page.waitForTimeout(ms);
    await shot(target, testInfo, name);
    await freeze(page);
};

//  Boxes in viewport pixels (the viewport is the 1280x720 scene)
const measure = async (page, label, selectors) => console.log(`MEASURE ${label}`, JSON.stringify(await page.evaluate((list) => list.map((selector) => {
    const node = document.querySelector(selector);

    if (!node) { return [ selector, null ]; }
    const r = node.getBoundingClientRect();

    return [ selector, ...[ r.left, r.top, r.right, r.bottom ].map((v) => Math.round(v * 10) / 10) ];
}), selectors)));

const CHIPS = [ '.element-matchup', '.weak-chip', '.resist-chip', '.enemy-stats', '.hud-affix', '[data-testid="affix-chip"]', '.target-chip' ];
const AT_MINIBOSS = { chapter: 1, stage: 1, encounter: 'MINIBOSS', phase: 1 };
const plain = (element, extra = {}) => affixChapter({ element, critResistance: 0, ...extra });

for (const [ number, element ] of [ [ '01', 'FIRE' ], [ '02', 'WATER' ], [ '03', 'NATURE' ] ])
{
    test(`${number} chips ${element}`, async ({ page }, testInfo) => {
        await start(page, { definition: plain(element, { defense: 20, critResistance: 30 }), progress: AT_MINIBOSS });
        await measure(page, element, CHIPS);
        await snap(page, testInfo, `${number}-chips-${element.toLowerCase()}`);

        if (element === 'WATER')
        {
            await page.addStyleTag({ content: 'html { filter: grayscale(1); }' });
            await snap(page, testInfo, '02b-chips-water-grayscale');
        }
    });
}

test('04 no chips darkness', async ({ page }, testInfo) => {
    await start(page, { definition: plain('DARKNESS', { defense: 30, critResistance: 30 }), progress: AT_MINIBOSS });
    await measure(page, 'darkness', CHIPS);
    await snap(page, testInfo, '04-no-chips-darkness');
});

const ADD = { health: 30, defenseBuff: 30 };
const withAdds = (element) => {
    const definition = plain(element, { defense: 49 });

    definition.stages[0].adds = [ ADD, ADD ];

    return definition;
};

for (const [ name, element ] of [ [ '05-chips-with-adds', 'WATER' ], [ '05b-chips-with-adds-fire', 'FIRE' ] ])
{
    test(name, async ({ page }, testInfo) => {
        await start(page, { definition: withAdds(element), progress: { chapter: 11, stage: 1, encounter: 'MINIBOSS', phase: 1 } });
        //  A click on the second add targets it
        await page.evaluate(() => window.__PHASER_GAME__.scene.getScene('ClickerGame').hitMonster({ x: 480, y: 540 }));
        await measure(page, name, CHIPS);
        await snap(page, testInfo, name, { ms: 900 });
    });
}

test('06 shield chip after a click with four allies', async ({ page }, testInfo) => {
    await start(page, {
        definition: plain('NATURE', { affix: SHIELD(30) }), progress: { chapter: 9, stage: 1, encounter: 'MINIBOSS', phase: 1 }, cleared: [ 5, 6, 7, 8 ],
        team: { boughtSlots: 4, allies: [ 'lyra', 'orina', 'seraphine', 'vex' ] }
    });
    await page.evaluate(() => window.__PHASER_GAME__.scene.getScene('ClickerGame').hitMonster({ x: 670, y: 440 }));
    await expect(page.getByTestId('affix-chip')).toHaveText('Escudo de golpes: 29/30');
    await measure(page, 'shield', CHIPS);
    await snap(page, testInfo, '06-shield-chip', { ms: 150 });
});

const BOSS = { chapter: 1, stage: 1, encounter: 'CHAPTER_BOSS', phase: 1 };

for (const [ name, element, affix ] of [
    [ '12-boss-affix-shell', 'WATER', SHELL(940) ], [ '12b-boss-affix-shield', 'WATER', SHIELD(30) ],
    [ '12c-boss-affix-regeneration', 'FIRE', REGENERATION(25) ], [ '12d-boss-affix-armored', 'NATURE', ARMORED(20) ]
])
{
    test(name, async ({ page }, testInfo) => {
        const definition = affixChapter({ element, defense: 30, critResistance: 30, bossAffix: affix, bossHealth: 18_000_000 });

        await start(page, { definition, progress: BOSS });
        await measure(page, name, CHIPS);
        await snap(page, testInfo, name, { ms: 300 });
    });
}

test('07-08 battle bar and auto click window', async ({ page }, testInfo) => {
    await start(page, { definition: plain('FIRE'), progress: { chapter: 3, stage: 1, encounter: 'MINIBOSS', phase: 1 } });
    await expect(page.locator('.farm-toggle')).toHaveCount(0);
    await measure(page, 'bar', [ '.auto-click-button', '.hud-auto-click', '.skill-bar', '[data-testid="skill-slot-3"]', '[data-testid="hud-farm"]' ]);
    await snap(page, testInfo, '07-battle-bar');
    await page.keyboard.press('a');
    await expect(page.getByTestId('auto-click-popover')).toBeVisible();
    await measure(page, 'window', [ '.auto-click-button', '.auto-click-popover', '[data-testid="hud-farm"]' ]);
    console.log('MEASURE tail', await page.evaluate(() => {
        const style = getComputedStyle(document.querySelector('.auto-click-popover'), '::after');

        return `${style.right} ${style.width}`;
    }));
    await snap(page, testInfo, '08-auto-click-window');
});

test('09 element wheel', async ({ page }, testInfo) => {
    await start(page, { definition: plain('WATER'), progress: AT_MINIBOSS });
    await measure(page, 'wheel', [ '.element-wheel', '.wheel-rule', '.wheel-title' ]);
    console.log('MEASURE wheel-rule', await page.locator('.wheel-rule').evaluate((node) => {
        const range = document.createRange();

        range.selectNodeContents(node);
        const lines = [ ...range.getClientRects() ];

        return JSON.stringify({ lines: lines.length, widths: lines.map((r) => Math.round(r.width)), font: getComputedStyle(node).fontSize });
    }));
    await snap(page, testInfo, '09-wheel', { target: page.getByTestId('element-wheel') });
});

const DONE = { chapter: 15, stage: 10, encounter: 'CHAPTER_BOSS', phase: 1, completed: true };
const openMap = async (page) => {
    await page.getByTestId('hud-farm').click();
    await expect(page.getByTestId('farm-map')).toBeVisible();
};
const MAP = [ '.farm-map-title', '.farm-leave', '.farm-story', '.farm-head', '.farm-map', '.farm-chapters' ];

test('10-11 map with and without a farm', async ({ page }, testInfo) => {
    await startFight(page, { definition: plain('FIRE'), progress: DONE, monster: false, stop: false });
    await openMap(page);
    await expect(page.getByTestId('farm-leave')).toHaveCount(0);
    await measure(page, 'map-idle', MAP);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    await shot(page, testInfo, '11-map-no-farm');

    await page.getByTestId('farm-entry-miniboss-1').click();
    await expect.poll(() => scene(page, '(s) => s.farmBoss !== null && s.monster?.health > 0')).toBe(true);
    await openMap(page);
    await expect(page.getByTestId('farm-leave')).toBeVisible();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    await measure(page, 'map-farm', MAP);
    await shot(page, testInfo, '10-map-farm-running');

    await page.getByTestId('farm-leave').hover();
    console.log('MEASURE hover', await page.getByTestId('farm-leave').evaluate((node) => JSON.stringify([ getComputedStyle(node).filter, getComputedStyle(node).cursor, getComputedStyle(node).height ])));
    await shot(page, testInfo, '10b-map-leave-hover');
    await page.mouse.down();
    console.log('MEASURE active', await page.getByTestId('farm-leave').evaluate((node) => getComputedStyle(node).filter));
    await shot(page, testInfo, '10c-map-leave-pressed');
    await page.mouse.move(0, 0);
    await page.mouse.up();

    await page.getByTestId('farm-leave').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await shot(page, testInfo, '10d-map-leave-focus');

    await page.getByTestId('farm-leave').click();
    await expect(page.getByTestId('farm-map')).toBeHidden();
    await page.waitForTimeout(700);
    await shot(page, testInfo, '10e-after-leaving');
});

test('10f map during the campaign with a farm', async ({ page }, testInfo) => {
    await startFight(page, { definition: plain('FIRE'), progress: { chapter: 3, stage: 1, encounter: 'CHAPTER_BOSS', phase: 1 }, stop: false });
    await openMap(page);
    await page.getByTestId('farm-entry-miniboss-1').click();
    await expect.poll(() => scene(page, '(s) => s.farmBoss !== null && s.monster?.health > 0')).toBe(true);
    await openMap(page);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    await shot(page, testInfo, '10f-map-chapter-3-farm');

    //  Success state in the middle of the campaign: the chapter boss the player had left
    await page.getByTestId('farm-leave').click();
    await expect(page.locator('.stage-hud')).toHaveText('Chefe do capítulo');
    await page.waitForTimeout(700);
    await shot(page, testInfo, '10g-back-to-campaign');
});
