import type { EnergyAnalysisRequest, EnergyAnalysisResponse, CSVRow, CSVProcessResult } from '../types';
import { api } from './api';
import { PROPERTY_TYPES, REFERENCE_RATE } from '../constants';

export function parseCSV(csvText: string): CSVRow[] {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  const requiredHeaders = ['consumo_kwh', 'uso_horario_pico', 'cantidad_equipos', 'tipo_inmueble', 'horas_alto_consumo'];
  
  const hasRequiredHeaders = requiredHeaders.every(h => headers.includes(h));
  if (!hasRequiredHeaders) {
    throw new Error('El CSV debe contener las columnas: consumo_kwh, uso_horario_pico, cantidad_equipos, tipo_inmueble, horas_alto_consumo');
  }
  
  return lines.slice(1).map((line) => {
    const values = line.split(',').map(v => v.trim());
    const row: CSVRow = {
      consumo_kwh: values[0] || '',
      uso_horario_pico: values[1] || '',
      cantidad_equipos: values[2] || '',
      tipo_inmueble: values[3] || '',
      horas_alto_consumo: values[4] || '',
    };
    return row;
  });
}

export function validateCSVRow(row: CSVRow): { valid: boolean; errors: string[]; request?: EnergyAnalysisRequest } {
  const errors: string[] = [];
  
  const consumo_kwh = Number(row.consumo_kwh);
  if (!Number.isFinite(consumo_kwh) || consumo_kwh <= 0 || consumo_kwh > 99_999_999.99 ||
      Math.abs(consumo_kwh * 100 - Math.round(consumo_kwh * 100)) > 1e-5) {
    errors.push('consumo_kwh debe ser positivo, con hasta ocho enteros y dos decimales');
  }
  
  const uso_horario_pico = row.uso_horario_pico.toLowerCase();
  if (!['true', 'false', 'sí', 'si', 'yes', '1', '0'].includes(uso_horario_pico)) {
    errors.push('uso_horario_pico debe ser true/false, sí/no, o 1/0');
  }
  
  const cantidad_equipos = Number(row.cantidad_equipos);
  if (!row.cantidad_equipos || !Number.isInteger(cantidad_equipos) || cantidad_equipos < 0 || cantidad_equipos > 2_147_483_647) {
    errors.push('cantidad_equipos debe ser un entero >= 0');
  }
  
  const tipo_inmueble = row.tipo_inmueble;
  if (!PROPERTY_TYPES.some(type => type.value === tipo_inmueble)) {
    errors.push('tipo_inmueble debe ser: Casa, Departamento o Local comercial');
  }
  
  const horas_alto_consumo = Number(row.horas_alto_consumo);
  if (!row.horas_alto_consumo || !Number.isInteger(horas_alto_consumo) || horas_alto_consumo < 0 || horas_alto_consumo > 24) {
    errors.push('horas_alto_consumo debe ser un entero entre 0 y 24');
  }
  
  if (errors.length > 0) {
    return { valid: false, errors };
  }
  
  const request: EnergyAnalysisRequest = {
    consumo_kwh,
    uso_horario_pico: ['true', 'sí', 'si', 'yes', '1'].includes(uso_horario_pico),
    cantidad_equipos,
    tipo_inmueble: tipo_inmueble as EnergyAnalysisRequest['tipo_inmueble'],
    horas_alto_consumo,
  };
  
  return { valid: true, errors: [], request };
}

export async function processCSV(csvText: string): Promise<CSVProcessResult> {
  const rows = parseCSV(csvText);
  const success: EnergyAnalysisResponse[] = [];
  const errors: { row: number; error: string; data: CSVRow }[] = [];
  
  for (let i = 0; i < rows.length; i++) {
    const rowNumber = i + 2; // +2 because header is line 1, data starts at line 2
    const validation = validateCSVRow(rows[i]);
    
    if (!validation.valid || !validation.request) {
      errors.push({
        row: rowNumber,
        error: validation.errors.join('; '),
        data: rows[i],
      });
      continue;
    }
    
    try {
      const result = await api.analyze(validation.request);
      success.push(result);
    } catch (error) {
      errors.push({
        row: rowNumber,
        error: error instanceof Error ? error.message : 'Error desconocido',
        data: rows[i],
      });
    }
  }
  
  return { success, errors };
}

export function generateCSVTemplate(): string {
  const headers = ['consumo_kwh', 'uso_horario_pico', 'cantidad_equipos', 'tipo_inmueble', 'horas_alto_consumo'];
  const rows = [
    ['185', 'false', '5', 'Departamento', '2'],
    ['380', 'true', '8', 'Casa', '6'],
    ['290', 'false', '6', 'Departamento', '4'],
    ['590', 'true', '12', 'Local comercial', '9'],
  ];
  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

export function calculateSavings(currentKwh: number, targetKwh: number): { savingsKwh: number; savingsCost: number } {
  const savingsKwh = Math.max(0, currentKwh - targetKwh);
  const savingsCost = savingsKwh * REFERENCE_RATE;
  return { savingsKwh, savingsCost };
}