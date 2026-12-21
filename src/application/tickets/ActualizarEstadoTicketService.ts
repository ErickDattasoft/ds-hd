import type { ITicketRepository } from '../../core/ports/repositories/ITicketRepository.js';
import type { IConfiguracionRepository } from '../../core/ports/repositories/IConfiguracionRepository.js';
import type { IUsuarioRepository } from '../../core/ports/repositories/IUsuarioRepository.js';
import type { IClock } from '../../core/ports/services/IClock.js';
import type { IIdGenerator } from '../../core/ports/services/IIdGenerator.js';
import type { ILogger } from '../../core/ports/services/ILogger.js';
import type { IEmailSender } from '../../core/ports/services/IEmailSender.js';
import type { IWebhookPublisher } from '../../core/ports/services/IWebhookPublisher.js';
import type { Ticket } from '../../core/entities/Ticket.js';
import { avisaCliente, copiaAgenteSiQuiere, correosAvisoCerrado, correosAvisoFacturado, correosCopia } from '../../core/entities/ConfiguracionTickets.js';
import { esFacturacionCompletada } from '../../core/entities/value-objects/EstadoFacturacion.js';
import { ForbiddenError, NotFoundError } from '../../core/errors/DomainError.js';
import { publicarNotaInterna, registrarEvento } from './efectos.js';
import { avisarSiQuedoCerradoYFacturado } from './cerradoFacturado.js';
import { escaparHtml, historialActividadHtml } from './historialCorreo.js';
import { destinatariosTicket, folioFacturaHtml } from './notificacionTicket.js';
import type { EncuestaSatisfaccionService } from './EncuestaSatisfaccionService.js';
import type { CambiarEstadoInput } from './dto.js';
import { ticketVisiblePara } from './alcance.js';

/**
 * Caso de uso: cambiar el estado de un ticket, con los efectos colaterales del ciclo de vida
 * (primera respuesta, correos y webhooks de resuelto/cerrado).
 */
export class ActualizarEstadoTicketService {
  constructor(
    private readonly tickets: ITicketRepository,
    private readonly config: IConfiguracionRepository,
    private readonly usuarios: IUsuarioRepository,
    private readonly ids: IIdGenerator,
    private readonly clock: IClock,
    private readonly email: IEmailSender,
    private readonly webhooks: IWebhookPublisher,
    private readonly logger: ILogger,
    private readonly encuesta?: EncuestaSatisfaccionService,
  ) {}

  async ejecutar(input: CambiarEstadoInput): Promise<Ticket> {
    const ticket = await this.tickets.findById(input.ticketId);
    if (!ticket) throw new NotFoundError('Ticket', input.ticketId);

    this.verificarPermiso(ticket, input);

    const cfg = await this.config.obtenerTickets();
    const ahora = this.clock.now();

    const cumpliaAntes = ticket.esCerrado && esFacturacionCompletada(ticket.facturacion.estado);
    const resultado = ticket.cambiarEstado(input.nuevoEstado, cfg.estados, ahora);
    if (input.actor.esStaff) ticket.registrarPrimeraRespuesta(ahora);

    await this.tickets.save(ticket);
    await registrarEvento(this.tickets, this.ids, ticket.id, {
      tipo: 'cambio_estado',
      resumen: `Estado: ${resultado.anterior} → ${resultado.nuevo}`,
      actor: input.actor,
      at: ahora,
    });
    await avisarSiQuedoCerradoYFacturado({
      tickets: this.tickets,
      ids: this.ids,
      webhooks: this.webhooks,
      email: this.email,
      correosNotificacion: correosAvisoFacturado(cfg),
      ticket,
      cumpliaAntes,
      cumpleAhora: resultado.quedoCerrado && esFacturacionCompletada(ticket.facturacion.estado),
      ahora,
    });

    await this.webhooks.publicar({
      evento: 'ticket.estado_cambiado',
      canal: 'tickets',
      payload: {
        id: ticket.id,
        numero: ticket.numero,
        asunto: ticket.asunto,
        empresaNombre: ticket.empresaNombre,
        estadoAnterior: resultado.anterior,
        estadoNuevo: resultado.nuevo,
        por: input.actor.nombre,
      },
    });

    if (input.nota?.trim()) {
      await this.tickets.agregarNota(ticket.id, {
        id: this.ids.newId(),
        tipo: 'interna',
        cuerpo: input.nota.trim(),
        autorUid: input.actor.uid,
        autorNombre: input.actor.nombre,
        createdAt: ahora,
      });
      await publicarNotaInterna(this.webhooks, ticket, input.nota, input.actor.nombre);
    }

    if (resultado.quedoResuelto || resultado.quedoCerrado) {
      await this.notificarCierre(ticket, resultado.quedoCerrado ? 'cerrado' : 'resuelto', input, ahora);
    } else if ((cfg.avisarClienteEstados ?? []).includes(resultado.nuevo)) {
      await this.notificarAvance(ticket, resultado.nuevo, input, ahora, resultado.anterior);
    }

    this.logger.info('Estado de ticket actualizado', {
      numero: ticket.numero,
      de: resultado.anterior,
      a: resultado.nuevo,
      por: input.actor.uid,
    });
    return ticket;
  }

