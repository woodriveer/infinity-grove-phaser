//  The game-side mirror of the player's campaign position and its transition rules. The backend is the source of
//  truth (ADR 0006); the game applies the same rules at once so play never waits for the network.
//  Pure JavaScript: no Phaser, so every rule is unit-tested.
//
//  Built from the backend progress payload:
//  { chapter, stage, encounter, phase, completed,
//    definition: { bossHealth, bossTimeLimitMs, boss, bossDropRuleId, bossAffix,
//                  stages: [{ number, phasesPerStage, monsterHealth, minibossHealth, minibossTimeLimitMs, monster, miniboss, monsterDropRuleId, minibossDropRuleId,
//                            minibossAffix }] } }
//  where boss, monster and miniboss are { element, defense, critResistance }; a payload without them means DEFAULT_STATS. The drop rule ids name the wallet queue a kill takes its copper from,
//  and each stage may carry adds: [{ health, defenseBuff }] (spec miniboss-adds); a miniboss (stage.minibossAffix) and a chapter boss (bossAffix) may
//  carry an affix { type, amount, periodMs } (spec early-game-rebalance), read by affixOf: a missing or malformed one means none
import { addsOf } from '../combat/adds';
import { DEFAULT_STATS } from '../combat/monster';
import { affixOf } from '../combat/monsterAffix';
import { bossLabel } from '../heroes/heroes';

export const PHASE = 'PHASE';
export const MINIBOSS = 'MINIBOSS';
export const CHAPTER_BOSS = 'CHAPTER_BOSS';

//  The kind of an encounter that fights a defeated boss again; it never moves the campaign
export const FARM = 'FARM';

//  The HUD label of a farm fight: `Rever chefe: <boss>`, plus ` (Capítulo <n>)` when the boss belongs to another chapter than the campaign's
export const farmLabel = (boss) => `Rever chefe: ${bossLabel(boss)}${Number.isInteger(boss.chapter) ? ` (Capítulo ${boss.chapter})` : ''}`;

//  A boss already beaten, fought again with the numbers of `definition` (the payload shape of the header comment): the health, stats
//  and time limit of the boss it is, and its drop rule: a farm win drops the copper of that boss. Throws `Unknown stage: <n>` / `Unknown boss: <kind>`.
export const farmEncounterOf = (definition, boss) =>
{
    const { kind, stage } = boss;
    let health;
    let stats;
    let timeLimitMs;
    let adds = [];
    let affix = null;
    let dropRuleId;

    if (kind === MINIBOSS)
    {
        const stageDefinition = definition.stages.find((item) => item.number === stage);

        if (!stageDefinition)
        {
            throw new Error(`Unknown stage: ${stage}`);
        }

        ({ minibossHealth: health, minibossTimeLimitMs: timeLimitMs } = stageDefinition);
        stats = stageDefinition.miniboss ?? DEFAULT_STATS;
        adds = addsOf(stageDefinition);
        affix = affixOf(stageDefinition.minibossAffix);
        dropRuleId = stageDefinition.minibossDropRuleId;
    }
    else if (kind === CHAPTER_BOSS)
    {
        ({ bossHealth: health, bossTimeLimitMs: timeLimitMs } = definition);
        stats = definition.boss ?? DEFAULT_STATS;
        affix = affixOf(definition.bossAffix);
        dropRuleId = definition.bossDropRuleId;
    }
    else
    {
        throw new Error(`Unknown boss: ${kind}`);
    }

    return { kind: FARM, boss, phase: 1, health, stats, dropRuleId: dropRuleId ?? null, timeLimitMs, label: farmLabel(boss), adds, affix };
};

export class Campaign
{
    static fromProgress (progress)
    {
        return new Campaign(progress);
    }

    constructor ({ chapter, stage, encounter, phase, completed, definition })
    {
        this.chapter = chapter;
        this.stage = stage;
        this.kind = encounter;
        this.phase = phase;
        this.completed = completed;
        this.definition = definition;
    }

    get stageCount ()
    {
        return this.definition.stages.length;
    }

    stageDefinition (number = this.stage)
    {
        return this.definition.stages.find((stage) => stage.number === number);
    }

    //  The position the next outcome report leaves: the same fields the backend compares
    position ()
    {
        return { chapter: this.chapter, stage: this.stage, encounter: this.kind, phase: this.phase };
    }

    //  What to spawn now: its health, its drop rule, its time limit (null for a phase monster) and the HUD label. Null once completed.
    encounter ()
    {
        if (this.completed)
        {
            return null;
        }

        const stage = this.stageDefinition();

        if (this.kind === PHASE)
        {
            return {
                kind: PHASE,
                stage: this.stage,
                phase: this.phase,
                health: stage.monsterHealth,
                stats: stage.monster ?? DEFAULT_STATS,
                dropRuleId: stage.monsterDropRuleId ?? null,
                timeLimitMs: null,
                label: `Estágio ${this.stage}/${this.stageCount}  Fase ${this.phase}/${stage.phasesPerStage}`,
                adds: [],
                affix: null
            };
        }

        if (this.kind === MINIBOSS)
        {
            return {
                kind: MINIBOSS,
                stage: this.stage,
                phase: 1,
                health: stage.minibossHealth,
                stats: stage.miniboss ?? DEFAULT_STATS,
                dropRuleId: stage.minibossDropRuleId ?? null,
                timeLimitMs: stage.minibossTimeLimitMs,
                label: `Estágio ${this.stage}/${this.stageCount}  Miniboss`,
                adds: addsOf(stage),
                affix: affixOf(stage.minibossAffix)
            };
        }

        return {
            kind: CHAPTER_BOSS,
            stage: this.stage,
            phase: 1,
            health: this.definition.bossHealth,
            stats: this.definition.boss ?? DEFAULT_STATS,
            dropRuleId: this.definition.bossDropRuleId ?? null,
            timeLimitMs: this.definition.bossTimeLimitMs,
            label: 'Chefe do capítulo',
            adds: [],
            affix: affixOf(this.definition.bossAffix)
        };
    }

    //  A boss already beaten, fought again: the numbers of the campaign boss, labelled for the farm and tagged with the boss it is.
    //  It has no drop rule: farm fights drop no copper
    farmEncounter (boss)
    {
        return farmEncounterOf(this.definition, boss);
    }

    //  The encounter was won: the campaign after it
    cleared ()
    {
        if (this.completed)
        {
            throw new Error('A completed campaign has nothing to clear');
        }

        if (this.kind === PHASE)
        {
            return this.phase < this.stageDefinition().phasesPerStage ? this.moved({ phase: this.phase + 1 }) : this.moved({ encounter: MINIBOSS, phase: 1 });
        }

        if (this.kind === MINIBOSS)
        {
            return this.stage < this.stageCount ? this.moved({ stage: this.stage + 1, encounter: PHASE, phase: 1 }) : this.moved({ encounter: CHAPTER_BOSS, phase: 1 });
        }

        return this.moved({ completed: true });
    }

    //  The boss timer ran out: back to the last phase of the same stage
    failed ()
    {
        if (this.completed || this.kind === PHASE)
        {
            throw new Error('Only a boss can be failed');
        }

        return this.moved({ encounter: PHASE, phase: this.stageDefinition().phasesPerStage });
    }

    moved (changes)
    {
        return new Campaign({
            chapter: this.chapter,
            stage: this.stage,
            encounter: this.kind,
            phase: this.phase,
            completed: this.completed,
            definition: this.definition,
            ...changes
        });
    }
}
