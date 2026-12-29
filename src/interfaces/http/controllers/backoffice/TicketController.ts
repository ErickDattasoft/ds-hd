import type { ICotizacionRepository } from '../../../../core/ports/repositories/ICotizacionRepository.js';
import { adjuntoSeMuestraEnLinea } from '../../../../core/entities/AdjuntoTicket.js';
import type { Ticket } from '../../../../core/entities/Ticket.js';
import type { EditarTicketService } from '../../../../application/tickets/EditarTicketService.js';
import type { IContadorRepository } from '../../../../core/ports/repositories/IContadorRepository.js';
import { CONTADOR_TICKETS } from '../../../../application/tickets/constantes.js';
import type { Request, Response } from 'express';
import type { SessionUser } from '../../../../application/shared/SessionUser.js';
import type { CrearTicketService } from '../../../../application/tickets/CrearTicketService.js';
import type { ActualizarEstadoTicketService } from '../../../../application/tickets/ActualizarEstadoTicketService.js';
import type { AsignarAgenteService } from '../../../../application/tickets/AsignarAgenteService.js';
import { RegistrarNotaService } from '../../../../application/tickets/RegistrarNotaService.js';
import { archivoIcs, linkGoogleCalendar } from '../../../../application/shared/calendario.js';
import { citaDeTicket } from '../../../../application/tickets/avisoAsignacion.js';
import type { ReenviarCorreoTicketService } from '../../../../application/tickets/ReenviarCorreoTicketService.js';
import type { AdjuntoTicketService } from '../../../../application/tickets/AdjuntoTicketService.js';
import type { ActualizarGestionTicketService } from '../../../../application/tickets/ActualizarGestionTicketService.js';
import type { MarcarFacturacionService } from '../../../../application/tickets/MarcarFacturacionService.js';
import type { ProgramarAtencionService } from '../../../../application/tickets/ProgramarAtencionService.js';
import type { AjustarTiempoService } from '../../../../application/tickets/AjustarTiempoService.js';
import type { ArchivarTicketService } from '../../../../application/tickets/ArchivarTicketService.js';
import type { ListarTicketsService } from '../../../../application/tickets/ListarTicketsService.js';
import type { VerTicketService } from '../../../../application/tickets/VerTicketService.js';
import type { PanelCargaAgentesService } from '../../../../application/tickets/PanelCargaAgentesService.js';
import type { GestionTicketPublicoService } from '../../../../application/tickets/GestionTicketPublicoService.js';
import type { TicketExcelService } from '../../../../application/tickets/TicketExcelService.js';
import type { ITicketPublicoRepository } from '../../../../core/ports/repositories/ITicketPublicoRepository.js';
import type { IUsuarioRepository } from '../../../../core/ports/repositories/IUsuarioRepository.js';
import type { IContactoRepository } from '../../../../core/ports/repositories/IContactoRepository.js';
import type { IEmpresaRepository } from '../../../../core/ports/repositories/IEmpresaRepository.js';
import type { IClock } from '../../../../core/ports/services/IClock.js';
import type { FiltroTickets } from '../../../../core/ports/repositories/ITicketQueries.js';
import { parsePrioridad } from '../../../../core/entities/value-objects/Prioridad.js';
import { alcanceTickets } from '../../../../application/tickets/alcance.js';
import { ROLES_ASIGNABLES } from '../../../../core/entities/value-objects/Rol.js';
import {
  esEstadoFacturacion,
  esFacturacionCompletada,
  opcionesFacturacion,
  parseEstadoFacturacion,
  valorFacturacion,
} from '../../../../core/entities/value-objects/EstadoFacturacion.js';
import { parseAgenda } from '../../../../core/entities/value-objects/AgendaTicket.js';
import { sanitizarDescripcionHtml } from '../../../../core/entities/value-objects/descripcionHtml.js';
import { ticketVM, type TicketVM } from '../../presenters/TicketPresenter.js';
import type { RespuestasSinLeerService } from '../../../../application/tickets/RespuestasSinLeerService.js';
import type { NotasPersonalesService } from '../../../../application/notas/NotasPersonalesService.js';
import { camposDeError } from '../../support/errores.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../../../../core/errors/DomainError.js';
import { esEstadoCerrado, esEstadoFinal, esEstadoResuelto } from '../../../../core/entities/value-objects/EstadoTicket.js';
import { contactoDeEmpresa } from '../../../../application/contactos/contactoDeEmpresa.js';
import { grupoPorDefecto } from '../../../../core/entities/ConfiguracionTickets.js';
import { descripcionDeNota, interpretarNota, juntarNotas, separarConOrigen, separarNotas } from '../../../../application/tickets/capturaRapida.js';
import { textoOHtmlASeguro } from '../../../../core/entities/value-objects/descripcionHtml.js';
import { instanteMexico } from '../../../../core/entities/value-objects/horaMexico.js';

/** Valores de casillas con el mismo `name` (llegan como string o como arreglo). */
const casillas = (v: unknown): string[] =>
  ([] as unknown[]).concat(v ?? []).map((x) => String(x).trim()).filter(Boolean);
/** Dirección del CRM según la petición (para los enlaces de la cita). */
const urlBase = (req: Request): string => `${req.protocol}://${req.get('host') ?? ''}`;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Estados de facturación como opciones de `<select>`. */
export const catalogoFacturacion = (catalogo?: readonly string[], actual?: string): { valor: string; etiqueta: string }[] =>
  opcionesFacturacion(catalogo, actual);

/** Módulo de tickets del back-office. */
export class TicketController {
  constructor(
    private readonly crear: CrearTicketService,
    private readonly cambiarEstado: ActualizarEstadoTicketService,
    private readonly asignar: AsignarAgenteService,
    private readonly registrarNota: RegistrarNotaService,
    private readonly reenviarCorreo: ReenviarCorreoTicketService,
    private readonly adjuntos: AdjuntoTicketService,
    private readonly gestion: ActualizarGestionTicketService,
    private readonly facturar: MarcarFacturacionService,
    private readonly programarAtencion: ProgramarAtencionService,
    private readonly ajustarTiempo: AjustarTiempoService,
    private readonly archivar: ArchivarTicketService,
    private readonly listar: ListarTicketsService,
    private readonly ver: VerTicketService,
    private readonly cargaAgentes: PanelCargaAgentesService,
    private readonly gestionPublico: GestionTicketPublicoService,
    private readonly buzon: ITicketPublicoRepository,
    private readonly usuarios: IUsuarioRepository,
    private readonly contactosRepo: IContactoRepository,
    private readonly empresasRepo: IEmpresaRepository,
    private readonly clock: IClock,
    private readonly excel: TicketExcelService,
    private readonly contadores: IContadorRepository,
    private readonly editar: EditarTicketService,
    private readonly cotizacionesRepo?: ICotizacionRepository,
    private readonly respuestas?: RespuestasSinLeerService,
    private readonly notasPersonales?: NotasPersonalesService,
  ) {}

  /**
   * Convierte tickets a VM marcando los que tienen respuesta del cliente sin leer (buzón 🔔).
   * Una sola lectura del buzón por página, aunque sean varias listas (columnas del tablero).
   */
  private async vmsConRespuestas(req: Request, ...listas: Ticket[][]): Promise<TicketVM[][]> {
    const ahora = this.clock.now();
    const sinLeer = this.respuestas ? await this.respuestas.listarPara(req.user!).catch(() => []) : [];
    const porTicket = new Map(sinLeer.map((r) => [r.ticketId, r]));
    return listas.map((tickets) =>
      tickets.map((t) => {
        const r = porTicket.get(t.id);
        return { ...ticketVM(t, ahora), respuestaSinLeer: r ? { autorNombre: r.autorNombre, extracto: r.extracto } : null };
      }),
    );
  }

