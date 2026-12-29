import { PORCENTAJE_AVISO } from '../../../application/dashboard/ConsumoFirestoreService.js';
import { Router, type Request, type RequestHandler, type Response } from 'express';
import type { Container } from '../../../config/container.js';
import { requireAuth, requireStaff, requirePermission } from '../middlewares/authz.js';
import { uploadSingleFile } from '../middlewares/uploadSingleFile.js';
import { construirNavSecciones, contadoresNecesarios, conContadores, type ContadoresNav } from '../view-helpers/nav.js';
import { alcanceTickets } from '../../../application/tickets/alcance.js';

/** Excel `.xlsx` de import (empresas/contactos), en memoria — nunca toca disco. */
const uploadExcel = uploadSingleFile('archivo', 10 * 1024 * 1024);

/**
 * Contadores del menú lateral (badges). Corren en CADA página, así que: todos a la vez (antes
 * iban uno tras otro: ~6 viajes a Firestore antes de empezar la página pedida) y guardados
 * unos segundos por instancia de la app, para que ir de un apartado a otro no los repita.
 */
const CONTADORES_TTL_MS = 120_000;
/**
 * «Versiones nuevas» lee TODA la colección de versiones (~150 lecturas): se cuenta como mucho una
 * vez al día. Cada 2 min solo se lee la revisión de CONTPAQi (1 lectura); si hubo revisión nueva se
 * recuenta, y al guardar una versión se olvida todo el caché de contadores (se recuenta al momento).
 */
const VERSIONES_TTL_MS = 24 * 60 * 60_000;
const cacheContadores = new WeakMap<object, Map<string, { valor: number; exp: number }>>();

async function contadoresDelMenu(
  container: Container,
  claves: string[],
  user: NonNullable<Request['user']>,
): Promise<ContadoresNav> {
  let cache = cacheContadores.get(container);
  if (!cache) {
    cache = new Map();
    cacheContadores.set(container, cache);
  }
  const ahora = Date.now();
  // Un agente sin `tickets:leer_todos` cuenta solo lo que puede abrir (los suyos + sin asignar),
  // y su caché es aparte de la del resto del equipo.
  const alcance = alcanceTickets(user);
  const sufijoCache = alcance.alcanceAgente ? `|${user.uid}` : '';
  const calcular: Record<string, () => Promise<number>> = {
    ticketsAbiertos: () => container.resolve('ticketQueries').contar({ soloAbiertos: true, archivado: false, ...alcance }),
    ticketsConPlatica: () =>
      container.resolve('ticketQueries').contar({ conPlatica: true, archivado: false, ...alcance }),
    // Conteo del servidor: antes se descargaban TODAS las cotizaciones solo para contar borradores.
    cotizacionesBorrador: () => container.resolve('cotizacionRepo').contarEnEstado('borrador'),
    empresasTotal: () => container.resolve('empresaRepo').contar(),
    contactosTotal: () => container.resolve('contactoRepo').contar(),
    ticketsPublicosPendientes: () => container.resolve('ticketPublicoRepo').contarPendientes(),
    // Como el título de pestaña del viejo: «(N sin leer)» = tickets abiertos de un tipo de correo.
    ticketsCorreoSinLeer: async () =>
      (await container.resolve('ticketQueries').listar({ soloAbiertos: true, archivado: false, ...alcance })).filter((t) =>
        (t.tipo ?? '').toLowerCase().includes('correo'),
      ).length,
    versionesNuevas: async () => {
      const estado = await container.resolve('configuracionRepo').obtenerVersionesContpaqi();
      // La clave es lo publicado (no la hora de lectura): la página se lee cada 3 h y recontar en
      // cada lectura releería todas las versiones registradas aunque CONTPAQi no sacara nada.
      const publicado = Object.entries(estado.ultimas).map(([s, u]) => `${s}=${u.version}`).sort().join(',');
      const clave = `versionesNuevas|dia|${publicado}`;
      const guardado = cache.get(clave);
      if (guardado && guardado.exp > ahora) return guardado.valor;
      const valor = (await container.resolve('versionesContpaqiService').novedades(estado)).length;
      cache.set(clave, { valor, exp: ahora + VERSIONES_TTL_MS });
      return valor;
    },
    // 📊 % de la cuota diaria de Firestore (1 lectura cada 2 min por instancia): aviso arriba ≥ 80 %.
    consumoFirestore: async () => (await container.resolve('consumoFirestoreService').hoy()).porcentaje,
    solicitudesAccesoPendientes: async () =>
      (await container.resolve('solicitudAccesoService').listarPendientes(user)).length,
  };
  const contadores: ContadoresNav = {};
  await Promise.all(
    [...new Set(claves)]
      .filter((k) => calcular[k])
      .map(async (k) => {
        const clave = k + sufijoCache;
        const guardado = cache.get(clave);
        if (guardado && guardado.exp > ahora) {
          (contadores as Record<string, number>)[k] = guardado.valor;
          return;
        }
        const valor = await calcular[k]!().catch(() => guardado?.valor ?? 0);
        cache.set(clave, { valor, exp: ahora + CONTADORES_TTL_MS });
        (contadores as Record<string, number>)[k] = valor;
      }),
  );
  return contadores;
}

