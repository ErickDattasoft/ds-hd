import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { IUsuarioRepository } from '../../core/ports/repositories/IUsuarioRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { Usuario } from '../../core/entities/Usuario.js';
import { NotFoundError, UnauthorizedError, ValidationError } from '../../core/errors/DomainError.js';
import { textoResumenSticky, type NotasPersonalesService, type ResumenSticky } from './NotasPersonalesService.js';
import { juntarWalSticky, leerNotasSticky, type NotaSticky } from './stickyNotes.js';
import { SqliteInvalidoError } from './lectorSqlite.js';

/**
 * Máximo de archivos y de bytes por envío: las bases de Sticky Notes pesan ~500 KB y cada una
 * puede venir con su `-wal` (hasta ~4 MB).
 */
export const MAX_ARCHIVOS_STICKY = 20;
export const MAX_BYTES_STICKY = 10 * 1024 * 1024; // en base64 (+33 %) cabe en el límite de 15 MB del JSON

const sha256 = (texto: string): string => createHash('sha256').update(texto).digest('hex');

/**
 * 🗒️ Mis notas por persona: prenderlas/apagarlas, y traer las de Sticky Notes de Windows con el
 * 🔌 conector (un programita en la PC que manda el archivo de notas) o 📥 subiendo el archivo.
 */
export class ConectorStickyService {
  constructor(
    private readonly usuarios: IUsuarioRepository,
    private readonly notas: NotasPersonalesService,
    private readonly clock: IClock,
  ) {}

  private async usuario(uid: string): Promise<Usuario> {
    const u = await this.usuarios.findByUid(uid);
    if (!u) throw new NotFoundError('Usuario', uid);
    return u;
  }

  /** Prende o apaga 🗒️ Mis notas para la persona (sus notas no se borran al apagarlas). */
  async activarNotas(uid: string, activar: boolean): Promise<void> {
    const u = await this.usuario(uid);
    if (u.usarNotas === activar) return;
    u.usarNotas = activar;
    u.updatedAt = this.clock.now();
    await this.usuarios.save(u);
  }

  /** «Traer desde»: de Sticky Notes solo se traen las notas cambiadas desde ese día (null = todas). */
  async fijarDesde(uid: string, dia: string | null): Promise<void> {
    if (dia && !/^\d{4}-\d{2}-\d{2}$/.test(dia)) throw new ValidationError('La fecha no es válida', { desde: 'Fecha no válida' });
    const u = await this.usuario(uid);
    u.stickyDesde = dia || null;
    u.updatedAt = this.clock.now();
    await this.usuarios.save(u);
  }

  /**
   * Crea la clave del conector (la anterior deja de servir). Se devuelve UNA vez para ponerla en
   * el programita; aquí solo se guarda su huella.
   */
  async generarClave(uid: string): Promise<string> {
    const u = await this.usuario(uid);
    const clave = `${uid}.${randomBytes(24).toString('hex')}`;
    u.conectorSticky = { hash: sha256(clave), creadoEn: this.clock.now(), ultimaSync: null, ultimoResumen: null };
    u.updatedAt = this.clock.now();
    await this.usuarios.save(u);
    return clave;
  }

  /** Quita el conector: la clave deja de servir. */
  async quitarConector(uid: string): Promise<void> {
    const u = await this.usuario(uid);
    if (!u.conectorSticky) return;
    u.conectorSticky = null;
    u.updatedAt = this.clock.now();
    await this.usuarios.save(u);
  }

  /**
   * Lee los archivos y trae sus notas a las de la persona (con su «Traer desde»).
   * `soloActual` (conector): Windows guarda copias viejas de Sticky Notes (otra cuenta, otra
   * instalación) que siguen en la carpeta; solo cuenta la que Sticky Notes usa hoy, la del cambio
   * más reciente, y lo que ya no está en ella se manda a la papelera.
   */
  private async traer(u: Usuario, archivos: readonly Uint8Array[], soloActual = false): Promise<ResumenSticky> {
    if (!archivos.length) throw new ValidationError('No llegó ningún archivo', { archivo: 'Falta' });
    if (archivos.length > MAX_ARCHIVOS_STICKY) throw new ValidationError(`Máximo ${MAX_ARCHIVOS_STICKY} archivos a la vez`);
    if (archivos.reduce((t, a) => t + a.length, 0) > MAX_BYTES_STICKY) {
      throw new ValidationError(`Los archivos pesan más de ${MAX_BYTES_STICKY / 1024 / 1024} MB`);
    }
    let sticky;
    try {
      if (soloActual) {
        const porArchivo = juntarWalSticky(archivos).map((a) => leerNotasSticky([a]));
        const ultimo = (ns: NotaSticky[]) => Math.max(0, ...ns.map((n) => n.modificadaEn.getTime()));
        sticky = porArchivo.reduce((a, b) => (ultimo(b) > ultimo(a) ? b : a));
      } else sticky = leerNotasSticky(archivos);
    } catch (err) {
      if (err instanceof SqliteInvalidoError) throw new ValidationError(err.message, { archivo: 'No se pudo leer' });
      throw err;
    }
    const desde = u.stickyDesde ? new Date(`${u.stickyDesde}T06:00:00Z`) : null; // 00:00 de México
    return this.notas.sincronizarSticky({ uid: u.uid, nombre: u.nombre }, sticky, desde, { quitarAusentes: soloActual });
  }

  /** 📥 Importar a mano: la persona subió sus archivos `notes.sdk_*.db` desde la página. */
  async importar(uid: string, archivos: readonly Uint8Array[]): Promise<ResumenSticky> {
    return this.traer(await this.usuario(uid), archivos);
  }

  /** La persona dueña de la clave, si la clave es válida y sigue vigente (si no, null). */
  private async duenoDeClave(clave: string): Promise<Usuario | null> {
    const uid = clave.split('.')[0] ?? '';
    if (!uid || clave.length > 200) return null;
    const u = await this.usuarios.findByUid(uid);
    if (!u?.conectorSticky || !u.activo) return null;
    const a = Buffer.from(sha256(clave), 'hex');
    const b = Buffer.from(u.conectorSticky.hash, 'hex');
    return a.length === b.length && timingSafeEqual(a, b) ? u : null;
  }

  /**
   * 🔌 Lo que manda el conector de la PC. Anota la hora y el resultado (también si falla) para
   * que la persona vea en Mis notas si el conector sigue funcionando.
   */
  async recibirDelConector(clave: string, archivos: readonly Uint8Array[]): Promise<ResumenSticky> {
    const u = await this.duenoDeClave(clave);
    if (!u) throw new UnauthorizedError('La clave del conector no es válida (genera una nueva en Mis notas)');
    if (!u.usarNotas) throw new ValidationError('Mis notas está apagado: actívalo en Mi perfil');
    const anotar = async (resumen: string): Promise<void> => {
      // Se relee: `traer` pudo tardar y no hay que pisar otros cambios del usuario.
      const fresco = await this.usuarios.findByUid(u.uid);
      if (!fresco?.conectorSticky || fresco.conectorSticky.hash !== u.conectorSticky!.hash) return;
      fresco.conectorSticky = { ...fresco.conectorSticky, ultimaSync: this.clock.now(), ultimoResumen: resumen.slice(0, 300) };
      await this.usuarios.save(fresco);
    };
    try {
      const r = await this.traer(u, archivos, true);
      await anotar(textoResumenSticky(r));
      return r;
    } catch (err) {
      await anotar(`⚠️ ${err instanceof Error ? err.message : 'Error al leer las notas'}`).catch(() => undefined);
      throw err;
    }
  }
}