  /**
   * Filtro de la URL. El agente se busca por uid **o por nombre** ("Agente"/"Canalizado a"): los
   * tickets migrados del CRM viejo traen solo el nombre, y allá casi todo se asignaba por
   * "Canalizado a".
   */
  private async filtroDeQuery(req: Request): Promise<FiltroTickets> {
    const q = req.query;
    const agenteUid = str(q.agente);
    const agente = agenteUid ? await this.usuarios.findByUid(agenteUid).catch(() => null) : null;
    return {
      ...(agenteUid ? { deAgente: { uid: agenteUid, nombre: agente?.nombre ?? '' } } : {}),
      ...(str(q.estado) ? { estado: str(q.estado) } : {}),
      ...(str(q.prioridad) ? { prioridad: str(q.prioridad) } : {}),
      ...(str(q.grupo) ? { grupo: str(q.grupo) } : {}),
      ...(q.sinAsignar === '1' ? { sinAsignar: true } : {}),
      ...(str(q.texto) ? { texto: str(q.texto) } : {}),
      ...(str(q.tipo) ? { tipo: str(q.tipo) } : {}),
      ...(str(q.distribuidor) ? { distribuidor: str(q.distribuidor) } : {}),
      ...(str(q.facturacion) ? { facturacion: str(q.facturacion) } : {}),
      // "Incluir cerrados" viene marcado de fábrica: al abrir Tickets se ve el historial
      // completo, que es lo que se quiere al buscar algo. Solo se acota a abiertos cuando se
      // desmarca la casilla a mano, y eso se sabe porque el formulario manda `f=1`.
      ...(q.f === '1' && q.abiertos !== '0' ? { soloAbiertos: true } : {}),
      ...(q.agenda === '1' ? { soloProgramados: true } : {}),
      ...(q.platica === '1' ? { conPlatica: true } : {}),
      ...(q.pre === '1' ? { preTicket: true } : {}),
      ...(q.sinEmpresa === '1' ? { empresaPorCrear: true } : {}),
      archivado: false,
    };
  }

  listarView = async (req: Request, res: Response): Promise<void> => {
    const filtro = await this.filtroDeQuery(req);
    const puedePapelera = req.user!.permisos.includes('papelera:gestionar');
    const puedeBuzon = req.user!.permisos.includes('tickets:crear');
    const [{ tickets, total, config }, resumen, agentes, enPapelera, solicitudesPendientes] = await Promise.all([
      this.listar.listar(req.user!, filtro),
      this.listar.resumenPorEstado(req.user!),
      this.usuarios.list({ roles: ROLES_ASIGNABLES, activo: true }).catch(() => []),
      puedePapelera ? this.listar.contarEnPapelera(req.user!).catch(() => 0) : 0,
      puedeBuzon ? this.buzon.contarPendientes().catch(() => 0) : 0,
    ]);
    res.render('pages/backoffice/tickets/list', {
      titulo: 'Tickets',
      tickets: (await this.vmsConRespuestas(req, tickets))[0],
      total,
      resumen,
      config,
      agentes,
      enPapelera,
      solicitudesPendientes,
      // ♻️ «Eliminar y reusar folio» en el ⋯ del último ticket creado (solo quien gestiona la papelera).
      ultimoFolio: puedePapelera ? await this.contadores.actual(CONTADOR_TICKETS).catch(() => 0) : 0,
      estadosFacturacion: catalogoFacturacion(config.facturacion),
      filtro: req.query,
    });
  };

  exportarExcel = async (req: Request, res: Response): Promise<void> => {
    const buffer = await this.excel.exportar({ ...(await this.filtroDeQuery(req)), ...alcanceTickets(req.user!) });
    const fecha = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Disposition', `attachment; filename="tickets-${fecha}.xlsx"`);
    res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(buffer);
  };

  tableroView = async (req: Request, res: Response): Promise<void> => {
    const { columnas, config } = await this.listar.tablero(req.user!, await this.filtroDeQuery(req));
    const porColumna = await this.vmsConRespuestas(req, ...columnas.map((c) => c.tickets));
    res.render('pages/backoffice/tickets/kanban', {
      titulo: 'Tablero de tickets',
      columnas: columnas.map((c, i) => ({ estado: c.estado, tickets: porColumna[i] })),
      config,
    });
  };

  misAsignadosView = async (req: Request, res: Response): Promise<void> => {
    const { tickets, config } = await this.listar.listar(req.user!, {
      deAgente: { uid: req.user!.uid, nombre: req.user!.nombre },
      soloAbiertos: req.query.abiertos !== '0',
      archivado: false,
    });
    res.render('pages/backoffice/tickets/mis-asignados', {
      titulo: 'Mis tickets asignados',
      tickets: (await this.vmsConRespuestas(req, tickets))[0],
      config,
    });
  };

  cargaAgentesView = async (_req: Request, res: Response): Promise<void> => {
    const carga = await this.cargaAgentes.ejecutar();
    res.render('pages/backoffice/tickets/carga-agentes', { titulo: 'Carga de agentes', carga });
  };

  private async datosFormNuevo(user: NonNullable<Request['user']>) {
    const [config, empresas, contactos, ultimoFolio] = await Promise.all([
      this.listar.configuracion(),
      this.empresasRepo.list({ activa: true }),
      this.contactosRepo.list({ activo: true }),
      this.contadores.actual(CONTADOR_TICKETS),
    ]);
    const nombreEmpresa = new Map(empresas.map((e) => [e.id, e.nombre]));
    // La solicitud de soporte la puede hacer el principal o el alternativo de la empresa: se
    // marca cuál es cuál para que se elija a quien de verdad la pidió.
    // Y a veces piden copia para la otra de las dos: se deja a mano su correo para ponerla en CC.
    const rol = new Map<string, string>();
    const contraparte = new Map<string, string>();
    for (const e of empresas) {
      if (e.contactoAlternativoId) rol.set(e.contactoAlternativoId, 'alternativo');
      if (e.contactoPrincipalId) rol.set(e.contactoPrincipalId, 'principal');
      if (e.contactoPrincipalId && e.contactoAlternativoId && e.contactoPrincipalId !== e.contactoAlternativoId) {
        contraparte.set(e.contactoPrincipalId, e.contactoAlternativoId);
        contraparte.set(e.contactoAlternativoId, e.contactoPrincipalId);
      }
    }
    const porId = new Map(contactos.map((c) => [c.id, c]));
    const puedeAsignar = user.permisos.includes('tickets:asignar');
    return {
      config,
      // Folio que le tocará si nadie más guarda uno antes; el definitivo se asigna al guardar.
      folioSiguiente: ultimoFolio + 1,
      estadosFacturacion: catalogoFacturacion(config.facturacion),
      equipoRecordatorio: await this.listar.equipoRecordatorio().catch(() => []),
      agentes: puedeAsignar ? await this.usuarios.list({ roles: ROLES_ASIGNABLES, activo: true }) : [],
      puedeAsignar,
      puedeNotasInternas: user.permisos.includes('tickets:ver_notas_internas'),
      // Para el buscador de contacto (autocompletar empresa/correo al elegir).
      contactos: contactos
        .filter((c) => c.email || c.empresaId)
        .map((c) => ({
          nombre: c.nombre,
          email: c.email ?? '',
          empresa: nombreEmpresa.get(c.empresaId) ?? '',
          rol: rol.get(c.id) ?? '',
          otroNombre: porId.get(contraparte.get(c.id) ?? '')?.nombre ?? '',
          otroEmail: porId.get(contraparte.get(c.id) ?? '')?.email ?? '',
          otroRol: rol.get(contraparte.get(c.id) ?? '') ?? '',
        })),
      // Empresas recién dadas de alta (o sin nadie registrado) no tienen contacto que buscar:
      // se ofrecen solas para que el ticket quede ligado a ellas.
      empresasSinContacto: (() => {
        const conContacto = new Set(contactos.map((c) => c.empresaId).filter(Boolean));
        return empresas
          .filter((e) => !conContacto.has(e.id))
          .map((e) => e.nombre)
          .sort((a, b) => a.localeCompare(b, 'es'));
      })(),
    };
  }

