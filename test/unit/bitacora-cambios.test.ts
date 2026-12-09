import { describe, expect, it } from 'vitest';
import { cambiosPorMes } from '../../src/infrastructure/content/cambiosTipos.js';
import { CAMBIOS_CRM } from '../../src/infrastructure/content/cambiosGenerados.js';

describe('📝 Bitácora de cambios (Acerca de)', () => {
  it('agrupa por mes y por día, del más reciente al más viejo', () => {
    const meses = cambiosPorMes([
      { fecha: '2026-12-09', tipo: 'nuevo', area: 'tickets', texto: 'Volver' },
      { fecha: '2026-12-09', tipo: 'arreglo', area: '', texto: 'Excel' },
      { fecha: '2026-12-02', tipo: 'mejora', area: '', texto: 'Más rápido' },
      { fecha: '2026-11-30', tipo: 'nuevo', area: 'eventos', texto: 'Posada' },
    ]);
    expect(meses.map((m) => [m.mes, m.total])).toEqual([['Diciembre 2026', 3], ['Noviembre 2026', 1]]);
    expect(meses[0]!.dias.map((d) => [d.etiqueta, d.cambios.length])).toEqual([['9 de diciembre', 2], ['2 de diciembre', 1]]);
  });

  it('la lista generada trae cambios y solo de los tipos que se muestran', () => {
    expect(CAMBIOS_CRM.length).toBeGreaterThan(0);
    expect(CAMBIOS_CRM.every((c) => ['nuevo', 'arreglo', 'mejora'].includes(c.tipo) && /^\d{4}-\d{2}-\d{2}$/.test(c.fecha))).toBe(true);
  });
});
