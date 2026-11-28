import { IonContent, IonIcon, IonInput, IonPage, IonSpinner } from '@ionic/react';
import { lockClosedOutline, mailOutline, personOutline } from 'ionicons/icons';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { faltaConfig } from '../lib/supabase';
import Marca from '../components/Marca';

/** Ilustración del hero: un pedazo de campus con tres reportes */
const Ilustracion = () => (
  <svg className="hero__map" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M24 0H0V24" fill="none" stroke="rgba(255,255,255,.06)" />
      </pattern>
    </defs>
    <rect width="360" height="200" fill="url(#g)" />
    <path d="M-10 150 C 60 120, 90 170, 160 130 S 270 60, 380 90" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="14" strokeLinecap="round" />
    <path d="M-10 150 C 60 120, 90 170, 160 130 S 270 60, 380 90" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.5" strokeDasharray="4 7" />
    <ellipse cx="80" cy="62" rx="46" ry="24" fill="rgba(98,176,255,.12)" />
    <rect x="232" y="128" width="60" height="38" rx="6" fill="rgba(255,255,255,.07)" />
    <rect x="300" y="128" width="34" height="38" rx="6" fill="rgba(255,255,255,.05)" />
    <g transform="translate(150 96)"><g className="hero__pin hero__pin--1"><path d="M0 0c-9 0-16 7-16 15.5C-16 27 0 40 0 40s16-13 16-24.5C16 7 9 0 0 0z" fill="#ff9a3c" /><circle cy="15" r="5" fill="#0d1b1e" /></g></g>
    <g transform="translate(262 52)"><g className="hero__pin hero__pin--2"><path d="M0 0c-9 0-16 7-16 15.5C-16 27 0 40 0 40s16-13 16-24.5C16 7 9 0 0 0z" fill="#62b0ff" /><circle cy="15" r="5" fill="#0d1b1e" /></g></g>
    <g transform="translate(72 30)"><g className="hero__pin hero__pin--3"><path d="M0 0c-9 0-16 7-16 15.5C-16 27 0 40 0 40s16-13 16-24.5C16 7 9 0 0 0z" fill="#b392ff" /><circle cy="15" r="5" fill="#0d1b1e" /></g></g>
    <circle cx="208" cy="118" r="18" fill="rgba(200,245,96,.18)" className="hero__yo" />
    <circle cx="208" cy="118" r="6" fill="#c8f560" stroke="#0d1b1e" strokeWidth="3" />
  </svg>
);

export default function Acceso({ modo }: { modo: 'login' | 'registro' }) {
  const { login, register, isPending, error, clear } = useAuth();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [aviso, setAviso] = useState<{ tipo: 'error' | 'ok'; texto: string } | null>(null);
  const esRegistro = modo === 'registro';

  useEffect(() => {
    clear();
    setAviso(null);
  }, [modo]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setAviso(null);
    if (!email.trim() || !password || (esRegistro && !nombre.trim())) return setAviso({ tipo: 'error', texto: 'Completa todos los campos.' });
    if (password.length < 6) return setAviso({ tipo: 'error', texto: 'La contraseña necesita al menos 6 caracteres.' });
    // Con la sesión abierta, PublicRoute lleva al mapa
    const r = esRegistro ? await register(email.trim(), password, nombre.trim()) : await login(email.trim(), password);
    if (r === 'confirmar') setAviso({ tipo: 'ok', texto: 'Cuenta creada. Revisa tu correo para confirmarla y luego ingresa.' });
  };

  const mensaje = aviso ?? (error ? { tipo: 'error' as const, texto: error } : null);

  return (
    <IonPage>
      <IonContent fullscreen className="acceso-bg">
        <div className="acceso">
          <header className="hero">
            <div className="hero__top">
              <Marca>
                <small className="marca__sigla">Guardianes Locales de Áreas Dañadas Y Senderos</small>
              </Marca>
              <span className="marca__tag">Campus UAO</span>
            </div>
            <Ilustracion />
            <h1>
              Si algo en el campus<br />necesita atención, <em>márcalo.</em>
            </h1>
            <p>Senderos bloqueados, zonas inundadas, luminarias dañadas. Cada reporte guarda tu ubicación, el movimiento y el clima del punto.</p>
          </header>

          <section className="tarjeta">
            <nav className="switch" aria-label="Acceso">
              <Link to="/login" replace className={!esRegistro ? 'on' : ''}>Ingresar</Link>
              <Link to="/registro" replace className={esRegistro ? 'on' : ''}>Crear cuenta</Link>
              <span className={`switch__thumb ${esRegistro ? 'der' : ''}`} />
            </nav>

            {faltaConfig && (
              <div className="aviso aviso--error">Faltan VITE_SUPABASE_URL y VITE_SUPABASE_KEY en el archivo .env</div>
            )}

            <form onSubmit={enviar} noValidate>
              {esRegistro && (
                <label className="input">
                  <IonIcon icon={personOutline} />
                  <IonInput aria-label="Nombre" autocomplete="name" placeholder="Tu nombre" value={nombre} onIonInput={(e) => setNombre(e.detail.value ?? '')} />
                </label>
              )}
              <label className="input">
                <IonIcon icon={mailOutline} />
                <IonInput aria-label="Correo" type="email" inputmode="email" autocomplete="email" placeholder="correo@uao.edu.co" value={email} onIonInput={(e) => setEmail(e.detail.value ?? '')} />
              </label>
              <label className="input">
                <IonIcon icon={lockClosedOutline} />
                <IonInput
                  aria-label="Contraseña" type="password" autocomplete={esRegistro ? 'new-password' : 'current-password'}
                  placeholder={esRegistro ? 'Contraseña (mín. 6)' : 'Contraseña'} value={password}
                  onIonInput={(e) => setPassword(e.detail.value ?? '')}
                />
              </label>

              {mensaje && <div className={`aviso aviso--${mensaje.tipo}`} role="alert">{mensaje.texto}</div>}

              <button type="submit" className="btn btn--lima btn--grande" disabled={isPending}>
                {isPending ? <IonSpinner name="dots" /> : esRegistro ? 'Crear cuenta' : 'Ingresar al mapa'}
              </button>
            </form>
          </section>
        </div>
      </IonContent>
    </IonPage>
  );
}
