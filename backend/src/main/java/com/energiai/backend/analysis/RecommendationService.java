package com.energiai.backend.analysis;

import com.energiai.backend.analysis.dto.AnalysisRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class RecommendationService {

    public List<String> generate(AnalysisRequest request, String category) {
        List<String> recommendations = new ArrayList<>();
        if (Boolean.TRUE.equals(request.usoHorarioPico())) {
            recommendations.add("Reducir el uso de equipos durante los horarios pico");
        }
        if ("Ineficiente".equals(category)) {
            recommendations.add("Evaluar equipos con alto consumo energético");
        }
        if (request.horasAltoConsumo() >= 5) {
            recommendations.add("Distribuir las actividades de mayor consumo a lo largo del día");
        }
        if (recommendations.isEmpty()) {
            recommendations.add("Mantener los hábitos actuales de consumo");
        }
        return recommendations;
    }
}

