package com.bootgesicht.financeplanner.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.bootgesicht.financeplanner.dto.PersonRequest;
import com.bootgesicht.financeplanner.model.Person;
import com.bootgesicht.financeplanner.repository.PersonRepository;

@Service
public class PersonService {

    private final PersonRepository personRepository;

    public PersonService(PersonRepository personRepository) {
        this.personRepository = personRepository;
    }

    public List<Person> getAllPersons() {
        return personRepository.findAll();
    }

    public Person getPersonById(int id) {
        return personRepository.findById(id);
    }

    public void createPerson(PersonRequest request) {
        if (request == null || request.getName() == null || request.getName().isBlank() || request.getRole() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bitte Personenname und Rolle angeben.");
        }
        Person person = new Person(
                0,
                request.getName(),
                request.getRole());

        personRepository.save(person);
    }
}
