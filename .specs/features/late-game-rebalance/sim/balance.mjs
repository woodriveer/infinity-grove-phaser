// Balance simulation of spec late-game-rebalance (design.md § Simulation). From the repository root, Node 22.15 or later:
//
//     node .specs/features/late-game-rebalance/sim/balance.mjs             every section (the output is sim/results.txt)
//     node .specs/features/late-game-rebalance/sim/balance.mjs validate    one section: check, validate, parts, early, profiles, auto, ladder, loot, time, fit
//
// The fight runs the game's own classes frame by frame (model.mjs); the critical rolls use fixed seeds, so a second run prints the same.
// What it leaves out: the skills (active and idle numbers are an upper bound for a player who uses them; section `validate` shows how much),
// the 1.5 s between monsters except in `time`, the player's aim, and pauses. The adds die first, one after the other.
import { readFileSync } from 'node:fs';
import { REFERENCE } from './kits.mjs';
import * as m from './model.mjs';
import * as t from './tables.mjs';
import { careful, gear, greedy, kitOf, LINE, pointsAt } from './build.mjs';
import * as loot from './loot.mjs';

const WORLDS = { hoje: { table: t.TODAY, weak: 0.5, shield: 'today' }, novo: { table: t.NEXT, weak: 0.3, shield: 'click' } };
const RUNS = 20;
const STAGES = [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ];
const ACTIVE = { manual: 6 };
const run = (world, kit, enemy, play, runs = RUNS) => { globalThis.SIM_WEAK = world.weak; return m.mean(kit, enemy, { ...play, stopAtLimit: false }, { shield: world.shield, capMs: 400000 }, runs); };
const show = (r) => `${r.seconds > 399 ? '>' : ''}${Math.round(r.clicks)} cl ${r.seconds.toFixed(0)} s${r.wins >= 0.5 ? '' : ' X'}`;
const build = (kit, c) => { globalThis.SIM_WEAK = 0.3; return careful(kit, c, { db: t.db, boss: t.chapterBoss(t.TODAY, c) }); };
const line = (c, leader = 'seraphine') => build(kitOf(leader, c, ...LINE[c]), c);
const RARITIES = [ null, 'comum', 'incomum', 'raro', 'épico', 'lendário' ];
const campaign = (c, leader = c >= 6 ? 'seraphine' : 'kael') =>
{
    const { cards, rarity, refine } = loot.campaignKit(c);
    const stars = Math.floor(Math.log(Math.max(1, cards[0])) / Math.log(3) + 1e-9);

    return build(kitOf(leader, c, stars, RARITIES[rarity], refine), c);
};
const withLeader = (kit, leader) =>
{
    if (leader === kit.leader) return kit;
    const stars = { [kit.leader]: kit.stars, ...Object.fromEntries(kit.allies.map((a) => [ a.id, a.stars ])) };

    // The pieces of the leader move to the new one (equipping is free); the old leader takes the slot of the new one
    return { ...kit, leader, stars: stars[leader], allies: kit.allies.map((a) => (a.id === leader ? { id: kit.leader, stars: kit.stars } : a)) };
};

