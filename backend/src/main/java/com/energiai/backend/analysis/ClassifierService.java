package com.energiai.backend.analysis;

import com.energiai.backend.analysis.dto.AnalysisRequest;
import com.energiai.backend.analysis.dto.PredictionResponse;
import com.energiai.backend.exception.ServiceNotAvailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.time.Duration;

@Service
public class ClassifierService {

    private final RestClient mlClient;

    public ClassifierService(@Value("${app.ml-url:}") String mlUrl) {
        if (mlUrl == null || mlUrl.isBlank()) {
            this.mlClient = null;
            return;
        }
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(10));
        this.mlClient = RestClient.builder()
                .baseUrl(mlUrl)
                .requestFactory(factory)
                .build();
    }

    public PredictionResponse classify(AnalysisRequest request) {
        if (mlClient == null) {
            return classifyWithFallbackRules(request);
        }
        try {
            PredictionResponse prediction = mlClient.post()
                    .uri("/predict")
                    .body(request)
                    .retrieve()
                    .body(PredictionResponse.class);
            if (prediction == null) {
                throw new ServiceNotAvailableException("Respuesta vacía del servicio de ML");
            }
            return prediction;
        } catch (RestClientException ex) {
            throw new ServiceNotAvailableException("El servicio de ML no está disponible");
        }
    }

    // Fallback for local development without the ML microservice deployed.
    private PredictionResponse classifyWithFallbackRules(AnalysisRequest request) {
        int kwh = request.consumoKwh().intValue();
        int score = (kwh > 300 ? 2 : kwh > 180 ? 1 : 0)
                + (request.usoHorarioPico() ? 1 : 0)
                + (request.horasAltoConsumo() >= 6 ? 1 : 0);
        String category = score >= 3 ? "Ineficiente" : score >= 1 ? "Moderado" : "Eficiente";
        return new PredictionResponse(category, new BigDecimal("0.500"), "reglas-provisorias", null, null, null);
    }
}

