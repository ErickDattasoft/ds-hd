import type { Request, Response } from 'express';
import type { NotasPersonalesService, PersonaNotas } from '../../../../application/notas/NotasPersonalesService.js';
import { COLORES_NOTA, DIAS_PAPELERA_NOTAS, type NotaPersonal } from '../../../../core/entities/NotaPersonal.js';
import { ZONA_MEXICO } from '../../../../core/entities/value-objects/horaMexico.js';
import type { IClock } from '../../../../core/ports/services/IClock.js';
import type { IUsuarioRepository } from '../../../../core/ports/repositories/IUsuarioRepository.js';
import { textoResumenSticky } from '../../../../application/notas/NotasPersonalesService.js';
import type { ConectorStickyService } from '../../../../application/notas/ConectorStickyService.js';
import { instaladorStickyZip } from '../../../../application/notas/instaladorSticky.js';
import { DomainError } from '../../../../core/errors/DomainError.js';
import { invalidarCacheUsuario } from '../../middlewares/sessionAuth.js';

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** «AAAA-MM-DD» de hoy en México. */
export function hoyMexico(ahora: Date): string {
  return ahora.toLocaleDateString('en-CA', { timeZone: ZONA_MEXICO });
}

/** «22/12/2026 3:16 p.m.»: fecha y hora (12 horas) en hora de México. */
export function cuandoNota(d: Date): string {
  const fecha = d.toLocaleDateString('es-MX', { timeZone: ZONA_MEXICO, day: '2-digit', month: '2-digit', year: 'numeric' });
  const hora = d.toLocaleTimeString('es-MX', { timeZone: ZONA_MEXICO, hour: 'numeric', minute: '2-digit', hour12: true });
  return `${fecha} ${hora}`;
}

/** «27 nov» a partir de «2026-11-27». */
export function diaCorto(dia: string): string {
  return new Date(`${dia}T12:00:00Z`).toLocaleDateString('es-MX', { timeZone: 'UTC', day: 'numeric', month: 'short' });
}

/** «22/12/2026 10:35 a.m.» en hora de México. */
const fechaHora = (d: Date): string =>
  d.toLocaleString('es-MX', { timeZone: ZONA_MEXICO, day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });

/** Los archivos que manda la página o el conector: `{ archivos: [{ nombre, base64 }] }`. */
function archivosDe(body: unknown): Uint8Array[] {
  const lista = (body as { archivos?: unknown } | null)?.archivos;
  if (!Array.isArray(lista)) return [];
  const out: Uint8Array[] = [];
  for (const a of lista as { base64?: unknown }[]) {
    if (typeof a?.base64 !== 'string') continue;
    const b = new Uint8Array(Buffer.from(a.base64, 'base64'));
    if (b.length) out.push(b);
  }
  return out;
}

/** Código HTTP y texto de un error (los de negocio traen el suyo). */
const errorHttp = (err: unknown, porDefecto: string): { status: number; detalle: string } =>
  err instanceof DomainError
    ? { status: err.httpStatus, detalle: err.message }
    : { status: 500, detalle: porDefecto };

/** Valor booleano que llega del JSON o de un formulario. */
const booleano = (v: unknown): boolean | undefined =>
  v === true || v === 'true' || v === '1' || v === 'on' ? true : v === false || v === 'false' || v === '0' ? false : undefined;

/** 🗒️ Notas personales tipo Sticky Notes. */
export class NotasController {
  constructor(
    private readonly notas: NotasPersonalesService,
    private readonly clock: IClock,
    private readonly conector?: ConectorStickyService,
    private readonly usuarios?: IUsuarioRepository,
    private readonly baseUrl = '',
  ) {}

  private persona(req: Request): PersonaNotas {
    return { uid: req.user!.uid, nombre: req.user!.nombre };
  }

  private vm(n: NotaPersonal) {
    const ahora = this.clock.now();
    const hoy = hoyMexico(ahora);
    const quedanDias = n.eliminadaEn
      ? Math.max(0, DIAS_PAPELERA_NOTAS - Math.floor((ahora.getTime() - n.eliminadaEn.getTime()) / 86_400_000))
      : null;
    return {
      id: n.id,
      texto: n.texto,
      color: n.color,
      cuando: cuandoNota(n.creadaEn),
      modificada: cuandoNota(n.actualizadaEn),
      fijada: n.fijada,
      oculta: n.oculta,
      personal: n.personal === true,
      recordarEn: n.recordarEn ?? '',
      recordatorio: n.recordarEn
        ? {
            texto: n.recordarEn === hoy ? 'Hoy' : diaCorto(n.recordarEn),
            estado: n.recordarEn < hoy ? 'vencido' : n.recordarEn === hoy ? 'hoy' : 'futuro',
          }
        : null,
      tickets: n.tickets,
      sticky: !!n.sticky,
      creada: cuandoNota(n.creadaEn),
      imagenes: n.imagenes.map((i) => ({ id: i.id, nombre: i.nombre, url: `/app/notas/imagenes/${encodeURIComponent(i.id)}` })),
      quedanDias,
    };
  }

