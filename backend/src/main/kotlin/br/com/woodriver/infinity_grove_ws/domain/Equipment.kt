package br.com.woodriver.infinity_grove_ws.domain

import java.math.BigInteger

enum class Slot { WEAPON, ARMOR, RING, AMULET }

/**
 * How good a piece is: the number of [affixCount] affixes it rolls and the [costMultiplier] of its refine cost. Its values are rolled in
 * the band the rarity owns (see [AffixType.rangeFor]). [index] is 1 for the worst rarity and sets the sell price.
 */
enum class Rarity(
    val index: Int,
    val affixCount: Int,
    val costMultiplier: Int,
) {
    COMMON(1, 1, 1),
    UNCOMMON(2, 2, 2),
    RARE(3, 3, 3),
    EPIC(4, 4, 5),
    LEGENDARY(5, 4, 8),
}

/**
 * A kind of attribute a piece can carry. [ranges] holds the band each rarity rolls in, worst rarity first; the bands never overlap, so
 * at the same refine level a better rarity always beats a worse one. The weapon has its own click damage.
 */
enum class AffixType(
    private val ranges: List<IntRange>,
    private val onWeapon: Boolean = true,
) {
    CLICK_DAMAGE_PCT(listOf(5..9, 10..14, 15..19, 20..24, 25..30), onWeapon = false),
    CRIT_CHANCE(listOf(1..2, 3..4, 5..6, 7..8, 9..10)),
    CRIT_DAMAGE_PCT(listOf(10..19, 20..29, 30..39, 40..49, 50..60)),
    BOSS_DAMAGE_PCT(listOf(5..9, 10..14, 15..19, 20..24, 25..30)),
    BOSS_TIME_SECONDS(listOf(1..1, 2..2, 3..3, 4..4, 5..6)),
    ARMOR_PIERCE_PCT(listOf(5..9, 10..14, 15..19, 20..24, 25..30)),
    ;

    /** The values a piece of [rarity] can roll for this attribute, before refining. */
    fun rangeFor(rarity: Rarity): IntRange = ranges[rarity.index - 1]

    fun allowedOn(slot: Slot) = slot != Slot.WEAPON || onWeapon

    companion object {
        fun allowedOn(slot: Slot) = entries.filter { it.allowedOn(slot) }
    }
}

/** One attribute of a piece. [base] is the value as rolled; the refine level is applied by [Piece.value]. */
data class Affix(
    val type: AffixType,
    val base: Int,
) {
    init {
        require(base >= 1) { "Affix $type base $base must be at least 1" }
    }
}

/** The numbers an operator tunes (`app.equipment`); the tables of affix ranges and rarities live in the enums above. */
data class EquipmentRules(
    val minibossRate: Double = 0.25,
    val chapterBossRate: Double = 1.0,
    val bagCapacity: Int = 100,
    val refineBaseCost: Long = 500,
    val rerollCost: Long = 5000,
) {
    init {
        require(minibossRate in 0.0..1.0) { "miniboss-rate $minibossRate must be between 0 and 1" }
        require(chapterBossRate in 0.0..1.0) { "chapter-boss-rate $chapterBossRate must be between 0 and 1" }
        require(bagCapacity >= 1) { "bag-capacity $bagCapacity must be at least 1" }
        require(refineBaseCost >= 0) { "refine-base-cost $refineBaseCost must not be negative" }
        require(rerollCost >= 0) { "reroll-cost $rerollCost must not be negative" }
    }

    companion object {
        const val MAX_REFINE = 10
        const val REROLL_MIN_REFINE = 5
    }
}

/** A fixed effect a piece carries outside its affixes; a refine or a reroll never changes it (spec black-awareness-staff). */
enum class PieceSpecial {
    /** Cajado da Consciência Negra: +200 % damage against DARKNESS monsters, applied by the game. Only on a legendary weapon. */
    BLACK_AWARENESS_STAFF,
}

/**
 * A piece of equipment. A [Slot.WEAPON] carries [baseClick] (its own click damage, not an affix); every piece carries [affixes].
 * [heroId] is the hero wearing it, null while it sits in the bag. [special] is a fixed effect outside the affixes, kept by every copy.
 * Stored values are base values; the getters apply the refine level.
 */
