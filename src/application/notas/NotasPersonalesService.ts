import type { INotaPersonalRepository } from '../../core/ports/repositories/INotaPersonalRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { IIdGenerator } from '../../core/ports/services/IIdGenerator.js';
import {
  DIAS_PAPELERA_NOTAS,
  MAX_IMAGENES_NOTA,
  MAX_NOTAS,
  MAX_TEXTO_NOTA,
  TIPOS_IMAGEN_NOTA,
  esColorNota,
  esDiaRecordatorio,
  validarTamanoNotas,
  validarTextoNota,
  type ColorNota,
  type NotaPersonal,
  type ImagenDeNota,
  type NotaImagen,
  type TicketDeNota,
} from '../../core/entities/NotaPersonal.js';
import { MAX_ADJUNTO_BYTES } from '../../core/entities/AdjuntoTicket.js';
import type { INotaImagenRepository } from '../../core/ports/repositories/INotaImagenRepository.js';
import { NotFoundError, ValidationError } from '../../core/errors/DomainError.js';
import type { BitacoraService } from '../shared/BitacoraService.js';
import type { NotaSticky } from './stickyNotes.js';

/** Quién usa sus notas (las notas son de esa persona). */
export interface PersonaNotas {
  uid: string;
  nombre: string;
}

/** Lo que se puede cambiar de una nota desde la página. */
export interface CambiosNota {
  id?: string;
  texto?: string;
  color?: string;
  fijada?: boolean;
  /** «AAAA-MM-DD» o null para quitar el recordatorio. */
  recordarEn?: string | null;
  /** 🙈 Ocultar / mostrar la nota (no cambia su fecha). */
  oculta?: boolean;
  /** 👤 Personal: no se pasa a ticket (no cambia su fecha). */
  personal?: boolean;
}

/** Las notas de una persona, ya repartidas como se muestran. */
export interface NotasDePersona {
  /** Activas sin ticket: 📌 fijadas primero, luego la última que se tocó. */
  activas: NotaPersonal[];
  /** Activas de las que ya salió algún ticket (🎫), aparte para no capturarlas dos veces. */
  conTicket: NotaPersonal[];
  /** 🗑️ Borradas hace menos de {@link DIAS_PAPELERA_NOTAS} días, la más reciente primero. */
  papelera: NotaPersonal[];
}

/** Qué pasó al traer las notas de 🗒️ Sticky Notes. */
export interface ResumenSticky {
  /** Notas que no estaban y se agregaron. */
  nuevas: number;
  /** Notas que ya estaban y cambiaron en Sticky Notes (texto o color). */
  actualizadas: number;
  /** Borradas en Sticky Notes: aquí se mandaron a la 🗑️ papelera (las que ya tienen ticket no). */
  aPapelera: number;
  /** Ya estaban igual (o las borraste aquí y no se vuelven a traer). */
  sinCambios: number;
  /** Estaban en la papelera por error (siguen en Sticky Notes): regresaron. */
  recuperadas?: number;
  /** Más viejas que la fecha «Traer desde» que elegiste. */
  anteriores: number;
  /** No cupieron: ya tienes el máximo de notas. */
  sinEspacio: number;
}

/** El resumen en una frase («3 nuevas, 1 actualizada»). */
export function textoResumenSticky(r: ResumenSticky): string {
  const partes = [
    r.nuevas && `${r.nuevas} nueva${r.nuevas === 1 ? '' : 's'}`,
    r.actualizadas && `${r.actualizadas} actualizada${r.actualizadas === 1 ? '' : 's'}`,
    r.aPapelera && `${r.aPapelera} a la papelera`,
    r.recuperadas && `${r.recuperadas} regresaron de la papelera`,
    r.sinEspacio && `${r.sinEspacio} no cupieron (máximo ${MAX_NOTAS} notas)`,
  ].filter(Boolean);
  return partes.length ? partes.join(', ') : 'sin cambios';
}

