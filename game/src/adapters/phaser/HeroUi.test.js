import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HeroUi } from './HeroUi';
import { ApiError } from '../../application/ApiError';
import { createEquipmentCollection } from '../../application/equipment/equipmentCollection';
import { createFarmSession } from '../../application/farm/farmSession';
import { createHeroCollection } from '../../application/heroes/heroCollection';
import { createRankingBoard } from '../../application/rankings/rankingBoard';
import { createTalentCollection } from '../../application/talents/talentCollection';

const flush = () => new Promise((resolve) => setTimeout(resolve));

const skills = (...unlocked) => unlocked.map((open, index) => ({
    slot: index + 1, name: `Skill ${index + 1}`, type: 'Ataque', effect: `Effect ${index + 1}`, cooldownSeconds: 10, image: `art_${index + 1}`, unlocked: open
}));

const hero = (id, copies = {}, extra = {}) => {
    const stars = [ 3, 2, 1 ].find((level) => (copies[level] ?? 0) > 0) ?? 0;
    const owned = Object.values(copies).some((n) => n > 0);

    return {
        id, name: `Hero ${id}`, heroClass: 'Guerreiro', element: 'FIRE', leaderBonus: 'Bonus', portrait: `${id}_position`, chapter: 1,
        owned, stars, copies: { 0: 0, 1: 0, 2: 0, 3: 0, ...copies }, skills: skills(stars >= 1, stars >= 2, stars >= 3), ...extra
    };
};

const catalog = () => ({
    leaderId: 'kael',
    heroes: [ hero('kael', { 0: 3 }), hero('lyra', { 0: 1 }), hero('orina'), hero('seraphine'), hero('vex') ]
});

const farmState = () => ({ bosses: [ { kind: 'MINIBOSS', stage: 1 }, { kind: 'CHAPTER_BOSS' } ], chapterBossWinsLeft: 10 });

const createUi = ({ list = catalog(), farmGet = farmState(), equipmentList = { capacity: 100, pieces: [] }, wallet = 1_000_000, skillState, talentList = { talents: [] }, position = null } = {}) => {
    const talentGateway = {
        list: vi.fn(() => (talentList instanceof Error ? Promise.reject(talentList) : Promise.resolve(talentList))),
        upgrade: vi.fn(),
        reset: vi.fn()
    };
    const heroesGateway = {
        list: vi.fn(() => (list instanceof Error ? Promise.reject(list) : Promise.resolve(list))),
        fuse: vi.fn(),
        fuseAll: vi.fn(),
        setLeader: vi.fn(),
        setTeam: vi.fn(),
        buySlot: vi.fn()
    };
    const equipmentGateway = {
        list: vi.fn(() => (equipmentList instanceof Error ? Promise.reject(equipmentList) : Promise.resolve(equipmentList))),
        equip: vi.fn(),
        unequip: vi.fn(),
        refine: vi.fn(),
        reroll: vi.fn(),
        sell: vi.fn(),
        sellMany: vi.fn()
    };
    const farmGateway = { get: vi.fn(() => (farmGet instanceof Error ? Promise.reject(farmGet) : Promise.resolve(farmGet))), win: vi.fn() };
    const rankingGateway = {
        get: vi.fn(async (board, chapter) => ({ board, chapter: board === 'boss-time' ? chapter : null, entries: [], me: null })),
        recordClickPower: vi.fn(async () => ({ value: 1, best: 1 }))
    };
    const timers = [];
    const scene = {
        add: {
            dom: vi.fn(() => {
                const element = {};

                element.createFromHTML = (html) => {
                    const root = document.createElement('div');

                    root.innerHTML = html;
                    element.node = root;
                    return element;
                };
                element.updateSize = vi.fn();
                element.setDepth = vi.fn(() => element);
                return element;
            })
        },
        time: { delayedCall: vi.fn((delay, callback) => { timers.push({ delay, callback }); }) }
    };
    const hooks = { startFarm: vi.fn(), walletCopper: vi.fn(() => wallet), useSkill: vi.fn(), skillState, ...(position ? { mapPosition: () => position } : {}) };
    const heroes = createHeroCollection({ gateway: heroesGateway });
    const farm = createFarmSession({ gateway: farmGateway });
    const equipment = createEquipmentCollection({ gateway: equipmentGateway });
    const talents = createTalentCollection({ gateway: talentGateway });
    const rankings = createRankingBoard({ gateway: rankingGateway });
    const ui = new HeroUi(scene, { heroes, equipment, talents, farm, rankings, ...hooks });
    const root = scene.add.dom.mock.results.map((result) => result.value.node);
    const query = (selector) => root.map((node) => node.querySelector(selector)).find(Boolean) ?? null;
    const testid = (id) => query(`[data-testid="${id}"]`);

    return { ui, scene, heroes, equipment, talents, farm, rankings, heroesGateway, equipmentGateway, talentGateway, farmGateway, rankingGateway, hooks, timers, query, testid, root };
};

const open = async (ctx, screen) => {
    ctx.testid(`hud-${screen}`).click();
    await flush();
};

describe('HeroUi HUD', () => {
    it('shows the seven buttons Heróis, Mochila, Equipe, Equipamento, Talentos, Mapa and Ranking', () => {
        const { testid } = createUi();

        //  The label of a button: its text without the chip of its key
        const label = (id) => testid(`hud-${id}`).textContent.slice(0, -(testid(`hud-key-${id}`)?.textContent.length ?? 0) || undefined);

        expect([ 'heroes', 'bag', 'team', 'equipment', 'talents', 'farm', 'rankings' ].map(label)).toEqual([
            'Heróis', 'Mochila', 'Equipe', 'Equipamento', 'Talentos', 'Mapa', 'Ranking'
        ]);
        expect(testid('hud-fusion')).toBeNull();
    });

    it('the Mochila and Talentos buttons show the keys B and T', () => {
        const { testid, query } = createUi();

        expect(testid('hud-key-bag').textContent).toBe('B');
        expect(testid('hud-key-talents').textContent).toBe('T');
        expect(testid('hud-bag').getAttribute('aria-keyshortcuts')).toBe('B');
        expect(testid('hud-talents').getAttribute('aria-keyshortcuts')).toBe('T');
        [ 'heroes', 'team', 'equipment', 'farm' ].forEach((id) =>
        {
            expect(testid(`hud-${id}`).querySelector('.hud-key')).toBeNull();
            expect(testid(`hud-${id}`).hasAttribute('aria-keyshortcuts')).toBe(false);
        });
        expect(query('.hero-hud').querySelectorAll('.hud-key')).toHaveLength(2);
    });

    it('toggle opens a closed screen, closes the same one and switches from another', async () => {
        const ctx = createUi();

        await ctx.ui.toggle('bag');

        expect(ctx.ui.isOpen).toBe(true);
        expect(ctx.ui.screen).toBe('bag');

        await ctx.ui.toggle('bag');

        expect(ctx.ui.isOpen).toBe(false);

        await ctx.ui.toggle('bag');
        await ctx.ui.toggle('talents');

        expect(ctx.ui.isOpen).toBe(true);
        expect(ctx.ui.screen).toBe('talents');
    });

    it('keeps the panel hidden until a button is pressed', () => {
        const { query } = createUi();

        expect(query('.hero-panel').hidden).toBe(true);
    });
});

describe('HeroUi panel', () => {
    it('opening a panel shows it and closing it hides it', async () => {
        const ctx = createUi();

        await open(ctx, 'heroes');

        expect(ctx.query('.hero-panel').hidden).toBe(false);
        expect(ctx.ui.isOpen).toBe(true);

        ctx.testid('hero-close').click();

        expect(ctx.query('.hero-panel').hidden).toBe(true);
        expect(ctx.ui.isOpen).toBe(false);
    });

    it('switching screens keeps the panel open on the new screen until it closes', async () => {
        const ctx = createUi();

        await open(ctx, 'heroes');
        ctx.ui.show('bag');
        await flush();

        expect(ctx.ui.isOpen).toBe(true);
        expect(ctx.query('.hero-title').textContent).toBe('Mochila');

        ctx.ui.close();

        expect(ctx.ui.isOpen).toBe(false);
    });

    it('close without an open panel does nothing', () => {
        const ctx = createUi();

        ctx.ui.close();

        expect(ctx.ui.isOpen).toBe(false);
        expect(ctx.query('.hero-panel').hidden).toBe(true);
    });
});

describe('HeroUi Heróis', () => {
    it('loads the heroes and shows the catalog with the owned hero in colour and the others grey', async () => {
        const ctx = createUi();

        await open(ctx, 'heroes');

        expect(ctx.heroesGateway.list).toHaveBeenCalledTimes(1);
        expect(ctx.query('.hero-title').textContent).toBe('Heróis');
        expect(ctx.root[1].querySelectorAll('.hero-card')).toHaveLength(5);
        expect(ctx.root[1].querySelectorAll('.hero-card.is-grey')).toHaveLength(3);
    });

    it('shows the detail of a grey hero with three locked skills and goes back to the catalog', async () => {
        const ctx = createUi();
        await open(ctx, 'heroes');

        ctx.testid('hero-card-vex').click();

        expect(ctx.testid('hero-detail')).not.toBeNull();
        expect(ctx.root[1].querySelectorAll('.skill-row')).toHaveLength(3);
        expect(ctx.root[1].querySelectorAll('.skill-row.is-locked')).toHaveLength(3);
        expect(ctx.testid('hero-back').hidden).toBe(false);

        ctx.testid('hero-back').click();

        expect(ctx.testid('hero-grid')).not.toBeNull();
        expect(ctx.testid('hero-detail')).toBeNull();
    });

    it('shows an error line and no grid when the heroes cannot be loaded', async () => {
        const ctx = createUi({ list: new ApiError('Cannot reach the server. Try again later.') });

        await open(ctx, 'heroes');

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível carregar.');
        expect(ctx.query('.hero-error').hidden).toBe(false);
        expect(ctx.testid('hero-grid')).toBeNull();
        expect(ctx.ui.isOpen).toBe(true);
    });

    it('ignores a load that finishes after the panel was closed', async () => {
        const ctx = createUi();
        let resolve;
        ctx.heroesGateway.list.mockImplementation(() => new Promise((done) => { resolve = done; }));

        ctx.testid('hud-heroes').click();
        ctx.ui.close();
        resolve(catalog());
        await flush();

        expect(ctx.testid('hero-grid')).toBeNull();
    });
});

describe('HeroUi Mochila', () => {
    it('shows one card per hero and opens the ladder of an owned hero', async () => {
        const ctx = createUi();
        await open(ctx, 'bag');

        expect(ctx.testid('bag-card-kael').disabled).toBe(false);
        expect(ctx.testid('bag-card-lyra').disabled).toBe(false);
        expect(ctx.testid('bag-card-orina').disabled).toBe(true);

        ctx.testid('bag-card-kael').click();

        expect(ctx.testid('bag-entry-detail')).not.toBeNull();
        expect(ctx.root[1].querySelectorAll('.skill-row')).toHaveLength(3);
        expect(ctx.testid('fusion-row-kael-0').querySelector('.fusion-copies').textContent).toBe('3/3');
        expect(ctx.testid('fusion-row-kael-1').querySelector('.fusion-copies').textContent).toBe('0/3');
        expect(ctx.testid('hero-back').hidden).toBe(false);
    });
});

describe('HeroUi Mochila fusion', () => {
    it('fuses, shows the new card, updates the screen and lights the first skill of the leader on the bar', async () => {
        const ctx = createUi();
        const fused = hero('kael', { 1: 1 });
        ctx.heroesGateway.fuse.mockResolvedValue(fused);
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
        expect(ctx.testid('fusion-button-kael-0')).not.toBeNull();
        expect(ctx.root[2].querySelectorAll('.skill-slot.is-locked')).toHaveLength(3);

        ctx.testid('fusion-button-kael-0').click();
        await flush();

        expect(ctx.heroesGateway.fuse).toHaveBeenCalledWith('kael', 0);
        expect(ctx.testid('fusion-result').textContent).toBe('Nova carta: Hero kael 1★');
        expect(ctx.testid('fusion-row-kael-0')).toBeNull();
        expect(ctx.testid('fusion-row-kael-1').querySelector('.fusion-copies').textContent).toBe('1/3');
        expect(ctx.testid('skill-slot-1').getAttribute('data-unlocked')).toBe('true');
        expect(ctx.testid('skill-slot-2').getAttribute('data-unlocked')).toBe('false');
    });

    it('shows a Portuguese error line and leaves the bag unchanged when the fusion fails', async () => {
        const ctx = createUi();
        ctx.heroesGateway.fuse.mockRejectedValue(new ApiError('Fewer than 3 cards', { status: 409, code: 'NOT_ENOUGH_CARDS' }));
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
        const before = ctx.heroes.heroes();

        ctx.testid('fusion-button-kael-0').click();
        await flush();

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível fundir as cartas.');
        expect(ctx.heroes.heroes()).toEqual(before);
        expect(ctx.testid('fusion-result')).toBeNull();
        expect(ctx.testid('fusion-list')).not.toBeNull();
    });

    it('shows the Nv. 2 badge on slot 1 after the leader fuses to 4 stars, without reloading', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 3: 3 }), hero('lyra') ] } });
        ctx.heroesGateway.fuse.mockResolvedValue(hero('kael', { 4: 1 }, { stars: 4, skills: skills(true, true, true).map((skill, index) => ({ ...skill, level: [ 2, 1, 1 ][index] })) }));
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();

        ctx.testid('fusion-button-kael-3').click();
        await flush();

        expect(ctx.testid('skill-level-1').textContent).toBe('Nv. 2');
        expect(ctx.testid('skill-level-2')).toBeNull();
        expect(ctx.heroesGateway.list).toHaveBeenCalledTimes(1);
    });

    it('a 3 star fusion names skill 1 at level 2', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 3: 3 }), hero('lyra') ] } });
        ctx.heroesGateway.fuse.mockResolvedValue(hero('kael', { 4: 1 }, { stars: 4, skills: skills(true, true, true).map((skill, index) => ({ ...skill, level: [ 2, 1, 1 ][index] })) }));
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();

        ctx.testid('fusion-button-kael-3').click();
        await flush();

        expect(ctx.testid('fusion-result').textContent).toBe('Nova carta: Hero kael 4★ · Skill 1 no nível 2');
    });

    it('a 5 star fusion names skill 3 at level 2', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 5: 3 }, { stars: 5 }), hero('lyra') ] } });
        ctx.heroesGateway.fuse.mockResolvedValue(hero('kael', { 6: 1 }, { stars: 6, skills: skills(true, true, true).map((skill) => ({ ...skill, level: 2 })) }));
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();

        ctx.testid('fusion-button-kael-5').click();
        await flush();

        expect(ctx.testid('fusion-result').textContent).toBe('Nova carta: Hero kael 6★ · Skill 3 no nível 2');
    });

    it('a failed 3 star fusion shows the Portuguese error and keeps the row', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 3: 3 }), hero('lyra') ] } });
        ctx.heroesGateway.fuse.mockRejectedValue(new ApiError('Fewer than 3 cards', { status: 409, code: 'NOT_ENOUGH_CARDS' }));
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();

        ctx.testid('fusion-button-kael-3').click();
        await flush();

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível fundir as cartas.');
        expect(ctx.testid('fusion-row-kael-3').querySelector('.fusion-copies').textContent).toBe('3/3');
        expect(ctx.testid('fusion-result')).toBeNull();
    });

    const deferred = () => {
        const slot = {};

        slot.promise = new Promise((resolve, reject) => { slot.resolve = resolve; slot.reject = reject; });

        return slot;
    };

    it('a second click while a fusion runs sends one request and every fusion button is disabled', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 6 }), hero('lyra') ] } });
        let finish;
        ctx.heroesGateway.fuse.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();

        ctx.testid('fusion-button-kael-0').click();

        const buttons = [ ...ctx.testid('bag-entry-detail').querySelectorAll('button') ];

        expect(buttons.length).toBeGreaterThan(0);
        expect(buttons.every((button) => button.disabled)).toBe(true);
        expect(ctx.testid('hero-back').hidden).toBe(false);

        ctx.ui.fuse('kael', 0);

        expect(ctx.heroesGateway.fuse).toHaveBeenCalledTimes(1);

        finish(hero('kael', { 0: 3, 1: 1 }));
        await flush();

        expect(ctx.testid('fusion-button-kael-0').disabled).toBe(false);
        expect(ctx.testid('fusion-result').textContent).toBe('Nova carta: Hero kael 1★');
    });

    it('a row fusion in flight reads Fundindo... on its button and the text comes back with the answer', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 6 }), hero('lyra') ] } });
        const pending = deferred();
        ctx.heroesGateway.fuse.mockImplementation(() => pending.promise);
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();

        ctx.testid('fusion-button-kael-0').click();

        expect(ctx.testid('fusion-button-kael-0').textContent).toBe('Fundindo...');
        expect(ctx.testid('fusion-all').textContent).toBe('Fundir tudo');
        expect(ctx.testid('bag-entry-detail').classList.contains('is-busy')).toBe(true);

        pending.resolve(hero('kael', { 0: 3, 1: 1 }));
        await flush();

        expect(ctx.testid('fusion-button-kael-0').textContent).toBe('0★→1★');
        expect(ctx.testid('bag-entry-detail').classList.contains('is-busy')).toBe(false);
    });

    it('a failed row fusion gives the button its text back', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 6 }), hero('lyra') ] } });
        const pending = deferred();
        ctx.heroesGateway.fuse.mockImplementation(() => pending.promise);
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
        ctx.testid('fusion-button-kael-0').click();

        pending.reject(new ApiError('x', { status: 409, code: 'NOT_ENOUGH_CARDS' }));
        await flush();

        expect(ctx.testid('fusion-button-kael-0').textContent).toBe('0★→1★');
        expect(ctx.testid('bag-entry-detail').classList.contains('is-busy')).toBe(false);
        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível fundir as cartas.');
    });

    it('Voltar and Kael again while the row fusion runs still reads Fundindo...', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 6 }), hero('lyra') ] } });
        const pending = deferred();
        ctx.heroesGateway.fuse.mockImplementation(() => pending.promise);
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
        ctx.testid('fusion-button-kael-0').click();

        ctx.testid('hero-back').click();
        ctx.testid('bag-card-kael').click();

        expect(ctx.testid('fusion-button-kael-0').textContent).toBe('Fundindo...');
    });

    it('another hero opened while Kael fuses shows no Fundindo... and stays locked until the answer', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 6 }), hero('lyra', { 0: 3 }) ] } });
        const pending = deferred();
        ctx.heroesGateway.fuse.mockImplementation(() => pending.promise);
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
        ctx.testid('fusion-button-kael-0').click();

        ctx.testid('hero-back').click();
        ctx.testid('bag-card-lyra').click();

        expect(ctx.testid('fusion-button-lyra-0').textContent).toBe('0★→1★');
        expect(ctx.testid('fusion-button-lyra-0').disabled).toBe(true);
        expect(ctx.testid('fusion-all').textContent).toBe('Fundir tudo');
        expect(ctx.testid('fusion-all').disabled).toBe(true);
        expect(ctx.testid('bag-entry-detail').classList.contains('is-busy')).toBe(true);

        pending.resolve(hero('kael', { 0: 3, 1: 1 }));
        await flush();

        expect(ctx.testid('fusion-button-lyra-0').disabled).toBe(false);
        expect(ctx.testid('bag-entry-detail').classList.contains('is-busy')).toBe(false);
    });

    it('Voltar shows the cards with the counts after the fusion', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 3 }), hero('lyra') ] } });
        ctx.heroesGateway.fuse.mockResolvedValue(hero('kael', { 1: 1 }));
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
        ctx.testid('fusion-button-kael-0').click();
        await flush();

        ctx.testid('hero-back').click();

        expect(ctx.testid('bag-list')).not.toBeNull();
        expect([ ...ctx.testid('bag-card-kael').querySelectorAll('.bag-card-chip') ].map((chip) => chip.textContent)).toEqual([ '1★×1' ]);
        expect(ctx.testid('bag-card-star-kael').textContent).toBe('1★');
        expect(ctx.testid('bag-card-fuse-kael')).toBeNull();
    });

    it('Voltar while a fusion runs shows the cards and the answer redraws them', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 3 }), hero('lyra') ] } });
        const pending = deferred();
        ctx.heroesGateway.fuse.mockImplementation(() => pending.promise);
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
        ctx.testid('fusion-button-kael-0').click();

        ctx.testid('hero-back').click();

        expect(ctx.testid('bag-list')).not.toBeNull();

        pending.resolve(hero('kael', { 1: 1 }));
        await flush();

        expect(ctx.testid('bag-entry-detail')).toBeNull();
        expect([ ...ctx.testid('bag-card-kael').querySelectorAll('.bag-card-chip') ].map((chip) => chip.textContent)).toEqual([ '1★×1' ]);
    });

    it('an answer after the panel was closed draws nothing', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 3 }), hero('lyra') ] } });
        const pending = deferred();
        ctx.heroesGateway.fuse.mockImplementation(() => pending.promise);
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
        ctx.testid('fusion-button-kael-0').click();

        ctx.ui.close();
        pending.resolve(hero('kael', { 1: 1 }));
        await flush();

        expect(ctx.query('.hero-body').childElementCount).toBe(0);
        expect(ctx.query('.hero-error').hidden).toBe(true);
    });

    it('an answer after another screen opened draws nothing in the panel', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 3 }), hero('lyra') ] } });
        const pending = deferred();
        ctx.heroesGateway.fuse.mockImplementation(() => pending.promise);
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
        ctx.testid('fusion-button-kael-0').click();

        await open(ctx, 'heroes');
        pending.resolve(hero('kael', { 1: 1 }));
        await flush();

        expect(ctx.testid('hero-grid')).not.toBeNull();
        expect(ctx.testid('bag-entry-detail')).toBeNull();
    });

    it('a failed fusion after Voltar shows the error over the cards', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 3 }), hero('lyra') ] } });
        const pending = deferred();
        ctx.heroesGateway.fuse.mockImplementation(() => pending.promise);
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
        ctx.testid('fusion-button-kael-0').click();
        ctx.testid('hero-back').click();

        pending.reject(new ApiError('x', { status: 409, code: 'NOT_ENOUGH_CARDS' }));
        await flush();

        expect(ctx.testid('bag-list')).not.toBeNull();
        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível fundir as cartas.');
    });

    it('opening the Mochila again shows the cards, not the last detail', async () => {
        const ctx = createUi();
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();

        ctx.ui.close();
        await open(ctx, 'bag');

        expect(ctx.testid('bag-list')).not.toBeNull();
        expect(ctx.testid('bag-entry-detail')).toBeNull();
        expect(ctx.testid('hero-back').hidden).toBe(true);
    });
});

