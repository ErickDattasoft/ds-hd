import type { DocumentData, Firestore } from 'firebase-admin/firestore';
import { Timestamp } from '../../core/entities/value-objects/Timestamp.js';
import type { DocCrudo } from './CacheColecciones.js';

const COL = 'copias_colecciones';
/** Caracteres por trozo: un documento de Firestore admite 1 MiB y el base64 es 1 byte por letra. */
const TAMANO_TROZO = 900_000;
/** Más trozos que esto no se guardan (sería demasiado para la memoria del Worker). */
const MAX_TROZOS = 20;
const MARCA_FECHA = '__ts';

/** Datos de la copia guardada, sin los documentos (es lo único que se lee para saber si sirve). */
export interface CabeceraCopia {
  version: string;
  trozos: number;
  sello: string;
  completo: string;
  cargadaEn: number;
  desde: number;
}

/** Deja las fechas de Firestore como `{__ts: ms}` para poder guardarlas en JSON. */
function aplanar(v: unknown): unknown {
  if (v instanceof Timestamp) return { [MARCA_FECHA]: v.toMillis() };
  if (Array.isArray(v)) return v.map(aplanar);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, aplanar(x)]));
  }
  return v;
}

function restaurar(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(restaurar);
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (typeof o[MARCA_FECHA] === 'number') return Timestamp.fromMillis(o[MARCA_FECHA]);
    for (const k of Object.keys(o)) o[k] = restaurar(o[k]);
  }
  return v;
}

async function pasarPor(datos: Uint8Array, filtro: CompressionStream | DecompressionStream): Promise<Buffer> {
  const flujo = new Blob([datos as Uint8Array<ArrayBuffer>]).stream().pipeThrough(filtro);
  return Buffer.from(await new Response(flujo).arrayBuffer());
}

/**
 * Copia comprimida de una colección, guardada en Firestore en unos pocos documentos. Una instancia
 * nueva del Worker (tras cada despliegue, o cuando Cloudflare la apaga y la vuelve a prender) la
 * lee en vez de la colección entera: unas cuantas lecturas en lugar de más de mil.
 */
export class CopiaGuardada {
  constructor(private readonly db: Firestore) {}

  private doc(col: string, sufijo = '') {
    return this.db.collection(COL).doc(`${col}${sufijo}`);
  }

  /** La cabecera (1 lectura), o null si no hay copia o no se pudo leer. */
  async cabecera(col: string): Promise<CabeceraCopia | null> {
    const s = await this.doc(col).get();
    return s.exists ? (s.data() as CabeceraCopia) : null;
  }

  /** Los documentos de la copia; null si a algún trozo le falta o es de otra versión. */
  async documentos(col: string, c: CabeceraCopia): Promise<DocCrudo[] | null> {
    const trozos = await Promise.all(
      Array.from({ length: c.trozos }, async (_, i) => (await this.doc(col, `_${i}`).get()).data() as DocumentData | undefined),
    );
    if (trozos.some((t) => t?.version !== c.version)) return null;
    const bytes = Buffer.from(trozos.map((t) => String(t!.data)).join(''), 'base64');
    const json = (await pasarPor(bytes, new DecompressionStream('gzip'))).toString('utf8');
    return (JSON.parse(json) as [string, DocumentData][]).map(([id, data]) => ({ id, data: restaurar(data) as DocumentData }));
  }

  /** Guarda la copia: primero los trozos y al final la cabecera, para que nunca apunte a algo a medias. */
  async guardar(col: string, datos: Omit<CabeceraCopia, 'version' | 'trozos'>, docs: Iterable<DocCrudo>): Promise<void> {
    const json = JSON.stringify([...docs].map((d) => [d.id, aplanar(d.data)]));
    const texto = (await pasarPor(Buffer.from(json, 'utf8'), new CompressionStream('gzip'))).toString('base64');
    const trozos = Math.ceil(texto.length / TAMANO_TROZO);
    if (trozos > MAX_TROZOS) {
      console.warn('Copia de colección demasiado grande para guardarla', col, trozos);
      return;
    }
    const version = crypto.randomUUID();
    await Promise.all(
      Array.from({ length: trozos }, (_, i) =>
        this.doc(col, `_${i}`).set({ version, data: texto.slice(i * TAMANO_TROZO, (i + 1) * TAMANO_TROZO) }),
      ),
    );
    await this.doc(col).set({ ...datos, version, trozos });
  }
}
