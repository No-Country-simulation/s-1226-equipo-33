import { PROPERTY_TYPES } from '../constants';
import type { EnergyAnalysisRequest, ValidationErrors } from '../types';

export function validateField(
  name: keyof EnergyAnalysisRequest,
  value: unknown
): string | null {
  switch (name) {
    case 'consumo_kwh': {
      const num = Number(value);
      if (value === '' || value === null || value === undefined) {
        return 'El consumo mensual es obligatorio';
      }
      if (isNaN(num) || num <= 0) {
        return 'El consumo debe ser un número mayor que 0';
      }
      if (Math.abs(num * 100 - Math.round(num * 100)) > 1e-7) {
        return 'Usa como máximo dos decimales';
      }
      if (num > 10000) {
        return 'El consumo parece demasiado alto (máx. 10000 kWh)';
      }
      return null;
    }
    
    case 'uso_horario_pico': {
      if (value === null || value === undefined) {
        return 'Indica si usas energía en horario pico';
      }
      return null;
    }
    
    case 'cantidad_equipos': {
      const num = Number(value);
      if (value === '' || value === null || value === undefined) {
        return 'La cantidad de equipos es obligatoria';
      }
      if (isNaN(num) || num < 0) {
        return 'La cantidad debe ser 0 o mayor';
      }
      if (!Number.isInteger(num)) {
        return 'Debe ser un número entero';
      }
      if (num > 100) {
        return 'La cantidad parece demasiado alta (máx. 100)';
      }
      return null;
    }
    
    case 'tipo_inmueble': {
      if (!value || value === '') {
        return 'Selecciona un tipo de inmueble';
      }
      if (!PROPERTY_TYPES.some(type => type.value === value)) {
        return 'Tipo de inmueble no válido';
      }
      return null;
    }
    
    case 'horas_alto_consumo': {
      const num = Number(value);
      if (value === '' || value === null || value === undefined) {
        return 'Las horas de alto consumo son obligatorias';
      }
      if (!Number.isInteger(num) || num < 0 || num > 24) {
        return 'Debe ser un número entero entre 0 y 24';
      }
      return null;
    }
    
    default:
      return null;
  }
}

export function validateForm(data: Record<keyof EnergyAnalysisRequest, unknown>): ValidationErrors {
  const errors: ValidationErrors = {};
  
  (Object.keys(data) as Array<keyof EnergyAnalysisRequest>).forEach(key => {
    const error = validateField(key, data[key]);
    if (error) {
      errors[key] = error;
    }
  });
  
  return errors;
}

export function hasErrors(errors: ValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}