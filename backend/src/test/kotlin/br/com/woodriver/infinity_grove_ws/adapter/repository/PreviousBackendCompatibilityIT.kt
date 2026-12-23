package br.com.woodriver.infinity_grove_ws.adapter.repository

import br.com.woodriver.infinity_grove_ws.IntegrationTestBase
import org.flywaydb.core.Flyway
import org.flywaydb.core.api.MigrationState
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.core.io.support.PathMatchingResourcePatternResolver
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.transaction.PlatformTransactionManager
import org.springframework.transaction.support.TransactionTemplate
import java.nio.file.Files
import java.nio.file.Path
import javax.sql.DataSource
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals

/**
 * AD-016: the release before V20 (the defense-contract release 1, last migration V19) must keep starting and serving on the database after
 * V20. Its entities are the current ones (SchemaValidationIT); these checks replay its column types, its enemy read and write paths and
 * Flyway's validation of its own migrations V1 to V19. Compatibility with the backend before defense-contract (commit 171f518) ended by
 * design at V20, which drops the old defense columns it maps. Booting a previous image itself is not executed here.
 */
class PreviousBackendCompatibilityIT : IntegrationTestBase() {
    @Autowired
    private lateinit var jdbc: JdbcTemplate

    @Autowired
    private lateinit var dataSource: DataSource

    @Autowired
    private lateinit var transactions: PlatformTransactionManager

    @AfterTest
    fun dropPreviousSchema() {
        jdbc.execute("drop schema if exists $PREVIOUS_SCHEMA cascade")
    }

    /** Runs [block] in a transaction that is rolled back, so the writes it makes never reach the other tests. */
    private fun rolledBack(block: () -> Unit) {
        TransactionTemplate(transactions).execute { status ->
            block()
            status.setRollbackOnly()
        }
    }

    private fun dataType(
        table: String,
        column: String,
    ): String? =
        jdbc
            .queryForList(
                "select data_type from information_schema.columns where table_schema = 'public' and table_name = ? and column_name = ?",
                String::class.java,
                table,
                column,
            ).singleOrNull()

    @Test
    fun `the previous entities pass the schema check of the migrated database`() {
        val previousEntityColumns =
            mapOf(
                "chapters" to
                    mapOf(
                        "number" to "integer",
                        "boss_hit_points" to "bigint",
                        "boss_time_limit_ms" to "bigint",
                        "boss_enemy_id" to "bigint",
                        "boss_drop_rule_id" to "integer",
                    ),
                "stages" to
                    mapOf(
                        "id" to "character varying",
                        "chapter" to "integer",
                        "number" to "integer",
                        "phases_per_stage" to "integer",
                        "monster_hit_points" to "bigint",
                        "miniboss_hit_points" to "bigint",
                        "miniboss_time_limit_ms" to "bigint",
                        "monster_enemy_id" to "bigint",
                        "miniboss_enemy_id" to "bigint",
                        "monster_drop_rule_id" to "integer",
                        "miniboss_drop_rule_id" to "integer",
                    ),
                "drop_rules" to
                    mapOf(
                        "id" to "integer",
                        "min_copper" to "integer",
                        "max_copper" to "integer",
                        "kill_interval_ms" to "bigint",
                    ),
                "enemies" to
                    mapOf(
                        "id" to "bigint",
                        "element" to "character varying",
                        "defense" to "integer",
                        "crit_resistance" to "integer",
                    ),
            )

        previousEntityColumns.forEach { (table, columns) ->
            columns.forEach { (column, type) ->
                assertEquals(type, dataType(table, column), "$table.$column")
            }
        }
    }

    @Test
    fun `the previous backend reads the health of chapters 1 to 15 from the hit point columns`() {
        val bossHealth =
            jdbc
                .query("select number, boss_hit_points from chapters order by number") { rs, _ ->
                    rs.getInt("number") to rs.getLong("boss_hit_points")
                }.toMap()
        val stageHealth =
            jdbc
                .query("select chapter, monster_hit_points, miniboss_hit_points from stages where number = 10 order by chapter") { rs, _ ->
                    rs.getInt("chapter") to (rs.getLong("monster_hit_points") to rs.getLong("miniboss_hit_points"))
                }.toMap()

        assertEquals((1..15).toList(), bossHealth.keys.toList())
        assertEquals(6_000L, bossHealth[1])
        assertEquals(80_000L, bossHealth[5])
        assertEquals(3_100_000L, bossHealth[10])
        assertEquals(50_000_000L, bossHealth[15])
        assertEquals(
            0,
            jdbc.queryForObject(
                "select count(*) from stages where monster_hit_points is null or miniboss_hit_points is null",
                Int::class.java,
            ),
        )
        assertEquals(10_319L to 30_957L, stageHealth[5])
        assertEquals(101_055L to 1_616_880L, stageHealth[10])
        assertEquals(479_656L to 23_023_488L, stageHealth[15])
    }

    @Test
    fun `the previous backend reads the drop rules of chapters 1 to 15 in its shape`() {
        assertEquals(
            15,
            jdbc.queryForObject("select count(*) from drop_rules where id <= 15 and kill_interval_ms = 1500", Int::class.java),
        )
        val ranges =
            listOf(1, 5, 13, 15).map { id ->
                jdbc.queryForObject(
                    "select min_copper, max_copper from drop_rules where id = ?",
                    { rs, _ -> rs.getInt("min_copper") to rs.getInt("max_copper") },
                    id,
                )
            }
        assertEquals(listOf(2 to 6, 16 to 40, 32 to 96, 480 to 1_120), ranges)
    }