  vista = async (req: Request, res: Response): Promise<void> => {
    const [t, usuario] = await Promise.all([
      this.notas.listarTodo(req.user!.uid),
      this.usuarios ? this.usuarios.findByUid(req.user!.uid).catch(() => null) : Promise.resolve(null),
    ]);
    const c = usuario?.conectorSticky;
    res.render('pages/backoffice/notas', {
      sticky: {
        disponible: !!this.conector,
        desde: usuario?.stickyDesde ?? '',
        conector: c
          ? {
              creado: fechaHora(c.creadoEn),
              ultimaSync: c.ultimaSync ? fechaHora(c.ultimaSync) : null,
              ultimaSyncIso: c.ultimaSync ? c.ultimaSync.toISOString() : '',
              ultimoResumen: c.ultimoResumen,
              conError: !!c.ultimoResumen?.startsWith('⚠️'),
              // Si lleva más de 1 hora sin mandar nada con la PC prendida, algo falla (o la PC está apagada).
              hace: c.ultimaSync ? Math.round((this.clock.now().getTime() - c.ultimaSync.getTime()) / 60_000) : null,
            }
          : null,
      },
      titulo: 'Mis notas',
      notas: t.activas.map((n) => this.vm(n)),
      conTicket: t.conTicket.map((n) => this.vm(n)),
      papelera: t.papelera.map((n) => this.vm(n)),
      diasPapelera: DIAS_PAPELERA_NOTAS,
      activadas: req.query.activadas === '1',
      conectorQuitado: req.query.conector === 'quitado',
      colores: COLORES_NOTA,
    });
  };

