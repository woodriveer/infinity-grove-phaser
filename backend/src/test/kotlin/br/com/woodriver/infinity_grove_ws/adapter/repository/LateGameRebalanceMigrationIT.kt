package br.com.woodriver.infinity_grove_ws.adapter.repository

import br.com.woodriver.infinity_grove_ws.IntegrationTestBase
import br.com.woodriver.infinity_grove_ws.domain.ChapterDefinition
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.core.io.ClassPathResource
import org.springframework.jdbc.core.JdbcTemplate
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals

/**
 * `V22__late_game_rebalance.sql` (spec late-game-rebalance LGR-05): a database that holds the seed of the release before gets the Chapter
 * Table health on phase monsters, minibosses, adds, chapter bosses and the chapter 12 Carapaça; a tuned value stays and the file can run
 * again. Each test writes the old seed back first; the shared database is left on the new seed.
 */
class LateGameRebalanceMigrationIT : IntegrationTestBase() {
    @Autowired
    private lateinit var jdbc: JdbcTemplate

    private fun migrate() = jdbc.execute(ClassPathResource("db/migration/V22__late_game_rebalance.sql").getContentAsString(Charsets.UTF_8))

    /** The phase monster health the release before seeded on the chapters this migration changes, stage 1 first. */
    private val oldPhaseHealth: Map<Int, List<Long>> =
        mapOf(
            1 to listOf(69L, 92L, 122L, 162L, 216L, 287L, 382L, 508L, 676L, 898L),
            2 to listOf(265L, 342L, 441L, 569L, 734L, 947L, 1221L, 1575L, 2032L, 2622L),
            11 to listOf(38000L, 39520L, 41101L, 42745L, 44455L, 46233L, 48082L, 50005L, 52006L, 54086L),
            12 to listOf(64000L, 66560L, 69222L, 71991L, 74871L, 77866L, 80980L, 84220L, 87588L, 91092L),
            13 to listOf(90000L, 93600L, 97344L, 101238L, 105287L, 109499L, 113879L, 118434L, 123171L, 128098L),
            14 to listOf(133000L, 138320L, 143853L, 149607L, 155591L, 161815L, 168287L, 175019L, 182020L, 189300L),
            15 to listOf(161000L, 167440L, 174138L, 181103L, 188347L, 195881L, 203716L, 211865L, 220340L, 229153L),
        )

    /** The boss health the release before seeded on the chapters this migration changes. */
    private val oldBossHealth: Map<Int, Long> =
        mapOf(
            2 to 12_500L,
            6 to 130_000L,
            7 to 139_000L,
            8 to 313_000L,
            9 to 475_000L,
            10 to 900_000L,
            11 to 956_000L,
            12 to 1_850_000L,
            13 to 1_940_000L,
            14 to 2_837_000L,
            15 to 4_265_000L,
        )

    /** Writes the seed of the release before this feature back onto the stored chapters. */
    private fun writeOldSeed() {
        oldPhaseHealth.forEach { (chapter, healths) ->
            healths.forEachIndexed { index, health ->
                jdbc.update(
                    "update stages set monster_hit_points = ?, miniboss_hit_points = ? where id = ?",
                    health,
                    3 * health,
                    "$chapter/${index + 1}",
                )
                jdbc.update("update stage_adds set hit_points = ? where stage_id = ?", 3 * health, "$chapter/${index + 1}")
            }
        }
        jdbc.update("update stages set miniboss_hit_points = 3 * monster_hit_points where chapter between 6 and 10")
        oldBossHealth.forEach { (chapter, health) ->
            jdbc.update("update chapters set boss_hit_points = ? where number = ?", health, chapter)
        }
        jdbc.update("update chapter_affixes set amount = 365 where chapter = 12")
    }

    private fun oldSeedThenMigrate() {
        writeOldSeed()
        migrate()
    }

    private fun stageHealth(id: String) =
        jdbc.queryForMap("select monster_hit_points, miniboss_hit_points from stages where id = ?", id).let {
            (it["monster_hit_points"] as Long) to (it["miniboss_hit_points"] as Long)
        }

    private fun add(id: String) = jdbc.queryForMap("select hit_points, defense_buff from stage_adds where id = ?", id)

    private fun addHealth(id: String) = add(id)["hit_points"]

    private fun bossHealth(chapter: Int) =
        jdbc.queryForObject("select boss_hit_points from chapters where number = ?", Long::class.java, chapter)

    private fun shellAmount() = jdbc.queryForObject("select amount from chapter_affixes where chapter = 12", Long::class.java)