const sections = {
    check ()
    {
        const source = readFileSync(new URL('../../../../backend/src/main/kotlin/br/com/woodriver/infinity_grove_ws/domain/Chapter.kt', import.meta.url), 'utf8');
        const lists = [ ...source.matchAll(/listOf\(((?:\s*[\d_]+L,?)+)\s*\)/g) ].map(([ , body ]) => body.match(/[\d_]+(?=L)/g).map((v) => Number(v.replaceAll('_', ''))));
        const [ boss ] = lists.filter((l) => l.length === 15);
        const phase = lists.filter((l) => l.length === 10);
        const same = (table) => JSON.stringify([ phase, boss ]) === JSON.stringify([ table.phase, table.boss ]);

        console.log(`Chapter.kt = tabela de hoje: ${same(t.TODAY)}; = tabela nova: ${same(t.NEXT)}`);
        console.log('capítulo | vida do monstro de fase 1 ... 10 | fator do miniboss | chefe (hoje)');
        t.NEXT.phase.forEach((p, i) => console.log(`${i + 1} | ${p.join(' ')} | ${t.NEXT.factor[i]} | ${t.NEXT.boss[i]} (${t.TODAY.boss[i]})`));
        console.log('Carapaça que muda:', [ ...STAGES.flatMap((n) => Array.from({ length: 15 }, (_, i) => [ `${i + 1}-${n}`, t.miniboss(t.TODAY, i + 1, n).affix, t.miniboss(t.NEXT, i + 1, n).affix ])),
            ...Array.from({ length: 15 }, (_, i) => [ `chefe ${i + 1}`, t.chapterBoss(t.TODAY, i + 1).affix, t.chapterBoss(t.NEXT, i + 1).affix ]) ]
            .filter(([ , a, b ]) => a?.type === 'SHELL' && a.amount !== b.amount).map(([ at, a, b ]) => `${at}: ${a.amount} -> ${b.amount}`).join(', ') || 'nenhuma');
    },
    validate ()
    {
        const boss = t.chapterBoss(t.TODAY, 11);

        console.log(`Poder de clique do jogador de referência: modelo ${m.clickPower(REFERENCE)}, gravado 498.885; pontos de talento ${m.talentCost(REFERENCE.talents)}`);
        console.log('Chefe do capítulo 11, regras de hoje; relato: 190 cliques; tempo gravado 32.2 s com 1.5 s de entrada');
        for (const [ name, play ] of [ [ '6 cliques/s', ACTIVE ], [ '6 cliques/s com habilidades', { manual: 6, skills: true } ], [ 'só auto clique 500 ms', { autoMs: 500 } ] ])
        {
            const r = run(WORLDS.hoje, REFERENCE, boss, play, 400);
            console.log(`  ${name}: ${r.clicks.toFixed(0)} cliques (${((r.clicks / 190 - 1) * 100).toFixed(1)} %), p10 a p90 ${r.p10} a ${r.p90}, ${r.seconds.toFixed(1)} s; dano do clique ${(r.byClick / boss.health * 100).toFixed(1)} %, da equipe ${(r.byTeam / boss.health * 100).toFixed(1)} %, das habilidades ${(r.bySkill / boss.health * 100).toFixed(1)} %`);
        }
        const ten = run(WORLDS.hoje, REFERENCE, t.chapterBoss(t.TODAY, 10), { autoMs: 500 }, 200);
        const tenActive = run(WORLDS.hoje, REFERENCE, t.chapterBoss(t.TODAY, 10), ACTIVE, 200);
        console.log(`Chefe do capítulo 10 (gravado 90.4 s): ativo ${show(tenActive)}, só auto clique ${show(ten)}`);
    },
    parts ()
    {
        const boss = t.chapterBoss(t.TODAY, 11);
        const unrefined = REFERENCE.pieces.map((p) => ({ ...p, ...(p.clickDamage ? { clickDamage: p.clickDamage * 4 / (4 + p.refine) } : {}), affixes: p.affixes.map((a) => ({ ...a, value: Math.round(a.value * 4 / (4 + p.refine)) })) }));
        const none = { ...REFERENCE.talents };
        [ 'COMBO', 'COMBO_G2', 'COMBO_G3', 'COMBO_FURY' ].forEach((id) => delete none[id]);
        const rows = {
            'completo': REFERENCE,
            'aliados sem estrelas e sem peças (passivas ficam)': { ...REFERENCE, allies: REFERENCE.allies.map(({ id }) => ({ id, stars: 0 })) },
            'sem aliados (nem passivas)': { ...REFERENCE, allies: [] },
            'peças sem refino': { ...REFERENCE, pieces: unrefined },
            'só a arma, sem refino': { ...REFERENCE, pieces: unrefined.slice(0, 1) },
            'sem peças': { ...REFERENCE, pieces: [] },
            'sem os talentos de combo': { ...REFERENCE, talents: none }
        };

        console.log('O que sustenta o dano do jogador de referência no chefe 11 (regras de hoje, clique esperado com o combo no limite)');
        globalThis.SIM_WEAK = 0.5;
        const full = m.expectedClick(REFERENCE, boss);
        for (const [ name, kit ] of Object.entries(rows)) console.log(`  ${name}: ${Math.round(m.expectedClick(kit, boss))} por clique (${(m.expectedClick(kit, boss) / full).toFixed(2)}x); ${show(run(WORLDS.hoje, kit, boss, ACTIVE))}`);
        const spec = careful({ ...kitOf('kael', 11, 4, null, 0), allies: [], pieces: [ { slot: 'WEAPON', clickDamage: 7, affixes: [] } ] }, 11, { db: t.db, boss });
        console.log(`  kit do ajuste antigo (4 estrelas, arma 7, sem equipe; early-game-rebalance): ${Math.round(m.expectedClick(spec, boss))} por clique`);
        console.log('Escudo de golpes no chefe 11 (vida de hoje), jogador de referência, 6 cliques/s');
        for (const [ name, shield ] of [ [ 'hoje: todo golpe gasta', 'today' ], [ 'só o clique gasta, o resto dá 0', 'click' ], [ 'só o clique gasta, o resto passa', 'pass' ] ])
        {
            const r = run({ ...WORLDS.hoje, shield }, REFERENCE, boss, ACTIVE, 200);
            console.log(`  ${name}: ${show(r)}, ${r.shielded.toFixed(0)} cliques no escudo`);
        }
    },
    early ()
    {
        const SECOND = { kael: 'lyra', orina: 'kael', lyra: 'orina' };
        console.log('Capítulos 1 a 5, conta nova: 0 estrelas, sem peças, sem equipe, 6 cliques/s. Pior tempo / limite dos 10 minibosses e do chefe; X = parede');
        const rows = [ [ 'hoje (0,5)', WORLDS.hoje ], [ 'vida de hoje com 0,3', { ...WORLDS.novo, table: t.TODAY } ], [ 'novo (0,3)', WORLDS.novo ] ];
        for (const [ name, world ] of rows) for (const hero of Object.keys(SECOND)) for (const swap of [ false, true ])
        {
            const cells = [];
            for (let c = 1; c <= 5; c++)
            {
                if (swap && c === 1) { cells.push('-'); continue; }
                const worst = [ ...STAGES.map((n) => [ `${c}-${n}`, t.miniboss(world.table, c, n), n ]), [ `chefe`, t.chapterBoss(world.table, c), 11 ] ].map(([ at, enemy, n ]) =>
                {
                    const times = (swap ? [ hero, SECOND[hero] ] : [ hero ]).map((leader) => run(world, buildAt({ leader, stars: 0, pieces: [], allies: [], talents: {} }, c, n, enemy, world), enemy, ACTIVE, 6).seconds);
                    return [ at, Math.min(...times) / (enemy.limitMs / 1000) ];
                }).reduce((a, b) => (b[1] > a[1] ? b : a));
                cells.push(`${worst[0]} ${(worst[1] * 100).toFixed(0)}%${worst[1] > 1 ? ' X' : ''}`);
            }
            console.log(`  ${name.padEnd(21)} ${hero.padEnd(5)} ${swap ? `ou ${SECOND[hero]}`.padEnd(9) : 'sozinho  '} ${cells.map((v) => v.padEnd(14)).join('')}`);
        }
        const boss = t.chapterBoss(t.NEXT, 5);
        console.log(`  chefe 5 com o kit que a campanha deixa: ${show(run(WORLDS.novo, campaign(5), boss, ACTIVE))}`);
    },
    profiles ()
    {
        const reference = { 'referência, kit atual (Kael)': [ () => REFERENCE, ACTIVE ], 'referência, melhor líder por luta': [ () => REFERENCE, ACTIVE, true ], 'referência, talentos refeitos, melhor líder': [ (c) => build(REFERENCE, c), ACTIVE, true ] };
        const others = { 'quem farma (linha de farm)': [ line, ACTIVE ], 'só campanha, ativo': [ campaign, ACTIVE ], 'parado, 500 ms, só campanha': [ campaign, { autoMs: 500 } ], 'parado, 500 ms, linha de farm': [ line, { autoMs: 500 } ] };
        for (const [ name, [ kitAt, play, swap ] ] of Object.entries({ ...reference, ...others }))
        {
            console.log(`\n${name} | fase (média) | miniboss mediano | miniboss mais lento | minibosses perdidos | chefe`);
            const first = name.startsWith('referência') ? 10 : kitAt === campaign ? 2 : 6;
            for (let c = first; c <= 15; c++) for (const [ label, world ] of Object.entries(WORLDS)) console.log(`  ${String(c).padStart(2)} ${label} | ${row(kitAt(c), c, world, play, swap)}`);
        }
    },
    auto ()
    {
        console.log('Auto clique, sem clicar, regras novas: capítulos em que todo miniboss e o chefe caem no tempo');
        const top = (leader = 'seraphine') => (c) => build({ ...kitOf(leader, c, 9, 'lendário', 10), allies: kitOf(leader, c, 9, 'lendário', 10).allies.map((a) => ({ ...a, stars: 9 })) }, c);
        for (const [ level, ms, crystals ] of [ [ 0, 500, 0 ], [ 1, 250, 10 ], [ 2, 150, 35 ], [ 3, 100, 85 ], [ 4, 50, 185 ] ])
        {
            for (const [ name, kitAt ] of [ [ 'só campanha', campaign ], [ 'linha de farm', line ], [ 'kit máximo (9 estrelas, lendário +10)', top() ] ])
            {
                const ok = [];
                const bad = [];
                for (let c = 6; c <= 15; c++)
                {
                    const kit = kitAt(c);
                    const lost = [ ...STAGES.map((n) => [ `${c}-${n}`, t.miniboss(t.NEXT, c, n) ]), [ `chefe ${c}`, t.chapterBoss(t.NEXT, c) ] ].filter(([ , enemy ]) => run(WORLDS.novo, kit, enemy, { autoMs: ms }, 6).wins < 0.5);
                    (lost.length ? bad : ok).push(lost.length ? `${c} (${lost.length})` : c);
                }
                console.log(`  nível ${level}, ${ms} ms, ${crystals} cristais, ${name}: passa ${ok.join(' ') || 'nenhum'}; perde ${bad.join(' ') || 'nenhum'}`);
            }
        }
        for (const [ , ms ] of [ [ 0, 500 ], [ 1, 250 ], [ 4, 50 ] ]) console.log(`  chefe 15 com o kit máximo a ${ms} ms: ${show(run(WORLDS.novo, top()(15), t.chapterBoss(t.NEXT, 15), { autoMs: ms }))}; chefe 12 com a linha: ${show(run(WORLDS.novo, line(12), t.chapterBoss(t.NEXT, 12), { autoMs: ms }))}`);
    },
    ladder ()
    {
        console.log('Jogador de referência, regras novas, 6 cliques/s, melhor líder por luta: lutas perdidas de 11 em cada capítulo, por passo de farm');
        const step = (stars, pieces) => ({ ...REFERENCE, stars, pieces, allies: REFERENCE.allies.map((a) => ({ ...a, stars: Math.max(a.stars, stars - 1) })) });
        const ring = [ ...REFERENCE.pieces.slice(0, 3), m.piece('RING', 10, { CRIT_CHANCE: 4, BOSS_DAMAGE_PCT: 11 }) ];
        const steps = { 'kit atual': REFERENCE, 'anel +10': { ...REFERENCE, pieces: ring }, '4 estrelas, raro +10': step(4, gear('raro', 10)), '5 estrelas, épico +10': step(5, gear('épico', 10)), '6 estrelas, lendário +10': step(6, gear('lendário', 10)), '9 estrelas, lendário +10': step(9, gear('lendário', 10)) };
        for (const c of [ 11, 12, 15 ])
        {
            globalThis.SIM_WEAK = 0.5;
            const [ now, after ] = [ REFERENCE, build(REFERENCE, c) ].map((kit) => { globalThis.SIM_WEAK = 0.5; return m.expectedClick(kit, t.chapterBoss(t.TODAY, c)); });
            console.log(`  clique esperado no chefe ${c}, Kael, elementos de hoje: ${Math.round(now)}; com os talentos refeitos ${Math.round(after)} (${(after / now).toFixed(1)}x)`);
        }
        for (const respec of [ false, true ]) for (const [ name, kit ] of Object.entries(steps))
        {
            const cells = [ 11, 12, 13, 14, 15 ].map((c) =>
            {
                const lost = [ ...STAGES.map((n) => [ String(n), t.miniboss(t.NEXT, c, n) ]), [ 'chefe', t.chapterBoss(t.NEXT, c) ] ].filter(([ , enemy ]) => best(respec ? build(kit, c) : kit, enemy, WORLDS.novo, ACTIVE, true, 6).wins < 0.5).map(([ at ]) => at);
                return `${c}: ${lost.length ? `${lost.length} (${lost.join(' ')})` : 'passa'}`;
            });
            console.log(`  ${respec ? 'talentos refeitos' : 'talentos de hoje '} ${name.padEnd(25)} ${cells.join(' | ')}`);
        }
    },
    loot ()
    {
        console.log('O que a campanha sozinha deixa ao entrar no capítulo c (mediana de 1001 contas): cartas do herói inicial, raridade por espaço, refino das 4 peças');
        for (let c = 2; c <= 15; c++) { const k = loot.campaignKit(c); console.log(`  ${c}: ${k.cards[0]} cartas, ${k.rarities.map((r) => RARITIES[r] ?? 'vazio').join(' / ')}, +${k.refine}`); }
        console.log('Vitórias médias até ter os 4 espaços da raridade ou melhor:');
        for (const [ kind, name ] of [ [ 'miniboss', 'miniboss (capítulo 4+)' ], [ 'boss', 'chefe (capítulo 5+, 10 por dia)' ] ]) for (const r of kind === 'boss' ? [ 3, 4, 5 ] : [ 2, 3 ]) console.log(`  ${name}, ${RARITIES[r]}: ${loot.winsForSet(kind, r).toFixed(0)}`);
        console.log('Trocas de atributo médias (5000 cobre cada, a partir de +5) para 4 peças com os atributos do kit:', [ 2, 3, 4, 5 ].map((r) => `${RARITIES[r]} ${[ 'WEAPON', 'ARMOR', 'RING', 'AMULET' ].reduce((sum, s) => sum + loot.rerollsFor(s, r), 0).toFixed(1)}`).join(', '));
        console.log('Linha de farm: cartas do líder, vitórias no miniboss 10 (70 %), cobre do refino das 4 peças, vitórias que pagam esse cobre (miniboss 14 x fator)');
        for (const [ c, [ stars, rarity, refine ] ] of Object.entries(LINE))
        {
            const copper = 4 * loot.refineTotal(RARITIES.indexOf(rarity), refine);
            console.log(`  ${c}: ${stars} estrelas = ${loot.cardsFor(stars)} cartas, ${Math.ceil(loot.cardsFor(stars) / 0.7)} vitórias; ${rarity} +${refine} = ${copper} cobre, ${Math.ceil(copper / (loot.COPPER.miniboss * loot.coinFactor(Number(c) - 1)))} vitórias no capítulo ${c - 1}`);
        }
        for (const s of [ 4, 5, 6, 7, 8, 9 ]) console.log(`  ${s} estrelas: ${loot.cardsFor(s)} cartas, ${Math.ceil(loot.cardsFor(s) / 0.7)} vitórias, ${(Math.ceil(loot.cardsFor(s) / 0.7) * 6 / 3600).toFixed(1)} h a uma vitória paga a cada 6 s`);
        for (const [ r, f ] of [ [ 3, 10 ], [ 4, 10 ], [ 5, 10 ] ]) console.log(`  4 peças ${RARITIES[r]} +${f}: ${4 * loot.refineTotal(r, f)} cobre`);
    },
    time ()
    {
        console.log('Minutos de luta por capítulo (8 fases por estágio, 1.5 s entre monstros), 6 cliques/s ou auto 500 ms; sem contar derrotas nem farm');
        const minutes = (kit, c, world, play) => (STAGES.reduce((sum, n) => sum + 8 * (run(world, kit, t.phaseMonster(world.table, c, n), play, 4).seconds + 1.5) + run(world, kit, t.miniboss(world.table, c, n), play, 4).seconds + 1.5, 0)
            + run(world, kit, t.chapterBoss(world.table, c), play, 6).seconds + 1.5) / 60;
        for (const [ name, kitAt, play, from ] of [ [ 'só campanha, ativo', campaign, ACTIVE, 1 ], [ 'linha de farm, ativo', line, ACTIVE, 6 ], [ 'linha de farm, parado 500 ms', line, { autoMs: 500 }, 6 ] ])
        {
            for (const [ label, world ] of Object.entries(WORLDS)) console.log(`  ${name}, ${label}: ${Array.from({ length: 16 - from }, (_, i) => i + from).map((c) => `${c}: ${minutes(c === 1 ? buildAt({ leader: 'kael', stars: 0, pieces: [], allies: [], talents: {} }, 1, 5, t.miniboss(world.table, 1, 5), world) : kitAt(c), c, world, play).toFixed(1)}`).join('  ')}`);
        }
    },
    fit ()
    {
        const MINI = { 6: 18, 7: 24, 8: 24, 9: 30, 10: 30, 11: 32, 12: 35, 13: 35, 14: 35, 15: 35 };
        const BOSS = { 6: 50, 7: 50, 8: 50, 9: 50, 10: 60, 11: 65, 12: 65, 13: 70, 14: 70, 15: 75 };
        console.log('Teto do ajuste, linha de farm a 6 cliques/s: maior fator inteiro com o miniboss mais lento no alvo, maior chefe no alvo');
        for (let c = 6; c <= 15; c++)
        {
            const kit = line(c);
            let factor = 0;
            for (let f = 3; f <= 80; f++)
            {
                const table = { ...t.NEXT, factor: t.NEXT.factor.map((v, i) => (i === c - 1 ? f : v)) };
                if (Math.max(...STAGES.map((n) => run(WORLDS.novo, kit, t.miniboss(table, c, n), ACTIVE, 6).seconds)) > MINI[c]) break;
                factor = f;
            }
            let [ lo, hi ] = [ 1e4, 1e9 ];
            for (let i = 0; i < 24; i++) { const mid = Math.sqrt(lo * hi); if (run(WORLDS.novo, kit, { ...t.chapterBoss(t.NEXT, c), health: mid }, ACTIVE).seconds <= BOSS[c]) lo = mid; else hi = mid; }
            console.log(`  ${c}: alvo ${MINI[c]} s, fator até ${factor} (usado ${t.NEXT.factor[c - 1]}); alvo ${BOSS[c]} s, chefe até ${Math.floor(lo)} (usado ${t.NEXT.boss[c - 1]})`);
        }
    }
};

