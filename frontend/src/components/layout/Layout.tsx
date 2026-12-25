import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { cn } from '../../utils/helpers';
import { Icon } from '../ui/Icon';
import { Badge } from '../ui/Badge';
import { USE_MOCKS } from '../../services/api';
import { REFERENCE_RATE } from '../../constants';
import { formatCurrency } from '../../utils/helpers';
import { setSessionToken, useSessionToken } from '../../services/session';

const navigation = [
  { path: '/', label: 'Inicio', icon: 'home' },
  { path: '/analisis', label: 'Analizar', icon: 'zap' },
  { path: '/historial', label: 'Historial', icon: 'history' },
  { path: '/dashboard', label: 'Dashboard', icon: 'bar-chart-2' },
  { path: '/simulador', label: 'Simulador', icon: 'calculator' },
  { path: '/csv', label: 'Carga CSV', icon: 'upload' },
];

export function Layout({ children }: { children?: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const token = useSessionToken();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2" aria-label="EnergiAI - Inicio">
                <Icon name="leaf" className="w-8 h-8 text-primary-600" />
                <span className="text-xl font-bold text-gray-900">EnergiAI</span>
              </Link>
              
              <nav className="hidden md:flex items-center gap-1" aria-label="Navegación principal">
                {navigation.map(item => {
                  const isActive = location.pathname === item.path || 
                    (item.path !== '/' && location.pathname.startsWith(item.path));
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={cn(
                        'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary-50 text-primary-700'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                      )}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon name={item.icon as any} className="w-4 h-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
            
            <div className="flex items-center gap-3">
              {USE_MOCKS && (
                <Badge variant="warning" size="sm">
                  Modo demo
                </Badge>
              )}
              {!USE_MOCKS && (token ? (
                <button className="text-sm font-medium text-gray-700 whitespace-nowrap" onClick={() => {
                  setSessionToken(null);
                  navigate('/', { replace: true });
                }}>
                  Cerrar sesión
                </button>
              ) : (
                <Link to="/sesion" className="text-sm font-medium text-primary-700 whitespace-nowrap">
                  Iniciar sesión
                </Link>
              ))}
              <button
                className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
                aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              >
                <Icon name={mobileMenuOpen ? 'x' : 'menu'} className="w-6 h-6" />
              </button>
            </div>
          </div>
          
          {mobileMenuOpen && (
            <div id="mobile-menu" className="md:hidden py-4 border-t border-gray-100 animate-slide-down">
              <nav className="flex flex-col gap-1" aria-label="Navegación móvil">
                {navigation.map(item => {
                  const isActive = location.pathname === item.path || 
                    (item.path !== '/' && location.pathname.startsWith(item.path));
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium',
                        isActive
                          ? 'bg-primary-50 text-primary-700'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                      )}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon name={item.icon as any} className="w-5 h-5" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          )}
        </div>
      </header>
      
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="main-content">
        {children ?? <Outlet />}
      </main>
      
      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-gray-500">
            EnergiAI - Inteligencia para el Consumo Energético &copy; 2026
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Tarifa de referencia: {formatCurrency(REFERENCE_RATE)}/kWh</span>
          </p>
          </div>
      </footer>
    </div>
  );
}
