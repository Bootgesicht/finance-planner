package com.bootgesicht.financeplanner.repository;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;

/** Resolves the database once, independently of Maven's root/backend launch directory. */
final class DatabaseLocation {

    private static final String SQLITE_PREFIX = "jdbc:sqlite:";

    private DatabaseLocation() {
    }

    static String resolve(String configuredUrl, Path workingDirectory) {
        if (configuredUrl == null || configuredUrl.isBlank()) {
            Path database = findProjectRoot(workingDirectory).resolve("database/finance.db");
            if (!Files.isRegularFile(database)) {
                throw new IllegalStateException("Die vorhandene Datenbank fehlt: " + database
                        + ". FINANCE_PLANNER_DATABASE_URL muss auf eine vorbereitete Datenbank zeigen.");
            }
            return SQLITE_PREFIX + database;
        }
        if (!configuredUrl.startsWith(SQLITE_PREFIX)) {
            throw new IllegalArgumentException("app.database.url muss eine jdbc:sqlite:-URL sein.");
        }

        String location = configuredUrl.substring(SQLITE_PREFIX.length());
        String query = location.contains("?") ? location.substring(location.indexOf('?') + 1) : "";
        String path = location.contains("?") ? location.substring(0, location.indexOf('?')) : location;
        boolean memoryMode = Arrays.stream(query.split("&")).anyMatch("mode=memory"::equals);
        if (path.equals(":memory:") || path.equals("file::memory:")
                || location.startsWith("file:") && memoryMode) {
            return configuredUrl;
        }
        if (location.startsWith("file:/")) {
            return configuredUrl;
        }
        if (path.isBlank() || location.startsWith("file:")) {
            throw new IllegalArgumentException("Bitte eine absolute SQLite-Datei-URL angeben.");
        }

        Path database = Path.of(path);
        if (!database.isAbsolute()) {
            Path root = findProjectRoot(workingDirectory);
            // This was the shipped default when Maven ran from backend. Keep old
            // overrides on the actual household DB instead of its parent directory.
            database = path.replace('\\', '/').equals("../database/finance.db")
                    ? root.resolve("database/finance.db") : root.resolve(database);
        }
        return SQLITE_PREFIX + database.normalize().toAbsolutePath() + (location.contains("?") ? "?" + query : "");
    }

    private static Path findProjectRoot(Path workingDirectory) {
        Path candidate = workingDirectory.toAbsolutePath().normalize();
        while (candidate != null) {
            if (Files.isRegularFile(candidate.resolve("backend/pom.xml"))
                    && Files.isRegularFile(candidate.resolve("frontend/package.json"))) {
                return candidate;
            }
            candidate = candidate.getParent();
        }
        throw new IllegalStateException("Projektverzeichnis konnte nicht ermittelt werden. Bitte aus dem Projekt-Root "
                + "oder backend starten oder FINANCE_PLANNER_DATABASE_URL als absolute SQLite-URL setzen.");
    }
}
