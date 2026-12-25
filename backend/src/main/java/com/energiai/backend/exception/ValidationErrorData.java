package com.energiai.backend.exception;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.util.ReflectionUtils;
import org.springframework.validation.FieldError;

public record ValidationErrorData(String campo, String mensaje) {
    public ValidationErrorData(FieldError error, Class<?> requestType) {
        this(jsonName(error.getField(), requestType), error.getDefaultMessage());
    }

    // API clients know the JSON name, not the Java one.
    private static String jsonName(String fieldName, Class<?> requestType) {
        var field = ReflectionUtils.findField(requestType, fieldName);
        var property = field == null ? null : field.getAnnotation(JsonProperty.class);
        return property == null ? fieldName : property.value();
    }
}

