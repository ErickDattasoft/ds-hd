import type { ITicketRepository } from '../../core/ports/repositories/ITicketRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { IIdGenerator } from '../../core/ports/services/IIdGenerator.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../../core/errors/DomainError.js';
import { Ticket } from '../../core/entities/Ticket.js';
import { registrarEvento } from './efectos.js';
import type { SessionUser } from '../shared/SessionUser.js';
import type { IContadorRepository } from '../../core/ports/repositories/IContadorRepository.js';
import type { IAdjuntoTicketRepository } from '../../core/ports/repositories/IAdjuntoTicketRepository.js';
import { CONTADOR_TICKETS } from './constantes.js';

/**
 * Caso de uso: mandar un ticket a la papelera o restaurarlo. Como en el CRM viejo, su folio no
 * se libera: mientras está en la papelera, un marcador "Ticket eliminado por administrador"
 * ocupa su lugar en la lista; al restaurarlo, el marcador se quita.
 */
export class ArchivarTicketService {
  constructor(
    private readonly tickets: ITicketRepository,
    private readonly ids: IIdGenerator,
    private readonly clock: IClock,
    private readonly contadores?: IContadorRepository,
    private readonly adjuntos?: IAdjuntoTicketRepository,
  ) {}

  /**
   * ¿Se puede «♻️ Eliminar y reusar folio» de este ticket? Solo el del último folio que se dio
   * (si se borra uno de en medio quedaría un hueco o dos tickets con el mismo número).
   */
  async puedeLiberarFolio(actor: SessionUser, ticket: Ticket): Promise<boolean> {
    if (!this.contadores || !actor.permisos.includes('papelera:gestionar')) return false;
    return ticket.numero === (await this.contadores.actual(CONTADOR_TICKETS));
  }

  /**
   * ♻️ Borra por completo el ticket del último folio (también su marcador «eliminado por
   * administrador», sus notas y adjuntos) y regresa el contador: el siguiente ticket nuevo vuelve
   * a usar ese número. Para tickets hechos por error, borrándolos del más nuevo al más viejo.
   * Devuelve el folio liberado.
   */
  async liberarFolio(input: { actor: SessionUser; ticketId: string }): Promise<number> {
    if (!this.contadores || !input.actor.permisos.includes('papelera:gestionar')) {
      throw new ForbiddenError('Solo un administrador puede reusar folios');
    }
    const ticket = await this.tickets.findById(input.ticketId);
    if (!ticket) throw new NotFoundError('Ticket', input.ticketId);
    const ultimo = await this.contadores.actual(CONTADOR_TICKETS);
    if (ticket.numero !== ultimo) {
      throw new ValidationError(
        `Solo se puede reusar el folio del último ticket (#${ultimo}). Bórralos del más nuevo al más viejo.`,
      );
    }
    // El ticket real y su marcador comparten folio: se borran los dos, entre por el que entre.
    const original = ticket.id.endsWith('-eliminado') ? ticket.id.slice(0, -'-eliminado'.length) : ticket.id;
    for (const id of [original, Ticket.idMarcador(original)]) {
      if (!(await this.tickets.findById(id))) continue;
      await this.adjuntos?.eliminarPorTicket(id);
      await this.tickets.eliminar(id);
    }
    await this.contadores.fijar(CONTADOR_TICKETS, ultimo - 1);
    return ultimo;
  }

  async ejecutar(input: { actor: SessionUser; ticketId: string; archivar: boolean }): Promise<void> {
    if (!input.actor.permisos.includes('tickets:eliminar')) {
      throw new ForbiddenError('No puedes archivar tickets');
    }
    const ticket = await this.tickets.findById(input.ticketId);
    if (!ticket) throw new NotFoundError('Ticket', input.ticketId);
    if (ticket.eliminadoPorAdmin) {
      throw new ValidationError('Este folio ya está marcado como eliminado; su ticket original está en la papelera.');
    }

    const ahora = this.clock.now();
    if (input.archivar) ticket.archivar(ahora);
    else ticket.restaurar(ahora);
    await this.tickets.save(ticket);
    if (input.archivar) await this.tickets.save(Ticket.marcadorDe(ticket, ahora));
    else if (await this.tickets.findById(Ticket.idMarcador(ticket.id))) {
      await this.tickets.eliminar(Ticket.idMarcador(ticket.id));
    }
    await registrarEvento(this.tickets, this.ids, ticket.id, {
      tipo: 'nota',
      resumen: input.archivar ? 'Enviado a la papelera' : 'Restaurado de la papelera',
      actor: input.actor,
      at: ahora,
    });
  }
}
