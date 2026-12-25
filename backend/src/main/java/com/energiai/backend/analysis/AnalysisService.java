package com.energiai.backend.analysis;

import com.energiai.backend.analysis.dto.AnalysisRequest;
import com.energiai.backend.analysis.dto.AnalysisResponse;
import com.energiai.backend.analysis.dto.PredictionResponse;
import com.energiai.backend.exception.ResourceNotFoundException;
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
        return new AnalysisResponse(analysisRepository.save(calculate(userId, request)));
    }

    @Transactional(readOnly = true)
    public AnalysisResponse preview(AnalysisRequest request) {
        return new AnalysisResponse(calculate(null, request));
    }

    private Analysis calculate(Long userId, AnalysisRequest request) {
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

        return new Analysis(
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
    }

    @Transactional(readOnly = true)
    public List<AnalysisResponse> getHistory(Long userId) {
        return analysisRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(AnalysisResponse::new)
                .toList();
    }

    @Transactional(readOnly = true)
    public AnalysisResponse findById(Long id, Long userId) {
        // Returns 404 whether the analysis does not exist or belongs to another user
        return analysisRepository.findByIdAndUserId(id, userId)
                .map(AnalysisResponse::new)
                .orElseThrow(() -> new ResourceNotFoundException("Análisis no encontrado"));
    }
}

