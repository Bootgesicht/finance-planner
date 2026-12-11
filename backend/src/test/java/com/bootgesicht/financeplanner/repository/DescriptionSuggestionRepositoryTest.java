package com.bootgesicht.financeplanner.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import com.bootgesicht.financeplanner.dto.DescriptionSuggestionResponse;
import com.bootgesicht.financeplanner.model.Entry;

class DescriptionSuggestionRepositoryTest {

    @TempDir
    Path tempDirectory;

    private DatabaseConnection databaseConnection;
    private DescriptionSuggestionRepository repository;

    @BeforeEach
    void setUp() throws Exception {
        databaseConnection = new DatabaseConnection("jdbc:sqlite:" + tempDirectory.resolve("suggestions.db"));
        try (Connection connection = databaseConnection.getConnection(); Statement statement = connection.createStatement()) {
            statement.executeUpdate("CREATE TABLE categories (id INTEGER PRIMARY KEY, name TEXT, kind TEXT)");
            statement.executeUpdate("CREATE TABLE subcategories (id INTEGER PRIMARY KEY, category_id INTEGER, name TEXT)");
            statement.executeUpdate("CREATE TABLE persons (id INTEGER PRIMARY KEY, name TEXT, role TEXT)");
            statement.executeUpdate("""
                    CREATE TABLE entries (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        entry_date TEXT NOT NULL,
                        amount NUMERIC NOT NULL,
                        description TEXT NOT NULL,
                        subcategory_id INTEGER NOT NULL,
                        person_id INTEGER,
                        note TEXT,
                        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )
                    """);
            statement.executeUpdate("INSERT INTO categories VALUES (1, 'Täglicher Bedarf', 'EXPENSE')");
            statement.executeUpdate("INSERT INTO categories VALUES (2, 'Freizeit', 'EXPENSE')");
            statement.executeUpdate("INSERT INTO categories VALUES (3, 'Alte Kategorie', 'EXPENSE')");
            statement.executeUpdate("INSERT INTO subcategories VALUES (11, 1, 'Lebensmittel')");
            statement.executeUpdate("INSERT INTO subcategories VALUES (12, 1, 'Haushalt')");
            statement.executeUpdate("INSERT INTO subcategories VALUES (13, 1, 'Alte Subkategorie')");
            statement.executeUpdate("INSERT INTO subcategories VALUES (21, 2, 'Hobby')");
            statement.executeUpdate("INSERT INTO subcategories VALUES (31, 3, 'Einkaufen')");
            statement.executeUpdate("INSERT INTO persons VALUES (1, 'Familie', 'ADULT')");
        }
        new DatabaseMigration(databaseConnection).run(null);
        try (Connection connection = databaseConnection.getConnection(); Statement statement = connection.createStatement()) {
            statement.executeUpdate("INSERT INTO users VALUES (1, 'jonas', 'hash-1', 'Jonas', 1)");
            statement.executeUpdate("INSERT INTO users VALUES (2, 'annina', 'hash-2', 'Annina', 1)");
            statement.executeUpdate("UPDATE categories SET archived = 1 WHERE id = 3");
            statement.executeUpdate("UPDATE subcategories SET archived = 1 WHERE id = 13");
        }
        repository = new DescriptionSuggestionRepository(databaseConnection);
    }

    @Test
    void deduplicatesTrimmedCaseVariantsAndRanksUsageBeforeRecency() throws Exception {
        add("REWE", 11, "2026-01-01", 1);
        add("rewe", 11, "2026-02-01", 2);
        add("\t Rewe \n", 11, "2026-03-01", null);
        add("Restaurant Kreta", 21, "2026-12-01", 1);
        add("Nicht passend", 11, "2026-12-02", 1);

        List<DescriptionSuggestionResponse> suggestions = repository.findDescriptionSuggestions("  rE  ", 8);

        assertEquals(List.of("Rewe", "Restaurant Kreta"), descriptions(suggestions));
        DescriptionSuggestionResponse rewe = suggestions.get(0);
        assertEquals(1, rewe.getCategoryId());
        assertEquals("Täglicher Bedarf", rewe.getCategoryName());
        assertEquals(11, rewe.getSubcategoryId());
        assertEquals("Lebensmittel", rewe.getSubcategoryName());
        assertEquals("\t Rewe \n", new EntryRepository(databaseConnection).findById(3).getDescription());
    }

    @Test
    void ranksTiedDescriptionsByMostRecentEntryDateThenId() throws Exception {
        add("Rewe", 11, "2026-05-01", 1);
        add("Restaurant", 21, "2026-05-01", 1);
        add("Reisebüro", 21, "2026-04-01", 1);

        assertEquals(List.of("Restaurant", "Rewe", "Reisebüro"),
                descriptions(repository.findDescriptionSuggestions("Re", 8)));
    }