function buildAt (kit, c, n, enemy, world) { globalThis.SIM_WEAK = world.weak; return { ...kit, talents: greedyAt(kit, c, n, enemy) }; }
function best (kit, enemy, world, play, swap, runs)
{
    globalThis.SIM_WEAK = world.weak;
    const leader = swap ? [ kit.leader, ...kit.allies.map(({ id }) => id) ].map((id) => withLeader(kit, id)).reduce((a, b) => (m.expectedClick(b, enemy) > m.expectedClick(a, enemy) ? b : a)) : kit;

    return run(world, leader, enemy, play, runs);
}
function row (kit, c, world, play, swap)
{
    const phases = [ 1, 2, 3, 4, 5 ].map((n) => best(kit, t.phaseMonster(world.table, c, n), world, play, swap, 4));
    const minis = STAGES.map((n) => ({ at: `${c}-${n}`, ...best(kit, t.miniboss(world.table, c, n), world, play, swap, 10) })).sort((a, b) => a.seconds - b.seconds);
    const lost = minis.filter((r) => r.wins < 0.5).map((r) => r.at).sort((a, b) => a.split('-')[1] - b.split('-')[1]);
    const avg = (key) => phases.reduce((sum, r) => sum + r[key], 0) / 5;

    return `${avg('clicks').toFixed(0)} cl ${avg('seconds').toFixed(1)} s | ${show(minis[4])} | ${minis[9].at} ${show(minis[9])} | ${lost.length ? lost.join(' ') : 'nenhum'} | ${show(best(kit, t.chapterBoss(world.table, c), world, play, swap, RUNS))}`;
}

function greedyAt (kit, c, n, enemy) { return greedy(kit, pointsAt(c, n), [ enemy ]); }

const wanted = process.argv.slice(2);
for (const name of wanted.length ? wanted : Object.keys(sections)) { console.log(`\n== ${name} ==`); sections[name](); }
