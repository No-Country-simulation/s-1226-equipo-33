import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { Badge } from '../components/ui/Badge';
import { EmptyState, ErrorState } from '../components/ui/States';
import { Loading } from '../components/ui/Loading';
import { AlertSettings } from '../components/AlertSettings';
import { useHistory } from '../hooks/useHistory';
import { useAlertThreshold } from '../hooks/useAlertThreshold';
import { formatCurrency, formatShortDate, cn } from '../utils/helpers';
import { REFERENCE_RATE } from '../constants';
import { Input } from '../components/ui/Input';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
} from 'recharts';

const CHART_COLORS = {
  Eficiente: '#22c55e',
  Moderado: '#f59e0b',
  Ineficiente: '#ef4444',
};

const currencyFormatter = (value: number | undefined, name: string) => [formatCurrency(value ?? 0), name];
const numberFormatter = (value: number | undefined, name: string) => [(value ?? 0).toLocaleString('es-AR'), name];

export function DashboardPage() {
  const navigate = useNavigate();
  const { history, loading, error } = useHistory();
  const { threshold, isEnabled, checkThreshold } = useAlertThreshold();
  const [compareMode, setCompareMode] = useState(false);
  const [showAlertConfig, setShowAlertConfig] = useState(false);
  const [period1, setPeriod1] = useState<{ start: string; end: string }>({ start: '', end: '' });
  const [period2, setPeriod2] = useState<{ start: string; end: string }>({ start: '', end: '' });
  
  const sortedHistory = useMemo(() => 
    [...history].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime()), 
    [history]
  );
  
  const chartData = useMemo(() => sortedHistory.map(a => ({
    fecha: formatShortDate(a.fecha),
    fechaCompleta: a.fecha,
    consumo_kwh: a.consumo_kwh,
    costo_estimado_mensual: a.costo_estimado_mensual,
    categoria: a.categoria,
    color: CHART_COLORS[a.categoria as keyof typeof CHART_COLORS] || '#6b7280',
  })), [sortedHistory]);
  
  const stats = useMemo(() => {
    if (sortedHistory.length === 0) return null;
    const latest = sortedHistory[sortedHistory.length - 1];
    const first = sortedHistory[0];
    const totalConsumo = sortedHistory.reduce((sum, a) => sum + a.consumo_kwh, 0);
    const totalCosto = sortedHistory.reduce((sum, a) => sum + a.costo_estimado_mensual, 0);
    const avgConsumo = totalConsumo / sortedHistory.length;
    const avgCosto = totalCosto / sortedHistory.length;
    const maxConsumo = Math.max(...sortedHistory.map(a => a.consumo_kwh));
    const minConsumo = Math.min(...sortedHistory.map(a => a.consumo_kwh));
    const trend = latest.consumo_kwh - first.consumo_kwh;
    const byCategory = {
      Eficiente: sortedHistory.filter(a => a.categoria === 'Eficiente').length,
      Moderado: sortedHistory.filter(a => a.categoria === 'Moderado').length,
      Ineficiente: sortedHistory.filter(a => a.categoria === 'Ineficiente').length,
    };
    
    return { latest, first, totalConsumo, totalCosto, avgConsumo, avgCosto, maxConsumo, minConsumo, trend, byCategory };
  }, [sortedHistory]);
  
  const alerts = useMemo(() => {
    if (!isEnabled) return [];
    return sortedHistory.filter(a => checkThreshold(a.consumo_kwh));
  }, [sortedHistory, isEnabled, checkThreshold]);

  const periodComparison = useMemo(() => {
    if (!compareMode || !period1.start || !period1.end || !period2.start || !period2.end) return null;
    
    const p1Data = sortedHistory.filter(a => {
      const d = new Date(a.fecha);
      return d >= new Date(period1.start) && d <= new Date(period1.end);
    });
    const p2Data = sortedHistory.filter(a => {
      const d = new Date(a.fecha);
      return d >= new Date(period2.start) && d <= new Date(period2.end);
    });
    
    if (p1Data.length === 0 || p2Data.length === 0) return null;
    
    const p1AvgConsumo = p1Data.reduce((s, a) => s + a.consumo_kwh, 0) / p1Data.length;
    const p1AvgCosto = p1Data.reduce((s, a) => s + a.costo_estimado_mensual, 0) / p1Data.length;
    const p2AvgConsumo = p2Data.reduce((s, a) => s + a.consumo_kwh, 0) / p2Data.length;
    const p2AvgCosto = p2Data.reduce((s, a) => s + a.costo_estimado_mensual, 0) / p2Data.length;
    
    return {
      periodo1: { inicio: period1.start, fin: period1.end, consumo_promedio: p1AvgConsumo, costo_promedio: p1AvgCosto },
      periodo2: { inicio: period2.start, fin: period2.end, consumo_promedio: p2AvgConsumo, costo_promedio: p2AvgCosto },
      diferencia_consumo: p2AvgConsumo - p1AvgConsumo,
      diferencia_costo: p2AvgCosto - p1AvgCosto,
    };
  }, [compareMode, period1, period2, sortedHistory]);
  
  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Loading key={i} className="h-24" />)}
        </div>
      </div>
    );
  }
  
  if (error && sortedHistory.length === 0) {
    return (
      <div className="max-w-2xl mx-auto">
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      </div>
    );
  }
  
  if (sortedHistory.length === 0) {
    return (
      <div className="max-w-2xl mx-auto">
        <EmptyState
          icon="bar-chart-2"
          title="No hay datos para el dashboard"
          description="Realiza al menos un análisis para ver gráficos y estadísticas."
          action={{ label: 'Analizar mi consumo', onClick: () => navigate('/analisis') }}
        />
      </div>
    );
  }
  
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard energético</h1>
          <p className="text-gray-600">Evolución de tu consumo y costos en el tiempo ({sortedHistory.length} análisis)</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant={showAlertConfig ? 'primary' : 'outline'} onClick={() => setShowAlertConfig(!showAlertConfig)}>
            <Icon name="settings" className="w-4 h-4" />
            {showAlertConfig ? 'Ocultar alertas' : 'Configurar alertas'}
          </Button>
          <Button variant={compareMode ? 'primary' : 'outline'} onClick={() => setCompareMode(!compareMode)}>
            <Icon name={compareMode ? 'x' : 'filter'} className="w-4 h-4" />
            {compareMode ? 'Cerrar comparación' : 'Comparar períodos'}
          </Button>
        </div>
      </div>

      {showAlertConfig && <AlertSettings />}
      
      {alerts.length > 0 && (
        <div className="bg-danger-50 border border-danger-200 rounded-lg p-4" role="alert">
          <div className="flex items-start gap-3">
            <Icon name="alert-circle" className="w-5 h-5 text-danger-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-danger-800">Alerta de alto consumo</h3>
              <p className="text-danger-700 text-sm mt-1">
                {alerts.length} análisis superan tu umbral de {threshold} kWh. 
                Revisa las recomendaciones para reducir tu consumo.
              </p>
            </div>
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="space-y-1">
            <p className="text-sm text-gray-500">Consumo actual</p>
            <p className="text-2xl font-bold text-gray-900">{stats!.latest.consumo_kwh.toLocaleString('es-AR')} kWh</p>
            <p className="text-xs text-gray-500">{formatShortDate(stats!.latest.fecha)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1">
            <p className="text-sm text-gray-500">Costo actual</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats!.latest.costo_estimado_mensual)}</p>
            <p className="text-xs text-gray-500">Tarifa: {formatCurrency(REFERENCE_RATE)}/kWh</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1">
            <p className="text-sm text-gray-500">Promedio histórico</p>
            <p className="text-2xl font-bold text-gray-900">{Math.round(stats!.avgConsumo).toLocaleString('es-AR')} kWh</p>
            <p className="text-xs text-gray-500">{formatCurrency(stats!.avgCosto)}/mes</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1">
            <p className="text-sm text-gray-500">Tendencia</p>
            <p className={cn('text-2xl font-bold', stats!.trend > 0 ? 'text-danger-600' : stats!.trend < 0 ? 'text-primary-600' : 'text-gray-600')}>
              {stats!.trend > 0 ? '+' : ''}{stats!.trend.toLocaleString('es-AR')} kWh
            </p>
            <p className="text-xs text-gray-500">Desde el primer análisis</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="info" className="w-5 h-5 text-primary-600" />
            Distribución y rangos registrados
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500">Mínimo / Máximo</p>
            <p className="text-lg font-semibold text-gray-900">
              {stats!.minConsumo.toLocaleString('es-AR')} – {stats!.maxConsumo.toLocaleString('es-AR')} kWh
            </p>
          </div>
          <div className="p-3 bg-primary-50 rounded-lg flex items-center justify-between">
            <Badge variant="success">Eficiente</Badge>
            <span className="text-lg font-bold text-primary-800">{stats!.byCategory.Eficiente}</span>
          </div>
          <div className="p-3 bg-amber-50 rounded-lg flex items-center justify-between">
            <Badge variant="warning">Moderado</Badge>
            <span className="text-lg font-bold text-amber-800">{stats!.byCategory.Moderado}</span>
          </div>
          <div className="p-3 bg-danger-50 rounded-lg flex items-center justify-between">
            <Badge variant="danger">Ineficiente</Badge>
            <span className="text-lg font-bold text-danger-800">{stats!.byCategory.Ineficiente}</span>
          </div>
        </CardContent>
      </Card>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="bar-chart-2" className="w-5 h-5" />
              Consumo en el tiempo (kWh)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="fecha" tick={{ fontSize: 12, fill: '#6b7280' }} />
                <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                  formatter={numberFormatter as any}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="consumo_kwh"
                  name="Consumo (kWh)"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={{ r: 4, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="bar-chart-2" className="w-5 h-5" />
              Costo estimado en el tiempo ($ ARS)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="fecha" tick={{ fontSize: 12, fill: '#6b7280' }} />
                <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                  formatter={currencyFormatter as any}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="costo_estimado_mensual"
                  name="Costo mensual ($)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ r: 4, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="bar-chart-2" className="w-5 h-5" />
            Consumo por categoría
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="fecha" tick={{ fontSize: 12, fill: '#6b7280' }} />
              <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
              <Tooltip
                contentStyle={{ backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                formatter={numberFormatter as any}
              />
              <Legend />
              <Bar dataKey="consumo_kwh" name="Consumo (kWh)">
                {chartData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      
      {compareMode && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="filter" className="w-5 h-5" />
              Comparar dos períodos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Período 1 (Base)</h4>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Fecha inicio"
                    type="date"
                    value={period1.start}
                    onChange={e => setPeriod1({ ...period1, start: e.target.value })}
                    fullWidth
                  />
                  <Input
                    label="Fecha fin"
                    type="date"
                    value={period1.end}
                    onChange={e => setPeriod1({ ...period1, end: e.target.value })}
                    fullWidth
                  />
                </div>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Período 2 (Comparar)</h4>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Fecha inicio"
                    type="date"
                    value={period2.start}
                    onChange={e => setPeriod2({ ...period2, start: e.target.value })}
                    fullWidth
                  />
                  <Input
                    label="Fecha fin"
                    type="date"
                    value={period2.end}
                    onChange={e => setPeriod2({ ...period2, end: e.target.value })}
                    fullWidth
                  />
                </div>
              </div>
            </div>
            
            {periodComparison && (
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <h4 className="font-semibold text-gray-900">Resultado de la comparación</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Consumo promedio P1</p>
                    <p className="font-bold text-gray-900">{periodComparison.periodo1.consumo_promedio.toFixed(1)} kWh</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Consumo promedio P2</p>
                    <p className="font-bold text-gray-900">{periodComparison.periodo2.consumo_promedio.toFixed(1)} kWh</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Diferencia consumo</p>
                    <p className={cn('font-bold', periodComparison.diferencia_consumo > 0 ? 'text-danger-600' : 'text-primary-600')}>
                      {periodComparison.diferencia_consumo > 0 ? '+' : ''}{periodComparison.diferencia_consumo.toFixed(1)} kWh
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Diferencia costo</p>
                    <p className={cn('font-bold', periodComparison.diferencia_costo > 0 ? 'text-danger-600' : 'text-primary-600')}>
                      {periodComparison.diferencia_costo > 0 ? '+' : ''}{formatCurrency(periodComparison.diferencia_costo)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}