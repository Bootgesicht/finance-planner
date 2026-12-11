package com.bootgesicht.financeplanner.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.bootgesicht.financeplanner.dto.PersonRequest;
import com.bootgesicht.financeplanner.repository.PersonRepository;

class PersonServiceTest {

    @Test
    void missingPersonNameOrRoleIsABadRequestRatherThanADatabaseWriteOrNullPointer() {
        PersonRepository repository = mock(PersonRepository.class);
        PersonService service = new PersonService(repository);
        PersonRequest request = mock(PersonRequest.class);

        ResponseStatusException noName = assertThrows(ResponseStatusException.class,
                () -> service.createPerson(request));
        assertEquals(HttpStatus.BAD_REQUEST, noName.getStatusCode());
        when(request.getName()).thenReturn("Familie");
        ResponseStatusException noRole = assertThrows(ResponseStatusException.class,
                () -> service.createPerson(request));
        assertEquals(HttpStatus.BAD_REQUEST, noRole.getStatusCode());
        verify(repository, never()).save(any());
    }
}
