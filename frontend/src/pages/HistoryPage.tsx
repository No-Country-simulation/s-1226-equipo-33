import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';
import { EmptyState, ErrorState } from '../components/ui/States';
import { Loading } from '../components/ui/Loading';
import { useHistory } from '../hooks/useHistory';
import { useToast } from '../hooks/useToast';
import { formatCurrency, formatDate, formatShortDate, downloadFile } from '../utils/helpers';
import { CATEGORY_CONFIG } from '../constants';
import { USE_MOCKS } from '../services/api';

type CategoryFilter = 'Todos' | 'Eficiente' | 'Moderado' | 'Ineficiente';

export function HistoryPage() {
  const navigate = useNavigate();
  const { history, loading, error, loadHistory, removeAnalysis, clearHistory, restoreDemoHistory } = useHistory();
  const { showToast } = useToast();
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('Todos');

  const filteredHistory = useMemo(() => {
    if (categoryFilter === 'Todos') return history;
    return history.filter(item => item.categoria === categoryFilter);
  }, [history, categoryFilter]);

  const summary = useMemo(() => {
    if (history.length === 0) return null;
    const avgKwh = history.reduce((sum, item) => sum + item.consumo_kwh, 0) / history.length;
    const avgCost = history.reduce((sum, item) => sum + item.costo_estimado_mensual, 0) / history.length;
    const efficientCount = history.filter(item => item.categoria === 'Eficiente').length;
    return { avgKwh, avgCost, efficientCount };
  }, [history]);

  const handleExportCSV = () => {
    if (history.length === 0) return;
    const headers = ['id', 'fecha', 'categoria', 'consumo_kwh', 'costo_estimado_mensual', 'probabilidad'];
    const rows = history.map(item => [
      item.id,
      item.fecha,
      item.categoria,
      item.consumo_kwh,
      item.costo_estimado_mensual,
      item.probabilidad,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    downloadFile(csv, 'historial_energiai.csv', 'text/csv');
    showToast({ type: 'success', title: 'Historial exportado', message: 'Se descargó historial_energiai.csv' });
  };

  const handleRestoreDemo = () => {
    restoreDemoHistory();
    setCategoryFilter('Todos');
    showToast({ type: 'success', title: 'Datos cargados', message: 'Se restauraron los análisis de ejemplo' });
  };
  
  const getCategoryBadge = (category: string) => {
    const config = CATEGORY_CONFIG[category as keyof typeof CATEGORY_CONFIG];
    return (
      <Badge variant={config?.color === 'primary' ? 'success' : config?.color === 'amber' ? 'warning' : 'danger'}>
        {category}
      </Badge>
    );
  };
  
  const handleDelete = (id: string) => {
    if (window.confirm('¿Eliminar este análisis del historial?')) {
      removeAnalysis(id);
      showToast({ type: 'success', title: 'Eliminado', message: 'Análisis borrado del historial' });
    }
  };
  
  const handleClearAll = () => {
    clearHistory();
    setShowClearConfirm(false);
    showToast({ type: 'success', title: 'Historial limpiado', message: 'Todos los análisis han sido eliminados' });
  };
  
  if (loading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Historial de análisis</h1>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-center py-12">
            <Loading text="Cargando historial..." />
          </div>
        </div>
      </div>
    );
  }
  
  if (error && history.length === 0) {
    return (
      <div className="max-w-2xl mx-auto">
        <ErrorState
          message={error}
          onRetry={loadHistory}
        />
      </div>
    );
  }
  
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Historial de análisis</h1>
          <p className="text-gray-600 mt-1">{history.length} análisis guardado{history.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {history.length > 0 && (
            <>
              <Button variant="outline" onClick={handleExportCSV}>
                <Icon name="download" className="w-4 h-4" />
                Exportar CSV
              </Button>
              {USE_MOCKS && <Button variant="outline" onClick={() => setShowClearConfirm(true)}>
                <Icon name="trash-2" className="w-4 h-4" />
                Limpiar todo
              </Button>}
            </>
          )}
          <Link to="/analisis">
            <Button>
              <Icon name="zap" className="w-4 h-4" />
              Nuevo análisis
            </Button>
          </Link>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="space-y-1">
              <p className="text-sm text-gray-500">Consumo promedio</p>
              <p className="text-2xl font-bold text-gray-900">{Math.round(summary.avgKwh).toLocaleString('es-AR')} kWh/mes</p>
              <p className="text-xs text-gray-500">Sobre {history.length} análisis guardados</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-1">
              <p className="text-sm text-gray-500">Costo promedio mensual</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(summary.avgCost)}</p>
              <p className="text-xs text-gray-500">Estimado en reales brasileños</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-1">
              <p className="text-sm text-gray-500">Análisis eficientes</p>
              <p className="text-2xl font-bold text-primary-700">
                {summary.efficientCount} de {history.length}
              </p>
              <p className="text-xs text-gray-500">
                {Math.round((summary.efficientCount / history.length) * 100)}% del historial
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {history.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por categoría">
          {(['Todos', 'Eficiente', 'Moderado', 'Ineficiente'] as const).map(cat => (
            <Button
              key={cat}
              size="sm"
              variant={categoryFilter === cat ? 'primary' : 'outline'}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      )}
      
      {history.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            icon="history"
            title="No hay análisis aún"
            description="Completa tu primer formulario para ver los resultados aquí y poder hacer seguimiento en el tiempo."
            action={{ label: 'Analizar mi consumo', onClick: () => navigate('/analisis') }}
          />
          {USE_MOCKS && <div className="text-center">
            <Button variant="outline" onClick={handleRestoreDemo}>
              <Icon name="refresh-cw" className="w-4 h-4" />
              Cargar datos de ejemplo
            </Button>
          </div>}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Fecha</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Categoría</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Consumo (kWh)</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Costo estimado</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Confianza</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredHistory.map(analysis => (
                  <tr key={analysis.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4 text-sm text-gray-900 whitespace-nowrap">
                      {formatDate(analysis.fecha)}
                    </td>
                    <td className="px-4 py-4">
                      {getCategoryBadge(analysis.categoria)}
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-900">
                      {analysis.consumo_kwh?.toLocaleString('es-AR') || '-'}
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-900 font-medium">
                      {formatCurrency(analysis.costo_estimado_mensual)}
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">
                      {Math.round(analysis.probabilidad * 100)}%
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/resultados/${analysis.id}`}
                          className="text-primary-600 hover:text-primary-800 text-sm font-medium"
                        >
                          Ver detalle
                        </Link>
                        {USE_MOCKS && <button
                          onClick={() => handleDelete(analysis.id)}
                          className="text-danger-600 hover:text-danger-800 text-sm font-medium"
                          aria-label={`Eliminar análisis del ${formatShortDate(analysis.fecha)}`}
                        >
                          Eliminar
                        </button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredHistory.length === 0 && (
            <div className="p-8 text-center text-sm text-gray-500">
              No hay análisis con la categoría "{categoryFilter}".
            </div>
          )}
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="info" className="w-5 h-5 text-primary-600" />
            Sobre tu historial energético
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="font-medium text-gray-900 mb-1">Ver detalle y recomendaciones</p>
            <p>Hacé clic en "Ver detalle" en cualquier fila para consultar las recomendaciones específicas de ese período.</p>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="font-medium text-gray-900 mb-1">Sincronizado con el Dashboard</p>
            <p>Todos los análisis guardados aquí alimentan automáticamente los gráficos de evolución y alertas del Dashboard.</p>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="font-medium text-gray-900 mb-1">Respaldo portátil</p>
            <p>Podés exportar todo tu historial en formato CSV para analizarlo en planillas o compartirlo.</p>
          </div>
        </CardContent>
      </Card>
      
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="clear-title">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h2 id="clear-title" className="text-lg font-semibold text-gray-900 mb-2">¿Limpiar todo el historial?</h2>
            <p className="text-gray-600 mb-6">Se eliminarán los {history.length} análisis guardados. Esta acción no se puede deshacer.</p>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setShowClearConfirm(false)}>Cancelar</Button>
              <Button variant="danger" onClick={handleClearAll}>Eliminar todo</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
