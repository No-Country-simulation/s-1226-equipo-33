export interface EnergyAnalysisRequest {
  consumo_kwh: number;
  uso_horario_pico: boolean;
  cantidad_equipos: number;
  tipo_inmueble: 'Casa' | 'Departamento' | 'Local comercial';
  horas_alto_consumo: number;
}

export interface Diagnosis {
  resumen: string;
  consumo_esperado_kwh: number;
  diferencia_porcentaje: number;
  categoria_objetivo: 'Eficiente' | 'Moderado' | null;
  consumo_objetivo_kwh: number | null;
  ahorro_mensual_estimado: number | null;
}

export interface EnergyAnalysisResponse {
  id: string;
  fecha: string;
  categoria: 'Eficiente' | 'Moderado' | 'Ineficiente';
  probabilidad: number;
  recomendaciones: string[];
  costo_estimado_mensual: number;
  consumo_kwh: number;
  modelo_version?: string;
  diagnostico?: Diagnosis | null;
}

export interface EnergyAnalysis extends EnergyAnalysisResponse {}

export type AnalysisPreview = Omit<EnergyAnalysisResponse, 'id'>;

export interface AnalysisDraft {
  input: EnergyAnalysisRequest;
  result: AnalysisPreview;
}

export interface FormFieldError {
  field: keyof EnergyAnalysisRequest;
  message: string;
}

export interface ValidationErrors {
  [key: string]: string;
}

export interface MockAnalysisData {
  request: EnergyAnalysisRequest;
  response: EnergyAnalysisResponse;
}

export interface ChartDataPoint {
  fecha: string;
  consumo_kwh: number;
  costo_estimado_mensual: number;
  categoria: string;
}

export interface PeriodComparison {
  periodo1: {
    inicio: string;
    fin: string;
    consumo_promedio: number;
    costo_promedio: number;
  };
  periodo2: {
    inicio: string;
    fin: string;
    consumo_promedio: number;
    costo_promedio: number;
  };
  diferencia_consumo: number;
  diferencia_costo: number;
}

export interface CSVRow {
  consumo_kwh: string;
  uso_horario_pico: string;
  cantidad_equipos: string;
  tipo_inmueble: string;
  horas_alto_consumo: string;
}

export interface CSVProcessResult {
  success: EnergyAnalysisResponse[];
  errors: { row: number; error: string; data: CSVRow }[];
}
