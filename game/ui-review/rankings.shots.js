import { expect, test } from '@playwright/test';
import { mockBackend } from '../e2e/support/fakeBackend';
import { activeSceneKeys, fillCredentials, openMainMenu } from '../e2e/support/game';
import { shot } from './support/shots';

//  Screenshots of the rankings review (.specs/features/rankings/ui-review/): the rail, the four boards and their states (desktop only).
//  Everything comes from the fake backend (`rankings`, `rankingsEndpoint` options, holdRankings); no route is stubbed here.
const pad = (value) => String(value).padStart(2, '0');
const list = (values) => values.map((value, index) => ({ position: index + 1, username: `p${pad(index + 1)}`, value }));
const BOSS = list([ 1000, 12345, 23000, 31000, 42000, 53000, 64000, 75000, 85000, 95000 ]);

const start = async (page, { chapter = 4, completed = false, ...options } = {}) => {
    const position = completed ? { chapter, stage: 10, encounter: 'CHAPTER_BOSS', phase: 1, completed } : { chapter };
    const backend = await mockBackend(page, { users: { yan: 'secret123' }, progress: { yan: position }, ...options });
    const menu = await openMainMenu(page);

    await fillCredentials(menu, 'yan', 'secret123');
    await menu.loginButton.click();
    await expect(menu.message).toHaveText('Bem-vindo de volta, yan!');
    await menu.canvas.click();
    await expect.poll(() => activeSceneKeys(page)).toContain('ClickerGame');
    await expect(page.getByTestId('hud-rankings')).toBeVisible();

    return backend;
};

const open = async (page) => {
    await page.getByTestId('hud-rankings').click();
    await expect(page.getByTestId('ranking-screen')).toBeVisible();
    await page.waitForFunction(() => [ ...document.images ].every((img) => img.complete && img.naturalWidth > 0));
};

const tab = (page, id) => page.getByTestId(`ranking-tab-${id}`).click();

test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop only (PC target)');
});

test('01 rail', async ({ page }, testInfo) => {
    await start(page);
    await page.waitForTimeout(500);
    await shot(page, testInfo, '01-rail');
});

test('02 boss board, own row inside the top 10', async ({ page }, testInfo) => {
    await start(page, { rankings: { 'boss-time:4': { entries: BOSS, me: { position: 3, username: 'yan', value: 23000 } } } });
    await open(page);
    await shot(page, testInfo, '02-boss-board');
});

test('03 boss pinned', async ({ page }, testInfo) => {
    await start(page, { rankings: { 'boss-time:4': { entries: BOSS, me: { position: 27, username: 'yan', value: 280000 } } } });
    await open(page);
    await expect(page.getByTestId('ranking-gap')).toBeVisible();
    await shot(page, testInfo, '03-boss-pinned');

    //  Extra check of the test-engineer: does the 12-line list fit the window?
    const metrics = await page.evaluate(() => {
        const box = (selector) => { const node = document.querySelector(selector); return node ? node.getBoundingClientRect().toJSON() : null; };
        const scrollers = [ ...document.querySelectorAll('*') ].filter((node) => node.scrollHeight > node.clientHeight + 1 && [ 'auto', 'scroll' ].includes(getComputedStyle(node).overflowY))
            .map((node) => `${node.className}:${node.scrollHeight}>${node.clientHeight}`);

        return { screen: box('[data-testid="ranking-screen"]'), list: box('.ranking-list'), last: box('[data-testid="ranking-row-27"]'), gap: box('[data-testid="ranking-gap"]'), scrollers };
    });

    console.log(`METRICS ${JSON.stringify(metrics)}`);
});

test('04 story board', async ({ page }, testInfo) => {
    await start(page, { rankings: { 'story-time': { entries: list([ 1365000, 7384000, 360000000 ]), me: { position: 2, username: 'p02', value: 7384000 } } } });
    await open(page);
    await tab(page, 'story-time');
    await expect(page.locator('.ranking-row')).toHaveCount(3);
    await shot(page, testInfo, '04-story-board');
});

test('05 power board', async ({ page }, testInfo) => {
    await start(page, { rankings: { 'click-power': { entries: list([ 1234567, 12500, 16.5, 1 ]), me: { position: 3, username: 'p03', value: 16.5 } } } });
    await open(page);
    await tab(page, 'click-power');
    await expect(page.locator('.ranking-row')).toHaveCount(4);
    await shot(page, testInfo, '05-power-board');
});

test('06 fortune board', async ({ page }, testInfo) => {
    await start(page, { rankings: { fortune: { entries: list([ 123456789, 1234567, 5 ]), me: { position: 3, username: 'p03', value: 5 } } } });
    await open(page);
    await tab(page, 'fortune');
    await expect(page.locator('.ranking-row')).toHaveCount(3);
    await shot(page, testInfo, '06-fortune-board');
});

test('07 long names', async ({ page }, testInfo) => {
    const names = [ 'a'.repeat(255), 'b'.repeat(40), '<b>x</b>' ];

    await start(page, { rankings: { 'boss-time:4': { entries: names.map((username, index) => ({ position: index + 1, username, value: (index + 1) * 1000 })), me: null } } });
    await open(page);
    await expect(page.locator('.ranking-row')).toHaveCount(3);
    await shot(page, testInfo, '07-long-names');
});

test('08 empty', async ({ page }, testInfo) => {
    await start(page);
    await open(page);
    await expect(page.getByTestId('ranking-empty')).toBeVisible();
    await shot(page, testInfo, '08-empty');
});

test('09 none', async ({ page }, testInfo) => {
    await start(page, { rankings: { 'boss-time:4': { entries: list([ 1000, 2000, 3000 ]), me: null } } });
    await open(page);
    await expect(page.getByTestId('ranking-none')).toBeVisible();
    await shot(page, testInfo, '09-none');
});

test('10 loading', async ({ page }, testInfo) => {
    const backend = await start(page);

    await open(page);

    const release = backend.holdRankings('fortune');

    await tab(page, 'fortune');
    await expect(page.getByTestId('ranking-loading')).toBeVisible();
    await shot(page, testInfo, '10-loading');
    release();
});

test('11 error', async ({ page }, testInfo) => {
    await start(page, { rankingsEndpoint: false });
    await page.getByTestId('hud-rankings').click();
    await expect(page.locator('.hero-error')).toBeVisible();
    await shot(page, testInfo, '11-error');
});

test('12 chapter 15', async ({ page }, testInfo) => {
    await start(page, { chapter: 15, completed: true, rankings: { 'boss-time:15': { entries: BOSS.slice(0, 5), me: { position: 2, username: 'p02', value: 12345 } } } });
    await open(page);
    await expect(page.getByTestId('ranking-chapter-15')).toHaveAttribute('aria-pressed', 'true');
    await shot(page, testInfo, '12-chapter-15');
});
