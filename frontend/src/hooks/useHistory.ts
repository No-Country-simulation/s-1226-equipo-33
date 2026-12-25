import { useState, useEffect, useCallback } from 'react';
import type { EnergyAnalysisResponse } from '../types';
import { api, USE_MOCKS } from '../services/api';
import { storage } from '../services/storage';
import { getSessionToken, useSessionToken } from '../services/session';

export function useHistory() {
  const [history, setHistory] = useState<EnergyAnalysisResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const token = useSessionToken();
  
  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      if (!USE_MOCKS && !token) {
        setHistory([]);
        return;
      }
      const data = await api.getHistory();
      if (USE_MOCKS || getSessionToken() === token) setHistory(data);
    } catch (err) {
      if (USE_MOCKS || getSessionToken() === token) {
        setError(err instanceof Error ? err.message : 'Error al cargar el historial');
        setHistory(USE_MOCKS ? storage.getHistory() : []);
      }
    } finally {
      if (USE_MOCKS || getSessionToken() === token) setLoading(false);
    }
  }, [token]);
  
  const removeAnalysis = useCallback((id: string) => {
    setHistory(prev => {
      const updated = prev.filter(a => a.id !== id);
      storage.saveHistory(updated);
      return updated;
    });
  }, []);
  
  const clearHistory = useCallback(() => {
    setHistory([]);
    storage.saveHistory([]);
  }, []);

  const restoreDemoHistory = useCallback(() => {
    const demo = storage.restoreDemoData();
    setHistory(demo);
  }, []);
  
  useEffect(() => {
    loadHistory();
  }, [loadHistory]);
  
  return {
    history: USE_MOCKS || token ? history : [],
    loading,
    error,
    loadHistory,
    removeAnalysis,
    clearHistory,
    restoreDemoHistory,
  };
}
