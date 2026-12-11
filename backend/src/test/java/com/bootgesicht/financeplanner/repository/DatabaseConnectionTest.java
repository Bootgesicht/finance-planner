package com.bootgesicht.financeplanner.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class DatabaseConnectionTest {

    @TempDir
    Path directory;

    @Test
    void everyConnectionEnforcesForeignKeysAndWaitsForBriefWriterContention() throws Exception {
        DatabaseConnection database = new DatabaseConnection("jdbc:sqlite:" + directory.resolve("connections.db"));
        for (int i = 0; i < 2; i++) {
            try (Connection connection = database.getConnection(); Statement statement = connection.createStatement()) {
                try (ResultSet foreignKeys = statement.executeQuery("PRAGMA foreign_keys")) {
                    assertEquals(1, foreignKeys.getInt(1));
                }
                try (ResultSet timeout = statement.executeQuery("PRAGMA busy_timeout")) {
                    assertTrue(timeout.getInt(1) > 0);
                }
            }
        }
        try (Connection connection = database.getConnection(); Statement statement = connection.createStatement()) {
            statement.executeUpdate("CREATE TABLE parents (id INTEGER PRIMARY KEY)");
            statement.executeUpdate("CREATE TABLE children (parent_id INTEGER REFERENCES parents(id))");
            assertThrows(SQLException.class, () -> statement.executeUpdate("INSERT INTO children VALUES (99)"));
        }
    }

    @Test
    void explicitJdbcTimeoutTakesPrecedenceOverTheDefault() throws Exception {
        DatabaseConnection database = new DatabaseConnection(
                "jdbc:sqlite:" + directory.resolve("explicit-timeout.db") + "?busy_timeout=1234");
        try (Connection connection = database.getConnection(); Statement statement = connection.createStatement();
                ResultSet timeout = statement.executeQuery("PRAGMA busy_timeout")) {
            assertEquals(1234, timeout.getInt(1));
        }
    }
}
