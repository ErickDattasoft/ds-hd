import { describe, expect, it } from 'vitest';
import { destinatariosTicket } from '../../src/application/tickets/notificacionTicket.js';
import { Ticket } from '../../src/core/entities/Ticket.js';

const ahora = new Date('2026-12-21T16:00:00Z');
const nuevo = (extra: Partial<Parameters<typeof Ticket.crear>[0]> = {}) =>
  Ticket.crear({
    id: 't1', numero: 1, asunto: 'Instalación', descripcion: 'Instalar Contabilidad', tipo: 'General',
    prioridad: 'Media', estadoInicial: 'Abierto', canal: 'interno', ahora, ...extra,
  } as Parameters<typeof Ticket.crear>[0]);

describe('🆕 «Sin empresa creada»', () => {
  it('al cliente no le llega nada (ni Para, ni CC, ni CCO del ticket); al equipo sí', () => {
    const d = destinatariosTicket(
      { contactoCorreo: 'laura@emeritas.mx', contactoNombre: 'Laura', cc: ['jefe@emeritas.mx'], cco: ['oculto@emeritas.mx'], empresaPorCrear: true },
      ['soporte@dattasoft.mx'],
      'agente@dattasoft.mx',
    );
    const todos = [...d.para, ...d.cc, ...d.cco].map((x) => x.email);
    expect(todos).toEqual(['soporte@dattasoft.mx', 'agente@dattasoft.mx']);
    expect(d).toMatchObject({ sinContacto: true, sinEmpresaCreada: true });
  });

  it('sin la marca, todo sigue igual (p. ej. tickets migrados sin empresa ligada)', () => {
    const d = destinatariosTicket({ contactoCorreo: 'laura@emeritas.mx', contactoNombre: 'Laura' }, ['soporte@dattasoft.mx'], null);
    expect(d.para[0]!.email).toBe('laura@emeritas.mx');
  });

  it('la marca solo vale con nombre y sin empresa ligada; se quita al ligar o al elegir una empresa', () => {
    expect(nuevo({ empresaNombre: 'Emeritas', empresaPorCrear: true }).empresaPorCrear).toBe(true);
    expect(nuevo({ empresaNombre: 'Emeritas', empresaId: 'e1', empresaPorCrear: true }).empresaPorCrear).toBe(false);
    expect(nuevo({ empresaPorCrear: true }).empresaPorCrear).toBe(false);

    const t = nuevo({ empresaNombre: 'Emeritas', empresaPorCrear: true });
    t.ligarEmpresa('e9', 'Emeritas', ahora);
    expect(t).toMatchObject({ empresaId: 'e9', empresaPorCrear: false });
  });

  it('al editar: nombre nuevo que no existe la pone; mismo nombre la respeta; elegir empresa la quita', () => {
    const base = { asunto: 'Instalación', descripcion: 'Instalar Contabilidad', tipo: 'General', sistema: null, prioridad: 'Media' as const,
      grupo: null, contactoNombre: null, contactoCorreo: null, cc: [], cco: [] };
    const viejo = nuevo({ empresaNombre: 'Ferretería X' }); // migrado: sin marca
    viejo.editarDatos({ ...base, empresaId: null, empresaNombre: 'Ferretería X' }, ahora);
    expect(viejo.empresaPorCrear).toBe(false);
    viejo.editarDatos({ ...base, empresaId: null, empresaNombre: 'Cliente Nuevo' }, ahora);
    expect(viejo.empresaPorCrear).toBe(true);
    viejo.editarDatos({ ...base, empresaId: 'e1', empresaNombre: 'Cliente Nuevo' }, ahora);
    expect(viejo.empresaPorCrear).toBe(false);
  });
});
