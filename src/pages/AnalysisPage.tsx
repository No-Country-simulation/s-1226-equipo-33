import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select, Checkbox } from '../components/ui/Input';
import { Icon } from '../components/ui/Icon';
import { Badge } from '../components/ui/Badge';
import { useEnergyForm } from '../hooks/useEnergyForm';
import { api, USE_MOCKS } from '../services/api';
import { storage } from '../services/storage';
import { useToast } from '../hooks/useToast';
import {
  FORM_FIELD_HELP,
  PROPERTY_TYPES,
  REFERENCE_RATE,
  DISTRIBUIDORAS,
  APPLIANCE_CONSUMPTION_GUIDE,
} from '../constants';
import { formatCurrency } from '../utils/helpers';
import type { EnergyAnalysisRequest } from '../types';

const QUICK_PRESETS: { label: string; data: EnergyAnalysisRequest }[] = [
  {
    label: 'Depto eficiente (160 kWh)',
    data: {
      consumo_kwh: 160,
      uso_horario_pico: false,
      cantidad_equipos: 4,
      tipo_inmueble: 'Departamento',
      horas_alto_consumo: 2,
    },
  },
  {
    label: 'Casa moderada (380 kWh)',
    data: {
      consumo_kwh: 380,
      uso_horario_pico: true,
      cantidad_equipos: 8,
      tipo_inmueble: 'Casa',
      horas_alto_consumo: 6,
    },
  },
  {
    label: 'Local alto consumo (620 kWh)',
    data: {
      consumo_kwh: 620,
      uso_horario_pico: true,
      cantidad_equipos: 12,
      tipo_inmueble: 'Local comercial',
      horas_alto_consumo: 9,
    },
  },
];