describe('HeroUi Equipe leader list', () => {
    it('lists the owned heroes, changes the leader and replaces the three skills on the bar', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 1 }), hero('lyra', { 1: 1 }) ] } });
        ctx.heroesGateway.setLeader.mockResolvedValue({ leaderId: 'lyra' });
        await open(ctx, 'team');
        ctx.testid('team-slot-0').click();

        expect(ctx.testid('leader-entry-kael').classList.contains('is-current')).toBe(true);
        expect(ctx.testid('skill-slot-1').getAttribute('data-unlocked')).toBe('false');

        ctx.testid('leader-entry-lyra').click();
        await flush();

        expect(ctx.heroesGateway.setLeader).toHaveBeenCalledWith('lyra');
        expect(ctx.testid('leader-entry-lyra').classList.contains('is-current')).toBe(true);
        expect(ctx.testid('leader-picker')).not.toBeNull();
        expect(ctx.testid('skill-slot-1').getAttribute('data-unlocked')).toBe('true');
    });

    it('shows a Portuguese error line and keeps the leader when the change fails', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 1 }), hero('lyra', { 0: 1 }) ] } });
        ctx.heroesGateway.setLeader.mockRejectedValue(new ApiError('Hero is not owned', { status: 409 }));
        await open(ctx, 'team');
        ctx.testid('team-slot-0').click();

        ctx.testid('leader-entry-lyra').click();
        await flush();

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível trocar o líder.');
        expect(ctx.heroes.leaderId()).toBe('kael');
    });
});

describe('HeroUi Equipe leader card', () => {
    it('Equipe opens with a locked team and shows the leader card with Trocar líder', async () => {
        const ctx = createUi();

        await open(ctx, 'team');

        expect(ctx.testid('team-slot-0').tagName).toBe('BUTTON');
        expect(ctx.testid('team-slot-0').textContent).toContain('Trocar líder');
        [ 1, 2, 3, 4 ].forEach((slot) => expect(ctx.testid(`team-slot-${slot}`).getAttribute('data-state')).toBe('locked'));
    });

    it('the leader card opens Escolher líder with Voltar under the title Equipe', async () => {
        const ctx = createUi();

        await open(ctx, 'team');
        ctx.testid('team-slot-0').click();

        expect(ctx.testid('leader-picker')).not.toBeNull();
        expect(ctx.testid('leader-picker').querySelector('h3').textContent).toBe('Escolher líder');
        expect(ctx.testid('hero-back').hidden).toBe(false);
        expect(ctx.query('.hero-title').textContent).toBe('Equipe');
        expect(ctx.testid('leader-entry-kael').classList.contains('is-current')).toBe(true);
    });

    it('Voltar returns to Equipe with the new leader card', async () => {
        const ctx = createUi();

        ctx.heroesGateway.setLeader.mockResolvedValue({ leaderId: 'lyra' });
        await open(ctx, 'team');
        ctx.testid('team-slot-0').click();
        ctx.testid('leader-entry-lyra').click();
        await flush();
        ctx.testid('hero-back').click();

        expect(ctx.testid('team-screen')).not.toBeNull();
        expect(ctx.testid('team-slot-0').querySelector('.team-name').textContent).toBe('Hero lyra');
        expect(ctx.testid('hero-back').hidden).toBe(true);
    });

    it('the leader card is disabled while a team request runs', async () => {
        const ctx = createUi({ list: ownedCatalog(teamOf()) });
        let finish;

        ctx.heroesGateway.setTeam.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await open(ctx, 'team');
        ctx.testid('team-slot-1').click();
        ctx.testid('team-remove').click();

        expect(ctx.testid('team-slot-0').disabled).toBe(true);

        finish(teamOf({ allies: [ null, null, null, null ] }));
        await flush();

        expect(ctx.testid('team-slot-0').disabled).toBe(false);
    });
});

describe('HeroUi Mapa', () => {
    it('opening Mapa titles the panel Mapa', async () => {
        const ctx = createUi();

        await open(ctx, 'farm');

        expect(ctx.query('.hero-title').textContent).toBe('Mapa');
    });

    it('the Mapa screen shows a chip per story of the stories hook', async () => {
        const ctx = createUi();

        ctx.ui.hooks.stories = () => [ { id: 'prologue', label: 'Prólogo' } ];
        await open(ctx, 'farm');

        expect(ctx.testid('story-replay-prologue').textContent).toBe('Prólogo');
    });

    it('a story chip plays that story and keeps the panel open', async () => {
        const ctx = createUi();

        ctx.ui.hooks.stories = () => [ { id: 'prologue', label: 'Prólogo' } ];
        ctx.ui.hooks.playStory = vi.fn();
        await open(ctx, 'farm');

        ctx.testid('story-replay-prologue').click();

        expect(ctx.ui.hooks.playStory).toHaveBeenCalledTimes(1);
        expect(ctx.ui.hooks.playStory).toHaveBeenCalledWith('prologue');
        expect(ctx.ui.isOpen).toBe(true);
        expect(ctx.hooks.startFarm).not.toHaveBeenCalled();
    });

    it('without a stories hook the Mapa shows no story group', async () => {
        const ctx = createUi();

        await open(ctx, 'farm');

        expect(ctx.testid('farm-story')).toBeNull();
    });
    it('loads the farm state and lists the bosses with the wins left', async () => {
        const ctx = createUi();

        await open(ctx, 'farm');

        expect(ctx.farmGateway.get).toHaveBeenCalledTimes(1);
        expect(ctx.testid('farm-entry-miniboss-1')).not.toBeNull();
        expect(ctx.testid('farm-entry-chapter-boss').textContent).toContain('10 vitórias restantes hoje');
    });

    it('closes the panel and starts the farm fight of the chosen boss', async () => {
        const ctx = createUi();
        await open(ctx, 'farm');

        ctx.testid('farm-entry-miniboss-1').click();

        expect(ctx.hooks.startFarm).toHaveBeenCalledWith({ kind: 'MINIBOSS', stage: 1 });
        expect(ctx.ui.isOpen).toBe(false);
    });

    it('Voltar à campanha closes the Mapa and leaves the farm', async () => {
        const ctx = createUi();
        const leaveFarm = vi.fn();

        Object.assign(ctx.ui.hooks, { farming: () => true, leaveFarm });
        await open(ctx, 'farm');

        ctx.testid('farm-leave').click();

        expect(ctx.ui.isOpen).toBe(false);
        expect(leaveFarm).toHaveBeenCalledTimes(1);
        expect(ctx.hooks.startFarm).not.toHaveBeenCalled();
    });

    it('the Mapa has no Voltar à campanha while no farm runs', async () => {
        const ctx = createUi();

        Object.assign(ctx.ui.hooks, { farming: () => false, leaveFarm: vi.fn() });
        await open(ctx, 'farm');

        expect(ctx.testid('farm-map-title')).not.toBeNull();
        expect(ctx.testid('farm-leave')).toBeNull();
    });

    it('shows an error line when the farm state cannot be loaded', async () => {
        const ctx = createUi({ farmGet: new ApiError('Cannot reach the server. Try again later.') });

        await open(ctx, 'farm');

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível carregar.');
        expect(ctx.testid('farm-list')).toBeNull();
    });

    describe('choosing a chapter', () => {
        const AT3 = { chapter: 3, stage: 4, kind: 'PHASE', stageCount: 10, completed: false };
        const minibosses = (...stages) => stages.map((stage) => ({ kind: 'MINIBOSS', stage }));
        const ELEVEN = [ ...minibosses(1, 2, 3, 4, 5, 6, 7, 8, 9, 10), { kind: 'CHAPTER_BOSS' } ];
        const tenStages = () => Array.from({ length: 10 }, (_, index) => ({ number: index + 1 }));
        const DEF2 = { bossHealth: 20, bossTimeLimitMs: 50_000, stages: tenStages() };
        const DEF3 = { bossHealth: 30, bossTimeLimitMs: 60_000, stages: tenStages() };
        const state3 = { chapter: 3, chapters: [ 1, 2, 3 ], bosses: minibosses(1, 2, 3), chapterBossWinsLeft: 10, definition: DEF3 };
        const state2 = { chapter: 2, chapters: [ 1, 2, 3 ], bosses: ELEVEN, chapterBossWinsLeft: 10, definition: DEF2 };
        const chipsOf = (ctx) => [ ...ctx.query('.farm-chapters').querySelectorAll('.farm-chapter') ];
        const stopsOf = (ctx) => [ ...ctx.query('.farm-map').querySelectorAll('.map-node') ];
        const title = (ctx) => ctx.testid('farm-map-title').textContent;

        //  Chapter 3 is the campaign's; the chapter 2 answer is made by `chapter2()` when a chip asks for chapter 2
        const setup = (ctx, chapter2 = () => Promise.resolve(state2)) => {
            ctx.ui.hooks.mapPosition = () => AT3;
            ctx.farmGateway.get.mockImplementation((chapter) => (chapter === 2 ? chapter2() : Promise.resolve(state3)));
        };

        it('opening Rever chefes loads the current chapter and shows the chapter buttons of the answer', async () => {
            const ctx = createUi();
            setup(ctx);

            await open(ctx, 'farm');

            expect(ctx.farmGateway.get.mock.calls[0]).toEqual([]);
            expect(ctx.testid('farm-chapter-3').getAttribute('aria-pressed')).toBe('true');
            expect(title(ctx)).toBe('Caminho do Capítulo 3');
        });

        it('a chapter button loads that chapter and draws its map with every stop defeated', async () => {
            const ctx = createUi();
            setup(ctx);
            await open(ctx, 'farm');

            ctx.testid('farm-chapter-2').click();
            await flush();

            expect(ctx.farmGateway.get.mock.calls.at(-1)).toEqual([ 2 ]);
            expect(title(ctx)).toBe('Caminho do Capítulo 2');
            expect(stopsOf(ctx).map((node) => node.getAttribute('data-state'))).toEqual(Array(11).fill('defeated'));
            expect(ctx.testid('farm-chapter-2').getAttribute('aria-pressed')).toBe('true');
        });

        it('the chapter buttons are disabled while the chapter loads', async () => {
            const ctx = createUi();
            let resolveChapter2;
            setup(ctx, () => new Promise((resolve) => { resolveChapter2 = resolve; }));
            await open(ctx, 'farm');

            ctx.testid('farm-chapter-2').click();

            expect(chipsOf(ctx).every((chip) => chip.disabled)).toBe(true);
            expect(title(ctx)).toBe('Caminho do Capítulo 3');

            resolveChapter2(state2);
            await flush();

            expect(chipsOf(ctx).some((chip) => chip.disabled)).toBe(false);
        });

        it('a failed chapter load keeps the map and says Não foi possível carregar.', async () => {
            const ctx = createUi();
            setup(ctx, () => Promise.reject(new ApiError('Cannot reach the server. Try again later.')));
            await open(ctx, 'farm');

            ctx.testid('farm-chapter-2').click();
            await flush();

            expect(ctx.query('.hero-error').textContent).toBe('Não foi possível carregar.');
            expect(title(ctx)).toBe('Caminho do Capítulo 3');
            expect(ctx.testid('farm-chapter-3').getAttribute('aria-pressed')).toBe('true');
            expect(chipsOf(ctx).some((chip) => chip.disabled)).toBe(false);
        });

        it('a stop of an earlier chapter starts the farm fight with that chapter', async () => {
            const ctx = createUi();
            setup(ctx);
            await open(ctx, 'farm');
            ctx.testid('farm-chapter-2').click();
            await flush();

            ctx.testid('farm-entry-miniboss-3').click();

            expect(ctx.hooks.startFarm).toHaveBeenCalledWith({ kind: 'MINIBOSS', stage: 3, chapter: 2 });
            expect(ctx.ui.isOpen).toBe(false);
        });

        it('a stop of the current chapter starts the farm fight without a chapter', async () => {
            const ctx = createUi();
            setup(ctx);
            await open(ctx, 'farm');

            ctx.testid('farm-entry-miniboss-1').click();

            expect(ctx.hooks.startFarm).toHaveBeenCalledWith({ kind: 'MINIBOSS', stage: 1 });
        });

        it('show farm with a chapter loads that chapter', async () => {
            const ctx = createUi();
            setup(ctx);

            await ctx.ui.show('farm', { chapter: 2 });

            expect(ctx.farmGateway.get.mock.calls.at(-1)).toEqual([ 2 ]);
            expect(title(ctx)).toBe('Caminho do Capítulo 2');
        });

        it('opening from the HUD again shows the current chapter', async () => {
            const ctx = createUi();
            setup(ctx);
            await open(ctx, 'farm');
            ctx.testid('farm-chapter-2').click();
            await flush();
            ctx.testid('hero-close').click();

            await open(ctx, 'farm');

            expect(ctx.farmGateway.get.mock.calls.at(-1)).toEqual([]);
            expect(title(ctx)).toBe('Caminho do Capítulo 3');
        });

        it('a farm answer without the new fields shows no chapter buttons', async () => {
            const ctx = createUi();

            await open(ctx, 'farm');

            expect(ctx.testid('farm-chapters')).toBeNull();
            expect(ctx.testid('farm-entry-miniboss-1')).not.toBeNull();
        });

        it('closing during a chapter load and reopening leaves the chips enabled on the current chapter', async () => {
            const ctx = createUi();
            let resolveChapter2;
            setup(ctx, () => new Promise((resolve) => { resolveChapter2 = resolve; }));
            await open(ctx, 'farm');

            ctx.testid('farm-chapter-2').click();
            expect(chipsOf(ctx).every((chip) => chip.disabled)).toBe(true);

            ctx.testid('hero-close').click();
            await open(ctx, 'farm');

            expect(chipsOf(ctx).some((chip) => chip.disabled)).toBe(false);
            expect(title(ctx)).toBe('Caminho do Capítulo 3');
            expect(ctx.testid('farm-chapter-3').getAttribute('aria-pressed')).toBe('true');

            resolveChapter2(state2);
            await flush();

            expect(chipsOf(ctx).some((chip) => chip.disabled)).toBe(false);
            expect(title(ctx)).toBe('Caminho do Capítulo 3');
            expect(ctx.testid('farm-chapter-3').getAttribute('aria-pressed')).toBe('true');
        });

        it('a chapter answer that arrives after closing and reopening changes neither the farm session nor the map', async () => {
            const ctx = createUi();
            let resolveChapter2;
            setup(ctx, () => new Promise((resolve) => { resolveChapter2 = resolve; }));
            await open(ctx, 'farm');
            ctx.testid('farm-chapter-2').click();
            ctx.testid('hero-close').click();
            await open(ctx, 'farm');

            resolveChapter2(state2);
            await flush();

            expect(ctx.farm.chapter()).toBe(3);
            expect(ctx.farm.bosses()).toEqual(state3.bosses);
            expect(ctx.farm.definitionOf(2)).toBeNull();
            expect(title(ctx)).toBe('Caminho do Capítulo 3');
            expect(ctx.testid('farm-chapter-3').getAttribute('aria-pressed')).toBe('true');
            expect(ctx.testid('farm-chapter-2').getAttribute('aria-pressed')).toBe('false');
        });

        it('a chapter load that fails after closing and reopening shows no error', async () => {
            const ctx = createUi();
            let rejectChapter2;
            setup(ctx, () => new Promise((_, reject) => { rejectChapter2 = reject; }));
            await open(ctx, 'farm');
            ctx.testid('farm-chapter-2').click();
            ctx.testid('hero-close').click();
            await open(ctx, 'farm');

            rejectChapter2(new ApiError('Cannot reach the server. Try again later.'));
            await flush();

            expect(ctx.query('.hero-error').hidden).toBe(true);
            expect(ctx.query('.hero-error').textContent).toBe('');
            expect(chipsOf(ctx).some((chip) => chip.disabled)).toBe(false);
            expect(title(ctx)).toBe('Caminho do Capítulo 3');
        });

        it('a late answer of a dropped chapter load leaves the chips of a newer load disabled', async () => {
            const ctx = createUi();
            const state1 = { chapter: 1, chapters: [ 1, 2, 3 ], bosses: ELEVEN, chapterBossWinsLeft: 10, definition: { bossHealth: 10, bossTimeLimitMs: 40_000, stages: tenStages() } };
            let resolveChapter1;
            let resolveChapter2;
            ctx.ui.hooks.mapPosition = () => AT3;
            ctx.farmGateway.get.mockImplementation((chapter) => {
                if (chapter === 2) {
                    return new Promise((resolve) => { resolveChapter2 = resolve; });
                }
                if (chapter === 1) {
                    return new Promise((resolve) => { resolveChapter1 = resolve; });
                }
                return Promise.resolve(state3);
            });
            await open(ctx, 'farm');
            ctx.testid('farm-chapter-2').click();
            ctx.testid('hero-close').click();
            await open(ctx, 'farm');
            ctx.testid('farm-chapter-1').click();

            resolveChapter2(state2);
            await flush();

            expect(chipsOf(ctx).every((chip) => chip.disabled)).toBe(true);
            expect(title(ctx)).toBe('Caminho do Capítulo 3');

            //  A disabled button cannot be clicked in jsdom, so the method is called directly: the chapter 1 load still holds the busy flag
            const asked = ctx.farmGateway.get.mock.calls.length;
            ctx.ui.selectFarmChapter(2);
            expect(ctx.farmGateway.get.mock.calls.length).toBe(asked);

            resolveChapter1(state1);
            await flush();

            expect(title(ctx)).toBe('Caminho do Capítulo 1');
            expect(ctx.testid('farm-chapter-1').getAttribute('aria-pressed')).toBe('true');
            expect(chipsOf(ctx).some((chip) => chip.disabled)).toBe(false);
            expect(ctx.farm.definitionOf(2)).toBeNull();
        });

        it('the scene reopening Rever chefes during a chapter load drops that load', async () => {
            const ctx = createUi();
            let resolveChapter2;
            setup(ctx, () => new Promise((resolve) => { resolveChapter2 = resolve; }));
            await open(ctx, 'farm');
            ctx.testid('farm-chapter-2').click();

            await ctx.ui.show('farm', {});

            expect(chipsOf(ctx).some((chip) => chip.disabled)).toBe(false);
            expect(title(ctx)).toBe('Caminho do Capítulo 3');

            resolveChapter2(state2);
            await flush();

            expect(title(ctx)).toBe('Caminho do Capítulo 3');
            expect(ctx.farm.chapter()).toBe(3);
        });

        it('closing another screen keeps a farm load the scene started', async () => {
            const ctx = createUi();
            let resolveCurrent;
            ctx.ui.hooks.mapPosition = () => AT3;
            ctx.farmGateway.get.mockImplementation(() => new Promise((resolve) => { resolveCurrent = resolve; }));
            const pending = ctx.farm.load();

            await open(ctx, 'heroes');
            ctx.testid('hero-close').click();
            resolveCurrent(state3);
            await pending;

            expect(ctx.farm.chapter()).toBe(3);
            expect(ctx.farm.bosses()).toEqual(state3.bosses);
        });

        it('opening another screen over Rever chefes during a chapter load drops that load', async () => {
            const ctx = createUi();
            let resolveChapter2;
            setup(ctx, () => new Promise((resolve) => { resolveChapter2 = resolve; }));
            await open(ctx, 'farm');
            ctx.testid('farm-chapter-2').click();

            await open(ctx, 'heroes');
            resolveChapter2(state2);
            await flush();

            expect(ctx.farm.chapter()).toBe(3);
            expect(ctx.farm.bosses()).toEqual(state3.bosses);
            expect(ctx.farm.definitionOf(2)).toBeNull();

            await open(ctx, 'farm');

            expect(chipsOf(ctx).some((chip) => chip.disabled)).toBe(false);
            expect(title(ctx)).toBe('Caminho do Capítulo 3');
            expect(ctx.testid('farm-chapter-3').getAttribute('aria-pressed')).toBe('true');
        });

        it('clicking a stop during a chapter load drops that load', async () => {
            const ctx = createUi();
            let resolveChapter2;
            setup(ctx, () => new Promise((resolve) => { resolveChapter2 = resolve; }));
            await open(ctx, 'farm');
            ctx.testid('farm-chapter-2').click();

            ctx.testid('farm-entry-miniboss-1').click();

            expect(ctx.hooks.startFarm).toHaveBeenCalledWith({ kind: 'MINIBOSS', stage: 1 });
            expect(ctx.ui.isOpen).toBe(false);

            resolveChapter2(state2);
            await flush();

            expect(ctx.farm.chapter()).toBe(3);
            expect(ctx.farm.bosses()).toEqual(state3.bosses);
            expect(ctx.farm.definitionOf(2)).toBeNull();

            await open(ctx, 'farm');

            expect(chipsOf(ctx).some((chip) => chip.disabled)).toBe(false);
            expect(title(ctx)).toBe('Caminho do Capítulo 3');
            expect(ctx.testid('farm-chapter-3').getAttribute('aria-pressed')).toBe('true');
        });
    });
});

