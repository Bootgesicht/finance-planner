package com.bootgesicht.financeplanner.repository;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Repository;
import org.sqlite.Function;

import com.bootgesicht.financeplanner.dto.DescriptionSuggestionResponse;

@Repository
public class DescriptionSuggestionRepository {

    private final DatabaseConnection databaseConnection;

    public DescriptionSuggestionRepository(DatabaseConnection databaseConnection) {
        this.databaseConnection = databaseConnection;
    }

    public List<DescriptionSuggestionResponse> findDescriptionSuggestions(String prefix, int limit) {
        // SQLite LOWER only handles ASCII. This connection-local function also normalizes
        // umlauts and surrounding whitespace, without changing historical descriptions.
        String sql = """
                WITH matching AS (
                    SELECT id, entry_date, description, subcategory_id,
                           normalize_description(description) AS normalized_description
                    FROM entries
                    WHERE instr(normalize_description(description), ?) = 1
                ), description_entries AS (
                    SELECT *,
                           COUNT(*) OVER (PARTITION BY normalized_description) AS usage_count,
                           ROW_NUMBER() OVER (
                               PARTITION BY normalized_description ORDER BY entry_date DESC, id DESC
                           ) AS display_rank
                    FROM matching
                ), top_descriptions AS (
                    SELECT * FROM description_entries
                    WHERE display_rank = 1
                    ORDER BY usage_count DESC, entry_date DESC, id DESC, normalized_description
                    LIMIT ?
                ), active_entries AS (
                    SELECT m.normalized_description, m.entry_date, m.id,
                           c.id AS category_id, c.name AS category_name,
                           s.id AS subcategory_id, s.name AS subcategory_name,
                           COUNT(*) OVER (
                               PARTITION BY m.normalized_description, s.id
                           ) AS combination_count,
                           ROW_NUMBER() OVER (
                               PARTITION BY m.normalized_description, s.id
                               ORDER BY m.entry_date DESC, m.id DESC
                           ) AS combination_entry_rank
                    FROM matching m
                    JOIN top_descriptions t ON t.normalized_description = m.normalized_description
                    JOIN subcategories s ON s.id = m.subcategory_id
                    JOIN categories c ON c.id = s.category_id
                    WHERE c.archived = 0 AND s.archived = 0
                ), ranked_assignments AS (
                    SELECT *, ROW_NUMBER() OVER (
                        PARTITION BY normalized_description
                        ORDER BY combination_count DESC, entry_date DESC, id DESC, subcategory_id
                    ) AS assignment_rank
                    FROM active_entries
                    WHERE combination_entry_rank = 1
                )
                SELECT t.description, a.category_id, a.category_name,
                       a.subcategory_id, a.subcategory_name
                FROM top_descriptions t
                LEFT JOIN ranked_assignments a
                    ON a.normalized_description = t.normalized_description AND a.assignment_rank = 1
                ORDER BY t.usage_count DESC, t.entry_date DESC, t.id DESC, t.normalized_description
                """;

        List<DescriptionSuggestionResponse> suggestions = new ArrayList<>();
        try (Connection connection = databaseConnection.getConnection()) {
            Function.create(connection, "normalize_description", new Function() {
                @Override
                protected void xFunc() throws SQLException {
                    String description = value_text(0);
                    result(description == null ? "" : normalizeDescription(description));
                }
            });
            try (PreparedStatement statement = connection.prepareStatement(sql)) {
                statement.setString(1, normalizeDescription(prefix));
                statement.setInt(2, limit);
                try (ResultSet resultSet = statement.executeQuery()) {
                    while (resultSet.next()) {
                        suggestions.add(new DescriptionSuggestionResponse(
                                resultSet.getString("description").strip(),
                                getNullableInteger(resultSet, "category_id"),
                                resultSet.getString("category_name"),
                                getNullableInteger(resultSet, "subcategory_id"),
                                resultSet.getString("subcategory_name")));
                    }
                }
            }
        } catch (SQLException exception) {
            throw new RepositoryException("Die Beschreibungsvorschläge konnten nicht geladen werden.", exception);
        }
        return suggestions;
    }

    private String normalizeDescription(String description) {
        return description.strip().toLowerCase(Locale.ROOT);
    }

    private Integer getNullableInteger(ResultSet resultSet, String columnName) throws SQLException {
        int value = resultSet.getInt(columnName);
        return resultSet.wasNull() ? null : value;
    }
}