/** Rutas del back-office (`/app`). Requiere sesión de staff. */
export function backofficeRoutes(container: Container): Router {
  const r = Router();
  const usuarios = () => container.resolve('usuarioController');
  const tickets = () => container.resolve('ticketController');
  const configuracion = () => container.resolve('configuracionController');
  const empresas = () => container.resolve('empresaController');
  const contactos = () => container.resolve('contactoController');
  const bitacora = () => container.resolve('bitacoraController');
  const versiones = () => container.resolve('versionController');
  const kb = () => container.resolve('knowledgeController');
  const cotizaciones = () => container.resolve('cotizacionController');
  const seguimiento = () => container.resolve('seguimientoController');
  const papelera = () => container.resolve('papeleraController');
  const eventos = () => container.resolve('eventoController');
  const gestUsuarios = requirePermission('usuarios:gestionar');
  const leerTickets = requirePermission('tickets:leer');

  r.use(requireAuth, requireStaff);
  // Una página pedida por adelantado (preload del menú al pasar el mouse) se deja reutilizar
  // unos segundos, para que el clic que sigue no la vuelva a pedir al servidor.
  r.use((req, res, next) => {
    if (req.method === 'GET' && req.get('HX-Preloaded') === 'true') res.setHeader('Cache-Control', 'private, max-age=15');
    next();
  });
  /** Menú con sus contadores, la campana 🔔 y los avisos de arriba, para la página que se va a mostrar. */
  async function prepararMenu(req: Request, res: Response): Promise<void> {
    const secciones = construirNavSecciones(req.user!);
    const permisos = req.user!.permisos;
    const claves = contadoresNecesarios(secciones);
    if (permisos.includes('tickets:leer')) claves.push('ticketsCorreoSinLeer', 'ticketsAbiertos');
    if (permisos.includes('tickets:crear')) claves.push('ticketsPublicosPendientes');
    claves.push('consumoFirestore');
    // El buzón 🔔 no pasa por el caché de contadores: al abrir un ticket tiene que bajar de inmediato.
    const [contadores, sinLeer] = await Promise.all([
      contadoresDelMenu(container, claves, req.user!),
      permisos.includes('tickets:leer')
        ? container.resolve('respuestasSinLeerService').listarPara(req.user!).catch(() => [])
        : Promise.resolve(null),
    ]);
    // Menú: 💬 = respuestas de clientes y 🔒 = avisos de compañeros, sin leer por ti (por persona,
    // sin caché compartido). La campana 🔔 suma las dos.
    if (sinLeer !== null) {
      contadores.respuestasSinLeer = sinLeer.filter((r) => !r.paraUid).length;
      contadores.companerosSinLeer = sinLeer.filter((r) => r.paraUid).length;
    }
    const respuestasSinLeer = sinLeer === null ? null : sinLeer.length;
    res.locals.navSecciones = conContadores(secciones, contadores);
    res.locals.avisosGlobales = {
      buzonPendientes: contadores.ticketsPublicosPendientes ?? null,
      correoSinLeer: contadores.ticketsCorreoSinLeer ?? 0,
      respuestasSinLeer,
      // El número del icono de la pestaña (como el día en el de Google Calendar).
      ticketsAbiertos: contadores.ticketsAbiertos ?? null,
      consumoFirestore: (contadores.consumoFirestore ?? 0) >= PORCENTAJE_AVISO ? contadores.consumoFirestore : null,
    };
  }
  r.use(async (req, res, next) => {
    res.locals.area = 'backoffice';
    // Las consultas automáticas (chat del ticket cada 20 s, campana 🔔) piden JSON y no muestran
    // menú: armarlo ahí recalculaba sus contadores (~150 lecturas cada 2 min por pestaña abierta).
    if (req.method === 'GET' && (req.get('accept') ?? '').startsWith('application/json')) {
      res.locals.navSecciones = construirNavSecciones(req.user!);
      return next();
    }
    // Lo mismo con los pedazos que pide htmx (Ctrl+K con cada letra, secciones de configuración):
    // solo las navegaciones (hx-boost, precarga del menú) llevan el menú.
    if (
      req.method === 'GET' &&
      req.get('HX-Request') === 'true' &&
      req.get('HX-Boosted') !== 'true' &&
      !req.get('HX-Preloaded') &&
      !req.get('HX-History-Restore-Request')
    ) {
      res.locals.navSecciones = construirNavSecciones(req.user!);
      return next();
    }
    if (req.method === 'GET') {
      await prepararMenu(req, res);
      return next();
    }
    // Un POST casi siempre redirige: los contadores solo se calculan si de verdad muestra una
    // página (p. ej. «Guardar configuración»), y DESPUÉS del cambio, para que salgan al día.
    res.locals.navSecciones = construirNavSecciones(req.user!);
    const render = res.render.bind(res) as (...args: unknown[]) => void;
    res.render = ((...args: unknown[]) => {
      prepararMenu(req, res)
        .catch(() => undefined)
        .finally(() => render(...args));
    }) as typeof res.render;
    next();
  });

  r.get('/', requirePermission('dashboard:ver'), (req, res) =>
    container.resolve('dashboardController').ver(req, res),
  );
  r.get('/calendario', requirePermission('dashboard:ver'), (req, res) =>
    container.resolve('dashboardController').calendario(req, res),
  );

  r.get('/buscar', (req, res) => container.resolve('busquedaController').buscar(req, res));
  r.get('/buscar/kb/:idOrSlug', requirePermission('kb:leer'), (req, res) => kb().vistaRapida(req, res));

  // Manual de uso — visible para cualquier staff, sin permiso especial (es documentación).
  r.get('/manual', (req, res) => container.resolve('manualController').ver(req, res));

  // Acerca de — visible para cualquier staff; editar requiere configuracion:catalogos.
  r.get('/acerca-de', (req, res) => configuracion().acercaDeView(req, res));
  r.post('/acerca-de', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().acercaDePost(req, res),
  );

  // ── Usuarios ───────────────────────────────────────────────────────────────
  r.get('/mi-perfil', (req, res) => usuarios().miPerfilView(req, res));
  r.post('/mi-perfil', (req, res) => usuarios().miPerfilPost(req, res));
  const dosPasos = () => container.resolve('dosPasosController');
  r.get('/mi-perfil/dos-pasos', (req, res) => dosPasos().ver(req, res));
  r.post('/mi-perfil/dos-pasos/activar', (req, res) => dosPasos().activarPost(req, res));
  r.post('/mi-perfil/dos-pasos/desactivar', (req, res) => dosPasos().desactivarPost(req, res));
  r.post('/usuarios/:uid/dos-pasos/quitar', gestUsuarios, (req, res) => dosPasos().quitarPost(req, res));
  r.post('/mi-perfil/contrasena', (req, res) => usuarios().miPasswordPost(req, res));

  r.get('/usuarios', gestUsuarios, (req, res) => usuarios().listar(req, res));
  r.get('/usuarios/nuevo', gestUsuarios, (req, res) => usuarios().nuevo(req, res));
  r.get('/usuarios/permisos', gestUsuarios, (req, res) => usuarios().permisosView(req, res));
  r.post('/usuarios/permisos', gestUsuarios, (req, res) => usuarios().permisosPost(req, res));
  r.post('/usuarios', gestUsuarios, (req, res) => usuarios().crearPost(req, res));
  r.get('/usuarios/invitar-cliente', gestUsuarios, (req, res) => usuarios().invitarClienteGet(req, res));
  r.post('/usuarios/invitar-cliente', gestUsuarios, (req, res) => usuarios().invitarClientePost(req, res));
  r.get('/usuarios/:uid', gestUsuarios, (req, res) => usuarios().editar(req, res));
  r.post('/usuarios/:uid/eliminar', gestUsuarios, (req, res) => usuarios().eliminarPost(req, res));
  r.post('/usuarios/:uid/contrasena', gestUsuarios, (req, res) => usuarios().restablecerPasswordPost(req, res));
  r.post('/usuarios/:uid', gestUsuarios, (req, res) => usuarios().actualizarPost(req, res));

  const solicitudesAcceso = () => container.resolve('solicitudAccesoController');
  r.get('/solicitudes-acceso', gestUsuarios, (req, res) => solicitudesAcceso().listar(req, res));
  r.post('/solicitudes-acceso/:id/aprobar', gestUsuarios, (req, res) => solicitudesAcceso().aprobarPost(req, res));
  r.post('/solicitudes-acceso/:id/rechazar', gestUsuarios, (req, res) => solicitudesAcceso().rechazarPost(req, res));

  // ── Tickets ────────────────────────────────────────────────────────────────
  r.get('/tickets', leerTickets, (req, res) => tickets().listarView(req, res));
  r.get('/tickets/tablero', leerTickets, (req, res) => tickets().tableroView(req, res));
  r.get('/tickets/mis-asignados', leerTickets, (req, res) => tickets().misAsignadosView(req, res));
  r.get('/tickets/carga-agentes', requirePermission('tickets:asignar'), (req, res) =>
    tickets().cargaAgentesView(req, res),
  );
  const respuestas = () => container.resolve('respuestasController');
  r.get('/tickets/respuestas', leerTickets, (req, res) => respuestas().listarView(req, res));
  r.get('/tickets/respuestas/contador', leerTickets, (req, res) => respuestas().contadorJson(req, res));
  // 🔢 Tickets abiertos para el icono de la pestaña: usa el caché de 2 min de los contadores del
  // menú (a lo más un conteo cada 2 min), así que se puede consultar aunque la pestaña esté oculta.
  r.get('/tickets/abiertos/contador', leerTickets, async (req, res) => {
    const c = await contadoresDelMenu(container, ['ticketsAbiertos'], req.user!);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ n: c.ticketsAbiertos ?? 0 });
  });
  r.post('/tickets/respuestas/leidas', leerTickets, (req, res) => respuestas().todasLeidasPost(req, res));
  // «✨ Corregir» del editor: varias redacciones propuestas por Workers AI (solo el equipo).
  r.post('/tickets/corregir-texto', leerTickets, async (req, res) => {
    try {
      const b = (req.body ?? {}) as Record<string, unknown>;
      const r = await container
        .resolve('redactarConIAService')
        .proponer(req.user!, String(b.texto ?? ''), String(b.asunto ?? ''), b.tips === true);
      res.json({ ok: true, ...r });
    } catch (err) {
      res.status(422).json({ ok: false, detalle: err instanceof Error ? err.message : 'No se pudo corregir' });
    }
  });
  r.post('/tickets/:id/leida', leerTickets, (req, res) => respuestas().leidaPost(req, res));
  r.get('/tickets/buzon', requirePermission('tickets:crear'), (req, res) => tickets().buzonView(req, res));
  r.post('/tickets/buzon/:id/aceptar', requirePermission('tickets:crear'), (req, res) =>
    tickets().aceptarPublicoPost(req, res),
  );
  r.post('/tickets/buzon/:id/rechazar', requirePermission('tickets:crear'), (req, res) =>
    tickets().rechazarPublicoPost(req, res),
  );
  r.get('/tickets/nuevo', requirePermission('tickets:crear'), (req, res) => tickets().nuevoForm(req, res));
  r.get('/tickets/captura', requirePermission('tickets:crear'), (req, res) => tickets().capturaView(req, res));
  r.post('/tickets/captura', requirePermission('tickets:crear'), (req, res) => tickets().capturaRevisarPost(req, res));
  r.post('/tickets/captura/crear', requirePermission('tickets:crear'), async (req, res) => {
    await tickets().capturaCrearPost(req, res);
    cacheContadores.delete(container);
  });
  r.post('/tickets', requirePermission('tickets:crear'), (req, res) => tickets().crearPost(req, res));
  r.get('/tickets/exportar', leerTickets, (req, res) => tickets().exportarExcel(req, res));
  r.get('/tickets/:id', leerTickets, (req, res) => tickets().detalleView(req, res));
  r.get('/tickets/:id/notas/conteo', leerTickets, (req, res) => tickets().notasConteoJson(req, res));
  r.get('/tickets/:id/calendario.ics', leerTickets, (req, res) => tickets().calendarioIcs(req, res));
  r.get('/tickets/:id/imprimir', leerTickets, (req, res) => tickets().imprimirView(req, res));
  r.get('/tickets/:id/editar', requirePermission('tickets:editar'), (req, res) => tickets().editarForm(req, res));
  r.post('/tickets/:id/editar', requirePermission('tickets:editar'), (req, res) => tickets().editarPost(req, res));
  r.post('/tickets/:id/gestion', requirePermission('tickets:editar'), (req, res) =>
    tickets().gestionPost(req, res),
  );
  r.post('/tickets/:id/estado', requirePermission('tickets:cambiar_estado'), (req, res) =>
    tickets().cambiarEstadoPost(req, res),
  );
  r.post('/tickets/:id/asignar', requirePermission('tickets:asignar'), (req, res) =>
    tickets().asignarPost(req, res),
  );
  // Escribir o borrar un mensaje cambia el 💬 del menú: se olvida su caché para verlo al momento.
  const olvidarContadores = (): void => {
    cacheContadores.delete(container);
  };
  r.post('/tickets/:id/nota', requirePermission('tickets:editar'), async (req, res) => {
    await tickets().notaPost(req, res);
    olvidarContadores();
  });
  r.post('/tickets/:id/notas/:notaId/editar', requirePermission('tickets:editar'), (req, res) => tickets().notaEditarPost(req, res));
  r.post('/tickets/:id/notas/:notaId/eliminar', requirePermission('tickets:editar'), async (req, res) => {
    await tickets().notaEliminarPost(req, res);
    olvidarContadores();
  });
  r.post('/tickets/:id/aceptar-revision', requirePermission('tickets:editar'), async (req, res) => {
    await tickets().aceptarRevisionPost(req, res);
    olvidarContadores();
  });
  r.post('/tickets/:id/poner-en-revision', requirePermission('tickets:editar'), async (req, res) => {
    await tickets().ponerEnRevisionPost(req, res);
    olvidarContadores();
  });
  r.post('/tickets/:id/avisar-agente', requirePermission('tickets:editar'), (req, res) =>
    tickets().avisarAgentePost(req, res),
  );
  r.post('/tickets/:id/reenviar-correo', requirePermission('tickets:editar'), (req, res) =>
    tickets().reenviarCorreoPost(req, res),
  );
  r.post('/tickets/:id/adjuntos', requirePermission('tickets:editar'), (req, res) =>
    tickets().adjuntoSubirPost(req, res),
  );
  r.get('/tickets/:id/adjuntos/:adjId', leerTickets, (req, res) => tickets().adjuntoVerGet(req, res));
  r.post('/tickets/:id/adjuntos/:adjId/permanente', requirePermission('tickets:editar'), (req, res) =>
    tickets().adjuntoPermanentePost(req, res),
  );
  r.post('/tickets/:id/adjuntos/:adjId/eliminar', requirePermission('tickets:editar'), (req, res) =>
    tickets().adjuntoEliminarPost(req, res),
  );
  r.post('/tickets/:id/agenda', requirePermission('tickets:editar'), (req, res) =>
    tickets().agendaPost(req, res),
  );
  r.post('/tickets/:id/tiempo', requirePermission('tickets:editar'), (req, res) =>
    tickets().tiempoPost(req, res),
  );
  r.post('/tickets/:id/incluir-tiempo-descripcion', requirePermission('tickets:editar'), (req, res) =>
    tickets().incluirTiempoDescripcionPost(req, res),
  );
  r.post('/tickets/:id/facturar', requirePermission('tickets:editar'), (req, res) =>
    tickets().facturarPost(req, res),
  );
  r.post('/tickets/:id/archivar', requirePermission('tickets:eliminar'), (req, res) =>
    tickets().archivarPost(req, res),
  );
  r.post('/tickets/:id/liberar-folio', requirePermission('papelera:gestionar'), async (req, res) => {
    await tickets().liberarFolioPost(req, res);
    olvidarContadores();
  });

  // ── Empresas ───────────────────────────────────────────────────────────────
  r.get('/empresas', requirePermission('empresas:leer'), (req, res) => empresas().listar(req, res));
  r.get('/empresas/nueva', requirePermission('empresas:crear'), (req, res) => empresas().nuevo(req, res));
  r.post('/empresas', requirePermission('empresas:crear'), (req, res) => empresas().crearPost(req, res));
  r.post('/empresas/avisar', requirePermission('empresas:editar'), (req, res) => empresas().avisarPost(req, res));
  r.post('/empresas/avisar/confirmar', requirePermission('empresas:editar'), (req, res) =>
    empresas().avisarConfirmarPost(req, res),
  );
  r.get('/empresas/exportar', requirePermission('empresas:leer'), (req, res) => empresas().exportarExcel(req, res));
  r.get('/empresas/importar', requirePermission('empresas:crear'), (req, res) => empresas().importarView(req, res));
  r.post('/empresas/importar', requirePermission('empresas:crear'), uploadExcel, (req, res) =>
    empresas().importarPost(req, res),
  );
  r.get('/empresas/:id', requirePermission('empresas:leer'), (req, res) => empresas().ver(req, res));
  r.get('/empresas/:id/editar', requirePermission('empresas:editar'), (req, res) => empresas().editar(req, res));
  r.post('/empresas/:id', requirePermission('empresas:editar'), (req, res) => empresas().actualizarPost(req, res));
  r.get('/empresas/:id/unir', requirePermission('empresas:eliminar'), (req, res) => empresas().unirView(req, res));
  r.post('/empresas/:id/unir', requirePermission('empresas:eliminar'), (req, res) => empresas().unirPost(req, res));
  r.post('/empresas/:id/contactos/juntar', requirePermission('empresas:editar'), (req, res) =>
    empresas().juntarContactosPost(req, res),
  );
  r.post('/empresas/:id/archivar', requirePermission('empresas:eliminar'), (req, res) => empresas().archivarPost(req, res));
  r.post('/empresas/:id/favorita', requirePermission('empresas:editar'), (req, res) => empresas().favoritaPost(req, res));

  // ── Contactos ──────────────────────────────────────────────────────────────
  r.get('/contactos', requirePermission('contactos:leer'), (req, res) => contactos().listar(req, res));
  r.get('/contactos/nuevo', requirePermission('contactos:crear'), (req, res) => contactos().nuevo(req, res));
  r.post('/contactos', requirePermission('contactos:crear'), (req, res) => contactos().crearPost(req, res));
  r.get('/contactos/exportar', requirePermission('contactos:leer'), (req, res) => contactos().exportarExcel(req, res));
  r.get('/contactos/importar', requirePermission('contactos:crear'), (req, res) => contactos().importarView(req, res));
  r.post('/contactos/importar', requirePermission('contactos:crear'), uploadExcel, (req, res) =>
    contactos().importarPost(req, res),
  );
  r.get('/contactos/:id/editar', requirePermission('contactos:editar'), (req, res) => contactos().editar(req, res));
  r.post('/contactos/:id', requirePermission('contactos:editar'), (req, res) => contactos().actualizarPost(req, res));
  r.post('/contactos/:id/archivar', requirePermission('contactos:eliminar'), (req, res) => contactos().archivarPost(req, res));

  // ── Cotizaciones ───────────────────────────────────────────────────────────
  const reportes = () => container.resolve('reportesController');
  r.get('/reportes', requirePermission('tickets:leer_todos'), (req, res) => reportes().ver(req, res));
  r.get('/reportes/:seccion.csv', requirePermission('tickets:leer_todos'), (req, res) => reportes().csv(req, res));

  const leerCot = requirePermission('cotizaciones:leer');
  const ventas = () => container.resolve('oportunidadController');
  r.get('/ventas', leerCot, (req, res) => ventas().embudo(req, res));
  r.get('/ventas/nueva', requirePermission('cotizaciones:crear'), (req, res) => ventas().nuevo(req, res));
  r.post('/ventas', requirePermission('cotizaciones:crear'), (req, res) => ventas().crearPost(req, res));
  r.get('/ventas/:id/editar', requirePermission('cotizaciones:editar'), (req, res) => ventas().editar(req, res));
  r.post('/ventas/:id/mover', requirePermission('cotizaciones:editar'), (req, res) => ventas().moverPost(req, res));
  r.post('/ventas/:id/eliminar', requirePermission('cotizaciones:editar'), (req, res) => ventas().eliminarPost(req, res));
  r.post('/ventas/:id', requirePermission('cotizaciones:editar'), (req, res) => ventas().actualizarPost(req, res));
  r.get('/cotizaciones', leerCot, (req, res) => cotizaciones().listar(req, res));
  r.get('/cotizaciones/calculadora', requirePermission('cotizaciones:crear'), (req, res) => cotizaciones().calculadoraForm(req, res));
  r.post('/cotizaciones/calcular', requirePermission('cotizaciones:crear'), (req, res) => cotizaciones().calcularPost(req, res));
  r.get('/cotizaciones/nueva', requirePermission('cotizaciones:crear'), (req, res) => cotizaciones().nuevo(req, res));
  r.post('/cotizaciones', requirePermission('cotizaciones:crear'), (req, res) => cotizaciones().crearPost(req, res));
  r.get('/cotizaciones/:id', leerCot, (req, res) => cotizaciones().ver(req, res));
  r.get('/cotizaciones/:id/imprimir', leerCot, (req, res) => cotizaciones().imprimir(req, res));
  r.get('/cotizaciones/:id/editar', requirePermission('cotizaciones:editar'), (req, res) => cotizaciones().editar(req, res));
  r.post('/cotizaciones/:id/estado', requirePermission('cotizaciones:editar'), (req, res) => cotizaciones().cambiarEstadoPost(req, res));
  r.post('/cotizaciones/:id/enviar', requirePermission('cotizaciones:editar'), (req, res) => cotizaciones().enviarPost(req, res));
  r.post('/cotizaciones/:id/duplicar', requirePermission('cotizaciones:crear'), (req, res) => cotizaciones().duplicarPost(req, res));
  r.post('/cotizaciones/:id/eliminar', requirePermission('cotizaciones:editar'), (req, res) => cotizaciones().eliminarPost(req, res));
  r.post('/cotizaciones/:id/crear-ticket', requirePermission('tickets:crear'), (req, res) => cotizaciones().crearTicketPost(req, res));
  r.post('/cotizaciones/:id', requirePermission('cotizaciones:editar'), (req, res) => cotizaciones().actualizarPost(req, res));

  // ── Versiones de sistemas ──────────────────────────────────────────────────
  r.get('/versiones', requirePermission('versiones:leer'), (req, res) => versiones().listar(req, res));
  r.get('/versiones/avisos', requirePermission('versiones:editar'), (req, res) => versiones().avisosView(req, res));
  r.post('/versiones/avisos', requirePermission('versiones:editar'), (req, res) => versiones().avisosPost(req, res));
  r.get('/versiones/mercado', requirePermission('versiones:editar'), (req, res) => versiones().mercadoView(req, res));
  // Guardar versiones cambia el número del menú: se olvida su caché para verlo al momento.
  r.post('/versiones/mercado', requirePermission('versiones:editar'), async (req, res) => {
    await versiones().mercadoPost(req, res);
    cacheContadores.delete(container);
  });
  r.get('/versiones/historial', requirePermission('versiones:leer'), (req, res) => versiones().historialView(req, res));
  r.get('/versiones/historial.xlsx', requirePermission('versiones:leer'), (req, res) => versiones().historialExcel(req, res));
  r.get('/versiones/reporte', requirePermission('versiones:leer'), (req, res) => versiones().reporteView(req, res));
  r.get('/versiones/reporte.xlsx', requirePermission('versiones:leer'), (req, res) => versiones().reporteExcel(req, res));
  r.get('/versiones/reporte/imprimir', requirePermission('versiones:leer'), (req, res) => versiones().reporteImprimir(req, res));
  r.post('/versiones/reporte/enviar', requirePermission('versiones:editar'), (req, res) => versiones().reporteEnviarPost(req, res));
  r.get('/versiones/nueva', requirePermission('versiones:editar'), (req, res) => versiones().nuevo(req, res));
  r.post('/versiones', requirePermission('versiones:editar'), async (req, res) => {
    await versiones().guardarPost(req, res);
    cacheContadores.delete(container);
  });
  r.get('/versiones/:id/editar', requirePermission('versiones:editar'), (req, res) => versiones().editar(req, res));
  r.post('/versiones/:id', requirePermission('versiones:editar'), async (req, res) => {
    await versiones().guardarPost(req, res);
    cacheContadores.delete(container);
  });
  r.post('/versiones/:id/eliminar', requirePermission('versiones:editar'), async (req, res) => {
    await versiones().eliminarPost(req, res);
    cacheContadores.delete(container);
  });

  // ── Base de conocimiento ───────────────────────────────────────────────────
  // kb:leer = a quien marcó el propietario; kb:escribir/kb:publicar = solo
  // el propietario (ver `aplicarAccesoKB`). No hay alta ni edición a mano: todo entra indexando.
  r.get('/kb', requirePermission('kb:leer'), (req, res) => kb().listar(req, res));
  r.get('/kb/indice.json', requirePermission('kb:escribir'), (req, res) => kb().indiceJson(req, res));
  r.post('/kb/indexar', requirePermission('kb:escribir'), (req, res) => kb().indexarPost(req, res));
  r.post('/kb/quitar', requirePermission('kb:publicar'), (req, res) => kb().quitarPost(req, res));
  r.get('/kb/acceso', requirePermission('kb:publicar'), (req, res) => kb().accesoView(req, res));
  r.post('/kb/acceso', requirePermission('kb:publicar'), (req, res) => kb().accesoPost(req, res));
  r.get('/kb/export.zip', requirePermission('kb:publicar'), (req, res) => kb().exportZip(req, res));
  r.get('/kb/comparar', requirePermission('kb:leer'), (req, res) => kb().comparar(req, res));
  const pizarra = () => container.resolve('pizarraKBController');
  r.get('/kb/pizarra', requirePermission('kb:leer'), (req, res) => pizarra().ver(req, res));
  r.post('/kb/historial/limpiar', requirePermission('kb:leer'), (req, res) => kb().historialLimpiarPost(req, res));
  r.post('/kb/pizarra', requirePermission('kb:leer'), (req, res) => pizarra().guardarJson(req, res));
  r.post('/kb/:id/eliminar', requirePermission('kb:publicar'), (req, res) => kb().eliminarPost(req, res));
  r.get('/kb/:idOrSlug', requirePermission('kb:leer'), (req, res) => kb().ver(req, res));

  // ── Seguimiento comercial ──────────────────────────────────────────────────
  r.get('/tareas', requirePermission('seguimiento:leer'), (req, res) => seguimiento().tareas(req, res));
  r.post('/tareas', requirePermission('seguimiento:gestionar'), (req, res) => seguimiento().crearTareaPost(req, res));
  r.post('/tareas/:id/marcar', requirePermission('seguimiento:gestionar'), (req, res) => seguimiento().marcarTareaPost(req, res));
  r.post('/tareas/:id/eliminar', requirePermission('seguimiento:gestionar'), (req, res) => seguimiento().eliminarTareaPost(req, res));
  r.post('/interacciones', requirePermission('seguimiento:gestionar'), (req, res) => seguimiento().crearInteraccionPost(req, res));
  r.post('/interacciones/:id/eliminar', requirePermission('seguimiento:gestionar'), (req, res) =>
    seguimiento().eliminarInteraccionPost(req, res),
  );

  // ── Eventos ────────────────────────────────────────────────────────────────
  r.get('/eventos', requirePermission('eventos:leer'), (req, res) => eventos().listar(req, res));
  r.get('/eventos/nuevo', requirePermission('eventos:gestionar'), (req, res) => eventos().nuevo(req, res));
  r.get('/eventos/plantilla-invitados.xlsx', requirePermission('eventos:gestionar'), (req, res) => eventos().plantillaListaGet(req, res));
  r.post('/eventos/lista-excel', requirePermission('eventos:gestionar'), uploadExcel, (req, res) => eventos().listaExcelPost(req, res));
  r.post('/eventos/ejemplos', requirePermission('eventos:gestionar'), (req, res) => eventos().ejemplosCrearPost(req, res));
  r.post('/eventos/ejemplos/invitar', requirePermission('eventos:gestionar'), (req, res) => eventos().ejemplosInvitarPost(req, res));
  r.post('/eventos/ejemplos/eliminar', requirePermission('eventos:gestionar'), (req, res) => eventos().ejemplosEliminarPost(req, res));
  r.post('/eventos', requirePermission('eventos:gestionar'), (req, res) => eventos().guardarPost(req, res));
  r.get('/eventos/:id', requirePermission('eventos:leer'), (req, res) => eventos().ver(req, res));
  r.get('/eventos/:id/vista-previa', requirePermission('eventos:leer'), (req, res) =>
    container.resolve('eventoPublicoController').vistaPrevia(req, res),
  );
  r.post('/eventos/:id/enviarme-prueba', requirePermission('eventos:gestionar'), (req, res) => eventos().enviarPruebaPost(req, res));
  r.get('/eventos/:id/editar', requirePermission('eventos:gestionar'), (req, res) => eventos().editar(req, res));
  r.post('/eventos/:id', requirePermission('eventos:gestionar'), (req, res) => eventos().guardarPost(req, res));
  r.post('/eventos/:id/eliminar', requirePermission('eventos:gestionar'), (req, res) => eventos().eliminarPost(req, res));
  r.post('/eventos/:id/flayer', requirePermission('eventos:gestionar'), (req, res) => eventos().flayerSubirPost(req, res));
  r.post('/eventos/:id/flayer/eliminar', requirePermission('eventos:gestionar'), (req, res) => eventos().flayerEliminarPost(req, res));
  r.post('/eventos/:id/inscritos/:insId/marcar', requirePermission('eventos:gestionar'), (req, res) => eventos().marcarInscripcionPost(req, res));
  r.post('/eventos/:id/inscritos/:insId/reenviar', requirePermission('eventos:gestionar'), (req, res) => eventos().reenviarPost(req, res));
  r.post('/eventos/:id/inscritos/:insId', requirePermission('eventos:gestionar'), (req, res) => eventos().inscritoActualizarPost(req, res));
  r.post('/eventos/:id/inscritos/:insId/contactado', requirePermission('eventos:gestionar'), (req, res) => eventos().inscritoContactadoPost(req, res));
  r.post('/eventos/:id/inscritos/:insId/eliminar', requirePermission('eventos:gestionar'), (req, res) => eventos().inscritoEliminarPost(req, res));
  r.post('/eventos/:id/inscritos/:insId/lista-negra', requirePermission('eventos:gestionar'), (req, res) => eventos().inscritoListaNegraPost(req, res));
  r.get('/eventos/:id/inscritos.xlsx', requirePermission('eventos:leer'), (req, res) => eventos().exportarInscritosExcel(req, res));
  r.post('/eventos/:id/lista-negra', requirePermission('eventos:gestionar'), (req, res) => eventos().listaNegraAgregarPost(req, res));
  r.post('/eventos/:id/lista-negra/quitar', requirePermission('eventos:gestionar'), (req, res) => eventos().listaNegraQuitarPost(req, res));
  r.post('/eventos/:id/invitaciones/enviar', requirePermission('eventos:gestionar'), (req, res) => eventos().invitacionesEnviarPost(req, res));
  r.post('/eventos/:id/envio', requirePermission('eventos:gestionar'), (req, res) => eventos().envioPost(req, res));
  r.post('/eventos/:id/invitaciones/:invId/whatsapp', requirePermission('eventos:gestionar'), (req, res) => eventos().invitacionWspPost(req, res));
  r.post('/eventos/:id/invitaciones/:invId/enviar', requirePermission('eventos:gestionar'), (req, res) => eventos().invitacionEnviarPost(req, res));
  r.post('/eventos/:id/empresas', requirePermission('eventos:gestionar'), (req, res) => eventos().empresaAgregarPost(req, res));
  r.post('/eventos/:id/empresas/varias', requirePermission('eventos:gestionar'), (req, res) => eventos().empresasVariasPost(req, res));
  r.post('/eventos/:id/empresas/:invId', requirePermission('eventos:gestionar'), (req, res) => eventos().empresaActualizarPost(req, res));
  r.post('/eventos/:id/empresas/:invId/quitar', requirePermission('eventos:gestionar'), (req, res) => eventos().empresaQuitarPost(req, res));
  r.post('/eventos/:id/difusion/lista', requirePermission('eventos:gestionar'), (req, res) => eventos().difusionListaPost(req, res));
  r.post('/eventos/:id/difusion/enviar', requirePermission('eventos:gestionar'), (req, res) => eventos().difusionEnviarPost(req, res));
  r.post('/eventos/:id/difusion/vaciar', requirePermission('eventos:gestionar'), (req, res) => eventos().difusionVaciarPost(req, res));
  r.post('/eventos/:id/difusion', requirePermission('eventos:gestionar'), (req, res) => eventos().difusionAgregarPost(req, res));
  r.post('/eventos/:id/difusion/:difId/whatsapp', requirePermission('eventos:gestionar'), (req, res) => eventos().difusionWspPost(req, res));
  r.post('/eventos/:id/difusion/:difId/correo', requirePermission('eventos:gestionar'), (req, res) => eventos().difusionCorreoPost(req, res));
  r.post('/eventos/:id/difusion/:difId/quitar', requirePermission('eventos:gestionar'), (req, res) => eventos().difusionQuitarPost(req, res));
  r.post('/eventos/:id/externos/lista', requirePermission('eventos:gestionar'), (req, res) => eventos().externosListaPost(req, res));
  r.post('/eventos/:id/externos', requirePermission('eventos:gestionar'), (req, res) => eventos().externoAgregarPost(req, res));
  r.post('/eventos/:id/externos/:extId', requirePermission('eventos:gestionar'), (req, res) => eventos().externoActualizarPost(req, res));
  r.post('/eventos/:id/externos/:extId/quitar', requirePermission('eventos:gestionar'), (req, res) => eventos().externoQuitarPost(req, res));

  // ── Papelera ───────────────────────────────────────────────────────────────
  r.get('/papelera', requirePermission('papelera:gestionar'), (req, res) => papelera().ver(req, res));
  r.post('/papelera/restaurar', requirePermission('papelera:gestionar'), (req, res) =>
    papelera().restaurarPost(req, res),
  );
  r.post('/papelera/eliminar', requirePermission('papelera:gestionar'), (req, res) =>
    papelera().eliminarPost(req, res),
  );
  r.post('/papelera/vaciar', requirePermission('papelera:gestionar'), (req, res) =>
    papelera().vaciarPost(req, res),
  );

  // ── Filtros guardados (búsquedas frecuentes personales) ────────────────────
  // ── 🗒️ Notas personales (tipo Sticky Notes) ─────────────────────────────────
  const notas = () => container.resolve('notasController');
  // Solo quien prendió 🗒️ Mis notas en Mi perfil las ve (a los demás ni les aparecen).
  const conNotas: RequestHandler = (req, res, next) => {
    if (req.user?.usarNotas) return next();
    if (req.method === 'GET') return res.redirect('/app/mi-perfil#notas');
    res.status(403).json({ ok: false, detalle: 'Activa 🗒️ Mis notas en Mi perfil' });
  };
  r.post('/mi-perfil/notas', (req, res) => notas().activarPost(req, res));
  r.use('/notas', conNotas);
  r.post('/notas/sticky/importar', (req, res) => notas().stickyImportarPost(req, res));
  r.post('/notas/sticky/desde', (req, res) => notas().stickyDesdePost(req, res));
  r.post('/notas/sticky/conector', (req, res) => notas().conectorDescargaPost(req, res));
  r.get('/notas/sticky/estado', (req, res) => notas().stickyEstadoGet(req, res));
  r.post('/notas/sticky/conector/quitar', (req, res) => notas().conectorQuitarPost(req, res));
  r.post('/notas/papelera/vaciar', (req, res) => notas().vaciarPapeleraPost(req, res));
  r.get('/notas', (req, res) => notas().vista(req, res));
  r.post('/notas', (req, res) => notas().guardarPost(req, res));
  r.post('/notas/:id/eliminar', (req, res) => notas().eliminarPost(req, res));
  r.post('/notas/:id/restaurar', (req, res) => notas().restaurarPost(req, res));
  r.get('/notas/imagenes/:imgId', (req, res) => notas().imagenGet(req, res));
  r.post('/notas/:id/imagenes', (req, res) => notas().imagenPost(req, res));
  r.post('/notas/:id/imagenes/:imgId/eliminar', (req, res) => notas().quitarImagenPost(req, res));
  r.post('/notas/:id/borrar-definitivo', (req, res) => notas().borrarDefinitivoPost(req, res));
  const filtros = () => container.resolve('filtrosController');
  r.post('/filtros', (req, res) => filtros().guardarPost(req, res));
  r.post('/filtros/:id/eliminar', (req, res) => filtros().eliminarPost(req, res));

  // ── Bitácora ───────────────────────────────────────────────────────────────
  r.get('/bitacora', requirePermission('bitacora:leer'), (req, res) => bitacora().listar(req, res));
  r.get('/bitacora/export.csv', requirePermission('bitacora:leer'), (req, res) =>
    bitacora().exportarCsv(req, res),
  );
  r.post('/bitacora/limpiar', requirePermission('bitacora:gestionar'), (req, res) =>
    bitacora().limpiar(req, res),
  );

  // ── Configuración ──────────────────────────────────────────────────────────
  r.get('/configuracion', requirePermission('configuracion:catalogos'), (req, res) =>
    res.redirect('/app/configuracion/tickets'),
  );
  r.get('/configuracion/tickets', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().ticketsView(req, res),
  );
  r.post('/configuracion/tickets', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().ticketsPost(req, res),
  );
  r.post('/configuracion/tickets/cambiar-estado', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().cambiarEstadoPost(req, res),
  );
  r.get('/configuracion/cotizaciones', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().cotizacionesView(req, res),
  );
  r.post('/configuracion/cotizaciones', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().cotizacionesPost(req, res),
  );
  r.get('/configuracion/integraciones', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().integracionesView(req, res),
  );
  r.post('/configuracion/integraciones', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().integracionesPost(req, res),
  );
  r.post(
    '/configuracion/integraciones/probar-webhook',
    requirePermission('configuracion:integraciones'),
    (req, res) => configuracion().probarWebhookPost(req, res),
  );
  r.post(
    '/configuracion/integraciones/probar-whatsapp',
    requirePermission('configuracion:integraciones'),
    (req, res) => configuracion().probarWhatsappPost(req, res),
  );
  r.post(
    '/configuracion/integraciones/probar-whatsapp-clientes',
    requirePermission('configuracion:integraciones'),
    (req, res) => configuracion().probarWhatsappClientesPost(req, res),
  );
  r.post(
    '/configuracion/integraciones/probar-correo',
    requirePermission('configuracion:integraciones'),
    (req, res) => configuracion().probarCorreoPost(req, res),
  );
  r.post(
    '/configuracion/integraciones/entregas-correo',
    requirePermission('configuracion:integraciones'),
    (req, res) => configuracion().entregasCorreoPost(req, res),
  );
  r.get('/configuracion/correo-entrante', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().correoEntranteView(req, res),
  );
  r.post('/configuracion/correo-entrante', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().correoEntrantePost(req, res),
  );
  r.post('/configuracion/correo-entrante/remitente', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().correoRemitentePost(req, res),
  );
  r.post('/configuracion/correo-entrante/clave', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().correoClaveWebhookPost(req, res),
  );
  r.post('/configuracion/correo-entrante/probar', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().correoEntranteProbarPost(req, res),
  );
  r.post('/configuracion/correo-entrante/revisar', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().correoEntranteRevisarPost(req, res),
  );
  r.get('/configuracion/backup', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().backupView(req, res),
  );
  r.get('/configuracion/backup/descargar', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().backupDescargar(req, res),
  );
  r.get('/configuracion/backup/imagenes', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().backupImagenesResumen(req, res),
  );
  r.get('/configuracion/backup/imagenes.zip', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().backupImagenesZip(req, res),
  );
  r.get('/configuracion/backup/limpieza', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().limpiezaView(req, res),
  );
  r.get('/configuracion/backup/limpieza.zip', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().limpiezaZip(req, res),
  );
  r.post('/configuracion/backup/limpieza/eliminar', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().limpiezaEliminarPost(req, res),
  );
  r.post('/configuracion/backup/restaurar', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().backupRestaurarPost(req, res),
  );
  r.post('/configuracion/backup/importar-crm-viejo', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().importarCrmViejoPost(req, res),
  );
  r.get('/configuracion/excel', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().excelView(req, res),
  );
  r.post('/configuracion/excel', requirePermission('configuracion:integraciones'), (req, res) =>
    configuracion().excelExportarPost(req, res),
  );
  r.post('/configuracion/excel/importar', requirePermission('configuracion:integraciones'), uploadExcel, (req, res) =>
    configuracion().excelImportarPost(req, res),
  );
  r.get('/configuracion/calculadora', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().calculadoraView(req, res),
  );
  r.post('/configuracion/calculadora', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().calculadoraPost(req, res),
  );
  r.get('/configuracion/apariencia', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().aparienciaView(req, res),
  );
  r.post('/configuracion/apariencia/logo', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().logoSubirPost(req, res),
  );
  r.post('/configuracion/apariencia/logo/eliminar', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().logoEliminarPost(req, res),
  );
  r.get('/configuracion/resumen', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().resumenView(req, res),
  );
  r.post('/configuracion/resumen', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().resumenPost(req, res),
  );
  r.post('/configuracion/resumen/enviar', requirePermission('configuracion:catalogos'), (req, res) =>
    configuracion().resumenEnviarPost(req, res),
  );

  return r;
}
