import type { Empresa } from '../../core/entities/Empresa.js';
import type { ICotizacionRepository, ListarCotizacionesFiltro } from '../../core/ports/repositories/ICotizacionRepository.js';
import type { IContadorRepository } from '../../core/ports/repositories/IContadorRepository.js';
import type { IEmpresaRepository } from '../../core/ports/repositories/IEmpresaRepository.js';
import type { IContactoRepository } from '../../core/ports/repositories/IContactoRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { IIdGenerator } from '../../core/ports/services/IIdGenerator.js';
import type { IWebhookPublisher } from '../../core/ports/services/IWebhookPublisher.js';
import type { IEmailSender } from '../../core/ports/services/IEmailSender.js';
import type { IConfiguracionRepository } from '../../core/ports/repositories/IConfiguracionRepository.js';
import type { ConfiguracionCotizaciones } from '../../core/entities/ConfiguracionCotizaciones.js';
import {
  Cotizacion,
  type ConceptoCotizacion,
  type DatosGeneralesCotizacion,
  type EstadoCotizacion,
} from '../../core/entities/Cotizacion.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../../core/errors/DomainError.js';
import type { CrearTicketService } from '../tickets/CrearTicketService.js';
import type { BitacoraService } from '../shared/BitacoraService.js';
import type { SessionUser } from '../shared/SessionUser.js';
import type { Ticket } from '../../core/entities/Ticket.js';

/** Datos para crear una cotización (folio y montos se calculan en el servicio). */
export interface DatosCotizacion extends DatosGeneralesCotizacion {
  empresaId: string;
  contactoId?: string;
  vigenciaDias?: number;
  notas?: string;
  condiciones?: string;
  conceptos: ConceptoCotizacion[];
  origenCalculadora?: boolean;
  parametrosCompac?: Record<string, unknown> | null;
  /** Fecha de emisión; por defecto, hoy. */
  fecha?: Date;
  /** Ticket desde el que se cotiza («🧾 Cotizar» en su detalle): queda ligada a él. */
  ticketId?: string;
  ticketNumero?: number;
}

/** Cambios a los datos generales / condiciones de una cotización existente. */
export interface EdicionCotizacion extends DatosGeneralesCotizacion {
  conceptos: ConceptoCotizacion[];
  fecha?: Date;
  vigenciaDias?: number;
  notas?: string;
  condiciones?: string;
}

/** Gestión de cotizaciones: folio consecutivo, conceptos, ciclo de estado. */
export class CotizacionService {
  constructor(
    private readonly repo: ICotizacionRepository,
    private readonly contadores: IContadorRepository,
    private readonly empresas: IEmpresaRepository,
    private readonly ids: IIdGenerator,
    private readonly clock: IClock,
    private readonly bitacora: BitacoraService,
    private readonly webhooks: IWebhookPublisher,
    private readonly contactos: IContactoRepository,
    private readonly email: IEmailSender,
    private readonly crearTicket: CrearTicketService,
    private readonly configuracion: IConfiguracionRepository,
    private readonly baseUrl: string,
  ) {}

  /** Config del módulo (condiciones y datos de emisor por defecto). */
  configModulo(): Promise<ConfiguracionCotizaciones> {
    return this.configuracion.obtenerCotizaciones();
  }

  listar(filtro?: ListarCotizacionesFiltro): Promise<Cotizacion[]> {
    return this.repo.list(filtro);
  }

  async obtener(id: string): Promise<Cotizacion> {
    const c = await this.repo.findById(id);
    if (!c) throw new NotFoundError('Cotización', id);
    return c;
  }

  private assertPuedeEditar(actor: SessionUser): void {
    if (!actor.permisos.includes('cotizaciones:crear') && !actor.permisos.includes('cotizaciones:editar')) {
      throw new ForbiddenError('No puedes modificar cotizaciones');
    }
  }

