package com.energiai.backend.analysis.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;

public record PredictionResponse(
        String categoria,
        BigDecimal probabilidad,
        @JsonProperty("modelo_version") String modeloVersion
) {
}

