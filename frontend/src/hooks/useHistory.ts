import { useState, useEffect, useCallback } from 'react';
import type { EnergyAnalysisResponse } from '../types';
import { api, USE_MOCKS } from '../services/api';
import { storage } from '../services/storage';

export function useHistory() {
  const [history, setHistory] = useState<EnergyAnalysisResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      let data: EnergyAnalysisResponse[];
      
      if (USE_MOCKS) {
        data = await api.getHistory();
      } else {
        data = await api.getHistory();
        const localHistory = storage.getHistory();
        const merged = [...data];
        localHistory.forEach(local => {
          if (!merged.some(m => m.id === local.id)) {
            merged.push(local);
          }
        });
        data = merged.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
      }
      
      setHistory(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar el historial');
      const localHistory = storage.getHistory();
      setHistory(localHistory);
    } finally {
      setLoading(false);
    }
  }, []);
  
  const addAnalysis = useCallback((analysis: EnergyAnalysisResponse) => {
    setHistory(prev => {
      const exists = prev.some(a => a.id === analysis.id);
      if (exists) return prev;
      const updated = [analysis, ...prev];
      storage.saveHistory(updated);
      return updated;
    });
  }, []);
  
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
    history,
    loading,
    error,
    loadHistory,
    addAnalysis,
    removeAnalysis,
    clearHistory,
    restoreDemoHistory,
  };
}