  async crear(actor: SessionUser, datos: DatosCotizacion): Promise<Cotizacion> {
    if (!actor.permisos.includes('cotizaciones:crear')) throw new ForbiddenError('No puedes crear cotizaciones');
    const empresa = await this.empresas.findById(datos.empresaId);
    if (!empresa) throw new ValidationError('La empresa no existe', { empresaId: 'No válida' });
    if (!datos.conceptos.length) throw new ValidationError('Agrega al menos un concepto', { conceptos: 'Requerido' });

    const ahora = this.clock.now();
    const num = await this.contadores.siguiente(`cotizaciones-${ahora.getFullYear()}`);
    const folio = `COT-${ahora.getFullYear()}-${String(num).padStart(4, '0')}`;

    const cfg = await this.configuracion.obtenerCotizaciones();
    const oNull = (v: string | null | undefined): string | null => {
      const t = (v ?? '').trim();
      return t.length ? t : null;
    };

    const cotizacion = new Cotizacion({
      id: this.ids.newId(),
      folio,
      empresaId: datos.empresaId,
      empresaNombre: empresa.nombre,
      contactoId: datos.contactoId ?? null,
      fecha: datos.fecha && !Number.isNaN(datos.fecha.getTime()) ? datos.fecha : ahora,
      vigenciaDias: datos.vigenciaDias ?? 15,
      conceptos: datos.conceptos,
      notas: datos.notas ?? null,
      condiciones: oNull(datos.condiciones) ?? cfg.condicionesPorDefecto,
      emisorNombre: oNull(datos.emisorNombre) ?? oNull(actor.nombre),
      emisorCargo: oNull(datos.emisorCargo) ?? oNull(cfg.emisorCargoPorDefecto),
      emisorTelefono: oNull(datos.emisorTelefono) ?? oNull(cfg.emisorTelefonoPorDefecto),
      emisorCorreo: oNull(datos.emisorCorreo) ?? oNull(actor.email),
      rfc: oNull(datos.rfc) ?? oNull(empresa.rfc),
      contactoNombre: oNull(datos.contactoNombre),
      contactoCorreo: oNull(datos.contactoCorreo),
      contactoTelefono: oNull(datos.contactoTelefono),
      origenCalculadora: datos.origenCalculadora ?? false,
      parametrosCompac: datos.parametrosCompac ?? null,
      ticketId: datos.ticketId || null,
      ticketNumero: datos.ticketId ? (datos.ticketNumero ?? null) : null,
      creadoPorUid: actor.uid,
      createdAt: ahora,
    });
    await this.repo.save(cotizacion);
    await this.sincronizarRfcEmpresa(actor, empresa, cotizacion.rfc);
    await this.bitacora.registrar({
      actor,
      accion: 'crear',
      modulo: 'cotizaciones',
      entidadTipo: 'Cotizacion',
      entidadId: cotizacion.id,
      resumen: `${folio} para ${empresa.nombre} — ${this.fmt(cotizacion.total, cotizacion.moneda)}`,
    });
    await this.webhooks.publicar({
      evento: 'cotizacion.creada',
      canal: 'cotizaciones',
      payload: { id: cotizacion.id, folio, empresaId: empresa.id, empresaNombre: empresa.nombre, total: cotizacion.total },
    });
    return cotizacion;
  }

  async actualizarConceptos(actor: SessionUser, id: string, cambios: EdicionCotizacion): Promise<Cotizacion> {
    this.assertPuedeEditar(actor);
    const cotizacion = await this.obtener(id);
    const ahora = this.clock.now();
    cotizacion.reemplazarConceptos(cambios.conceptos, ahora);
    if (cambios.notas !== undefined) cotizacion.notas = cambios.notas.trim() || null;
    cotizacion.actualizarDatosGenerales(cambios, cambios.condiciones, ahora);
    if (cambios.fecha || cambios.vigenciaDias) cotizacion.cambiarFechas(cambios.fecha, cambios.vigenciaDias, ahora);
    await this.repo.save(cotizacion);
    const empresa = await this.empresas.findById(cotizacion.empresaId);
    if (empresa) await this.sincronizarRfcEmpresa(actor, empresa, cotizacion.rfc);
    await this.bitacora.registrar({
      actor,
      accion: 'editar',
      modulo: 'cotizaciones',
      entidadTipo: 'Cotizacion',
      entidadId: id,
      resumen: `${cotizacion.folio} actualizada`,
    });
    return cotizacion;
  }

  /**
   * El RFC capturado en la cotización pasa a la empresa si es distinto (como el viejo), para no
   * tener que capturarlo dos veces. Solo si quien cotiza puede editar empresas: si no, el RFC se
   * queda nada más en la cotización.
   */
  private async sincronizarRfcEmpresa(actor: SessionUser, empresa: Empresa, rfc: string | null): Promise<void> {
    if (!actor.permisos.includes('empresas:editar')) return;
    const nuevo = (rfc ?? '').trim().toUpperCase();
    if (!nuevo || nuevo === (empresa.rfc ?? '')) return;
    empresa.rfc = nuevo;
    empresa.updatedAt = this.clock.now();
    await this.empresas.save(empresa);
    await this.bitacora.registrar({
      actor,
      accion: 'editar',
      modulo: 'empresas',
      entidadTipo: 'Empresa',
      entidadId: empresa.id,
      resumen: `RFC de "${empresa.nombre}" actualizado desde cotización`,
    });
  }

