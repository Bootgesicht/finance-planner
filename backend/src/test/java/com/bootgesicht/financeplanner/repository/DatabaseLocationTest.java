package com.bootgesicht.financeplanner.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class DatabaseLocationTest {

    @TempDir
    Path directory;

    @Test
    void rootAndBackendLaunchesUseExactlyTheSameDefaultDatabase() throws Exception {
        Path project = prepareProject();
        Files.createDirectories(project.resolve("database"));
        Files.createFile(project.resolve("database/finance.db"));
        String expected = "jdbc:sqlite:" + project.resolve("database/finance.db");

        assertEquals(expected, DatabaseLocation.resolve("", project));
        assertEquals(expected, DatabaseLocation.resolve(null, project.resolve("backend")));
        assertFalse(Files.exists(project.resolve("backend/database")));
    }

    @Test
    void missingDefaultFailsWithoutCreatingOrFallingBackToAnotherDatabase() throws Exception {
        Path project = prepareProject();

        assertThrows(IllegalStateException.class, () -> DatabaseLocation.resolve("", project));
        assertFalse(Files.exists(project.resolve("database/finance.db")));
        assertFalse(Files.exists(project.resolve("backend/database/finance.db")));
    }

    @Test
    void outsideCheckoutAnExplicitAbsoluteOverrideIsRequired() {
        assertThrows(IllegalStateException.class, () -> DatabaseLocation.resolve("", directory));
        String explicitUrl = "jdbc:sqlite:" + directory.resolve("isolated-test.db");

        assertEquals(explicitUrl, DatabaseLocation.resolve(explicitUrl, directory));
        assertEquals(explicitUrl + "?busy_timeout=1000",
                DatabaseLocation.resolve(explicitUrl + "?busy_timeout=1000", directory));
        assertFalse(Files.exists(directory.resolve("isolated-test.db")));
    }

    @Test
    void explicitRelativeLocationsAreAnchoredAtProjectRootToo() throws Exception {
        Path project = prepareProject();
        String expected = "jdbc:sqlite:" + project.resolve("database/demo.db");

        assertEquals(expected, DatabaseLocation.resolve("jdbc:sqlite:database/demo.db", project));
        assertEquals(expected, DatabaseLocation.resolve("jdbc:sqlite:database/demo.db", project.resolve("backend")));
        String legacy = "jdbc:sqlite:" + project.resolve("database/finance.db");
        assertEquals(legacy, DatabaseLocation.resolve("jdbc:sqlite:../database/finance.db", project.resolve("backend")));
        assertEquals(legacy, DatabaseLocation.resolve("jdbc:sqlite:../database/finance.db", project));
    }

    @Test
    void sqliteMemoryAndAbsoluteUriOverridesRemainAvailableForTests() {
        assertEquals("jdbc:sqlite::memory:", DatabaseLocation.resolve("jdbc:sqlite::memory:", directory));
        String memory = "jdbc:sqlite:file:test?mode=memory&cache=shared";
        assertEquals(memory, DatabaseLocation.resolve(memory, directory));
        assertEquals("jdbc:sqlite:file::memory:?cache=shared",
                DatabaseLocation.resolve("jdbc:sqlite:file::memory:?cache=shared", directory));
        String fileUri = "jdbc:sqlite:" + directory.resolve("test.db").toUri();
        assertEquals(fileUri, DatabaseLocation.resolve(fileUri, directory));
    }

    @Test
    void malformedOrAmbiguousLocationsFailClearly() {
        assertThrows(IllegalArgumentException.class, () -> DatabaseLocation.resolve("jdbc:postgresql:test", directory));
        assertThrows(IllegalArgumentException.class, () -> DatabaseLocation.resolve("jdbc:sqlite:", directory));
        assertThrows(IllegalArgumentException.class, () -> DatabaseLocation.resolve("jdbc:sqlite:file:relative.db", directory));
        assertThrows(IllegalArgumentException.class,
                () -> DatabaseLocation.resolve("jdbc:sqlite:file:relative.db?notmode=memory", directory));
    }

    private Path prepareProject() throws Exception {
        Path project = directory.resolve("checkout");
        Files.createDirectories(project.resolve("backend"));
        Files.createDirectories(project.resolve("frontend"));
        Files.createFile(project.resolve("backend/pom.xml"));
        Files.createFile(project.resolve("frontend/package.json"));
        return project;
    }
}