    @Test
    void supportsCaseInsensitiveUnicodeAndLiteralPrefixCharacters() throws Exception {
        add("  ÄRZTE  ", 11, "2026-01-01", 1);
        add("ärzte", 11, "2026-01-02", 1);
        add("Re% Rabatt", 11, "2026-01-01", 1);
        add("Re_ Laden", 11, "2026-01-01", 1);
        add("Re\\ Laden", 11, "2026-01-01", 1);
        add("Rewe", 11, "2026-01-01", 1);
        add("Laden Rewe", 11, "2026-01-01", 1);

        assertEquals(List.of("ärzte"), descriptions(repository.findDescriptionSuggestions("Är", 8)));
        assertEquals(List.of("Re% Rabatt"), descriptions(repository.findDescriptionSuggestions("Re%", 8)));
        assertEquals(List.of("Re_ Laden"), descriptions(repository.findDescriptionSuggestions("Re_", 8)));
        assertEquals(List.of("Re\\ Laden"), descriptions(repository.findDescriptionSuggestions("Re\\", 8)));
        assertTrue(repository.findDescriptionSuggestions("unbekannt", 8).isEmpty());
    }

    @Test
    void choosesMostFrequentActiveCombinationRatherThanLatestEntry() throws Exception {
        for (int i = 0; i < 10; i++) add("Amazon", 21, "2026-01-01", 1);
        for (int i = 0; i < 4; i++) add("Amazon", 12, "2026-12-01", 2);

        DescriptionSuggestionResponse suggestion = repository.findDescriptionSuggestions("Am", 8).get(0);

        assertEquals(2, suggestion.getCategoryId());
        assertEquals(21, suggestion.getSubcategoryId());
    }

    @Test
    void choosesMostRecentCombinationOnTiedUsageWithDeterministicIdFallback() throws Exception {
        add("Amazon", 11, "2026-05-01", 1);
        add("Amazon", 12, "2026-05-01", 1);
        add("Amazon", 21, "2026-04-01", 1);

        assertEquals(12, repository.findDescriptionSuggestions("Am", 8).get(0).getSubcategoryId());
    }

    @Test
    void fallsBackPastArchivedCategoryAndArchivedSubcategoryButCountsTheirUsage() throws Exception {
        for (int i = 0; i < 6; i++) add("Rewe", 31, "2026-12-01", 1);
        for (int i = 0; i < 4; i++) add("Rewe", 13, "2026-12-01", 1);
        add("Rewe", 11, "2026-01-01", 1);
        add("Restaurant", 21, "2026-12-01", 1);
        add("Restaurant", 21, "2026-12-01", 1);

        List<DescriptionSuggestionResponse> suggestions = repository.findDescriptionSuggestions("Re", 8);

        assertEquals("Rewe", suggestions.get(0).getDescription());
        assertEquals(1, suggestions.get(0).getCategoryId());
        assertEquals(11, suggestions.get(0).getSubcategoryId());
    }

    @Test
    void preservesKnownDescriptionWithoutAnyActiveAssignment() throws Exception {
        add("Rewe", 31, "2026-01-01", null);
        add("REWE", 13, "2026-02-01", 2);

        DescriptionSuggestionResponse suggestion = repository.findDescriptionSuggestions("Re", 8).get(0);

        assertEquals("REWE", suggestion.getDescription());
        assertNull(suggestion.getCategoryId());
        assertNull(suggestion.getCategoryName());
        assertNull(suggestion.getSubcategoryId());
        assertNull(suggestion.getSubcategoryName());
    }

    @Test
    void limitsTheResultAndImmediatelyIncludesNewlySavedDescriptions() throws Exception {
        for (int i = 0; i < 10; i++) add("Laden " + i, 11, "2026-01-01", 1);
        assertEquals(8, repository.findDescriptionSuggestions("La", 8).size());

        new EntryRepository(databaseConnection).save(new Entry(0, LocalDate.of(2026, 12, 1), 20, "Neuer Laden",
                11, 1, null, null, null, 2, 2));

        assertEquals(List.of("Neuer Laden"), descriptions(repository.findDescriptionSuggestions("Ne", 8)));
    }

    private List<String> descriptions(List<DescriptionSuggestionResponse> suggestions) {
        return suggestions.stream().map(DescriptionSuggestionResponse::getDescription).toList();
    }

    private void add(String description, int subcategoryId, String date, Integer creatorId) throws Exception {
        try (Connection connection = databaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement("""
                        INSERT INTO entries (entry_date, amount, description, subcategory_id, person_id,
                                             created_by_user_id, updated_by_user_id)
                        VALUES (?, 20, ?, ?, 1, ?, ?)
                        """)) {
            statement.setString(1, date);
            statement.setString(2, description);
            statement.setInt(3, subcategoryId);
            statement.setObject(4, creatorId);
            statement.setObject(5, creatorId);
            statement.executeUpdate();
        }
    }
}