describe('HeroUi skill bar', () => {
    it('places the skill bar at 550, 686, left of the round buttons', () => {
        const { scene, root } = createUi();
        const index = root.findIndex((node) => node.querySelector('.skill-bar-host'));

        expect(scene.add.dom.mock.calls[index]).toEqual([ 550, 686 ]);
    });

    it('is empty until the heroes load and then shows the three slots of the leader', async () => {
        const ctx = createUi();

        expect(ctx.root[2].querySelectorAll('.skill-slot')).toHaveLength(0);

        await ctx.heroes.load();

        expect(ctx.root[2].querySelectorAll('.skill-slot')).toHaveLength(3);
        expect(ctx.testid('skill-slot-2').querySelector('.skill-slot-name').textContent).toBe('Skill 2');
    });

    it('updates the lock marks when the leader gets stars without reloading', async () => {
        const ctx = createUi();
        await ctx.heroes.load();
        ctx.heroesGateway.fuse.mockResolvedValue(hero('kael', { 2: 1 }));

        await ctx.heroes.fuse('kael', 1);

        expect(ctx.root[2].querySelectorAll('.skill-slot.is-locked')).toHaveLength(1);
    });
});

describe('HeroUi Mochila without fusions', () => {
    it('a hero with fewer than 3 copies has its row button and Fundir tudo disabled', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 2 }), hero('lyra') ] } });

        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();

        expect(ctx.testid('fusion-button-kael-0').disabled).toBe(true);
        expect(ctx.testid('fusion-all').disabled).toBe(true);
        expect(ctx.testid('fusion-row-kael-1')).toBeNull();
    });
});

describe('HeroUi Fundir tudo', () => {
    const ladder = () => ({ leaderId: 'kael', heroes: [ hero('kael', { 0: 45, 1: 1, 2: 2 }), hero('lyra') ] });
    const openKael = async (ctx) => {
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();
    };
    const cascaded = () => ({ hero: hero('kael', { 1: 1, 2: 1, 3: 2 }), fusions: 22 });
    const deferred = () => {
        const slot = {};

        slot.promise = new Promise((resolve, reject) => { slot.resolve = resolve; slot.reject = reject; });

        return slot;
    };

    it('Fundir tudo asks first with the count and the preview and sends nothing', async () => {
        const ctx = createUi({ list: ladder() });
        await openKael(ctx);

        ctx.testid('fusion-all').click();

        expect(ctx.testid('fusion-all-question').textContent).toBe('Fazer 22 fusões?');
        expect(ctx.testid('fusion-all-before').textContent).toBe('Antes: 45×0★ + 1×1★ + 2×2★');
        expect(ctx.testid('fusion-all-after').textContent).toBe('Depois: 1×1★ + 1×2★ + 2×3★');
        expect(ctx.heroesGateway.fuseAll).not.toHaveBeenCalled();
        expect(ctx.testid('fusion-button-kael-0').disabled).toBe(true);
        expect(ctx.testid('fusion-all').disabled).toBe(true);
    });

    it('Não closes the question, sends nothing and keeps the counts', async () => {
        const ctx = createUi({ list: ladder() });
        await openKael(ctx);
        ctx.testid('fusion-all').click();

        ctx.testid('fusion-all-no').click();

        expect(ctx.testid('fusion-all-confirm')).toBeNull();
        expect(ctx.heroesGateway.fuseAll).not.toHaveBeenCalled();
        expect(ctx.testid('fusion-row-kael-0').querySelector('.fusion-copies').textContent).toBe('45/3');
        expect(ctx.testid('fusion-button-kael-0').disabled).toBe(false);
    });

    it('Sim, fundir sends one fuse-all and shows the result', async () => {
        const ctx = createUi({ list: ladder() });
        ctx.heroesGateway.fuseAll.mockResolvedValue(cascaded());
        await openKael(ctx);
        ctx.testid('fusion-all').click();

        ctx.testid('fusion-all-yes').click();
        await flush();

        expect(ctx.heroesGateway.fuseAll).toHaveBeenCalledTimes(1);
        expect(ctx.heroesGateway.fuseAll).toHaveBeenCalledWith('kael');
        expect(ctx.testid('fusion-result').textContent).toBe('22 fusões. Melhor carta: Hero kael 3★');
        expect(ctx.testid('fusion-all-confirm')).toBeNull();
        expect(ctx.testid('fusion-row-kael-0')).toBeNull();
        expect(ctx.testid('fusion-row-kael-3').querySelector('.fusion-copies').textContent).toBe('2/3');
        expect(ctx.query('.hero-error').hidden).toBe(true);
    });

    it('the result names the skills the cascade raised', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 3: 9 }), hero('lyra') ] } });
        ctx.heroesGateway.fuseAll.mockResolvedValue({
            hero: hero('kael', { 5: 1 }, { stars: 5, skills: skills(true, true, true).map((skill, index) => ({ ...skill, level: [ 2, 2, 1 ][index] })) }),
            fusions: 4
        });
        await openKael(ctx);
        ctx.testid('fusion-all').click();

        ctx.testid('fusion-all-yes').click();
        await flush();

        expect(ctx.testid('fusion-result').textContent).toBe('4 fusões. Melhor carta: Hero kael 5★ · Skill 1 no nível 2 · Skill 2 no nível 2');
    });

    it('the result names only the skills raised above their level before the request', async () => {
        //  4★ Kael: Skill 1 is already at level 2; three 4★ copies make one 5★, which raises Skill 2 only
        const levelled = (levels) => skills(true, true, true).map((skill, index) => ({ ...skill, level: levels[index] }));
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 4: 3 }, { stars: 4, skills: levelled([ 2, 1, 1 ]) }), hero('lyra') ] } });
        ctx.heroesGateway.fuseAll.mockResolvedValue({ hero: hero('kael', { 5: 1 }, { stars: 5, skills: levelled([ 2, 2, 1 ]) }), fusions: 1 });
        await openKael(ctx);
        ctx.testid('fusion-all').click();

        expect(ctx.testid('fusion-all-question').textContent).toBe('Fazer 1 fusão?');

        ctx.testid('fusion-all-yes').click();
        await flush();

        expect(ctx.testid('fusion-result').textContent).toBe('1 fusão. Melhor carta: Hero kael 5★ · Skill 2 no nível 2');
    });

    it('the result line carries the numbers of the server when it fused more than the preview counted', async () => {
        //  The preview counts 22 fusions; a card dropped in between, so the server answers 23 and a 4★ card that raised Skill 1 (D13)
        const levelled = (levels) => skills(true, true, true).map((skill, index) => ({ ...skill, level: levels[index] }));
        const ctx = createUi({ list: ladder() });
        ctx.heroesGateway.fuseAll.mockResolvedValue({ hero: hero('kael', { 3: 2, 4: 1 }, { stars: 4, skills: levelled([ 2, 1, 1 ]) }), fusions: 23 });
        await openKael(ctx);
        ctx.testid('fusion-all').click();

        expect(ctx.testid('fusion-all-question').textContent).toBe('Fazer 22 fusões?');

        ctx.testid('fusion-all-yes').click();
        await flush();

        expect(ctx.testid('fusion-result').textContent).toBe('23 fusões. Melhor carta: Hero kael 4★ · Skill 1 no nível 2');
        expect(ctx.testid('fusion-row-kael-3').querySelector('.fusion-copies').textContent).toBe('2/3');
        expect(ctx.testid('fusion-row-kael-4').querySelector('.fusion-copies').textContent).toBe('1/3');
        expect(ctx.testid('fusion-row-kael-0')).toBeNull();
    });

    it('one fusion reads 1 fusão', async () => {
        const ctx = createUi({ list: { leaderId: 'kael', heroes: [ hero('kael', { 0: 3 }), hero('lyra') ] } });
        ctx.heroesGateway.fuseAll.mockResolvedValue({ hero: hero('kael', { 1: 1 }), fusions: 1 });
        await openKael(ctx);

        ctx.testid('fusion-all').click();

        expect(ctx.testid('fusion-all-question').textContent).toBe('Fazer 1 fusão?');

        ctx.testid('fusion-all-yes').click();
        await flush();

        expect(ctx.testid('fusion-result').textContent).toBe('1 fusão. Melhor carta: Hero kael 1★');
    });

    it('the cascade lights the skills of the leader on the bar without reloading', async () => {
        const ctx = createUi({ list: ladder() });
        ctx.heroesGateway.fuseAll.mockResolvedValue(cascaded());
        await openKael(ctx);
        ctx.testid('fusion-all').click();

        ctx.testid('fusion-all-yes').click();
        await flush();

        expect(ctx.testid('skill-slot-3').getAttribute('data-unlocked')).toBe('true');
        expect(ctx.heroesGateway.list).toHaveBeenCalledTimes(1);
    });

    it('every fusion button is disabled while the cascade runs and a second call sends nothing', async () => {
        const ctx = createUi({ list: ladder() });
        const pending = deferred();
        ctx.heroesGateway.fuseAll.mockImplementation(() => pending.promise);
        await openKael(ctx);
        ctx.testid('fusion-all').click();

        ctx.testid('fusion-all-yes').click();

        const buttons = [ ...ctx.testid('bag-entry-detail').querySelectorAll('button') ];

        expect(ctx.testid('fusion-all-confirm')).toBeNull();
        expect(buttons.length).toBeGreaterThan(0);
        expect(buttons.every((button) => button.disabled)).toBe(true);

        ctx.ui.fuseAll('kael');

        expect(ctx.heroesGateway.fuseAll).toHaveBeenCalledTimes(1);

        pending.resolve(cascaded());
        await flush();

        expect(ctx.testid('fusion-all').disabled).toBe(true);
    });

    it('Fundir tudo in flight reads Fundindo... and Fundir tudo comes back with the answer', async () => {
        const ctx = createUi({ list: ladder() });
        const pending = deferred();
        ctx.heroesGateway.fuseAll.mockImplementation(() => pending.promise);
        await openKael(ctx);
        ctx.testid('fusion-all').click();

        ctx.testid('fusion-all-yes').click();

        expect(ctx.testid('fusion-all').textContent).toBe('Fundindo...');
        expect(ctx.testid('fusion-button-kael-0').textContent).toBe('0★→1★');
        expect(ctx.testid('bag-entry-detail').classList.contains('is-busy')).toBe(true);

        pending.resolve(cascaded());
        await flush();

        expect(ctx.testid('fusion-all').textContent).toBe('Fundir tudo');
        expect(ctx.testid('bag-entry-detail').classList.contains('is-busy')).toBe(false);
    });

    it('a failed Fundir tudo gives Fundir tudo its text back', async () => {
        const ctx = createUi({ list: ladder() });
        const pending = deferred();
        ctx.heroesGateway.fuseAll.mockImplementation(() => pending.promise);
        await openKael(ctx);
        ctx.testid('fusion-all').click();
        ctx.testid('fusion-all-yes').click();

        pending.reject(new ApiError('x', { status: 409, code: 'NOTHING_TO_FUSE' }));
        await flush();

        expect(ctx.testid('fusion-all').textContent).toBe('Fundir tudo');
        expect(ctx.testid('fusion-all').disabled).toBe(false);
        expect(ctx.testid('bag-entry-detail').classList.contains('is-busy')).toBe(false);
    });

    it('a failed cascade shows the error and keeps the counts', async () => {
        const ctx = createUi({ list: ladder() });
        ctx.heroesGateway.fuseAll.mockRejectedValue(new ApiError('x', { status: 409, code: 'NOTHING_TO_FUSE' }));
        await openKael(ctx);
        const before = ctx.heroes.heroes();
        ctx.testid('fusion-all').click();

        ctx.testid('fusion-all-yes').click();
        await flush();

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível fundir as cartas.');
        expect(ctx.testid('fusion-row-kael-0').querySelector('.fusion-copies').textContent).toBe('45/3');
        expect(ctx.testid('fusion-result')).toBeNull();
        expect(ctx.testid('fusion-all-confirm')).toBeNull();
        expect(ctx.heroes.heroes()).toEqual(before);
    });

    it('an answer of the cascade after the panel was closed draws nothing', async () => {
        const ctx = createUi({ list: ladder() });
        const pending = deferred();
        ctx.heroesGateway.fuseAll.mockImplementation(() => pending.promise);
        await openKael(ctx);
        ctx.testid('fusion-all').click();
        ctx.testid('fusion-all-yes').click();

        ctx.ui.close();
        pending.resolve(cascaded());
        await flush();

        expect(ctx.query('.hero-body').childElementCount).toBe(0);
    });

    it('opening the Mochila again hides a question left open', async () => {
        const ctx = createUi({ list: ladder() });
        await openKael(ctx);
        ctx.testid('fusion-all').click();

        ctx.ui.close();
        await open(ctx, 'bag');
        ctx.testid('bag-card-kael').click();

        expect(ctx.testid('fusion-all-confirm')).toBeNull();
    });
});

describe('HeroUi bag badge', () => {
    it('has no red dot until a card drops', () => {
        const { testid } = createUi();

        expect(testid('bag-badge').hidden).toBe(true);
    });

    it('a dropped card lights the red dot on the bag button and opening the bag clears it', async () => {
        const ctx = createUi();

        ctx.ui.showDrop({ heroId: 'lyra', heroName: 'Lyra Folhaveloz', stars: 0 });

        expect(ctx.testid('bag-badge').hidden).toBe(false);
        expect(ctx.testid('hud-bag').contains(ctx.testid('bag-badge'))).toBe(true);

        await open(ctx, 'bag');

        expect(ctx.testid('bag-badge').hidden).toBe(true);
    });

    it('a card that drops while the bag is open leaves the dot off', async () => {
        const ctx = createUi();
        await open(ctx, 'bag');

        ctx.ui.showDrop({ heroId: 'lyra', heroName: 'Lyra Folhaveloz', stars: 0 });

        expect(ctx.testid('bag-badge').hidden).toBe(true);
    });

    it('a card that drops over another screen lights the dot', async () => {
        const ctx = createUi();
        await open(ctx, 'heroes');

        ctx.ui.showDrop({ heroId: 'lyra', heroName: 'Lyra Folhaveloz', stars: 0 });

        expect(ctx.testid('bag-badge').hidden).toBe(false);
    });
});

const talentTree = (levels = {}) => [
    ...[
        [ 'MINIBOSS_TIME', 'TIME', 'Tempo do miniboss', 's', 2 ], [ 'BOSS_DAMAGE', 'TIME', 'Dano contra chefes', '%', 2 ],
        [ 'PHYSICAL_BREAK', 'BREAK', 'Quebra de defesa', 'points', 1 ],
        [ 'ARMOR_PIERCE', 'BREAK', 'Perfuração de armadura', '%', 1 ],
        [ 'CLICK_DAMAGE', 'POWER', 'Dano de clique', '%', 3 ], [ 'CRIT_CHANCE', 'POWER', 'Chance de crítico', 'points', 1 ], [ 'CRIT_DAMAGE', 'POWER', 'Dano crítico', '%', 5 ],
        [ 'COMBO', 'COMBO', 'Limite de dano do combo', '%', 5 ]
    ].map(([ id, branch, label, unit, perLevel ]) => {
        const level = levels[id] ?? 0;

        return { id, branch, label, unit, perLevel, maxLevel: 10, level, value: level * perLevel, nextCost: level >= 10 ? null : 1 };
    }),
    {
        id: 'COMBO_FURY', baseId: 'COMBO_FURY', grade: 1, branch: 'COMBO', label: 'Fúria crescente', unit: 'combo-step', perLevel: 1, maxLevel: 4,
        level: levels.COMBO_FURY ?? 0, value: levels.COMBO_FURY ?? 0, nextCost: (levels.COMBO_FURY ?? 0) >= 4 ? null : 2,
        unlocked: (levels.COMBO ?? 0) >= 10, requiredId: 'COMBO', requiredLevel: 10
    }
];

