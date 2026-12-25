package com.energiai.backend.analysis.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalTime;

public record AnalysisRequest(
        @JsonProperty("consumo_kwh")
        @Schema(example = "420")
        @NotNull @PositiveOrZero @Digits(integer = 8, fraction = 2)
        BigDecimal consumoKwh,

        @JsonProperty("uso_horario_pico")
        @NotNull
        Boolean usoHorarioPico,

        @JsonProperty("cantidad_equipos")
        @Schema(example = "10")
        @NotNull @PositiveOrZero
        Integer cantidadEquipos,

        @JsonProperty("tipo_inmueble")
        @Schema(example = "Casa")
        @NotBlank
        @Pattern(regexp = "\\s*(Casa|Departamento|Local comercial)\\s*",
                message = "debe ser Casa, Departamento o Local comercial")
        String tipoInmueble,

        @JsonProperty("horas_alto_consumo")
        @Schema(example = "8")
        @NotNull @Min(0) @Max(24)
        Integer horasAltoConsumo,

        @JsonProperty("hora_inicio_alto_consumo")
        @Schema(type = "string", example = "17:00")
        @JsonFormat(pattern = "HH:mm")
        LocalTime horaInicio
) {
    public AnalysisRequest withPeakHoursUsage(boolean calculatedPeakHoursUsage) {
        return new AnalysisRequest(
                consumoKwh,
                calculatedPeakHoursUsage,
                cantidadEquipos,
                tipoInmueble.trim(),
                horasAltoConsumo,
                horaInicio
        );
    }
}

