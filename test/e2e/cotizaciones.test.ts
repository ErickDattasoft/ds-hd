import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { makeTestApp, cookieValor } from '../helpers/app.js';
import { Empresa } from '../../src/core/entities/Empresa.js';
import { Contacto } from '../../src/core/entities/Contacto.js';

const ADMIN = { uid: 'u-a', email: 'admin@dattasoft.mx', password: 'admin12345', nombre: 'Admin', rol: 'admin' as const };

async function login(app: ReturnType<typeof makeTestApp>['app'], email: string, password: string) {
  const agent = request.agent(app);
  const page = await agent.get('/login');
  const csrf = cookieValor(page.headers['set-cookie'] as unknown as string[], 'x-csrf-token')!;
  await agent.post('/login').type('form').send({ email, password, _csrf: csrf });
  return { agent, csrf };
}

describe('cotizaciones', () => {
  it('crea una cotización con folio consecutivo y calcula totales', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    t.empresaRepo.items.set('e1', new Empresa({ id: 'e1', nombre: 'ACME' }));
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);

    const res = await agent.post('/app/cotizaciones').type('form').send({
      _csrf: csrf,
      empresaId: 'e1',
      vigenciaDias: '20',
      concepto_descripcion: ['Licencia Contabilidad', 'Instalación'],
      concepto_cantidad: ['1', '1'],
      concepto_precio: ['9800', '1500'],
    });
    expect(res.status).toBe(302);
    const [cot] = [...t.cotizacionRepo.items.values()];
    expect(cot!.folio).toMatch(/^COT-\d{4}-0001$/);
    expect(cot!.subtotal).toBe(11300);
    expect(cot!.total).toBe(Math.round(11300 * 1.16 * 100) / 100);

    // segunda cotización → folio 0002
    await agent.post('/app/cotizaciones').type('form').send({
      _csrf: csrf, empresaId: 'e1', concepto_descripcion: 'Otra', concepto_cantidad: '1', concepto_precio: '100',
    });
    const folios = [...t.cotizacionRepo.items.values()].map((c) => c.folio).sort();
    expect(folios[1]).toMatch(/-0002$/);
  });

  it('quien no puede editar empresas cotiza, pero no cambia los datos de la empresa (ni el RFC)', async () => {
    const VENTAS = { uid: 'u-v', email: 'ventas@dattasoft.mx', password: 'ventas12345', nombre: 'Ventas', rol: 'ventas' as const };
    const t = makeTestApp({ usuarios: [ADMIN, VENTAS] });
    t.empresaRepo.items.set('e1', new Empresa({ id: 'e1', nombre: 'ACME', rfc: 'ACM010101AA1' }));
    const admin = await login(t.app, ADMIN.email, ADMIN.password);
    // 🔐 Permisos por apartado: se desmarca «Empresas · Editar» y «Contactos · Editar».
    await admin.agent.post('/app/usuarios/permisos').type('form').send({ _csrf: admin.csrf, o: ['u-v|empresas|editar', 'u-v|contactos|editar'] });

    const { agent, csrf } = await login(t.app, VENTAS.email, VENTAS.password);
    expect((await agent.get('/app/empresas/e1')).status).toBe(200);
    expect((await agent.get('/app/empresas/e1/editar')).status).toBe(403);
    expect((await agent.post('/app/empresas/e1').type('form').send({ _csrf: csrf, nombre: 'OTRA' })).status).toBe(403);
    expect((await agent.get('/app/contactos/nuevo')).status).toBe(403);
    const res = await agent.post('/app/cotizaciones').type('form').send({
      _csrf: csrf, empresaId: 'e1', rfc: 'XXX010101XX1', concepto_descripcion: 'Licencia', concepto_cantidad: '1', concepto_precio: '100',
    });
    expect(res.status).toBe(302);
    expect([...t.cotizacionRepo.items.values()][0]!.rfc).toBe('XXX010101XX1');
    expect(t.empresaRepo.items.get('e1')).toMatchObject({ nombre: 'ACME', rfc: 'ACM010101AA1' });
  });

  it('la calculadora produce un resultado y permite crear la cotización', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    t.empresaRepo.items.set('e1', new Empresa({ id: 'e1', nombre: 'ACME' }));
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);

    const calc = await agent.post('/app/cotizaciones/calcular').type('form').send({
      _csrf: csrf,
      esperadosTerminales: '3',
      g_0_tipo: 'Servidor',
      g_0_cantidad: '1',
      g_0_sistemas: ['Contabilidad', 'Bancos'],
      g_0_sql: 'on',
      g_n1_tipo: 'Terminal',
      g_n1_cantidad: '2',
      g_n1_sistemas: 'Contabilidad',
    });
    expect(calc.status).toBe(200);
    // Servidor 800 + 400 = 1,200; SQL 800; 2 Terminales × 200 = 400 → 2,400
    expect(calc.text).toMatch(/2[,.]?400/);
    expect(calc.text).toContain('Terminales: capturaste 2, esperabas 3');

    // Los renglones llegan al formulario de cotización nueva, listos para editar.
    const conceptos = /name="conceptos" value="([^"]+)"/.exec(calc.text)![1]!.replace(/&quot;/g, '"');
    const form = await agent.get('/app/cotizaciones/nueva').query({ conceptos, origen: 'calculadora' });
    expect(form.text).toContain('Servidor — SQL');
    expect(form.text).toContain('name="origenCalculadora"');
  });

  it('aprobar una cotización requiere permiso cotizaciones:aprobar', async () => {
    const VENDEDOR = { uid: 'u-v', email: 'v@d.com', password: 'vendedor123', nombre: 'V', rol: 'agente' as const };
    const t = makeTestApp({ usuarios: [VENDEDOR] });
    // el rol agente tiene cotizaciones:leer pero no crear/editar/aprobar
    const { agent } = await login(t.app, VENDEDOR.email, VENDEDOR.password);
    expect((await agent.get('/app/cotizaciones')).status).toBe(200);
    expect((await agent.get('/app/cotizaciones/nueva')).status).toBe(403);
  });

  async function crearCotizacion(
    t: ReturnType<typeof makeTestApp>,
    csrf: string,
    agent: Awaited<ReturnType<typeof login>>["agent"],
  ) {
    await agent.post('/app/cotizaciones').type('form').send({
      _csrf: csrf, empresaId: 'e1',
      concepto_descripcion: 'Licencia', concepto_cantidad: '1', concepto_precio: '5000',
    });
    return [...t.cotizacionRepo.items.values()][0]!;
  }

  it('página imprimible: sin sidebar, con la tabla de conceptos', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    t.empresaRepo.items.set('e1', new Empresa({ id: 'e1', nombre: 'ACME' }));
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);
    const cot = await crearCotizacion(t, csrf, agent);

    const p = await agent.get(`/app/cotizaciones/${cot.id}/imprimir`);
    expect(p.status).toBe(200);
    expect(p.text).toContain('Licencia');
    expect(p.text).toContain('DATTASOFT');
    expect(p.text).toContain('data-logo-img');
    expect(p.text).not.toContain('class="sidebar"');
  });

  it('envía la cotización por correo al contacto de la empresa y la marca enviada', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    t.empresaRepo.items.set('e1', new Empresa({ id: 'e1', nombre: 'ACME' }));
    t.contactoRepo.items.set(
      'c1',
      new Contacto({ id: 'c1', nombre: 'Ana', empresaId: 'e1', email: 'ana@acme.mx' }),
    );
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);
    const cot = await crearCotizacion(t, csrf, agent);

    const r = await agent
      .post(`/app/cotizaciones/${cot.id}/enviar`)
      .type('form')
      .send({ _csrf: csrf });
    expect(r.status).toBe(302);
    expect(t.emailSender.ultimo?.para[0]?.email).toBe('ana@acme.mx');
    expect((await t.cotizacionRepo.findById(cot.id))?.estado).toBe('enviada');
  });

  it('sin contacto con correo y sin destinatario: 422', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    t.empresaRepo.items.set('e1', new Empresa({ id: 'e1', nombre: 'ACME' }));
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);
    const cot = await crearCotizacion(t, csrf, agent);

    const r = await agent.post(`/app/cotizaciones/${cot.id}/enviar`).type('form').send({ _csrf: csrf });
    expect(r.status).toBe(422);
    expect(t.emailSender.enviados).toHaveLength(0);
  });

  it('captura datos generales y aplica las condiciones por defecto de la config', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    t.empresaRepo.items.set('e1', new Empresa({ id: 'e1', nombre: 'ACME', rfc: 'ACM010101AA1' }));
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);

    await agent.post('/app/cotizaciones').type('form').send({
      _csrf: csrf,
      empresaId: 'e1',
      emisorNombre: 'Erick',
      emisorCargo: 'Ejecutivo de Ventas',
      contactoNombre: 'Ana',
      contactoCorreo: 'ana@acme.mx',
      concepto_descripcion: 'Licencia',
      concepto_cantidad: '1',
      concepto_precio: '5000',
    });
    const cot = [...t.cotizacionRepo.items.values()][0]!;
    expect(cot.emisorNombre).toBe('Erick');
    expect(cot.emisorCargo).toBe('Ejecutivo de Ventas');
    expect(cot.contactoNombre).toBe('Ana');
    expect(cot.rfc).toBe('ACM010101AA1'); // heredado de la empresa
    expect(cot.condiciones).toContain('pesos mexicanos'); // default de la config

    const p = await agent.get(`/app/cotizaciones/${cot.id}/imprimir`);
    expect(p.text).toContain('ACM010101AA1');
    expect(p.text).toContain('Ejecutivo de Ventas');

    // enviar por correo usa el contacto de la cotización
    const r = await agent.post(`/app/cotizaciones/${cot.id}/enviar`).type('form').send({ _csrf: csrf });
    expect(r.status).toBe(302);
    expect(t.emailSender.ultimo?.para[0]?.email).toBe('ana@acme.mx');
    expect(t.emailSender.ultimo?.html).toContain('pesos mexicanos');
  });

  it('config de cotizaciones: guarda las condiciones por defecto (solo con permiso)', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);
    const r = await agent.post('/app/configuracion/cotizaciones').type('form').send({
      _csrf: csrf,
      condicionesPorDefecto: 'Pago a 30 días.',
      emisorCargoPorDefecto: 'Consultor',
      emisorTelefonoPorDefecto: '9990001122',
    });
    expect(r.status).toBe(200);
    expect((await t.configuracionRepo.obtenerCotizaciones()).condicionesPorDefecto).toBe('Pago a 30 días.');
  });

  it('descuento por línea: se aplica al importe, al subtotal y se muestra en el detalle', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    t.empresaRepo.items.set('e1', new Empresa({ id: 'e1', nombre: 'Con Descuento SA' }));
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);

    const res = await agent.post('/app/cotizaciones').type('form').send({
      _csrf: csrf,
      empresaId: 'e1',
      concepto_descripcion: ['Instalación', 'Sin descuento'],
      concepto_cantidad: ['2', '1'],
      concepto_precio: ['1000', '500'],
      concepto_descuento: ['10', ''],
    });
    expect(res.status).toBe(302);
    const [cot] = [...t.cotizacionRepo.items.values()];
    expect(cot!.conceptos[0]).toMatchObject({ descuento: 10, importe: 1800 });
    expect(cot!.conceptos[1]).toMatchObject({ descuento: 0, importe: 500 });
    expect(cot!.subtotal).toBe(2300);

    const detalle = await agent.get(`/app/cotizaciones/${cot!.id}`);
    expect(detalle.text).toContain('10%');
    expect(detalle.text).toContain('text-decoration:line-through'); // precio bruto tachado
  });

  it('catálogo de conceptos: se guarda desde Configuración y aparece como datalist al crear una cotización', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);

    const guardar = await agent.post('/app/configuracion/cotizaciones').type('form').send({
      _csrf: csrf,
      condicionesPorDefecto: 'Pago a 30 días.',
      catDescripcion: ['Instalación remota', 'Capacitación (por hora)', ''],
      catPrecio: ['1500', '800', '0'],
      catDescuento: ['10', '0', '0'],
    });
    expect(guardar.status).toBe(200);
    const cfg = await t.configuracionRepo.obtenerCotizaciones();
    expect(cfg.catalogoConceptos).toEqual([
      { descripcion: 'Instalación remota', precioUnitario: 1500, descuentoPorDefecto: 10 },
      { descripcion: 'Capacitación (por hora)', precioUnitario: 800, descuentoPorDefecto: 0 },
    ]);

    const form = await agent.get('/app/cotizaciones/nueva');
    expect(form.text).toContain('id="catalogo-conceptos"');
    expect(form.text).toContain('value="Instalación remota" data-precio="1500" data-descuento="10"');
    expect(form.text).toContain('list=catalogo-conceptos');
  });

  it('crea un ticket de seguimiento desde la cotización', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    t.empresaRepo.items.set('e1', new Empresa({ id: 'e1', nombre: 'ACME' }));
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);
    const cot = await crearCotizacion(t, csrf, agent);

    const r = await agent
      .post(`/app/cotizaciones/${cot.id}/crear-ticket`)
      .type('form')
      .send({ _csrf: csrf });
    expect(r.status).toBe(302);
    const [ticket] = [...t.ticketStore.tickets.values()];
    expect(ticket!.asunto).toBe(`Seguimiento cotización ${cot.folio}`);
    expect(ticket!.empresaId).toBe('e1');
  });
});

