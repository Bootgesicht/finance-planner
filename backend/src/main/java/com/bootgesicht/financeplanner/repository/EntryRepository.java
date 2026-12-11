package com.bootgesicht.financeplanner.repository;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;


import org.springframework.stereotype.Repository;



import com.bootgesicht.financeplanner.dto.EntryOverviewResponse;
import com.bootgesicht.financeplanner.dto.LatestEntryResponse;
import com.bootgesicht.financeplanner.model.Entry;

@Repository
public class EntryRepository {

    private final DatabaseConnection databaseConnection;

    public EntryRepository(DatabaseConnection databaseConnection) {
        this.databaseConnection = databaseConnection;
    }

    public List<Entry> findAll() {
        return findEntries("");
    }

    public Entry findById(int id) {
        List<Entry> entries = findEntries("WHERE id = ?", id);
        return entries.isEmpty() ? null : entries.get(0);
    }

    public List<Entry> findBySubcategoryId(int subcategoryId) {
        return findEntries("WHERE subcategory_id = ?", subcategoryId);
    }

    public List<Entry> findByPersonId(int personId) {
        return findEntries("WHERE person_id = ?", personId);
    }

    public List<Entry> findByDateBetween(String from, String to) {
        return findEntries("WHERE entry_date BETWEEN ? AND ?", from, to);
    }

