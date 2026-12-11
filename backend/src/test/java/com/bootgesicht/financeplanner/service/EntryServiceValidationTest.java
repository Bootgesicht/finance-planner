package com.bootgesicht.financeplanner.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.bootgesicht.financeplanner.dto.EntryRequest;
import com.bootgesicht.financeplanner.model.Entry;
import com.bootgesicht.financeplanner.repository.EntryRepository;
import com.bootgesicht.financeplanner.repository.DescriptionSuggestionRepository;
import com.bootgesicht.financeplanner.repository.SubcategoryRepository;

class EntryServiceValidationTest {

    private EntryRepository entries;
    private EntryService service;

    @BeforeEach
    void setUp() {
        entries = mock(EntryRepository.class);
        SubcategoryRepository subcategories = mock(SubcategoryRepository.class);
        when(subcategories.isAvailableForNewEntries(11)).thenReturn(true);
        service = new EntryService(entries, subcategories, mock(DescriptionSuggestionRepository.class));
    }

    @Test
    void invalidAmountsAreRejectedBeforeAnythingIsSaved() {
        for (double amount : new double[] { 0, -1, Double.NaN, Double.POSITIVE_INFINITY }) {
            EntryRequest request = validRequest();
            when(request.getAmount()).thenReturn(amount);
            assertBadRequest(() -> service.createEntry(request, 7));
        }
        verify(entries, never()).save(any());
    }

    @Test
    void requiredFieldsAreAlsoValidatedForDirectApiClients() {
        EntryRequest missingDate = validRequest();
        when(missingDate.getDate()).thenReturn(null);
        assertBadRequest(() -> service.createEntry(missingDate, 7));
        EntryRequest blankDescription = validRequest();
        when(blankDescription.getDescription()).thenReturn(" \t ");
        assertBadRequest(() -> service.createEntry(blankDescription, 7));
        EntryRequest missingDescription = validRequest();
        when(missingDescription.getDescription()).thenReturn(null);
        assertBadRequest(() -> service.createEntry(missingDescription, 7));
        EntryRequest missingPerson = validRequest();
        when(missingPerson.getPersonId()).thenReturn(0);
        assertBadRequest(() -> service.createEntry(missingPerson, 7));
        EntryRequest missingSubcategory = validRequest();
        when(missingSubcategory.getSubcategoryId()).thenReturn(0);
        assertBadRequest(() -> service.createEntry(missingSubcategory, 7));
        verify(entries, never()).save(any());
    }

    @Test
    void invalidUpdatesDoNotChangeAnExistingEntry() {
        when(entries.findById(4)).thenReturn(new Entry(4, LocalDate.of(2026, 1, 1), 10,
                "Alt", 11, 1, null, null, null));
        EntryRequest request = validRequest();
        when(request.getAmount()).thenReturn(-10.0);

        assertBadRequest(() -> service.updateEntry(4, request, 8));
        verify(entries, never()).updateById(any(Integer.class), any());
    }

    @Test
    void negativeLatestLimitsCannotDisableTheSqlLimit() {
        for (int limit : new int[] { -1, Integer.MIN_VALUE }) {
            assertBadRequest(() -> service.getLatestEntries(limit, null));
        }
        service.getLatestEntries(0, null);
        service.getLatestEntries(101, null);
        verify(entries).findLatestEntries(0, null);
        verify(entries).findLatestEntries(101, null);
    }

    private EntryRequest validRequest() {
        EntryRequest request = mock(EntryRequest.class);
        when(request.getDate()).thenReturn(LocalDate.of(2026, 1, 1));
        when(request.getAmount()).thenReturn(12.5);
        when(request.getDescription()).thenReturn("Rewe");
        when(request.getSubcategoryId()).thenReturn(11);
        when(request.getPersonId()).thenReturn(1);
        return request;
    }

    private void assertBadRequest(Runnable action) {
        ResponseStatusException exception = assertThrows(ResponseStatusException.class, action::run);
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }
}