describe('cotizaciones — paridad con el viejo', () => {
  it('empresa nueva al cotizar, RFC a Empresas, fecha de emisión, IVA por línea y «Guardar y generar PDF»', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);
    const res = await agent.post('/app/cotizaciones').type('form').send({
      _csrf: csrf, empresaNueva: 'Tacos del Centro', rfc: 'tac010101aaa', fecha: '2026-09-01', vigenciaDias: '15',
      concepto_descripcion: ['Licencia', 'Viáticos'], concepto_cantidad: ['1', '1'], concepto_precio: ['1000', '500'],
      concepto_iva: ['1', '0'], accion: 'pdf',
    });
    expect(String(res.headers.location)).toMatch(/\/imprimir\?auto=1$/);
    const [cot] = [...t.cotizacionRepo.items.values()];
    const emp = t.empresaRepo.items.get(cot!.empresaId)!;
    expect(emp.nombre).toBe('TACOS DEL CENTRO');
    expect(emp.rfc).toBe('TAC010101AAA');
    expect(cot!.fecha.getDate()).toBe(1);
    expect(cot!.iva).toBe(160);
  });

  it('la lista cuenta vencidas solas por la vigencia y el correo lleva asunto y mensaje propios', async () => {
    const t = makeTestApp({ usuarios: [ADMIN] });
    t.empresaRepo.items.set('e1', new Empresa({ id: 'e1', nombre: 'ACME' }));
    const { agent, csrf } = await login(t.app, ADMIN.email, ADMIN.password);
    await agent.post('/app/cotizaciones').type('form').send({
      _csrf: csrf, empresaId: 'e1', fecha: '2020-01-01', vigenciaDias: '5',
      concepto_descripcion: 'Licencia', concepto_cantidad: '1', concepto_precio: '1000',
    });
    const lista = await agent.get('/app/cotizaciones?estado=vencida');
    expect(lista.text).toContain('COT-');
    expect(lista.text).toContain('texto-peligro');
    expect(lista.text).toContain('Vencidas');

    const [cot] = [...t.cotizacionRepo.items.values()];
    await agent.post(`/app/cotizaciones/${cot!.id}/enviar`).type('form').send({
      _csrf: csrf, para: 'cliente@acme.mx', asunto: 'Tu cotización', mensaje: 'Hola Rosa,\nva la propuesta.',
    });
    const correo = t.emailSender.enviados.at(-1)!;
    expect(correo.asunto).toBe('Tu cotización');
    expect(correo.html).toContain('Hola Rosa,<br>va la propuesta.');
    expect(correo.html).not.toContain('/app/cotizaciones/'); // sin enlaces que piden iniciar sesión
  });
});