    private List<Entry> findEntries(String condition, Object... parameters) {
        String sql = """
                SELECT id, entry_date, amount, description, subcategory_id, person_id, note,
                       created_at, updated_at, created_by_user_id, updated_by_user_id
                FROM entries
                """ + condition;
        List<Entry> entries = new ArrayList<>();
        try (Connection connection = databaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)) {
            for (int index = 0; index < parameters.length; index++) {
                statement.setObject(index + 1, parameters[index]);
            }
            try (ResultSet resultSet = statement.executeQuery()) {
                while (resultSet.next()) entries.add(mapRowToEntry(resultSet));
            }
        } catch (SQLException exception) {
            throw new RepositoryException("Die Einträge konnten nicht geladen werden.", exception);
        }
        return entries;
    }

    public List<LatestEntryResponse> findLatestEntries(int limit, Integer createdByUserId) {
        List<LatestEntryResponse> latestEntries = new ArrayList<>();

        String sql = """
                SELECT
                    e.id,
                    e.entry_date,
                    e.amount,
                    e.description,
                    p.name AS person_name,
                    c.name AS category_name,
                    c.kind AS category_kind,
                    s.name AS subcategory_name,
                    e.created_by_user_id,
                    creator.display_name AS created_by_display_name
                FROM entries e
                LEFT JOIN persons p ON e.person_id = p.id
                JOIN subcategories s ON e.subcategory_id = s.id
                JOIN categories c ON s.category_id = c.id
                LEFT JOIN users creator ON e.created_by_user_id = creator.id
                WHERE (? IS NULL OR e.created_by_user_id = ?)
                ORDER BY e.entry_date DESC, e.id DESC
                LIMIT ?
                """;

        try (
                Connection conn = databaseConnection.getConnection();
                PreparedStatement ps = conn.prepareStatement(sql)) {
            if (createdByUserId == null) {
                ps.setNull(1, Types.INTEGER);
                ps.setNull(2, Types.INTEGER);
            } else {
                ps.setInt(1, createdByUserId);
                ps.setInt(2, createdByUserId);
            }
            ps.setInt(3, limit);

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    LatestEntryResponse entry = new LatestEntryResponse(
                            rs.getInt("id"),
                            rs.getString("entry_date"),
                            rs.getDouble("amount"),
                            rs.getString("description"),
                            rs.getString("person_name"),
                            rs.getString("category_name"),
                            rs.getString("subcategory_name"),
                            rs.getString("category_kind"),
                            getNullableInteger(rs, "created_by_user_id"),
                            rs.getString("created_by_display_name"));

                    latestEntries.add(entry);
                }
            }
        } catch (SQLException e) {
            throw new RepositoryException("Die letzten Einträge konnten nicht geladen werden.", e);
        }

        return latestEntries;
    }

    public List<EntryOverviewResponse> searchEntries(
            String startDate,
            String endDate,
            Integer personId,
            Integer categoryId,
            Integer subcategoryId,
            String description,
            Integer createdByUserId) {

        List<EntryOverviewResponse> entries = new ArrayList<>();

        StringBuilder sql = new StringBuilder("""
                SELECT
                    e.id,
                    e.entry_date,
                    e.amount,
                    e.description,
                    e.note,
                    p.id AS person_id,
                    p.name AS person_name,
                    c.id AS category_id,
                    c.name AS category_name,
                    c.kind AS category_kind,
                    s.id AS subcategory_id,
                    s.name AS subcategory_name,
                    e.created_by_user_id,
                    creator.display_name AS created_by_display_name
                FROM entries e
                LEFT JOIN persons p ON e.person_id = p.id
                JOIN subcategories s ON e.subcategory_id = s.id
                JOIN categories c ON s.category_id = c.id
                LEFT JOIN users creator ON e.created_by_user_id = creator.id
                WHERE 1 = 1
                """);

        List<Object> parameters = new ArrayList<>();

        if (startDate != null && !startDate.isBlank()) {
            sql.append(" AND e.entry_date >= ?");
            parameters.add(startDate);
        }

        if (endDate != null && !endDate.isBlank()) {
            sql.append(" AND e.entry_date <= ?");
            parameters.add(endDate);
        }

        if (personId != null) {
            sql.append(" AND e.person_id = ?");
            parameters.add(personId);
        }

        if (categoryId != null) {
            sql.append(" AND c.id = ?");
            parameters.add(categoryId);
        }

        if (subcategoryId != null) {
            sql.append(" AND e.subcategory_id = ?");
            parameters.add(subcategoryId);
        }

        if (description != null && !description.isBlank()) {
            sql.append(" AND LOWER(e.description) LIKE LOWER(?)");
            parameters.add("%" + description + "%");
        }

        if (createdByUserId != null) {
            sql.append(" AND e.created_by_user_id = ?");
            parameters.add(createdByUserId);
        }

        sql.append(" ORDER BY e.entry_date DESC, e.id DESC");

        try (
                Connection conn = databaseConnection.getConnection();
                PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < parameters.size(); i++) {
                ps.setObject(i + 1, parameters.get(i));
            }

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    EntryOverviewResponse entry = new EntryOverviewResponse(
                            rs.getInt("id"),
                            rs.getString("entry_date"),
                            rs.getDouble("amount"),
                            rs.getString("description"),
                            rs.getString("note"),
                            rs.getInt("person_id"),
                            rs.getString("person_name"),
                            rs.getInt("category_id"),
                            rs.getString("category_name"),
                            rs.getString("category_kind"),
                            rs.getInt("subcategory_id"),
                            rs.getString("subcategory_name"),
                            getNullableInteger(rs, "created_by_user_id"),
                            rs.getString("created_by_display_name"));

                    entries.add(entry);
                }
            }
        } catch (SQLException e) {
            throw new RepositoryException("Die Einträge konnten nicht durchsucht werden.", e);
        }

        return entries;
    }

    public boolean save(Entry entry) {
        String sql = """
                INSERT INTO entries (
                    entry_date, amount, description, subcategory_id, person_id, note,
                    created_by_user_id, updated_by_user_id
                )
                SELECT ?, ?, ?, ?, ?, ?, ?, ?
                FROM subcategories s
                JOIN categories c ON c.id = s.category_id
                WHERE s.id = ? AND s.archived = 0 AND c.archived = 0
                """;

        try (
                Connection conn = databaseConnection.getConnection();
                PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, entry.getDate().toString());
            ps.setDouble(2, entry.getAmount());
            ps.setString(3, entry.getDescription());
            ps.setInt(4, entry.getSubcategoryId());
            ps.setInt(5, entry.getPersonId());

            if (entry.getNote() != null) {
                ps.setString(6, entry.getNote());
            } else {
                ps.setNull(6, Types.VARCHAR);
            }

            ps.setInt(7, entry.getCreatedByUserId());
            ps.setInt(8, entry.getUpdatedByUserId());
            ps.setInt(9, entry.getSubcategoryId());

            return ps.executeUpdate() == 1;
        } catch (SQLException e) {
            throw new RepositoryException("Der Eintrag konnte nicht gespeichert werden.", e);
        }
    }

    public void deleteById(int id) {
        String sql = """
                DELETE FROM entries
                WHERE id = ?
                """;

        try (
                Connection conn = databaseConnection.getConnection();
                PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            ps.executeUpdate();
        } catch (SQLException e) {
            throw new RepositoryException("Der Eintrag konnte nicht gelöscht werden.", e);
        }
    }

    public boolean updateById(int id, Entry entry) {
        String sql = """
                UPDATE entries
                SET entry_date = ?,
                    amount = ?,
                    description = ?,
                    subcategory_id = ?,
                    person_id = ?,
                    note = ?,
                    updated_by_user_id = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                  AND (subcategory_id = ? OR EXISTS (
                      SELECT 1 FROM subcategories s
                      JOIN categories c ON c.id = s.category_id
                      WHERE s.id = ? AND s.archived = 0 AND c.archived = 0
                  ))
                """;

        try (
                Connection conn = databaseConnection.getConnection();
                PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, entry.getDate().toString());
            ps.setDouble(2, entry.getAmount());
            ps.setString(3, entry.getDescription());
            ps.setInt(4, entry.getSubcategoryId());
            ps.setInt(5, entry.getPersonId());

            if (entry.getNote() != null) {
                ps.setString(6, entry.getNote());
            } else {
                ps.setNull(6, Types.VARCHAR);
            }

            ps.setInt(7, entry.getUpdatedByUserId());
            ps.setInt(8, id);
            ps.setInt(9, entry.getSubcategoryId());
            ps.setInt(10, entry.getSubcategoryId());
            return ps.executeUpdate() == 1;
        } catch (SQLException e) {
            throw new RepositoryException("Der Eintrag konnte nicht aktualisiert werden.", e);
        }
    }

    private Entry mapRowToEntry(ResultSet rs) throws SQLException {
        return new Entry(
                rs.getInt("id"),
                LocalDate.parse(rs.getString("entry_date")),
                rs.getDouble("amount"),
                rs.getString("description"),
                rs.getInt("subcategory_id"),
                rs.getInt("person_id"),
                rs.getString("note"),
                parseTimestamp(rs.getString("created_at")),
                parseTimestamp(rs.getString("updated_at")),
                getNullableInteger(rs, "created_by_user_id"),
                getNullableInteger(rs, "updated_by_user_id"));
    }

    private LocalDateTime parseTimestamp(String timestamp) {
        return timestamp == null ? null : LocalDateTime.parse(timestamp.replace(" ", "T"));
    }

    private Integer getNullableInteger(ResultSet resultSet, String columnName) throws SQLException {
        int value = resultSet.getInt(columnName);
        return resultSet.wasNull() ? null : value;
    }
}
