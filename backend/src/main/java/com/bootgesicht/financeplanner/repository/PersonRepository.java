package com.bootgesicht.financeplanner.repository;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Repository;

import com.bootgesicht.financeplanner.model.Person;
import com.bootgesicht.financeplanner.model.PersonRole;

@Repository
public class PersonRepository {

    private final DatabaseConnection databaseConnection;

    public PersonRepository(DatabaseConnection databaseConnection) {
        this.databaseConnection = databaseConnection;
    }

    public List<Person> findAll() {
        List<Person> persons = new ArrayList<>();

        String sql = """
                SELECT id, name, role
                FROM persons
                """;

        try (
                Connection conn = databaseConnection.getConnection();
                PreparedStatement ps = conn.prepareStatement(sql);
                ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                persons.add(mapRowToPerson(rs));
            }
        } catch (SQLException e) {
            throw new RepositoryException("Personen konnten nicht verarbeitet werden.", e);
        }

        return persons;
    }

    public Person findById(int id) {
        String sql = """
                SELECT id, name, role
                FROM persons
                WHERE id = ?
                """;

        try (
                Connection conn = databaseConnection.getConnection();
                PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapRowToPerson(rs);
                }
            }
        } catch (SQLException e) {
            throw new RepositoryException("Personen konnten nicht verarbeitet werden.", e);
        }

        return null;
    }

    public void save(Person person) {
        String sql = """
                INSERT INTO persons (name, role)
                VALUES (?, ?)
                """;

        try (
                Connection conn = databaseConnection.getConnection();
                PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, person.getPersonName());
            ps.setString(2, person.getPersonRole().name());
            ps.executeUpdate();
        } catch (SQLException e) {
            throw new RepositoryException("Personen konnten nicht verarbeitet werden.", e);
        }
    }

    private Person mapRowToPerson(ResultSet rs) throws SQLException {
        return new Person(
                rs.getInt("id"),
                rs.getString("name"),
                PersonRole.valueOf(rs.getString("role")));
    }
}