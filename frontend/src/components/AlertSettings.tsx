import { useState } from 'react';
import { cn } from '../utils/helpers';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Icon } from '../components/ui/Icon';
import { useAlertThreshold } from '../hooks/useAlertThreshold';
import { ALERT_DEFAULT_THRESHOLD } from '../constants';

export function AlertSettings() {
  const { threshold, isEnabled, setThreshold, toggleEnabled } = useAlertThreshold();
  const [localThreshold, setLocalThreshold] = useState(threshold);
  
  const handleSave = () => {
    setThreshold(localThreshold);
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon name="alert-triangle" className="w-5 h-5 text-amber-600" />
          Alerta de alto consumo
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-gray-900">Activar alertas</p>
            <p className="text-sm text-gray-500">Recibe avisos cuando el consumo supere el umbral</p>
          </div>
          <button
            role="switch"
            aria-checked={isEnabled}
            onClick={toggleEnabled}
            className={cn(
              'relative w-12 h-6 rounded-full transition-colors',
              isEnabled ? 'bg-primary-600' : 'bg-gray-300'
            )}
            aria-label={isEnabled ? 'Desactivar alertas' : 'Activar alertas'}
          >
            <span
              className={cn(
                'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform',
                isEnabled ? 'translate-x-6' : 'translate-x-0.5'
              )}
            />
          </button>
        </div>
        
        {isEnabled && (
          <div className="space-y-4">
            <Input
              label="Umbral de alerta (kWh/mes)"
              type="number"
              step="1"
              min="1"
              max="10000"
              value={localThreshold}
              onChange={e => setLocalThreshold(Number(e.target.value) || 0)}
              help={threshold > 0 ? `Se alertará cuando el consumo supere ${threshold} kWh` : 'Introduce un valor para activar'}
              fullWidth
            />
            
            <div className="flex items-center gap-3">
              <Button variant={localThreshold === threshold ? 'secondary' : 'primary'} onClick={handleSave} disabled={localThreshold === threshold}>
                <Icon name={localThreshold === threshold ? 'check-circle' : 'download'} className="w-4 h-4" />
                {localThreshold === threshold ? 'Guardado' : 'Guardar cambios'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => { setLocalThreshold(ALERT_DEFAULT_THRESHOLD); setThreshold(ALERT_DEFAULT_THRESHOLD); }}>
                Restablecer ({ALERT_DEFAULT_THRESHOLD} kWh)
              </Button>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600">
                <strong>Cómo funciona:</strong> Cada vez que se guarde un análisis (manual o CSV), 
                se comprobará si el consumo supera los <strong>{threshold} kWh</strong>. 
                Si es así, se mostrará una alerta en el Dashboard.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}