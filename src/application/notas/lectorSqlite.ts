/**
 * Lector mínimo de archivos SQLite (solo lectura, solo tablas normales con rowid). Sirve para leer
 * la base de 🗒️ Sticky Notes de Windows (`notes.sdk_*.db`) sin librerías: las de SQLite usan
 * WebAssembly o código nativo y no caben en el Worker. Sigue el formato publicado en
 * https://www.sqlite.org/fileformat2.html (páginas b-tree, celdas, desbordes y registros).
 */

/** Un valor de una columna: texto, número, null o bytes. */
export type ValorSqlite = string | number | null | Uint8Array;

/** El archivo no es una base SQLite que se pueda leer (o viene dañado). */
export class SqliteInvalidoError extends Error {}

const ENCABEZADO = 'SQLite format 3\u0000';

interface Lector {
  bytes: Uint8Array;
  vista: DataView;
  tamPagina: number;
  utilizable: number;
  texto: { decode(b: Uint8Array): string };
}

/** Varint de SQLite (1 a 9 bytes, big-endian). */
function varint(b: Uint8Array, pos: number): [number, number] {
  let v = 0;
  for (let i = 0; i < 8; i++) {
    const byte = b[pos + i];
    if (byte === undefined) throw new SqliteInvalidoError('Registro cortado');
    v = v * 128 + (byte & 0x7f);
    if (byte < 0x80) return [v, i + 1];
  }
  const ultimo = b[pos + 8];
  if (ultimo === undefined) throw new SqliteInvalidoError('Registro cortado');
  return [v * 256 + ultimo, 9];
}

/** Revisa el encabezado del archivo y prepara la lectura. */
function abrir(bytes: Uint8Array): Lector {
  if (bytes.length < 512 || String.fromCharCode(...bytes.subarray(0, 16)) !== ENCABEZADO) {
    throw new SqliteInvalidoError('No es un archivo de base de datos SQLite');
  }
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const raw = vista.getUint16(16);
  const tamPagina = raw === 1 ? 65536 : raw;
  if (tamPagina < 512 || (tamPagina & (tamPagina - 1)) !== 0) throw new SqliteInvalidoError('Tamaño de página inválido');
  const codificacion = vista.getUint32(56);
  if (codificacion > 1) throw new SqliteInvalidoError('Solo se leen bases en UTF-8');
  return { bytes, vista, tamPagina, utilizable: tamPagina - (bytes[20] ?? 0), texto: new TextDecoder('utf-8') };
}

/** Inicio (en bytes) de la página `n` (empiezan en 1). */
function inicioPagina(l: Lector, n: number): number {
  const ini = (n - 1) * l.tamPagina;
  if (n < 1 || ini + l.tamPagina > l.bytes.length) throw new SqliteInvalidoError(`Página ${n} fuera del archivo`);
  return ini;
}

/** Contenido completo de una celda de hoja (lo local + las páginas de desborde). */
function contenidoCelda(l: Lector, pos: number, total: number): Uint8Array {
  const U = l.utilizable;
  const X = U - 35;
  if (total <= X) return l.bytes.subarray(pos, pos + total);
  const M = Math.floor(((U - 12) * 32) / 255) - 23;
  const K = M + ((total - M) % (U - 4));
  const local = K <= X ? K : M;
  const out = new Uint8Array(total);
  out.set(l.bytes.subarray(pos, pos + local), 0);
  let hecho = local;
  let sig = l.vista.getUint32(pos + local);
  let vueltas = 0;
  while (hecho < total) {
    if (!sig || ++vueltas > 100_000) throw new SqliteInvalidoError('Desborde cortado');
    const ini = inicioPagina(l, sig);
    const cuanto = Math.min(U - 4, total - hecho);
    out.set(l.bytes.subarray(ini + 4, ini + 4 + cuanto), hecho);
    hecho += cuanto;
    sig = l.vista.getUint32(ini);
  }
  return out;
}

/** Las columnas de un registro. */
function registro(l: Lector, datos: Uint8Array): ValorSqlite[] {
  const [tamEnc, n0] = varint(datos, 0);
  const tipos: number[] = [];
  for (let p = n0; p < tamEnc; ) {
    const [t, n] = varint(datos, p);
    tipos.push(t);
    p += n;
  }
  const vista = new DataView(datos.buffer, datos.byteOffset, datos.byteLength);
  const out: ValorSqlite[] = [];
  let p = tamEnc;
  const entero = (bytes: number): number => {
    let v = 0;
    for (let i = 0; i < bytes; i++) v = v * 256 + datos[p + i]!;
    // Con signo: si el bit alto está prendido, es negativo.
    if (bytes > 0 && datos[p]! & 0x80) v -= 2 ** (8 * bytes);
    return v;
  };
  for (const t of tipos) {
    if (t === 0) out.push(null);
    else if (t >= 1 && t <= 6) {
      const tam = [0, 1, 2, 3, 4, 6, 8][t]!;
      out.push(entero(tam));
      p += tam;
    } else if (t === 7) {
      out.push(vista.getFloat64(p));
      p += 8;
    } else if (t === 8 || t === 9) out.push(t - 8);
    else if (t >= 12) {
      const tam = t % 2 === 0 ? (t - 12) / 2 : (t - 13) / 2;
      const trozo = datos.subarray(p, p + tam);
      out.push(t % 2 === 0 ? trozo.slice() : l.texto.decode(trozo));
      p += tam;
    } else throw new SqliteInvalidoError('Tipo de columna desconocido');
  }
  return out;
}

