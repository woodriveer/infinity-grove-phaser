import { expect, test } from './support/coverage';
import { SHIELD, advance, affixChapter, chip, clickMonster, freeze, health, scene, startFight, team } from './support/affixFight';

//  The late game rebalance in the browser (spec late-game-rebalance): the 0.3 of a disadvantaged element, the two element chips, the hit
//  shield that counts clicks, the battle bar without the farm switch and the way back to the campaign in the Mapa. The default fight is a
//  miniboss of 100 health and defense 0 that no blank leader can crit (e2e/support/affixFight.js), with the loop asleep. The texts, the
//  multipliers and the numbers are written out here, not read from the game.
const GOLD = '#ffd35c';
const ALLY = '#7fd4ff';
const DOT = { FIRE: 'rgb(232, 100, 60)', WATER: 'rgb(63, 143, 209)', NATURE: 'rgb(79, 154, 60)' };
const WHEEL_RULE = 'Fogo vence Natureza, Natureza vence Água, Água vence Fogo: x2. Ao contrário: x0,3';

const bare = { element: 'NATURE', defense: 0, critResistance: 0 };
//  The farm fixture of farm.spec.js: every boss has 2 health and is nature, so one fire click (double damage) wins a fight
const FAST_BOSSES = {
    bossHealth: 2,
    bossTimeLimitMs: 60_000,
    boss: bare,
    stages: [ { number: 1, phasesPerStage: 5, monsterHealth: 20, minibossHealth: 2, minibossTimeLimitMs: 60_000, monster: bare, miniboss: bare } ]
};

const AT_CHAPTER_BOSS = { chapter: 1, stage: 1, encounter: 'CHAPTER_BOSS', phase: 1 };
const COMPLETED = { chapter: 15, stage: 10, encounter: 'CHAPTER_BOSS', phase: 1, completed: true };
const CHAPTER_5 = { chapter: 5, stage: 1, encounter: 'MINIBOSS', phase: 1 };

//  The numbers of one colour that are on screen, oldest first
const numbers = (page, colour) => scene(page, `(s) => s.children.list.filter((o) => o.type === "Text" && o.style.color === "${colour}").map((o) => o.text)`);
//  Every damage number on screen, whatever its colour, that reads `text`
const numbersReading = (page, text) => scene(page, `(s) => s.children.list.filter((o) => o.type === "Text" && o.text === "${text}").length`);
const wake = (page) => page.evaluate(() => window.__PHASER_GAME__.loop.wake());
const stageHud = (page) => page.locator('.stage-hud');
const weak = (page) => page.getByTestId('weak-chip');
const resist = (page) => page.getByTestId('resist-chip');
const calls = (backend, path) => backend.calls.filter((call) => call.path === path);
const openMapa = async (page) => {
    await page.getByTestId('hud-farm').click();
    await expect(page.getByTestId('farm-screen')).toBeVisible();
};
const farmMiniboss = async (page) => {
    await openMapa(page);
    await page.getByTestId('farm-entry-miniboss-1').click();
    await expect(stageHud(page)).toHaveText('Rever chefe: Miniboss 1');
};
const leaveByTheMapa = async (page) => {
    await openMapa(page);
    await page.getByTestId('farm-leave').click();
    await expect(page.getByTestId('farm-screen')).toBeHidden();
};
//  Records each encounter the scene shows from here on, and waits `ms` of game time on the scene clock, which runs the fade and the
//  respawn delay of a fight that was left
const recordEncounters = (page) => page.evaluate(() => {
    const game = window.__PHASER_GAME__.scene.getScene('ClickerGame');
    const show = game.showEncounter.bind(game);

    window.__encounters = 0;
    game.showEncounter = (encounter) => {
        window.__encounters += 1;
        show(encounter);
    };
});
const passGameTime = async (page, ms) => {
    await page.evaluate((delay) => {
        window.__later = false;
        window.__PHASER_GAME__.scene.getScene('ClickerGame').time.delayedCall(delay, () => { window.__later = true; });
        window.__PHASER_GAME__.loop.wake();
    }, ms);
    await page.waitForFunction(() => window.__later);
    await freeze(page);
};
const canvasScale = async (page) => {
    const box = await page.locator('#game-container canvas').boundingBox();

    return { x: box.x, scale: box.width / 1024 };
};

