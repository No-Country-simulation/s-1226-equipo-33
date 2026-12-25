import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { Badge } from '../components/ui/Badge';
import { USE_MOCKS } from '../services/api';
import { useHistory } from '../hooks/useHistory';
import {
  REFERENCE_RATE,
  EFFICIENCY_LEVELS_INFO,
  APPLIANCE_CONSUMPTION_GUIDE,
  CATEGORY_CONFIG,
} from '../constants';
import { formatCurrency } from '../utils/helpers';

export function HomePage() {
  const { history } = useHistory();
  const latestAnalysis = history[0];

  const features = [
    {
      icon: 'zap',
      title: 'Análisis inteligente',
      description: 'Clasifica tu perfil energético (Eficiente, Moderado, Ineficiente) con un modelo basado en tus hábitos de consumo.',
      to: '/analisis',
      cta: 'Ir a Analizar',
    },
    {
      icon: 'leaf',
      title: 'Recomendaciones personalizadas',
      description: 'Recibí consejos prácticos y claros para reducir tu factura según tu tipo de inmueble y equipos.',
      to: '/analisis',
      cta: 'Obtener consejos',
    },
    {
      icon: 'calculator',
      title: 'Estimación de costos',
      description: `Calculá tu costo mensual estimado con la tarifa de referencia (${formatCurrency(REFERENCE_RATE)}/kWh) y simulá ahorros.`,
      to: '/simulador',
      cta: 'Abrir Simulador',
    },
    {
      icon: 'bar-chart-2',
      title: 'Seguimiento temporal',
      description: 'Visualizá la evolución de tu consumo y costos en el tiempo con gráficos interactivos.',
      to: '/dashboard',
      cta: 'Ver Dashboard',
    },
    {
      icon: 'history',
      title: 'Historial completo',
      description: 'Consultá todos tus análisis anteriores, comparalos y detectá tendencias en tu consumo.',
      to: '/historial',
      cta: 'Ver Historial',
    },
    {
      icon: 'upload',
      title: 'Carga masiva (CSV)',
      description: 'Subí múltiples análisis a la vez desde un archivo CSV y revisá los resultados fila a fila.',
      to: '/csv',
      cta: 'Cargar CSV',
    },
  ];

  return (
    <div className="space-y-12">
      <section className="text-center space-y-6" aria-labelledby="hero-title">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 text-primary-700 text-sm font-medium">
          <Icon name="leaf" className="w-4 h-4" />
          <span>MVP para Hackathon - Inteligencia para el Consumo Energético</span>
        </div>
        <h1 id="hero-title" className="text-4xl sm:text-5xl font-bold text-gray-900 tracking-tight">
          Entiende y reduce tu <span className="text-primary-600">consumo energético</span>
        </h1>
        <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto">
          Analiza tu factura de luz, descubre qué hábitos la disparan y recibe recomendaciones
          claras para ahorrar. Diseñado para personas y pequeños establecimientos, sin jerga técnica.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/analisis">
            <Button size="lg" className="w-full sm:w-auto">
              <Icon name="zap" className="w-5 h-5" />
              Analizar mi consumo
            </Button>
          </Link>
          <Link to="/historial">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              <Icon name="history" className="w-5 h-5" />
              Ver historial
            </Button>
          </Link>
        </div>
        {USE_MOCKS && (
          <Badge variant="warning" className="mt-4">
            Modo demostración activo - Datos simulados
          </Badge>
        )}
      </section>

      <section aria-labelledby="features-title" className="space-y-6">
        <h2 id="features-title" className="text-2xl font-bold text-gray-900 text-center">
          Qué puedes hacer con EnergiAI
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Link key={index} to={feature.to} className="group block">
              <Card className="h-full transition-shadow group-hover:shadow-md group-hover:border-primary-300">
                <CardContent className="space-y-4 flex flex-col justify-between h-full">
                  <div className="space-y-4">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary-100 text-primary-600">
                      <Icon name={feature.icon as any} className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-primary-700 transition-colors">
                        {feature.title}
                      </h3>
                      <p className="text-gray-600 mt-1">{feature.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-sm font-medium text-primary-600 pt-2">
                    <span>{feature.cta}</span>
                    <Icon name="arrow-up-right" className="w-4 h-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {latestAnalysis && (
        <section aria-labelledby="activity-title" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 id="activity-title" className="text-2xl font-bold text-gray-900">
              Resumen de tu actividad
            </h2>
            <Link to="/dashboard" className="text-sm font-medium text-primary-600 hover:text-primary-800">
              Ver gráficos completos →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="space-y-1">
                <p className="text-sm text-gray-500">Análisis registrados</p>
                <p className="text-2xl font-bold text-gray-900">{history.length}</p>
                <p className="text-xs text-gray-500">Disponibles en Historial y Dashboard</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-1">
                <p className="text-sm text-gray-500">Último consumo analizado</p>
                <p className="text-2xl font-bold text-gray-900">
                  {latestAnalysis.consumo_kwh.toLocaleString('es-AR')} kWh
                </p>
                <p className="text-xs text-gray-500">Perfil: {latestAnalysis.categoria}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-1">
                <p className="text-sm text-gray-500">Último costo mensual estimado</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(latestAnalysis.costo_estimado_mensual)}
                </p>
                <p className="text-xs text-gray-500">Tarifa base: {formatCurrency(REFERENCE_RATE)}/kWh</p>
              </CardContent>
            </Card>
          </div>
        </section>
      )}

      <section aria-labelledby="levels-title" className="space-y-6">
        <div className="text-center space-y-2">
          <h2 id="levels-title" className="text-2xl font-bold text-gray-900">
            Cómo clasificamos tu perfil energético
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Comparamos tu consumo mensual, horarios y equipamiento con estándares residenciales y comerciales de referencia.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {EFFICIENCY_LEVELS_INFO.map(level => {
            const cfg = CATEGORY_CONFIG[level.categoria];
            return (
              <Card key={level.categoria} className={cfg.bgClass}>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant={cfg.color === 'primary' ? 'success' : cfg.color === 'amber' ? 'warning' : 'danger'}>
                      {level.categoria}
                    </Badge>
                    <span className="text-sm font-semibold text-gray-700">{level.rango}</span>
                  </div>
                  <p className="text-sm text-gray-700">{level.criterio}</p>
                  <p className="text-xs font-medium text-gray-600 pt-1 border-t border-current/10">
                    {level.impacto}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="appliances-title">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="info" className="w-5 h-5 text-primary-600" />
              <span id="appliances-title">Referencia de consumo por artefacto eléctrico</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">
              Valores orientativos de consumo mensual en hogares argentinos para identificar qué equipos impactan más en tu factura:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold text-gray-600">Artefacto</th>
                    <th className="px-4 py-2.5 text-left font-semibold text-gray-600">Uso de referencia</th>
                    <th className="px-4 py-2.5 text-left font-semibold text-gray-600">Consumo estimado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {APPLIANCE_CONSUMPTION_GUIDE.map(item => (
                    <tr key={item.equipo}>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{item.equipo}</td>
                      <td className="px-4 py-2.5 text-gray-600">{item.uso}</td>
                      <td className="px-4 py-2.5 font-medium text-primary-700">{item.kwhMes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="how-title" className="space-y-6">
        <h2 id="how-title" className="text-2xl font-bold text-gray-900 text-center">
          Cómo funciona
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: 1, title: 'Introduce tus datos', description: 'Completa el formulario con tu consumo mensual, tipo de inmueble, equipos y horarios de uso.' },
            { step: 2, title: 'Recibe el análisis', description: 'Nuestra API clasifica tu perfil y calcula el coste estimado con recomendaciones personalizadas.' },
            { step: 3, title: 'Actúa y ahorra', description: 'Aplica las recomendaciones, simula ahorros y haz seguimiento de tu evolución en el dashboard.' },
          ].map(item => (
            <div key={item.step} className="text-center relative">
              <div className="absolute left-1/2 top-0 -translate-x-1/2 w-12 h-12 rounded-full bg-primary-600 text-white flex items-center justify-center text-2xl font-bold">
                {item.step}
              </div>
              <div className="pt-16">
                <h3 className="text-lg font-semibold text-gray-900">{item.title}</h3>
                <p className="text-gray-600 mt-2">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-primary-50 rounded-2xl p-8 sm:p-12 text-center space-y-4" aria-labelledby="cta-title">
        <h2 id="cta-title" className="text-2xl font-bold text-gray-900">
          ¿Listo para empezar?
        </h2>
        <p className="text-gray-600 max-w-xl mx-auto">
          Tarda menos de 2 minutos en completar el formulario y obtener tu primer análisis.
          Sin registro, sin compromiso.
        </p>
        <Link to="/analisis">
          <Button size="lg" className="w-full sm:w-auto">
            <Icon name="zap" className="w-5 h-5" />
            Empezar mi análisis
          </Button>
        </Link>
      </section>
    </div>
  );
}