import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { makeTestApp, cookieValor } from '../helpers/app.js';

const SUP = { uid: 'u-sup', email: 'sup@dattasoft.mx', password: 'super12345', nombre: 'Gaby', rol: 'supervisor' as const };
const AG = { uid: 'u-ag', email: 'ag@dattasoft.mx', password: 'agente12345', nombre: 'Agente', rol: 'agente' as const };

async function entrar(notificacion: string[] = ['soporte@dattasoft.mx', AG.email]) {
  const t = makeTestApp({ usuarios: [SUP, AG] });
  t.configuracionRepo.config = { ...t.configuracionRepo.config, correosNotificacion: notificacion };
  const agent = request.agent(t.app);
  const csrf = cookieValor((await agent.get('/login')).headers['set-cookie'] as unknown as string[], 'x-csrf-token')!;
  await agent.post('/login').type('form').send({ email: SUP.email, password: SUP.password, _csrf: csrf });
  const crear = async (over: Record<string, string> = {}) => {
    const r = await agent.post('/app/tickets').type('form').send({
      _csrf: csrf, asunto: 'Actualizar Comercial', descripcion: 'Actualización de Comercial Start', tipo: 'General',
      prioridad: 'Media', contactoNombre: 'Luis', contactoCorreo: 'luis@cliente.mx', agenteUid: AG.uid, ...over,
    });
    expect(r.status).toBe(302);
    return String(r.headers.location).split('/').pop()!;
  };
  const deAsignacion = () => t.emailSender.enviados.filter((c) => c.tags?.includes('ticket-asignado'));
  const delCliente = () => t.emailSender.enviados.filter((c) => c.tags?.includes('ticket-nuevo'));
  return { t, agent, csrf, crear, deAsignacion, delCliente };
}

