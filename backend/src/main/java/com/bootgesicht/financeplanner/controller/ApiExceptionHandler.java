package com.bootgesicht.financeplanner.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.bootgesicht.financeplanner.dto.ApiErrorResponse;
import com.bootgesicht.financeplanner.repository.RepositoryException;

@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler({HttpMessageNotReadableException.class, MissingServletRequestParameterException.class,
            MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ApiErrorResponse> handleInvalidRequest() {
        return ResponseEntity.badRequest().body(new ApiErrorResponse(400, "Die Anfrage enthält ungültige oder fehlende Angaben."));
    }

    @ExceptionHandler(RepositoryException.class)
    public ResponseEntity<ApiErrorResponse> handleRepositoryException(RepositoryException exception) {
        LOG.error("Datenbankanfrage fehlgeschlagen", exception);
        return ResponseEntity.internalServerError()
                .body(new ApiErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR.value(), "Die Datenbankanfrage ist fehlgeschlagen."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiErrorResponse> handleResponseStatusException(ResponseStatusException exception) {
        int status = exception.getStatusCode().value();
        return ResponseEntity
                .status(exception.getStatusCode())
                .body(new ApiErrorResponse(status, exception.getReason()));
    }
}
