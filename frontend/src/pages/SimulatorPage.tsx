import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Icon } from '../components/ui/Icon';
import { EmptyState } from '../components/ui/States';
import { useHistory } from '../hooks/useHistory';
import { formatCurrency } from '../utils/helpers';
import { REFERENCE_RATE } from '../constants';
import { calculateSavings } from '../services/csv';

export function SimulatorPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { history } = useHistory();
  const passed = location.state as { consumo_kwh?: number; objetivo_kwh?: number | null } | null;
  const passedKwh = passed?.consumo_kwh;

  const latestAnalysis = history[0];
  const defaultCurrent = passedKwh || latestAnalysis?.consumo_kwh || 380;

  const [currentKwh, setCurrentKwh] = useState(passedKwh ? String(passedKwh) : '');
  const [targetKwh, setTargetKwh] = useState(passed?.objetivo_kwh ? String(passed.objetivo_kwh) : '');
  const [result, setResult] = useState<{ savingsKwh: number; savingsCost: number } | null>(null);
  
  const effectiveCurrent = Number(currentKwh) || defaultCurrent;

  const handleCalculate = () => {
    const target = Number(targetKwh);
    
    if (target <= 0 || target >= effectiveCurrent) {
      return;
    }
    
    const savings = calculateSavings(effectiveCurrent, target);
    setResult(savings);
  };

  const handleApplyPercent = (percent: number) => {
    const nextTarget = Math.max(1, Math.round(effectiveCurrent * (1 - percent / 100)));
    setTargetKwh(String(nextTarget));
    setResult(calculateSavings(effectiveCurrent, nextTarget));
  };
  
  const handleCurrentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentKwh(e.target.value);
    if (result) setResult(null);
  };
  
  const handleTargetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTargetKwh(e.target.value);
    if (result) setResult(null);
  };
  
  const percentageReduction = result ? Math.round((result.savingsKwh / effectiveCurrent) * 100) : 0;
  const co2SavedKgYear = result ? Math.round(result.savingsKwh * 12 * 0.35) : 0;
  
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Simulador de ahorro</h1>
        <p className="text-gray-600">
          Estimá cuánto ahorrarías reduciendo tu consumo. Tarifa de referencia: {formatCurrency(REFERENCE_RATE)}/kWh.
        </p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="calculator" className="w-5 h-5" />
            Configuración de la simulación
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Input
            label="Consumo actual (kWh/mes)"
            type="number"
            step="1"
            min="1"
            value={currentKwh}
            onChange={handleCurrentChange}
            placeholder={String(defaultCurrent)}
            help={
              latestAnalysis
                ? `Último análisis registrado: ${latestAnalysis.consumo_kwh} kWh (${formatCurrency(latestAnalysis.costo_estimado_mensual)}/mes)`
                : `Valor de referencia sugerido: ${defaultCurrent} kWh/mes`
            }
            fullWidth
          />
          
          <Input
            label="Consumo objetivo (kWh/mes)"
            type="number"
            step="1"
            min="1"
            value={targetKwh}
            onChange={handleTargetChange}
            placeholder="Ej: 250"
            help="El consumo al que aspirás reducir (debe ser menor que el actual)"
            fullWidth
          />

          <div className="space-y-2">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Atajos de reducción rápida</p>
            <div className="flex flex-wrap gap-2">
              {[10, 20, 30].map(pct => (
                <Button key={pct} type="button" variant="outline" size="sm" onClick={() => handleApplyPercent(pct)}>
                  Reducir -{pct}% ({Math.round(effectiveCurrent * (1 - pct / 100))} kWh)
                </Button>
              ))}
            </div>
          </div>
          
          <Button onClick={handleCalculate} fullWidth disabled={!targetKwh || Number(targetKwh) <= 0 || Number(targetKwh) >= effectiveCurrent}>
            <Icon name="calculator" className="w-4 h-4" />
            Calcular ahorro
          </Button>
          
          {result && (
            <div className="bg-primary-50 border border-primary-200 rounded-lg p-6 space-y-4">
              <h3 className="text-lg font-semibold text-primary-900">Resultado de la simulación</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                <div className="bg-white rounded-lg p-4">
                  <p className="text-sm text-gray-500">Reducción de consumo</p>
                  <p className="text-2xl font-bold text-primary-700">{result.savingsKwh.toLocaleString('es-AR')} kWh</p>
                  <p className="text-sm text-primary-600 mt-1">-{percentageReduction}% mensual</p>
                </div>
                <div className="bg-white rounded-lg p-4">
                  <p className="text-sm text-gray-500">Ahorro mensual</p>
                  <p className="text-2xl font-bold text-primary-700">{formatCurrency(result.savingsCost)}</p>
                  <p className="text-sm text-primary-600 mt-1">/mes</p>
                </div>
                <div className="bg-white rounded-lg p-4">
                  <p className="text-sm text-gray-500">Ahorro anual</p>
                  <p className="text-2xl font-bold text-primary-700">{formatCurrency(result.savingsCost * 12)}</p>
                  <p className="text-sm text-primary-600 mt-1">/año</p>
                </div>
              </div>
              
              <div className="bg-white rounded-lg p-4 space-y-1 text-sm text-gray-600">
                <p>
                  <strong>Nuevo costo estimado:</strong> {formatCurrency(effectiveCurrent * REFERENCE_RATE - result.savingsCost)}/mes
                  {' '}(antes {formatCurrency(effectiveCurrent * REFERENCE_RATE)}/mes)
                </p>
                <p>
                  <strong>Impacto ambiental estimado:</strong> evitarías aprox. <strong>{co2SavedKgYear} kg de CO₂/año</strong>.
                </p>
              </div>
            </div>
          )}
          
          <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600">
            <h4 className="font-medium text-gray-900 mb-2">Ideas para reducir consumo en Argentina</h4>
            <ul className="space-y-1 list-disc list-inside">
              <li>Corré lavarropas y lavavajillas en horario valle (23:00–05:00) si tenés tarifa horaria</li>
              <li>Bajá la temperatura del termotanque a 55-60°C</li>
              <li>Cambiá a iluminación LED y poné sensores de presencia</li>
              <li>Desenchufá equipos en standby (microondas, TV, cargadores)</li>
              <li>Mejorá el aislamiento: burletes en puertas/ventanas, doble vidrio</li>
              <li>Programá el aire: 24°C verano, 20°C invierno (cada grado = ~8% consumo)</li>
              <li>Revisá la potencia contratada: quizás pagás de más</li>
            </ul>
          </div>
        </CardContent>
      </Card>
      
      {history.length === 0 && (
        <EmptyState
          icon="calculator"
          title="Sin datos de referencia"
          description="Realiza un análisis primero para usar tu consumo real como punto de partida."
          action={{ label: 'Analizar mi consumo', onClick: () => navigate('/analisis') }}
        />
      )}
    </div>
  );
}