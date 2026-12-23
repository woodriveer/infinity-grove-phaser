import { formatShort } from './numberFormat';

export const DAMAGE_PER_CLICK = 1;
export const MONSTER_MAX_HEALTH = 10;

//  The one defense of a monster's stats (spec unified-damage, defense-contract): `defense`, else 0. The old fields `physicalDefense` and
//  `magicalDefense` are never read.
export const defenseOf = (stats) => stats.defense ?? 0;

//  A monster without attributes: fire, no defense, no critical resistance
export const DEFAULT_STATS = { element: 'FIRE', defense: 0, critResistance: 0 };

//  "HP 10/30": the health left rounded UP to one decimal (a living monster never reads HP 0) over the maximum; from 1 000 the short format
export const healthText = ({ health, maxHealth }) =>
{
    const current = Math.ceil(Math.round(health * 1e7) / 1e6) / 10;

    return `HP ${formatShort(current)}/${formatShort(maxHealth)}`;
};

//  Fractional damage leaves float dust (10 - 0.1 x 100 is not 0); health is kept to 6 decimals so a monster can reach 0
const HEALTH_PRECISION = 1e6;

export class Monster
{
    //  dropRuleId names the wallet queue its kill takes copper from; null means the kill drops nothing
    constructor (maxHealth = MONSTER_MAX_HEALTH, dropRuleId = null, stats = DEFAULT_STATS)
    {
        this.maxHealth = maxHealth;
        this.dropRuleId = dropRuleId;
        this.stats = stats;
        this.health = maxHealth;
        this.affix = null;
    }

    get dead ()
    {
        return this.health === 0;
    }

    //  Applies damage and returns whether it landed; a dead monster cannot be hit
    hit (damage = DAMAGE_PER_CLICK)
    {
        if (this.dead)
        {
            return false;
        }

        this.health = Math.max(0, Math.round((this.health - damage) * HEALTH_PRECISION) / HEALTH_PRECISION);

        return true;
    }

    //  A strike through the monster's affix (spec early-game-rebalance): returns the damage that landed, 0 on a dead monster. `strike` says
    //  whether it spends a charge of a shield
    land (damage, strike)
    {
        if (this.dead)
        {
            return 0;
        }

        const dealt = this.affix ? this.affix.land(damage, strike) : damage;

        this.hit(dealt);

        return dealt;
    }

    respawn ()
    {
        this.health = this.maxHealth;
    }
}