    @Test
    fun `the previous backend writes the hit points and the drop rule columns`() {
        rolledBack {
            assertEquals(1, jdbc.update("update chapters set boss_hit_points = ? where number = ?", 3_000L, 1))
            assertEquals(3_000L, jdbc.queryForObject("select boss_hit_points from chapters where number = 1", Long::class.java))
            assertEquals(
                1,
                jdbc.update(
                    "update drop_rules set min_copper = ?, max_copper = ?, kill_interval_ms = ? where id = ?",
                    20,
                    50,
                    1500L,
                    5,
                ),
            )
            assertEquals(20, jdbc.queryForObject("select min_copper from drop_rules where id = 5", Int::class.java))
        }

        assertEquals(6_000L, jdbc.queryForObject("select boss_hit_points from chapters where number = 1", Long::class.java))
        assertEquals(16, jdbc.queryForObject("select min_copper from drop_rules where id = 5", Int::class.java))
    }

    @Test
    fun `the previous backend writes and reads enemies through defense`() {
        rolledBack {
            val sql =
                "insert into enemies (element, defense, crit_resistance) values (?, ?, ?) " +
                    "on conflict (element, defense, crit_resistance) do nothing"
            assertEquals(1, jdbc.update(sql, "NATURE", 88, 98))
            val ids =
                jdbc.queryForList(
                    "select id from enemies where element = ? and defense = ? and crit_resistance = ?",
                    Long::class.java,
                    "NATURE",
                    88,
                    98,
                )
            assertEquals(1, ids.size)
            assertEquals(
                30,
                jdbc.queryForObject(
                    "select e.defense from enemies e join chapters c on c.boss_enemy_id = e.id where c.number = 1",
                    Int::class.java,
                ),
            )
        }
    }

    @Test
    fun `the previous release starts on the migrated schema and its validation ignores V13`() {
        previousReleaseStartsOnMigratedSchema(lastVersion = 12, futureMigrations = 10)
    }

    @Test
    fun `the release before the black awareness staff starts on the migrated schema and its validation ignores V14`() {
        previousReleaseStartsOnMigratedSchema(lastVersion = 13, futureMigrations = 9)
    }

    @Test
    fun `the release before the talent tree rework starts on the migrated schema and its validation ignores V15`() {
        previousReleaseStartsOnMigratedSchema(lastVersion = 14, futureMigrations = 8)
    }

    @Test
    fun `the release before the early game rebalance starts on the migrated schema and its validation ignores V16 and V17`() {
        previousReleaseStartsOnMigratedSchema(lastVersion = 15, futureMigrations = 7)
    }

    @Test
    fun `the release before the reset legacy starts on the migrated schema and its validation ignores V18`() {
        previousReleaseStartsOnMigratedSchema(lastVersion = 17, futureMigrations = 5)
    }

    @Test
    fun `the release before the defense contract starts on the migrated schema and its validation ignores V19`() {
        previousReleaseStartsOnMigratedSchema(lastVersion = 18, futureMigrations = 4)
    }

    @Test
    fun `the release 1 of the defense contract starts on the migrated schema and its validation ignores V20`() {
        previousReleaseStartsOnMigratedSchema(lastVersion = 19, futureMigrations = 3)
    }

    @Test
    fun `the release before the rankings starts on the migrated schema and its validation ignores V21`() {
        previousReleaseStartsOnMigratedSchema(lastVersion = 20, futureMigrations = 2)
    }

    @Test
    fun `the release before the late game rebalance starts on the migrated schema and its validation ignores V22`() {
        previousReleaseStartsOnMigratedSchema(lastVersion = 21, futureMigrations = 1)
    }

    /** The release whose last migration is `V[lastVersion]` validates its own files and sees [futureMigrations] newer ones as future. */
    private fun previousReleaseStartsOnMigratedSchema(
        lastVersion: Int,
        futureMigrations: Int,
    ) {
        Flyway
            .configure()
            .dataSource(dataSource)
            .schemas(PREVIOUS_SCHEMA)
            .createSchemas(true)
            .locations("classpath:db/migration")
            .load()
            .migrate()

        val previousDir = previousMigrations(lastVersion)
        try {
            assertEquals(lastVersion, previousDir.toFile().listFiles()!!.size)

            val previous =
                Flyway
                    .configure()
                    .dataSource(dataSource)
                    .schemas(PREVIOUS_SCHEMA)
                    .locations("filesystem:${previousDir.toAbsolutePath().toString().replace('\\', '/')}")
                    .load()

            previous.validate()
            assertEquals(0, previous.migrate().migrationsExecuted)
            assertEquals(
                List(futureMigrations) { MigrationState.FUTURE_SUCCESS },
                previous
                    .info()
                    .all()
                    .filter { (it.version?.major?.toInt() ?: 0) > lastVersion }
                    .map { it.state },
            )
        } finally {
            previousDir.toFile().deleteRecursively()
        }
    }

    /** The migrations of a previous release: the files of `V1` to `V[lastVersion]`, which are unchanged since that release. */
    private fun previousMigrations(lastVersion: Int): Path {
        val dir = Files.createTempDirectory("previous-release-migrations")
        PathMatchingResourcePatternResolver()
            .getResources("classpath*:db/migration/V*.sql")
            .filter { resource -> versionOf(resource.filename!!) <= lastVersion }
            .forEach { resource -> resource.inputStream.use { Files.copy(it, dir.resolve(resource.filename!!)) } }
        return dir
    }

    private fun versionOf(fileName: String): Int = Regex("""V(\d+)__""").find(fileName)!!.groupValues[1].toInt()

    private companion object {
        const val PREVIOUS_SCHEMA = "previous_backend_check"
    }
}
