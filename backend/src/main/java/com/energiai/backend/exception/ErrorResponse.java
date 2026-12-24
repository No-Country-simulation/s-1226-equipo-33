package com.energiai.backend.exception;

import java.time.OffsetDateTime;

public record ErrorResponse(
        int status,
        String error,
        String mensaje,
        OffsetDateTime timestamp) {
    public ErrorResponse(int status, String error, String mensaje) {
        this(status, error, mensaje, OffsetDateTime.now());
    }
}
