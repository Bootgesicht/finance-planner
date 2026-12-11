package com.bootgesicht.financeplanner.repository;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.sql.SQLException;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;

import com.bootgesicht.financeplanner.model.Person;
import com.bootgesicht.financeplanner.model.PersonRole;

class RepositoryFailureTest {

    @Test
    void unavailableDatabaseNeverLooksLikeSuccessfulPersonReadOrWrite() throws Exception {
        DatabaseConnection database = unavailableDatabase();
        PersonRepository repository = new PersonRepository(database);

        assertThrows(RepositoryException.class, repository::findAll);
        assertThrows(RepositoryException.class, () -> repository.findById(1));
        assertThrows(RepositoryException.class, () -> repository.save(new Person(0, "Familie", PersonRole.HOUSEHOLD)));
    }

    @Test
    void analyticsUsesTheSameRepositoryFailureContract() throws Exception {
        AnalyticsRepository repository = new AnalyticsRepository(unavailableDatabase());
        LocalDate date = LocalDate.of(2026, 1, 1);

        assertThrows(RepositoryException.class, () -> repository.getOverview(date, date));
        assertThrows(RepositoryException.class, () -> repository.getMonthlyTotalsByKind("EXPENSE"));
    }

    private DatabaseConnection unavailableDatabase() throws Exception {
        DatabaseConnection database = mock(DatabaseConnection.class);
        when(database.getConnection()).thenThrow(new SQLException("test database unavailable"));
        return database;
    }
}
