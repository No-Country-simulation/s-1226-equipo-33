package com.energiai.backend.exception;

import org.springframework.validation.FieldError;

public record ValidationErrorData(String campo, String mensaje) {
    public ValidationErrorData(FieldError error) {
        this(error.getField(), error.getDefaultMessage());
    }
}

