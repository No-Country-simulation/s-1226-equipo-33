package com.energiai.backend.analysis.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Schema(description = "Explica la categoría frente al consumo de un perfil parecido")
public record DiagnosisResponse(
        @Schema(example = "Tu consumo es 39 % mayor que el de un perfil parecido (301 kWh al mes). Si bajas a 371 kWh, pasarías a Moderado.")
        String resumen,
        @JsonProperty("consumo_esperado_kwh") @Schema(example = "301.34") BigDecimal consumoEsperadoKwh,
        @JsonProperty("diferencia_porcentaje") @Schema(description = "Positiva si consume más de lo esperado", example = "39")
        long diferenciaPorcentaje,
        @JsonProperty("categoria_objetivo") @Schema(description = "Categoría mejor más cercana. Nula si ya es Eficiente", example = "Moderado")
        String categoriaObjetivo,
        @JsonProperty("consumo_objetivo_kwh") @Schema(description = "Mayor consumo con el que alcanzaría esa categoría", example = "371")
        BigDecimal consumoObjetivoKwh,
        @JsonProperty("ahorro_mensual_estimado") @Schema(description = "Ahorro al llegar a ese consumo", example = "36.75")
        BigDecimal ahorroMensualEstimado
) {
    // Returns null when the prediction does not include a reference, as in the fallback rules
    public static DiagnosisResponse from(BigDecimal consumption, BigDecimal kwhRate, PredictionResponse prediction) {
        BigDecimal expected = prediction.consumoEsperadoKwh();
        if (expected == null || expected.signum() <= 0) {
            return null;
        }
        long difference = consumption.subtract(expected)
                .multiply(BigDecimal.valueOf(100))
                .divide(expected, 0, RoundingMode.HALF_UP)
                .longValue();
        BigDecimal goal = prediction.consumoObjetivoKwh();
        BigDecimal savings = goal == null ? null : consumption.subtract(goal)
                .multiply(kwhRate)
                .setScale(2, RoundingMode.HALF_UP);

        String comparison = difference == 0
                ? "Tu consumo es similar al de un perfil parecido"
                : "Tu consumo es %d %% %s que el de un perfil parecido"
                        .formatted(Math.abs(difference), difference > 0 ? "mayor" : "menor");
        String summary = comparison + " (%s kWh al mes).".formatted(expected.setScale(0, RoundingMode.HALF_UP).toPlainString());
        if (goal != null) {
            summary += " Si bajas a %s kWh, pasarías a %s.".formatted(goal.toPlainString(), prediction.categoriaObjetivo());
        }
        return new DiagnosisResponse(summary, expected, difference, prediction.categoriaObjetivo(), goal, savings);
    }
}