describe('correo «📌 Te asignaron el ticket»', () => {
  it('al crear: el agente recibe el suyo con la fecha programada y ya no va en copia del correo del cliente', async () => {
    const { crear, deAsignacion, delCliente } = await entrar();
    await crear({ enviarCorreo: 'on', agendaFecha: '2099-01-05', agendaHora: '10:00' });
    expect(deAsignacion()).toHaveLength(1);
    expect(deAsignacion()[0]!.para[0]!.email).toBe(AG.email);
    expect(deAsignacion()[0]!.html).toContain('Gaby');
    expect(deAsignacion()[0]!.html).toContain('20990105T160000Z');
    expect(delCliente()).toHaveLength(1);
    expect(delCliente()[0]!.para[0]!.email).toBe('luis@cliente.mx');
    expect(delCliente()[0]!.cc?.map((c) => c.email)).toEqual(['soporte@dattasoft.mx']);
  });

  it('sin correo al cliente y con el agente como único de la lista: solo sale el del agente', async () => {
    const { t, crear, deAsignacion } = await entrar([AG.email]);
    await crear();
    expect(deAsignacion()).toHaveLength(1);
    expect(t.emailSender.enviados).toHaveLength(1);
  });

  it('si uno mismo se lo asigna, no hay aviso y sigue en copia como siempre', async () => {
    const { crear, deAsignacion, delCliente } = await entrar();
    await crear({ agenteUid: SUP.uid, enviarCorreo: 'on' });
    expect(deAsignacion()).toHaveLength(0);
    expect(delCliente()[0]!.cc?.map((c) => c.email)).toContain(SUP.email);
  });

  it('un ticket que nace resuelto no avisa de asignación', async () => {
    const { crear, deAsignacion, delCliente } = await entrar();
    await crear({ estado: 'Resuelto', enviarCorreo: 'on' });
    expect(deAsignacion()).toHaveLength(0);
    expect(delCliente()[0]!.cc?.map((c) => c.email)).toContain(AG.email);
  });

  it('al editar: un solo aviso, ya con la fecha recién programada', async () => {
    const { agent, csrf, crear, deAsignacion } = await entrar();
    const id = await crear({ agenteUid: '' });
    expect(deAsignacion()).toHaveLength(0);
    await agent.post(`/app/tickets/${id}/editar`).type('form').send({
      _csrf: csrf, asunto: 'Actualizar Comercial', descripcion: 'Actualización de Comercial Start', tipo: 'General',
      prioridad: 'Media', agenteUid: AG.uid, agendaFecha: '2099-01-06', agendaHora: '11:00',
    });
    expect(deAsignacion()).toHaveLength(1);
    expect(deAsignacion()[0]!.html).toContain('20990106T170000Z');
  });

  it('EN REVISIÓN: al aceptar con correo le llega un aviso al agente, sin copia del correo del cliente', async () => {
    const { t, agent, csrf, crear, deAsignacion, delCliente } = await entrar();
    const id = await crear();
    await agent.post(`/app/tickets/${id}/poner-en-revision`).type('form').send({ _csrf: csrf });
    t.emailSender.enviados.length = 0;
    await agent.post(`/app/tickets/${id}/aceptar-revision`).type('form').send({ _csrf: csrf, correo: '1' });
    expect(deAsignacion()).toHaveLength(1);
    expect(delCliente()[0]!.cc?.map((c) => c.email)).toEqual(['soporte@dattasoft.mx']);
  });

  it('el detalle del ticket trae los botones de calendario mientras no esté resuelto', async () => {
    const { agent, csrf, crear } = await entrar();
    const id = await crear({ agendaFecha: '2099-01-05', agendaHora: '10:00' });
    const abierto = await agent.get(`/app/tickets/${id}`);
    expect(abierto.text).toContain('calendar.google.com');
    expect(abierto.text).toContain('20990105T160000Z');
    expect(abierto.text).toContain('/calendario.ics');
    await agent.post(`/app/tickets/${id}/estado`).type('form').send({ _csrf: csrf, estado: 'Resuelto' });
    expect((await agent.get(`/app/tickets/${id}`)).text).not.toContain('calendar.google.com');
  });

  it('📌 Mandar aviso al agente: le llega solo al agente, aunque sea uno mismo; nada al cliente', async () => {
    const { t, agent, csrf, crear, deAsignacion } = await entrar();
    const mio = await crear({ agenteUid: SUP.uid, agendaFecha: '2020-01-05', agendaHora: '10:00' });
    expect((await agent.get(`/app/tickets/${mio}`)).text).toContain('Mandar aviso al agente');
    t.emailSender.enviados.length = 0;
    const r = await agent.post(`/app/tickets/${mio}/avisar-agente`).type('form').send({ _csrf: csrf });
    expect(r.headers.location).toContain('agente-avisado');
    expect(t.emailSender.enviados).toHaveLength(1);
    const correo = deAsignacion()[0]!;
    expect(correo.para.map((p) => p.email)).toEqual([SUP.email]);
    expect(correo.cc ?? []).toEqual([]);
    expect(correo.asunto).toContain('Tienes asignado un ticket');
    expect(correo.html).toContain('20200105T160000Z');

    const sinAgente = await crear({ agenteUid: '' });
    expect((await agent.get(`/app/tickets/${sinAgente}`)).text).not.toContain('Mandar aviso al agente');
    t.emailSender.enviados.length = 0;
    const no = await agent.post(`/app/tickets/${sinAgente}/avisar-agente`).type('form').send({ _csrf: csrf });
    expect(no.headers.location).toContain('agente-no-avisado');
    expect(t.emailSender.enviados).toHaveLength(0);
  });

  it('botón Outlook / Apple: baja el .ics solo con sesión', async () => {
    const { t, agent, crear } = await entrar();
    const id = await crear();
    const r = await agent.get(`/app/tickets/${id}/calendario.ics`);
    expect(r.headers['content-type']).toContain('text/calendar');
    expect(r.text).toContain('BEGIN:VEVENT');
    expect((await request(t.app).get(`/app/tickets/${id}/calendario.ics`)).status).toBe(302);
  });
});
