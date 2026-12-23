// The fight of one encounter, frame by frame, with the real classes of the game (spec late-game-rebalance, design § Simulation).
import "./hooks.mjs";

const at = (path) => import(new URL(`../../../../game/src/domain/${path}.js`, import.meta.url));
const { SkillCombat } = await at('skills/skillCombat');
const { clickDamage } = await at('skills/skillDamage');
const { Monster, defenseOf } = await at('combat/monster');
const { AffixState, affixDefense } = await at('combat/monsterAffix');
const { Fight } = await at('combat/fight');
const { Combo } = await at('combat/combo');
const { AutoClicker } = await at('combat/autoClick');
const { leaderAttacker } = await at('combat/leaderAttacker');
const { allyAttacker, allyDamagePerClick } = await at('combat/allyAttacker');
const { landTeam } = await at('combat/allyCombat');
const { teamPassives } = await at('heroes/team');
const { clickHits } = await at('heroes/leaderBonus');
const { monsterAfterBreak, talentValue, talentComboCap, talentComboStep } = await at('talents/talents');
const { bossTimeBonusMs } = await at('equipment/equipment');
const { elementMultiplier } = await at('combat/elements');
export { elementMultiplier, defenseOf, talentValue };

export const E = [ 'FIRE', 'WATER', 'NATURE', 'LIGHT', 'DARKNESS' ];
export const HERO_ELEMENT = { kael: 'FIRE', orina: 'WATER', lyra: 'NATURE', seraphine: 'LIGHT', vex: 'DARKNESS' };

// ---- Pieces: base values as rolled, refined as Piece.value and Piece.clickDamage (Equipment.kt) ----
export const piece = (slot, refine, affixes, baseClick = null) => ({
    slot, refine, ...(baseClick ? { clickDamage: baseClick * (4 + refine) / 4 } : {}),
    affixes: Object.entries(affixes).map(([ type, base ]) => ({ type, value: Math.floor(base * (4 + refine) / 4) }))
});

// ---- Talents: TalentCatalog (Talents.kt); value at a level = perLevel x grade x level (every firstLevel = perLevel) ----
const PER_LEVEL = { BOSS_DAMAGE: 2, PHYSICAL_BREAK: 1, ARMOR_PIERCE: 1, CLICK_DAMAGE: 5, CRIT_CHANCE: 5, CRIT_DAMAGE: 15, COMBO: 5, CLICK_FLAT_DAMAGE: 1, MINIBOSS_TIME: 2 };
export const talentList = (levels) => Object.entries(levels).filter(([ , level ]) => level > 0).map(([ id, level ]) =>
{
    const [ , baseId, g ] = /^(.*?)(?:_G([23]))?$/.exec(id);

    return id === 'COMBO_FURY' ? { id, value: level } : { id, baseId, value: PER_LEVEL[baseId] * Number(g ?? 1) * level };
});
export const talentCost = (levels) => Object.entries(levels).reduce((sum, [ id, level ]) => sum + level * (id === 'COMBO_FURY' ? 2 : Number(/_G([23])$/.exec(id)?.[1] ?? 1)), 0);