  nuevoForm = async (req: Request, res: Response): Promise<void> => {
    const [datos, yo] = await Promise.all([
      this.datosFormNuevo(req.user!),
      this.usuarios.findByUid(req.user!.uid),
    ]);
    // Los predeterminados propios (Mi perfil) ganan campo por campo sobre los generales.
    const general = datos.config.predeterminados ?? {};
    const propios = yo?.predeterminadosTicket ?? {};
    const pred = {
      tipo: propios.tipo || general.tipo,
      prioridad: propios.prioridad || general.prioridad,
      sistema: propios.sistema || general.sistema,
      grupo: propios.grupo || grupoPorDefecto(datos.config),
      estadoFacturacion: propios.estadoFacturacion || general.estadoFacturacion,
      asignarAlCreador: propios.asignarAlCreador ?? general.asignarAlCreador,
    };
    res.render('pages/backoffice/tickets/form', {
      titulo: 'Nuevo ticket',
      ...datos,
      valores: {
        tipo: pred.tipo || '',
        prioridad: pred.prioridad || 'Media',
        sistema: pred.sistema || '',
        grupo: pred.grupo || '',
        estadoFacturacion: pred.estadoFacturacion || 'no_facturado',
        asignarAMi: pred.asignarAlCreador && req.user!.esTecnico ? 'on' : '',
        // Por defecto, quien inició sesión (si puede recibir tickets); si no, el agente ★ de
        // Configuración.
        agenteUid: datos.agentes.some((a) => a.uid === req.user!.uid) ? req.user!.uid : general.agenteUid || '',
      },
      aviso: req.query.ok ? 'ok' : '',
      errores: {},
    });
  };

  /** Resuelve el id de la empresa por nombre EXACTO (case-insensitive) — el form solo manda el
   *  nombre en texto libre (autocompletado desde el contacto o escrito a mano). Sin esto los
   *  tickets creados desde el form de staff nunca quedaban ligados a la empresa por id, y
   *  desaparecían de cualquier listado filtrado por `empresaId` (p. ej. el detalle de empresa). */
  private async resolverEmpresaId(nombre: string): Promise<string | null> {
    if (!nombre) return null;
    const candidatas = await this.empresasRepo.list({ texto: nombre });
    // Si hay una archivada con el mismo nombre (unida con otra / en la papelera), gana la activa.
    const iguales = candidatas.filter((e) => e.nombre.toLowerCase() === nombre.toLowerCase());
    return (iguales.find((e) => e.activa) ?? iguales[0])?.id ?? null;
  }

  crearPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    const lista = (v: unknown) =>
      str(v)
        .split(/[,;\n]/)
        .map((x) => x.trim())
        .filter(Boolean);
    try {
      const empresaNombre = str(b.empresaNombre) || null;
      const empresaId = empresaNombre ? await this.resolverEmpresaId(empresaNombre) : null;
      const ticket = await this.crear.ejecutar({
        actor: req.user!,
        asunto: str(b.asunto),
        descripcion: str(b.descripcion),
        tipo: str(b.tipo),
        prioridad: parsePrioridad(b.prioridad || 'Media'),
        sistema: (str(b.sistema) === '__otro__' ? str(b.sistemaOtro) : str(b.sistema)) || null,
        ...(b.distribuidor !== undefined ? { distribuidor: str(b.distribuidor) || null } : {}),
        grupo: str(b.grupo) || null,
        estado: str(b.estado) || null,
        empresaId,
        empresaNombre,
        // 🆕 Escrita a mano y aún no dada de alta: queda «Sin empresa creada» (sin correo al cliente).
        empresaPorCrear: !!empresaNombre && !empresaId,
        contactoNombre: str(b.contactoNombre) || null,
        contactoCorreo: str(b.contactoCorreo) || null,
        solicitadoPor: str(b.solicitadoPor) || null,
        canalizadoA: str(b.canalizadoA) || null,
        cc: lista(b.cc),
        cco: lista(b.cco),
        ...(req.user!.permisos.includes('tickets:ver_notas_internas')
          ? { notasInternas: str(b.notasInternas) || null }
          : {}),
        asignarAlActor: b.asignarAMi === 'on',
        estadoFacturacion: esEstadoFacturacion(b.estadoFacturacion) ? valorFacturacion(b.estadoFacturacion) : undefined,
        agenda: str(b.agendaFecha)
          ? parseAgenda({
              fecha: b.agendaFecha,
              hora: b.agendaHora,
              recordatorioWhatsapp: b.agendaRecordatorio === 'on',
              destinatarios: b.agendaDestinatarios,
            })
          : null,
      });

      if (str(b.agenteUid) && req.user!.permisos.includes('tickets:asignar') && b.asignarAMi !== 'on') {
        await this.asignar
          .ejecutar({
            actor: req.user!,
            ticketId: ticket.id,
            agenteUid: str(b.agenteUid),
            // Su correo «📌 Te asignaron el ticket» sale abajo, ya con todo guardado.
            notificar: false,
          })
          .catch(() => {});
      }
      await this.subirAdjuntosIniciales(req.user!, ticket.id, b.adjuntosNuevos);
      // Casilla "Enviar correo al cliente" (como en el CRM viejo): el correo con la descripción y
      // sus imágenes. Si no hay a quién mandarlo, el ticket igual queda creado.
      // Va con copia a la lista de «Correos de notificación» (Configuración → Tickets); sin la
      // casilla, ese mismo correo solo al equipo. El agente recibe en su lugar «📌 Te asignaron el
      // ticket»; si ese no salió, va en copia como los demás: siempre un solo correo por persona.
      const agenteAparte = await this.asignar.avisar({ actor: req.user!, ticketId: ticket.id }).catch(() => false);
      await this.reenviarCorreo
        .ejecutar({ actor: req.user!, ticketId: ticket.id, esReenvio: false, soloEquipo: b.enviarCorreo !== 'on', agenteAparte })
        .catch(() => {});

      res.redirect(b.guardarYNuevo === '1' ? '/app/tickets/nuevo?ok=1' : `/app/tickets/${ticket.id}`);
    } catch (err) {
      res.status(422).render('pages/backoffice/tickets/form', {
        titulo: 'Nuevo ticket',
        ...(await this.datosFormNuevo(req.user!)),
        // Nunca se reinyecta la descripción tal cual venía del POST — puede no haber pasado
        // por sanitizarDescripcionHtml todavía si el error fue en otro campo (p. ej. tipo
        // inválido, antes de llegar a Ticket.crear). Se sanea aquí para el "reflejo" del form.
        valores: { ...b, descripcion: sanitizarDescripcionHtml(str(b.descripcion)) },
        errores: camposDeError(err),
      });
    }
  };

  /** Catálogos y valores fijos de la «⚡ Captura rápida». */
  private async datosCaptura(user: NonNullable<Request['user']>) {
    const [config, agentes] = await Promise.all([
      this.listar.configuracion(),
      this.usuarios.list({ roles: ROLES_ASIGNABLES, activo: true }),
    ]);
    const estadoResuelto =
      config.estados.find((e) => esEstadoResuelto(e)) ?? config.estados.find((e) => esEstadoFinal(e)) ?? config.estadoInicial;
    return {
      config,
      agentes: agentes.map((a) => ({ uid: a.uid, nombre: a.nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
      estadoResuelto,
      puedeAsignar: user.permisos.includes('tickets:asignar'),
      // Agente por defecto: quien inició sesión, si es de los que pueden recibir tickets.
      agenteDeSesion: agentes.some((a) => a.uid === user.uid) ? user.uid : '',
    };
  }

  /** «⚡ Captura rápida»: pegar varias notas y convertirlas en tickets. */
  capturaView = async (req: Request, res: Response): Promise<void> => {
    const d = await this.datosCaptura(req.user!);
    res.render('pages/backoffice/tickets/captura', {
      titulo: 'Captura rápida de tickets',
      ...d,
      texto: '',
      filas: null,
      valores: { tipo: d.config.predeterminados?.tipo || '', agenteUid: d.agenteDeSesion },
    });
  };

  /** Separa e interpreta las notas pegadas y muestra la tabla para revisar (no crea nada). */
  capturaRevisarPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    // De 🗒️ Mis notas: una nota (su id) o varias elegidas (ids separados por coma).
    const notaIds = [...new Set(str(b.notaId).split(',').map((x) => x.trim().slice(0, 100)).filter(Boolean))].slice(0, 100);
    const [d, empresas, contactos, misNotas] = await Promise.all([
      this.datosCaptura(req.user!),
      this.empresasRepo.list({ activa: true }),
      this.contactosRepo.list({ activo: true }),
      notaIds.length > 1 && this.notasPersonales ? this.notasPersonales.listar(req.user!.uid) : [],
    ]);
    const elegidas = notaIds.flatMap((id) => misNotas.filter((n) => n.id === id && n.texto.trim() && !n.personal));
    const texto = (str(b.texto) || juntarNotas(elegidas)).slice(0, 200_000);
    const pedazos = elegidas.length
      ? separarConOrigen(texto, elegidas)
      : separarNotas(texto).map((t) => ({ texto: t, notaId: notaIds.length === 1 ? notaIds[0]! : '' }));
    // Si el formulario no trae el campo (viene de 🗒️ Mis notas), el agente es quien inició
    // sesión; si lo trae vacío es «— Sin asignar —» elegido a propósito.
    const agenteDefecto = typeof b.agenteUid === 'string' ? b.agenteUid : d.agenteDeSesion;
    const tipo = str(b.tipo) || d.config.predeterminados?.tipo || '';
    const filas = pedazos
      .slice(0, 100)
      .map(({ texto: n, notaId }) => ({
        notaId,
        ...interpretarNota(n, {
          empresas: empresas.map((e) => ({
            id: e.id,
            nombre: e.nombre,
            contactoPrincipalId: e.contactoPrincipalId,
            contactoAlternativoId: e.contactoAlternativoId,
          })),
          contactos: contactos.map((c) => ({ id: c.id, nombre: c.nombre, email: c.email ?? null, empresaId: c.empresaId })),
          agentes: d.agentes,
          sistemas: d.config.sistemas,
          distribuidores: d.config.distribuidores ?? [],
        }),
      }))
      .map((f) => ({ ...f, agenteUid: f.agenteUid ?? agenteDefecto }));
    res.render('pages/backoffice/tickets/captura', {
      titulo: 'Captura rápida de tickets',
      ...d,
      texto,
      filas,
      hoy: new Date(this.clock.now().getTime() - 6 * 3_600_000).toISOString().slice(0, 10),
      empresasNombres: empresas.map((e) => e.nombre).sort((a, b) => a.localeCompare(b, 'es')),
      valores: { tipo, agenteUid: agenteDefecto },
      // Si viene de 🗒️ Mis notas: al crear cada ticket se anota en la nota (🎫 #N).
      notaId: notaIds.join(','),
      totalNotas: notaIds.length,
    });
  };

  /** Contacto que le toca a la empresa (principal, alternativo o el que haya); vacío si no tiene. */
  private async contactoSugerido(empresaId: string): Promise<{ nombre: string; correo: string }> {
    const [empresa, contactos] = await Promise.all([
      this.empresasRepo.findById(empresaId),
      this.contactosRepo.list({ empresaId, activo: true }),
    ]);
    const c = empresa ? contactoDeEmpresa(empresa, contactos) : null;
    return { nombre: c?.nombre ?? '', correo: c?.email ?? '' };
  }

  /** Crea UN ticket de la captura rápida (la página los manda uno por uno). Responde JSON. */
  capturaCrearPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    const actor = req.user!;
    try {
      const empresaNombre = str(b.empresaNombre).trim() || null;
      const empresaId = empresaNombre ? await this.resolverEmpresaId(empresaNombre) : null;
      // Empresa elegida o corregida en la tabla: el ticket sale con el contacto de ESA empresa.
      let contacto = { nombre: str(b.contactoNombre), correo: str(b.contactoCorreo) };
      if (empresaId && !contacto.nombre && !contacto.correo) contacto = await this.contactoSugerido(empresaId);
      const fecha = /^\d{4}-\d{2}-\d{2}$/.test(str(b.fecha)) ? str(b.fecha) : '';
      const ahora = this.clock.now();
      // La fecha de la nota a mediodía (hora de México); nunca en el futuro.
      const fechaCreacion = fecha ? new Date(Math.min(instanteMexico(fecha, '12:00').getTime(), ahora.getTime())) : null;
      const agenteUid = actor.permisos.includes('tickets:asignar') ? str(b.agenteUid) : '';
      const agente = agenteUid ? await this.usuarios.findByUid(agenteUid).catch(() => null) : null;
      const texto = str(b.descripcion).trim();
      // Siempre con firma: la del agente que hizo el trabajo y, si no tiene, la de quien captura.
      const firma = textoOHtmlASeguro(agente?.firma || actor.firma);
      const ticket = await this.crear.ejecutar({
        actor,
        asunto: str(b.asunto).trim(),
        descripcion: descripcionDeNota(texto || str(b.asunto)) + (firma ? `<p><br></p><div>${firma}</div>` : ''),
        tipo: str(b.tipo),
        prioridad: parsePrioridad('Media'),
        sistema: str(b.sistema) || null,
        estado: str(b.estado) || null,
        empresaId,
        empresaNombre,
        empresaPorCrear: !!empresaNombre && !empresaId,
        contactoNombre: contacto.nombre || null,
        contactoCorreo: contacto.correo || null,
        solicitadoPor: str(b.solicitadoPor) || null,
        // Quien es de un distribuidor siempre crea con el suyo (lo fuerza CrearTicketService).
        distribuidor: str(b.distribuidor).trim() || null,
        estadoFacturacion: 'no_facturado',
        fechaCreacion,
        preTicket: true,
        agente: agente ? { uid: agente.uid, nombre: agente.nombre } : null,
      });
      // 📝 Nace EN REVISIÓN y sin correo: el correo al cliente sale hasta «✅ Aceptar y enviar
      // correo» en el ticket, ya con la descripción revisada.
      if (str(b.notaId) && this.notasPersonales) {
        const persona = { uid: actor.uid, nombre: actor.nombre };
        const imagenes = await this.notasPersonales
          .marcarTicket(persona, str(b.notaId), { id: ticket.id, numero: ticket.numero })
          .catch(() => []);
        // 🖼 Las imágenes de la nota se van como adjuntos del (primer) ticket que sale de ella.
        for (const ref of imagenes) {
          try {
            const img = await this.notasPersonales.imagen(actor.uid, ref.id);
            await this.adjuntos.subir({
              actor,
              ticketId: ticket.id,
              nombre: img.nombre,
              contentType: img.contentType,
              base64: img.data.slice(img.data.indexOf(',') + 1),
            });
          } catch {
            /* una imagen que no se pudo copiar no detiene la captura */
          }
        }
      }
      res.json({ ok: true, id: ticket.id, numero: ticket.numero });
    } catch (err) {
      res.status(422).json({ ok: false, detalle: err instanceof Error ? err.message : 'No se pudo crear' });
    }
  };

  /** Valores del formulario a partir de un ticket guardado (para "Editar"). */
  private valoresDe(t: Ticket, descripcionHtml: string): Record<string, unknown> {
    return {
      asunto: t.asunto,
      descripcion: descripcionHtml,
      tipo: t.tipo,
      sistema: t.sistema ?? '',
      distribuidor: t.distribuidor,
      prioridad: t.prioridad,
      estado: t.estado,
      grupo: t.grupo ?? '',
      estadoFacturacion: t.facturacion.estado,
      empresaNombre: t.empresaNombre ?? '',
      contactoNombre: t.contactoNombre ?? '',
      contactoCorreo: t.contactoCorreo ?? '',
      cc: t.cc.join(', '),
      cco: t.cco.join(', '),
      solicitadoPor: t.solicitadoPor ?? '',
      canalizadoA: t.canalizadoA ?? '',
      notasInternas: t.notasInternas ?? '',
      agenteUid: t.agenteAsignadoUid ?? '',
      agendaFecha: t.agenda?.fecha ?? '',
      agendaHora: t.agenda?.hora ?? '',
      agendaRecordatorio: t.agenda?.recordatorioWhatsapp ? 'on' : '',
      agendaDestinatarios: t.agenda?.destinatarios ?? [],
    };
  }

  editarForm = async (req: Request, res: Response): Promise<void> => {
    const d = await this.ver.ejecutar(req.user!, str(req.params.id));
    const datos = await this.datosFormNuevo(req.user!);
    const valores = this.valoresDe(d.ticket, d.descripcionHtml);
    if (!valores.grupo) valores.grupo = grupoPorDefecto(datos.config);
    // EN REVISIÓN sin contacto (los de antes de que la captura lo pusiera): se propone el de la
    // empresa; queda en el ticket hasta que se guarda.
    if (d.ticket.preTicket && d.ticket.empresaId && !valores.contactoNombre && !valores.contactoCorreo) {
      const c = await this.contactoSugerido(d.ticket.empresaId);
      valores.contactoNombre = c.nombre;
      valores.contactoCorreo = c.correo;
    }
    res.render('pages/backoffice/tickets/form', {
      titulo: `Editar ticket #${d.ticket.numero}`,
      modo: 'editar',
      ticket: d.ticket,
      ...datos,
      folioSiguiente: null,
      // La descripción va con sus imágenes resueltas para que el editor las muestre; al guardar,
      // las que ya son adjuntos conservan su referencia y no se vuelven a subir.
      valores,
      errores: {},
    });
  };

  editarPost = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    const b = req.body ?? {};
    const actor = req.user!;
    const lista = (v: unknown) =>
      str(v)
        .split(/[,;\n]/)
        .map((x) => x.trim())
        .filter(Boolean);
    try {
      const empresaNombre = str(b.empresaNombre) || null;
      const ticket = await this.editar.ejecutar({
        actor,
        ticketId: id,
        asunto: str(b.asunto),
        descripcion: str(b.descripcion),
        tipo: str(b.tipo),
        prioridad: str(b.prioridad) || 'Media',
        sistema: (str(b.sistema) === '__otro__' ? str(b.sistemaOtro) : str(b.sistema)) || null,
        ...(b.distribuidor !== undefined ? { distribuidor: str(b.distribuidor) || null } : {}),
        grupo: str(b.grupo) || null,
        empresaId: empresaNombre ? await this.resolverEmpresaId(empresaNombre) : null,
        empresaNombre,
        contactoNombre: str(b.contactoNombre) || null,
        contactoCorreo: str(b.contactoCorreo) || null,
        cc: lista(b.cc),
        cco: lista(b.cco),
        solicitadoPor: str(b.solicitadoPor),
        canalizadoA: str(b.canalizadoA),
        ...(b.notasInternas !== undefined ? { notasInternas: str(b.notasInternas) } : {}),
      });
      // Estado, agente, facturación y agenda van por sus servicios (avisos al cliente, SLA,
      // carga de agentes…), y solo si cambiaron — para no generar avisos de más.
      if (str(b.estado) && str(b.estado) !== ticket.estado && actor.permisos.includes('tickets:cambiar_estado')) {
        await this.cambiarEstado.ejecutar({ actor, ticketId: id, nuevoEstado: str(b.estado) });
      }
      let agenteNuevo = false;
      if (
        b.agenteUid !== undefined &&
        str(b.agenteUid) &&
        str(b.agenteUid) !== (ticket.agenteAsignadoUid ?? '') &&
        actor.permisos.includes('tickets:asignar')
      ) {
        await this.asignar.ejecutar({ actor, ticketId: id, agenteUid: str(b.agenteUid), forzar: true, notificar: false });
        agenteNuevo = true;
      }
      if (esEstadoFacturacion(b.estadoFacturacion) && valorFacturacion(b.estadoFacturacion) !== ticket.facturacion.estado) {
        await this.facturar.ejecutar({ actor, ticketId: id, estado: valorFacturacion(b.estadoFacturacion) });
      }
      const fecha = str(b.agendaFecha);
      const hora = str(b.agendaHora);
      const recordatorio = b.agendaRecordatorio === 'on';
      const destinatarios = recordatorio ? casillas(b.agendaDestinatarios) : [];
      const mismosDestinatarios =
        destinatarios.slice().sort().join('|') === (ticket.agenda?.destinatarios ?? []).slice().sort().join('|');
      if (
        fecha &&
        (fecha !== ticket.agenda?.fecha ||
          hora !== ticket.agenda?.hora ||
          recordatorio !== ticket.agenda?.recordatorioWhatsapp ||
          !mismosDestinatarios)
      ) {
        await this.programarAtencion.ejecutar({ actor, ticketId: id, fecha, hora, recordatorioWhatsapp: recordatorio, destinatarios });
      }
      // 📝 «💾 Guardar y enviar correo» / «💾 Guardar sin correo» de un ticket EN REVISIÓN.
      const aceptar = str(b.aceptarRevision);
      // El aviso al agente va hasta aquí para que lleve la fecha programada recién guardada. Con
      // «Guardar y enviar correo» lo manda la aceptación, para que no le llegue dos veces.
      if (agenteNuevo && !(ticket.preTicket && aceptar === 'correo')) await this.avisarAgente(actor, id);
      if (ticket.preTicket && (aceptar === 'correo' || aceptar === 'sin')) {
        res.redirect(await this.aceptarRevisionYDestino(actor, id, aceptar === 'correo'));
        return;
      }
      res.redirect(`/app/tickets/${id}`);
    } catch (err) {
      const d = await this.ver.ejecutar(actor, id);
      res.status(422).render('pages/backoffice/tickets/form', {
        titulo: `Editar ticket #${d.ticket.numero}`,
        modo: 'editar',
        ticket: d.ticket,
        ...(await this.datosFormNuevo(actor)),
        folioSiguiente: null,
        valores: { ...b, descripcion: sanitizarDescripcionHtml(str(b.descripcion)) },
        errores: camposDeError(err),
      });
    }
  };

  /** Para el chat abierto: cuántas notas hay (si cambió, el navegador vuelve a pintar el hilo). */
  notasConteoJson = async (req: Request, res: Response): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ n: await this.ver.contarNotas(req.user!, str(req.params.id)) });
  };

  detalleView = async (req: Request, res: Response): Promise<void> => {
    // La extensión `preload` de htmx precarga esta página al pasar el mouse por la fila de la
    // lista y se apoya en el caché del navegador para que el click abra al instante. Solo esa
    // petición se cachea (y por pocos segundos): así una navegación normal nunca deja una copia
    // vieja, y el navegador invalida la entrada al seguir el redirect de cualquier POST de aquí.
    res.setHeader(
      'Cache-Control',
      req.get('HX-Preloaded') === 'true' ? 'private, max-age=15' : 'no-store',
    );
    const d = await this.ver.ejecutar(req.user!, str(req.params.id));
    const ahora = this.clock.now();
    const agentes = d.puedeAsignar
      ? await this.usuarios.list({ roles: ROLES_ASIGNABLES, activo: true })
      : [];
    res.render('pages/backoffice/tickets/detail', {
      titulo: `Ticket #${d.ticket.numero}`,
      vm: ticketVM(d.ticket, ahora),
      ticket: d.ticket,
      // 📅 Agregar a calendario: solo mientras hay algo que atender.
      googleCalendar:
        esEstadoFinal(d.ticket.estado) || d.ticket.eliminadoPorAdmin
          ? null
          : linkGoogleCalendar(citaDeTicket(d.ticket, urlBase(req), ahora)),
      descripcionHtml: d.descripcionHtml,
      // La conversación con el cliente y las notas internas van en lugares distintos de la página.
      notas: d.notas
        .filter((n) => n.tipo !== 'interna')
        .map((n) => ({ ...n, modificable: RegistrarNotaService.puedeModificarNota(req.user!, n) })),
      notasInternas: d.notas
        .filter((n) => n.tipo === 'interna')
        .map((n) => ({ ...n, modificable: RegistrarNotaService.puedeModificarNota(req.user!, n) })),
      notasTotal: d.notasTotal,
      // El campo de notas internas de antes, si su texto no está ya en la conversación (los
      // tickets migrados lo traen también como nota de «Migración»). Solo a quien ve internas.
      notaInternaAnterior:
        req.user!.permisos.includes('tickets:ver_notas_internas') &&
        d.ticket.notasInternas?.trim() &&
        !d.notas.some((n) => n.cuerpo.includes(d.ticket.notasInternas!.trim()))
          ? d.ticket.notasInternas.trim()
          : null,
      eventos: d.eventos,
      adjuntos: d.adjuntos,
      config: d.config,
      estadosFacturacion: catalogoFacturacion(d.config?.facturacion, d.ticket.facturacion.estado),
      // Para el aviso «¿Lo cierras también?» al marcar Facturado/Factura mensual con el ticket abierto.
      estadoCerrado: d.config?.estados.find((e) => esEstadoCerrado(e)) ?? '',
      permisos: {
        editar: d.puedeEditar,
        asignar: d.puedeAsignar,
        cambiarEstado: d.puedeCambiarEstado,
        notasInternas: req.user!.permisos.includes('tickets:ver_notas_internas'),
        cotizar: req.user!.permisos.includes('cotizaciones:crear'),
        eliminar: req.user!.permisos.includes('tickets:eliminar'),
        liberarFolio: await this.archivar.puedeLiberarFolio(req.user!, d.ticket).catch(() => false),
      },
      agentes,
      equipoRecordatorio: d.puedeEditar ? await this.listar.equipoRecordatorio().catch(() => []) : [],
      // La cotización hecha desde este ticket (la más reciente), como el «🧾 Cotización: #…» del viejo.
      cotizacionLigada: req.user!.permisos.includes('cotizaciones:leer')
        ? ((await this.cotizacionesRepo?.list({ ticketId: d.ticket.id }).catch(() => [])) ?? [])[0] ?? null
        : null,
      aviso: str(req.query.aviso),
      avisoDetalle: str(req.query.a),
      errores: {},
    });
  };

  cambiarEstadoPost = async (req: Request, res: Response): Promise<void> => {
    // El estado actual viene seleccionado: si no lo cambiaron, solo se guarda el motivo (si hay)
    // como nota interna, sin marcar error.
    const actual = str(req.body?.estadoActual);
    if (actual && str(req.body?.estado) === actual) {
      const nota = str(req.body?.nota).trim();
      if (nota) {
        await this.registrarNota.ejecutar({ actor: req.user!, ticketId: str(req.params.id), cuerpo: nota, tipo: 'interna' });
      }
      return res.redirect(`/app/tickets/${str(req.params.id)}`);
    }
    // «¿Ya se facturó?» al cerrar: primero la facturación y luego el cierre, así el aviso
    // [FACTURADO] sale una sola vez (al cerrar) junto con el correo de cierre al cliente.
    const facturarCon = str(req.body?.facturarCon);
    if (facturarCon && esFacturacionCompletada(facturarCon) && esEstadoCerrado(str(req.body?.estado))) {
      await this.facturar.ejecutar({ actor: req.user!, ticketId: str(req.params.id), estado: facturarCon });
    }
    await this.cambiarEstado.ejecutar({
      actor: req.user!,
      ticketId: str(req.params.id),
      nuevoEstado: str(req.body?.estado),
      nota: str(req.body?.nota) || undefined,
    });
    res.redirect(`/app/tickets/${str(req.params.id)}`);
  };

  asignarPost = async (req: Request, res: Response): Promise<void> => {
    await this.asignar.ejecutar({
      actor: req.user!,
      ticketId: str(req.params.id),
      agenteUid: str(req.body?.agenteUid),
      forzar: req.body?.forzar === 'on',
    });
    res.redirect(`/app/tickets/${str(req.params.id)}`);
  };

  notaPost = async (req: Request, res: Response): Promise<void> => {
    let imagenes: { nombre: string; contentType: string; base64: string }[] = [];
    try {
      const crudo = JSON.parse(str(req.body?.imagenesNota) || '[]') as unknown;
      if (Array.isArray(crudo)) {
        imagenes = crudo.map((i: Record<string, unknown>) => ({
          nombre: str(i?.nombre) || 'captura.jpg',
          contentType: str(i?.contentType),
          base64: str(i?.base64),
        }));
      }
    } catch {
      /* campo vacío o inválido: sin imágenes */
    }
    await this.registrarNota.ejecutar({
      actor: req.user!,
      ticketId: str(req.params.id),
      cuerpo: str(req.body?.cuerpo),
      tipo: req.body?.tipo === 'interna' ? 'interna' : 'publica',
      cc: str(req.body?.ccRespuesta).split(/[,;\s]+/).filter(Boolean),
      imagenes,
    });
    res.redirect(`/app/tickets/${str(req.params.id)}`);
  };

  /** ⋮ → Editar en un mensaje de la conversación. */
  notaEditarPost = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    await this.registrarNota.editar({ actor: req.user!, ticketId: id, notaId: str(req.params.notaId), cuerpo: str(req.body?.cuerpo) });
    res.redirect(`/app/tickets/${id}#conversacion`);
  };

  /** ⋮ → Eliminar en un mensaje de la conversación. */
  notaEliminarPost = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    await this.registrarNota.eliminar({ actor: req.user!, ticketId: id, notaId: str(req.params.notaId) });
    res.redirect(`/app/tickets/${id}#conversacion`);
  };

  reenviarCorreoPost = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    try {
      const { enviadoA } = await this.reenviarCorreo.ejecutar({ actor: req.user!, ticketId: id });
      res.redirect(`/app/tickets/${id}?aviso=correo-reenviado&a=${encodeURIComponent(enviadoA.join(', '))}`);
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      res.redirect(`/app/tickets/${id}?aviso=correo-sin-destinatario`);
    }
  };

  /**
   * 📝 «✅ Aceptar y enviar correo» / «✅ Aceptar sin correo» de un ticket EN REVISIÓN. Con correo,
   * primero se manda (si no se puede, sigue en revisión y se avisa) y luego se acepta.
   */
  aceptarRevisionPost = async (req: Request, res: Response): Promise<void> => {
    const destino = await this.aceptarRevisionYDestino(req.user!, str(req.params.id), str(req.body?.correo) === '1');
    // Si el correo no se pudo mandar, se va al ticket para que se vea el aviso.
    res.redirect(destino.includes('correo-sin-destinatario') ? destino : (this.volverALista(req) ?? destino));
  };

  /** 📝 «Poner EN REVISIÓN» (menú ⋯ del listado). */
  ponerEnRevisionPost = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    await this.editar.ponerEnRevision({ actor: req.user!, ticketId: id });
    res.redirect(this.volverALista(req) ?? `/app/tickets/${id}`);
  };

  /** Si la acción salió del ⋯ del listado, regresa a la misma lista (con sus filtros). */
  private volverALista(req: Request): string | null {
    const v = str(req.body?.volver);
    return v.startsWith('/app/tickets') && !v.startsWith('//') ? v : null;
  }

  /** Correo «📌 Te asignaron el ticket»; si falla no detiene lo que ya se guardó. */
  private async avisarAgente(actor: SessionUser, ticketId: string): Promise<void> {
    await this.asignar.avisar({ actor, ticketId }).catch((e: unknown) => {
      console.warn('No se pudo mandar el aviso de asignación', ticketId, String(e));
    });
  }

  /** «📌 Mandar aviso al agente»: su correo con los botones de calendario (nada al cliente). */
  avisarAgentePost = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    try {
      const nombre = await this.asignar.recordar({ actor: req.user!, ticketId: id });
      res.redirect(`/app/tickets/${id}?aviso=agente-avisado&a=${encodeURIComponent(nombre)}`);
    } catch (err) {
      if (err instanceof ForbiddenError || err instanceof NotFoundError) throw err;
      console.warn('No se pudo mandar el aviso al agente', id, String(err));
      res.redirect(`/app/tickets/${id}?aviso=agente-no-avisado`);
    }
  };

  /** Cita del ticket en .ics (botón «📅 Outlook / Apple» del correo de asignación). */
  calendarioIcs = async (req: Request, res: Response): Promise<void> => {
    const { ticket } = await this.ver.ejecutar(req.user!, str(req.params.id));
    const ahora = this.clock.now();
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="ticket-${ticket.numero}.ics"`);
    res.send(archivoIcs(citaDeTicket(ticket, urlBase(req), ahora), ahora));
  };

  /**
   * Acepta la revisión (y, si se pidió, primero manda el correo al cliente; si no se puede, el
   * ticket sigue en revisión). Devuelve a dónde redirigir con su aviso.
   */
  private async aceptarRevisionYDestino(actor: SessionUser, id: string, conCorreo: boolean): Promise<string> {
    let enviadoA: string[] = [];
    if (conCorreo) {
      try {
        ({ enviadoA } = await this.reenviarCorreo.ejecutar({ actor, ticketId: id, esReenvio: false, alCliente: true, agenteAparte: true }));
      } catch (err) {
        if (!(err instanceof ValidationError)) throw err;
        return `/app/tickets/${id}?aviso=correo-sin-destinatario`;
      }
      await this.avisarAgente(actor, id);
    }
    await this.editar.aceptarRevision({ actor, ticketId: id, conCorreo });
    return conCorreo
      ? `/app/tickets/${id}?aviso=revision-con-correo&a=${encodeURIComponent(enviadoA.join(', '))}`
      : `/app/tickets/${id}?aviso=revision-aceptada`;
  }

  adjuntoSubirPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    try {
      const adj = await this.adjuntos.subir({
        actor: req.user!,
        ticketId: str(req.params.id),
        nombre: str(b.nombre),
        contentType: str(b.contentType),
        base64: str(b.base64),
      });
      res.json({ ok: true, adjunto: adj });
    } catch (err) {
      res.status(err instanceof ValidationError ? 422 : 400).json({
        ok: false,
        detalle: err instanceof Error ? err.message : 'No se pudo subir',
      });
    }
  };

  adjuntoVerGet = async (req: Request, res: Response): Promise<void> => {
    const { nombre, contentType, buffer } = await this.adjuntos.ver(
      req.user!,
      str(req.params.id),
      str(req.params.adjId),
    );
    res.setHeader('Content-Type', contentType);
    const disposicion = adjuntoSeMuestraEnLinea(contentType) ? 'inline' : 'attachment';
    res.setHeader('Content-Disposition', `${disposicion}; filename="${nombre.replace(/"/g, '')}"`);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.send(buffer);
  };

  adjuntoPermanentePost = async (req: Request, res: Response): Promise<void> => {
    await this.adjuntos.marcarPermanente(
      req.user!,
      str(req.params.id),
      str(req.params.adjId),
      str(req.body?.permanente) === '1',
    );
    res.redirect(`/app/tickets/${str(req.params.id)}`);
  };

  adjuntoEliminarPost = async (req: Request, res: Response): Promise<void> => {
    await this.adjuntos.eliminar(req.user!, str(req.params.id), str(req.params.adjId));
    res.redirect(`/app/tickets/${str(req.params.id)}`);
  };

  /** Sube los adjuntos que venían en el form de alta (JSON `[{nombre, contentType, base64}]`). */
  private async subirAdjuntosIniciales(
    actor: NonNullable<Request['user']>,
    ticketId: string,
    raw: unknown,
  ): Promise<void> {
    if (!str(raw)) return;
    let items: { nombre?: string; contentType?: string; base64?: string }[] = [];
    try {
      const parsed = JSON.parse(str(raw));
      if (Array.isArray(parsed)) items = parsed;
    } catch {
      return;
    }
    for (const it of items.slice(0, 20)) {
      await this.adjuntos
        .subir({
          actor,
          ticketId,
          nombre: str(it.nombre),
          contentType: str(it.contentType),
          base64: str(it.base64),
        })
        .catch(() => {});
    }
  }

  gestionPost = async (req: Request, res: Response): Promise<void> => {
    await this.gestion.ejecutar({
      actor: req.user!,
      ticketId: str(req.params.id),
      solicitadoPor: str(req.body?.solicitadoPor),
      canalizadoA: str(req.body?.canalizadoA),
      notasInternas: str(req.body?.notasInternas),
    });
    res.redirect(`/app/tickets/${str(req.params.id)}`);
  };

  imprimirView = async (req: Request, res: Response): Promise<void> => {
    const d = await this.ver.ejecutar(req.user!, str(req.params.id));
    // Cada imagen se imprime UNA vez: la que va dentro de la descripción se queda ahí, la de cada
    // mensaje va con su mensaje, y en «Adjuntos» solo lo que no salió en otro lado.
    const enDescripcion = new Set(
      [...d.descripcionHtml.matchAll(/(?:data-adj-id="|adjuntos?\/)([\w-]+)/g)].map((m) => m[1]!),
    );
    const enNotas = new Set(d.notas.flatMap((n) => n.adjuntoIds ?? []));
    const esImagen = new Map(d.adjuntos.map((a) => [a.id, a.contentType.startsWith('image/')]));
    // Tickets de antes del arreglo: pegar una captura en la descripción la guardaba DOS veces (la
    // comprimida dentro de la descripción y el original como adjunto «image.png», el nombre que
    // Windows le pone a lo pegado, subido al crear el ticket). Esas copias no se vuelven a imprimir:
    // como mucho tantas como imágenes trae la descripción.
    const creado = d.ticket.createdAt.getTime();
    const copiasDePegado = new Set(
      d.adjuntos
        .filter(
          (a) =>
            !enDescripcion.has(a.id) &&
            /^image\.(png|jpe?g|gif|webp)$/i.test(a.nombre) &&
            Math.abs(a.createdAt.getTime() - creado) <= 10 * 60_000,
        )
        .slice(0, enDescripcion.size)
        .map((a) => a.id),
    );
    const repetida = (a: (typeof d.adjuntos)[number]) => copiasDePegado.has(a.id);
    const conImagenes = (n: (typeof d.notas)[number]) => ({
      ...n,
      imagenes: (n.adjuntoIds ?? []).filter((id) => esImagen.get(id)),
    });
    res.render('pages/backoffice/tickets/imprimir', {
      titulo: `Ticket #${d.ticket.numero}`,
      vm: ticketVM(d.ticket, this.clock.now()),
      ticket: d.ticket,
      descripcionHtml: d.descripcionHtml,
      notas: d.notas.filter((n) => n.tipo !== 'interna').map(conImagenes),
      notasInternas: d.notas.filter((n) => n.tipo === 'interna').map(conImagenes),
      notasTotal: d.notasTotal,
      adjuntos: d.adjuntos,
      adjuntosAparte: d.adjuntos.filter(
        (a) => !enDescripcion.has(a.id) && !enNotas.has(a.id) && !repetida(a),
      ),
      // La hoja impresa siempre en claro, aunque la persona use el tema oscuro (no gastar tinta).
      theme: 'light',
      conLogo: req.query.logo !== '0',
      auto: req.query.auto === '1',
      impresoEl: this.clock.now(),
    });
  };

  facturarPost = async (req: Request, res: Response): Promise<void> => {
    const ticketId = str(req.params.id);
    await this.facturar.ejecutar({
      actor: req.user!,
      ticketId,
      estado: parseEstadoFacturacion(req.body?.estado),
      ...(typeof req.body?.folioFactura === 'string' ? { folio: req.body.folioFactura } : {}),
      ...(typeof req.body?.notaFactura === 'string' ? { nota: req.body.notaFactura } : {}),
      avisarFolio: req.body?.avisarFolio === 'on' || req.body?.avisarFolio === '1',
    });
    // «✅ Facturar y cerrar»: primero la facturación y luego el cierre, así el aviso [FACTURADO]
    // sale una sola vez (al cerrar) junto con el correo de cierre al cliente.
    const cerrarCon = str(req.body?.cerrarCon);
    if (cerrarCon && esEstadoCerrado(cerrarCon)) {
      try {
        await this.cambiarEstado.ejecutar({ actor: req.user!, ticketId, nuevoEstado: cerrarCon });
      } catch (err) {
        // Ya estaba cerrado (doble clic, otra pestaña): la facturación sí quedó, no es error.
        if (!(err instanceof ValidationError)) throw err;
      }
    }
    res.redirect(`/app/tickets/${str(req.params.id)}`);
  };

  agendaPost = async (req: Request, res: Response): Promise<void> => {
    await this.programarAtencion.ejecutar({
      actor: req.user!,
      ticketId: str(req.params.id),
      fecha: str(req.body?.agendaFecha),
      hora: str(req.body?.agendaHora),
      recordatorioWhatsapp: req.body?.agendaRecordatorio === 'on' || req.body?.agendaRecordatorio === 'true',
      destinatarios: casillas(req.body?.agendaDestinatarios),
    });
    res.redirect(`/app/tickets/${str(req.params.id)}`);
  };

  tiempoPost = async (req: Request, res: Response): Promise<void> => {
    const b = req.body ?? {};
    await this.ajustarTiempo.ejecutar({
      actor: req.user!,
      ticketId: str(req.params.id),
      quitar: b.quitar === 'true' || b.quitar === 'on',
      horas: Number(b.horas ?? 0),
      minutos: Number(b.minutos ?? 0),
    });
    res.redirect(`/app/tickets/${str(req.params.id)}`);
  };

  incluirTiempoDescripcionPost = async (req: Request, res: Response): Promise<void> => {
    await this.ajustarTiempo.incluirEnDescripcion(req.user!, str(req.params.id));
    res.redirect(`/app/tickets/${str(req.params.id)}`);
  };

  archivarPost = async (req: Request, res: Response): Promise<void> => {
    await this.archivar.ejecutar({
      actor: req.user!,
      ticketId: str(req.params.id),
      archivar: req.body?.archivar !== 'false',
    });
    res.redirect('/app/tickets');
  };

  /** ♻️ «Eliminar y reusar folio» (administrador, solo el último ticket creado). */
  liberarFolioPost = async (req: Request, res: Response): Promise<void> => {
    const id = str(req.params.id);
    try {
      const folio = await this.archivar.liberarFolio({ actor: req.user!, ticketId: id });
      res.redirect(`/app/tickets?aviso=folio-liberado&a=${folio}`);
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      res.redirect(`/app/tickets/${id}?aviso=folio-no-liberado&a=${encodeURIComponent(err.message)}`);
    }
  };

  // ── Buzón público ─────────────────────────────────────────────────────────
  buzonView = async (_req: Request, res: Response): Promise<void> => {
    const pendientes = await this.buzon.listPendientes();
    res.render('pages/backoffice/tickets/buzon', { titulo: 'Solicitudes de ticket', pendientes });
  };

  aceptarPublicoPost = async (req: Request, res: Response): Promise<void> => {
    const ticket = await this.gestionPublico.aceptar({ actor: req.user!, id: str(req.params.id) });
    res.redirect(`/app/tickets/${ticket.id}`);
  };

  rechazarPublicoPost = async (req: Request, res: Response): Promise<void> => {
    await this.gestionPublico.rechazar({ actor: req.user!, id: str(req.params.id) });
    res.redirect('/app/tickets/buzon');
  };
}
