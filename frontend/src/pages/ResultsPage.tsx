import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';
import { CATEGORY_CONFIG, REFERENCE_RATE } from '../constants';
import { formatCurrency, formatDate, calculatePercentage } from '../utils/helpers';
import { cn } from '../utils/helpers';
import type { AnalysisDraft, EnergyAnalysisResponse } from '../types';
import { api } from '../services/api';
import { useSessionToken } from '../services/session';
import { Loading } from '../components/ui/Loading';
import { ErrorState } from '../components/ui/States';

export function ResultsPage() {
  const { id } = useParams();
  const location = useLocation();
  const state = location.state as { draft?: AnalysisDraft; saveError?: string } | null;
  return <ResultDetail key={id ?? location.key} id={id} draft={id ? undefined : state?.draft}
    initialSaveError={state?.saveError} />;
}

function ResultDetail({ id, draft, initialSaveError }: {
  id?: string;
  draft?: AnalysisDraft;
  initialSaveError?: string;
}) {
  const navigate = useNavigate();
  const token = useSessionToken();
  const [savedAnalysis, setSavedAnalysis] = useState<EnergyAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(initialSaveError ?? '');
  const analysis = draft?.result ?? savedAnalysis;

  useEffect(() => {
    if (!id) return;
    let active = true;
    api.getById(id).then(result => {
      if (active) setSavedAnalysis(result);
    }).catch(failure => {
      if (active) setError(failure instanceof Error ? failure.message : 'No se pudo consultar el análisis.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id, attempt]);

  async function saveDraft() {
    if (!draft || saving) return;
    if (!token) {
      navigate('/sesion', { replace: true, state: { draft } });
      return;
    }
    setSaveError('');
    setSaving(true);
    try {
      const saved = await api.analyze(draft.input);
      navigate(`/resultados/${saved.id}`, { replace: true });
    } catch (failure) {
      setSaveError(failure instanceof Error ? failure.message : 'No se pudo guardar el análisis.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading text="Cargando análisis..." />;
  if (error) return <ErrorState message={error} onRetry={() => {
    setError('');
    setLoading(true);
    setAttempt(attempt + 1);
  }} />;
  
  if (!analysis) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <Icon name="alert-triangle" className="w-16 h-16 text-amber-500 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">No hay análisis para mostrar</h1>
          <p className="text-gray-600 mb-6">
            {id ? 'Este análisis no está disponible en tu historial.' : 'Realiza un análisis primero para ver los resultados.'}
          </p>
        <Button onClick={() => navigate('/analisis')}>
          <Icon name="zap" className="w-4 h-4" />
          Analizar mi consumo
        </Button>
      </div>
    );
  }
  
  const config = CATEGORY_CONFIG[analysis.categoria as keyof typeof CATEGORY_CONFIG];
  const probabilityPercent = calculatePercentage(analysis.probabilidad);
  const nationalAvgKwh = 350;
  const diffFromAvg = analysis.consumo_kwh - nationalAvgKwh;
  const potentialMonthlySaving = Math.round(analysis.consumo_kwh * 0.15) * REFERENCE_RATE;
  
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Resultado del análisis</h1>
          <p className="text-gray-500">Análisis del {formatDate(analysis.fecha)}</p>
          {analysis.modelo_version && <p className="text-sm text-gray-500">Modelo: {analysis.modelo_version}</p>}
        </div>
        <Badge variant={config.color === 'primary' ? 'success' : config.color === 'amber' ? 'warning' : 'danger'}>
          {analysis.categoria}
        </Badge>
      </div>

      {draft ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={saveDraft} loading={saving}>Guardar en mi historial</Button>
            {!token && <p className="text-sm text-gray-600">Inicia sesión para guardar este resultado.</p>}
          </div>
          {saveError && <p role="alert" className="text-sm text-danger-600">{saveError}</p>}
        </div>
      ) : (
        <p className="text-sm font-medium text-primary-700">Guardado en tu historial</p>
      )}

      <Card className={config.bgClass}>
        <CardContent className="space-y-6">
          <div className="flex items-start gap-4">
            <div className={cn('inline-flex items-center justify-center w-16 h-16 rounded-xl', config.badgeClass)}>
              <Icon name={config.icon as any} className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <h2 id="category-title" className="text-2xl font-bold text-gray-900">
                Perfil: <span className={config.textClass}>{analysis.categoria}</span>
              </h2>
              <p className="mt-1 text-gray-600">{config.description}</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-current/20">
            <div>
              <p className="text-sm text-gray-500">Confianza del modelo</p>
              <p className="text-3xl font-bold text-gray-900">{probabilityPercent}</p>
              <p className="text-sm text-gray-500 mt-1">
                Probabilidad de {analysis.probabilidad >= 0.8 ? 'alta' : analysis.probabilidad >= 0.6 ? 'media' : 'baja'} fiabilidad
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Costo mensual estimado</p>
              <p className="text-3xl font-bold text-gray-900">{formatCurrency(analysis.costo_estimado_mensual)}</p>
              <p className="text-sm text-gray-500 mt-1">
                Basado en {formatCurrency(REFERENCE_RATE)}/kWh
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="space-y-1">
            <p className="text-sm text-gray-500">Proyección anual</p>
            <p className="text-2xl font-bold text-gray-900">
              {formatCurrency(analysis.costo_estimado_mensual * 12)}
            </p>
            <p className="text-xs text-gray-500">{(analysis.consumo_kwh * 12).toLocaleString('es-AR')} kWh/año</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1">
            <p className="text-sm text-gray-500">Vs. promedio hogar ({nationalAvgKwh} kWh)</p>
            <p className={cn('text-2xl font-bold', diffFromAvg > 0 ? 'text-danger-600' : 'text-primary-700')}>
              {diffFromAvg > 0 ? '+' : ''}{diffFromAvg.toLocaleString('es-AR')} kWh
            </p>
            <p className="text-xs text-gray-500">
              {diffFromAvg > 0 ? 'Por encima del promedio' : 'Por debajo del promedio'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1">
            <p className="text-sm text-gray-500">Ahorro meta (-15%)</p>
            <p className="text-2xl font-bold text-primary-700">
              {formatCurrency(potentialMonthlySaving)}/mes
            </p>
            <p className="text-xs text-gray-500">
              {formatCurrency(potentialMonthlySaving * 12)} al año
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="leaf" className="w-5 h-5 text-primary-600" />
            Recomendaciones personalizadas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3" role="list">
            {analysis.recomendaciones.map((rec, index) => (
              <li key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <Icon name="check-circle" className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
                <span className="text-gray-700">{rec}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="info" className="w-5 h-5 text-blue-600" />
            Cómo se calcula
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-600">
          <p><strong>Categoría:</strong> Se clasifica según tu consumo mensual, uso en horario pico (18-22hs), cantidad de equipos, horas de alto consumo y tipo de inmueble.</p>
          <p><strong>Probabilidad:</strong> Confianza del modelo en la clasificación (0-100%).</p>
          <p><strong>Costo estimado:</strong> Consumo (kWh) × {formatCurrency(REFERENCE_RATE)}/kWh. Tu factura real puede variar según tu distribuidora, subsidios, impuestos y cargos fijos.</p>
          <p><strong>Recomendaciones:</strong> Generadas con criterios prácticos de eficiencia energética residencial y comercial.</p>
        </CardContent>
      </Card>

      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Button variant="outline" onClick={() => navigate('/analisis')}>
          <Icon name="refresh-cw" className="w-4 h-4" />
          Nuevo análisis
        </Button>
        <Button onClick={() => navigate('/simulador', { state: { consumo_kwh: analysis.consumo_kwh } })}>
          <Icon name="calculator" className="w-4 h-4" />
          Simular ahorro
        </Button>
        <Button variant="secondary" onClick={() => navigate('/historial')}>
          <Icon name="history" className="w-4 h-4" />
          Ver historial
        </Button>
        <Button variant="secondary" onClick={() => navigate('/dashboard')}>
          <Icon name="bar-chart-2" className="w-4 h-4" />
          Ver dashboard
        </Button>
      </div>
    </div>
  );
}
