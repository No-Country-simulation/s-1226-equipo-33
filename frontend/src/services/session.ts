import { useSyncExternalStore } from 'react';

const SESSION_KEY = 'energiai.access-token';
const listeners = new Set<() => void>();

export function getSessionToken() {
  return sessionStorage.getItem(SESSION_KEY);
}

export function setSessionToken(token: string | null) {
  if (token) sessionStorage.setItem(SESSION_KEY, token);
  else sessionStorage.removeItem(SESSION_KEY);
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useSessionToken() {
  return useSyncExternalStore(subscribe, getSessionToken);
}
