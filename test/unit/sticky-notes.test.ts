import { describe, expect, it } from 'vitest';
import { leerTablaSqlite, SqliteInvalidoError } from '../../src/application/notas/lectorSqlite.js';
import { leerNotasSticky } from '../../src/application/notas/stickyNotes.js';
import { NotasPersonalesService } from '../../src/application/notas/NotasPersonalesService.js';
import { InMemoryNotaPersonalRepository } from '../fakes/InMemoryNotaPersonalRepository.js';
import { stickyDb } from '../helpers/stickyDb.js';

const DIA = (d: number, h = 12) => Date.UTC(2026, 11, d, h);

describe('🗒️ Lector de Sticky Notes', () => {
  it('lee texto, color, fechas y borradas; salta las tarjetas de bienvenida', () => {
    const db = stickyDb([
      { id: 'a', parrafos: ['CANUL - ALFONSO 21/12/2026', '', 'No abre "Nóminas"'], color: 'Purple', createdAt: DIA(21), lastModified: DIA(21, 15) },
      { id: 'b', parrafos: ['comprar tóner', 'hojas'], color: 'Charcoal', bullets: true },
      { id: 'c', parrafos: ['vieja'], deleted: true },
      { id: 'd', parrafos: ['Bienvenido a Sticky Notes'], teaching: true },
      { id: 'e', parrafos: ['', ''] },
    ]);
    const notas = leerNotasSticky([db]);
    expect(notas.map((n) => n.id).sort()).toEqual(['a', 'b', 'c']);
    const a = notas.find((n) => n.id === 'a')!;
    expect(a).toMatchObject({ texto: 'CANUL - ALFONSO 21/12/2026\n\nNo abre "Nóminas"', color: 'morado', borrada: false });
    expect(a.creadaEn.toISOString()).toBe(new Date(DIA(21)).toISOString());
    expect(a.modificadaEn.toISOString()).toBe(new Date(DIA(21, 15)).toISOString());
    expect(notas.find((n) => n.id === 'b')).toMatchObject({ texto: '• comprar tóner\n• hojas', color: 'gris' });
    expect(notas.find((n) => n.id === 'c')!.borrada).toBe(true);
  });

  it('notas largas (páginas de desborde) y muchas notas (árbol de varias páginas)', () => {
    const larga = Array.from({ length: 400 }, (_, i) => `Renglón ${i} con acentos áéíóú ñ y emoji 🎫`);
    const muchas = Array.from({ length: 300 }, (_, i) => ({ id: `n${String(i).padStart(3, '0')}`, parrafos: [`Nota ${i}`, 'x'.repeat(300)] }));
    const db = stickyDb([{ id: 'larga', parrafos: larga }, ...muchas]);
    expect(db.length).toBeGreaterThan(40_000);
    const notas = leerNotasSticky([db]);
    expect(notas).toHaveLength(301);
    expect(notas.find((n) => n.id === 'larga')!.texto).toBe(larga.join('\n'));
    expect(notas.find((n) => n.id === 'n299')!.texto).toContain('Nota 299');
  });

  it('acepta el JSON normal (sin comillas dobladas) y junta la misma nota de dos archivos (gana la más nueva)', () => {
    const vieja = stickyDb([{ id: 'a', parrafos: ['versión vieja'], lastModified: DIA(1) }], { comillasDobladas: false });
    const nueva = stickyDb([{ id: 'a', parrafos: ['versión nueva'], lastModified: DIA(5) }]);
    expect(leerNotasSticky([nueva, vieja])).toEqual([expect.objectContaining({ id: 'a', texto: 'versión nueva' })]);
    expect(leerNotasSticky([vieja, nueva])).toEqual([expect.objectContaining({ id: 'a', texto: 'versión nueva' })]);
  });

  it('rechaza archivos que no son SQLite o no son de Sticky Notes', () => {
    expect(() => leerNotasSticky([new TextEncoder().encode('hola, no soy una base'.repeat(40))])).toThrow(SqliteInvalidoError);
    const db = stickyDb([]);
    expect(leerTablaSqlite(db, 'notes')).toEqual([]);
    expect(() => leerTablaSqlite(db, 'no_existe')).toThrow(/no tiene la tabla/);
  });
});