/** El texto de la nota sin espacios de más (para reconocer copias). */
const claveTexto = (n: NotaPersonal): string => n.texto.trim().replace(/\s+/g, ' ');

const porFijadaYFecha = (a: NotaPersonal, b: NotaPersonal): number =>
  Number(b.fijada) - Number(a.fijada) || b.actualizadaEn.getTime() - a.actualizadaEn.getTime();

/** Deja solo la marca de una nota de Sticky Notes borrada aquí (sin texto ni imágenes). */
const descartar = (n: NotaPersonal): NotaPersonal => ({ ...n, texto: '', imagenes: [], fijada: false, recordarEn: null, descartada: true, oculta: false });

/** Notas personales tipo Sticky Notes (cada quien ve solo las suyas). */
export class NotasPersonalesService {
  constructor(
    private readonly repo: INotaPersonalRepository,
    private readonly ids: IIdGenerator,
    private readonly clock: IClock,
    private readonly bitacora?: BitacoraService,
    private readonly imagenes?: INotaImagenRepository,
  ) {}

  /** Deja rastro en la bitácora SIN el texto de la nota (las notas son privadas). */
  private async anotar(persona: PersonaNotas, accion: string, id: string, resumen: string): Promise<void> {
    await this.bitacora?.registrar({ actor: persona, accion, modulo: 'notas', entidadTipo: 'nota', entidadId: id, resumen });
  }

  /**
   * Quita de la papelera lo que ya cumplió sus días (se hace en cada guardado, sin costo extra).
   * Las que vinieron de Sticky Notes se quedan como marca sin texto, para no volver a traerlas.
   */
  private purgar(notas: NotaPersonal[], ahora: Date): NotaPersonal[] {
    const limite = ahora.getTime() - DIAS_PAPELERA_NOTAS * 86_400_000;
    // Copias en la papelera de una nota viva con el mismo texto: sobran (pasaba cuando Sticky
    // Notes le cambiaba el id a una nota, o cuando una nota regresaba de la papelera).
    const vivas = new Set(notas.filter((n) => !n.eliminadaEn && !n.descartada).map(claveTexto).filter(Boolean));
    const sobra = (n: NotaPersonal): boolean =>
      !!n.eliminadaEn && !n.descartada && !n.tickets.length && !n.imagenes.length && vivas.has(claveTexto(n));
    return notas.flatMap((n) => {
      if (sobra(n)) return n.sticky ? [descartar(n)] : [];
      if (!n.eliminadaEn || n.eliminadaEn.getTime() > limite || n.descartada) return [n];
      return n.sticky ? [descartar(n)] : [];
    });
  }

  /**
   * Lee, cambia y guarda en una transacción, purgando la papelera de paso. Las imágenes que se
   * quedan sin nota (quitadas, o de notas borradas para siempre o purgadas) se borran después.
   */
  private async modificar<T>(uid: string, cambiar: (notas: NotaPersonal[], ahora: Date) => T): Promise<T> {
    const ahora = this.clock.now();
    let huerfanas: string[] = [];
    const resultado = await this.repo.modificar(uid, (todas) => {
      const antes = todas.flatMap((n) => n.imagenes.map((i) => i.id));
      const notas = this.purgar(todas, ahora);
      const r = cambiar(notas, ahora);
      validarTamanoNotas(notas);
      const quedan = new Set(notas.flatMap((n) => n.imagenes.map((i) => i.id)));
      huerfanas = antes.filter((id) => !quedan.has(id));
      return { notas, resultado: r };
    });
    if (huerfanas.length && this.imagenes) await this.imagenes.eliminarVarias(huerfanas).catch(() => undefined);
    return resultado;
  }