const pointsOf = (available, spent = 0) => ({ earned: available + spent, spent, available });
//  What the backend answers: the tree and the points
const talentsAnswer = (levels = {}, available = 1) => ({ talents: talentTree(levels), points: pointsOf(available) });

describe('HeroUi Talentos', () => {
    //  Shows the talent in the card of the tree (no request)
    const pick = (ctx, id) => ctx.testid(`talent-${id}`).click();

    it('opens the window titled Talentos with the points medallion and the four banners', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 3) });

        await open(ctx, 'talents');

        expect(ctx.query('.hero-title').textContent).toBe('Talentos');
        expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 3');
        expect(ctx.root.flatMap((node) => [ ...node.querySelectorAll('.talent-branch-title') ]).map((node) => node.textContent)).toEqual([ 'Caça aos chefes', 'Quebra de defesa', 'Poder do clique', 'Combo' ]);
    });

    it('sends the upgrade with fromLevel 0, shows Nível 1/10 and Pontos de talento: 0', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 1) });
        ctx.talentGateway.upgrade.mockResolvedValue({ talents: talentTree({ COMBO: 1 }), points: pointsOf(0, 1) });

        await open(ctx, 'talents');
        pick(ctx, 'COMBO');
        ctx.testid('talent-upgrade-COMBO').click();
        await flush();

        expect(ctx.talentGateway.upgrade).toHaveBeenCalledWith('COMBO', 0);
        expect(ctx.testid('talent-level-COMBO').textContent).toBe('Nível 1/10');
        expect(ctx.testid('talent-effect-COMBO').textContent).toBe('Efeito: +5%');
        expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 0');
        expect(ctx.testid('talent-upgrade-COMBO').disabled).toBe(true);
    });

    it('disables every Melhorar button with 0 points even when the wallet is rich', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 0), wallet: 1_000_000 });

        await open(ctx, 'talents');
        pick(ctx, 'COMBO');

        const buttons = ctx.root.flatMap((node) => [ ...node.querySelectorAll('.talent-upgrade') ]);

        expect(buttons).toHaveLength(1);
        expect(buttons.every((button) => button.disabled)).toBe(true);
    });

    it('marks every Melhorar button aria-disabled while the request runs and clears it after', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 5) });
        let finish;

        ctx.talentGateway.upgrade.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');
        ctx.testid('talent-upgrade-CLICK_DAMAGE').click();

        const buttons = ctx.root.flatMap((node) => [ ...node.querySelectorAll('.talent-upgrade') ]);

        expect(buttons.length).toBeGreaterThan(0);
        expect(buttons.every((button) => button.getAttribute('aria-disabled') === 'true' && !button.disabled)).toBe(true);

        finish({ talents: talentTree({ CLICK_DAMAGE: 1 }), points: pointsOf(4, 1) });
        await flush();

        expect(ctx.testid('talent-upgrade-CLICK_DAMAGE').getAttribute('aria-disabled')).toBe('false');
    });

    it('says Pontos de talento insuficientes on NOT_ENOUGH_TALENT_POINTS and shows the tree the backend answered', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 1) });

        ctx.talentGateway.upgrade.mockRejectedValue(new ApiError('Not enough', { status: 409, code: 'NOT_ENOUGH_TALENT_POINTS' }));
        await open(ctx, 'talents');
        ctx.talentGateway.list.mockResolvedValue(talentsAnswer({ CLICK_DAMAGE: 2 }, 3));
        pick(ctx, 'CLICK_DAMAGE');
        ctx.testid('talent-upgrade-CLICK_DAMAGE').click();
        await flush();

        expect(ctx.query('.hero-error').textContent).toBe('Pontos de talento insuficientes');
        expect(ctx.query('.hero-error').hidden).toBe(false);
        expect(ctx.testid('talent-level-CLICK_DAMAGE').textContent).toBe('Nível 2/10');
        expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 3');
        expect(ctx.testid('talent-upgrade-CLICK_DAMAGE').disabled).toBe(false);
    });

    it('says Não foi possível melhorar o talento. on any other failure and reloads after a 409', async () => {
        const mismatch = createUi({ talentList: talentsAnswer({}, 1) });

        mismatch.talentGateway.upgrade.mockRejectedValue(new ApiError('Mismatch', { status: 409, code: 'TALENT_LEVEL_MISMATCH' }));
        await open(mismatch, 'talents');
        pick(mismatch, 'CLICK_DAMAGE');
        mismatch.testid('talent-upgrade-CLICK_DAMAGE').click();
        await flush();

        expect(mismatch.query('.hero-error').textContent).toBe('Não foi possível melhorar o talento.');
        expect(mismatch.talentGateway.list).toHaveBeenCalledTimes(2);

        const down = createUi({ talentList: talentsAnswer({}, 1) });

        down.talentGateway.upgrade.mockRejectedValue(new ApiError('down', { status: 500 }));
        await open(down, 'talents');
        pick(down, 'CLICK_DAMAGE');
        down.testid('talent-upgrade-CLICK_DAMAGE').click();
        await flush();

        expect(down.query('.hero-error').textContent).toBe('Não foi possível melhorar o talento.');
        expect(down.talentGateway.list).toHaveBeenCalledTimes(1);
    });

    describe('in place and with Shift', () => {
        const shiftDown = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', shiftKey: true }));
        const shiftUp = () => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift', shiftKey: false }));
        const bought = (levels, available, spent) => ({ talents: talentTree(levels), points: pointsOf(available, spent) });

        it('keeps the board image and the nodes after a level bought', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 1) });

            ctx.talentGateway.upgrade.mockResolvedValue(bought({ COMBO: 1 }, 0, 1));
            await open(ctx, 'talents');
            pick(ctx, 'COMBO');

            const image = ctx.query('.talent-tree-image');
            const node = ctx.testid('talent-COMBO');

            ctx.testid('talent-upgrade-COMBO').click();
            await flush();

            expect(ctx.query('.talent-tree-image')).toBe(image);
            expect(ctx.testid('talent-COMBO')).toBe(node);
            expect(ctx.testid('talent-node-level-COMBO').textContent).toBe('1/10');
            ctx.ui.destroy();
        });

        it('keeps them after a node click', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 1) });

            await open(ctx, 'talents');
            pick(ctx, 'COMBO');

            const image = ctx.query('.talent-tree-image');
            const node = ctx.testid('talent-COMBO');

            pick(ctx, 'CLICK_DAMAGE');

            expect(ctx.query('.talent-tree-image')).toBe(image);
            expect(ctx.testid('talent-COMBO')).toBe(node);
            expect(ctx.testid('talent-detail').getAttribute('data-selected-id')).toBe('CLICK_DAMAGE');
            ctx.ui.destroy();
        });

        it('keeps them after Reiniciar pontos', async () => {
            const ctx = createUi({ talentList: { talents: talentTree({ COMBO: 1 }), points: pointsOf(0, 1) } });

            ctx.talentGateway.reset.mockResolvedValue(talentsAnswer({}, 1));
            await open(ctx, 'talents');

            const image = ctx.query('.talent-tree-image');
            const node = ctx.testid('talent-COMBO');

            ctx.testid('talent-reset').click();
            await flush();

            expect(ctx.talentGateway.reset).toHaveBeenCalledTimes(1);
            expect(ctx.query('.talent-tree-image')).toBe(image);
            expect(ctx.testid('talent-COMBO')).toBe(node);
            expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 1');
            ctx.ui.destroy();
        });

        it('keeps them after the points reload', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 1) });

            await open(ctx, 'talents');

            const image = ctx.query('.talent-tree-image');
            const node = ctx.testid('talent-COMBO');

            ctx.talentGateway.list.mockResolvedValue(talentsAnswer({}, 3));
            ctx.ui.showTalentPoints();
            await flush();

            expect(ctx.query('.talent-tree-image')).toBe(image);
            expect(ctx.testid('talent-COMBO')).toBe(node);
            expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 3');
            ctx.ui.destroy();
        });

        it('Shift held: COMBO with 5 points sends one upgrade of 5 levels', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 5) });

            ctx.talentGateway.upgrade.mockResolvedValue(bought({ COMBO: 5 }, 0, 5));
            await open(ctx, 'talents');
            pick(ctx, 'COMBO');
            shiftDown();
            ctx.testid('talent-upgrade-COMBO').click();
            await flush();

            expect(ctx.talentGateway.upgrade).toHaveBeenCalledTimes(1);
            expect(ctx.talentGateway.upgrade).toHaveBeenCalledWith('COMBO', 0, 5);
            expect(ctx.testid('talent-level-COMBO').textContent).toBe('Nível 5/10');
            expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 0');
            ctx.ui.destroy();
        });

        it('a click with the event shiftKey and the Shift mode off sends 5 levels', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 5) });

            ctx.talentGateway.upgrade.mockResolvedValue(bought({ COMBO: 5 }, 0, 5));
            await open(ctx, 'talents');
            pick(ctx, 'COMBO');
            ctx.testid('talent-upgrade-COMBO').dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
            await flush();

            expect(ctx.talentGateway.upgrade).toHaveBeenCalledWith('COMBO', 0, 5);
            ctx.ui.destroy();
        });

        it('Shift held with one affordable level sends two arguments', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 1) });

            ctx.talentGateway.upgrade.mockResolvedValue(bought({ COMBO: 1 }, 0, 1));
            await open(ctx, 'talents');
            pick(ctx, 'COMBO');
            shiftDown();
            ctx.testid('talent-upgrade-COMBO').click();
            await flush();

            expect(ctx.talentGateway.upgrade).toHaveBeenCalledWith('COMBO', 0);
            expect(ctx.talentGateway.upgrade.mock.calls[0]).toHaveLength(2);
            ctx.ui.destroy();
        });

        it('a click without Shift sends one level', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 5) });

            ctx.talentGateway.upgrade.mockResolvedValue(bought({ COMBO: 1 }, 4, 1));
            await open(ctx, 'talents');
            pick(ctx, 'COMBO');
            ctx.testid('talent-upgrade-COMBO').click();
            await flush();

            expect(ctx.talentGateway.upgrade.mock.calls[0]).toEqual([ 'COMBO', 0 ]);
            ctx.ui.destroy();
        });

        it('the button text follows Shift on the same element', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 5) });

            await open(ctx, 'talents');
            pick(ctx, 'COMBO');

            const button = ctx.testid('talent-upgrade-COMBO');

            shiftDown();
            expect(ctx.testid('talent-upgrade-COMBO')).toBe(button);
            expect(button.textContent).toBe('Melhorar até o nível 5 (5 pontos)');

            shiftUp();
            expect(ctx.testid('talent-upgrade-COMBO')).toBe(button);
            expect(button.textContent).toBe('Melhorar (1 ponto)');

            shiftDown();
            window.dispatchEvent(new Event('blur'));
            expect(ctx.testid('talent-upgrade-COMBO')).toBe(button);
            expect(button.textContent).toBe('Melhorar (1 ponto)');
            ctx.ui.destroy();
        });

        it('Shift held, selecting another talent shows its Shift text at once', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 5) });

            await open(ctx, 'talents');
            pick(ctx, 'COMBO');
            shiftDown();
            pick(ctx, 'CLICK_DAMAGE');

            expect(ctx.testid('talent-upgrade-CLICK_DAMAGE').textContent).toBe('Melhorar até o nível 5 (5 pontos)');
            ctx.ui.destroy();
        });

        it('ignores a second upgrade click while the request runs', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 5) });

            ctx.talentGateway.upgrade.mockReturnValue(new Promise(() => {}));
            await open(ctx, 'talents');
            pick(ctx, 'COMBO');
            ctx.testid('talent-upgrade-COMBO').click();
            ctx.testid('talent-upgrade-COMBO').click();

            expect(ctx.talentGateway.upgrade).toHaveBeenCalledTimes(1);
            ctx.ui.destroy();
        });

        it('ignores Reiniciar pontos while an upgrade runs', async () => {
            const ctx = createUi({ talentList: { talents: talentTree({ CLICK_DAMAGE: 1 }), points: pointsOf(4, 1) } });

            ctx.talentGateway.upgrade.mockReturnValue(new Promise(() => {}));
            await open(ctx, 'talents');
            pick(ctx, 'COMBO');
            ctx.testid('talent-upgrade-COMBO').click();
            ctx.testid('talent-reset').click();

            expect(ctx.talentGateway.upgrade).toHaveBeenCalledTimes(1);
            expect(ctx.talentGateway.reset).not.toHaveBeenCalled();
            ctx.ui.destroy();
        });

        it('shows the answered tree with no error when the backend buys one level of a Shift purchase', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 5) });

            ctx.talentGateway.upgrade.mockResolvedValue(bought({ COMBO: 1 }, 4, 1));
            await open(ctx, 'talents');
            pick(ctx, 'COMBO');
            shiftDown();
            ctx.testid('talent-upgrade-COMBO').click();
            await flush();

            expect(ctx.talentGateway.upgrade).toHaveBeenCalledWith('COMBO', 0, 5);
            expect(ctx.testid('talent-level-COMBO').textContent).toBe('Nível 1/10');
            expect(ctx.query('.hero-error').hidden).toBe(true);
            ctx.ui.destroy();
        });

        it('says Pontos de talento insuficientes when a Shift purchase is refused and shows the tree read again', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 5) });

            ctx.talentGateway.upgrade.mockRejectedValue(new ApiError('Not enough', { status: 409, code: 'NOT_ENOUGH_TALENT_POINTS' }));
            await open(ctx, 'talents');
            ctx.talentGateway.list.mockResolvedValue(talentsAnswer({ COMBO: 2 }, 3));
            pick(ctx, 'COMBO');
            shiftDown();
            ctx.testid('talent-upgrade-COMBO').click();
            await flush();

            expect(ctx.query('.hero-error').textContent).toBe('Pontos de talento insuficientes');
            expect(ctx.testid('talent-level-COMBO').textContent).toBe('Nível 2/10');
            expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 3');
            ctx.ui.destroy();
        });

        it('destroy removes the Shift listeners', async () => {
            const ctx = createUi({ talentList: talentsAnswer({}, 5) });

            await open(ctx, 'talents');
            pick(ctx, 'COMBO');
            ctx.ui.destroy();
            shiftDown();

            expect(ctx.testid('talent-upgrade-COMBO').textContent).toBe('Melhorar (1 ponto)');
        });
    });

    it('clears the error line after the next successful upgrade', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 2) });

        ctx.talentGateway.upgrade.mockRejectedValueOnce(new ApiError('down', { status: 500 }));
        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');
        ctx.testid('talent-upgrade-CLICK_DAMAGE').click();
        await flush();
        ctx.talentGateway.upgrade.mockResolvedValue({ talents: talentTree({ CLICK_DAMAGE: 1 }), points: pointsOf(1, 1) });
        ctx.testid('talent-upgrade-CLICK_DAMAGE').click();
        await flush();

        expect(ctx.query('.hero-error').hidden).toBe(true);
    });

    it('says Talentos indisponíveis when the tree cannot be loaded', async () => {
        const ctx = createUi({ talentList: new ApiError('down', { status: 500 }) });

        await open(ctx, 'talents');

        expect(ctx.testid('talents-unavailable').textContent).toBe('Talentos indisponíveis');
    });

    it('does not draw the screen again after it was closed while a request ran', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 1) });
        let finish;

        ctx.talentGateway.upgrade.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');
        ctx.testid('talent-upgrade-CLICK_DAMAGE').click();
        ctx.ui.close();
        finish({ talents: talentTree({ CLICK_DAMAGE: 1 }), points: pointsOf(0, 1) });
        await flush();

        expect(ctx.query('.hero-body').childElementCount).toBe(0);
    });

    it('adds is-talents to the window on Talentos and removes it on another screen and on close', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 1) });
        const hasClass = () => ctx.query('.hero-window').classList.contains('is-talents');

        await open(ctx, 'talents');
        expect(hasClass()).toBe(true);

        await open(ctx, 'bag');
        expect(hasClass()).toBe(false);

        await open(ctx, 'talents');
        expect(hasClass()).toBe(true);

        ctx.ui.close();
        expect(hasClass()).toBe(false);
    });

    it('selects a node without a request and shows it in the card', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 1) });

        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');

        expect(ctx.talentGateway.upgrade).not.toHaveBeenCalled();
        expect(ctx.testid('talent-level-CLICK_DAMAGE').textContent).toBe('Nível 0/10');
        expect(ctx.testid('talent-CLICK_DAMAGE').getAttribute('aria-pressed')).toBe('true');
    });

    it('keeps the selected node after an upgrade', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 1) });

        ctx.talentGateway.upgrade.mockResolvedValue({ talents: talentTree({ CLICK_DAMAGE: 1 }), points: pointsOf(0, 1) });
        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');
        ctx.testid('talent-upgrade-CLICK_DAMAGE').click();
        await flush();

        expect(ctx.testid('talent-level-CLICK_DAMAGE').textContent).toBe('Nível 1/10');
        expect(ctx.testid('talent-CLICK_DAMAGE').getAttribute('aria-pressed')).toBe('true');
    });

    it('keeps the selected node after a reset', async () => {
        const ctx = createUi({ talentList: { talents: talentTree({ CLICK_DAMAGE: 1 }), points: pointsOf(0, 1) } });

        ctx.talentGateway.reset.mockResolvedValue(talentsAnswer({}, 1));
        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');
        ctx.testid('talent-reset').click();
        await flush();

        expect(ctx.talentGateway.reset).toHaveBeenCalledTimes(1);
        expect(ctx.testid('talent-level-CLICK_DAMAGE').textContent).toBe('Nível 0/10');
        expect(ctx.testid('talent-CLICK_DAMAGE').getAttribute('aria-pressed')).toBe('true');
    });

    it('keeps the selected node after the points reload', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 1) });

        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');
        ctx.talentGateway.list.mockResolvedValue(talentsAnswer({ CLICK_DAMAGE: 2 }, 3));
        ctx.ui.showTalentPoints();
        await flush();

        expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 3');
        expect(ctx.testid('talent-level-CLICK_DAMAGE').textContent).toBe('Nível 2/10');
        expect(ctx.testid('talent-CLICK_DAMAGE').getAttribute('aria-pressed')).toBe('true');
    });

    it('keeps the selected node after a refused upgrade and the reload of the 409', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 1) });

        ctx.talentGateway.upgrade.mockRejectedValue(new ApiError('Mismatch', { status: 409, code: 'TALENT_LEVEL_MISMATCH' }));
        await open(ctx, 'talents');
        ctx.talentGateway.list.mockResolvedValue(talentsAnswer({ CLICK_DAMAGE: 2 }, 3));
        pick(ctx, 'CLICK_DAMAGE');
        ctx.testid('talent-upgrade-CLICK_DAMAGE').click();
        await flush();

        expect(ctx.talentGateway.list).toHaveBeenCalledTimes(2);
        expect(ctx.testid('talent-level-CLICK_DAMAGE').textContent).toBe('Nível 2/10');
        expect(ctx.testid('talent-CLICK_DAMAGE').getAttribute('aria-pressed')).toBe('true');
    });

    it('clears the selection when Talentos opens again', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 1) });

        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');
        ctx.ui.close();
        await open(ctx, 'talents');

        expect(ctx.testid('talent-detail-empty')).not.toBeNull();
        expect(ctx.testid('talent-CLICK_DAMAGE').getAttribute('aria-pressed')).toBe('false');
    });

    //  UIP-07 AC 3: a screen opened while a request ran gives both buttons aria-disabled "false" when the request ends
    it('gives both buttons aria-disabled false when an upgrade ends after Talentos was closed and opened again', async () => {
        const ctx = createUi({ talentList: talentsAnswer({ CLICK_DAMAGE: 1 }, 2) });
        let finish;

        ctx.talentGateway.upgrade.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');
        ctx.testid('talent-upgrade-CLICK_DAMAGE').click();
        ctx.ui.close();
        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');

        expect(ctx.testid('talent-reset').getAttribute('aria-disabled')).toBe('true');
        expect(ctx.testid('talent-upgrade-CLICK_DAMAGE').getAttribute('aria-disabled')).toBe('true');

        finish({ talents: talentTree({ CLICK_DAMAGE: 2 }), points: pointsOf(1, 1) });
        await flush();

        expect(ctx.testid('talent-reset').getAttribute('aria-disabled')).toBe('false');
        expect(ctx.testid('talent-upgrade-CLICK_DAMAGE').getAttribute('aria-disabled')).toBe('false');
        ctx.ui.destroy();
    });

    it('gives both buttons aria-disabled false when a reset ends after Talentos was closed and opened again', async () => {
        const ctx = createUi({ talentList: { talents: talentTree({ CLICK_DAMAGE: 1 }), points: pointsOf(0, 1) } });
        let finish;

        ctx.talentGateway.reset.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');
        ctx.testid('talent-reset').click();
        ctx.ui.close();
        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');

        expect(ctx.testid('talent-reset').getAttribute('aria-disabled')).toBe('true');
        expect(ctx.testid('talent-upgrade-CLICK_DAMAGE').getAttribute('aria-disabled')).toBe('true');

        finish(talentsAnswer({}, 1));
        await flush();

        expect(ctx.testid('talent-reset').getAttribute('aria-disabled')).toBe('false');
        expect(ctx.testid('talent-upgrade-CLICK_DAMAGE').getAttribute('aria-disabled')).toBe('false');
        ctx.ui.destroy();
    });

    it('clears the selection when another screen is shown in between', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 1) });

        await open(ctx, 'talents');
        pick(ctx, 'CLICK_DAMAGE');
        await open(ctx, 'bag');
        await open(ctx, 'talents');

        expect(ctx.testid('talent-detail-empty')).not.toBeNull();
    });

    it('centres the tree on opening and keeps the scroll the player chose across a re-render', async () => {
        const sizes = { scrollWidth: 2048, clientWidth: 1024, scrollHeight: 1152, clientHeight: 576 };

        Object.entries(sizes).forEach(([ name, value ]) => Object.defineProperty(HTMLElement.prototype, name, { value, configurable: true }));

        try
        {
            const ctx = createUi({ talentList: talentsAnswer({}, 1) });

            await open(ctx, 'talents');
            expect([ ctx.testid('talent-tree-scroll').scrollLeft, ctx.testid('talent-tree-scroll').scrollTop ]).toEqual([ 512, 288 ]);

            ctx.testid('talent-tree-scroll').scrollLeft = 700;
            pick(ctx, 'CLICK_DAMAGE');

            expect(ctx.testid('talent-tree-scroll').scrollLeft).toBe(700);
        }
        finally
        {
            Object.keys(sizes).forEach((name) => delete HTMLElement.prototype[name]);
        }
    });

    it('removes the close art when its file is missing and keeps Fechar', async () => {
        const ctx = createUi();

        ctx.query('.hero-close-art').dispatchEvent(new Event('error'));

        expect(ctx.query('.hero-close-art')).toBeNull();
        expect(ctx.testid('hero-close').textContent).toBe('Fechar');
    });
});

