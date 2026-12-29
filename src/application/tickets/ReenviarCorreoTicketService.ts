import { avisaCliente, copiaAgenteSiQuiere, correosCopia } from '../../core/entities/ConfiguracionTickets.js';
import type { ITicketRepository } from '../../core/ports/repositories/ITicketRepository.js';
import type { IConfiguracionRepository } from '../../core/ports/repositories/IConfiguracionRepository.js';
import type { IUsuarioRepository } from '../../core/ports/repositories/IUsuarioRepository.js';
import type { IAdjuntoTicketRepository } from '../../core/ports/repositories/IAdjuntoTicketRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { IIdGenerator } from '../../core/ports/services/IIdGenerator.js';
import type { CorreoSaliente, IEmailSender } from '../../core/ports/services/IEmailSender.js';
import type { AdjuntoTicketMeta } from '../../core/entities/AdjuntoTicket.js';
import type { ILogger } from '../../core/ports/services/ILogger.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../../core/errors/DomainError.js';
import { registrarEvento } from './efectos.js';
import { destinatariosTicket, resumenTicketHtml } from './notificacionTicket.js';
import type { SessionUser } from '../shared/SessionUser.js';
import { ticketVisiblePara } from './alcance.js';

/**
 * Tope de lo que se adjunta a un correo (bytes de los archivos originales). Brevo acepta hasta
 * ~10 MB por mensaje y base64 infla ~33 %; lo que no cabe se queda solo con su nombre en el correo.
 */
export const MAX_BYTES_ADJUNTOS_CORREO = 7 * 1024 * 1024;

/** Datos para reenviar el correo de un ticket. */
export interface ReenviarCorreoInput {
  actor: SessionUser;
  ticketId: string;
  /** `false` = correo al crear el ticket (casilla "Enviar correo al cliente"), no un reenvío. */
  esReenvio?: boolean;
  /** Solo a la lista de notificación y al agente (ticket creado sin «Enviar correo al cliente»):
   * el equipo se entera igual, pero el cliente no recibe nada. */
  soloEquipo?: boolean;
  /** Se pidió a propósito para el cliente (📝 «Aceptar y enviar correo»): aunque en Configuración
   * esté apagado «🆕 Ticket nuevo» para el cliente, a él sí le llega. */
  alCliente?: boolean;
  /** El agente recibe aparte su correo «📌 Te asignaron el ticket»: no va en copia de este (salvo
   * que sea quien hace la acción, a quien no se le manda aquel). */
  agenteAparte?: boolean;
}

/** Caso de uso: reenviar al cliente el correo con el resumen actual del ticket. */
export class ReenviarCorreoTicketService {
  constructor(
    private readonly tickets: ITicketRepository,
    private readonly config: IConfiguracionRepository,
    private readonly usuarios: IUsuarioRepository,
    private readonly adjuntos: IAdjuntoTicketRepository,
    private readonly ids: IIdGenerator,
    private readonly clock: IClock,
    private readonly email: IEmailSender,
    private readonly logger: ILogger,
    private readonly baseUrl = '',
  ) {}

