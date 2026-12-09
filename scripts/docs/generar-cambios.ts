/**
 * Genera `src/infrastructure/content/cambiosGenerados.ts`: la «📝 Bitácora de cambios» que se ve
 * en *Acerca de*, a partir del historial de git desde que el CRM entró a producción.
 *
 * Solo cuenta lo que nota quien usa el CRM: `feat` (nuevo), `fix` (arreglo) y `perf` (más
 * rápido). El texto es el mensaje del commit sin el prefijo `tipo(área):`. Lo corre /desplegar
 * después del commit (y lo agrega al mismo commit), así la bitácora siempre trae el último cambio.
 *
 * Uso: npm run docs:cambios
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DESDE = '2026-10-27'; // corte: el CRM nuevo reemplazó al viejo
const SALIDA = join(process.cwd(), 'src/infrastructure/content/cambiosGenerados.ts');

const TIPOS: Record<string, 'nuevo' | 'arreglo' | 'mejora'> = { feat: 'nuevo', fix: 'arreglo', perf: 'mejora' };

const crudo = execFileSync('git', ['log', `--since=${DESDE}`, '--date=short', '--format=%ad%x1f%s%x1e'], {
  encoding: 'utf8',
});

const cambios = crudo
  .split('\x1e')
  .map((r) => r.trim())
  .filter(Boolean)
  .flatMap((r) => {
    const [fecha = '', asunto = ''] = r.split('\x1f');
    const m = /^(\w+)(?:\(([^)]*)\))?!?:\s*(.+)$/s.exec(asunto.trim());
    if (!m) return [];
    const tipo = TIPOS[m[1]!];
    if (!tipo) return [];
    return [{ fecha, tipo, area: (m[2] ?? '').trim(), texto: m[3]!.trim() }];
  });

const contenido =
  '// Generado automáticamente por `npm run docs:cambios` (historial de git) — no editar a mano.\n' +
  "import type { CambioCRM } from './cambiosTipos.js';\n\n" +
  '/** Cambios del CRM desde que entró a producción, del más reciente al más viejo. */\n' +
  `export const CAMBIOS_CRM: CambioCRM[] = ${JSON.stringify(cambios, null, 2)};\n`;

writeFileSync(SALIDA, contenido);
console.log(`Bitácora de cambios: ${cambios.length} cambios desde ${DESDE}.`);
