import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { makeTestApp, cookieValor } from '../helpers/app.js';
import { strFromU8, unzipSync } from 'fflate';
import { stickyDb, stickyDbConWal } from '../helpers/stickyDb.js';
import { leerNotasSticky } from '../../src/application/notas/stickyNotes.js';

const ERICK = { uid: 'u-erick', email: 'erick@dattasoft.mx', password: 'erick12345', nombre: 'Erick', rol: 'supervisor' as const };
const AG = { uid: 'u-ag', email: 'ag@dattasoft.mx', password: 'agente12345', nombre: 'Agente', rol: 'agente' as const };

async function login(app: ReturnType<typeof makeTestApp>['app'], email: string, password: string) {
  const agent = request.agent(app);
  const page = await agent.get('/login');
  const csrf = cookieValor(page.headers['set-cookie'] as unknown as string[], 'x-csrf-token')!;
  await agent.post('/login').type('form').send({ email, password, _csrf: csrf });
  return { agent, csrf };
}

const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64');

/** Baja el ZIP del conector y devuelve sus archivos como texto. */
async function bajarConector(agent: ReturnType<typeof request.agent>, csrf: string) {
  const res = await agent
    .post('/app/notas/sticky/conector')
    .type('form')
    .send({ _csrf: csrf })
    .buffer(true)
    .parse((r, cb) => {
      const trozos: Buffer[] = [];
      r.on('data', (c: Buffer) => trozos.push(c));
      r.on('end', () => cb(null, Buffer.concat(trozos)));
    });
  const crudos = unzipSync(new Uint8Array(res.body as Buffer));
  const archivos = Object.fromEntries(Object.entries(crudos).map(([k, v]) => [k.split('/').pop()!, strFromU8(v)]));
  const conBom = [...(crudos['conector-sticky-notes/conector.ps1'] ?? []).slice(0, 3)].join(',') === '239,187,191';
  const ps1 = archivos['conector.ps1'] ?? '';
  return { res, archivos, ps1, conBom, clave: /\$Clave = '([^']+)'/.exec(ps1)?.[1] ?? '' };
}

describe('🗒️ Mis notas solo para quien las prende', () => {
  it('apagado (lo normal): sin menú, sin 🗒️ ni Alt+N, sin recuadro; prendido: todo aparece', async () => {
    const t = makeTestApp({ usuarios: [ERICK, AG] });
    const { agent, csrf } = await login(t.app, ERICK.email, ERICK.password);

    let dash = await agent.get('/app');
    expect(dash.text).not.toContain('href="/app/notas"');
    expect(dash.text).not.toContain('data-nota-rapida');
    expect(dash.text).not.toContain('data-notas-dash');
    expect((await agent.get('/app/notas')).headers.location).toBe('/app/mi-perfil#notas');
    expect((await agent.post('/app/notas').set('x-csrf-token', csrf).send({ texto: 'x' })).status).toBe(403);
    expect((await agent.get('/app/mi-perfil')).text).toContain('Prender Mis notas');

    const prender = await agent.post('/app/mi-perfil/notas').type('form').send({ _csrf: csrf, usarNotas: '1' });
    expect(prender.headers.location).toBe('/app/notas?activadas=1');
    expect((await t.usuarioRepo.findByUid(ERICK.uid))!.usarNotas).toBe(true);
    await agent.post('/app/notas').set('x-csrf-token', csrf).send({ texto: 'CANUL - ALFONSO\nNo abre' });

    dash = await agent.get('/app');
    expect(dash.text).toContain('href="/app/notas"');
    expect(dash.text).toContain('data-nota-rapida');
    expect(dash.text).toContain('data-notas-dash');
    expect(dash.text).toContain('CANUL - ALFONSO');
    expect(dash.text).toContain('por pasar a ticket');

    // Los demás no ven nada.
    const ag = await login(t.app, AG.email, AG.password);
    const suyo = await ag.agent.get('/app');
    expect(suyo.text).not.toContain('data-notas-dash');
    expect(suyo.text).not.toContain('href="/app/notas"');

    // Apagar no borra las notas.
    await agent.post('/app/mi-perfil/notas').type('form').send({ _csrf: csrf, usarNotas: '0' });
    expect((await agent.get('/app')).text).not.toContain('data-notas-dash');
    expect(t.notaPersonalRepo.porUid.get(ERICK.uid)).toHaveLength(1);
  });
});

