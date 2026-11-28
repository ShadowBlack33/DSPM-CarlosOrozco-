import type { ReactNode } from 'react';

/** Logo + nombre. GLADYS = Guardianes Locales de Áreas Dañadas Y Senderos */
export default function Marca({ chica, children }: { chica?: boolean; children?: ReactNode }) {
  return (
    <div className={`marca ${chica ? 'marca--chica' : ''}`}>
      <span className="marca__logo" aria-hidden="true" />
      <div>
        <strong className="marca__nombre">GLADYS</strong>
        {children}
      </div>
    </div>
  );
}