test.describe('The wrong element hurts (LGR-01)', () => {
    test('a Fire leader deals 0.3 to a Water miniboss', async ({ page }) => {
        await startFight(page, { definition: affixChapter({ element: 'WATER' }) });

        await clickMonster(page);

        expect(await health(page)).toBeCloseTo(99.7, 9);
        expect(await numbers(page, GOLD)).toEqual([ '0.3' ]);
    });

    test('a Water leader\'s ally deals 0.6 to a Nature miniboss', async ({ page }) => {
        await startFight(page, {
            definition: affixChapter({ element: 'NATURE' }), leader: 'orina', progress: CHAPTER_5, team: { boughtSlots: 1, allies: [ 'lyra', null, null, null ] }
        });

        await team(page);

        expect(await health(page)).toBeCloseTo(99.4, 9);
        expect(await numbers(page, ALLY)).toEqual([ '0.6' ]);
    });

    //  Corte Dimensional: 1500 % of the 3 star click of 1.4, times 0.3
    test('a Fire leader\'s skill deals 0.3 of its damage to a Water miniboss', async ({ page }) => {
        await startFight(page, { definition: affixChapter({ element: 'WATER' }), stars: 3 });

        await scene(page, '(s) => s.useSkill(1)');

        expect(await health(page)).toBeCloseTo(100 - 15 * 1.4 * 0.3, 9);
    });

    //  Tempestade Arcana: six ticks of 200 % of the 3 star click of 1.4, one a second, each times 0.3
    test('a Water leader\'s damage over time deals 0.3 of each tick to a Nature miniboss', async ({ page }) => {
        await startFight(page, { definition: affixChapter({ element: 'NATURE' }), leader: 'orina', stars: 3 });
        await scene(page, '(s) => s.useSkill(2)');

        await advance(page, 1_000);

        expect(await health(page)).toBeCloseTo(100 - 2 * 1.4 * 0.3, 9);

        await advance(page, 5_000);

        expect(await health(page)).toBeCloseTo(100 - 6 * 2 * 1.4 * 0.3, 9);
    });
});

test.describe('The enemy says what it is weak to and what it resists (LGR-02)', () => {
    for (const [ element, weakText, weakElement, resistText, resistElement ] of [
        [ 'FIRE', 'Fraco contra Água x2', 'WATER', 'Resiste a Natureza x0,3', 'NATURE' ],
        [ 'WATER', 'Fraco contra Natureza x2', 'NATURE', 'Resiste a Fogo x0,3', 'FIRE' ],
        [ 'NATURE', 'Fraco contra Fogo x2', 'FIRE', 'Resiste a Água x0,3', 'WATER' ]
    ])
    {
        test(`the ${element} enemy shows what it is weak to and what it resists`, async ({ page }) => {
            await startFight(page, { definition: affixChapter({ element }) });

            await expect(weak(page)).toHaveText(weakText);
            await expect(weak(page)).toHaveAttribute('data-element', weakElement);
            await expect(resist(page)).toHaveText(resistText);
            await expect(resist(page)).toHaveAttribute('data-element', resistElement);

            for (const [ node, dot ] of [ [ weak(page), DOT[weakElement] ], [ resist(page), DOT[resistElement] ] ])
            {
                expect(await node.evaluate((chipNode) => getComputedStyle(chipNode, '::before').backgroundColor)).toBe(dot);
            }

            const left = await weak(page).boundingBox();
            const right = await resist(page).boundingBox();
            const line = await page.locator('.enemy-stats').boundingBox();

            expect(left.x + left.width).toBeLessThanOrEqual(right.x);
            expect(Math.abs(left.y - right.y)).toBeLessThanOrEqual(1);
            expect(left.y + left.height).toBeLessThanOrEqual(line.y);
            expect(right.y + right.height).toBeLessThanOrEqual(line.y);
        });
    }

    test('the element dots have the colours of the elements they name', async ({ page }) => {
        await startFight(page, { definition: affixChapter({ element: 'WATER' }) });

        const dot = (node) => node.evaluate((chipNode) => getComputedStyle(chipNode, '::before').backgroundColor);

        expect(await dot(weak(page))).toBe('rgb(79, 154, 60)');
        expect(await dot(resist(page))).toBe('rgb(232, 100, 60)');
    });

    test('both chips leave with the monster', async ({ page }) => {
        await startFight(page, { progress: { chapter: 1, stage: 1, encounter: 'PHASE', phase: 1 } });
        await expect(weak(page)).toBeVisible();
        await expect(resist(page)).toBeVisible();

        //  A phase monster of 10 health; the loop sleeps, so no respawn follows
        await clickMonster(page, 10);

        expect(await scene(page, '(s) => s.monster.dead')).toBe(true);
        for (const node of [ weak(page), resist(page) ])
        {
            await expect(node).toBeHidden();
            await expect(node).toHaveText('');
        }
    });

    test('both chips are hidden when the boss runs out of time', async ({ page }) => {
        await startFight(page);
        await expect(weak(page)).toBeVisible();

        await advance(page, 120_000);

        expect(await scene(page, '(s) => s.monster')).toBeNull();
        await expect(weak(page)).toBeHidden();
        await expect(resist(page)).toBeHidden();
    });

    test('both chips are hidden when the player is back on a completed campaign', async ({ page }) => {
        await startFight(page, { progress: COMPLETED, monster: false });
        await farmMiniboss(page);
        await expect(weak(page)).toBeVisible();
        await expect(resist(page)).toBeVisible();

        await leaveByTheMapa(page);

        await expect(page.locator('.stage-message')).toHaveText('Capítulo concluído!');
        await expect(weak(page)).toBeHidden();
        await expect(resist(page)).toBeHidden();
    });

    test('the element wheel tells both multipliers', async ({ page }) => {
        await startFight(page);

        await expect(page.locator('.wheel-rule')).toHaveText(WHEEL_RULE);
    });
});

