package com.energiai.backend.analysis;

import com.energiai.backend.analysis.dto.AnalysisRequest;
import com.energiai.backend.analysis.dto.PredictionResponse;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class RecommendationService {

    public List<String> generate(AnalysisRequest request, PredictionResponse prediction) {
        List<String> recommendations = new ArrayList<>();
        if (Boolean.TRUE.equals(request.usoHorarioPico())) {
            recommendations.add("Reducir el uso de equipos durante los horarios pico");
        }
        if ("Ineficiente".equals(prediction.categoria())) {
            recommendations.add("Evaluar equipos con alto consumo energético");
        } else if ("Moderado".equals(prediction.categoria())) {
            recommendations.add("Revisar qué equipos pasan más horas encendidos");
        }
        if (request.horasAltoConsumo() >= 5) {
            recommendations.add("Distribuir las actividades de mayor consumo a lo largo del día");
        }
        if (prediction.consumoObjetivoKwh() != null) {
            recommendations.add("Bajar el consumo a %s kWh al mes para pasar a %s".formatted(
                    prediction.consumoObjetivoKwh().toPlainString(), prediction.categoriaObjetivo()));
        }
        if (recommendations.isEmpty()) {
            recommendations.add("Mantener los hábitos actuales de consumo");
        }
        return recommendations;
    }
}