  async ejecutar(input: ReenviarCorreoInput): Promise<{ enviadoA: string[] }> {
    if (!input.actor.permisos.includes('tickets:editar')) {
      throw new ForbiddenError('No puedes reenviar correos de tickets');
    }

    const ticket = await this.tickets.findById(input.ticketId);
    if (!ticket) throw new NotFoundError('Ticket', input.ticketId);

    if (!ticketVisiblePara(ticket, input.actor)) {
      throw new ForbiddenError('Solo puedes reenviar el correo de tickets asignados a ti');
    }

    const cfg = await this.config.obtenerTickets();
    // 👤 Si en Configuración se apagó «🆕 Ticket nuevo» para el CLIENTE, el correo del ticket nuevo
    // solo va al equipo. Un reenvío a mano (botón ✉️ Reenviar correo) sí le llega.
    const soloEquipo =
      input.soloEquipo === true || (input.esReenvio === false && input.alCliente !== true && !avisaCliente(cfg, 'nuevo'));
    // Copias al equipo: solo quien eligió «🆕 Ticket nuevo» (Configuración → Tickets).
    const copias = correosCopia(cfg, 'nuevo');
    const hayLista = copias.length > 0;
    if (soloEquipo && !hayLista && !ticket.agenteAsignadoUid) return { enviadoA: [] };
    if (ticket.empresaPorCrear && !hayLista) {
      throw new ValidationError('Ticket 🆕 sin empresa creada: no se le manda correo al cliente hasta dar de alta su empresa', {
        correo: 'Sin empresa creada',
      });
    }
    if (!ticket.contactoCorreo?.trim() && !hayLista) {
      throw new ValidationError(
        'El ticket no tiene correo de contacto y no hay correos de notificación configurados',
        { correo: 'Sin destinatarios' },
      );
    }

    const agente = ticket.agenteAsignadoUid
      ? await this.usuarios.findByUid(ticket.agenteAsignadoUid)
      : null;
    const aparte = input.agenteAparte && agente && agente.uid !== input.actor.uid ? agente.email.value.toLowerCase() : null;
    const dest = destinatariosTicket(
      soloEquipo ? { contactoCorreo: null, contactoNombre: null } : ticket,
      aparte ? copias.filter((c) => c.toLowerCase() !== aparte) : copias,
      aparte ? null : copiaAgenteSiQuiere(cfg, agente?.email.value ?? input.actor.email, 'nuevo'),
      cfg.correosNotificacion,
    );
    // El único que lo iba a recibir era el agente, y él ya tiene su propio correo.
    if (aparte && dest.para.length === 0) return { enviadoA: [] };

    const [eventos, adjuntos] = await Promise.all([
      this.tickets.listarEventos(ticket.id),
      this.adjuntos.listarPorTicket(ticket.id),
    ]);
    const archivos = await this.cargarAdjuntos(adjuntos);
    const ahora = this.clock.now();
    const correo: CorreoSaliente = {
      para: dest.para,
      ...(dest.cc.length ? { cc: dest.cc } : {}),
      ...(dest.cco.length ? { cco: dest.cco } : {}),
      ...(dest.responderA ? { responderA: dest.responderA } : {}),
      asunto: `[Ticket #${ticket.numero}] ${ticket.asunto}`,
      html: resumenTicketHtml(ticket, eventos, {
        reenvio: input.esReenvio !== false,
        sinContacto: dest.sinContacto,
        sinEmpresaCreada: dest.sinEmpresaCreada === true,
        soloEquipo,
        adjuntos,
        baseUrl: this.baseUrl,
      }),
      tags: [input.esReenvio === false ? 'ticket-nuevo' : 'ticket-reenvio', `ticket-${ticket.numero}`],
    };
    try {
      await this.email.enviar(archivos.length ? { ...correo, adjuntos: archivos } : correo);
    } catch (e) {
      if (!archivos.length) throw e;
      // Si el proveedor rechaza los archivos (tamaño, tipo…), el aviso sale igual, sin ellos.
      this.logger.warn('El correo con adjuntos falló; se manda sin ellos', { numero: ticket.numero, error: String(e) });
      await this.email.enviar(correo);
    }

    const enviadoA = dest.para.map((p) => p.email);
    await registrarEvento(this.tickets, this.ids, ticket.id, {
      tipo: 'correo',
      resumen: `${soloEquipo ? 'Aviso al equipo del ticket nuevo (sin correo al cliente)' : input.esReenvio === false ? 'Correo del ticket nuevo' : 'Reenvío de correo'} a ${enviadoA.join(', ')}`,
      actor: input.actor,
      at: ahora,
    });
    this.logger.info('Correo de ticket reenviado', {
      numero: ticket.numero,
      a: enviadoA,
      por: input.actor.uid,
    });
    return { enviadoA };
  }

  /** Trae el contenido de los adjuntos del ticket (hasta {@link MAX_BYTES_ADJUNTOS_CORREO}) para mandarlos en el correo. */
  private async cargarAdjuntos(metas: readonly AdjuntoTicketMeta[]): Promise<NonNullable<CorreoSaliente['adjuntos']>> {
    const elegidos: AdjuntoTicketMeta[] = [];
    let total = 0;
    for (const m of metas) {
      if (total + m.tamano > MAX_BYTES_ADJUNTOS_CORREO) continue;
      total += m.tamano;
      elegidos.push(m);
    }
    const completos = await Promise.all(
      elegidos.map((m) =>
        this.adjuntos.obtener(m.id).catch((e: unknown) => {
          this.logger.warn('No se pudo leer un adjunto para el correo', { id: m.id, error: String(e) });
          return null;
        }),
      ),
    );
    return completos.flatMap((a) => {
      const base64 = a?.data.split(',', 2)[1];
      return a && base64 ? [{ nombre: a.nombre, contentType: a.contentType, base64 }] : [];
    });
  }
}
