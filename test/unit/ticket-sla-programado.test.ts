import { describe, expect, it } from 'vitest';
import { Ticket } from '../../src/core/entities/Ticket.js';
import { ticketVM } from '../../src/interfaces/http/presenters/TicketPresenter.js';

describe('SLA de un ticket programado, como se muestra', () => {
  const t = new Ticket({
    id: 't1', numero: 1165, asunto: 'Comercial Start', descripcion: 'Actualizar', tipo: 'General', estado: 'Abierto',
    prioridad: 'Media', canal: 'interno', abiertoEn: new Date('2026-12-29T21:46:00Z'),
    agenda: { fecha: '2027-01-04', hora: '10:00', recordatorioWhatsapp: false },
  });

  it('antes de la fecha dice cuándo empieza; después cuenta sus 24 h desde ahí', () => {
    const antes = ticketVM(t, new Date('2026-12-31T18:00:00Z'));
    expect(antes.slaPorEmpezar).toBe(true);
    expect(antes.slaEstado).toBe('ok');
    expect(antes.slaCorto).toBe('📅 Programado 4 ene');
    expect(antes.slaTexto).toContain('cuenta desde el 4 ene');
    const despues = ticketVM(t, new Date('2027-01-04T18:00:00Z')); // 2 h después
    expect(despues.slaPorEmpezar).toBe(false);
    expect(despues.slaTexto).toBe('22h 0m restantes');
    expect(ticketVM(t, new Date('2027-01-05T17:00:00Z')).slaEstado).toBe('vencido');
  });
});