  /** Crea o actualiza una nota (la página guarda sola mientras escribes). JSON. */
  guardarPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    try {
      const fijada = booleano(b.fijada);
      const oculta = booleano(b.oculta);
      const personal = booleano(b.personal);
      const nota = await this.notas.guardar(this.persona(req), {
        ...(str(b.id) ? { id: str(b.id) } : {}),
        ...(typeof b.texto === 'string' ? { texto: b.texto } : {}),
        ...(str(b.color) ? { color: str(b.color) } : {}),
        ...(fijada !== undefined ? { fijada } : {}),
        ...(oculta !== undefined ? { oculta } : {}),
        ...(personal !== undefined ? { personal } : {}),
        ...(b.recordarEn !== undefined ? { recordarEn: str(b.recordarEn) || null } : {}),
      });
      res.json({ ok: true, nota: this.vm(nota) });
    } catch (err) {
      res.status(422).json({ ok: false, detalle: err instanceof Error ? err.message : 'No se pudo guardar' });
    }
  };

  /** Manda la nota a la papelera. JSON. */
  eliminarPost = async (req: Request, res: Response): Promise<void> => {
    await this.notas.eliminar(this.persona(req), str(req.params.id));
    res.json({ ok: true });
  };

  /** Saca la nota de la papelera. JSON. */
  restaurarPost = async (req: Request, res: Response): Promise<void> => {
    try {
      const nota = await this.notas.restaurar(this.persona(req), str(req.params.id));
      res.json({ ok: true, nota: this.vm(nota) });
    } catch (err) {
      res.status(404).json({ ok: false, detalle: err instanceof Error ? err.message : 'No se pudo restaurar' });
    }
  };

  /** 🖼 Sube una imagen a la nota (la página ya la comprimió). JSON. */
  imagenPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    try {
      const img = await this.notas.agregarImagen(this.persona(req), str(req.params.id), {
        nombre: str(b.nombre),
        contentType: str(b.contentType),
        base64: str(b.base64),
      });
      res.json({ ok: true, imagen: { ...img, url: `/app/notas/imagenes/${encodeURIComponent(img.id)}` } });
    } catch (err) {
      res.status(422).json({ ok: false, detalle: err instanceof Error ? err.message : 'No se pudo subir la imagen' });
    }
  };

  /** Quita una imagen de la nota. JSON. */
  quitarImagenPost = async (req: Request, res: Response): Promise<void> => {
    await this.notas.quitarImagen(this.persona(req), str(req.params.id), str(req.params.imgId));
    res.json({ ok: true });
  };

  /** La imagen (solo a su dueño). No cambia nunca: el navegador la guarda y no la vuelve a pedir. */
  imagenGet = async (req: Request, res: Response): Promise<void> => {
    try {
      const img = await this.notas.imagen(req.user!.uid, str(req.params.imgId));
      const base64 = img.data.slice(img.data.indexOf(',') + 1);
      res.setHeader('Content-Type', img.contentType);
      res.setHeader('Content-Disposition', `inline; filename="${img.nombre.replace(/"/g, '')}"`);
      res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      res.send(Buffer.from(base64, 'base64'));
    } catch {
      res.status(404).send('No existe');
    }
  };

  /** Borra la nota para siempre (solo si ya estaba en la papelera). JSON. */
  borrarDefinitivoPost = async (req: Request, res: Response): Promise<void> => {
    await this.notas.borrarDefinitivo(this.persona(req), str(req.params.id));
    res.json({ ok: true });
  };

  /** 🗑️ Vacía la papelera de notas. JSON. */
  vaciarPapeleraPost = async (req: Request, res: Response): Promise<void> => {
    const borradas = await this.notas.vaciarPapelera(this.persona(req));
    res.json({ ok: true, borradas });
  };

  /** 📥 Importar a mano los archivos `notes.sdk_*.db` de Sticky Notes. JSON. */
  stickyImportarPost = async (req: Request, res: Response): Promise<void> => {
    try {
      const r = await this.conector!.importar(req.user!.uid, archivosDe(req.body));
      res.json({ ok: true, resumen: r, texto: textoResumenSticky(r) });
    } catch (err) {
      const e = errorHttp(err, 'No se pudieron leer las notas');
      res.status(e.status).json({ ok: false, detalle: e.detalle });
    }
  };

  /** «Traer desde»: fecha a partir de la cual se traen notas de Sticky Notes. */
  stickyDesdePost = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.conector!.fijarDesde(req.user!.uid, str((req.body ?? {}).desde) || null);
      res.json({ ok: true });
    } catch (err) {
      const e = errorHttp(err, 'No se pudo guardar');
      res.status(e.status).json({ ok: false, detalle: e.detalle });
    }
  };

  /** 🔄 Cuándo mandó notas el conector por última vez (la página espera a que cambie tras «Traer ahora»). JSON. */
  stickyEstadoGet = async (req: Request, res: Response): Promise<void> => {
    const u = this.usuarios ? await this.usuarios.findByUid(req.user!.uid).catch(() => null) : null;
    const c = u?.conectorSticky;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, ultimaSync: c?.ultimaSync ? c.ultimaSync.toISOString() : null, resumen: c?.ultimoResumen ?? null });
  };

  /** 🔌 Descarga el conector para Windows con una clave NUEVA (la anterior deja de servir). */
  conectorDescargaPost = async (req: Request, res: Response): Promise<void> => {
    const clave = await this.conector!.generarClave(req.user!.uid);
    const base = (this.baseUrl || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="conector-sticky-notes.zip"');
    res.setHeader('Cache-Control', 'no-store');
    res.send(Buffer.from(instaladorStickyZip({ url: `${base}/webhooks/sticky-notes`, clave })));
  };

  /** Quita el conector (su clave deja de servir). */
  conectorQuitarPost = async (req: Request, res: Response): Promise<void> => {
    await this.conector!.quitarConector(req.user!.uid);
    res.redirect('/app/notas?conector=quitado#sticky');
  };

  /** Prende/apaga 🗒️ Mis notas desde Mi perfil. */
  activarPost = async (req: Request, res: Response): Promise<void> => {
    const activar = booleano((req.body ?? {}).usarNotas) === true;
    await this.conector!.activarNotas(req.user!.uid, activar);
    invalidarCacheUsuario(req.user!.uid);
    res.redirect(activar ? '/app/notas?activadas=1' : '/app/mi-perfil?notas=apagadas#notas');
  };

  /**
   * 🔌 Lo que manda el conector de la PC (sin sesión: se identifica con su clave en
   * `Authorization: Bearer …`). JSON.
   */
  conectorApiPost = async (req: Request, res: Response): Promise<void> => {
    const clave = /^Bearer\s+(.+)$/i.exec(req.get('authorization') ?? '')?.[1]?.trim() ?? '';
    try {
      const r = await this.conector!.recibirDelConector(clave, archivosDe(req.body));
      res.json({ ok: true, resumen: textoResumenSticky(r), detalle: r });
    } catch (err) {
      const e = errorHttp(err, 'No se pudieron leer las notas');
      res.status(e.status).json({ ok: false, detalle: e.detalle });
    }
  };
}