describe('HeroUi leader attributes', () => {
    const weaponPiece = (extra = {}) => ({
        id: 'w1', slot: 'WEAPON', rarity: 'RARE', refine: 0, clickDamage: 3.3, affixes: [], heroId: 'kael', sellPrice: 100, refineCost: 500, ...extra
    });
    const stat = (ctx, id) => ctx.testid(`stat-${id}`).textContent;

    it('shows the panel titled Atributos de <nome> at the top of the Equipamento screen', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ weaponPiece({ heroId: null }) ] } });

        await open(ctx, 'equipment');

        expect(ctx.testid('leader-stats').querySelector('.leader-stats-title').textContent).toBe('Atributos de Hero kael');
        expect(stat(ctx, 'clickDamage')).toBe('Dano de clique: 1.0');
        expect(stat(ctx, 'critChance')).toBe('Chance de crítico: 10%');
    });

    it('counts only the pieces worn by the leader: a weapon in the bag or on another hero changes nothing', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ weaponPiece({ heroId: null }), weaponPiece({ id: 'w2', heroId: 'lyra' }) ] } });

        await open(ctx, 'equipment');

        expect(stat(ctx, 'clickDamage')).toBe('Dano de clique: 1.0');
    });

    it('counts the weapon the leader wears: 1 + 3.3 reads 4.3', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ weaponPiece() ] } });

        await open(ctx, 'equipment');

        expect(stat(ctx, 'clickDamage')).toBe('Dano de clique: 4.3');
    });

    it('shows the new numbers after the leader equips a piece, without reopening the window', async () => {
        const bagged = weaponPiece({ heroId: null });
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ bagged ] } });

        ctx.equipmentGateway.equip.mockResolvedValue({ capacity: 100, pieces: [ weaponPiece() ] });
        await open(ctx, 'equipment');
        ctx.testid('equip-piece-w1').click();
        ctx.testid('piece-equip-kael').click();
        await flush();

        expect(stat(ctx, 'clickDamage')).toBe('Dano de clique: 4.3');
        expect(ctx.testid('piece-detail')).not.toBeNull();
    });

    it('shows the old numbers after the piece is removed', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ weaponPiece() ] } });

        ctx.equipmentGateway.unequip.mockResolvedValue({ capacity: 100, pieces: [ weaponPiece({ heroId: null }) ] });
        await open(ctx, 'equipment');
        ctx.testid('equip-slot-kael-WEAPON').click();
        ctx.testid('piece-unequip').click();
        await flush();

        expect(stat(ctx, 'clickDamage')).toBe('Dano de clique: 1.0');
    });

    it('shows the new numbers after a refine', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ weaponPiece() ] } });

        ctx.equipmentGateway.refine.mockResolvedValue({ equipment: { capacity: 100, pieces: [ weaponPiece({ refine: 1, clickDamage: 3.6 }) ] }, wallet: { gold: 0, silver: 0, copper: 0 } });
        await open(ctx, 'equipment');
        ctx.testid('equip-slot-kael-WEAPON').click();
        ctx.testid('piece-refine').click();
        await flush();

        expect(stat(ctx, 'clickDamage')).toBe('Dano de clique: 4.6');
    });

    it('shows the name and the numbers of the new leader after a leader change', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ weaponPiece() ] } });

        ctx.heroesGateway.setLeader.mockResolvedValue({ leaderId: 'lyra' });
        await open(ctx, 'team');
        ctx.testid('team-slot-0').click();
        ctx.testid('leader-entry-lyra').click();
        await flush();
        //  The screen reads the heroes again when it opens: the backend now answers Lyra as the leader
        ctx.heroesGateway.list.mockResolvedValue({ ...catalog(), leaderId: 'lyra' });
        await open(ctx, 'equipment');

        expect(ctx.testid('leader-stats').querySelector('.leader-stats-title').textContent).toBe('Atributos de Hero lyra');
        expect(stat(ctx, 'clickDamage')).toBe('Dano de clique: 1.0');
    });

    it('adds the talents to the numbers', async () => {
        const talentList = { talents: [ { id: 'CRIT_CHANCE', value: 4 }, { id: 'MINIBOSS_TIME', value: 4 }, { id: 'PHYSICAL_BREAK', value: 3 } ] };
        const ctx = createUi({ talentList, equipmentList: { capacity: 100, pieces: [] } });

        await ctx.talents.load();
        await open(ctx, 'equipment');

        expect(stat(ctx, 'critChance')).toBe('Chance de crítico: 14%');
        expect(stat(ctx, 'minibossTime')).toBe('Tempo extra de miniboss: 4s');
        expect(stat(ctx, 'breakDefense')).toBe('Quebra de defesa: 3');
    });

    it('shows no panel while there is no leader', async () => {
        const ctx = createUi({ list: { leaderId: 'none', heroes: [ hero('kael', { 0: 1 }) ] }, equipmentList: { capacity: 100, pieces: [ weaponPiece({ heroId: null }) ] } });

        await open(ctx, 'equipment');

        expect(ctx.testid('leader-stats')).toBeNull();
        expect(ctx.testid('equipment-list')).not.toBeNull();
    });
});

describe('HeroUi transfer of a set', () => {
    const worn = (id, slot, heroId, extra = {}) => ({ id, slot, rarity: 'COMMON', refine: 0, clickDamage: slot === 'WEAPON' ? 3 : undefined, affixes: [], heroId, sellPrice: 100, refineCost: 500, ...extra });
    const both = () => ({ capacity: 100, pieces: [ worn('w1', 'WEAPON', 'kael'), worn('r1', 'RING', 'kael'), worn('r2', 'RING', 'lyra') ] });
    const equipped = (pieces, pieceId, heroId) => ({
        capacity: 100,
        pieces: pieces.map((p) => {
            const moved = pieces.find((candidate) => candidate.id === pieceId);

            if (p.id === pieceId) { return { ...p, heroId }; }

            return p.heroId === heroId && p.slot === moved.slot ? { ...p, heroId: null } : p;
        })
    });
    const pick = async (ctx, from = 'kael', to = 'lyra') =>
    {
        ctx.testid(`equip-transfer-${from}`).click();
        ctx.testid(`equip-transfer-${from}-to-${to}`).click();
        await flush();
    };

    it('moves the set: the pieces are under the target, the source is vazio and the displaced piece is in the bag', async () => {
        const ctx = createUi({ equipmentList: both() });
        let state = both().pieces;

        ctx.equipmentGateway.equip.mockImplementation(async (id, heroId) =>
        {
            const next = equipped(state, id, heroId);

            state = next.pieces;

            return next;
        });
        await open(ctx, 'equipment');
        await pick(ctx);

        expect(ctx.equipmentGateway.equip.mock.calls).toEqual([ [ 'w1', 'lyra' ], [ 'r1', 'lyra' ] ]);
        expect(ctx.testid('equip-slot-lyra-WEAPON').getAttribute('aria-label')).toBe('Comum Arma +0');
        expect(ctx.testid('equip-slot-lyra-RING').getAttribute('aria-label')).toBe('Comum Anel +0');
        expect(ctx.testid('equip-slot-kael-WEAPON').textContent).toBe('vazio');
        expect(ctx.testid('equip-slot-kael-RING').textContent).toBe('vazio');
        expect(ctx.testid('equip-piece-r2')).not.toBeNull();
        expect(ctx.query('.equip-bag-title').textContent).toBe('Mochila (1)');
    });

    it('says Conjunto transferido para <nome>', async () => {
        const ctx = createUi({ equipmentList: both() });

        ctx.equipmentGateway.equip.mockImplementation(async (id, heroId) => equipped(both().pieces, id, heroId));
        await open(ctx, 'equipment');
        await pick(ctx);

        expect(ctx.testid('equip-transfer-notice').textContent).toBe('Conjunto transferido para Hero lyra');
        expect(ctx.query('.hero-error').hidden).toBe(true);
    });

    it('updates the attribute panel of the leader with the gear the target got', async () => {
        const list = { capacity: 100, pieces: [ worn('w1', 'WEAPON', 'lyra', { clickDamage: 3 }) ] };
        const ctx = createUi({ equipmentList: list });

        ctx.equipmentGateway.equip.mockResolvedValue({ capacity: 100, pieces: [ worn('w1', 'WEAPON', 'kael', { clickDamage: 3 }) ] });
        await open(ctx, 'equipment');
        expect(ctx.testid('stat-clickDamage').textContent).toBe('Dano de clique: 1.0');

        await pick(ctx, 'lyra', 'kael');

        expect(ctx.testid('stat-clickDamage').textContent).toBe('Dano de clique: 4.0');
    });

    it('disables every equipment button while the transfer runs and enables them after', async () => {
        const ctx = createUi({ equipmentList: both() });
        let finish;

        ctx.equipmentGateway.equip.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
        await open(ctx, 'equipment');
        ctx.testid('equip-transfer-kael').click();
        ctx.testid('equip-transfer-kael-to-lyra').click();

        expect(ctx.root.flatMap((node) => [ ...node.querySelectorAll('.equip-screen button') ]).every((button) => button.disabled)).toBe(true);

        finish({ capacity: 100, pieces: [ worn('w1', 'WEAPON', 'lyra'), worn('r1', 'RING', 'kael'), worn('r2', 'RING', 'lyra') ] });
        ctx.equipmentGateway.equip.mockImplementation(async () => both());
        await flush();
        await flush();

        expect(ctx.testid('equip-transfer-kael').disabled).toBe(false);
        expect(ctx.testid('equip-slot-kael-WEAPON').disabled).toBe(false);
    });

    it('says Não foi possível concluir a ação. on a failure, reloads the list and shows the screen again', async () => {
        const ctx = createUi({ equipmentList: both() });

        ctx.equipmentGateway.equip.mockRejectedValue(new ApiError('down', { status: 500 }));
        await open(ctx, 'equipment');
        await pick(ctx);

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível concluir a ação.');
        expect(ctx.equipmentGateway.list).toHaveBeenCalledTimes(2);
        expect(ctx.testid('equip-transfer-notice')).toBeNull();
        expect(ctx.testid('equip-slot-kael-WEAPON').getAttribute('aria-label')).toBe('Comum Arma +0');
    });

    it('does not draw the screen again after the window was closed while the transfer ran', async () => {
        const ctx = createUi({ equipmentList: both() });
        let finish;

        ctx.equipmentGateway.equip.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
        await open(ctx, 'equipment');
        ctx.testid('equip-transfer-kael').click();
        ctx.testid('equip-transfer-kael-to-lyra').click();
        ctx.ui.close();
        finish(both());
        await flush();

        expect(ctx.query('.hero-body').childElementCount).toBe(0);
    });
});

describe('HeroUi Mapa map', () => {
    const beaten = (...stages) => ({ bosses: stages.map((stage) => ({ kind: 'MINIBOSS', stage })), chapterBossWinsLeft: 10 });
    const states = (ctx) => ctx.root.flatMap((node) => [ ...node.querySelectorAll('.farm-map .map-node') ]).map((node) => node.getAttribute('data-state'));

    it('opens the map of the chapter the player is in, titled Caminho do Capítulo <n>', async () => {
        const ctx = createUi({ farmGet: beaten(1, 2, 3) });

        ctx.hooks.mapPosition = vi.fn(() => ({ chapter: 3, stage: 4, kind: 'PHASE', stageCount: 10, completed: false }));
        ctx.ui.hooks.mapPosition = ctx.hooks.mapPosition;
        await open(ctx, 'farm');

        expect(ctx.testid('farm-map-title').textContent).toBe('Caminho do Capítulo 3');
        expect(states(ctx)).toEqual([ 'defeated', 'defeated', 'defeated', 'current', ...Array(7).fill('locked') ]);
    });

    it('assumes stage 1 of chapter 1 while the campaign has not loaded', async () => {
        const ctx = createUi({ farmGet: { bosses: [], chapterBossWinsLeft: 10 } });

        await open(ctx, 'farm');

        expect(ctx.testid('farm-map-title').textContent).toBe('Caminho do Capítulo 1');
        expect(states(ctx)).toEqual([ 'current', ...Array(10).fill('locked') ]);
        expect(ctx.testid('farm-empty').textContent).toBe('Nenhum chefe derrotado ainda.');
    });

    it('closes the window and starts the farm of a beaten stop', async () => {
        const ctx = createUi({ farmGet: beaten(1, 2) });

        await open(ctx, 'farm');
        ctx.testid('farm-entry-miniboss-2').click();

        expect(ctx.hooks.startFarm).toHaveBeenCalledWith({ kind: 'MINIBOSS', stage: 2 });
        expect(ctx.query('.hero-panel').hidden).toBe(true);
    });
});

describe('HeroUi equipment badge', () => {
    it('has no red dot until a piece drops', () => {
        const { testid } = createUi();

        expect(testid('equipment-badge').hidden).toBe(true);
    });

    it('a dropped piece lights the red dot on the Equipamento button and opening the screen clears it', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece() ] } });

        ctx.ui.showEquipmentDrop({ piece: piece(), sold: false });

        expect(ctx.testid('equipment-badge').hidden).toBe(false);
        expect(ctx.testid('hud-equipment').contains(ctx.testid('equipment-badge'))).toBe(true);

        await open(ctx, 'equipment');

        expect(ctx.testid('equipment-badge').hidden).toBe(true);
    });

    it('a piece that drops while Equipamento is open leaves the dot off', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece() ] } });
        await open(ctx, 'equipment');

        ctx.ui.showEquipmentDrop({ piece: piece(), sold: false });

        expect(ctx.testid('equipment-badge').hidden).toBe(true);
    });

    it('a piece that drops over another screen lights the dot', async () => {
        const ctx = createUi();
        await open(ctx, 'heroes');

        ctx.ui.showEquipmentDrop({ piece: piece(), sold: false });

        expect(ctx.testid('equipment-badge').hidden).toBe(false);
    });

    it('a piece sold on arrival because the bag is full leaves the dot off', () => {
        const { ui, testid } = createUi();

        ui.showEquipmentDrop({ piece: piece(), sold: true });

        expect(testid('equipment-badge').hidden).toBe(true);
    });

    it('does not touch the bag red dot, and a card does not light the equipment one', () => {
        const { ui, testid } = createUi();

        ui.showEquipmentDrop({ piece: piece(), sold: false });
        expect(testid('bag-badge').hidden).toBe(true);

        ui.showDrop({ heroId: 'lyra', heroName: 'Lyra Folhaveloz', stars: 0 });
        expect(testid('bag-badge').hidden).toBe(false);
        expect(testid('equipment-badge').hidden).toBe(false);
    });
});

describe('HeroUi gift notice', () => {
    it('showGift shows the gift text for 6000 ms and lights the Equipamento dot', () => {
        const ctx = createUi();

        ctx.ui.showGift();

        expect(ctx.testid('card-notice').textContent).toBe('Presente do Dia da Consciência Negra: Cajado da Consciência Negra na mochila!');
        expect(ctx.testid('card-notice').hidden).toBe(false);
        expect(ctx.timers.at(-1).delay).toBe(6000);
        expect(ctx.testid('equipment-badge').hidden).toBe(false);

        ctx.timers.at(-1).callback();

        expect(ctx.testid('card-notice').hidden).toBe(true);
    });

    it('showGift while Equipamento is open leaves the dot off', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece() ] } });

        await open(ctx, 'equipment');
        ctx.ui.showGift();

        expect(ctx.testid('equipment-badge').hidden).toBe(true);
    });

    it('a dropped piece notice still lasts 3000 ms', () => {
        const ctx = createUi();

        ctx.ui.showEquipmentDrop({ piece: piece(), sold: false });

        expect(ctx.timers.at(-1).delay).toBe(3000);
    });
});

describe('HeroUi talent points badge', () => {
    const badgeAfter = async (available) => {
        const ctx = createUi({ talentList: talentsAnswer({}, available) });

        await ctx.talents.load();

        return ctx.testid('talents-badge');
    };

    it('stays hidden with no points and shows no notice when points arrive', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 0) });

        await ctx.talents.load();
        expect(ctx.testid('talents-badge').hidden).toBe(true);

        ctx.talentGateway.list.mockResolvedValue(talentsAnswer({}, 2));
        ctx.ui.showTalentPoints(2);
        await flush();

        expect(ctx.testid('card-notice').hidden).toBe(true);
        expect(ctx.testid('talents-badge').hidden).toBe(false);
        expect(ctx.testid('talents-badge').textContent).toBe('2');
    });

    it('counts the available points inside the dot, "+10" from 10 on', async () => {
        expect((await badgeAfter(1)).textContent).toBe('1');
        expect((await badgeAfter(9)).textContent).toBe('9');
        expect((await badgeAfter(10)).textContent).toBe('+10');
        expect((await badgeAfter(25)).textContent).toBe('+10');
    });
});