/** Recorre el b-tree de una tabla y devuelve cada renglón (sin el rowid). */
function renglones(l: Lector, raiz: number): ValorSqlite[][] {
  const out: ValorSqlite[][] = [];
  const pendientes = [raiz];
  const vistas = new Set<number>();
  while (pendientes.length) {
    const n = pendientes.pop()!;
    if (vistas.has(n)) throw new SqliteInvalidoError('Árbol con ciclos');
    vistas.add(n);
    const ini = inicioPagina(l, n);
    const enc = ini + (n === 1 ? 100 : 0);
    const tipo = l.bytes[enc];
    const celdas = l.vista.getUint16(enc + 3);
    if (tipo === 0x05) {
      // Interior: hijos a la izquierda de cada celda + el de más a la derecha.
      const hijos: number[] = [];
      for (let i = 0; i < celdas; i++) hijos.push(l.vista.getUint32(ini + l.vista.getUint16(enc + 12 + i * 2)));
      hijos.push(l.vista.getUint32(enc + 8));
      pendientes.push(...hijos.reverse());
    } else if (tipo === 0x0d) {
      for (let i = 0; i < celdas; i++) {
        let pos = ini + l.vista.getUint16(enc + 8 + i * 2);
        const [total, a] = varint(l.bytes, pos);
        pos += a;
        const [, b] = varint(l.bytes, pos);
        pos += b;
        out.push(registro(l, contenidoCelda(l, pos, total)));
      }
    } else {
      throw new SqliteInvalidoError(`Página ${n} no es de tabla`);
    }
  }
  return out;
}

/**
 * Los renglones de la tabla `tabla` del archivo SQLite, en el orden de sus columnas. Lanza
 * {@link SqliteInvalidoError} si el archivo no es SQLite o la tabla no existe.
 */
export function leerTablaSqlite(bytes: Uint8Array, tabla: string): ValorSqlite[][] {
  const l = abrir(bytes);
  // sqlite_master: type, name, tbl_name, rootpage, sql.
  const maestro = renglones(l, 1).find((r) => r[0] === 'table' && r[1] === tabla);
  if (!maestro || typeof maestro[3] !== 'number') throw new SqliteInvalidoError(`El archivo no tiene la tabla «${tabla}»`);
  return renglones(l, maestro[3]);
}

/** ¿Es un archivo `-wal` de SQLite (bitácora de escritura adelantada)? */
export function esWalSqlite(bytes: Uint8Array): boolean {
  if (bytes.length < 32) return false;
  const magia = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
  return magia === 0x377f0682 || magia === 0x377f0683;
}

/**
 * Aplica el `-wal` sobre la base, como lo hace SQLite al abrirla: los cambios recientes (p. ej.
 * las notas que se acaban de escribir en Sticky Notes) viven en el `-wal` hasta que SQLite los
 * pasa al `.db`. Solo cuentan los marcos con la «sal» del encabezado, sumas válidas y hasta el
 * último marco de confirmación (commit); un `-wal` vacío, viejo o de otra base se ignora.
 */
export function aplicarWalSqlite(db: Uint8Array, wal: Uint8Array): Uint8Array {
  if (!esWalSqlite(wal) || db.length < 100) return db;
  const vw = new DataView(wal.buffer, wal.byteOffset, wal.byteLength);
  const tamPagina = vw.getUint32(8);
  const rawDb = new DataView(db.buffer, db.byteOffset, db.byteLength).getUint16(16);
  if (tamPagina !== (rawDb === 1 ? 65536 : rawDb)) return db;
  const bigEndian = vw.getUint32(0) === 0x377f0683;
  const sal1 = vw.getUint32(16);
  const sal2 = vw.getUint32(20);
  // Suma de verificación de SQLite: pares de enteros de 32 bits, acumulados.
  let s0 = 0;
  let s1 = 0;
  const sumar = (ini: number, fin: number): void => {
    for (let i = ini; i < fin; i += 8) {
      s0 = (s0 + vw.getUint32(i, !bigEndian) + s1) >>> 0;
      s1 = (s1 + vw.getUint32(i + 4, !bigEndian) + s0) >>> 0;
    }
  };
  sumar(0, 24);
  if (s0 !== vw.getUint32(24) || s1 !== vw.getUint32(28)) return db;
  const confirmadas = new Map<number, number>(); // página → inicio de sus datos en el -wal
  const pendientes = new Map<number, number>();
  let paginasDb = 0;
  for (let p = 32; p + 24 + tamPagina <= wal.length; p += 24 + tamPagina) {
    if (vw.getUint32(p + 8) !== sal1 || vw.getUint32(p + 12) !== sal2) break;
    sumar(p, p + 8);
    sumar(p + 24, p + 24 + tamPagina);
    if (s0 !== vw.getUint32(p + 16) || s1 !== vw.getUint32(p + 20)) break;
    const pagina = vw.getUint32(p);
    if (pagina < 1) break;
    pendientes.set(pagina, p + 24);
    const tamTrasCommit = vw.getUint32(p + 4);
    if (tamTrasCommit > 0) {
      for (const [k, v] of pendientes) confirmadas.set(k, v);
      pendientes.clear();
      paginasDb = tamTrasCommit;
    }
  }
  if (!confirmadas.size) return db;
  const out = new Uint8Array(paginasDb * tamPagina);
  out.set(db.subarray(0, Math.min(db.length, out.length)));
  for (const [pagina, ini] of confirmadas) {
    if (pagina <= paginasDb) out.set(wal.subarray(ini, ini + tamPagina), (pagina - 1) * tamPagina);
  }
  return out;
}
