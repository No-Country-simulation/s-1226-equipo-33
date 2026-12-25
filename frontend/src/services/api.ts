import type { AnalysisPreview, EnergyAnalysisRequest, EnergyAnalysisResponse } from '../types';
import { MOCK_ANALYSES, REFERENCE_RATE } from '../constants';
import { storage } from './storage';
import { getSessionToken, setSessionToken } from './session';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true';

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

async function fetchWithTimeout(url: string, options: RequestInit, timeout = 15000): Promise<Response> {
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

type ApiAnalysis = Omit<EnergyAnalysisResponse, 'id' | 'fecha'> & {
  id: number;
  creado_en: string;
};
type ApiPreview = Omit<ApiAnalysis, 'id'> & { id: null };

interface AuthResponse {
  access_token: string;
}

function normalizeAnalysis({ id, creado_en, ...analysis }: ApiAnalysis): EnergyAnalysisResponse {
  return { ...analysis, id: String(id), fecha: creado_en };
}

async function request(path: string, body?: object, requiresSession = true) {
  const token = requiresSession ? getSessionToken() : null;
  if (requiresSession && !token) throw new Error('Inicia sesión para continuar.');

  const headers = new Headers({ Accept: 'application/json' });
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (body) headers.set('Content-Type', 'application/json');
  const response = await fetchWithTimeout(`${API_BASE_URL}${path}`, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 401 && token && getSessionToken() === token) {
    setSessionToken(null);
    throw new Error('Tu sesión venció. Vuelve a iniciar sesión.');
  }
  return response;
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    if (Array.isArray(error) && error.length) {
      throw new Error(error.map(item => `${item.campo}: ${item.mensaje}`).join('. '));
    }
    throw new Error(error?.mensaje || error?.message || `Error de la API (${response.status})`);
  }
  return response.json();
}

export const api = {
  async login(credentials: { email: string; password: string }) {
    return readJson<AuthResponse>(await request('/auth/login', credentials, false));
  },
  async register(credentials: { nombre: string; email: string; password: string }) {
    return readJson<AuthResponse>(await request('/auth/registro', credentials, false));
  },
  async preview(input: EnergyAnalysisRequest): Promise<AnalysisPreview> {
    const { id, creado_en, ...analysis } = await readJson<ApiPreview>(
      await request('/analisis-energetico', input, false),
    );
    if (id !== null) throw new Error('La API no devolvió una vista previa.');
    return { ...analysis, fecha: creado_en };
  },
  async analyze(input: EnergyAnalysisRequest): Promise<EnergyAnalysisResponse> {
    if (USE_MOCKS) return mockAnalyze(input);
    return normalizeAnalysis(await readJson<ApiAnalysis>(await request('/analisis-energetico', input)));
  },
  async getHistory(): Promise<EnergyAnalysisResponse[]> {
    if (USE_MOCKS) return mockGetHistory();
    const analyses = await readJson<ApiAnalysis[]>(await request('/analisis-energetico/mis-analisis'));
    return analyses.map(normalizeAnalysis);
  },
  async getById(id: string): Promise<EnergyAnalysisResponse | null> {
    if (USE_MOCKS) return mockGetById(id);
    const response = await request(`/analisis-energetico/${encodeURIComponent(id)}`);
    if (response.status === 404) return null;
    return normalizeAnalysis(await readJson<ApiAnalysis>(response));
  },
};

export { USE_MOCKS, API_BASE_URL };
