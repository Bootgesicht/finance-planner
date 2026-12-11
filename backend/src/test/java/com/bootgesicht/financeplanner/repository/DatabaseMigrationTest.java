package com.bootgesicht.financeplanner.repository;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class DatabaseMigrationTest {

    @TempDir
    Path directory;

    @Test
    void failedMigrationRollsBackEverySchemaChangeAndCanBeRetried() throws Exception {
        DatabaseConnection database = new DatabaseConnection("jdbc:sqlite:" + directory.resolve("migration.db"));
        try (Connection connection = database.getConnection(); Statement statement = connection.createStatement()) {
            statement.executeUpdate("CREATE TABLE categories (id INTEGER PRIMARY KEY, name TEXT, kind TEXT)");
            statement.executeUpdate("CREATE TABLE subcategories (id INTEGER PRIMARY KEY, category_id INTEGER, name TEXT)");
            // Missing entries simulates a failure after archive/user schema changes.
        }

        DatabaseMigration migration = new DatabaseMigration(database);
        assertThrows(RepositoryException.class, () -> migration.run(null));

        try (Connection connection = database.getConnection(); Statement statement = connection.createStatement()) {
            assertFalse(hasColumn(connection, "categories", "archived"));
            assertFalse(hasColumn(connection, "subcategories", "archived"));
            try (ResultSet users = statement.executeQuery("SELECT name FROM sqlite_master WHERE name = 'users'")) {
                assertFalse(users.next());
            }
            statement.executeUpdate("CREATE TABLE entries (id INTEGER PRIMARY KEY)");
        }
        migration.run(null);
        migration.run(null);
        try (Connection connection = database.getConnection()) {
            assertTrue(hasColumn(connection, "categories", "archived"));
            assertTrue(hasColumn(connection, "entries", "created_by_user_id"));
            assertTrue(hasColumn(connection, "entries", "updated_by_user_id"));
        }
    }

    private boolean hasColumn(Connection connection, String table, String column) throws Exception {
        try (Statement statement = connection.createStatement();
                ResultSet columns = statement.executeQuery("PRAGMA table_info(" + table + ")")) {
            while (columns.next()) {
                if (column.equals(columns.getString("name"))) return true;
            }
            return false;
        }
    }
}
