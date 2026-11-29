//  The Playwright `test` and `expect` of every spec. During `npm run test:e2e:coverage` (VITE_COVERAGE=true) the dev server instruments
//  the game, and after each test the page's window.__coverage__ is written to E2E_COVERAGE_DIR for nyc to merge. A page reloaded inside a
//  test loses what it counted before the reload, so the e2e number is a lower bound.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test as base } from '@playwright/test';
import { STORY_SCENES } from '../../src/domain/story/storyCatalog.js';

const collecting = process.env.VITE_COVERAGE === 'true';
const SEEN = JSON.stringify(STORY_SCENES.map((scene) => scene.id));
//  The seen list is kept per account (infinity-grove.story-seen.<username>); these are the accounts the specs log in with
const PREFIX = 'infinity-grove.story-seen.';
const ACCOUNTS = [ 'yan', 'newbie', 'novo', 'ghost' ];

export const test = base.extend({
    //  Every spec starts with every catalog scene seen (spec story-scenes D23), so a chapter 1 battle opens on the fight;
    //  the story specs turn it off with test.use({ storySeen: false }). A value the test wrote itself is kept.
    storySeen: [ true, { option: true } ],
    //  A context a test opens itself (browser.newContext) never gets the init script of `page`; the seeded storage reaches it through here
    storageState: async ({ storageState, storySeen, baseURL }, use) => {
        const localStorage = ACCOUNTS.map((account) => ({ name: PREFIX + account, value: SEEN }));
        const seeded = { cookies: [], origins: [ { origin: new URL(baseURL).origin, localStorage } ] };

        await use(storySeen && baseURL && typeof storageState !== 'string' ? seeded : storageState);
    },
    //  On `page` any account counts as having seen every scene: a missing list of an account reads as the seeded one
    page: async ({ page, storySeen }, use, testInfo) => {
        if (storySeen) {
            await page.addInitScript(([ seen, prefix ]) => {
                const getItem = Storage.prototype.getItem;

                Storage.prototype.getItem = function (key) {
                    const value = getItem.call(this, key);

                    if (value === null && typeof key === 'string' && key.startsWith(prefix)) {
                        this.setItem(key, seen);

                        return seen;
                    }

                    return value;
                };
            }, [ SEEN, PREFIX ]);
        }

        await use(page);

        if (!collecting) { return; }

        const coverage = await page.evaluate(() => window.__coverage__ ?? null).catch(() => null);

        if (coverage) {
            const dir = process.env.E2E_COVERAGE_DIR ?? '.nyc_output';

            mkdirSync(dir, { recursive: true });
            writeFileSync(join(dir, `${testInfo.testId}.json`), JSON.stringify(coverage));
        }
    }
});

export { expect };