export const rng = (seed) => () =>
{
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// kit = { leader, stars, pieces, talents (levels), allies: [{ id, stars, pieces }] }
export const passivesOf = (kit) => teamPassives((kit.allies ?? []).map(({ id }) => id));
export const attackerOf = (kit) => leaderAttacker({ leader: { element: HERO_ELEMENT[kit.leader], stars: kit.stars }, pieces: kit.pieces, talents: talentList(kit.talents), passives: passivesOf(kit) });
export const alliesOf = (kit) => (kit.allies ?? []).map((ally, i) => ({
    slot: i + 1, attacker: allyAttacker({ ally, pieces: ally.pieces ?? [], leaderElement: HERO_ELEMENT[kit.leader], allyFactor: passivesOf(kit).allyFactor })
}));
export const clickPower = (kit) => attackerOf(kit).baseDamage
    + (kit.allies ?? []).reduce((sum, ally) => sum + allyDamagePerClick({ ally, pieces: ally.pieces ?? [], allyFactor: passivesOf(kit).allyFactor }), 0);

// The expected damage of one click of the leader at the combo cap against the main monster (no shield, no shell, no skill effect)
export const expectedClick = (kit, enemy, { combo = true } = {}) =>
{
    const talents = talentList(kit.talents);
    const stats = monsterAfterBreak(affixDefense(enemy.stats, enemy.affix), talents, passivesOf(kit));
    const attacker = attackerOf(kit);
    const options = { attacker, buffs: [], debuffs: [], defender: stats, boss: enemy.boss, multiplier: combo ? 1 + talentComboCap(talents) / 100 : 1 };
    const normal = clickDamage({ ...options, random: () => 0.999999 }).damage;
    const critical = clickDamage({ ...options, random: () => 0, forceCritical: true }).damage;
    const chance = Math.min(100, Math.max(0, attacker.critChance - stats.critResistance)) / 100;
    const one = normal * (1 - chance) + critical * chance;

    return kit.leader === 'lyra' ? 0.7 * one + 0.3 * 2 * critical : one;
};

// enemy = { health, stats, affix, limitMs, boss, adds }. play = { manual: clicks/s, autoMs: interval or null, skills: bool }.
// shield: 'today' = every strike spends a charge; 'click' = only a click spends one (one a click), every other strike deals 0 meanwhile;
// 'pass' = as 'click' but the strikes of the team, the skills and the ticks go through.
export const fight = (kit, enemy, play, { shield = 'click', seed = 1, capMs = 1800000 } = {}) =>
{
    const random = rng(seed);
    const talents = talentList(kit.talents);
    const passives = passivesOf(kit);
    const main = new Monster(enemy.health, null, affixDefense(enemy.stats, enemy.affix));
    main.affix = enemy.affix ? new AffixState(enemy.affix) : null;
    const scene = new Fight(main, enemy.adds ?? []);
    const skills = new SkillCombat({ random, statsOf: (m) => monsterAfterBreak(scene.statsOf(m), talents, passives) });
    const attacker = attackerOf(kit);
    const allies = alliesOf(kit);
    const combo = new Combo(talentComboCap(talents), talentComboStep(talents));
    const auto = play.autoMs ? new AutoClicker(play.autoMs) : null;
    const state = { clicks: 0, shielded: 0, byClick: 0, byTeam: 0, bySkill: 0 };
    let source = 'skill';
    let spent = false;

    if (main.affix?.affix.type === 'HIT_SHIELD' && shield !== 'today')
    {
        const land = main.affix.land.bind(main.affix);

        main.affix.land = (damage) =>
        {
            if (main.affix.charges === 0) return damage;
            if (source === 'click' && !spent) { spent = true; return land(damage); }
            return shield === 'pass' && source !== 'click' ? damage : 0;
        };
    }

    const strike = () =>
    {
        const target = scene.target;
        const multiplier = 1 + combo.click() / 100;
        const hits = clickHits(kit.leader, random);
        state.clicks += 1;
        if (target === main && main.affix?.charges > 0) state.shielded += 1;
        source = 'click';
        spent = false;
        for (let hit = 0; hit < hits && !target.dead; hit++)
        {
            state.byClick += skills.click({ attacker, monster: target, main, boss: enemy.boss, multiplier, forceCritical: hits === 2 }).damage;
        }
        source = 'team';
        if (!main.dead && allies.length)
        {
            state.byTeam += landTeam({ allies, target: () => scene.target, hit: (a, t) => skills.allyHit({ attacker: a, monster: t, main, boss: enemy.boss }).damage }).damage;
        }
        source = 'skill';
    };

    // The player clicks the living adds first (the main is guarded while they live)
    const aim = () => { const add = scene.livingAdds()[0]; scene.choose(add ? add.monster : main); };
    const frame = 1000 / 60;
    let t = 0;
    let countdown = 0;
    let owed = 0;

    while (!main.dead && t < capMs)
    {
        aim();
        combo.advance(frame);
        if (auto) for (let n = auto.advance(frame); n > 0 && !main.dead; n--) { aim(); strike(); }
        owed += (play.manual ?? 0) * frame / 1000;
        while (owed >= 1 && !main.dead) { owed -= 1; aim(); strike(); }
        if (play.skills && !main.dead)
        {
            for (const slot of [ 3, 2, 1 ])
            {
                const used = skills.use({ heroId: kit.leader, slot, unlocked: kit.stars >= slot, level: 1 + (kit.stars >= slot + 3) + (kit.stars >= slot + 6), attacker, monster: main, adds: scene.livingAddMonsters(), boss: enemy.boss });
                state.bySkill += used.hits.reduce((sum, { damage }) => sum + damage, 0);
                countdown -= used.countdown.extendMs;
            }
        }
        const countdownMs = skills.countdownMs(frame);
        if (enemy.limitMs && !main.dead) main.affix?.advance(countdownMs, main);
        state.bySkill += skills.advance(frame, { monster: main, adds: scene.livingAddMonsters(), boss: enemy.boss }).hits.reduce((sum, { damage }) => sum + damage, 0);
        countdown += countdownMs;
        t += frame;
        // Never past the limit when the caller only wants to know whether it wins
        if (play.stopAtLimit && countdown > limitOf(kit, enemy)) break;
    }

    return { ...state, dead: main.dead, seconds: t / 1000, countdown: countdown / 1000, won: main.dead && (!enemy.limitMs || countdown <= limitOf(kit, enemy)) };
};

// The time limit of the encounter for this kit: BOSS_TIME affixes, Tempo do miniboss and Kael as an ally add to it (ClickerGame.showEncounter)
export const limitOf = (kit, enemy) => (enemy.limitMs ?? Infinity) + bossTimeBonusMs(kit.pieces) + (enemy.miniboss ? talentValue(talentList(kit.talents), 'MINIBOSS_TIME') * 1000 : 0) + passivesOf(kit).bossTimeMs;

export const mean = (kit, enemy, play, options = {}, runs = 40) =>
{
    const all = Array.from({ length: runs }, (_, i) => fight(kit, enemy, play, { ...options, seed: 1000 + i * 7919 }));
    const avg = (key) => all.reduce((sum, r) => sum + r[key], 0) / runs;
    const sorted = all.map((r) => r.clicks).sort((a, b) => a - b);

    return { clicks: avg('clicks'), seconds: avg('seconds'), shielded: avg('shielded'), byClick: avg('byClick'), byTeam: avg('byTeam'), bySkill: avg('bySkill'), wins: all.filter((r) => r.won).length / runs, p10: sorted[Math.floor(runs * 0.1)], p90: sorted[Math.floor(runs * 0.9)] };
};
