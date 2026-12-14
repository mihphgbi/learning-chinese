package com.learningchinese.admin.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class InvalidVocabularyFileException extends ResponseStatusException {

    public InvalidVocabularyFileException(String message) {
        super(HttpStatus.BAD_REQUEST, message);
    }

    public InvalidVocabularyFileException(String message, Throwable cause) {
        super(HttpStatus.BAD_REQUEST, message, cause);
    }
}