data class Piece(
    val id: String,
    val username: String,
    val slot: Slot,
    val rarity: Rarity,
    val baseClick: Int?,
    val refine: Int,
    val affixes: List<Affix>,
    val heroId: String? = null,
    val special: PieceSpecial? = null,
) {
    init {
        require(id.isNotBlank()) { "Piece id must not be blank" }
        require(refine in 0..EquipmentRules.MAX_REFINE) { "Refine $refine must be between 0 and ${EquipmentRules.MAX_REFINE}" }
        require((slot == Slot.WEAPON) == (baseClick != null)) { "Only a weapon carries base click damage, got $baseClick on $slot" }
        require(baseClick == null || baseClick >= 1) { "Base click damage $baseClick must be at least 1" }
        require(affixes.size <= rarity.affixCount) { "A $rarity piece holds at most ${rarity.affixCount} affixes, got ${affixes.size}" }
        require(affixes.map { it.type }.toSet().size == affixes.size) { "Affix types must not repeat, got ${affixes.map { it.type }}" }
        require(affixes.all { it.type.allowedOn(slot) }) { "Affixes ${affixes.map { it.type }} are not allowed on $slot" }
        require(special == null || (slot == Slot.WEAPON && rarity == Rarity.LEGENDARY)) {
            "Special $special needs a legendary weapon, got $rarity $slot"
        }
    }

    /** The value of [affix] at this refine level: the base times `1 + 0.25 * refine`, rounded down (+25 % a level, x3.5 at +10). */
    fun value(affix: Affix): Int = affix.base * (REFINE_STEPS + refine) / REFINE_STEPS

    /** The weapon's click damage at this refine level (`base * (1 + 0.25 * refine)`, at most two decimals); null for any other slot. */
    fun clickDamage(): Double? = baseClick?.let { it * (REFINE_STEPS + refine) / REFINE_STEPS.toDouble() }

    /** Copper to take the piece to the next refine level, or null at the maximum level. */
    fun refineCost(rules: EquipmentRules): Long? {
        if (refine >= EquipmentRules.MAX_REFINE) return null
        val grown = BigInteger.valueOf(rules.refineBaseCost) * GROWTH_NUMERATOR.pow(refine) / GROWTH_DENOMINATOR.pow(refine)
        return grown.toLong() * rarity.costMultiplier
    }

    /** Copper to reroll one affix, or null while the piece is below the level that allows it. */
    fun rerollCost(rules: EquipmentRules): Long? = if (refine >= EquipmentRules.REROLL_MIN_REFINE) rules.rerollCost else null

    /** Copper the piece sells for: `100 * rarity index * (1 + 0.5 * refine)`, rounded down. */
    fun sellPrice(): Long = SELL_BASE * rarity.index * (2 + refine) / 2

    /** The piece one refine level higher; a piece at the maximum level is rejected. */
    fun refined(): Piece {
        if (refine >= EquipmentRules.MAX_REFINE) throw MaxRefineException()
        return copy(refine = refine + 1)
    }

    /**
     * The piece with affix [index] replaced by a type it does not carry and a fresh roll; the other affixes and the refine level stay.
     * [chance] picks the new type, then its value. Needs a refine level of at least [EquipmentRules.REROLL_MIN_REFINE].
     */
    fun rerolled(
        index: Int,
        chance: () -> Double,
    ): Piece {
        if (index !in affixes.indices) throw InvalidAffixException(index, affixes.size)
        if (refine < EquipmentRules.REROLL_MIN_REFINE) throw RefineTooLowException(EquipmentRules.REROLL_MIN_REFINE)
        val held = affixes.map { it.type }.toSet()
        val candidates = AffixType.allowedOn(slot).filter { it !in held }
        if (candidates.isEmpty()) throw NoAffixLeftException()
        val replacement = PieceRoller.affix(candidates[PieceRoller.pick(candidates.size, chance)], rarity, chance)
        return copy(affixes = affixes.mapIndexed { i, affix -> if (i == index) replacement else affix })
    }

    private companion object {
        const val REFINE_STEPS = 4
        val GROWTH_NUMERATOR: BigInteger = BigInteger.valueOf(17)
        val GROWTH_DENOMINATOR: BigInteger = BigInteger.TEN
        const val SELL_BASE = 100L
    }
}