    private fun snapshot() =
        listOf(
            jdbc.queryForList("select * from stages order by id"),
            jdbc.queryForList("select * from chapters order by number"),
            jdbc.queryForList("select * from stage_adds order by id"),
            jdbc.queryForList("select * from chapter_affixes order by chapter"),
        )

    // the test database is shared: every test leaves the new seed back
    @AfterTest
    fun restore() {
        oldSeedThenMigrate()
    }

    @Test
    fun `the migration gives chapters 1, 2 and 11 to 15 the new phase and miniboss health`() {
        writeOldSeed()
        assertEquals(69L to 207L, stageHealth("1/1"))

        migrate()

        assertEquals(40L to 120L, stageHealth("1/1"))
        assertEquals(521L to 1_563L, stageHealth("1/10"))
        assertEquals(1_068L to 3_204L, stageHealth("2/10"))
        assertEquals(138_000L to 1_518_000L, stageHealth("11/1"))
        assertEquals(178_464L to 3_212_352L, stageHealth("12/3"))
        assertEquals(479_656L to 23_023_488L, stageHealth("15/10"))
    }

    @Test
    fun `chapters 3 to 5 stay`() {
        oldSeedThenMigrate()

        assertEquals(1_811L to 5_433L, stageHealth("3/5"))
        assertEquals(10_319L to 30_957L, stageHealth("5/10"))
    }

    @Test
    fun `chapters 6 to 10 keep the phase health and get the new minibosses`() {
        oldSeedThenMigrate()

        assertEquals(10_000L to 50_000L, stageHealth("6/1"))
        assertEquals(28_000L to 140_000L, stageHealth("7/1"))
        assertEquals(51_239L to 409_912L, stageHealth("8/10"))
        assertEquals(82_552L to 825_520L, stageHealth("9/10"))
        assertEquals(101_055L to 1_616_880L, stageHealth("10/10"))
    }

    @Test
    fun `the adds of chapters 11 to 15 have 3 times the new phase health`() {
        oldSeedThenMigrate()

        assertEquals(414_000L, addHealth("11/1/1"))
        assertEquals(30, add("11/1/1")["defense_buff"])
        assertEquals(1_438_968L, addHealth("15/10/2"))
        assertEquals(50, add("15/10/2")["defense_buff"])
    }

    @Test
    fun `the chapter bosses get the table health`() {
        oldSeedThenMigrate()

        assertEquals(
            listOf(
                6_000L,
                7_500L,
                13_000L,
                34_000L,
                80_000L,
                150_000L,
                600_000L,
                1_400_000L,
                2_400_000L,
                3_100_000L,
                4_000_000L,
                18_000_000L,
                32_000_000L,
                48_000_000L,
                50_000_000L,
            ),
            (1..15).map { bossHealth(it) },
        )
    }

    @Test
    fun `the chapter 12 shell goes from 365 to 940`() {
        writeOldSeed()
        assertEquals(365L, shellAmount())

        migrate()

        assertEquals(940L, shellAmount())
    }

    @Test
    fun `tuned values stay`() {
        writeOldSeed()
        jdbc.update("update stages set monster_hit_points = 999 where id = '1/2'")
        jdbc.update("update stages set miniboss_hit_points = 777 where id = '8/3'")
        jdbc.update("update stage_adds set hit_points = 77 where id = '12/1/1'")
        jdbc.update("update chapters set boss_hit_points = 7777 where number = 2")
        jdbc.update("update chapter_affixes set amount = 5 where chapter = 12")

        migrate()

        assertEquals(999L, stageHealth("1/2").first)
        assertEquals(777L, stageHealth("8/3").second)
        assertEquals(77L, addHealth("12/1/1"))
        assertEquals(7_777L, bossHealth(2))
        assertEquals(5L, shellAmount())
        assertEquals(165_000L, stageHealth("12/1").first)
        assertEquals(495_000L, addHealth("12/1/2"))
    }

    @Test
    fun `a second run changes nothing`() {
        oldSeedThenMigrate()
        val before = snapshot()

        migrate()

        assertEquals(before, snapshot())
    }

    @Test
    fun `the migrated rows are the seed of the domain`() {
        oldSeedThenMigrate()

        (1..15).forEach { c ->
            val chapter = ChapterDefinition.of(c)

            assertEquals(
                chapter.stages.map { it.monsterHealth to it.minibossHealth },
                chapter.stages.map { stageHealth("$c/${it.number}") },
                "chapter $c stages",
            )
            assertEquals(chapter.bossHealth, bossHealth(c), "chapter $c boss")
        }
    }
}
