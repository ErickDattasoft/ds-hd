import type { ITicketRepository } from '../../core/ports/repositories/ITicketRepository.js';
import type { ITicketQueries } from '../../core/ports/repositories/ITicketQueries.js';
import type { IUsuarioRepository } from '../../core/ports/repositories/IUsuarioRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { IIdGenerator } from '../../core/ports/services/IIdGenerator.js';
import type { ILogger } from '../../core/ports/services/ILogger.js';
import type { IEmailSender } from '../../core/ports/services/IEmailSender.js';
import type { IWebhookPublisher } from '../../core/ports/services/IWebhookPublisher.js';
import type { Ticket } from '../../core/entities/Ticket.js';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../core/errors/DomainError.js';
import { registrarEvento } from './efectos.js';
import { ticketVisiblePara } from './alcance.js';
import { correoAsignacion } from './avisoAsignacion.js';
import { esEstadoFinal } from '../../core/entities/value-objects/EstadoTicket.js';
import type { Usuario } from '../../core/entities/Usuario.js';
import type { SessionUser } from '../shared/SessionUser.js';
import type { AsignarAgenteInput } from './dto.js';

/** Caso de uso: asignar un ticket a un agente técnico, respetando su capacidad. */
export class AsignarAgenteService {
  constructor(
    private readonly tickets: ITicketRepository,
    private readonly queries: ITicketQueries,
    private readonly usuarios: IUsuarioRepository,
    private readonly ids: IIdGenerator,
    private readonly clock: IClock,
    private readonly email: IEmailSender,
    private readonly webhooks: IWebhookPublisher,
    private readonly logger: ILogger,
    private readonly baseUrl = '',
  ) {}

  async ejecutar(input: AsignarAgenteInput): Promise<Ticket> {
    if (!input.actor.permisos.includes('tickets:asignar')) {
      throw new ForbiddenError('No puedes asignar tickets');
    }

    const ticket = await this.tickets.findById(input.ticketId);
    if (!ticket) throw new NotFoundError('Ticket', input.ticketId);

    const agente = await this.usuarios.findByUid(input.agenteUid);
    if (!agente || !agente.puedeRecibirTickets || !agente.activo) {
      throw new ValidationError('El usuario no es un agente activo', { agenteUid: 'No válido' });
    }

    if (!input.forzar && agente.agente.capacidadMax > 0) {
      const abiertos = await this.queries.contar({
        agenteAsignadoUid: agente.uid,
        soloAbiertos: true,
      });
      if (abiertos >= agente.agente.capacidadMax) {
        throw new ConflictError(
          `${agente.nombre} ya tiene ${abiertos} tickets abiertos (capacidad ${agente.agente.capacidadMax}). Marca "forzar" para asignar de todos modos.`,
        );
      }
    }

    const ahora = this.clock.now();
    ticket.asignar(agente.uid, agente.nombre, ahora);
    await this.tickets.save(ticket);

    await registrarEvento(this.tickets, this.ids, ticket.id, {
      tipo: 'asignacion',
      resumen: `Asignado a ${agente.nombre}`,
      actor: input.actor,
      at: ahora,
    });

    await this.webhooks.publicar({
      evento: 'ticket.asignado',
      canal: 'tickets',
      payload: { id: ticket.id, numero: ticket.numero, agenteUid: agente.uid, agenteNombre: agente.nombre },
    });

    if (input.notificar !== false) await this.enviarAviso(ticket, agente, input.actor);

    this.logger.info('Ticket asignado', { numero: ticket.numero, agente: agente.uid, por: input.actor.uid });
    return ticket;
  }

  /**
   * Manda al agente del ticket su correo «📌 Te asignaron el ticket» (con botones de calendario).
   * Devuelve `false` si no tocaba: sin agente, se lo asignó uno mismo o el ticket ya está
   * resuelto/cerrado.
   */
  async avisar(input: { actor: SessionUser; ticketId: string }): Promise<boolean> {
    const ticket = await this.tickets.findById(input.ticketId);
    if (!ticket?.agenteAsignadoUid || esEstadoFinal(ticket.estado)) return false;
    const agente = await this.usuarios.findByUid(ticket.agenteAsignadoUid);
    return agente ? this.enviarAviso(ticket, agente, input.actor) : false;
  }

  /**
   * «📌 Mandar aviso al agente» del detalle: manda a propósito ese mismo correo al agente asignado,
   * aunque sea quien lo pide. Nunca le llega al cliente. Devuelve el nombre del agente.
   */
  async recordar(input: { actor: SessionUser; ticketId: string }): Promise<string> {
    if (!input.actor.permisos.includes('tickets:editar')) throw new ForbiddenError('No puedes mandar avisos de tickets');
    const ticket = await this.tickets.findById(input.ticketId);
    if (!ticket) throw new NotFoundError('Ticket', input.ticketId);
    if (!ticketVisiblePara(ticket, input.actor)) throw new ForbiddenError('Solo puedes avisar de tickets asignados a ti');
    const agente = ticket.agenteAsignadoUid ? await this.usuarios.findByUid(ticket.agenteAsignadoUid) : null;
    if (!agente?.activo) throw new ValidationError('El ticket no tiene un agente activo asignado', { agenteUid: 'Sin agente' });
    await this.mandarCorreo(ticket, agente, input.actor, agente.uid === input.actor.uid ? 'propio' : 'otro');
    await registrarEvento(this.tickets, this.ids, ticket.id, {
      tipo: 'correo',
      resumen: `📌 Aviso del ticket a ${agente.nombre} (interno)`,
      actor: input.actor,
      at: this.clock.now(),
    });
    return agente.nombre;
  }

  private async enviarAviso(ticket: Ticket, agente: Usuario, actor: SessionUser): Promise<boolean> {
    // Sin correo si se lo asignó uno mismo: ya sabe.
    if (agente.uid === actor.uid) return false;
    await this.mandarCorreo(ticket, agente, actor);
    return true;
  }

  private async mandarCorreo(ticket: Ticket, agente: Usuario, actor: SessionUser, recordatorio?: 'otro' | 'propio'): Promise<void> {
    const { asunto, html } = correoAsignacion(ticket, await this.tickets.listarEventos(ticket.id), {
      asignadoPor: actor.nombre,
      baseUrl: this.baseUrl,
      ahora: this.clock.now(),
      ...(recordatorio ? { recordatorio } : {}),
    });
    await this.email.enviar({
      para: [{ email: agente.email.value, nombre: agente.nombre }],
      asunto,
      html,
      tags: ['ticket-asignado', `ticket-${ticket.numero}`],
    });
  }
}
