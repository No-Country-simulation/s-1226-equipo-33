import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { cn, downloadFile, formatCurrency } from '../utils/helpers';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';
import { useToast } from '../hooks/useToast';
import { processCSV, generateCSVTemplate } from '../services/csv';
import { storage } from '../services/storage';
import { SAMPLE_CSV_CONTENT } from '../constants';
import type { CSVProcessResult } from '../types';

export function CSVUploadPage() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<CSVProcessResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv')) {
        showToast({ type: 'error', title: 'Archivo inválido', message: 'Solo se permiten archivos .csv' });
        return;
      }
      setFile(selectedFile);
      setResult(null);
    }
  };
  
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.add('border-primary-500', 'bg-primary-50');
  };
  
  const handleDragLeave = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('border-primary-500', 'bg-primary-50');
  };
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove('border-primary-500', 'bg-primary-50');
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.name.endsWith('.csv')) {
      setFile(droppedFile);
      setResult(null);
    }
  };
  
  const runProcessing = async (text: string) => {
    setProcessing(true);
    try {
      const processResult = await processCSV(text);
      setResult(processResult);
      
      const existingHistory = storage.getHistory();
      const merged = [...processResult.success, ...existingHistory];
      const unique = merged.filter((a, i, arr) => arr.findIndex(x => x.id === a.id) === i);
      storage.saveHistory(unique);
      
      showToast({
        type: processResult.errors.length > 0 ? 'warning' : 'success',
        title: 'Procesamiento completado',
        message: `${processResult.success.length} análisis correctos, ${processResult.errors.length} errores`,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Error al procesar',
        message: error instanceof Error ? error.message : 'Error desconocido',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleProcess = async () => {
    if (!file) return;
    const text = await file.text();
    await runProcessing(text);
  };

  const handleProcessSample = async () => {
    await runProcessing(SAMPLE_CSV_CONTENT);
  };
  
  const handleDownloadTemplate = () => {
    downloadFile(generateCSVTemplate(), 'plantilla_energiai.csv', 'text/csv');
    showToast({ type: 'success', title: 'Plantilla descargada', message: 'Archivo CSV de ejemplo guardado' });
  };
  
  const handleDownloadErrors = () => {
    if (!result || result.errors.length === 0) return;
    
    const headers = ['fila', 'error', 'consumo_kwh', 'uso_horario_pico', 'cantidad_equipos', 'tipo_inmueble', 'horas_alto_consumo'];
    const rows = result.errors.map(e => [
      e.row,
      e.error,
      e.data.consumo_kwh,
      e.data.uso_horario_pico,
      e.data.cantidad_equipos,
      e.data.tipo_inmueble,
      e.data.horas_alto_consumo,
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    downloadFile(csv, 'errores_energiai.csv', 'text/csv');
    showToast({ type: 'success', title: 'Errores exportados', message: 'Archivo CSV con errores guardado' });
  };
  
  const handleClear = () => {
    setFile(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };
  
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Carga masiva (CSV)</h1>
        <p className="text-gray-600">
          Sube un archivo CSV con múltiples análisis. Cada fila se procesa independientemente.
        </p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="upload" className="w-5 h-5" />
            Seleccionar archivo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className={cn(
              'border-2 border-dashed rounded-lg p-8 text-center transition-colors',
              'border-gray-300 hover:border-primary-400',
              file && 'border-primary-500 bg-primary-50'
            )}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
              id="csv-file"
              disabled={processing}
            />
            <label htmlFor="csv-file" className="cursor-pointer">
              <Icon name="file-text" className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 mb-1">Arrastra tu archivo CSV aquí o haz clic para seleccionar</p>
              <p className="text-sm text-gray-400">Máx. 10 MB · Solo .csv</p>
            </label>
            
            {file && (
              <div className="mt-4 p-3 bg-white rounded-lg border border-gray-200 text-left">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Icon name="file-text" className="w-6 h-6 text-primary-600" />
                    <div>
                      <p className="font-medium text-gray-900">{file.name}</p>
                      <p className="text-sm text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleClear}>
                    <Icon name="x" className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={handleProcess} disabled={!file || processing} loading={processing} fullWidth>
              <Icon name="zap" className="w-4 h-4" />
              {processing ? 'Procesando...' : 'Procesar CSV'}
            </Button>
            <Button variant="secondary" onClick={handleProcessSample} disabled={processing} fullWidth>
              <Icon name="file-text" className="w-4 h-4" />
              Probar con ejemplo
            </Button>
            <Button variant="outline" onClick={handleDownloadTemplate} fullWidth>
              <Icon name="download" className="w-4 h-4" />
              Descargar plantilla
            </Button>
          </div>
          
          <details className="group" open>
            <summary className="cursor-pointer text-sm text-primary-600 hover:text-primary-800 font-medium flex items-center gap-1">
              <Icon name="chevron-down" className="w-4 h-4 transition-transform group-open:rotate-180" />
              Formato del CSV (columnas requeridas y ejemplo)
            </summary>
            <div className="mt-3 p-4 bg-gray-50 rounded-lg text-sm space-y-3">
              <pre className="text-gray-700 font-mono whitespace-pre-wrap overflow-x-auto bg-white p-3 rounded border border-gray-200">{SAMPLE_CSV_CONTENT}</pre>
              <ul className="space-y-1 text-gray-600">
                <li>• <strong>consumo_kwh:</strong> Número mayor que 0 (ej. 350)</li>
                <li>• <strong>uso_horario_pico:</strong> true/false, sí/no, 1/0</li>
                <li>• <strong>cantidad_equipos:</strong> Entero &gt;= 0 (ej. 8)</li>
                <li>• <strong>tipo_inmueble:</strong> Casa, Departamento, PH o Local comercial</li>
                <li>• <strong>horas_alto_consumo:</strong> Número entre 0 y 24 (ej. 6)</li>
              </ul>
            </div>
          </details>
        </CardContent>
      </Card>
      
      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="bar-chart-2" className="w-5 h-5" />
              Resultados
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-primary-50 rounded-lg p-4">
                <p className="text-sm text-primary-700">Correctos</p>
                <p className="text-3xl font-bold text-primary-800">{result.success.length}</p>
              </div>
              <div className="bg-danger-50 rounded-lg p-4">
                <p className="text-sm text-danger-700">Errores</p>
                <p className="text-3xl font-bold text-danger-800">{result.errors.length}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-700">Total filas</p>
                <p className="text-3xl font-bold text-gray-800">{result.success.length + result.errors.length}</p>
              </div>
            </div>
            
            {result.success.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-gray-900">Análisis procesados correctamente</h4>
                  <div className="flex gap-3 text-sm font-medium">
                    <Link to="/historial" className="text-primary-600 hover:text-primary-800">
                      Ver en Historial →
                    </Link>
                    <Link to="/dashboard" className="text-primary-600 hover:text-primary-800">
                      Ver en Dashboard →
                    </Link>
                  </div>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {result.success.map((analysis, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-500">#{index + 1}</span>
                        <Badge variant={analysis.categoria === 'Eficiente' ? 'success' : analysis.categoria === 'Moderado' ? 'warning' : 'danger'}>
                          {analysis.categoria}
                        </Badge>
                        <span className="text-sm text-gray-600">{analysis.consumo_kwh} kWh</span>
                        <span className="text-sm font-medium text-gray-900">{formatCurrency(analysis.costo_estimado_mensual)}</span>
                      </div>
                      <Link
                        to="/resultados"
                        state={{ analysis }}
                        className="text-sm font-medium text-primary-600 hover:text-primary-800"
                      >
                        Ver detalle
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {result.errors.length > 0 && (
              <div className="border-t border-gray-200 pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900">Errores de validación</h4>
                  <Button variant="outline" size="sm" onClick={handleDownloadErrors}>
                    <Icon name="download" className="w-4 h-4" />
                    Exportar errores
                  </Button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {result.errors.map((error, index) => (
                    <div key={index} className="p-3 bg-danger-50 border border-danger-200 rounded-lg">
                      <p className="text-sm font-medium text-danger-800">Fila {error.row}</p>
                      <p className="text-sm text-danger-700 mt-1">{error.error}</p>
                      <p className="text-xs text-danger-600 mt-1 font-mono">
                        {JSON.stringify(error.data)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}