  /** Correo del agente asignado para la copia interna; si no hay agente, el de quien actúa. */
  private async emailAgenteOActor(ticket: Ticket, emailActor: string): Promise<string> {
    if (!ticket.agenteAsignadoUid) return emailActor;
    const agente = await this.usuarios.findByUid(ticket.agenteAsignadoUid);
    return agente?.email.value ?? emailActor;
  }

  private verificarPermiso(ticket: Ticket, input: CambiarEstadoInput): void {
    if (!input.actor.permisos.includes('tickets:cambiar_estado')) {
      throw new ForbiddenError('No puedes cambiar el estado de tickets');
    }
    if (!ticketVisiblePara(ticket, input.actor)) {
      throw new ForbiddenError('Solo puedes cambiar el estado de tickets asignados a ti');
    }
  }

  /** Correo de avance al cliente cuando el ticket entra a un estado marcado en Configuración. */
  private async notificarAvance(
    ticket: Ticket,
    estado: string,
    input: CambiarEstadoInput,
    ahora: Date,
    anterior?: string,
  ): Promise<void> {
    const cfg = await this.config.obtenerTickets();
    // 👤 Apagado para el CLIENTE en Configuración: no sale el aviso de avance (era para él).
    if (!avisaCliente(cfg, 'avances')) return;
    const copiaInterna = copiaAgenteSiQuiere(cfg, await this.emailAgenteOActor(ticket, input.actor.email), 'avances');
    const dest = destinatariosTicket(ticket, correosCopia(cfg, 'avances'), copiaInterna, cfg.correosNotificacion);
    // Sin correo de contacto no hay a quién avisarle el avance (al equipo no le sirve otra copia).
    if (dest.sinContacto || dest.para.length === 0) return;

    const historial = historialActividadHtml(await this.tickets.listarEventos(ticket.id), 'cliente');
    await this.email.enviar({
      para: dest.para,
      ...(dest.cc.length ? { cc: dest.cc } : {}),
      ...(dest.cco.length ? { cco: dest.cco } : {}),
      ...(dest.responderA ? { responderA: dest.responderA } : {}),
      // "[Ticket #N]" en el asunto: si el cliente contesta, su respuesta regresa a este ticket.
      asunto: `[Ticket #${ticket.numero}] ${ticket.asunto}`,
      html:
        `<p>📌 Actualización de tu ticket <strong>#${ticket.numero} — ${escaparHtml(ticket.asunto)}</strong>:</p>` +
        `<p style="background:#f0fdf4;color:#166534;padding:10px 14px;border-radius:6px">Estado: ` +
        `${anterior ? `<strong>${escaparHtml(anterior)}</strong> → ` : ''}<strong>${escaparHtml(estado)}</strong></p>` +
        `${ticket.agenteAsignadoNombre ? `<p>Lo atiende: ${escaparHtml(ticket.agenteAsignadoNombre)}.</p>` : ''}${folioFacturaHtml(ticket)}${historial}` +
        '<p>Puedes responder a este correo para agregar información.</p>',
      tags: ['ticket-avance', `ticket-${ticket.numero}`],
    });
    await registrarEvento(this.tickets, this.ids, ticket.id, {
      tipo: 'correo',
      resumen: `Correo de avance ("${estado}") enviado a ${dest.para.map((p) => p.email).join(', ')}`,
      actor: null,
      at: ahora,
    });
  }