  /** Las notas de la persona repartidas en activas, con ticket y papelera (1 lectura). */
  async listarTodo(uid: string): Promise<NotasDePersona> {
    const notas = this.purgar(await this.repo.obtener(uid), this.clock.now()).filter((n) => !n.descartada);
    const vivas = notas.filter((n) => !n.eliminadaEn).sort(porFijadaYFecha);
    return {
      activas: vivas.filter((n) => !n.tickets.length),
      conTicket: vivas.filter((n) => n.tickets.length),
      // Si la misma nota quedó dos veces en la papelera, se ve una (la más reciente).
      papelera: notas
        .filter((n) => n.eliminadaEn)
        .sort((a, b) => b.eliminadaEn!.getTime() - a.eliminadaEn!.getTime())
        .filter((n, i, lista) => !claveTexto(n) || lista.findIndex((x) => claveTexto(x) === claveTexto(n)) === i),
    };
  }

  /** Las notas activas (sin papelera), 📌 fijadas primero. */
  async listar(uid: string): Promise<NotaPersonal[]> {
    const t = await this.listarTodo(uid);
    return [...t.activas, ...t.conTicket].sort(porFijadaYFecha);
  }

  /** ⏰ Notas con recordatorio para hoy o atrasado (`hoy` = «AAAA-MM-DD» de México). */
  async recordatorios(uid: string, hoy: string): Promise<NotaPersonal[]> {
    return (await this.listar(uid))
      .filter((n) => n.recordarEn && n.recordarEn <= hoy)
      .sort((a, b) => a.recordarEn!.localeCompare(b.recordarEn!));
  }

  /**
   * Crea (sin `id`) o actualiza una nota. Devuelve la nota guardada. Va en transacción: si la
   * página manda el texto y el color al mismo tiempo, ninguno borra al otro.
   */
  async guardar(persona: PersonaNotas, datos: CambiosNota): Promise<NotaPersonal> {
    const color: ColorNota | undefined = esColorNota(datos.color) ? datos.color : undefined;
    const texto = datos.texto !== undefined ? validarTextoNota(datos.texto) : undefined;
    if (datos.recordarEn !== undefined && datos.recordarEn !== null && !esDiaRecordatorio(datos.recordarEn)) {
      throw new ValidationError('La fecha del recordatorio no es válida', { recordarEn: 'Fecha no válida' });
    }
    const idNueva = datos.id ? undefined : this.ids.newId();
    const nota = await this.modificar(persona.uid, (notas, ahora) => {
      let nota = datos.id ? notas.find((n) => n.id === datos.id) : undefined;
      if (datos.id && !nota) throw new NotFoundError('La nota ya no existe (¿la borraste en otra pestaña?)');
      if (nota?.eliminadaEn) throw new NotFoundError('La nota está en la papelera: restáurala para editarla');
      if (!nota) {
        if (notas.filter((n) => !n.eliminadaEn).length >= MAX_NOTAS) {
          throw new ValidationError(`Ya tienes ${MAX_NOTAS} notas: borra algunas para hacer nuevas`);
        }
        nota = {
          id: idNueva!,
          texto: '',
          color: color ?? 'amarillo',
          creadaEn: ahora,
          actualizadaEn: ahora,
          fijada: false,
          recordarEn: null,
          eliminadaEn: null,
          tickets: [],
          imagenes: [],
          sticky: null,
          descartada: false,
          oculta: false,
        };
        notas.push(nota);
      }
      if (texto !== undefined) nota.texto = texto;
      if (color) nota.color = color;
      if (datos.fijada !== undefined) nota.fijada = datos.fijada;
      if (datos.recordarEn !== undefined) nota.recordarEn = datos.recordarEn;
      if (datos.oculta !== undefined) nota.oculta = datos.oculta;
      if (datos.personal !== undefined) nota.personal = datos.personal;
      // Solo ocultar/mostrar o marcarla personal no cuenta como cambio (no la sube ni le cambia la hora).
      const soloMarcar = datos.id && (datos.oculta !== undefined || datos.personal !== undefined) && texto === undefined && !color && datos.fijada === undefined && datos.recordarEn === undefined;
      if (!soloMarcar) nota.actualizadaEn = ahora;
      return { ...nota };
    });
    if (idNueva) await this.anotar(persona, 'crear', nota.id, '🗒️ Creó una nota');
    return nota;
  }

