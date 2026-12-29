import type { Ticket } from '../../core/entities/Ticket.js';
import type { EventoTicket } from '../../core/entities/NotaTicket.js';
import { descripcionSinFirma } from '../../core/entities/value-objects/descripcionHtml.js';
import { ZONA_MEXICO, datetimeLocalMexico, instanteMexico } from '../../core/entities/value-objects/horaMexico.js';
import { linkGoogleCalendar, type CitaCalendario } from '../shared/calendario.js';
import { imagenesParaCorreo, quitarImagenesDescripcion } from './descripcionImagenes.js';
import { escaparHtml as esc, historialActividadHtml } from './historialCorreo.js';

const HORA_MS = 3_600_000;
/** Horario de oficina para proponer la cita (hora de México, lunes a viernes). */
const ABRE = 9;
const CIERRA = 18;

const FMT_CITA = new Intl.DateTimeFormat('es-MX', { dateStyle: 'full', timeStyle: 'short', timeZone: ZONA_MEXICO });

/** La siguiente hora en punto de lunes a viernes, de 9:00 a 18:00 (que quepa una cita de 1 h). */
export function siguienteHoraHabil(ahora: Date): Date {
  let t = new Date((Math.floor(ahora.getTime() / HORA_MS) + 1) * HORA_MS);
  for (;;) {
    const local = datetimeLocalMexico(t);
    const fecha = local.slice(0, 10);
    const hora = Number(local.slice(11, 13));
    const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay();
    if (dia !== 0 && dia !== 6) {
      if (hora < ABRE) return instanteMexico(fecha, '09:00');
      if (hora < CIERRA) return t;
    }
    // A las 0:00 del día siguiente (hora de México) y se vuelve a revisar.
    t = new Date(instanteMexico(fecha, '00:00').getTime() + 24 * HORA_MS);
  }
}

/** URL del ticket en el CRM. */
const urlTicket = (t: Pick<Ticket, 'id'>, baseUrl: string): string => `${baseUrl.replace(/\/+$/, '')}/app/tickets/${t.id}`;

/**
 * Cita de 1 hora para atender el ticket: siempre a la fecha y hora de «📅 Programar atención» si
 * las tiene (aunque ya hayan pasado); si no, la siguiente hora hábil.
 */
export function citaDeTicket(ticket: Ticket, baseUrl: string, ahora: Date): CitaCalendario {
  const programada = ticket.fechaHoraProgramada;
  const texto = descripcionSinFirma(ticket.descripcion).split(' | ').join('\n');
  return {
    uid: `ticket-${ticket.id}`,
    titulo: `🎫 #${ticket.numero}${ticket.empresaNombre ? ` ${ticket.empresaNombre}` : ''} — ${ticket.asunto}`,
    inicio: programada ?? siguienteHoraHabil(ahora),
    duracionMs: HORA_MS,
    detalle: [
      `Ticket: ${urlTicket(ticket, baseUrl)}`,
      ticket.contactoNombre ? `Contacto: ${ticket.contactoNombre}` : '',
      ticket.solicitadoPor ? `Solicitado por: ${ticket.solicitadoPor}` : '',
      `Prioridad: ${ticket.prioridad}`,
      '',
      // Recortado: todo esto viaja dentro del link y uno muy largo no abre.
      texto.length > 600 ? `${[...texto].slice(0, 600).join('')}…` : texto,
    ]
      .filter((r, i) => r || i === 4)
      .join('\n'),
    avisoMinutos: 30,
  };
}

/** Botón que se ve igual en Gmail, Outlook y Zoho (tabla con estilos en línea). */
const boton = (texto: string, url: string, fondo: string): string =>
  `<table role="presentation" cellspacing="0" cellpadding="0" style="display:inline-table;margin:0 8px 8px 0"><tr><td style="background:${fondo};border-radius:6px"><a href="${esc(url)}" target="_blank" style="display:inline-block;padding:10px 16px;color:#ffffff;font-family:sans-serif;font-size:14px;font-weight:bold;text-decoration:none">${texto}</a></td></tr></table>`;