  async cambiarEstado(actor: SessionUser, id: string, estado: EstadoCotizacion): Promise<void> {
    const requiereAprobar = estado === 'aceptada' || estado === 'rechazada';
    if (requiereAprobar && !actor.permisos.includes('cotizaciones:aprobar')) {
      throw new ForbiddenError('No puedes aprobar/rechazar cotizaciones');
    }
    this.assertPuedeEditar(actor);
    const cotizacion = await this.obtener(id);
    cotizacion.cambiarEstado(estado, this.clock.now());
    await this.repo.save(cotizacion);
    await this.bitacora.registrar({
      actor,
      accion: 'cambiar_estado',
      modulo: 'cotizaciones',
      entidadTipo: 'Cotizacion',
      entidadId: id,
      resumen: `${cotizacion.folio} → ${estado}`,
    });
  }

  contarPorEstado(): Promise<Record<string, number>> {
    return this.repo.contarPorEstado();
  }

  /**
   * Envía la cotización por correo al contacto indicado (o al principal de la empresa) y,
   * si estaba en borrador, la marca como "enviada".
   */
  async enviarPorCorreo(
    actor: SessionUser,
    id: string,
    opts: { para?: string; asunto?: string; mensaje?: string } = {},
  ): Promise<{ enviadoA: string }> {
    this.assertPuedeEditar(actor);
    const cotizacion = await this.obtener(id);

    let destino = opts.para?.trim().toLowerCase() || '';
    let nombreDestino = '';
    if (!destino && cotizacion.contactoCorreo) {
      destino = cotizacion.contactoCorreo.toLowerCase();
      nombreDestino = cotizacion.contactoNombre ?? '';
    }
    if (!destino) {
      const contactos = await this.contactos.list({ empresaId: cotizacion.empresaId, activo: true });
      const contacto =
        contactos.find((c) => c.email) ?? null;
      if (!contacto?.email) {
        throw new ValidationError(
          'La empresa no tiene un contacto con correo. Indica un destinatario.',
          { para: 'Requerido' },
        );
      }
      destino = contacto.email;
      nombreDestino = contacto.nombre;
    }

    await this.email.enviar({
      para: [{ email: destino, ...(nombreDestino ? { nombre: nombreDestino } : {}) }],
      asunto: opts.asunto?.trim() || `Cotización ${cotizacion.folio} — ${cotizacion.empresaNombre ?? ''}`.trim(),
      html: this.htmlCotizacion(cotizacion, opts.mensaje),
      tags: ['cotizacion'],
    });

    const ahora = this.clock.now();
    if (cotizacion.estado === 'borrador') {
      cotizacion.cambiarEstado('enviada', ahora);
      await this.repo.save(cotizacion);
    }
    await this.bitacora.registrar({
      actor,
      accion: 'enviar',
      modulo: 'cotizaciones',
      entidadTipo: 'Cotizacion',
      entidadId: id,
      resumen: `${cotizacion.folio} enviada por correo a ${destino}`,
    });
    return { enviadoA: destino };
  }

  /** Crea un ticket interno de seguimiento a partir de la cotización. */
  /** Copia una cotización con folio nuevo, en borrador y con fecha de hoy. */
  async duplicar(actor: SessionUser, id: string): Promise<Cotizacion> {
    const o = await this.obtener(id);
    const copia = await this.crear(actor, {
      empresaId: o.empresaId,
      contactoId: o.contactoId ?? undefined,
      vigenciaDias: o.vigenciaDias,
      conceptos: o.conceptos.map((c) => ({ ...c })),
      notas: o.notas ?? undefined,
      condiciones: o.condiciones ?? undefined,
      emisorNombre: o.emisorNombre,
      emisorCargo: o.emisorCargo,
      emisorTelefono: o.emisorTelefono,
      emisorCorreo: o.emisorCorreo,
      rfc: o.rfc,
      contactoNombre: o.contactoNombre,
      contactoCorreo: o.contactoCorreo,
      contactoTelefono: o.contactoTelefono,
      origenCalculadora: o.origenCalculadora,
      parametrosCompac: o.parametrosCompac,
    });
    await this.bitacora.registrar({
      actor,
      accion: 'duplicar',
      modulo: 'cotizaciones',
      entidadTipo: 'Cotizacion',
      entidadId: copia.id,
      resumen: `${copia.folio} duplicada de ${o.folio}`,
    });
    return copia;
  }

  /** Elimina definitivamente una cotización (igual que el CRM viejo: sin papelera). */
  async eliminar(actor: SessionUser, id: string): Promise<void> {
    if (!actor.permisos.includes('cotizaciones:editar')) throw new ForbiddenError('No puedes eliminar cotizaciones');
    const c = await this.obtener(id);
    await this.repo.delete(id);
    await this.bitacora.registrar({
      actor,
      accion: 'eliminar',
      modulo: 'cotizaciones',
      entidadTipo: 'Cotizacion',
      entidadId: id,
      resumen: `${c.folio} de ${c.empresaNombre ?? '—'} eliminada`,
    });
  }

