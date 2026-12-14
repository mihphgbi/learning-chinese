package com.learningchinese.exception;

public class AccountAlreadyExistsException extends RuntimeException {

    public AccountAlreadyExistsException(Throwable cause) {
        super("Account already exists", cause);
    }
}
