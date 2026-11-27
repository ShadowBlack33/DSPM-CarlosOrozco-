import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import type { Recorrido } from '../types';

/**
 * Los recorridos se guardan en un archivo JSON por día:
 *   recorridos/2026-11-27.json → [Recorrido, Recorrido, …]
 * Las fotos (con marca de agua) se guardan aparte como JPG:
 *   fotos/<id>.jpg
 * En Android usa el almacenamiento de la app; en el navegador, IndexedDB.
 */
const DIR = Directory.Data;
const CARPETA = 'recorridos';

async function asegurarCarpeta(path: string) {
  try {
    await Filesystem.mkdir({ path, directory: DIR, recursive: true });
  } catch {
    /* ya existe */
  }
}

export async function leerDia(dia: string): Promise<Recorrido[]> {
  try {
    const { data } = await Filesystem.readFile({ path: `${CARPETA}/${dia}.json`, directory: DIR, encoding: Encoding.UTF8 });
    return JSON.parse(data as string);
  } catch {
    return [];
  }
}

export async function guardarRecorrido(r: Recorrido) {
  await asegurarCarpeta(CARPETA);
  const delDia = await leerDia(r.dia);
  const sinEste = delDia.filter((x) => x.id !== r.id);
  await Filesystem.writeFile({
    path: `${CARPETA}/${r.dia}.json`,
    directory: DIR,
    encoding: Encoding.UTF8,
    data: JSON.stringify([...sinEste, r], null, 2),
  });
}

export async function borrarRecorrido(r: Recorrido) {
  const restantes = (await leerDia(r.dia)).filter((x) => x.id !== r.id);
  for (const f of r.fotos) {
    await Filesystem.deleteFile({ path: f.archivo, directory: DIR }).catch(() => {});
  }
  if (restantes.length) {
    await Filesystem.writeFile({
      path: `${CARPETA}/${r.dia}.json`,
      directory: DIR,
      encoding: Encoding.UTF8,
      data: JSON.stringify(restantes, null, 2),
    });
  } else {
    await Filesystem.deleteFile({ path: `${CARPETA}/${r.dia}.json`, directory: DIR }).catch(() => {});
  }
}

/** Días que tienen archivo JSON, del más reciente al más antiguo */
export async function diasGuardados(): Promise<string[]> {
  try {
    const { files } = await Filesystem.readdir({ path: CARPETA, directory: DIR });
    return files
      .map((f) => f.name.replace(/\.json$/, ''))
      .filter((n) => /^\d{4}-\d{2}-\d{2}$/.test(n))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

export async function guardarFoto(nombre: string, base64: string) {
  await asegurarCarpeta('fotos');
  const path = `fotos/${nombre}.jpg`;
  await Filesystem.writeFile({ path, directory: DIR, data: base64 });
  return path;
}

export async function leerFoto(path: string) {
  const { data } = await Filesystem.readFile({ path, directory: DIR });
  return typeof data === 'string' ? `data:image/jpeg;base64,${data}` : URL.createObjectURL(data);
}