  /** Manda la nota a la 🗑️ papelera (se puede restaurar durante {@link DIAS_PAPELERA_NOTAS} días). */
  async eliminar(persona: PersonaNotas, id: string): Promise<void> {
    const cambio = await this.modificar(persona.uid, (notas, ahora) => {
      const nota = notas.find((n) => n.id === id);
      if (!nota || nota.eliminadaEn) return false;
      nota.eliminadaEn = ahora;
      nota.borradaAMano = true;
      return true;
    });
    if (cambio) await this.anotar(persona, 'archivar', id, '🗑️ Mandó una nota a la papelera');
  }

  /** Saca la nota de la papelera. */
  async restaurar(persona: PersonaNotas, id: string): Promise<NotaPersonal> {
    const nota = await this.modificar(persona.uid, (notas) => {
      const n = notas.find((x) => x.id === id && !x.descartada);
      if (!n) throw new NotFoundError('La nota ya no está en la papelera');
      n.eliminadaEn = null;
      n.borradaAMano = false;
      return { ...n };
    });
    await this.anotar(persona, 'restaurar', id, '↩ Restauró una nota de la papelera');
    return nota;
  }

  /** Borra la nota para siempre (solo desde la papelera). */
  async borrarDefinitivo(persona: PersonaNotas, id: string): Promise<void> {
    const borrada = await this.modificar(persona.uid, (notas) => {
      const i = notas.findIndex((n) => n.id === id && n.eliminadaEn && !n.descartada);
      if (i < 0) return false;
      // Si vino de Sticky Notes queda la marca: si no, el conector la volvería a traer.
      if (notas[i]!.sticky) notas[i] = descartar(notas[i]!);
      else notas.splice(i, 1);
      return true;
    });
    if (borrada) await this.anotar(persona, 'eliminar_definitivo', id, '❌ Borró una nota para siempre');
  }

  /** 🗑️ Vacía la papelera: borra para siempre todas las notas que están ahí. Devuelve cuántas. */
  async vaciarPapelera(persona: PersonaNotas): Promise<number> {
    const cuantas = await this.modificar(persona.uid, (notas) => {
      let n = 0;
      for (let i = notas.length - 1; i >= 0; i--) {
        const nota = notas[i]!;
        if (!nota.eliminadaEn || nota.descartada) continue;
        // Si vino de Sticky Notes queda la marca: si no, el conector la volvería a traer.
        if (nota.sticky) notas[i] = descartar(nota);
        else notas.splice(i, 1);
        n++;
      }
      return n;
    });
    if (cuantas) await this.anotar(persona, 'eliminar_definitivo', 'papelera', `🗑️ Vació la papelera de notas (${cuantas})`);
    return cuantas;
  }

  /**
   * 🎫 Anota en la nota el ticket que salió de ella (si la nota ya no existe, no pasa nada).
   * Devuelve las imágenes de la nota si es su PRIMER ticket (para adjuntárselas sin repetirlas
   * en cada ticket que salga de la misma nota); si no, una lista vacía.
   */
  async marcarTicket(persona: PersonaNotas, id: string, ticket: TicketDeNota): Promise<ImagenDeNota[]> {
    const r = await this.modificar(persona.uid, (notas) => {
      const nota = notas.find((n) => n.id === id);
      if (!nota || nota.tickets.some((t) => t.id === ticket.id)) return null;
      const primero = nota.tickets.length === 0;
      nota.tickets.push({ id: ticket.id, numero: ticket.numero });
      return primero ? nota.imagenes.map((i) => ({ ...i })) : [];
    });
    if (r) await this.anotar(persona, 'convertir', id, `🎫 Convirtió una nota en el ticket #${ticket.numero}`);
    return r ?? [];
  }

