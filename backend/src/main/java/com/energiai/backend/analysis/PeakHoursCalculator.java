package com.energiai.backend.analysis;

import java.time.LocalTime;

public final class PeakHoursCalculator {

    private PeakHoursCalculator() {
    }

    /**
     * Calculates how many hours of a consumption window overlap with the peak time slot.
     * Evaluates minute by minute to support slots or windows that cross midnight.
     */
    public static double calculatePeakHours(LocalTime start, int durationHours, LocalTime slotStart, LocalTime slotEnd) {
        int peakMinutes = 0;
        int totalMinutes = durationHours * 60;
        for (int i = 0; i < totalMinutes; i++) {
            LocalTime current = start.plusMinutes(i);
            boolean inPeak = slotStart.isBefore(slotEnd)
                    ? !current.isBefore(slotStart) && current.isBefore(slotEnd)
                    : !current.isBefore(slotStart) || current.isBefore(slotEnd);
            if (inPeak) {
                peakMinutes++;
            }
        }
        return peakMinutes / 60.0;
    }
}