describe('HeroUi talent points reload', () => {
    it('reads the tree again and shows the new points on the open Talentos screen', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 0) });

        await open(ctx, 'talents');
        expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 0');
        ctx.talentGateway.list.mockResolvedValue(talentsAnswer({}, 2));
        ctx.ui.showTalentPoints(2);
        await flush();

        expect(ctx.talentGateway.list).toHaveBeenCalledTimes(2);
        expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 2');
    });

    it('does not fail when the tree cannot be read again', async () => {
        const ctx = createUi({ talentList: talentsAnswer({}, 0) });

        await open(ctx, 'talents');
        ctx.talentGateway.list.mockRejectedValue(new ApiError('down', { status: 500 }));
        ctx.ui.showTalentPoints(1);
        await flush();

        expect(ctx.testid('talent-points').textContent).toBe('Pontos de talento: 0');
    });
});

describe('HeroUi card notice', () => {
    it('shows "Carta: <nome>" for 3 s', () => {
        const { ui, testid, timers } = createUi();

        ui.showDrop({ heroId: 'lyra', heroName: 'Lyra Folhaveloz', stars: 0 });

        expect(testid('card-notice').textContent).toBe('Carta: Lyra Folhaveloz');
        expect(testid('card-notice').hidden).toBe(false);
        expect(timers.map((timer) => timer.delay)).toEqual([ 3000 ]);

        timers[0].callback();

        expect(testid('card-notice').hidden).toBe(true);
    });

    it('a newer card replaces the notice and the older timer does not hide it', () => {
        const { ui, testid, timers } = createUi();

        ui.showDrop({ heroId: 'lyra', heroName: 'Lyra Folhaveloz', stars: 0 });
        ui.showDrop({ heroId: 'kael', heroName: 'Kael Raizférrea', stars: 0 });
        timers[0].callback();

        expect(testid('card-notice').textContent).toBe('Carta: Kael Raizférrea');
        expect(testid('card-notice').hidden).toBe(false);

        timers[1].callback();

        expect(testid('card-notice').hidden).toBe(true);
    });
});

const piece = (extra = {}) => ({
    id: 'r1', slot: 'RING', rarity: 'COMMON', refine: 0, heroId: null, sellPrice: 100, refineCost: 500, rerollCost: null,
    affixes: [ { type: 'CLICK_DAMAGE_PCT', value: 7 } ], ...extra
});

describe('HeroUi Equipamento', () => {
    it('loads the heroes and the pieces and lists the slots and the bag', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece(), piece({ id: 'w1', slot: 'WEAPON', clickDamage: 3, heroId: 'kael' }) ] } });

        await open(ctx, 'equipment');

        expect(ctx.equipmentGateway.list).toHaveBeenCalledTimes(1);
        expect(ctx.query('.hero-title').textContent).toBe('Equipamento');
        expect(ctx.testid('equip-hero-kael')).not.toBeNull();
        //  The pieces are tiles now: the title is the accessible name, the tooltip shows it on hover
        expect(ctx.testid('equip-slot-kael-WEAPON').getAttribute('aria-label')).toBe('Comum Arma +0');
        expect(ctx.testid('equip-piece-r1').getAttribute('aria-label')).toBe('Comum Anel +0');
        expect(ctx.testid('equip-slot-kael-RING').textContent).toBe('vazio');
    });

    it('says there is no equipment yet', async () => {
        const ctx = createUi();

        await open(ctx, 'equipment');

        expect(ctx.testid('equipment-empty').textContent).toBe('Nenhum equipamento ainda. Vença chefes para encontrar peças.');
    });

    it('says the equipment is unavailable when it cannot be loaded', async () => {
        const ctx = createUi({ equipmentList: new ApiError('down', { status: 500 }) });

        await open(ctx, 'equipment');

        expect(ctx.testid('equipment-unavailable').textContent).toBe('Equipamento indisponível');
        expect(ctx.testid('equip-hero-kael')).toBeNull();
    });

    it('shows the detail of a piece with a way back to the list', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece() ] } });

        await open(ctx, 'equipment');
        ctx.testid('equip-piece-r1').click();

        expect(ctx.testid('piece-detail')).not.toBeNull();
        expect(ctx.testid('piece-refine').textContent).toBe('Refinar (5 prata)');
        expect(ctx.testid('hero-back').hidden).toBe(false);

        ctx.testid('hero-back').click();

        expect(ctx.testid('equipment-list')).not.toBeNull();
        expect(ctx.testid('hero-back').hidden).toBe(true);
    });

    it('equips the piece on a hero and shows it worn', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece() ] } });
        ctx.equipmentGateway.equip.mockResolvedValue({ capacity: 100, pieces: [ piece({ heroId: 'lyra' }) ] });

        await open(ctx, 'equipment');
        ctx.testid('equip-piece-r1').click();
        ctx.testid('piece-equip-lyra').click();
        await flush();

        expect(ctx.equipmentGateway.equip).toHaveBeenCalledWith('r1', 'lyra');
        expect(ctx.testid('piece-worn').textContent).toBe('Equipado em Hero lyra');
    });

    it('refines the piece and shows the new level and cost', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece() ] } });
        ctx.equipmentGateway.refine.mockResolvedValue({
            equipment: { capacity: 100, pieces: [ piece({ refine: 1, refineCost: 850 }) ] }, wallet: { gold: 0, silver: 1, copper: 0 }
        });

        await open(ctx, 'equipment');
        ctx.testid('equip-piece-r1').click();
        ctx.testid('piece-refine').click();
        await flush();

        expect(ctx.equipmentGateway.refine).toHaveBeenCalledWith('r1');
        expect(ctx.query('.hero-name').textContent).toBe('Comum Anel +1');
        expect(ctx.testid('piece-refine').textContent).toBe('Refinar (8 prata 50 cobre)');
    });

    it('disables Refinar when the wallet of the scene holds less than the cost', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece() ] }, wallet: 499 });

        await open(ctx, 'equipment');
        ctx.testid('equip-piece-r1').click();

        expect(ctx.testid('piece-refine').disabled).toBe(true);
    });

    it('rerolls an affix of a piece at plus 5', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece({ refine: 5, rerollCost: 5000 }) ] } });
        ctx.equipmentGateway.reroll.mockResolvedValue({
            equipment: { capacity: 100, pieces: [ piece({ refine: 5, rerollCost: 5000, affixes: [ { type: 'CRIT_CHANCE', value: 3 } ] }) ] },
            wallet: { gold: 0, silver: 0, copper: 0 }
        });

        await open(ctx, 'equipment');
        ctx.testid('equip-piece-r1').click();
        ctx.testid('piece-reroll-0').click();
        await flush();

        expect(ctx.equipmentGateway.reroll).toHaveBeenCalledWith('r1', 0);
        expect(ctx.testid('piece-line-0').textContent).toBe('Chance de crítico +3%');
    });

    it('sells the piece and goes back to the list without it', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece(), piece({ id: 'r2' }) ] } });
        ctx.equipmentGateway.sell.mockResolvedValue({ equipment: { capacity: 100, pieces: [ piece({ id: 'r2' }) ] }, wallet: { gold: 0, silver: 1, copper: 0 } });

        await open(ctx, 'equipment');
        ctx.testid('equip-piece-r1').click();
        ctx.testid('piece-sell').click();
        await flush();

        expect(ctx.equipmentGateway.sell).toHaveBeenCalledWith('r1');
        expect(ctx.testid('equipment-list')).not.toBeNull();
        expect(ctx.testid('equip-piece-r1')).toBeNull();
        expect(ctx.testid('equip-piece-r2')).not.toBeNull();
    });

    it('shows a Portuguese error line and keeps the piece when an action is refused', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece() ] } });
        ctx.equipmentGateway.refine.mockRejectedValue(new ApiError('no copper', { status: 409, code: 'NOT_ENOUGH_COPPER' }));

        await open(ctx, 'equipment');
        ctx.testid('equip-piece-r1').click();
        ctx.testid('piece-refine').click();
        await flush();

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível concluir a ação.');
        expect(ctx.query('.hero-error').hidden).toBe(false);
        expect(ctx.testid('piece-detail')).not.toBeNull();
    });

    it('ignores an answer that arrives after the panel was closed', async () => {
        const ctx = createUi({ equipmentList: { capacity: 100, pieces: [ piece() ] } });
        ctx.equipmentGateway.sell.mockResolvedValue({ equipment: { capacity: 100, pieces: [] }, wallet: { gold: 0, silver: 0, copper: 0 } });

        await open(ctx, 'equipment');
        ctx.testid('equip-piece-r1').click();
        ctx.testid('piece-sell').click();
        ctx.ui.close();
        await flush();

        expect(ctx.query('.hero-body').childElementCount).toBe(0);
    });
});

describe('HeroUi bulk sell', () => {
    const bagged = (id, rarity, sellPrice, extra = {}) => ({ id, slot: 'RING', rarity, refine: 0, heroId: null, sellPrice, refineCost: 500, rerollCost: null, affixes: [], ...extra });
    const c1 = bagged('c1', 'COMMON', 100);
    const c2 = bagged('c2', 'COMMON', 100);
    const u1 = bagged('u1', 'UNCOMMON', 200);
    const w1 = bagged('w1', 'RARE', 100, { slot: 'WEAPON', clickDamage: 3, heroId: 'kael' });
    const list = (...pieces) => ({ capacity: 100, pieces });
    const start = async (pieces = [ c1, c2, u1, w1 ]) => {
        const ctx = createUi({ equipmentList: list(...pieces) });

        await open(ctx, 'equipment');
        ctx.testid('bulk-sell-start').click();

        return ctx;
    };
    const pick = (ctx, ...ids) => ids.forEach((id) => ctx.testid(`equip-piece-${id}`).click());
    const pressed = (ctx, id) => ctx.testid(`equip-piece-${id}`).getAttribute('aria-pressed');
    const summary = (ctx) => ctx.testid('bulk-sell-summary').textContent;

    it('Vender várias enters selection mode and a tile click selects instead of opening the piece', async () => {
        const ctx = await start();

        pick(ctx, 'c1');

        expect(ctx.testid('piece-detail')).toBeNull();
        expect(pressed(ctx, 'c1')).toBe('true');
        expect(ctx.testid('equip-piece-c1').classList.contains('is-selected')).toBe(true);
        expect(summary(ctx)).toBe('Selecionadas: 1 · Total: 1 prata');
        expect(ctx.testid('bulk-sell-start')).toBeNull();
    });

    it('a second click on a tile unselects it and disables Vender selecionadas', async () => {
        const ctx = await start();

        pick(ctx, 'c1', 'c1');

        expect(pressed(ctx, 'c1')).toBe('false');
        expect(summary(ctx)).toBe('Selecionadas: 0 · Total: 0 cobre');
        expect(ctx.testid('bulk-sell-submit').disabled).toBe(true);
    });

    it('a rarity button selects every bag piece of that rarity and a second click unselects them', async () => {
        const ctx = await start();

        ctx.testid('bulk-sell-rarity-COMMON').click();

        expect(pressed(ctx, 'c1')).toBe('true');
        expect(pressed(ctx, 'c2')).toBe('true');
        expect(pressed(ctx, 'u1')).toBe('false');
        expect(summary(ctx)).toBe('Selecionadas: 2 · Total: 2 prata');
        expect(ctx.testid('bulk-sell-rarity-COMMON').getAttribute('aria-pressed')).toBe('true');

        ctx.testid('bulk-sell-rarity-COMMON').click();

        expect(summary(ctx)).toBe('Selecionadas: 0 · Total: 0 cobre');
    });

    it('a rarity button keeps the pieces of other rarities selected', async () => {
        const ctx = await start();

        pick(ctx, 'u1');
        ctx.testid('bulk-sell-rarity-COMMON').click();

        expect(summary(ctx)).toBe('Selecionadas: 3 · Total: 4 prata');
    });

    it('worn tiles are disabled and Transferir conjunto hides in selection mode', async () => {
        const ctx = await start();

        expect(ctx.testid('equip-slot-kael-WEAPON').disabled).toBe(true);
        expect(ctx.testid('equip-transfer-kael')).toBeNull();
    });

    it('Vender selecionadas asks before selling and sends nothing', async () => {
        const ctx = await start();

        pick(ctx, 'c1', 'u1');
        ctx.testid('bulk-sell-submit').click();

        expect(ctx.testid('bulk-sell-question').textContent).toBe('Vender 2 peças por 3 prata?');
        expect(ctx.equipmentGateway.sellMany).not.toHaveBeenCalled();
        expect(ctx.testid('equip-piece-c1').disabled).toBe(true);
        expect(ctx.testid('bulk-sell-rarity-COMMON').disabled).toBe(true);
        expect(ctx.testid('bulk-sell-cancel')).toBeNull();
    });

    it('Não closes the question and keeps the selection', async () => {
        const ctx = await start();

        pick(ctx, 'c1', 'u1');
        ctx.testid('bulk-sell-submit').click();
        ctx.testid('bulk-sell-confirm-no').click();

        expect(ctx.testid('bulk-sell-question')).toBeNull();
        expect(pressed(ctx, 'c1')).toBe('true');
        expect(summary(ctx)).toBe('Selecionadas: 2 · Total: 3 prata');
        expect(ctx.testid('bulk-sell-submit')).not.toBeNull();
        expect(ctx.testid('bulk-sell-cancel')).not.toBeNull();
    });

    it('Sim, vender sells the selection in bag order in one request and shows the notice', async () => {
        const ctx = await start();

        ctx.equipmentGateway.sellMany.mockResolvedValue({ equipment: list(c2, w1), wallet: { gold: 0, silver: 3, copper: 50 }, sold: 2, earned: 300 });
        pick(ctx, 'u1', 'c1');
        ctx.testid('bulk-sell-submit').click();
        ctx.testid('bulk-sell-confirm-yes').click();
        await flush();

        expect(ctx.equipmentGateway.sellMany).toHaveBeenCalledTimes(1);
        expect(ctx.equipmentGateway.sellMany).toHaveBeenCalledWith([ 'c1', 'u1' ]);
        expect(ctx.testid('equip-sell-notice').textContent).toBe('2 peças vendidas por 3 prata');
        expect(ctx.testid('bulk-sell-bar')).toBeNull();
        expect(ctx.testid('bulk-sell-start')).not.toBeNull();
        expect(ctx.query('.equip-bag-title').textContent).toBe('Mochila (1)');
        expect(ctx.testid('equip-piece-c1')).toBeNull();
        expect(ctx.query('.hero-error').hidden).toBe(true);
    });

    it('every equipment button is disabled while the sale runs and a second click sends nothing', async () => {
        const ctx = await start();
        let finish;

        ctx.equipmentGateway.sellMany.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
        pick(ctx, 'c1');
        ctx.testid('bulk-sell-submit').click();
        ctx.testid('bulk-sell-confirm-yes').click();

        const buttons = ctx.root.flatMap((node) => [ ...node.querySelectorAll('.equip-screen button') ]);

        expect(buttons.length).toBeGreaterThan(0);
        expect(buttons.every((node) => node.disabled)).toBe(true);

        ctx.testid('bulk-sell-confirm-yes').click();

        expect(ctx.equipmentGateway.sellMany).toHaveBeenCalledTimes(1);

        finish({ equipment: list(c2, u1, w1), wallet: { gold: 0, silver: 1, copper: 0 }, sold: 1, earned: 100 });
        await flush();

        expect(ctx.testid('equip-sell-notice').textContent).toBe('1 peça vendida por 1 prata');
    });

    it('a failed sale reads the list again, shows the error and keeps only the selected pieces still in the bag', async () => {
        const ctx = await start();

        ctx.equipmentGateway.sellMany.mockRejectedValue(new ApiError('Piece not found', { status: 404, code: 'EQUIPMENT_NOT_FOUND' }));
        ctx.equipmentGateway.list.mockResolvedValue(list(c2, u1, w1));
        pick(ctx, 'c1', 'u1');
        ctx.testid('bulk-sell-submit').click();
        ctx.testid('bulk-sell-confirm-yes').click();
        await flush();

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível concluir a ação.');
        expect(ctx.query('.hero-error').hidden).toBe(false);
        expect(ctx.equipmentGateway.list).toHaveBeenCalledTimes(2);
        expect(ctx.testid('bulk-sell-bar')).not.toBeNull();
        expect(ctx.testid('equip-piece-c1')).toBeNull();
        expect(pressed(ctx, 'u1')).toBe('true');
        expect(summary(ctx)).toBe('Selecionadas: 1 · Total: 2 prata');
        expect(ctx.testid('bulk-sell-question')).toBeNull();
    });

    it('Cancelar leaves selection mode and a tile click opens the piece again', async () => {
        const ctx = await start();

        pick(ctx, 'c1');
        ctx.testid('bulk-sell-cancel').click();

        expect(ctx.testid('bulk-sell-bar')).toBeNull();
        expect(ctx.testid('bulk-sell-start')).not.toBeNull();
        expect(ctx.testid('equip-piece-c1').getAttribute('aria-pressed')).toBeNull();

        pick(ctx, 'c1');

        expect(ctx.testid('piece-detail')).not.toBeNull();
    });

    it('closing the window leaves selection mode', async () => {
        const ctx = await start();

        pick(ctx, 'c1');
        ctx.ui.close();
        await open(ctx, 'equipment');

        expect(ctx.testid('bulk-sell-bar')).toBeNull();
        expect(ctx.testid('bulk-sell-start')).not.toBeNull();
        expect(ctx.testid('equip-piece-c1').classList.contains('is-selected')).toBe(false);
    });

    it('opening another screen leaves selection mode', async () => {
        const ctx = await start();

        pick(ctx, 'c1');
        await open(ctx, 'bag');

        expect(ctx.query('.hero-title').textContent).toBe('Mochila');

        await open(ctx, 'equipment');

        expect(ctx.testid('bulk-sell-bar')).toBeNull();
        expect(ctx.testid('bulk-sell-start')).not.toBeNull();
        expect(ctx.testid('equip-piece-c1').classList.contains('is-selected')).toBe(false);
    });

    it('the answer of a sale that arrives after the window was closed draws nothing', async () => {
        const ctx = await start();
        let finish;

        ctx.equipmentGateway.sellMany.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
        pick(ctx, 'c1');
        ctx.testid('bulk-sell-submit').click();
        ctx.testid('bulk-sell-confirm-yes').click();
        ctx.ui.close();
        finish({ equipment: list(c2, u1, w1), wallet: { gold: 0, silver: 1, copper: 0 }, sold: 1, earned: 100 });
        await flush();

        expect(ctx.query('.hero-body').childElementCount).toBe(0);
    });

    it('selling every piece shows the empty text with the notice', async () => {
        const ctx = await start([ c1 ]);

        ctx.equipmentGateway.sellMany.mockResolvedValue({ equipment: list(), wallet: { gold: 0, silver: 1, copper: 0 }, sold: 1, earned: 100 });
        pick(ctx, 'c1');
        ctx.testid('bulk-sell-submit').click();
        ctx.testid('bulk-sell-confirm-yes').click();
        await flush();

        expect(ctx.testid('equip-sell-notice').textContent).toBe('1 peça vendida por 1 prata');
        expect(ctx.testid('equipment-empty')).not.toBeNull();
    });

    it('a piece dropped while selecting shows unselected and the selection stays', async () => {
        const ctx = await start();

        pick(ctx, 'c1');
        ctx.equipment.applyDrop({ piece: bagged('n1', 'RARE', 300), sold: false });
        pick(ctx, 'u1');

        expect(pressed(ctx, 'n1')).toBe('false');
        expect(pressed(ctx, 'c1')).toBe('true');
        expect(summary(ctx)).toBe('Selecionadas: 2 · Total: 3 prata');
    });
});