test.describe('The hit shield counts clicks (LGR-03)', () => {
    test('one click with four allies takes one charge', async ({ page }) => {
        await startFight(page, {
            definition: affixChapter({ affix: SHIELD(3) }), progress: { chapter: 9, stage: 1, encounter: 'MINIBOSS', phase: 1 }, cleared: [ 5, 6, 7, 8 ],
            team: { boughtSlots: 4, allies: [ 'lyra', 'orina', 'seraphine', 'vex' ] }
        });
        await expect(chip(page)).toHaveText('Escudo de golpes: 3/3');

        await clickMonster(page);

        await expect(chip(page)).toHaveText('Escudo de golpes: 2/3');
        expect(await health(page)).toBe(100);
        //  The team did strike: its number is the sum of the four hits
        expect(await numbers(page, ALLY)).toEqual([ '0' ]);
    });

    test('Lyra\'s double click takes one charge', async ({ page }) => {
        await startFight(page, { definition: affixChapter({ affix: SHIELD(3), element: 'NATURE' }), leader: 'lyra', roll: 0 });

        await clickMonster(page);

        //  Two numbers: the click hit twice
        expect(await numbersReading(page, '0')).toBe(2);
        await expect(chip(page)).toHaveText('Escudo de golpes: 2/3');
        expect(await health(page)).toBe(100);
    });

    test('the click that breaks the shield lets the rest of the click land', async ({ page }) => {
        await startFight(page, {
            definition: affixChapter({ affix: SHIELD(1), element: 'NATURE' }), leader: 'lyra', roll: 0, progress: CHAPTER_5,
            team: { boughtSlots: 1, allies: [ 'kael', null, null, null ] }
        });

        await clickMonster(page);

        await expect(chip(page)).toHaveText('Escudo de golpes: volta em 6 s');
        //  The first hit is absorbed, the second of Lyra lands 2 and Kael lands 2
        expect(await health(page)).toBe(96);
        expect(await numbersReading(page, '0')).toBe(1);
        expect(await numbers(page, ALLY)).toEqual([ '2' ]);
    });

    test('a skill on a shield deals 0 and takes no charge', async ({ page }) => {
        await startFight(page, { definition: affixChapter({ affix: SHIELD(3) }), stars: 1 });

        await scene(page, '(s) => s.useSkill(1)');

        //  The skill was used: it is cooling and it showed its 0
        await expect(page.getByTestId('skill-slot-1')).toHaveAttribute('data-state', 'cooling');
        expect(await numbersReading(page, '0')).toBe(1);
        await expect(chip(page)).toHaveText('Escudo de golpes: 3/3');
        expect(await health(page)).toBe(100);
    });

    test('damage over time on a shield deals 0 and takes no charge', async ({ page }) => {
        await startFight(page, { definition: affixChapter({ affix: SHIELD(3), element: 'DARKNESS' }), leader: 'vex', stars: 3 });
        await scene(page, '(s) => s.useSkill(1)');

        await advance(page, 4_000);

        expect(await numbersReading(page, '0')).toBeGreaterThan(0);
        await expect(chip(page)).toHaveText('Escudo de golpes: 3/3');
        expect(await health(page)).toBe(100);
    });

    test('an auto click takes one charge', async ({ page }) => {
        await startFight(page, { definition: affixChapter({ affix: SHIELD(3) }), progress: CHAPTER_5 });
        await page.getByTestId('auto-click-button').click();
        await page.getByTestId('auto-click-toggle').check();
        await expect(chip(page)).toHaveText('Escudo de golpes: 3/3');

        await advance(page, 500);

        await expect(chip(page)).toHaveText('Escudo de golpes: 2/3');
        expect(await health(page)).toBe(100);
    });
});