describe('🟨 Sticky Notes → Mis notas', () => {
  it('📥 importar a mano los archivos .db (con «Traer desde»)', async () => {
    const t = makeTestApp({ usuarios: [{ ...ERICK, usarNotas: true }] });
    const { agent, csrf } = await login(t.app, ERICK.email, ERICK.password);
    const db = stickyDb([
      { id: 's1', parrafos: ['TERE CAZOLA 21/12/2026', 'Nóminas no timbra'], color: 'Green', createdAt: Date.UTC(2026, 11, 21), lastModified: Date.UTC(2026, 11, 21) },
      { id: 's2', parrafos: ['DANIEL INURRETA 08/04/2026'], createdAt: Date.UTC(2026, 3, 8), lastModified: Date.UTC(2026, 3, 8) },
    ]);
    expect((await agent.get('/app/notas')).text).toContain('Descargar conector');

    await agent.post('/app/notas/sticky/desde').set('x-csrf-token', csrf).send({ desde: '2026-12-01' });
    const r = await agent.post('/app/notas/sticky/importar').set('x-csrf-token', csrf).send({ archivos: [{ nombre: 'notes.sdk_x.db', base64: b64(db) }] });
    expect(r.body).toMatchObject({ ok: true, resumen: { nuevas: 1, anteriores: 1 }, texto: '1 nueva' });
    expect(t.notaPersonalRepo.porUid.get(ERICK.uid)).toEqual([
      expect.objectContaining({ texto: 'TERE CAZOLA 21/12/2026\nNóminas no timbra', color: 'verde', sticky: expect.objectContaining({ id: 's1' }) }),
    ]);
    const vista = await agent.get('/app/notas');
    expect(vista.text).toContain('Viene de Sticky Notes');

    const mal = await agent.post('/app/notas/sticky/importar').set('x-csrf-token', csrf).send({ archivos: [{ nombre: 'x.db', base64: b64(new TextEncoder().encode('no soy sqlite'.repeat(60))) }] });
    expect(mal.status).toBe(422);
    expect(mal.body.detalle).toMatch(/SQLite/);
  });

  it('🔌 conector: descarga con clave, manda notas sin sesión, clave mala = 401, quitar lo apaga', async () => {
    const t = makeTestApp({ usuarios: [{ ...ERICK, usarNotas: true }] });
    const { agent, csrf } = await login(t.app, ERICK.email, ERICK.password);

    const { res: desc, archivos, ps1, conBom, clave } = await bajarConector(agent, csrf);
    expect(desc.status).toBe(200);
    expect(desc.headers['content-disposition']).toContain('conector-sticky-notes.zip');
    expect(Object.keys(archivos).sort()).toEqual(['Instalar.cmd', 'LEEME.txt', 'conector.ps1']);
    expect(archivos['Instalar.cmd']).toContain('-ExecutionPolicy Bypass -File "%~dp0conector.ps1"');
    expect(archivos['Instalar.cmd']).toContain('\r\n');
    expect(conBom).toBe(true);
    expect(ps1.replace(/^\uFEFF/, '').startsWith('# Conector')).toBe(true);
    expect([...ps1.replace(/^\uFEFF/, '')].every((c) => c.charCodeAt(0) < 128)).toBe(true);
    expect(ps1).not.toContain('CONECTOR_ORIGEN');
    expect((await agent.get('/app/notas')).text).toContain('falta instalarlo en tu PC');
    expect(ps1).toContain('/webhooks/sticky-notes');
    expect(ps1).toContain('\r\n');
    // 🔄 «Traer ahora»: el conector registra el enlace dattasoft-notas:// que manda en el momento.
    expect(ps1).toContain("'HKCU:\\Software\\Classes\\dattasoft-notas'");
    expect(ps1).toContain("'-Sincronizar -Forzar\"'");
    expect((await agent.get('/app/notas/sticky/estado')).body).toEqual({ ok: true, ultimaSync: null, resumen: null });
    expect(clave.startsWith(`${ERICK.uid}.`)).toBe(true);
    const u = (await t.usuarioRepo.findByUid(ERICK.uid))!;
    expect(u.conectorSticky!.hash).not.toContain(clave.split('.')[1]);

    const db = stickyDb([{ id: 's1', parrafos: ['AVASA', 'Eliminar con QUERY'], color: 'Blue' }]);
    const api = (c: string) =>
      request(t.app).post('/webhooks/sticky-notes').set('authorization', `Bearer ${c}`).send({ archivos: [{ nombre: 'n.db', base64: b64(db) }] });

    expect((await api(`${ERICK.uid}.malaclave`)).status).toBe(401);
    const ok = await api(clave);
    expect(ok.body).toMatchObject({ ok: true, resumen: '1 nueva' });
    expect(t.notaPersonalRepo.porUid.get(ERICK.uid)).toEqual([expect.objectContaining({ texto: 'AVASA\nEliminar con QUERY', color: 'azul' })]);
    expect((await api(clave)).body.resumen).toBe('sin cambios');
    expect((await t.usuarioRepo.findByUid(ERICK.uid))!.conectorSticky).toMatchObject({ ultimoResumen: 'sin cambios', ultimaSync: expect.any(Date) });
    expect((await agent.get('/app/notas')).text).toContain('Última vez que mandó notas');
    expect((await agent.get('/app/notas')).text).toContain('🔄 Traer de Sticky');
    expect((await agent.get('/app/notas/sticky/estado')).body).toMatchObject({ ok: true, ultimaSync: expect.any(String), resumen: 'sin cambios' });

    // Una clave nueva invalida la anterior; quitar el conector también.
    await agent.post('/app/notas/sticky/conector').type('form').send({ _csrf: csrf });
    expect((await api(clave)).status).toBe(401);
    await agent.post('/app/notas/sticky/conector/quitar').type('form').send({ _csrf: csrf });
    expect((await t.usuarioRepo.findByUid(ERICK.uid))!.conectorSticky).toBeNull();
  });

  it('🔌 conector con copias viejas en la carpeta: solo cuenta la base actual y lo que ya no está va a la papelera', async () => {
    const t = makeTestApp({ usuarios: [{ ...ERICK, usarNotas: true }] });
    const { agent, csrf } = await login(t.app, ERICK.email, ERICK.password);
    const { clave } = await bajarConector(agent, csrf);
    const api = (dbs: Uint8Array[]) =>
      request(t.app).post('/webhooks/sticky-notes').set('authorization', `Bearer ${clave}`).send({ archivos: dbs.map((d) => ({ nombre: 'n.db', base64: b64(d) })) });

    // Primero (como el primer conector) llegaron notas de la copia vieja: quedaron en Mis notas.
    const vieja = stickyDb([{ id: 'v1', parrafos: ['GRUPO ROCASA - ya es ticket'], lastModified: Date.UTC(2026, 11, 18) }]);
    await agent.post('/app/notas/sticky/importar').set('x-csrf-token', csrf).send({ archivos: [{ nombre: 'v.db', base64: b64(vieja) }] });

    const actual = stickyDb([{ id: 'a1', parrafos: ['REPETIDOR - SUBIR MODEM'], lastModified: Date.UTC(2026, 11, 22) }]);
    const r = await api([vieja, actual]);
    expect(r.body).toMatchObject({ ok: true, detalle: { nuevas: 1, aPapelera: 1 } });
    const notas = t.notaPersonalRepo.porUid.get(ERICK.uid)!;
    expect(notas.find((n) => n.sticky?.id === 'a1')!.eliminadaEn).toBeNull();
    expect(notas.find((n) => n.sticky?.id === 'v1')!.eliminadaEn).toBeInstanceOf(Date);
  });

  it('🔌 las notas recientes que siguen en el -wal se leen (antes parecían borradas y se iban a la papelera)', async () => {
    const { db, wal } = stickyDbConWal(
      [{ id: 'h1', parrafos: ['Hoffen 29/12/2026'], lastModified: Date.UTC(2026, 11, 29) }],
      [
        { id: 't1', parrafos: ['TERE CAZOLA QROO 23/12/2026'], lastModified: Date.UTC(2026, 11, 29, 18) },
        { id: 'h1', parrafos: ['Hoffen 29/12/2026', 'SERVIDOR'], lastModified: Date.UTC(2026, 11, 29, 19) },
      ],
    );
    expect(leerNotasSticky([db]).map((n) => n.id)).toEqual(['h1']);
    const conWal = leerNotasSticky([db, wal]);
    expect(conWal.map((n) => n.id).sort()).toEqual(['h1', 't1']);
    expect(conWal.find((n) => n.id === 'h1')!.texto).toContain('SERVIDOR');
    // Un -wal suelto, de otra base o dañado no rompe nada.
    expect(leerNotasSticky([db, wal.slice(0, 40)]).map((n) => n.id)).toEqual(['h1']);

    const t = makeTestApp({ usuarios: [{ ...ERICK, usarNotas: true }] });
    const { agent, csrf } = await login(t.app, ERICK.email, ERICK.password);
    const { clave, ps1 } = await bajarConector(agent, csrf);
    expect(ps1).toContain("-wal");
    const api = (archivos: Uint8Array[]) =>
      request(t.app).post('/webhooks/sticky-notes').set('authorization', `Bearer ${clave}`).send({ archivos: archivos.map((d) => ({ nombre: 'n.db', base64: b64(d) })) });

    // El conector viejo solo mandaba el .db: la nota t1 (ya traída antes) se fue a la papelera…
    await api([db, wal]);
    await api([db]);
    const notas = () => t.notaPersonalRepo.porUid.get(ERICK.uid)!;
    expect(notas().find((n) => n.sticky?.id === 't1')!.eliminadaEn).toBeInstanceOf(Date);
    // …con el -wal regresa sola.
    const r = await api([db, wal]);
    expect(r.body).toMatchObject({ ok: true, detalle: { recuperadas: 1 } });
    expect(notas().find((n) => n.sticky?.id === 't1')!.eliminadaEn).toBeNull();

    // Si la borras tú en el CRM, no regresa aunque siga en Sticky Notes.
    const t1 = notas().find((n) => n.sticky?.id === 't1')!;
    await agent.post(`/app/notas/${t1.id}/eliminar`).set('x-csrf-token', csrf).set('hx-request', 'true').send({ _csrf: csrf });
    expect(notas().find((n) => n.sticky?.id === 't1')!.eliminadaEn).toBeInstanceOf(Date);
    await api([db, wal]);
    expect(notas().find((n) => n.sticky?.id === 't1')!.eliminadaEn).toBeInstanceOf(Date);
  });

  it('🗑️ la misma nota repetida en la papelera se ve una vez, y sobra si ya hay una viva igual', async () => {
    const t = makeTestApp({ usuarios: [{ ...ERICK, usarNotas: true }] });
    const { agent, csrf } = await login(t.app, ERICK.email, ERICK.password);
    const base = { color: 'verde' as const, fijada: false, recordarEn: null, tickets: [], imagenes: [], descartada: false, oculta: false };
    const fecha = new Date(Date.UTC(2026, 11, 28));
    t.notaPersonalRepo.porUid.set(ERICK.uid, [
      { ...base, id: 'a', texto: 'TERE CAZOLA MID', creadaEn: fecha, actualizadaEn: fecha, eliminadaEn: fecha, sticky: { id: 's1', modificadaEn: fecha } },
      { ...base, id: 'b', texto: 'TERE CAZOLA MID ', creadaEn: fecha, actualizadaEn: fecha, eliminadaEn: new Date(Date.UTC(2026, 11, 28, 5)), sticky: { id: 's2', modificadaEn: fecha } },
      { ...base, id: 'c', texto: 'Hoffen', creadaEn: fecha, actualizadaEn: fecha, eliminadaEn: fecha, sticky: null },
      { ...base, id: 'd', texto: 'Hoffen', creadaEn: fecha, actualizadaEn: fecha, eliminadaEn: null, sticky: null },
    ]);
    const html = (await agent.get('/app/notas')).text;
    expect(html.match(/TERE CAZOLA MID/g)).toHaveLength(1);
    expect(html.match(/Hoffen/g)).toHaveLength(1); // la de la papelera sobra: ya está viva
    // Al guardar cualquier cosa, esa copia se quita de verdad.
    await agent.post('/app/notas').set('x-csrf-token', csrf).send({ _csrf: csrf, texto: 'otra nota' });
    expect(t.notaPersonalRepo.porUid.get(ERICK.uid)!.map((n) => n.id)).not.toContain('c');
  });
});

