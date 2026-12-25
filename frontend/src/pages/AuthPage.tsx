import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { api, USE_MOCKS } from '../services/api';
import { getSessionToken, setSessionToken } from '../services/session';
import type { AnalysisDraft } from '../types';

export function AuthPage() {
  const [register, setRegister] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [alreadySignedIn] = useState(() => Boolean(getSessionToken()));
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { from?: string; draft?: AnalysisDraft } | null;
  const draft = state?.draft;
  const destination = state?.from ?? '/analisis';

  if (USE_MOCKS || alreadySignedIn) {
    return draft
      ? <Navigate to="/resultados" replace state={{ draft }} />
      : <Navigate to={destination} replace />;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const credentials = {
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
    };
    try {
      const result = register
        ? await api.register({ ...credentials, nombre: String(form.get('nombre')).trim() })
        : await api.login(credentials);
      setSessionToken(result.access_token);
      if (draft) {
        try {
          const saved = await api.analyze(draft.input);
          navigate(`/resultados/${saved.id}`, { replace: true });
        } catch (failure) {
          navigate('/resultados', {
            replace: true,
            state: { draft, saveError: failure instanceof Error ? failure.message : 'No se pudo guardar el análisis.' },
          });
        }
      } else {
        navigate(destination, { replace: true });
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo iniciar sesión.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="max-w-md mx-auto">
      <CardContent>
        <h1 className="text-2xl font-bold text-gray-900 mb-5">
          {register ? 'Crear cuenta' : 'Iniciar sesión'}
        </h1>
        {draft && <p className="text-sm text-gray-600 mb-4">Entra o crea una cuenta para guardar tu análisis.</p>}
        <form onSubmit={submit} className="space-y-4">
          {register && (
            <Input id="nombre" name="nombre" label="Nombre" autoComplete="name" required maxLength={100} />
          )}
          <Input id="email" name="email" label="Correo electrónico" type="email" autoComplete="email" required maxLength={150} />
          <Input id="password" name="password" label="Contraseña" type="password"
            autoComplete={register ? 'new-password' : 'current-password'} required
            minLength={register ? 8 : undefined} maxLength={72} />
          {error && <p role="alert" className="text-sm text-danger-600">{error}</p>}
          <Button type="submit" disabled={pending} className="w-full">
            {register ? 'Registrarme' : 'Entrar'}
          </Button>
          <Button type="button" variant="outline" className="w-full" disabled={pending} onClick={() => {
            setRegister(!register);
            setError('');
          }}>
            {register ? 'Ya tengo cuenta' : 'Crear una cuenta'}
          </Button>
        </form>
        {draft && !pending && (
          <Link to="/resultados" state={{ draft }} replace
            className="block mt-4 text-sm font-medium text-primary-700">
            Volver al resultado
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