test.describe('One way to farm: the battle bar (LGR-06)', () => {
    for (const [ where, progress, monster ] of [
        [ 'at stage 1 phase 1', { chapter: 1, stage: 1, encounter: 'PHASE', phase: 1 }, true ],
        [ 'at a miniboss', CHAPTER_5, true ],
        [ 'with the campaign completed', COMPLETED, false ]
    ])
    {
        test(`the battle bar has no farm switch ${where}`, async ({ page }) => {
            await startFight(page, { progress, monster });

            await expect(page.locator('.battle-bar')).toBeVisible();
            await expect(page.locator('.farm-toggle')).toHaveCount(0);
            await expect(page.locator('.battle-bar input[type="checkbox"]')).toHaveCount(0);
            await expect(page.getByText('Farmar chefe')).toHaveCount(0);
        });
    }

    test('beating a miniboss moves the campaign on', async ({ page }) => {
        const { backend } = await startFight(page, { definition: FAST_BOSSES, progress: { chapter: 1, stage: 1, encounter: 'MINIBOSS', phase: 1 } });

        await clickMonster(page);

        await expect.poll(() => backend.progresses.get('yan').encounter).toBe('CHAPTER_BOSS');
        await wake(page);
        await expect(stageHud(page)).toHaveText('Chefe do capítulo');
        expect(await scene(page, '(s) => s.farmBoss')).toBeNull();
        expect(calls(backend, '/farm/outcome')).toEqual([]);
    });

    test('the auto click button is centred on x 887 and its window ends at x 903', async ({ page }) => {
        await startFight(page, { progress: CHAPTER_5 });
        const canvas = await canvasScale(page);
        const button = await page.getByTestId('auto-click-button').boundingBox();

        expect(Math.abs((button.x + button.width / 2 - canvas.x) / canvas.scale - 887)).toBeLessThanOrEqual(1);

        await page.getByTestId('auto-click-button').click();
        const popover = page.getByTestId('auto-click-popover');

        await expect(popover).toBeVisible();
        //  Polled: the window grows into place
        await expect.poll(async () => {
            const box = await popover.boundingBox();

            return Math.abs((box.x + box.width - canvas.x) / canvas.scale - 903);
        }).toBeLessThanOrEqual(1);
    });
});