  async crearTicketSeguimiento(actor: SessionUser, id: string): Promise<Ticket> {
    const cotizacion = await this.obtener(id);
    if (cotizacion.ticketId) {
      throw new ValidationError(`Esta cotización ya tiene el ticket #${cotizacion.ticketNumero ?? ''}`);
    }
    const lineas = cotizacion.conceptos
      .map((c) => `• ${c.cantidad} × ${c.descripcion} — ${this.fmt(c.importe, cotizacion.moneda)}`)
      .join('\n');
    const ticket = await this.crearTicket.ejecutar({
      actor,
      asunto: `Seguimiento cotización ${cotizacion.folio}`,
      descripcion:
        `Seguimiento comercial de la cotización ${cotizacion.folio} para ${cotizacion.empresaNombre ?? 'la empresa'}.\n\n` +
        `${lineas}\n\nTotal: ${this.fmt(cotizacion.total, cotizacion.moneda)}\n` +
        `Cotización: ${this.baseUrl}/app/cotizaciones/${cotizacion.id}`,
      tipo: '',
      prioridad: 'Media',
      canal: 'interno',
      empresaId: cotizacion.empresaId,
      empresaNombre: cotizacion.empresaNombre,
      asignarAlActor: true,
    });
    cotizacion.ticketId = ticket.id;
    cotizacion.ticketNumero = ticket.numero;
    cotizacion.updatedAt = this.clock.now();
    await this.repo.save(cotizacion);
    await this.bitacora.registrar({
      actor,
      accion: 'crear_ticket',
      modulo: 'cotizaciones',
      entidadTipo: 'Cotizacion',
      entidadId: id,
      resumen: `${cotizacion.folio} → ticket #${ticket.numero}`,
    });
    return ticket;
  }

  private htmlCotizacion(c: Cotizacion, mensaje?: string): string {
    const filas = c.conceptos
      .map(
        (x) =>
          `<tr><td>${escaparHtml(x.descripcion)}${x.tieneIva === false ? ' <small>(sin IVA)</small>' : ''}</td><td align="right">${x.cantidad}</td>` +
          `<td align="right">${this.fmt(x.precioUnitario, c.moneda)}</td>` +
          `<td align="right">${x.descuento ? `${x.descuento}%` : ''}</td>` +
          `<td align="right">${this.fmt(x.importe, c.moneda)}</td></tr>`,
      )
      .join('');
    const emisor = [c.emisorNombre, c.emisorCargo, c.emisorTelefono, c.emisorCorreo]
      .filter(Boolean)
      .map((x) => escaparHtml(String(x)))
      .join(' · ');
    const parrafo = (rotulo: string, texto: string): string =>
      `<p><strong>${rotulo}:</strong><br>${escaparHtml(texto).replaceAll('\n', '<br>')}</p>`;
    // El mensaje lo escribe quien envía (como el modal del viejo); si no hay, una línea genérica.
    const intro = mensaje?.trim()
      ? `<p>${escaparHtml(mensaje.trim()).replaceAll('\n', '<br>')}</p>`
      : `<p>Adjuntamos la cotización <strong>${c.folio}</strong>.</p>`;
    return `
      ${intro}
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse">
        <thead><tr><th align="left">Concepto</th><th>Cant.</th><th>P. unitario</th><th>Dto.</th><th>Importe</th></tr></thead>
        <tbody>${filas}</tbody>
        <tfoot>
          <tr><td colspan="4" align="right">Subtotal</td><td align="right">${this.fmt(c.subtotal, c.moneda)}</td></tr>
          <tr><td colspan="4" align="right">IVA</td><td align="right">${this.fmt(c.iva, c.moneda)}</td></tr>
          <tr><td colspan="4" align="right"><strong>Total</strong></td><td align="right"><strong>${this.fmt(c.total, c.moneda)}</strong></td></tr>
        </tfoot>
      </table>
      <p>Vigencia: ${c.vigenciaDias} días.</p>
      ${c.condiciones ? parrafo('Condiciones', c.condiciones) : ''}
      ${c.notas ? parrafo('Notas', c.notas) : ''}
      ${emisor ? `<p>Atentamente,<br>${emisor}</p>` : ''}`;
  }

  private fmt(n: number, moneda: string): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: moneda }).format(n);
  }
}

/** Escape mínimo para interpolar texto de usuario en el HTML del correo. */
function escaparHtml(s: string): string {
  return s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
}