  private async notificarCierre(
    ticket: Ticket,
    tipo: 'resuelto' | 'cerrado',
    input: CambiarEstadoInput,
    ahora: Date,
  ): Promise<void> {
    await this.webhooks.publicar({
      evento: `ticket.${tipo}`,
      canal: 'tickets',
      payload: { id: ticket.id, numero: ticket.numero, tipo: ticket.tipo, empresaId: ticket.empresaId },
    });

    const cfg = await this.config.obtenerTickets();
    // El agente también respeta su casilla «✔️ Cerrado» si está en la tabla.
    const copiaInterna = copiaAgenteSiQuiere(cfg, await this.emailAgenteOActor(ticket, input.actor.email), 'cerrado');
    // Copia del cierre: solo quien marcó «✔️ Cerrado» en Configuración → Tickets.
    // 👤 Apagado para el CLIENTE en Configuración: el aviso de cierre solo le llega al equipo.
    const alCliente = avisaCliente(cfg, 'cerrado');
    const dest = destinatariosTicket(
      alCliente ? ticket : { contactoCorreo: null, contactoNombre: null },
      correosAvisoCerrado(cfg),
      copiaInterna,
      cfg.correosNotificacion,
    );
    if (dest.para.length === 0) return;

    const historial = historialActividadHtml(await this.tickets.listarEventos(ticket.id), 'cliente');
    const avisoSinContacto = !alCliente
      ? `<p style="background:#eef2ff;color:#3730a3;padding:8px 12px;border-radius:6px">ℹ️ Aviso solo para el equipo: el correo de cierre al cliente está apagado (Configuración → Tickets).</p>`
      : dest.sinEmpresaCreada
        ? `<p style="background:#e0f2fe;color:#075985;padding:8px 12px;border-radius:6px">🆕 Ticket <strong>sin empresa creada</strong> — no se le manda correo al cliente; este aviso solo llegó al equipo.</p>`
        : dest.sinContacto
        ? `<p style="background:#fef3c7;color:#92400e;padding:8px 12px;border-radius:6px">⚠️ El contacto del ticket no tiene correo — este aviso solo llegó al equipo.</p>`
        : '';
    await this.email.enviar({
      para: dest.para,
      ...(dest.cc.length ? { cc: dest.cc } : {}),
      ...(dest.cco.length ? { cco: dest.cco } : {}),
      ...(dest.responderA ? { responderA: dest.responderA } : {}),
      asunto: `[Ticket #${ticket.numero}] ${ticket.asunto}`,
      html: `${avisoSinContacto}<p>El ticket <strong>#${ticket.numero} — ${escaparHtml(ticket.asunto)}</strong> fue marcado como <strong>${tipo}</strong>.</p>${folioFacturaHtml(ticket)}${historial}${
        this.encuesta && !dest.sinContacto ? this.encuesta.bloqueCorreo(ticket) : ''
      }`,
      tags: [`ticket-${tipo}`, `ticket-${ticket.numero}`],
    });
    await registrarEvento(this.tickets, this.ids, ticket.id, {
      tipo: 'correo',
      resumen: `Correo de "${tipo}" enviado a ${dest.para.map((p) => p.email).join(', ')}`,
      actor: null,
      at: ahora,
    });
  }
}
