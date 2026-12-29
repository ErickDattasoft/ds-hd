import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/** Una nota como la guarda Sticky Notes (solo lo que nos importa). */
export interface NotaStickyPrueba {
  id: string;
  parrafos: string[];
  color?: string;
  createdAt?: number;
  lastModified?: number;
  deleted?: boolean;
  teaching?: boolean;
  bullets?: boolean;
}

/** El JSON de una nota como lo guarda Sticky Notes. */
function jsonNota(n: NotaStickyPrueba): string {
  return JSON.stringify({
    id: n.id,
    createdByApp: 'Sticky Notes',
    title: n.parrafos[0] ?? '',
    document: {
      type: 'document',
      content: n.parrafos.map((t, i) => ({
        id: `${n.id}-${i}`,
        key: '',
        type: 'paragraph',
        content: { text: t, inlineStyles: [] },
        blockStyle: { bullet: !!n.bullets, textDirection: 'ltr' },
      })),
    },
    color: n.color ?? 'Yellow',
    deleted: !!n.deleted,
    createdAt: n.createdAt ?? Date.UTC(2026, 11, 1),
    lastModified: n.lastModified ?? n.createdAt ?? Date.UTC(2026, 11, 1),
    documentModifiedAt: n.lastModified ?? n.createdAt ?? Date.UTC(2026, 11, 1),
    media: [],
    ...(n.teaching ? { metadata: { isTeachingCard: true } } : {}),
  });
}

/**
 * Arma un `notes.sdk_*.db` igual al de Sticky Notes (tabla `notes(key, value)` con el JSON con las
 * comillas dobladas) y devuelve sus bytes.
 */
export function stickyDb(notas: NotaStickyPrueba[], opts: { comillasDobladas?: boolean } = {}): Uint8Array {
  const dir = mkdtempSync(join(tmpdir(), 'sticky-'));
  const archivo = join(dir, 'notes.sdk_prueba.db');
  try {
    const db = new DatabaseSync(archivo);
    db.exec('CREATE TABLE user(key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)');
    db.exec('CREATE TABLE notes(key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)');
    db.exec('CREATE TABLE userPreferences(key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)');
    const ins = db.prepare('INSERT INTO notes(key, value) VALUES (?, ?)');
    for (const n of notas) {
      const json = jsonNota(n);
      ins.run(n.id, opts.comillasDobladas === false ? json : json.replace(/"/g, '""'));
    }
    db.close();
    return new Uint8Array(readFileSync(archivo));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Como Sticky Notes de verdad (modo WAL): las notas `enDb` ya pasaron al `.db` y las `soloEnWal`
 * siguen en el `-wal` (SQLite aún no las pasa). Devuelve los bytes de los dos archivos.
 */
export function stickyDbConWal(enDb: NotaStickyPrueba[], soloEnWal: NotaStickyPrueba[]): { db: Uint8Array; wal: Uint8Array } {
  const dir = mkdtempSync(join(tmpdir(), 'sticky-'));
  const archivo = join(dir, 'notes.sdk_prueba.db');
  try {
    const db = new DatabaseSync(archivo);
    db.exec('PRAGMA journal_mode=WAL');
    db.exec('PRAGMA wal_autocheckpoint=0');
    db.exec('CREATE TABLE notes(key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)');
    const ins = db.prepare('INSERT OR REPLACE INTO notes(key, value) VALUES (?, ?)');
    for (const n of enDb) ins.run(n.id, jsonNota(n).replace(/"/g, '""'));
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    for (const n of soloEnWal) ins.run(n.id, jsonNota(n).replace(/"/g, '""'));
    // Se leen con la base abierta: al cerrarla SQLite pasaría el -wal al .db.
    const bytes = { db: new Uint8Array(readFileSync(archivo)), wal: new Uint8Array(readFileSync(`${archivo}-wal`)) };
    db.close();
    return bytes;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