test.describe('One way to farm: back to the campaign (LGR-07)', () => {
    test('the Mapa brings the player back to the campaign', async ({ page }) => {
        const { backend } = await startFight(page, { progress: AT_CHAPTER_BOSS });
        const label = await stageHud(page).textContent();

        await clickMonster(page);
        expect(await health(page)).toBe(999);
        await farmMiniboss(page);
        await clickMonster(page);
        expect(await health(page)).toBe(99);

        await leaveByTheMapa(page);

        await expect(stageHud(page)).toHaveText(label);
        expect(await scene(page, '(s) => s.farmBoss')).toBeNull();
        expect(await scene(page, '(s) => [ s.monster.health, s.monster.maxHealth ]')).toEqual([ 1000, 1000 ]);
        expect(calls(backend, '/progress/outcome')).toEqual([]);
        expect(calls(backend, '/farm/outcome')).toEqual([]);
    });

    //  Between two farm fights, after a win: the next boss is still on its way (the fade and the respawn delay)
    test('leaving between a farm win and the next boss cancels the respawn', async ({ page }) => {
        const { backend } = await startFight(page, { definition: affixChapter({ minibossHealth: 1 }), progress: AT_CHAPTER_BOSS });
        await farmMiniboss(page);
        await clickMonster(page);
        expect(await scene(page, '(s) => s.monster.dead')).toBe(true);
        await expect.poll(() => calls(backend, '/farm/outcome').length).toBe(1);
        await recordEncounters(page);

        await leaveByTheMapa(page);
        await clickMonster(page);
        //  Longer than the 500 ms fade and the 1000 ms respawn delay of the fight that was left
        await passGameTime(page, 2_000);

        expect(await page.evaluate(() => window.__encounters)).toBe(1);
        await expect(stageHud(page)).toHaveText('Chefe do capítulo');
        expect(await scene(page, '(s) => [ s.farmBoss, s.monster.health, s.monster.maxHealth ]')).toEqual([ null, 999, 1000 ]);
        //  Only the win of the kill itself; leaving reports nothing
        expect(calls(backend, '/farm/outcome').map((call) => call.body)).toEqual([ { boss: { kind: 'MINIBOSS', stage: 1 }, outcome: 'CLEARED' } ]);
        expect(calls(backend, '/progress/outcome')).toEqual([]);
    });

    //  Between two farm fights, after the boss ran out of time: the respawn delay is pending
    test('leaving while a timed out farm boss waits to come back reports nothing and lands on the campaign', async ({ page }) => {
        const { backend } = await startFight(page, { definition: affixChapter({ minibossTimeLimitMs: 30_000 }), progress: AT_CHAPTER_BOSS });
        await farmMiniboss(page);
        await advance(page, 30_000);
        expect(await scene(page, '(s) => s.monster')).toBeNull();
        await recordEncounters(page);

        await leaveByTheMapa(page);
        await clickMonster(page);
        await passGameTime(page, 2_000);

        expect(await page.evaluate(() => window.__encounters)).toBe(1);
        await expect(stageHud(page)).toHaveText('Chefe do capítulo');
        expect(await scene(page, '(s) => [ s.farmBoss, s.monster.health, s.monster.maxHealth ]')).toEqual([ null, 999, 1000 ]);
        expect(calls(backend, '/farm/outcome')).toEqual([]);
        expect(calls(backend, '/progress/outcome')).toEqual([]);
    });

    test('the Mapa has no Voltar à campanha while no farm runs', async ({ page }) => {
        await startFight(page, { progress: AT_CHAPTER_BOSS });

        await openMapa(page);

        await expect(page.getByTestId('farm-map-title')).toBeVisible();
        await expect(page.getByTestId('farm-leave')).toHaveCount(0);
        await expect(page.getByText('Voltar à campanha')).toHaveCount(0);
    });

    test('Voltar à campanha keeps clear of the História chips and the title', async ({ page }) => {
        await startFight(page, { progress: COMPLETED, monster: false });
        await farmMiniboss(page);

        await openMapa(page);

        const button = page.getByTestId('farm-leave');

        await expect(button).toHaveText('Voltar à campanha');
        await expect(page.getByTestId('farm-story')).toBeVisible();

        const box = await button.boundingBox();
        const story = await page.getByTestId('farm-story').boundingBox();
        const title = await page.getByTestId('farm-map-title').boundingBox();
        const apart = (a, b) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;

        expect(apart(box, story), `button ${JSON.stringify(box)} story ${JSON.stringify(story)}`).toBe(true);
        expect(apart(box, title), `button ${JSON.stringify(box)} title ${JSON.stringify(title)}`).toBe(true);
        //  Right of the title, on its row
        expect(box.x).toBeGreaterThanOrEqual(title.x + title.width);
        expect(Math.abs(box.y + box.height / 2 - (title.y + title.height / 2))).toBeLessThanOrEqual(2);
    });

    //  The look of the button (design § Voltar à campanha, task T8a)
    test('Voltar à campanha looks like a primary button and answers the pointer', async ({ page }) => {
        await startFight(page, { progress: COMPLETED, monster: false });
        await farmMiniboss(page);
        await openMapa(page);
        const button = page.getByTestId('farm-leave');

        for (const [ property, value ] of Object.entries({
            'padding-top': '4px', 'padding-right': '14px', 'padding-bottom': '4px', 'padding-left': '14px', 'font-size': '13px', 'font-weight': '700',
            'border-top-width': '2px', 'border-top-style': 'solid', 'border-top-color': 'rgb(224, 180, 90)', 'border-top-left-radius': '999px',
            cursor: 'pointer', filter: 'none'
        }))
        {
            await expect(button).toHaveCSS(property, value);
        }

        const tokens = await page.evaluate(() => {
            const probe = document.createElement('div');

            probe.style.cssText = 'color: var(--parchment-100); background-color: var(--ember-700)';
            document.body.append(probe);
            const style = getComputedStyle(probe);
            const resolved = { color: style.color, background: style.backgroundColor };

            probe.remove();

            return resolved;
        });

        await expect(button).toHaveCSS('color', tokens.color);
        await expect(button).toHaveCSS('background-color', tokens.background);

        await button.hover();
        await expect(button).toHaveCSS('filter', 'brightness(1.15)');

        await page.mouse.down();
        await expect(button).toHaveCSS('filter', 'brightness(0.9)');
        await page.mouse.move(0, 0);
        await page.mouse.up();
    });
});
