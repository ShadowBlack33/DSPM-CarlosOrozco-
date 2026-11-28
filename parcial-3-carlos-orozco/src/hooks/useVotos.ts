import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Reporte } from '../types';

export type Voto = 'sigue' | 'arreglado';
interface FilaVoto { reporte_id: number; user_id: string; voto: Voto }

export interface EstadoComunidad {
  sigue: number;
  arreglado: number;
  miVoto: Voto | null;
  resuelto: boolean;
}

/** Con 3 confirmaciones de "arreglado" (o si el autor lo marca) el reporte queda resuelto */
export const VOTOS_PARA_RESOLVER = 3;

/** Votos de la comunidad ("Sigue ahí" / "Ya se arregló") en tiempo real */
export function useVotos(userId: string | null, reportes: Reporte[]) {
  const [votos, setVotos] = useState<FilaVoto[]>([]);

  useEffect(() => {
    if (!userId) return setVotos([]);
    supabase.from('votos').select('reporte_id,user_id,voto').then(({ data }) => data && setVotos(data as FilaVoto[]));
    const canal = supabase
      .channel(`votos-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votos' }, (p) => {
        const n = p.new as FilaVoto;
        const o = p.old as Partial<FilaVoto>;
        setVotos((vs) => {
          const sin = vs.filter((v) => !(v.reporte_id === (n?.reporte_id ?? o.reporte_id) && v.user_id === (n?.user_id ?? o.user_id)));
          return p.eventType === 'DELETE' ? sin : [...sin, n];
        });
      })
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [userId]);

  const estados = useMemo(() => {
    const m = new Map<number, EstadoComunidad>();
    for (const r of reportes) m.set(r.id, { sigue: 0, arreglado: 0, miVoto: null, resuelto: false });
    for (const v of votos) {
      const e = m.get(v.reporte_id);
      if (!e) continue;
      e[v.voto]++;
      if (v.user_id === userId) e.miVoto = v.voto;
    }
    for (const r of reportes) {
      const e = m.get(r.id)!;
      const autorArreglo = votos.some((v) => v.reporte_id === r.id && v.user_id === r.user_id && v.voto === 'arreglado');
      e.resuelto = autorArreglo || e.arreglado >= VOTOS_PARA_RESOLVER;
    }
    return m;
  }, [votos, reportes, userId]);

  /** Votar; tocar el mismo voto otra vez lo quita */
  const votar = useCallback(async (reporteId: number, voto: Voto) => {
    if (!userId) return;
    const actual = votos.find((v) => v.reporte_id === reporteId && v.user_id === userId);
    const previo = votos;
    if (actual?.voto === voto) {
      setVotos((vs) => vs.filter((v) => v !== actual));
      const { error } = await supabase.from('votos').delete().eq('reporte_id', reporteId).eq('user_id', userId);
      if (error) { setVotos(previo); throw error; }
    } else {
      setVotos((vs) => [...vs.filter((v) => v !== actual), { reporte_id: reporteId, user_id: userId, voto }]);
      const { error } = await supabase.from('votos').upsert({ reporte_id: reporteId, user_id: userId, voto });
      if (error) { setVotos(previo); throw error; }
    }
  }, [votos, userId]);

  const estadoDe = useCallback(
    (id: number): EstadoComunidad => estados.get(id) ?? { sigue: 0, arreglado: 0, miVoto: null, resuelto: false },
    [estados],
  );

  return { estadoDe, votar };
}
