package com.bootgesicht.financeplanner.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.Statement;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class EntryRepositoryLegacyTest {

    @TempDir
    Path directory;

    @Test
    void nullableHistoricalTimestampsAndAuditValuesRemainReadableInEveryDomainQuery() throws Exception {
        DatabaseConnection database = new DatabaseConnection("jdbc:sqlite:" + directory.resolve("legacy.db"));
        try (Connection connection = database.getConnection(); Statement statement = connection.createStatement()) {
            statement.executeUpdate("""
                    CREATE TABLE entries (
                        id INTEGER PRIMARY KEY, entry_date TEXT, amount NUMERIC, description TEXT,
                        subcategory_id INTEGER, person_id INTEGER, note TEXT,
                        created_at TEXT, updated_at TEXT, created_by_user_id INTEGER, updated_by_user_id INTEGER
                    )
                    """);
            statement.executeUpdate("""
                    INSERT INTO entries VALUES (1, '2026-01-15', 12.5, 'Historisch', 11, 2, NULL,
                                                NULL, NULL, NULL, NULL)
                    """);
        }
        EntryRepository repository = new EntryRepository(database);

        assertNull(repository.findById(1).getCreatedAt());
        assertNull(repository.findById(1).getUpdatedAt());
        assertNull(repository.findById(1).getCreatedByUserId());
        assertEquals(1, repository.findAll().size());
        assertEquals(1, repository.findBySubcategoryId(11).size());
        assertEquals(1, repository.findByPersonId(2).size());
        assertEquals(1, repository.findByDateBetween("2026-01-01", "2026-01-31").size());
        assertEquals(0, repository.findByDateBetween("2026-02-01", "2026-02-28").size());
        assertNull(repository.findById(99));
    }
}