describe('HeroUi equipment notice', () => {
    it('shows "Equipamento encontrado: <raridade> <slot>" for 3 s', () => {
        const { ui, testid, timers } = createUi();

        ui.showEquipmentDrop({ piece: piece({ rarity: 'RARE', slot: 'WEAPON' }), sold: false });

        expect(testid('card-notice').textContent).toBe('Equipamento encontrado: Raro Arma');
        expect(testid('card-notice').hidden).toBe(false);
        expect(timers.map((timer) => timer.delay)).toEqual([ 3000 ]);

        timers[0].callback();

        expect(testid('card-notice').hidden).toBe(true);
    });

    it('a newer notice replaces it and the older timer does not hide it', () => {
        const { ui, testid, timers } = createUi();

        ui.showEquipmentDrop({ piece: piece({ rarity: 'RARE', slot: 'WEAPON' }), sold: false });
        ui.showDrop({ heroId: 'lyra', heroName: 'Lyra Folhaveloz', stars: 0 });
        timers[0].callback();

        expect(testid('card-notice').textContent).toBe('Carta: Lyra Folhaveloz');
        expect(testid('card-notice').hidden).toBe(false);
    });

    it('a card then a piece: the notice of the piece shows, lasts 3 s from its own start and the card timer does not hide it', () => {
        const { ui, testid, timers } = createUi();

        ui.showDrop({ heroId: 'lyra', heroName: 'Lyra Folhaveloz', stars: 0 });
        ui.showEquipmentDrop({ piece: piece({ rarity: 'RARE', slot: 'WEAPON' }), sold: false });

        expect(timers.map((timer) => timer.delay)).toEqual([ 3000, 3000 ]);
        expect(testid('card-notice').textContent).toBe('Equipamento encontrado: Raro Arma');

        timers[0].callback();
        expect(testid('card-notice').hidden).toBe(false);

        timers[1].callback();
        expect(testid('card-notice').hidden).toBe(true);
    });

    it('does not light the bag red dot', () => {
        const { ui, testid } = createUi();

        ui.showEquipmentDrop({ piece: piece(), sold: false });

        expect(testid('bag-badge').hidden).toBe(true);
    });
});

beforeEach(() => {
    vi.restoreAllMocks();
});

describe('HeroUi skill bar hooks', () => {
    const ownedKael = () => ({ leaderId: 'kael', heroes: [ hero('kael', { 2: 1 }), hero('lyra', { 1: 1 }) ] });

    it('calls useSkill with the slot when an unlocked slot is clicked and not for a locked slot', async () => {
        const ctx = createUi({ list: ownedKael() });
        await ctx.heroes.load();

        ctx.testid('skill-slot-1').click();
        ctx.testid('skill-slot-2').click();
        ctx.testid('skill-slot-3').click();

        expect(ctx.hooks.useSkill.mock.calls).toEqual([ [ 1 ], [ 2 ] ]);
    });

    it('writes the state of each slot from skillState on refreshSkills', async () => {
        const states = { 1: { state: 'cooling', seconds: 7 }, 2: { state: 'ready', seconds: 0 }, 3: { state: 'locked', seconds: 0 } };
        const ctx = createUi({ list: ownedKael(), skillState: (slot) => states[slot] });
        await ctx.heroes.load();

        ctx.ui.refreshSkills();

        expect(ctx.testid('skill-slot-1').getAttribute('data-state')).toBe('cooling');
        expect(ctx.testid('skill-slot-1').querySelector('.skill-slot-cooldown').textContent).toBe('7s');
        expect(ctx.testid('skill-slot-2').getAttribute('data-state')).toBe('ready');
    });

    it('shows the slots of a new leader with their states at once', async () => {
        const ctx = createUi({ list: ownedKael(), skillState: (slot) => (slot === 1 ? { state: 'cooling', seconds: 4 } : { state: 'locked', seconds: 0 }) });
        ctx.heroesGateway.setLeader.mockResolvedValue({ leaderId: 'lyra' });
        await ctx.heroes.load();

        await ctx.heroes.setLeader('lyra');

        expect(ctx.testid('skill-slot-1').getAttribute('data-state')).toBe('cooling');
        expect(ctx.testid('skill-slot-1').querySelector('.skill-slot-cooldown').textContent).toBe('4s');
    });

    it('refreshes nothing without a skillState hook or a leader', () => {
        const ctx = createUi({ list: ownedKael() });

        expect(() => ctx.ui.refreshSkills()).not.toThrow();
    });
});

describe('HeroUi drag to equip', () => {
    const worn = (id, slot, heroId, extra = {}) => ({ id, slot, rarity: 'COMMON', refine: 0, clickDamage: slot === 'WEAPON' ? 3 : undefined, affixes: [], heroId, sellPrice: 100, refineCost: 500, ...extra });
    const equipped = (pieces, pieceId, heroId) => ({
        capacity: 100,
        pieces: pieces.map((p) => {
            const moved = pieces.find((candidate) => candidate.id === pieceId);

            if (p.id === pieceId) { return { ...p, heroId }; }

            return p.heroId === heroId && p.slot === moved.slot ? { ...p, heroId: null } : p;
        })
    });
    const send = (type, target, x) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, isPrimary: true, clientX: x, clientY: 100 }));

    //  Opens Equipamento on `pieces`; the gateway equips like the backend (the old piece of the slot goes to the bag)
    const start = async (pieces, list = catalog()) => {
        const ctx = createUi({ list, equipmentList: { capacity: 100, pieces } });

        ctx.equipmentGateway.equip.mockImplementation(async (id, heroId) => equipped(pieces, id, heroId));
        await open(ctx, 'equipment');

        return ctx;
    };

    //  Press the tile, move 20 px and release over the block of `heroId`
    const dragTo = async (ctx, tileId, heroId) => {
        document.elementFromPoint = () => ctx.testid(`equip-hero-${heroId}`);
        send('pointerdown', ctx.testid(tileId), 100);
        send('pointermove', document, 120);
        send('pointerup', document, 120);
        await flush();
    };

    afterEach(() => { delete document.elementFromPoint; });

    it('equips the dragged bag piece and stays on the list', async () => {
        const ctx = await start([ worn('a1', 'AMULET', null, { rarity: 'EPIC', refine: 3 }) ]);

        await dragTo(ctx, 'equip-piece-a1', 'lyra');

        expect(ctx.equipmentGateway.equip.mock.calls).toEqual([ [ 'a1', 'lyra' ] ]);
        expect(ctx.testid('equip-slot-lyra-AMULET').getAttribute('aria-label')).toBe('Épico Amuleto +3');
        expect(ctx.testid('piece-detail')).toBeNull();
        expect(ctx.testid('equipment-list')).not.toBeNull();
        expect(ctx.query('.equip-bag-title').textContent).toBe('Mochila (0)');
    });

    it('moves the piece the hero wore in that slot to the bag', async () => {
        const ctx = await start([ worn('r1', 'RING', 'kael'), worn('u1', 'RING', null, { rarity: 'UNCOMMON' }) ]);

        await dragTo(ctx, 'equip-piece-u1', 'kael');

        expect(ctx.testid('equip-slot-kael-RING').getAttribute('aria-label')).toBe('Incomum Anel +0');
        expect(ctx.testid('equip-piece-r1')).not.toBeNull();
        expect(ctx.query('.equip-bag-title').textContent).toBe('Mochila (1)');
    });

    it('moves a worn piece from another hero and leaves that slot vazio', async () => {
        const ctx = await start([ worn('w1', 'WEAPON', 'kael') ]);

        await dragTo(ctx, 'equip-slot-kael-WEAPON', 'lyra');

        expect(ctx.equipmentGateway.equip.mock.calls).toEqual([ [ 'w1', 'lyra' ] ]);
        expect(ctx.testid('equip-slot-lyra-WEAPON').getAttribute('aria-label')).toBe('Comum Arma +0');
        expect(ctx.testid('equip-slot-kael-WEAPON').textContent).toBe('vazio');
    });

    it('updates the attribute panel of the leader', async () => {
        const ctx = await start([ worn('w1', 'WEAPON', 'lyra', { clickDamage: 3 }) ]);

        ctx.equipmentGateway.equip.mockResolvedValue({ capacity: 100, pieces: [ worn('w1', 'WEAPON', 'kael', { clickDamage: 3 }) ] });
        expect(ctx.testid('stat-clickDamage').textContent).toBe('Dano de clique: 1.0');

        await dragTo(ctx, 'equip-slot-lyra-WEAPON', 'kael');

        expect(ctx.testid('stat-clickDamage').textContent).toBe('Dano de clique: 4.0');
    });

    it('a refused equip shows the error line and the pieces where they were', async () => {
        const ctx = await start([ worn('a1', 'AMULET', null) ]);

        ctx.equipmentGateway.equip.mockRejectedValue(new Error('down'));
        await dragTo(ctx, 'equip-piece-a1', 'lyra');

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível concluir a ação.');
        expect(ctx.query('.hero-error').hidden).toBe(false);
        expect(ctx.testid('equip-piece-a1')).not.toBeNull();
        expect(ctx.testid('equip-slot-lyra-AMULET').textContent).toBe('vazio');
    });

    it('a success clears an earlier error line', async () => {
        const ctx = await start([ worn('a1', 'AMULET', null) ]);

        ctx.equipmentGateway.equip.mockRejectedValueOnce(new Error('down'));
        await dragTo(ctx, 'equip-piece-a1', 'lyra');

        expect(ctx.query('.hero-error').hidden).toBe(false);

        await dragTo(ctx, 'equip-piece-a1', 'lyra');

        expect(ctx.query('.hero-error').hidden).toBe(true);
        expect(ctx.testid('equip-slot-lyra-AMULET').getAttribute('aria-label')).toBe('Comum Amuleto +0');
    });

    it('disables the screen while the equip runs and starts no second drag', async () => {
        const ctx = await start([ worn('a1', 'AMULET', null), worn('c1', 'RING', null) ]);
        let finish;

        ctx.equipmentGateway.equip.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
        await dragTo(ctx, 'equip-piece-a1', 'lyra');

        expect([ ...ctx.query('.hero-body').querySelectorAll('button') ].every((button) => button.disabled)).toBe(true);

        await dragTo(ctx, 'equip-piece-c1', 'lyra');

        expect(ctx.equipmentGateway.equip).toHaveBeenCalledTimes(1);

        finish({ capacity: 100, pieces: [ worn('a1', 'AMULET', 'lyra'), worn('c1', 'RING', null) ] });
        await flush();

        expect(ctx.testid('equip-piece-c1').disabled).toBe(false);
    });

    //  The disabled tiles stop a second drag before it reaches dropEquip; this calls dropEquip itself, so only its own guard can stop it
    it('a drop while an equip runs sends no second request', async () => {
        const ctx = await start([ worn('a1', 'AMULET', null), worn('c1', 'RING', null) ]);
        let finish;

        ctx.equipmentGateway.equip.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
        await dragTo(ctx, 'equip-piece-a1', 'lyra');

        const second = ctx.ui.dropEquip('c1', 'lyra');

        await flush();

        expect(ctx.equipmentGateway.equip.mock.calls).toEqual([ [ 'a1', 'lyra' ] ]);

        finish({ capacity: 100, pieces: [ worn('a1', 'AMULET', 'lyra'), worn('c1', 'RING', null) ] });
        await second;
        await flush();

        expect(ctx.equipmentGateway.equip.mock.calls).toEqual([ [ 'a1', 'lyra' ] ]);
        expect(ctx.testid('equip-piece-c1')).not.toBeNull();
    });

    it('draws nothing when the window closed before the answer', async () => {
        const ctx = await start([ worn('a1', 'AMULET', null) ]);
        let finish;

        ctx.equipmentGateway.equip.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
        await dragTo(ctx, 'equip-piece-a1', 'lyra');
        ctx.ui.close();
        finish({ capacity: 100, pieces: [ worn('a1', 'AMULET', 'lyra') ] });
        await flush();

        expect(ctx.query('.hero-body').children.length).toBe(0);
        expect(ctx.query('.hero-error').hidden).toBe(true);
    });

    it('a stale answer after a close and a reopen leaves the open piece detail alone', async () => {
        const ctx = await start([ worn('a1', 'AMULET', null) ]);
        let finish;

        ctx.equipmentGateway.equip.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
        await dragTo(ctx, 'equip-piece-a1', 'lyra');
        ctx.ui.close();
        await open(ctx, 'equipment');
        //  The tiles are disabled while the equip runs, so the detail opens by the call that a press on a tile makes
        ctx.ui.render_equipment({ selected: 'a1' });

        expect(ctx.testid('piece-detail')).not.toBeNull();

        const redraw = vi.spyOn(ctx.ui, 'render_equipment');

        finish({ capacity: 100, pieces: [ worn('a1', 'AMULET', 'lyra') ] });
        await flush();

        expect(redraw).not.toHaveBeenCalled();
        expect(ctx.testid('piece-detail')).not.toBeNull();
        expect(ctx.testid('piece-worn').textContent).toBe('Na mochila');
        expect(ctx.testid('equipment-list')).toBeNull();
    });

    it('a redraw during a drag still drops on the hero under the pointer', async () => {
        const ctx = await start([ worn('a1', 'AMULET', null) ]);

        send('pointerdown', ctx.testid('equip-piece-a1'), 100);
        send('pointermove', document, 120);
        ctx.ui.render_equipment();
        document.elementFromPoint = () => ctx.testid('equip-hero-lyra');
        send('pointerup', document, 120);
        await flush();

        expect(ctx.equipmentGateway.equip.mock.calls).toEqual([ [ 'a1', 'lyra' ] ]);
        expect(document.querySelector('[data-testid="piece-drag-ghost"]')).toBeNull();
    });

    it('with one owned hero a bag piece still drops on it', async () => {
        const ctx = await start([ worn('a1', 'AMULET', null) ], { leaderId: 'kael', heroes: [ hero('kael', { 0: 3 }), hero('lyra') ] });

        expect(ctx.testid('equip-hero-lyra')).toBeNull();

        await dragTo(ctx, 'equip-piece-a1', 'kael');

        expect(ctx.equipmentGateway.equip.mock.calls).toEqual([ [ 'a1', 'kael' ] ]);
        expect(ctx.testid('equip-slot-kael-AMULET').getAttribute('aria-label')).toBe('Comum Amuleto +0');
    });

    it('the piece detail still equips with Equipar em', async () => {
        const ctx = await start([ worn('a1', 'AMULET', null) ]);

        ctx.testid('equip-piece-a1').click();
        ctx.testid('piece-equip-lyra').click();
        await flush();

        expect(ctx.equipmentGateway.equip.mock.calls).toEqual([ [ 'a1', 'lyra' ] ]);
        expect(ctx.testid('piece-worn').textContent).toBe('Equipado em Hero lyra');
    });
});

const TEAM_PRICES = [ 10000, 20000, 30000, 40000 ];
const teamOf = (overrides = {}) => ({ unlocked: true, openSlots: 1, boughtSlots: 1, slotPrices: TEAM_PRICES, allies: [ 'lyra', null, null, null ], ...overrides });
//  Every hero owned, Kael leading, and the given team
const ownedCatalog = (team) => ({ leaderId: 'kael', heroes: [ 'kael', 'lyra', 'orina', 'seraphine', 'vex' ].map((id) => hero(id, { 0: 1 })), team });
const CHAPTER_5 = { chapter: 5, stage: 1, kind: 'PHASE', stageCount: 10, completed: false };
const railIds = (ctx) => [ ...ctx.query('.hero-hud').querySelectorAll('button') ].map((button) => button.getAttribute('data-testid'));

describe('HeroUi Equipe', () => {
    it('the rail has the seven buttons with Equipe in third place while the team is locked', async () => {
        const ctx = createUi();

        await ctx.heroes.load();

        expect(railIds(ctx)).toEqual([ 'hud-heroes', 'hud-bag', 'hud-team', 'hud-equipment', 'hud-talents', 'hud-farm', 'hud-rankings' ]);
    });

    it('the rail keeps the same seven buttons once the team is unlocked', async () => {
        const ctx = createUi({ list: ownedCatalog(teamOf()) });

        await ctx.heroes.load();

        expect(railIds(ctx)).toEqual([ 'hud-heroes', 'hud-bag', 'hud-team', 'hud-equipment', 'hud-talents', 'hud-farm', 'hud-rankings' ]);
        expect(ctx.testid('hud-team').textContent).toBe('Equipe');
        expect(ctx.testid('hud-team').querySelectorAll('svg path')).toHaveLength(8);
    });

    it('the Equipe button stays when a load answers a locked team', async () => {
        const ctx = createUi({ list: ownedCatalog(teamOf()) });

        await ctx.heroes.load();
        expect(ctx.testid('hud-team')).not.toBeNull();

        ctx.heroesGateway.list.mockImplementation(() => Promise.resolve(catalog()));
        await ctx.heroes.load();

        expect(ctx.testid('hud-team')).not.toBeNull();
        expect(railIds(ctx)).toHaveLength(7);
    });

    it('the Equipe button opens the Equipe panel', async () => {
        const ctx = createUi({ list: ownedCatalog(teamOf()) });

        await ctx.heroes.load();
        await open(ctx, 'team');

        expect(ctx.query('.hero-title').textContent).toBe('Equipe');
        expect(ctx.testid('team-screen')).not.toBeNull();
        [ 0, 1, 2, 3, 4 ].forEach((slot) => expect(ctx.testid(`team-slot-${slot}`)).not.toBeNull());
    });

    it('opening Equipe reads the heroes and the equipment again', async () => {
        const ctx = createUi({ list: ownedCatalog(teamOf()) });

        await ctx.heroes.load();

        const heroCalls = ctx.heroesGateway.list.mock.calls.length;
        const equipmentCalls = ctx.equipmentGateway.list.mock.calls.length;

        await open(ctx, 'team');

        expect(ctx.heroesGateway.list.mock.calls).toHaveLength(heroCalls + 1);
        expect(ctx.equipmentGateway.list.mock.calls).toHaveLength(equipmentCalls + 1);
    });

    it('a failed Equipe load shows Não foi possível carregar.', async () => {
        const ctx = createUi({ list: ownedCatalog(teamOf()) });

        await ctx.heroes.load();
        ctx.heroesGateway.list.mockImplementation(() => Promise.reject(new ApiError('down')));
        await open(ctx, 'team');

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível carregar.');
        expect(ctx.query('.hero-error').hidden).toBe(false);
    });

    it('the Equipe screen says the team fights from chapter 5 below chapter 5', async () => {
        const ctx = createUi({ list: ownedCatalog(teamOf()), position: { ...CHAPTER_5, chapter: 3 } });

        await ctx.heroes.load();
        await open(ctx, 'team');

        expect(ctx.testid('team-status').hidden).toBe(false);
        expect(ctx.testid('team-status').textContent).toBe('A equipe luta a partir do capítulo 5.');
    });

    it('the attribute panel counts Lyra\'s passive', async () => {
        const ctx = createUi({ list: ownedCatalog(teamOf()), position: CHAPTER_5 });

        await ctx.heroes.load();
        await open(ctx, 'equipment');

        expect(ctx.testid('stat-critChance').textContent).toBe('Chance de crítico: 20%');
    });
});

