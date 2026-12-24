import type { EnergyAnalysisResponse } from '../types';
import { STORAGE_KEYS, MOCK_ANALYSES } from '../constants';

const MOCKS_SEEDED_KEY = 'energiai_mocks_seeded';

export const storage = {
  getHistory(): EnergyAnalysisResponse[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ANALYSES_HISTORY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },
  
  saveHistory(analyses: EnergyAnalysisResponse[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ANALYSES_HISTORY, JSON.stringify(analyses));
    } catch (error) {
      console.error('Error saving history:', error);
    }
  },

  ensureDemoSeeded(): EnergyAnalysisResponse[] {
    try {
      const alreadySeeded = localStorage.getItem(MOCKS_SEEDED_KEY) === 'true';
      const existing = this.getHistory();
      if (!alreadySeeded && existing.length === 0) {
        const seeded = MOCK_ANALYSES.map(m => ({ ...m.response })).sort(
          (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
        );
        this.saveHistory(seeded);
        localStorage.setItem(MOCKS_SEEDED_KEY, 'true');
        return seeded;
      }
      return existing;
    } catch {
      return MOCK_ANALYSES.map(m => ({ ...m.response }));
    }
  },

  restoreDemoData(): EnergyAnalysisResponse[] {
    const seeded = MOCK_ANALYSES.map(m => ({ ...m.response })).sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    );
    this.saveHistory(seeded);
    try {
      localStorage.setItem(MOCKS_SEEDED_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    return seeded;
  },
  
  addAnalysis(analysis: EnergyAnalysisResponse): void {
    const history = this.getHistory();
    const exists = history.some(a => a.id === analysis.id);
    if (!exists) {
      history.unshift(analysis);
      this.saveHistory(history);
    }
  },
  
  getAlertThreshold(): number {
    try {
      const value = localStorage.getItem(STORAGE_KEYS.ALERT_THRESHOLD);
      return value ? parseInt(value, 10) : 400;
    } catch {
      return 400;
    }
  },
  
  setAlertThreshold(threshold: number): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ALERT_THRESHOLD, threshold.toString());
    } catch (error) {
      console.error('Error saving alert threshold:', error);
    }
  },
};

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}