package com.bootgesicht.financeplanner.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.bootgesicht.financeplanner.dto.DescriptionSuggestionResponse;
import com.bootgesicht.financeplanner.repository.EntryRepository;
import com.bootgesicht.financeplanner.repository.DescriptionSuggestionRepository;
import com.bootgesicht.financeplanner.repository.SubcategoryRepository;

@ExtendWith(MockitoExtension.class)
class EntryServiceSuggestionTest {

    @Mock
    private EntryRepository entryRepository;

    @Mock
    private SubcategoryRepository subcategoryRepository;

    @Mock
    private DescriptionSuggestionRepository suggestions;

    private EntryService service;

    @BeforeEach
    void setUp() {
        service = new EntryService(entryRepository, subcategoryRepository, suggestions);
    }

    @Test
    void avoidsQueryingHistoryUntilAtLeastTwoTrimmedCharactersAreEntered() {
        for (String query : new String[] { null, "", "  ", " R ", "\tR\n", "\uD83D\uDE00" }) {
            assertEquals(List.of(), service.getDescriptionSuggestions(query));
        }
        verifyNoInteractions(entryRepository, subcategoryRepository, suggestions);
    }

    @Test
    void queriesSharedHistoryWithTrimmedPrefixAndFixedSmallLimit() {
        List<DescriptionSuggestionResponse> suggestions = List.of(
                new DescriptionSuggestionResponse("Rewe", 1, "Täglicher Bedarf", 11, "Lebensmittel"));
        when(this.suggestions.findDescriptionSuggestions("Re", 8)).thenReturn(suggestions);

        assertEquals(suggestions, service.getDescriptionSuggestions(" \tRe\n "));

        verify(this.suggestions).findDescriptionSuggestions("Re", 8);
        verifyNoInteractions(entryRepository, subcategoryRepository);
    }
}
