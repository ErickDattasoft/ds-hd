import type { ITicketQueries } from '../../core/ports/repositories/ITicketQueries.js';
import type { ITicketRepository } from '../../core/ports/repositories/ITicketRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { IIdGenerator } from '../../core/ports/services/IIdGenerator.js';
import type { SessionUser } from '../shared/SessionUser.js';
import { registrarEvento } from './efectos.js';

/** Nombre comparable: mayúsculas, sin acentos, sin signos ni espacios de más. */
function clave(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9Ñ]+/g, ' ')
    .trim();
}

/**
 * 🆕 Al dar de alta una empresa, los tickets «Sin empresa creada» que se capturaron con ese mismo
 * nombre quedan ligados a ella (y desde ahí ya le pueden llegar correos al cliente).
 */
export class LigarTicketsEmpresaService {
  constructor(
    private readonly queries: ITicketQueries,
    private readonly tickets: ITicketRepository,
    private readonly ids: IIdGenerator,
    private readonly clock: IClock,
  ) {}

  /** Liga los tickets pendientes con el nombre de `empresa`; devuelve cuántos ligó. */
  async ligar(actor: SessionUser, empresa: { id: string; nombre: string }): Promise<number> {
    const buscada = clave(empresa.nombre);
    if (!buscada) return 0;
    const pendientes = await this.queries.listar({ empresaPorCrear: true });
    const ahora = this.clock.now();
    let ligados = 0;
    for (const t of pendientes) {
      if (!t.empresaNombre || clave(t.empresaNombre) !== buscada) continue;
      const ticket = await this.tickets.findById(t.id);
      if (!ticket?.empresaPorCrear) continue;
      ticket.ligarEmpresa(empresa.id, empresa.nombre, ahora);
      await this.tickets.save(ticket);
      await registrarEvento(this.tickets, this.ids, ticket.id, {
        tipo: 'nota',
        resumen: `Ligado a la empresa ${empresa.nombre} (recién dada de alta)`,
        actor,
        at: ahora,
      });
      ligados++;
    }
    return ligados;
  }
}