export function AnalysisPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    formData,
    errors,
    touched,
    isSubmitting,
    setIsSubmitting,
    handleChange,
    handleBlur,
    validateAll,
    loadExample,
    setFormData,
  } = useEnergyForm();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateAll()) {
      showToast({
        type: 'error',
        title: 'Formulario incompleto',
        message: 'Revisa los campos marcados en rojo',
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const request = {
        consumo_kwh: Number(formData.consumo_kwh),
        uso_horario_pico: formData.uso_horario_pico,
        cantidad_equipos: Number(formData.cantidad_equipos),
        tipo_inmueble: formData.tipo_inmueble as 'Casa' | 'Departamento' | 'PH' | 'Local comercial',
        horas_alto_consumo: Number(formData.horas_alto_consumo),
      };
      
      const result = await api.analyze(request);
      storage.addAnalysis(result);
      
      showToast({
        type: 'success',
        title: 'Análisis completado',
        message: `Perfil: ${result.categoria} (${Math.round(result.probabilidad * 100)}% confianza)`,
      });
      
      navigate('/resultados', { state: { analysis: result } });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Error al analizar',
        message: error instanceof Error ? error.message : 'Inténtalo de nuevo más tarde',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-8" noValidate>
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Analiza tu consumo</h1>
        <p className="text-gray-600">
          Completa los datos de tu factura y hábitos. Tarda menos de 2 minutos.
        </p>
        {USE_MOCKS && (
          <Badge variant="warning" className="mt-2 inline-flex">
            Modo demo - Datos simulados
          </Badge>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos de consumo</CardTitle>
          <CardDescription>Información que encontrarás en tu factura de luz</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Input
            label="Consumo mensual (kWh)"
            type="number"
            step="1"
            min="1"
            placeholder="Ej: 350"
            value={formData.consumo_kwh}
            onChange={e => handleChange('consumo_kwh', e.target.value)}
            onBlur={() => handleBlur('consumo_kwh')}
            error={errors.consumo_kwh}
            help={FORM_FIELD_HELP.consumo_kwh}
            required
            aria-required="true"
          />
          
          <Checkbox
            label="¿Usas energía en horario pico?"
            checked={formData.uso_horario_pico}
            onChange={(checked) => handleChange('uso_horario_pico', checked)}
            help={FORM_FIELD_HELP.uso_horario_pico}
            error={errors.uso_horario_pico}
            touched={touched.uso_horario_pico}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Características del inmueble</CardTitle>
          <CardDescription>Ayudan a contextualizar tu consumo</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Input
            label="Cantidad de equipos eléctricos"
            type="number"
            step="1"
            min="0"
            placeholder="Ej: 8"
            value={formData.cantidad_equipos}
            onChange={e => handleChange('cantidad_equipos', e.target.value)}
            onBlur={() => handleBlur('cantidad_equipos')}
            error={errors.cantidad_equipos}
            help={FORM_FIELD_HELP.cantidad_equipos}
            required
            aria-required="true"
          />
          
          <Select
            label="Tipo de inmueble"
            options={PROPERTY_TYPES as readonly { value: string; label: string }[]}
            placeholder="Selecciona una opción"
            value={formData.tipo_inmueble}
            onChange={e => handleChange('tipo_inmueble', e.target.value)}
            onBlur={() => handleBlur('tipo_inmueble')}
            error={errors.tipo_inmueble}
            help={FORM_FIELD_HELP.tipo_inmueble}
            required
            aria-required="true"
          />
          
          <Input
            label="Horas de alto consumo al día"
            type="number"
            step="0.5"
            min="0"
            max="24"
            placeholder="Ej: 6"
            value={formData.horas_alto_consumo}
            onChange={e => handleChange('horas_alto_consumo', e.target.value)}
            onBlur={() => handleBlur('horas_alto_consumo')}
            error={errors.horas_alto_consumo}
            help={FORM_FIELD_HELP.horas_alto_consumo}
            required
            aria-required="true"
          />
        </CardContent>
      </Card>

      <div className="flex flex-col sm:flex-row gap-4">
        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          <Icon name="zap" className="w-5 h-5" />
          {isSubmitting ? 'Analizando...' : 'Analizar consumo'}
        </Button>
        <Button type="button" variant="outline" fullWidth onClick={loadExample}>
          <Icon name="file-text" className="w-5 h-5" />
          Cargar ejemplo
        </Button>
      </div>

      <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600 space-y-2">
        <p className="font-medium text-gray-900">Perfiles rápidos de prueba:</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_PRESETS.map(preset => (
            <Button
              key={preset.label}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setFormData(preset.data)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600">
        <p className="font-medium text-gray-900 mb-2">Tarifa de referencia:</p>
        <p>{formatCurrency(REFERENCE_RATE)}/kWh (precio medio estimado con subsidios). El costo real depende de tu distribuidora ({DISTRIBUIDORAS.slice(0, 5).join(', ')}, etc.) y tu categoría tarifaria.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="info" className="w-5 h-5 text-primary-600" />
            Guía para completar los datos
          </CardTitle>
          <CardDescription>Información clave sobre tu factura y hábitos eléctricos</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-gray-600">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3 bg-gray-50 rounded-lg space-y-1">
              <p className="font-medium text-gray-900">¿Dónde ver los kWh en tu factura?</p>
              <p>Buscá la sección "Detalle de consumo" o "Energía consumida". Si tu factura es bimestral, dividí el total por 2 para obtener el consumo mensual.</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg space-y-1">
              <p className="font-medium text-gray-900">¿Por qué importa el horario pico?</p>
              <p>Entre las 18:00 y 22:00 hs se registra la máxima demanda del sistema. Reducir cargas pesadas en esa franja mejora tu perfil y estabilidad de red.</p>
            </div>
          </div>
          <div>
            <p className="font-medium text-gray-900 mb-2">Consumo orientativo de equipos frecuentes:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {APPLIANCE_CONSUMPTION_GUIDE.slice(0, 4).map(item => (
                <div key={item.equipo} className="flex items-center justify-between p-2.5 border border-gray-200 rounded-lg">
                  <span className="text-gray-700">{item.equipo}</span>
                  <span className="font-medium text-primary-700 whitespace-nowrap ml-2">{item.kwhMes}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}