import type { ColorNota } from '../../core/entities/NotaPersonal.js';
import { aplicarWalSqlite, esWalSqlite, leerTablaSqlite, SqliteInvalidoError } from './lectorSqlite.js';

/** Una nota tal como viene de 🗒️ Sticky Notes de Windows. */
export interface NotaSticky {
  /** Id de Sticky Notes (no cambia aunque edites la nota). */
  id: string;
  texto: string;
  color: ColorNota;
  creadaEn: Date;
  /** Último cambio (texto o color). */
  modificadaEn: Date;
  /** La borraste en Sticky Notes. */
  borrada: boolean;
}

/** Colores de Sticky Notes → colores de Mis notas (el «carbón» no existe aquí: queda gris). */
const COLORES: Record<string, ColorNota> = {
  Yellow: 'amarillo',
  Green: 'verde',
  Pink: 'rosa',
  Purple: 'morado',
  Blue: 'azul',
  Gray: 'gris',
  Charcoal: 'gris',
};

/**
 * Sticky Notes guarda cada nota como JSON con las comillas dobladas (`{""id"":""…""}`); las más
 * viejas, como JSON normal. Null si no se entiende.
 */
function jsonDeValor(v: string): Record<string, unknown> | null {
  const t = v.trim();
  for (const intento of t.startsWith('{""') ? [t.replace(/""/g, '"'), t] : [t, t.replace(/""/g, '"')]) {
    try {
      const d: unknown = JSON.parse(intento);
      if (d && typeof d === 'object' && !Array.isArray(d)) return d as Record<string, unknown>;
    } catch {
      /* se prueba la otra forma */
    }
  }
  return null;
}

/** Fecha de un número de milisegundos (o null si no viene). */
const fechaMs = (v: unknown): Date | null => (typeof v === 'number' && v > 0 ? new Date(v) : null);

/** Texto de la nota: un renglón por párrafo; las viñetas con «• ». */
function textoDe(doc: unknown): string {
  const bloques = (doc as { content?: unknown })?.content;
  if (!Array.isArray(bloques)) return '';
  return bloques
    .map((b: { content?: { text?: unknown }; blockStyle?: { bullet?: unknown } }) => {
      const txt = typeof b?.content?.text === 'string' ? b.content.text : '';
      return b?.blockStyle?.bullet && txt ? `• ${txt}` : txt;
    })
    .join('\n')
    .replace(/\s+$/, '');
}

/** Convierte un renglón de la tabla `notes` en nota (null si no es una nota que interese). */
export function notaStickyDeJson(d: Record<string, unknown>): NotaSticky | null {
  if (typeof d.id !== 'string' || !d.id) return null;
  // Las «tarjetas de bienvenida» que trae Sticky Notes no son tuyas.
  if ((d.metadata as { isTeachingCard?: unknown } | undefined)?.isTeachingCard) return null;
  const texto = textoDe(d.document);
  const creadaEn = fechaMs(d.createdAt) ?? fechaMs(d.documentModifiedAt) ?? fechaMs(d.lastModified) ?? new Date(0);
  const fechas = [fechaMs(d.lastModified), fechaMs(d.documentModifiedAt), creadaEn].filter((x): x is Date => !!x);
  const modificadaEn = new Date(Math.max(...fechas.map((f) => f.getTime())));
  const borrada = d.deleted === true;
  if (!texto.trim() && !borrada) return null;
  return {
    id: d.id,
    texto,
    color: COLORES[String(d.color)] ?? 'amarillo',
    creadaEn,
    modificadaEn,
    borrada,
  };
}

/**
 * Junta cada `-wal` con la base que va justo antes (así los manda el conector): los cambios
 * recientes de Sticky Notes viven en el `-wal`; sin él, las notas nuevas «no existen» y el CRM
 * las mandaba a la papelera. Un `-wal` suelto (sin base antes) se ignora.
 */
export function juntarWalSticky(archivos: readonly Uint8Array[]): Uint8Array[] {
  const out: Uint8Array[] = [];
  for (const a of archivos) {
    if (!esWalSqlite(a)) out.push(a);
    else if (out.length) out[out.length - 1] = aplicarWalSqlite(out[out.length - 1]!, a);
  }
  return out;
}

/**
 * Lee las notas de uno o varios archivos `notes.sdk_*.db` de Sticky Notes. La misma nota puede
 * venir en dos archivos (una por cuenta/copia): se queda la versión más reciente.
 * Lanza {@link SqliteInvalidoError} si un archivo no es de Sticky Notes.
 */
export function leerNotasSticky(archivos: readonly Uint8Array[]): NotaSticky[] {
  const porId = new Map<string, NotaSticky>();
  for (const bytes of juntarWalSticky(archivos)) {
    let filas;
    try {
      filas = leerTablaSqlite(bytes, 'notes');
    } catch (err) {
      if (err instanceof SqliteInvalidoError && /tabla/.test(err.message)) {
        throw new SqliteInvalidoError('Ese archivo no es de Sticky Notes (busca el que se llama notes.sdk_….db)');
      }
      throw err;
    }
    for (const fila of filas) {
      const valor = fila[1];
      if (typeof valor !== 'string') continue;
      const json = jsonDeValor(valor);
      const nota = json ? notaStickyDeJson(json) : null;
      if (!nota) continue;
      const antes = porId.get(nota.id);
      if (!antes || nota.modificadaEn > antes.modificadaEn) porId.set(nota.id, nota);
    }
  }
  return [...porId.values()].sort((a, b) => a.creadaEn.getTime() - b.creadaEn.getTime());
}
