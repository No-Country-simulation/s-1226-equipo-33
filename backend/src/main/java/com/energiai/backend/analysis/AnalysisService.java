package com.energiai.backend.analysis;

import com.energiai.backend.analysis.dto.AnalysisRequest;
import com.energiai.backend.analysis.dto.AnalysisResponse;
import com.energiai.backend.analysis.dto.DiagnosisResponse;
import com.energiai.backend.analysis.dto.PredictionResponse;
import com.energiai.backend.exception.ResourceNotFoundException;
import com.energiai.backend.exception.ServiceNotAvailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class AnalysisService {

    private static final String PEAK_SLOT_NAME = "pico";
    private static final ZoneId TIME_ZONE = ZoneId.of("America/Argentina/Buenos_Aires");

    private final AnalysisRepository analysisRepository;
    private final TimeSlotRepository timeSlotRepository;
    private final ClassifierService classifierService;
    private final RecommendationService recommendationService;
    private final BigDecimal kwhRate;

    public AnalysisService(
            AnalysisRepository analysisRepository,
            TimeSlotRepository timeSlotRepository,
            ClassifierService classifierService,
            RecommendationService recommendationService,
            @Value("${app.tarifa-kwh}") BigDecimal kwhRate
    ) {
        this.analysisRepository = analysisRepository;
        this.timeSlotRepository = timeSlotRepository;
        this.classifierService = classifierService;
        this.recommendationService = recommendationService;
        this.kwhRate = kwhRate;
    }

    @Transactional
    public AnalysisResponse analyze(Long userId, AnalysisRequest request) {
        Calculation result = calculate(userId, request);
        return new AnalysisResponse(analysisRepository.save(result.analysis()), result.diagnosis());
    }

    @Transactional(readOnly = true)
    public AnalysisResponse preview(AnalysisRequest request) {
        Calculation result = calculate(null, request);
        return new AnalysisResponse(result.analysis(), result.diagnosis());
    }

    private record Calculation(Analysis analysis, DiagnosisResponse diagnosis) {
    }

    private Calculation calculate(Long userId, AnalysisRequest request) {
        BigDecimal hoursInPeak = null;
        boolean peakHoursUsage = request.usoHorarioPico();

        if (request.horaInicio() != null) {
            TimeSlot peakSlot = timeSlotRepository.findByName(PEAK_SLOT_NAME)
                    .orElseThrow(() -> new IllegalStateException("No se encontró la franja horaria 'pico' configurada"));
            double calculatedHours = PeakHoursCalculator.calculatePeakHours(
                    request.horaInicio(),
                    request.horasAltoConsumo(),
                    peakSlot.getStartTime(),
                    peakSlot.getEndTime()
            );
            hoursInPeak = BigDecimal.valueOf(calculatedHours).setScale(1, RoundingMode.HALF_UP);
            peakHoursUsage = calculatedHours > 0;
        }

        AnalysisRequest normalizedRequest = request.withPeakHoursUsage(peakHoursUsage);
        PredictionResponse prediction = classifierService.classify(normalizedRequest);
        List<String> recommendations = recommendationService.generate(normalizedRequest, prediction.categoria());
        BigDecimal estimatedMonthlyCost = request.consumoKwh()
                .multiply(kwhRate)
                .setScale(2, RoundingMode.HALF_UP);

        Analysis analysis = new Analysis(
                userId,
                request.consumoKwh(),
                peakHoursUsage,
                request.cantidadEquipos(),
                normalizedRequest.tipoInmueble(),
                request.horasAltoConsumo(),
                request.horaInicio(),
                hoursInPeak,
                prediction.categoria(),
                prediction.probabilidad(),
                kwhRate,
                estimatedMonthlyCost,
                prediction.modeloVersion(),
                LocalDateTime.now(TIME_ZONE).withNano(0),
                recommendations
        );
        return new Calculation(analysis, DiagnosisResponse.from(request.consumoKwh(), kwhRate, prediction));
    }

    @Transactional(readOnly = true)
    public List<AnalysisResponse> getHistory(Long userId) {
        return analysisRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(analysis -> new AnalysisResponse(analysis, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public AnalysisResponse findById(Long id, Long userId) {
        // Returns 404 whether the analysis does not exist or belongs to another user
        return analysisRepository.findByIdAndUserId(id, userId)
                .map(analysis -> new AnalysisResponse(analysis, explain(analysis)))
                .orElseThrow(() -> new ResourceNotFoundException("Análisis no encontrado"));
    }

    // The diagnosis is not stored. It is rebuilt only with the model that produced the saved category
    private DiagnosisResponse explain(Analysis analysis) {
        try {
            PredictionResponse prediction = classifierService.classify(new AnalysisRequest(
                    analysis.getConsumptionKwh(),
                    analysis.isPeakHoursUsage(),
                    analysis.getEquipmentCount(),
                    analysis.getPropertyType(),
                    analysis.getHighConsumptionHours(),
                    analysis.getHighConsumptionStartTime()
            ));
            if (!prediction.modeloVersion().equals(analysis.getModelVersion())) {
                return null;
            }
            return DiagnosisResponse.from(analysis.getConsumptionKwh(), analysis.getKwhRate(), prediction);
        } catch (ServiceNotAvailableException ex) {
            return null;
        }
    }
}

