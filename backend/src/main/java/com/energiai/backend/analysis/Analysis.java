package com.energiai.backend.analysis;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Entity
@Table(name = "analisis")
public class Analysis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false)
    private Long userId;

    @Column(name = "consumo_kwh", nullable = false, precision = 10, scale = 2)
    private BigDecimal consumptionKwh;

    @Column(name = "uso_horario_pico", nullable = false)
    private boolean peakHoursUsage;

    @Column(name = "cantidad_equipos", nullable = false)
    private int equipmentCount;

    @Column(name = "tipo_inmueble", nullable = false, length = 30)
    private String propertyType;

    @Column(name = "horas_alto_consumo", nullable = false)
    private int highConsumptionHours;

    @Column(name = "hora_inicio_alto_consumo")
    private LocalTime highConsumptionStartTime;

    @Column(name = "horas_en_pico", precision = 4, scale = 1)
    private BigDecimal hoursInPeak;

    @Column(name = "categoria", nullable = false, length = 20)
    private String category;

    @Column(name = "probabilidad", nullable = false, precision = 4, scale = 3)
    private BigDecimal probability;

    @Column(name = "tarifa_kwh", nullable = false, precision = 6, scale = 4)
    private BigDecimal kwhRate;

    @Column(name = "costo_estimado_mensual", nullable = false, precision = 10, scale = 2)
    private BigDecimal estimatedMonthlyCost;

    @Column(name = "modelo_version", nullable = false, length = 30)
    private String modelVersion;

    @Column(name = "creado_en", nullable = false)
    private LocalDateTime createdAt;

    @ElementCollection
    @CollectionTable(name = "recomendacion", joinColumns = @JoinColumn(name = "analisis_id"))
    @OrderColumn(name = "orden")
    @Column(name = "texto", nullable = false, length = 300)
    private List<String> recommendations = new ArrayList<>();

    protected Analysis() {
    }

    public Analysis(
            Long userId,
            BigDecimal consumptionKwh,
            boolean peakHoursUsage,
            int equipmentCount,
            String propertyType,
            int highConsumptionHours,
            LocalTime highConsumptionStartTime,
            BigDecimal hoursInPeak,
            String category,
            BigDecimal probability,
            BigDecimal kwhRate,
            BigDecimal estimatedMonthlyCost,
            String modelVersion,
            LocalDateTime createdAt,
            List<String> recommendations) {
        this.userId = userId;
        this.consumptionKwh = consumptionKwh;
        this.peakHoursUsage = peakHoursUsage;
        this.equipmentCount = equipmentCount;
        this.propertyType = propertyType;
        this.highConsumptionHours = highConsumptionHours;
        this.highConsumptionStartTime = highConsumptionStartTime;
        this.hoursInPeak = hoursInPeak;
        this.category = category;
        this.probability = probability;
        this.kwhRate = kwhRate;
        this.estimatedMonthlyCost = estimatedMonthlyCost;
        this.modelVersion = modelVersion;
        this.createdAt = createdAt;
        this.recommendations = recommendations != null ? new ArrayList<>(recommendations) : new ArrayList<>();
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public BigDecimal getConsumptionKwh() {
        return consumptionKwh;
    }

    public boolean isPeakHoursUsage() {
        return peakHoursUsage;
    }

    public int getEquipmentCount() {
        return equipmentCount;
    }

    public String getPropertyType() {
        return propertyType;
    }

    public int getHighConsumptionHours() {
        return highConsumptionHours;
    }

    public LocalTime getHighConsumptionStartTime() {
        return highConsumptionStartTime;
    }

    public BigDecimal getHoursInPeak() {
        return hoursInPeak;
    }

    public String getCategory() {
        return category;
    }

    public BigDecimal getProbability() {
        return probability;
    }

    public BigDecimal getKwhRate() {
        return kwhRate;
    }

    public BigDecimal getEstimatedMonthlyCost() {
        return estimatedMonthlyCost;
    }

    public String getModelVersion() {
        return modelVersion;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public List<String> getRecommendations() {
        return recommendations;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o)
            return true;
        if (!(o instanceof Analysis other))
            return false;
        return id != null && Objects.equals(id, other.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