const fila = (k: string, v: string | null | undefined): string =>
  v
    ? `<tr><td style="padding:6px 12px;font-weight:bold;background:#f3f4f6;color:#111827;width:130px">${k}</td><td style="padding:6px 12px">${esc(v)}</td></tr>`
    : '';

/** Asunto y cuerpo del correo «📌 Te asignaron el ticket» para el agente (interno, nunca al cliente). */
export function correoAsignacion(
  ticket: Ticket,
  eventos: readonly EventoTicket[],
  opts: {
    asignadoPor: string;
    baseUrl: string;
    ahora: Date;
    /** Mandado a mano con «📌 Mandar aviso al agente»: a otro (`otro`) o a uno mismo (`propio`). */
    recordatorio?: 'otro' | 'propio';
  },
): { asunto: string; html: string } {
  const cita = citaDeTicket(ticket, opts.baseUrl, opts.ahora);
  const url = urlTicket(ticket, opts.baseUrl);
  const programado = ticket.fechaHoraProgramada !== null;
  const yaPaso = programado && cita.inicio < opts.ahora;
  const quien = `<strong>${esc(opts.asignadoPor)}</strong>`;
  const motivo =
    opts.recordatorio === 'propio'
      ? 'Tienes asignado este ticket.'
      : opts.recordatorio === 'otro'
        ? `${quien} te recuerda que tienes asignado este ticket.`
        : `${quien} te asignó este ticket para que le des seguimiento.`;
  const cuando = esc(FMT_CITA.format(cita.inicio));
  const descripcion = opts.baseUrl
    ? imagenesParaCorreo(ticket.descripcion, opts.baseUrl).html
    : quitarImagenesDescripcion(ticket.descripcion);
  return {
    // A propósito sin «Ticket #N» junto: contestar este aviso interno NO debe publicarse en la
    // conversación que ve el cliente (ver numeroTicketDeAsunto).
    asunto: `📌 ${opts.recordatorio ? 'Tienes asignado' : 'Te asignaron'} un ticket: #${ticket.numero}${ticket.empresaNombre ? ` — ${ticket.empresaNombre}` : ''} — ${ticket.asunto}`,
    html: `<p style="background:#e0e7ff;color:#3730a3;padding:10px 14px;border-radius:6px;font-family:sans-serif;font-size:15px">📌 ${motivo}</p>
    <h2 style="font-family:sans-serif">#${ticket.numero} — ${esc(ticket.asunto)}</h2>
    <div>${boton('🎫 Abrir ticket', url, '#4f46e5')}${boton('📅 Agregar a Google Calendar', linkGoogleCalendar(cita), '#15803d')}${boton('📅 Outlook / Apple', `${url}/calendario.ics`, '#475569')}</div>
    <p style="font-family:sans-serif;font-size:13px;color:#64748b;margin:4px 0 16px">${
      programado
        ? `Atención programada: <strong>${cuando}</strong>${yaPaso ? ' ⚠️ Esa fecha ya pasó: cámbiala antes de guardar.' : ''}`
        : `Sin fecha programada: el calendario propone <strong>${cuando}</strong>; cámbiala antes de guardar.`
    }</p>
    <table style="border-collapse:collapse;font-family:sans-serif;font-size:14px">
      ${fila('Empresa', ticket.empresaNombre)}
      ${fila('Contacto', ticket.contactoNombre)}
      ${fila('Correo', ticket.contactoCorreo)}
      ${fila('Solicitado por', ticket.solicitadoPor)}
      ${fila('Tipo', ticket.tipo)}
      ${fila('Sistema', ticket.sistema)}
      ${fila('Prioridad', ticket.prioridad)}
      ${fila('Estado', ticket.estado)}
    </table>
    <h3 style="font-family:sans-serif;margin-top:16px">Descripción</h3>
    <div style="background:#f9fafb;color:#111827;padding:12px;border-radius:6px;font-family:sans-serif;white-space:pre-wrap">${descripcion}</div>
    ${historialActividadHtml(eventos, 'interno')}`,
  };
}
