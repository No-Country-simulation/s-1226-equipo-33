import { useState, useCallback } from 'react';
import { storage } from '../services/storage';
import { ALERT_DEFAULT_THRESHOLD } from '../constants';

export function useAlertThreshold() {
  const [threshold, setThresholdState] = useState(() => storage.getAlertThreshold());
  const [isEnabled, setIsEnabled] = useState(() => storage.getAlertThreshold() > 0);
  
  const setThreshold = useCallback((value: number) => {
    const clamped = Math.max(0, Math.min(10000, value));
    setThresholdState(clamped);
    if (clamped > 0) {
      storage.setAlertThreshold(clamped);
      setIsEnabled(true);
    } else {
      storage.setAlertThreshold(0);
      setIsEnabled(false);
    }
  }, []);
  
  const toggleEnabled = useCallback(() => {
    if (isEnabled) {
      storage.setAlertThreshold(0);
      setIsEnabled(false);
      setThresholdState(0);
    } else {
      const defaultThreshold = ALERT_DEFAULT_THRESHOLD;
      storage.setAlertThreshold(defaultThreshold);
      setIsEnabled(true);
      setThresholdState(defaultThreshold);
    }
  }, [isEnabled]);
  
  const checkThreshold = useCallback((consumo_kwh: number): boolean => {
    return isEnabled && consumo_kwh > threshold;
  }, [isEnabled, threshold]);
  
  return {
    threshold,
    isEnabled,
    setThreshold,
    toggleEnabled,
    checkThreshold,
  };
}