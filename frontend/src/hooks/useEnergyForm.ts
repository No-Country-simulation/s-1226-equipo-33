import { useState, useCallback } from 'react';
import type { EnergyAnalysisRequest, ValidationErrors } from '../types';
import { validateForm, validateField } from '../utils/validation';
import { EXAMPLE_REQUEST } from '../constants';

type FormData = {
  consumo_kwh: string | number;
  uso_horario_pico: boolean;
  cantidad_equipos: string | number;
  tipo_inmueble: 'Casa' | 'Departamento' | 'PH' | 'Local comercial' | '';
  horas_alto_consumo: string | number;
};

export function useEnergyForm(initialData?: Partial<EnergyAnalysisRequest>) {
  const [formData, setFormData] = useState<FormData>({
    consumo_kwh: initialData?.consumo_kwh || '',
    uso_horario_pico: initialData?.uso_horario_pico ?? false,
    cantidad_equipos: initialData?.cantidad_equipos || '',
    tipo_inmueble: initialData?.tipo_inmueble || '',
    horas_alto_consumo: initialData?.horas_alto_consumo || '',
  });
  
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof EnergyAnalysisRequest, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const handleChange = useCallback((name: keyof EnergyAnalysisRequest, value: unknown) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (touched[name]) {
      const error = validateField(name, value);
      setErrors(prev => {
        const next = { ...prev };
        if (error) {
          next[name] = error;
        } else {
          delete next[name];
        }
        return next;
      });
    }
  }, [touched]);
  
  const handleBlur = useCallback((name: keyof EnergyAnalysisRequest) => {
    setTouched(prev => ({ ...prev, [name]: true }));
    const error = validateField(name, formData[name]);
    setErrors(prev => {
      const next = { ...prev };
      if (error) {
        next[name] = error;
      } else {
        delete next[name];
      }
      return next;
    });
  }, [formData]);
  
  const validateAll = useCallback((): boolean => {
    const requestData: EnergyAnalysisRequest = {
      consumo_kwh: Number(formData.consumo_kwh),
      uso_horario_pico: formData.uso_horario_pico,
      cantidad_equipos: Number(formData.cantidad_equipos),
      tipo_inmueble: formData.tipo_inmueble as EnergyAnalysisRequest['tipo_inmueble'],
      horas_alto_consumo: Number(formData.horas_alto_consumo),
    };
    const newErrors = validateForm(requestData);
    setErrors(newErrors);
    setTouched({
      consumo_kwh: true,
      uso_horario_pico: true,
      cantidad_equipos: true,
      tipo_inmueble: true,
      horas_alto_consumo: true,
    });
    return !Object.keys(newErrors).length;
  }, [formData]);
  
  const loadExample = useCallback(() => {
    setFormData(EXAMPLE_REQUEST);
    setErrors({});
    setTouched({});
  }, []);
  
  const reset = useCallback(() => {
    setFormData({
      consumo_kwh: '',
      uso_horario_pico: false,
      cantidad_equipos: '',
      tipo_inmueble: '',
      horas_alto_consumo: '',
    });
    setErrors({});
    setTouched({});
  }, []);
  
  const getFieldProps = (name: keyof EnergyAnalysisRequest) => ({
    value: formData[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      handleChange(name, value);
    },
    onBlur: () => handleBlur(name),
    error: errors[name],
    touched: touched[name],
  });
  
  return {
    formData,
    errors,
    touched,
    isSubmitting,
    setIsSubmitting,
    handleChange,
    handleBlur,
    validateAll,
    loadExample,
    reset,
    getFieldProps,
    setFormData,
  };
}