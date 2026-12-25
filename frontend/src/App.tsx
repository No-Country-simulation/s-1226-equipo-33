import { BrowserRouter, Navigate, Outlet, Routes, Route, useLocation } from 'react-router-dom';
import { ToastProvider } from './hooks/useToast';
import { Layout } from './components/layout/Layout';
import { HomePage } from './pages/HomePage';
import { AnalysisPage } from './pages/AnalysisPage';
import { ResultsPage } from './pages/ResultsPage';
import { HistoryPage } from './pages/HistoryPage';
import { DashboardPage } from './pages/DashboardPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { CSVUploadPage } from './pages/CSVUploadPage';
import { AuthPage } from './pages/AuthPage';
import { USE_MOCKS } from './services/api';
import { useSessionToken } from './services/session';

function RequireSession() {
  const token = useSessionToken();
  const location = useLocation();
  return token || USE_MOCKS
    ? <Outlet />
    : <Navigate to="/sesion" replace state={{ from: location.pathname }} />;
}

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/sesion" element={<AuthPage />} />
            <Route path="/simulador" element={<SimulatorPage />} />
            <Route path="/analisis" element={<AnalysisPage />} />
            <Route path="/resultados" element={<ResultsPage />} />
            <Route element={<RequireSession />}>
              <Route path="/resultados/:id" element={<ResultsPage />} />
              <Route path="/historial" element={<HistoryPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/csv" element={<CSVUploadPage />} />
            </Route>
          </Routes>
        </Layout>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
