import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;

/** true si faltan las credenciales en .env (se muestra un aviso en el login) */
export const faltaConfig = !url || !key;

// Una sola instancia del cliente. La sesión queda en localStorage,
// así que al cerrar y abrir la app el usuario sigue logueado.
export const supabase = createClient(url ?? 'https://falta-config.supabase.co', key ?? 'falta-config', {
  auth: { persistSession: true, autoRefreshToken: true },
});
