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
      const json = JSON.stringify({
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
      ins.run(n.id, opts.comillasDobladas === false ? json : json.replace(/"/g, '""'));
    }
    db.close();
    return new Uint8Array(readFileSync(archivo));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