  /**
   * 📥 Trae las notas de 🗒️ Sticky Notes (del conector o de un archivo subido a mano):
   * - las que no estaban se agregan con su texto, color y fecha de creación;
   * - las que cambiaron allá se actualizan aquí (Sticky Notes manda);
   * - las borradas allá van a la 🗑️ papelera (salvo las que ya tienen ticket);
   * - las que borraste aquí no se vuelven a traer;
   * - con `quitarAusentes` (llegó la base completa), las que ya no están allá van a la papelera.
   * Si no cambia nada no se escribe (1 sola lectura): el conector puede llamar seguido.
   * `desde`: no traer notas nuevas cuyo último cambio sea anterior a esa fecha.
   */
  async sincronizarSticky(
    persona: PersonaNotas,
    sticky: readonly NotaSticky[],
    desde: Date | null = null,
    opciones: { quitarAusentes?: boolean } = {},
  ): Promise<ResumenSticky> {
    const presentes = new Set(sticky.map((s) => s.id));
    const aplicar = (notas: NotaPersonal[], ahora: Date): { resumen: ResumenSticky; cambios: boolean } => {
      const r: ResumenSticky = { nuevas: 0, actualizadas: 0, aPapelera: 0, sinCambios: 0, anteriores: 0, sinEspacio: 0 };
      const porSticky = new Map(notas.filter((n) => n.sticky).map((n) => [n.sticky!.id, n]));
      let vivas = notas.filter((n) => !n.eliminadaEn).length;
      for (const s of sticky) {
        const n = porSticky.get(s.id);
        const texto = s.texto.slice(0, MAX_TEXTO_NOTA);
        if (s.borrada) {
          if (n && !n.eliminadaEn && !n.tickets.length) {
            n.eliminadaEn = ahora;
            vivas--;
            r.aPapelera++;
          } else r.sinCambios++;
          continue;
        }
        if (n && n.eliminadaEn && opciones.quitarAusentes && !n.descartada && !n.borradaAMano) {
          // Sigue en Sticky Notes y no la borraste tú: la papelera fue un error (antes no se leía
          // el -wal y las notas recientes parecían borradas). Regresa.
          n.eliminadaEn = null;
          vivas++;
          r.recuperadas = (r.recuperadas ?? 0) + 1;
        }
        if (n) {
          if (n.eliminadaEn || s.modificadaEn.getTime() <= n.sticky!.modificadaEn.getTime()) r.sinCambios++;
          else if (n.texto !== texto || n.color !== s.color) {
            n.texto = texto;
            n.color = s.color;
            n.actualizadaEn = s.modificadaEn;
            n.sticky = { id: s.id, modificadaEn: s.modificadaEn };
            r.actualizadas++;
          } else r.sinCambios++;
          continue;
        }
        if (desde && s.modificadaEn.getTime() < desde.getTime()) {
          r.anteriores++;
          continue;
        }
        if (vivas >= MAX_NOTAS) {
          r.sinEspacio++;
          continue;
        }
        notas.push({
          id: this.ids.newId(),
          texto,
          color: s.color,
          creadaEn: s.creadaEn,
          actualizadaEn: s.modificadaEn,
          fijada: false,
          recordarEn: null,
          eliminadaEn: null,
          tickets: [],
          imagenes: [],
          sticky: { id: s.id, modificadaEn: s.modificadaEn },
          descartada: false,
          oculta: false,
        });
        vivas++;
        r.nuevas++;
      }
      // Llegó TODO lo de Sticky Notes (conector): las que ya no están allá van a la papelera
      // (las que ya tienen ticket se quedan, como al borrarlas allá).
      if (opciones.quitarAusentes) {
        for (const n of notas) {
          if (n.sticky && !n.eliminadaEn && !n.descartada && !n.tickets.length && !presentes.has(n.sticky.id)) {
            n.eliminadaEn = ahora;
            r.aPapelera++;
          }
        }
      }
      return { resumen: r, cambios: r.nuevas + r.actualizadas + r.aPapelera + (r.recuperadas ?? 0) > 0 };
    };

    // Ensayo sin escribir: si no hay nada que cambiar, no se gasta la escritura.
    const ensayo = aplicar(
      this.purgar(await this.repo.obtener(persona.uid), this.clock.now()).map((n) => ({ ...n })),
      this.clock.now(),
    );
    if (!ensayo.cambios) return ensayo.resumen;
    const { resumen } = await this.modificar(persona.uid, aplicar);
    await this.bitacora?.registrar({
      actor: persona,
      accion: 'importar',
      modulo: 'notas',
      entidadTipo: 'nota',
      entidadId: persona.uid,
      resumen: `📥 Trajo notas de Sticky Notes: ${textoResumenSticky(resumen)}`,
    });
    return resumen;
  }

