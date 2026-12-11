package com.bootgesicht.financeplanner.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.bootgesicht.financeplanner.dto.EntryOverviewResponse;
import com.bootgesicht.financeplanner.dto.DescriptionSuggestionResponse;
import com.bootgesicht.financeplanner.dto.EntryRequest;
import com.bootgesicht.financeplanner.dto.LatestEntryResponse;
import com.bootgesicht.financeplanner.model.Entry;
import com.bootgesicht.financeplanner.repository.EntryRepository;
import com.bootgesicht.financeplanner.repository.DescriptionSuggestionRepository;
import com.bootgesicht.financeplanner.repository.SubcategoryRepository;

@Service
public class EntryService {

    private static final int DESCRIPTION_SUGGESTION_LIMIT = 8;

    private final EntryRepository entryRepository;
    private final SubcategoryRepository subcategoryRepository;
    private final DescriptionSuggestionRepository descriptionSuggestionRepository;

    public EntryService(
            EntryRepository entryRepository,
            SubcategoryRepository subcategoryRepository,
            DescriptionSuggestionRepository descriptionSuggestionRepository) {
        this.entryRepository = entryRepository;
        this.subcategoryRepository = subcategoryRepository;
        this.descriptionSuggestionRepository = descriptionSuggestionRepository;
    }

    public List<Entry> getAllEntries() {
        return entryRepository.findAll();
    }

    public List<DescriptionSuggestionResponse> getDescriptionSuggestions(String query) {
        String prefix = query == null ? "" : query.strip();
        if (prefix.codePointCount(0, prefix.length()) < 2) {
            return List.of();
        }
        return descriptionSuggestionRepository.findDescriptionSuggestions(prefix, DESCRIPTION_SUGGESTION_LIMIT);
    }

    public Entry getEntryById(int id) {
        return entryRepository.findById(id);
    }

    public List<Entry> getEntriesBySubcategoryId(int subcategoryId) {
        return entryRepository.findBySubcategoryId(subcategoryId);
    }

    public List<Entry> getEntriesByPersonId(int personId) {
        return entryRepository.findByPersonId(personId);
    }

    public List<LatestEntryResponse> getLatestEntries(int limit, Integer createdByUserId) {
        if (limit < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'limit' darf nicht negativ sein.");
        }
        return entryRepository.findLatestEntries(limit, createdByUserId);
    }

    public List<EntryOverviewResponse> searchEntries(
            String startDate,
            String endDate,
            Integer personId,
            Integer categoryId,
            Integer subcategoryId,
            String description,
            Integer createdByUserId) {

        return entryRepository.searchEntries(
                startDate,
                endDate,
                personId,
                categoryId,
                subcategoryId,
                description,
                createdByUserId);
    }

    public void createEntry(EntryRequest request, int currentUserId) {
        validateRequest(request);
        requireSelectableSubcategory(request.getSubcategoryId());
        Entry entry = new Entry(
                0,
                request.getDate(),
                request.getAmount(),
                request.getDescription(),
                request.getSubcategoryId(),
                request.getPersonId(),
                request.getNote(),
                null,
                null,
                currentUserId,
                currentUserId);

        if (!entryRepository.save(entry)) {
            throw assignmentConflict();
        }
    }

    public void updateEntry(int id, EntryRequest request, int currentUserId) {
        Entry existingEntry = entryRepository.findById(id);
        if (existingEntry == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Eintrag wurde nicht gefunden.");
        }

        validateRequest(request);

        if (existingEntry.getSubcategoryId() != request.getSubcategoryId()) {
            requireSelectableSubcategory(request.getSubcategoryId());
        }

        Entry entry = new Entry(
                id,
                request.getDate(),
                request.getAmount(),
                request.getDescription(),
                request.getSubcategoryId(),
                request.getPersonId(),
                request.getNote(),
                null,
                null,
                existingEntry.getCreatedByUserId(),
                currentUserId);

        if (!entryRepository.updateById(id, entry)) {
            throw assignmentConflict();
        }
    }

    public void deleteEntryById(int id) {
        entryRepository.deleteById(id);
    }

    private void validateRequest(EntryRequest request) {
        if (request == null || request.getDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bitte ein Datum angeben.");
        }
        if (!Double.isFinite(request.getAmount()) || request.getAmount() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bitte einen gültigen positiven Betrag angeben.");
        }
        if (request.getDescription() == null || request.getDescription().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bitte eine Beschreibung angeben.");
        }
        if (request.getSubcategoryId() <= 0 || request.getPersonId() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bitte Subkategorie und Person auswählen.");
        }
    }

    private void requireSelectableSubcategory(int subcategoryId) {
        if (!subcategoryRepository.isAvailableForNewEntries(subcategoryId)) {
            throw assignmentConflict();
        }
    }

    private ResponseStatusException assignmentConflict() {
        return new ResponseStatusException(HttpStatus.CONFLICT,
                "Die gewählte Zuordnung ist nicht mehr verfügbar. Bitte den Eintrag und die Kategorieauswahl neu laden.");
    }
}
