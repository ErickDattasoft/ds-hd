import type { ITicketRepository } from '../../core/ports/repositories/ITicketRepository.js';
import type { IContadorRepository } from '../../core/ports/repositories/IContadorRepository.js';
import type { IConfiguracionRepository } from '../../core/ports/repositories/IConfiguracionRepository.js';
import type { IAdjuntoTicketRepository } from '../../core/ports/repositories/IAdjuntoTicketRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { IIdGenerator } from '../../core/ports/services/IIdGenerator.js';
import type { ILogger } from '../../core/ports/services/ILogger.js';
import type { IWebhookPublisher } from '../../core/ports/services/IWebhookPublisher.js';
import { Ticket } from '../../core/entities/Ticket.js';
import { grupoPorDefecto, horasSlaDe } from '../../core/entities/ConfiguracionTickets.js';
import { parsePrioridad } from '../../core/entities/value-objects/Prioridad.js';
import { ValidationError } from '../../core/errors/DomainError.js';
import { esEstadoFinal } from '../../core/entities/value-objects/EstadoTicket.js';
import { CONTADOR_TICKETS } from './constantes.js';
import { registrarEvento } from './efectos.js';
import { desinflarImagenesDescripcion } from './desinflarImagenesDescripcion.js';
import type { CrearTicketInput } from './dto.js';

/** Caso de uso: crear un ticket (interno, portal o al aceptar uno público). */
export class CrearTicketService {
  constructor(
    private readonly tickets: ITicketRepository,
    private readonly contadores: IContadorRepository,
    private readonly config: IConfiguracionRepository,
    private readonly adjuntos: IAdjuntoTicketRepository,
    private readonly ids: IIdGenerator,
    private readonly clock: IClock,
    private readonly webhooks: IWebhookPublisher,
    private readonly logger: ILogger,
  ) {}

  async ejecutar(input: CrearTicketInput): Promise<Ticket> {
    const cfg = await this.config.obtenerTickets();
    const prioridad = parsePrioridad(input.prioridad);

    if (input.tipo && !cfg.tipos.includes(input.tipo)) {
      throw new ValidationError(`Tipo de ticket no válido: ${input.tipo}`, { tipo: 'No reconocido' });
    }
    const estadoPedido =
      input.estado && cfg.estados.includes(input.estado) ? input.estado : cfg.estadoInicial;
    // Un ticket que nace resuelto o cerrado entra con el estado inicial y se cambia enseguida:
    // así queda con su fecha de resuelto/cerrado y el historial completo.
    const naceFinal = esEstadoFinal(estadoPedido) && !esEstadoFinal(cfg.estadoInicial);
    const estadoInicial = naceFinal ? cfg.estadoInicial : estadoPedido;

    const ahora = input.fechaCreacion ?? this.clock.now();
    // Si el folio ya está ocupado (un ticket o el marcador de uno eliminado), se salta al siguiente:
    // nunca dos tickets con el mismo número.
    let numero = await this.contadores.siguiente(CONTADOR_TICKETS);
    for (let intentos = 0; intentos < 5 && (await this.tickets.findByNumero(numero)); intentos++) {
      numero = await this.contadores.siguiente(CONTADOR_TICKETS);
    }
    // El id se genera aquí (no dentro de Ticket.crear) para poder "desinflar" las imágenes
    // pegadas en la descripción — cada una se sube como adjunto de ESTE ticket antes de
    // construir la entidad, que ya nunca confía en un `src` embebido (ver el porqué en
    // desinflarImagenesDescripcion.ts).
    const id = this.ids.newId();
    const descripcion = await desinflarImagenesDescripcion(
      input.descripcion,
      id,
      { uid: input.actor.uid, nombre: input.actor.nombre },
      this.adjuntos,
      this.ids,
      ahora,
    );

    const ticket = Ticket.crear({
      id,
      numero,
      asunto: input.asunto,
      descripcion,
      tipo: input.tipo || cfg.tipos[0]!,
      prioridad,
      estadoInicial,
      canal: input.canal ?? 'interno',
      sistema: input.sistema ?? null,
      distribuidor: input.actor.distribuidor || input.distribuidor || null,
      // Sin decir grupo (captura rápida, portal, cotización…) entra al de siempre: Soporte.
      grupo: input.grupo === undefined ? grupoPorDefecto(cfg) || null : input.grupo,
      empresaId: input.empresaId ?? null,
      empresaNombre: input.empresaNombre ?? null,
      contactoId: input.contactoId ?? null,
      contactoNombre: input.contactoNombre ?? null,
      contactoCorreo: input.contactoCorreo ?? null,
      solicitadoPor: input.solicitadoPor ?? null,
      canalizadoA: input.canalizadoA ?? null,
      notasInternas: input.notasInternas ?? null,
      cc: input.cc ?? [],
      cco: input.cco ?? [],
      solicitanteUid: input.solicitanteUid ?? null,
      creadoPorUid: input.actor.uid,
      origenPublicoId: input.origenPublicoId ?? null,
      requiereFacturacion: cfg.tiposFacturables.includes(input.tipo),
      estadoFacturacion: input.estadoFacturacion,
      agenda: input.agenda ?? null,
      horasSla: horasSlaDe(cfg, prioridad),
      preTicket: input.preTicket ?? false,
      empresaPorCrear: input.empresaPorCrear ?? false,
      ahora,
    });

    if (input.asignarAlActor && input.actor.esTecnico) {
      ticket.asignar(input.actor.uid, input.actor.nombre, ahora);
    } else if (input.agente?.uid) {
      ticket.asignar(input.agente.uid, input.agente.nombre, ahora);
    }
    if (naceFinal) ticket.cambiarEstado(estadoPedido, cfg.estados, ahora);

    await this.tickets.save(ticket);
    await registrarEvento(this.tickets, this.ids, ticket.id, {
      tipo: 'creacion',
      resumen: `Ticket #${numero} creado (${ticket.canal})`,
      actor: input.actor,
      at: ahora,
    });

    await this.webhooks.publicar({
      evento: ticket.canal === 'interno' ? 'ticket.creado' : 'ticket.creado_cliente',
      canal: 'tickets',
      payload: {
        id: ticket.id,
        numero,
        asunto: ticket.asunto,
        prioridad,
        canal: ticket.canal,
        empresaNombre: ticket.empresaNombre,
      },
    });

    if (ticket.agenda?.recordatorioWhatsapp) {
      await this.webhooks.publicar({
        evento: 'ticket.programado',
        canal: 'tickets',
        payload: {
          id: ticket.id,
          numero,
          asunto: ticket.asunto,
          accion: 'programar',
          fecha: ticket.agenda.fecha,
          hora: ticket.agenda.hora,
          fechaHoraIso: ticket.fechaHoraProgramada?.toISOString() ?? null,
          agenteAsignadoUid: ticket.agenteAsignadoUid,
          agenteAsignadoNombre: ticket.agenteAsignadoNombre,
          empresaNombre: ticket.empresaNombre,
          destinatarioNombres: ticket.agenda.destinatarios ?? [],
        },
      });
    }

    this.logger.info('Ticket creado', { numero, canal: ticket.canal, por: input.actor.uid });
    return ticket;
  }
}