describe('HeroUi Equipe editing', () => {
    const NULLS = [ null, null, null, null ];
    //  The Equipe screen of `team` is open: chapter 5, Kael leads, every hero owned
    const editing = async (team, extra = {}) =>
    {
        const ctx = createUi({ list: ownedCatalog(team), position: CHAPTER_5, ...extra });

        await ctx.heroes.load();
        await open(ctx, 'team');

        return ctx;
    };
    const click = async (ctx, id) =>
    {
        ctx.testid(id).click();
        await flush();
    };
    const selectedSlots = (ctx) => [ 1, 2, 3, 4 ].filter((slot) => ctx.testid(`team-slot-${slot}`).getAttribute('data-selected') === 'true');
    const buttons = (ctx) => [ ...ctx.testid('team-screen').querySelectorAll('button') ];
    const answer = (team, leaderId = 'kael') => ({ leaderId, team });
    const TWO_SLOTS = { openSlots: 2, boughtSlots: 2 };

    it('a click on a filled ally card selects it', async () => {
        const ctx = await editing(teamOf());

        await click(ctx, 'team-slot-1');

        expect(ctx.testid('team-slot-1').getAttribute('data-selected')).toBe('true');
        expect(ctx.testid('team-remove').disabled).toBe(false);
        expect(ctx.testid('team-make-leader').disabled).toBe(false);
    });

    it('a click on an empty bought card selects it and keeps the actions disabled', async () => {
        const ctx = await editing(teamOf({ ...TWO_SLOTS }));

        await click(ctx, 'team-slot-2');

        expect(selectedSlots(ctx)).toEqual([ 2 ]);
        expect(ctx.testid('team-remove').disabled).toBe(true);
        expect(ctx.testid('team-make-leader').disabled).toBe(true);
    });

    it('a click on another card moves the selection', async () => {
        const ctx = await editing(teamOf({ ...TWO_SLOTS }));

        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-slot-2');

        expect(selectedSlots(ctx)).toEqual([ 2 ]);
    });

    it('a click on an available hero fills the selected slot and sends PUT /team', async () => {
        const ctx = await editing(teamOf({ ...TWO_SLOTS, allies: NULLS }));

        ctx.heroesGateway.setTeam.mockResolvedValue(answer(teamOf({ ...TWO_SLOTS, allies: [ null, 'orina', null, null ] })));
        await click(ctx, 'team-slot-2');
        await click(ctx, 'team-available-orina');

        expect(ctx.heroesGateway.setTeam).toHaveBeenCalledWith([ null, 'orina', null, null ]);
        expect(ctx.testid('team-slot-2').getAttribute('data-state')).toBe('filled');
        expect(ctx.testid('team-slot-2').querySelector('.team-name').textContent).toBe('Hero orina');
        expect(selectedSlots(ctx)).toEqual([ 2 ]);
    });

    it('a click on an available hero replaces the hero of the selected filled slot', async () => {
        const ctx = await editing(teamOf());

        ctx.heroesGateway.setTeam.mockResolvedValue(answer(teamOf({ allies: [ 'orina', null, null, null ] })));
        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-available-orina');

        expect(ctx.heroesGateway.setTeam).toHaveBeenCalledWith([ 'orina', null, null, null ]);
    });

    it('with no selection an available hero goes to the first empty bought slot', async () => {
        const ctx = await editing(teamOf({ ...TWO_SLOTS }));

        ctx.heroesGateway.setTeam.mockResolvedValue(answer(teamOf({ ...TWO_SLOTS, allies: [ 'lyra', 'orina', null, null ] })));
        await click(ctx, 'team-available-orina');

        expect(ctx.heroesGateway.setTeam).toHaveBeenCalledWith([ 'lyra', 'orina', null, null ]);
    });

    it('with every bought slot full and none selected the available heroes are disabled', async () => {
        const ctx = await editing(teamOf());

        expect(ctx.testid('team-available-orina').disabled).toBe(true);

        await click(ctx, 'team-available-orina');

        expect(ctx.heroesGateway.setTeam).not.toHaveBeenCalled();
    });

    it('Remover empties the selected slot and keeps it selected', async () => {
        const ctx = await editing(teamOf());

        ctx.heroesGateway.setTeam.mockResolvedValue(answer(teamOf({ allies: NULLS })));
        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-remove');

        expect(ctx.heroesGateway.setTeam).toHaveBeenCalledWith([ null, null, null, null ]);
        expect(ctx.testid('team-slot-1').getAttribute('data-state')).toBe('empty');
        expect(ctx.testid('team-slot-1').getAttribute('data-selected')).toBe('true');
    });

    it('Tornar líder sends PUT /leader and shows the swapped team', async () => {
        const ctx = await editing(teamOf());

        ctx.heroesGateway.setLeader.mockResolvedValue(answer(teamOf({ allies: [ 'kael', null, null, null ] }), 'lyra'));
        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-make-leader');

        expect(ctx.heroesGateway.setLeader).toHaveBeenCalledWith('lyra');
        expect(ctx.testid('team-slot-0').querySelector('.team-name').textContent).toBe('Hero lyra');
        expect(ctx.testid('team-slot-1').querySelector('.team-name').textContent).toBe('Hero kael');
        expect(selectedSlots(ctx)).toEqual([]);
    });

    it('while a save runs every card, entry and action is disabled and Fechar is enabled', async () => {
        const ctx = await editing(teamOf({ ...TWO_SLOTS }));

        ctx.heroesGateway.setTeam.mockReturnValue(new Promise(() => {}));
        await click(ctx, 'team-available-orina');

        expect(buttons(ctx).length).toBeGreaterThan(0);
        expect(buttons(ctx).every((button) => button.disabled)).toBe(true);
        expect(ctx.testid('hero-close').disabled).toBe(false);
    });

    it('a failed save shows Não foi possível salvar a equipe. and reloads the heroes', async () => {
        const ctx = await editing(teamOf({ ...TWO_SLOTS }));
        const loads = ctx.heroesGateway.list.mock.calls.length;

        ctx.heroesGateway.setTeam.mockRejectedValue(new ApiError('down', { status: 409, code: 'TEAM_SLOT_NOT_BOUGHT' }));
        await click(ctx, 'team-available-orina');

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível salvar a equipe.');
        expect(ctx.query('.hero-error').hidden).toBe(false);
        expect(ctx.heroesGateway.list.mock.calls).toHaveLength(loads + 1);
        expect(ctx.testid('team-available-orina').disabled).toBe(false);
        expect(ctx.testid('team-slot-1').disabled).toBe(false);
    });

    it('a failed leader change shows Não foi possível salvar a equipe.', async () => {
        const ctx = await editing(teamOf());

        ctx.heroesGateway.setLeader.mockRejectedValue(new ApiError('down', { status: 409 }));
        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-make-leader');

        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível salvar a equipe.');
    });

    it('closing Equipe during a save keeps the answer and reopens with the stored team and every control enabled', async () => {
        const ctx = await editing(teamOf({ openSlots: 3, boughtSlots: 3, allies: [ 'lyra', null, null, null ] }));
        let finish;
        const stored = teamOf({ openSlots: 3, boughtSlots: 3, allies: [ 'lyra', 'orina', null, null ] });

        ctx.heroesGateway.setTeam.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await click(ctx, 'team-available-orina');
        ctx.ui.close();
        ctx.heroesGateway.list.mockImplementation(() => Promise.resolve(ownedCatalog(stored)));
        finish(answer(stored));
        await flush();
        await ctx.ui.show('team');

        expect(ctx.testid('team-slot-2').querySelector('.team-name').textContent).toBe('Hero orina');
        expect(ctx.testid('team-slot-3').disabled).toBe(false);
        expect(ctx.testid('team-available-seraphine').disabled).toBe(false);
        expect(ctx.testid('team-available-vex').disabled).toBe(false);
    });

    it('opening another screen during a save renders nothing for the answer', async () => {
        const ctx = await editing(teamOf({ ...TWO_SLOTS }));
        let finish;

        ctx.heroesGateway.setTeam.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await click(ctx, 'team-available-orina');
        await ctx.ui.show('heroes');
        finish(answer(teamOf({ ...TWO_SLOTS, allies: [ 'lyra', 'orina', null, null ] })));
        await flush();

        expect(ctx.testid('team-screen')).toBeNull();
        expect(ctx.testid('hero-grid')).not.toBeNull();
    });
});

describe('HeroUi Equipe purchase', () => {
    const NO_ALLIES = [ null, null, null, null ];
    const FIRST_OPEN = { openSlots: 1, boughtSlots: 0, allies: NO_ALLIES };
    //  The Equipe screen is open on a team with slot 1 open and nothing bought, a wallet of 10 000 copper
    const shopping = async (team = teamOf(FIRST_OPEN), wallet = 10000) =>
    {
        const ctx = createUi({ list: ownedCatalog(team), position: CHAPTER_5, wallet });

        await ctx.heroes.load();
        await open(ctx, 'team');

        return ctx;
    };
    const click = async (ctx, id) =>
    {
        ctx.testid(id).click();
        await flush();
    };
    const bought = (overrides = {}) => ({ team: teamOf({ ...FIRST_OPEN, boughtSlots: 1, ...overrides }), wallet: { gold: 0, silver: 0, copper: 0 } });
    const timerOf = (ctx, delay) => ctx.timers.find((timer) => timer.delay === delay);

    it('a click on the buyable slot asks Comprar a vaga 1 por 1 ouro? and sends nothing', async () => {
        const ctx = await shopping();

        await click(ctx, 'team-slot-1');

        expect(ctx.testid('team-buy-question').textContent).toBe('Comprar a vaga 1 por 1 ouro?');
        expect(ctx.heroesGateway.buySlot).not.toHaveBeenCalled();
    });

    it('Cancelar closes the dialog and sends nothing', async () => {
        const ctx = await shopping();

        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-buy-cancel');

        expect(ctx.testid('team-buy-dialog')).toBeNull();
        expect(ctx.heroesGateway.buySlot).not.toHaveBeenCalled();
    });

    it('with 9999 copper Comprar is disabled next to Moedas insuficientes', async () => {
        const ctx = await shopping(teamOf(FIRST_OPEN), 9999);

        await click(ctx, 'team-slot-1');

        expect(ctx.testid('team-buy-confirm').disabled).toBe(true);
        expect(ctx.testid('team-screen').querySelector('.team-buy-short').textContent).toBe('Moedas insuficientes');
    });

    it('Comprar sends fromSlots 0 and disables Comprar and Cancelar until the answer', async () => {
        const ctx = await shopping();

        ctx.heroesGateway.buySlot.mockReturnValue(new Promise(() => {}));
        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-buy-confirm');

        expect(ctx.heroesGateway.buySlot).toHaveBeenCalledWith(0);
        expect(ctx.testid('team-buy-confirm').disabled).toBe(true);
        expect(ctx.testid('team-buy-cancel').disabled).toBe(true);
    });

    it('a purchase closes the dialog, flashes the slot, shows the notice and selects the new empty slot', async () => {
        const ctx = await shopping();

        ctx.heroesGateway.buySlot.mockResolvedValue(bought());
        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-buy-confirm');

        expect(ctx.testid('team-buy-dialog')).toBeNull();
        expect(ctx.testid('team-slot-1').getAttribute('data-state')).toBe('empty');
        expect(ctx.testid('team-slot-1').getAttribute('data-selected')).toBe('true');
        expect(ctx.testid('team-slot-1').getAttribute('data-flash')).toBe('true');
        expect(ctx.testid('team-notice').textContent).toBe('Vaga de aliado comprada!');
        expect(ctx.testid('team-notice').hidden).toBe(false);
    });

    it('the flash ends after 400 ms and the notice after 3000 ms', async () => {
        const ctx = await shopping();

        ctx.heroesGateway.buySlot.mockResolvedValue(bought());
        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-buy-confirm');

        timerOf(ctx, 400).callback();

        expect(ctx.testid('team-slot-1').hasAttribute('data-flash')).toBe(false);
        expect(ctx.testid('team-notice').hidden).toBe(false);

        timerOf(ctx, 3000).callback();

        expect(ctx.testid('team-notice').hidden).toBe(true);
    });

    it('a purchase of slot 2 sends fromSlots 1', async () => {
        const ctx = await shopping(teamOf({ openSlots: 2, boughtSlots: 1 }), 20000);

        ctx.heroesGateway.buySlot.mockResolvedValue(bought({ openSlots: 2, boughtSlots: 2, allies: [ 'lyra', null, null, null ] }));
        await click(ctx, 'team-slot-2');
        await click(ctx, 'team-buy-confirm');

        expect(ctx.heroesGateway.buySlot).toHaveBeenCalledWith(1);
    });

    it('a failed purchase closes the dialog, shows Não foi possível comprar a vaga. and reloads the heroes', async () => {
        const ctx = await shopping();
        const loads = ctx.heroesGateway.list.mock.calls.length;

        ctx.heroesGateway.buySlot.mockRejectedValue(new ApiError('mismatch', { status: 409, code: 'TEAM_SLOT_MISMATCH' }));
        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-buy-confirm');

        expect(ctx.testid('team-buy-dialog')).toBeNull();
        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível comprar a vaga.');
        expect(ctx.heroesGateway.list.mock.calls).toHaveLength(loads + 1);
        expect(ctx.testid('team-slot-1').disabled).toBe(false);
    });

    it('closing Equipe during a purchase keeps the bought slot and shows no notice on reopening', async () => {
        const ctx = await shopping();
        let finish;

        ctx.heroesGateway.buySlot.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await click(ctx, 'team-slot-1');
        await click(ctx, 'team-buy-confirm');
        ctx.ui.close();
        ctx.heroesGateway.list.mockImplementation(() => Promise.resolve(ownedCatalog(bought().team)));
        finish(bought());
        await flush();
        await ctx.ui.show('team');

        expect(ctx.testid('team-slot-1').getAttribute('data-state')).toBe('empty');
        expect(ctx.testid('team-notice').hidden).toBe(true);
        expect(ctx.testid('team-buy-dialog')).toBeNull();
    });
});

describe('HeroUi Ranking', () => {
    const CHAPTER_4 = { chapter: 4, stage: 3, kind: 'PHASE', stageCount: 10, completed: false };
    const deferred = () => {
        const slot = {};

        slot.promise = new Promise((resolve, reject) => { slot.resolve = resolve; slot.reject = reject; });

        return slot;
    };
    const pageOf = (board) => ({ board, chapter: board === 'boss-time' ? 4 : null, entries: [], me: null });

    it('the Ranking button carries the trophy icon and its label', () => {
        const ctx = createUi();

        expect(ctx.testid('hud-rankings').textContent).toBe('Ranking');
        expect(ctx.testid('hud-rankings').querySelectorAll('svg')).toHaveLength(1);
    });

    it('the Ranking button records the click power and opens the boss board of the campaign chapter', async () => {
        const ctx = createUi({ position: CHAPTER_4 });

        await open(ctx, 'rankings');

        expect(ctx.rankingGateway.recordClickPower).toHaveBeenCalledTimes(1);
        expect(ctx.rankingGateway.get).toHaveBeenCalledWith('boss-time', 4);
        expect(ctx.query('.hero-title').textContent).toBe('Ranking');
        expect(ctx.testid('ranking-tab-boss-time').getAttribute('aria-pressed')).toBe('true');
        expect(ctx.testid('ranking-chapter-4').getAttribute('aria-pressed')).toBe('true');
    });

    it('a completed campaign opens chapter 15', async () => {
        const ctx = createUi({ position: { chapter: 15, stage: 10, kind: 'CHAPTER_BOSS', stageCount: 10, completed: true } });

        await open(ctx, 'rankings');

        expect(ctx.rankingGateway.get).toHaveBeenCalledWith('boss-time', 15);
    });

    it('a tab click shows Carregando... and then the board', async () => {
        const ctx = createUi({ position: CHAPTER_4 });
        const pending = deferred();

        await open(ctx, 'rankings');
        ctx.rankingGateway.get.mockImplementationOnce(() => pending.promise);
        ctx.testid('ranking-tab-fortune').click();

        expect(ctx.testid('ranking-loading').textContent).toBe('Carregando...');
        expect(ctx.testid('ranking-tabs')).not.toBeNull();

        pending.resolve(pageOf('fortune'));
        await flush();

        expect(ctx.testid('ranking-name').textContent).toBe('Tesouro do Bosque');
        expect(ctx.testid('ranking-loading')).toBeNull();
    });

    it('a chapter chip click loads that chapter', async () => {
        const ctx = createUi({ position: CHAPTER_4 });

        await open(ctx, 'rankings');
        ctx.testid('ranking-chapter-9').click();
        await flush();

        expect(ctx.rankingGateway.get).toHaveBeenLastCalledWith('boss-time', 9);
        expect(ctx.testid('ranking-chapter-9').getAttribute('aria-pressed')).toBe('true');
    });

    it('a failed open shows Não foi possível carregar.', async () => {
        const ctx = createUi({ position: CHAPTER_4 });

        ctx.rankingGateway.get.mockRejectedValue(new Error('down'));
        await open(ctx, 'rankings');

        expect(ctx.query('.hero-error').hidden).toBe(false);
        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível carregar.');
    });

    it('a failed tab load shows the error line and no rows, and a later success hides it', async () => {
        const ctx = createUi({ position: CHAPTER_4 });

        await open(ctx, 'rankings');
        ctx.rankingGateway.get.mockRejectedValueOnce(new Error('down'));
        ctx.testid('ranking-tab-fortune').click();
        await flush();

        expect(ctx.query('.hero-error').hidden).toBe(false);
        expect(ctx.query('.hero-error').textContent).toBe('Não foi possível carregar.');
        expect(ctx.testid('ranking-table')).toBeNull();

        ctx.testid('ranking-tab-story-time').click();
        await flush();

        expect(ctx.query('.hero-error').hidden).toBe(true);
        expect(ctx.testid('ranking-name').textContent).toBe('Travessia do Bosque');
    });

    it('closing during a tab load drops its answer', async () => {
        const ctx = createUi({ position: CHAPTER_4 });
        const pending = deferred();

        await open(ctx, 'rankings');
        ctx.rankingGateway.get.mockImplementationOnce(() => pending.promise);
        ctx.testid('ranking-tab-fortune').click();
        ctx.ui.close();
        pending.resolve(pageOf('fortune'));
        await flush();

        expect(ctx.ui.isOpen).toBe(false);
        expect(ctx.query('.hero-body').children).toHaveLength(0);
    });

    it('opening another screen during a tab load drops its answer', async () => {
        const ctx = createUi({ position: CHAPTER_4 });
        const pending = deferred();

        await open(ctx, 'rankings');
        ctx.rankingGateway.get.mockImplementationOnce(() => pending.promise);
        ctx.testid('ranking-tab-fortune').click();
        await open(ctx, 'talents');
        pending.resolve(pageOf('fortune'));
        await flush();

        expect(ctx.query('.hero-title').textContent).toBe('Talentos');
        expect(ctx.testid('ranking-screen')).toBeNull();
    });

    it('the loading line stays while the newest tab is pending when an older answer lands', async () => {
        const ctx = createUi({ position: CHAPTER_4 });
        const older = deferred();
        const newest = deferred();

        await open(ctx, 'rankings');
        ctx.rankingGateway.get.mockImplementationOnce(() => older.promise).mockImplementationOnce(() => newest.promise);
        ctx.testid('ranking-tab-story-time').click();
        ctx.testid('ranking-tab-fortune').click();
        older.resolve(pageOf('story-time'));
        await flush();

        expect(ctx.testid('ranking-loading').textContent).toBe('Carregando...');
        expect(ctx.testid('ranking-table')).toBeNull();

        newest.resolve(pageOf('fortune'));
        await flush();

        expect(ctx.testid('ranking-loading')).toBeNull();
        expect(ctx.testid('ranking-name').textContent).toBe('Tesouro do Bosque');
    });

    it('reopening shows the board and chapter shown last', async () => {
        const ctx = createUi({ position: CHAPTER_4 });

        await open(ctx, 'rankings');
        ctx.testid('ranking-tab-fortune').click();
        await flush();
        ctx.ui.close();
        await open(ctx, 'rankings');

        expect(ctx.rankingGateway.get).toHaveBeenLastCalledWith('fortune', undefined);
        expect(ctx.testid('ranking-tab-fortune').getAttribute('aria-pressed')).toBe('true');
    });
});
