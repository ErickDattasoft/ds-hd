import { describe, expect, it } from 'vitest';
import { archivoIcs } from '../../src/application/shared/calendario.js';
import { citaDeTicket, correoAsignacion, siguienteHoraHabil } from '../../src/application/tickets/avisoAsignacion.js';
import { numeroTicketDeAsunto } from '../../src/core/entities/ConfiguracionCorreoEntrante.js';
import { Ticket } from '../../src/core/entities/Ticket.js';

const AHORA = new Date('2026-12-29T21:46:00Z'); // martes 3:46 p.m. en México
const BASE = 'https://crm.test';
const ticket = (over: Record<string, unknown> = {}) =>
  new Ticket({
    id: 't1', numero: 1165, asunto: 'Actualización <Start>', descripcion: '<p>Actualizar & revisar</p>', tipo: 'General',
    estado: 'Abierto', prioridad: 'Media', canal: 'interno', empresaNombre: 'INSTITUTO', contactoNombre: 'Luis', ...over,
  });

describe('siguienteHoraHabil (hora de México, lunes a viernes 9 a 18)', () => {
  it.each([
    ['en horario → la siguiente hora en punto', '2026-12-29T21:46:00Z', '2026-12-29T22:00:00.000Z'],
    ['de madrugada → 9:00 del mismo día', '2026-12-29T10:00:00Z', '2026-12-29T15:00:00.000Z'],
    ['después de las 5 → 9:00 del día siguiente', '2026-12-29T23:30:00Z', '2026-12-30T15:00:00.000Z'],
    ['de noche (ya es otro día en UTC)', '2026-12-30T03:00:00Z', '2026-12-30T15:00:00.000Z'],
    ['viernes en la tarde → lunes 9:00', '2027-01-08T23:30:00Z', '2027-01-11T15:00:00.000Z'],
    ['domingo → lunes 9:00', '2027-01-10T18:00:00Z', '2027-01-11T15:00:00.000Z'],
  ])('%s', (_n, ahora, esperado) => {
    expect(siguienteHoraHabil(new Date(ahora)).toISOString()).toBe(esperado);
  });
});

describe('correo de asignación', () => {
  it('la cita usa siempre la fecha y hora del ticket, aunque ya hayan pasado (y el correo lo dice)', () => {
    const agenda = (fecha: string) => ({ agenda: { fecha, hora: '10:00', recordatorioWhatsapp: false } });
    expect(citaDeTicket(ticket(agenda('2026-12-31')), BASE, AHORA).inicio.toISOString()).toBe('2026-12-31T16:00:00.000Z');
    expect(citaDeTicket(ticket(agenda('2026-12-01')), BASE, AHORA).inicio.toISOString()).toBe('2026-12-01T16:00:00.000Z');
    const correo = (f: string) => correoAsignacion(ticket(agenda(f)), [], { asignadoPor: 'GABY', baseUrl: BASE, ahora: AHORA }).html;
    expect(correo('2026-12-01')).toContain('Esa fecha ya pasó');
    expect(correo('2026-12-31')).not.toContain('Esa fecha ya pasó');
  });

  it('trae quién asignó, los botones y todo escapado', () => {
    const { asunto, html } = correoAsignacion(ticket(), [], { asignadoPor: 'GABY', baseUrl: BASE, ahora: AHORA });
    expect(asunto).toContain('Te asignaron un ticket: #1165 — INSTITUTO');
    // Es un aviso interno: contestarlo no debe publicar un mensaje que vea el cliente.
    expect(numeroTicketDeAsunto(`Re: ${asunto}`)).toBeNull();
    expect(html).toContain('<strong>GABY</strong>');
    expect(html).toContain('Actualización &lt;Start&gt;');
    expect(html).toContain(`href="${BASE}/app/tickets/t1"`);
    expect(html).toContain(`href="${BASE}/app/tickets/t1/calendario.ics"`);
    const link = /href="(https:\/\/calendar\.google\.com[^"]+)"/.exec(html)![1]!.replace(/&amp;/g, '&');
    const p = new URL(link).searchParams;
    expect(p.get('dates')).toBe('20261229T220000Z/20261229T230000Z');
    expect(p.get('text')).toContain('#1165 INSTITUTO');
    expect(p.get('details')).toContain(`${BASE}/app/tickets/t1`);
    expect(p.get('details')).toContain('Actualizar & revisar');
  });

  it('.ics con aviso 30 minutos antes', () => {
    const ics = archivoIcs(citaDeTicket(ticket(), BASE, AHORA), AHORA);
    expect(ics).toContain('DTSTART:20261229T220000Z');
    expect(ics).toContain('TRIGGER:-PT30M');
  });
});
