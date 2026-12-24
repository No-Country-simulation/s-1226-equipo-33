package com.energiai.backend.analysis;

import jakarta.persistence.*;
import java.time.LocalTime;

@Entity
@Table(name = "franja_horaria")
public class TimeSlot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "nombre", nullable = false, unique = true, length = 10)
    private String name;

    @Column(name = "hora_inicio", nullable = false)
    private LocalTime startTime;

    @Column(name = "hora_fin", nullable = false)
    private LocalTime endTime;

    @Column(name = "zona_horaria", nullable = false, length = 40)
    private String timeZone;

    protected TimeSlot() {
    }

    public Integer getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public String getTimeZone() {
        return timeZone;
    }
}

