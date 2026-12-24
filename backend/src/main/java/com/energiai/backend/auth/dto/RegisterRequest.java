package com.energiai.backend.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @Schema(example = "Ana García")
        @NotBlank @Size(max = 100) String nombre,
        @Schema(example = "ana@ejemplo.com")
        @NotBlank @Email @Size(max = 150) String email,
        @Schema(example = "claveSegura123")
        @NotBlank @Size(min = 8, max = 72) String password
) {
}

