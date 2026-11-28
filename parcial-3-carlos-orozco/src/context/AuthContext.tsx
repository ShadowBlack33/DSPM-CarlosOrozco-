import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';

// Errores de Supabase Auth en español
const traducir = (e: unknown) => {
  const m = String((e as { message?: string })?.message ?? e);
  if (/invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/already registered|already exists/i.test(m)) return 'Ese correo ya tiene cuenta. Ingresa con tu contraseña.';
  if (/email not confirmed/i.test(m)) return 'Confirma tu correo antes de ingresar (revisa tu bandeja).';
  if (/at least 6|password should be/i.test(m)) return 'La contraseña necesita al menos 6 caracteres.';
  if (/invalid.*email|email address .* invalid/i.test(m)) return 'El correo no es válido.';
  if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera un momento.';
  if (/failed to fetch|network|load failed/i.test(m)) return 'Sin conexión. Revisa tu internet.';
  return 'No se pudo completar. Intenta de nuevo.';
};

type Resultado = 'ok' | 'confirmar' | 'error';

interface AuthValue {
  user: User | null;
  isLoading: boolean;
  isPending: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<Resultado>;
  register: (email: string, password: string, nombre: string) => Promise<Resultado>;
  logout: () => Promise<void>;
  actualizarNombre: (nombre: string) => Promise<boolean>;
  clear: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Sesión guardada (misma instalación) + cambios de sesión
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setIsLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const run = async (fn: () => Promise<Resultado>): Promise<Resultado> => {
    setIsPending(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      console.error(e);
      setError(traducir(e));
      return 'error';
    } finally {
      setIsPending(false);
    }
  };

  const login = (email: string, password: string) =>
    run(async () => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return 'ok';
    });

  const register = (email: string, password: string, nombre: string) =>
    run(async () => {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { nombre } } });
      if (error) throw error;
      // Si el proyecto exige confirmar el correo, Supabase no devuelve sesión
      return data.session ? 'ok' : 'confirmar';
    });

  const logout = async () => {
    await supabase.auth.signOut();
  };

  const actualizarNombre = async (nombre: string) => {
    const { data, error } = await supabase.auth.updateUser({ data: { nombre } });
    if (error) return false;
    // onAuthStateChange (USER_UPDATED) también lo actualiza; esto lo hace inmediato
    setSession((s) => (s && data.user ? { ...s, user: data.user } : s));
    return true;
  };

  return (
    <AuthContext.Provider
      value={{ user: session?.user ?? null, isLoading, isPending, error, login, register, logout, actualizarNombre, clear: () => setError(null) }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
};

export const nombreDe = (u: User | null) =>
  (u?.user_metadata?.nombre as string | undefined)?.trim() || u?.email?.split('@')[0] || 'Usuario';
