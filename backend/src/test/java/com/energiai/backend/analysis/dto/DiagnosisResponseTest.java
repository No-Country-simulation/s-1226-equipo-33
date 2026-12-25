package com.energiai.backend.analysis.dto;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class DiagnosisResponseTest {

    private static final BigDecimal RATE = new BigDecimal("0.75");

    private DiagnosisResponse diagnose(String consumption, String expected, String goalCategory, String goal) {
        return DiagnosisResponse.from(new BigDecimal(consumption), RATE, new PredictionResponse(
                "Ineficiente", new BigDecimal("0.632"), "prueba",
                expected == null ? null : new BigDecimal(expected), goalCategory,
                goal == null ? null : new BigDecimal(goal)));
    }

    @Test
    void explainsTheGoalAndItsSavings() {
        DiagnosisResponse diagnosis = diagnose("420", "301.34", "Moderado", "371");

        assertEquals(39, diagnosis.diferenciaPorcentaje());
        assertEquals(new BigDecimal("36.75"), diagnosis.ahorroMensualEstimado());
        assertEquals("Tu consumo es 39 % mayor que el de un perfil parecido (301 kWh al mes). "
                + "Si bajas a 371 kWh, pasarías a Moderado.", diagnosis.resumen());
    }

    @Test
    void omitsTheGoalWhenThereIsNoBetterCategory() {
        DiagnosisResponse diagnosis = diagnose("100", "200.97", null, null);

        assertNull(diagnosis.ahorroMensualEstimado());
        assertEquals("Tu consumo es 50 % menor que el de un perfil parecido (201 kWh al mes).", diagnosis.resumen());
    }

    @Test
    void handlesEqualConsumptionAndMissingReference() {
        assertEquals("Tu consumo es similar al de un perfil parecido (200 kWh al mes).",
                diagnose("200", "200.00", null, null).resumen());
        assertNull(diagnose("200", null, null, null));
    }
}