describe('🗒️ Traer notas de Sticky Notes a Mis notas', () => {
  const persona = { uid: 'u1', nombre: 'Erick' };
  let reloj = new Date(DIA(22));
  const crear = () => {
    const repo = new InMemoryNotaPersonalRepository();
    let n = 0;
    const svc = new NotasPersonalesService(repo, { newId: () => `id${++n}`, newToken: () => 'tok' }, { now: () => reloj });
    return { repo, svc };
  };
  const nota = (id: string, texto: string, mod: number, extra: object = {}) => ({
    id, texto, color: 'verde' as const, creadaEn: new Date(DIA(1)), modificadaEn: new Date(mod), borrada: false, ...extra,
  });

  it('agrega nuevas, actualiza cambiadas, no escribe si nada cambió y respeta «Traer desde»', async () => {
    reloj = new Date(DIA(22));
    const { repo, svc } = crear();
    const r1 = await svc.sincronizarSticky(persona, [nota('s1', 'uno', DIA(10)), nota('s2', 'dos', DIA(3))], new Date(DIA(5)));
    expect(r1).toMatchObject({ nuevas: 1, anteriores: 1 });
    const [n1] = repo.porUid.get('u1')!;
    expect(n1).toMatchObject({ texto: 'uno', color: 'verde', sticky: { id: 's1' } });
    expect(n1!.creadaEn.toISOString()).toBe(new Date(DIA(1)).toISOString());

    // Mismo contenido otra vez: ni una escritura.
    const lecturas = repo.lecturas;
    const r2 = await svc.sincronizarSticky(persona, [nota('s1', 'uno', DIA(10))]);
    expect(r2).toMatchObject({ nuevas: 0, actualizadas: 0, sinCambios: 1 });
    expect(repo.lecturas).toBe(lecturas + 1);

    const r3 = await svc.sincronizarSticky(persona, [nota('s1', 'uno corregido', DIA(11), { color: 'rosa' })]);
    expect(r3.actualizadas).toBe(1);
    expect(repo.porUid.get('u1')).toEqual([expect.objectContaining({ id: n1!.id, texto: 'uno corregido', color: 'rosa' })]);
  });

  it('borrada en Sticky → papelera (salvo con ticket); borrada aquí para siempre → no se vuelve a traer', async () => {
    reloj = new Date(DIA(22));
    const { repo, svc } = crear();
    await svc.sincronizarSticky(persona, [nota('s1', 'uno', DIA(10)), nota('s2', 'dos', DIA(10))]);
    const [n1, n2] = repo.porUid.get('u1')!;
    await svc.marcarTicket(persona, n2!.id, { id: 't1', numero: 1200 });

    const r = await svc.sincronizarSticky(persona, [nota('s1', 'uno', DIA(12), { borrada: true }), nota('s2', 'dos', DIA(12), { borrada: true })]);
    expect(r.aPapelera).toBe(1);
    let todas = repo.porUid.get('u1')!;
    expect(todas.find((n) => n.id === n1!.id)!.eliminadaEn).toBeInstanceOf(Date);
    expect(todas.find((n) => n.id === n2!.id)!.eliminadaEn).toBeNull();

    // La borro aquí para siempre: queda la marca y no se vuelve a traer aunque siga en Sticky Notes.
    await svc.borrarDefinitivo(persona, n1!.id);
    todas = repo.porUid.get('u1')!;
    expect(todas.find((n) => n.id === n1!.id)).toMatchObject({ descartada: true, texto: '' });
    expect((await svc.listarTodo('u1')).papelera).toHaveLength(0);
    const r2 = await svc.sincronizarSticky(persona, [nota('s1', 'uno revivida', DIA(15))]);
    expect(r2.nuevas).toBe(0);

    // Se purga de la papelera a los 30 días: también queda la marca.
    const otra = await svc.sincronizarSticky(persona, [nota('s3', 'tres', DIA(15))]);
    expect(otra.nuevas).toBe(1);
    const n3 = repo.porUid.get('u1')!.find((n) => n.sticky?.id === 's3')!;
    await svc.eliminar(persona, n3.id);
    reloj = new Date(DIA(22) + 31 * 86_400_000);
    await svc.guardar(persona, { texto: 'cualquier cambio dispara la purga' });
    expect(repo.porUid.get('u1')!.find((n) => n.id === n3.id)).toMatchObject({ descartada: true });
    expect((await svc.sincronizarSticky(persona, [nota('s3', 'tres', DIA(15))])).nuevas).toBe(0);
  });
});