  /** 🖼 Agrega una imagen a la nota (pegada o elegida). Se guarda aparte; la nota solo la apunta. */
  async agregarImagen(
    persona: PersonaNotas,
    notaId: string,
    archivo: { nombre: string; contentType: string; base64: string },
  ): Promise<ImagenDeNota> {
    if (!this.imagenes) throw new ValidationError('Las imágenes en notas no están disponibles');
    const contentType = archivo.contentType.trim().toLowerCase();
    if (!TIPOS_IMAGEN_NOTA.includes(contentType)) {
      throw new ValidationError('Solo se pueden pegar imágenes (PNG, JPG, GIF o WEBP)', { archivo: 'Tipo no válido' });
    }
    const base64 = archivo.base64.replace(/\s/g, '');
    const tamano = Math.floor((base64.length * 3) / 4) - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
    if (!base64 || tamano <= 0) throw new ValidationError('La imagen llegó vacía', { archivo: 'Vacía' });
    if (tamano > MAX_ADJUNTO_BYTES) {
      throw new ValidationError(`La imagen pesa más de ${Math.round(MAX_ADJUNTO_BYTES / 1024)} KB`, { archivo: 'Muy pesada' });
    }
    const ref: ImagenDeNota = {
      id: this.ids.newId(),
      nombre: (archivo.nombre || 'imagen').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 120),
    };
    const imagen: NotaImagen = {
      ...ref,
      uid: persona.uid,
      notaId,
      contentType,
      tamano,
      data: `data:${contentType};base64,${base64}`,
      creadaEn: this.clock.now(),
    };
    // Primero el contenido y luego la nota: si la nota ya no se puede (borrada, llena), se quita.
    await this.imagenes.crear(imagen);
    try {
      await this.modificar(persona.uid, (notas) => {
        const nota = notas.find((n) => n.id === notaId && !n.eliminadaEn);
        if (!nota) throw new NotFoundError('La nota ya no existe');
        if (nota.imagenes.length >= MAX_IMAGENES_NOTA) {
          throw new ValidationError(`Máximo ${MAX_IMAGENES_NOTA} imágenes por nota`, { archivo: 'Límite alcanzado' });
        }
        nota.imagenes.push(ref);
      });
    } catch (err) {
      await this.imagenes.eliminarVarias([ref.id]).catch(() => undefined);
      throw err;
    }
    return ref;
  }

  /** La imagen con su contenido, solo si es de esta persona (si no, como si no existiera). */
  async imagen(uid: string, imagenId: string): Promise<NotaImagen> {
    const img = this.imagenes ? await this.imagenes.obtener(imagenId) : null;
    if (!img || img.uid !== uid) throw new NotFoundError('La imagen no existe');
    return img;
  }

  /** Quita una imagen de la nota (y la borra). */
  async quitarImagen(persona: PersonaNotas, notaId: string, imagenId: string): Promise<void> {
    await this.modificar(persona.uid, (notas) => {
      const nota = notas.find((n) => n.id === notaId);
      if (nota) nota.imagenes = nota.imagenes.filter((i) => i.id !== imagenId);
    });
  }
}
