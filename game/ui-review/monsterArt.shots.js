import { expect, test } from '@playwright/test';
import { mockBackend } from '../e2e/support/fakeBackend';
import { activeSceneKeys, fillCredentials, openMainMenu } from '../e2e/support/game';
import { shot } from './support/shots';

//  Screenshots of the act 1 monster art (.specs/features/monster-art/ui-review/): a common monster, its v2, a miniboss and two
//  chapter bosses on the combat screen.
const stats = (element) => ({ element, defense: 0, critResistance: 0 });
const chapter = (element, bossElement = 'DARKNESS') => ({
    bossHealth: 1000, bossTimeLimitMs: 600_000, boss: stats(bossElement),
    stages: Array.from({ length: 10 }, (_, index) => ({
        number: index + 1, phasesPerStage: 5, monsterHealth: 1000, minibossHealth: 1000, minibossTimeLimitMs: 30_000,
        monster: stats(element), miniboss: stats(element)
    }))
});

const start = async (page, progress, definition) => {
    await mockBackend(page, {
        users: { yan: 'secret123' }, definition, progress: { yan: progress },
        cards: { yan: { leader: 'kael', copies: { 'kael:0': 1 } } }, lastChapter: 15
    });
    const menu = await openMainMenu(page, { random: 0.99 });

    await fillCredentials(menu, 'yan', 'secret123');
    await menu.loginButton.click();
    await expect(menu.message).toHaveText('Bem-vindo de volta, yan!');
    await menu.canvas.click();
    await expect.poll(() => activeSceneKeys(page)).toContain('ClickerGame');

    //  Chapter 1 opens with the prologue
    const skip = page.getByTestId('story-skip');

    if (await skip.isVisible({ timeout: 2000 }).catch(() => false))
    {
        await skip.click();
    }

    await expect(page.getByTestId('monster-hp')).toHaveText('HP 1K/1K');
    await page.waitForTimeout(300);
};

const CASES = [
    [ '01-fire-monster', { chapter: 1, stage: 2, encounter: 'PHASE', phase: 1 }, chapter('FIRE') ],
    [ '02-fire-monster-v2', { chapter: 1, stage: 2, encounter: 'PHASE', phase: 2 }, chapter('FIRE') ],
    [ '03-light-miniboss', { chapter: 2, stage: 1, encounter: 'MINIBOSS', phase: 1 }, chapter('LIGHT') ],
    [ '04-boss-c01', { chapter: 1, stage: 10, encounter: 'CHAPTER_BOSS', phase: 1 }, chapter('FIRE') ],
    [ '05-boss-c05', { chapter: 5, stage: 10, encounter: 'CHAPTER_BOSS', phase: 1 }, chapter('FIRE', 'LIGHT') ]
];

for (const [ name, progress, definition ] of CASES)
{
    test(name, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'desktop', 'PC only');
        await start(page, progress, definition);
        await shot(page, testInfo, name);
    });
}
