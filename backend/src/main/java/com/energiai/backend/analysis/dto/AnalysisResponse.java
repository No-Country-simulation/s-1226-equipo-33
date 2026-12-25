package com.energiai.backend.analysis.dto;

import com.energiai.backend.analysis.Analysis;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

public record AnalysisResponse(
        Long id,
        @JsonProperty("consumo_kwh") BigDecimal consumoKwh,
        @JsonProperty("uso_horario_pico") boolean usoHorarioPico,
        @JsonProperty("cantidad_equipos") int cantidadEquipos,
        @JsonProperty("tipo_inmueble") String tipoInmueble,
        @JsonProperty("horas_alto_consumo") int horasAltoConsumo,
        @JsonProperty("hora_inicio_alto_consumo") @Schema(type = "string", example = "17:00") @JsonFormat(pattern = "HH:mm") LocalTime horaInicio,
        @JsonProperty("horas_en_pico") BigDecimal horasEnPico,
        String categoria,
        BigDecimal probabilidad,
        List<String> recomendaciones,
        @JsonProperty("costo_estimado_mensual") BigDecimal costoEstimadoMensual,
        @JsonProperty("modelo_version") String modeloVersion,
        @JsonProperty("creado_en") OffsetDateTime creadoEn,
        @Schema(description = "Nulo en el historial y cuando no hay una referencia disponible") DiagnosisResponse diagnostico
) {
    private static final ZoneId DEFAULT_ZONE = ZoneId.of("America/Argentina/Buenos_Aires");

    public AnalysisResponse(Analysis analysis, DiagnosisResponse diagnosis) {
        this(
                analysis.getId(),
                analysis.getConsumptionKwh(),
                analysis.isPeakHoursUsage(),
                analysis.getEquipmentCount(),
                analysis.getPropertyType(),
                analysis.getHighConsumptionHours(),
                analysis.getHighConsumptionStartTime(),
                analysis.getHoursInPeak(),
                analysis.getCategory(),
                analysis.getProbability(),
                List.copyOf(analysis.getRecommendations()),
                analysis.getEstimatedMonthlyCost(),
                analysis.getModelVersion(),
                analysis.getCreatedAt().atZone(DEFAULT_ZONE).toOffsetDateTime(),
                diagnosis
        );
    }
}

