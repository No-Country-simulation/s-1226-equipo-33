package com.energiai.backend.analysis;

import com.energiai.backend.analysis.dto.AnalysisRequest;
import com.energiai.backend.analysis.dto.PredictionResponse;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class RecommendationServiceTest {

    private final RecommendationService service = new RecommendationService();

    private List<String> recommend(boolean peak, int hours, String category, String goalCategory, String goal) {
        AnalysisRequest request = new AnalysisRequest(new BigDecimal("200"), peak, 6, "Casa", hours, null);
        return service.generate(request, new PredictionResponse(category, new BigDecimal("0.7"), "prueba",
                null, goalCategory, goal == null ? null : new BigDecimal(goal)));
    }

    @Test
    void inefficientProfileGetsEveryRuleAndTheGoal() {
        assertEquals(List.of(
                "Reducir el uso de equipos durante los horarios pico",
                "Evaluar equipos con alto consumo energético",
                "Distribuir las actividades de mayor consumo a lo largo del día",
                "Bajar el consumo a 371 kWh al mes para pasar a Moderado"
        ), recommend(true, 8, "Ineficiente", "Moderado", "371"));
    }

    @Test
    void moderateProfileIsNeverToldToKeepItsHabits() {
        assertEquals(List.of(
                "Revisar qué equipos pasan más horas encendidos",
                "Bajar el consumo a 133 kWh al mes para pasar a Eficiente"
        ), recommend(false, 3, "Moderado", "Eficiente", "133"));
        assertEquals(List.of("Revisar qué equipos pasan más horas encendidos"),
                recommend(false, 3, "Moderado", null, null));
    }

    @Test
    void efficientProfileKeepsItsHabits() {
        assertEquals(List.of("Mantener los hábitos actuales de consumo"),
                recommend(false, 3, "Eficiente", null, null));
    }
}
