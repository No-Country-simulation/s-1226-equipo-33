import type { EnergyAnalysisRequest, EnergyAnalysisResponse } from '../types';
import { MOCK_ANALYSES, REFERENCE_RATE } from '../constants';
import { storage } from './storage';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== 'false';

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function mockAnalyze(request: EnergyAnalysisRequest): Promise<EnergyAnalysisResponse> {
  await delay(500);

  const isCommercial = request.tipo_inmueble === 'Local comercial';
  const highThreshold = isCommercial ? 520 : 450;
  const moderateThreshold = isCommercial ? 320 : 260;

  let score = 0;
  if (request.consumo_kwh > highThreshold) score += 2;
  else if (request.consumo_kwh > moderateThreshold) score += 1;

  if (request.uso_horario_pico) score += 1;
  if (request.horas_alto_consumo >= 7) score += 1;

  let categoria: EnergyAnalysisResponse['categoria'] = 'Eficiente';
  let probabilidad = 0.89;
  const recomendaciones: string[] = [];

  if (score >= 3 || request.consumo_kwh > highThreshold) {
    categoria = 'Ineficiente';
    probabilidad = 0.87;
    recomendaciones.push(
      'Reducí el uso simultáneo de equipos pesados en horario pico (18:00–23:00)',
      'Programá el aire acondicionado a 24°C en verano y 20°C en invierno (cada grado extra suma ~8% de consumo)',
      'Revisá el termotanque eléctrico o climatización: bajá el termostato a 55-60°C y sumá un timer',
      'Reemplazá luminarias halógenas por LED y desconectá equipos en standby nocturno',
      'Verificá tu categoría tarifaria y potencia contratada con tu distribuidora'
    );
  } else if (score >= 1 || request.consumo_kwh > moderateThreshold) {
    categoria = 'Moderado';
    probabilidad = 0.79;
    recomendaciones.push(
      'Desplazá lavarropas, lavavajillas o bombeo de agua fuera de la franja pico (18:00–23:00)',
      'Revisá burletes en puertas y ventanas para evitar fugas térmicas en climatización',
      'Usá zapatillas con interruptor para apagar TV, decodificadores y cargadores en standby',
      'Limpiá los filtros del aire acondicionado cada mes para mantener su rendimiento'
    );
  } else {
    categoria = 'Eficiente';
    probabilidad = 0.91;
    recomendaciones.push(
      'Mantené tus hábitos actuales: tu consumo está optimizado para tu tipo de inmueble',
      'Al renovar artefactos, priorizá etiqueta de eficiencia energética A++ o A+++',
      'Aprovechá la iluminación y ventilación natural durante las horas centrales del día',
      'Controlá periódicamente burletes de heladera y temperatura del termotanque'
    );
  }

  return {
    id: `mock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fecha: new Date().toISOString(),
    categoria,
    probabilidad,
    recomendaciones,
    costo_estimado_mensual: Number((request.consumo_kwh * REFERENCE_RATE).toFixed(2)),
    consumo_kwh: request.consumo_kwh,
  };
}

async function mockGetHistory(): Promise<EnergyAnalysisResponse[]> {
  await delay(200);
  return storage.ensureDemoSeeded();
}

async function mockGetById(id: string): Promise<EnergyAnalysisResponse | null> {
  await delay(150);
  const stored = storage.getHistory().find(m => m.id === id);
  if (stored) return stored;
  const found = MOCK_ANALYSES.find(m => m.response.id === id);
  return found ? { ...found.response } : null;
}

async function fetchWithTimeout(url: string, options: RequestInit, timeout = 10000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(id);
  }
}

export const api = {
  async analyze(request: EnergyAnalysisRequest): Promise<EnergyAnalysisResponse> {
    if (USE_MOCKS) {
      return mockAnalyze(request);
    }
    
    const response = await fetchWithTimeout(`${API_BASE_URL}/analisis-energetico`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Error del servidor' }));
      throw new Error(error.message || `Error ${response.status}: ${response.statusText}`);
    }
    
    return response.json();
  },
  
  async getHistory(): Promise<EnergyAnalysisResponse[]> {
    if (USE_MOCKS) {
      return mockGetHistory();
    }
    
    const response = await fetchWithTimeout(`${API_BASE_URL}/analisis-energetico`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }
    
    return response.json();
  },
  
  async getById(id: string): Promise<EnergyAnalysisResponse | null> {
    if (USE_MOCKS) {
      return mockGetById(id);
    }
    
    const response = await fetchWithTimeout(`${API_BASE_URL}/analisis-energetico/${id}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (response.status === 404) {
      return null;
    }
    
    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }
    
    return response.json();
  },
};

export { USE_MOCKS, API_BASE_URL };