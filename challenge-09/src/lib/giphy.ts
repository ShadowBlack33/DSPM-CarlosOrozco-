import axios, { AxiosError } from 'axios';

/**
 * Instancia única de Axios para la API de GIPHY.
 * Centraliza la URL base, el timeout y el manejo de errores (una instancia por backend).
 */
export const API_KEY = import.meta.env.VITE_GIPHY_API_KEY as string | undefined;

export const giphy = axios.create({
  baseURL: 'https://api.giphy.com/v1',
  timeout: 10000,
  headers: { Accept: 'application/json' },
});

/** Interceptor de petición: agrega la API key y el idioma a todas las llamadas */
giphy.interceptors.request.use((config) => {
  config.params = { api_key: API_KEY, lang: 'es', ...config.params };
  return config;
});

/** Interceptor de respuesta: convierte cualquier error en un mensaje claro para el usuario */
giphy.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (axios.isCancel(error)) return Promise.reject(error);

    let mensaje = 'No se pudo conectar con GIPHY. Revisa tu conexión.';
    const status = error.response?.status;
    if (error.code === 'ECONNABORTED') mensaje = 'GIPHY tardó demasiado en responder.';
    else if (status === 401 || status === 403) mensaje = 'La API key de GIPHY no es válida. Revisa tu archivo .env.';
    else if (status === 429) mensaje = 'Se alcanzó el límite de búsquedas de GIPHY. Espera un momento.';
    else if (status && status >= 500) mensaje = 'GIPHY tiene problemas en este momento. Intenta más tarde.';

    return Promise.reject(new Error(mensaje));
  },
);
