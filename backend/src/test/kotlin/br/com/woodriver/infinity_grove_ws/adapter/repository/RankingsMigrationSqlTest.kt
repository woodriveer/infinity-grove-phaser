package br.com.woodriver.infinity_grove_ws.adapter.repository

import kotlin.test.Test
import kotlin.test.assertEquals

/** V21 is expand only (spec rankings, Storage AC 1; AD-016): it reads as creates and one backfill, never as a change to what exists. */
class RankingsMigrationSqlTest {
    private val sql =
        checkNotNull(javaClass.getResource("/db/migration/V21__rankings.sql")) { "V21 is missing" }
            .readText()
            .lines()
            .filterNot { it.trimStart().startsWith("--") }
            .joinToString("\n")
            .lowercase()

    private fun count(pattern: String) = Regex(pattern, RegexOption.MULTILINE).findAll(sql).count()

    @Test
    fun `V21 creates the five tables, their four indexes, one function and one trigger, and backfills the fortune`() {
        assertEquals(5, count("^create table if not exists "))
        assertEquals(4, count("^create index if not exists "))
        assertEquals(1, count("^create or replace function "))
        assertEquals(1, count("^create trigger "))
        assertEquals(1, count("^insert into player_fortune "))
    }

    @Test
    fun `V21 alters, truncates, deletes and updates nothing and drops only its own trigger`() {
        assertEquals(0, count("^\\s*(alter|truncate|delete|update)\\b"))
        assertEquals(
            listOf("drop trigger if exists wallets_peak_copper on wallets"),
            Regex("^\\s*drop\\b[^;]*", RegexOption.MULTILINE).findAll(sql).map { it.value.trim() }.toList(),
        )
    }
}
