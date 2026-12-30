import { asFunction, asValue, createContainer, InjectionMode, type AwilixContainer } from 'awilix';
import type { Firestore } from 'firebase-admin/firestore';
import type { AppConfig } from './env.js';
import { initFirebase, type FirebaseServices } from './firebase.js';
import { resolverDriverFirestore, type DriverFirestore } from './firestoreDriver.js';
import { PinoLogger } from '../infrastructure/system/PinoLogger.js';
import { SystemClock } from '../infrastructure/system/SystemClock.js';
import { UuidGenerator } from '../infrastructure/system/UuidGenerator.js';
import { SignedCookieSessionManager } from '../infrastructure/auth/SignedCookieSessionManager.js';
import { FirebaseAuthProvider } from '../infrastructure/auth/FirebaseAuthProvider.js';
import { FirestoreUsuarioRepository } from '../infrastructure/firestore/FirestoreUsuarioRepository.js';
import { FirestoreSolicitudAccesoRepository } from '../infrastructure/firestore/FirestoreSolicitudAccesoRepository.js';
import { FirestoreInvitacionRepository } from '../infrastructure/firestore/FirestoreInvitacionRepository.js';
import { BrevoEmailSender } from '../infrastructure/email/BrevoEmailSender.js';
import { LoggingEmailSender } from '../infrastructure/email/LoggingEmailSender.js';
import { SmtpEmailSender } from '../infrastructure/email/SmtpEmailSender.js';
import { LogoEmailSender } from '../infrastructure/email/LogoEmailSender.js';
import { RemitenteEmailSender, verificarRemitenteBrevo } from '../infrastructure/email/RemitenteEmailSender.js';
import { FirestoreTicketRepository } from '../infrastructure/firestore/FirestoreTicketRepository.js';
import { FirestoreTicketQueries } from '../infrastructure/firestore/FirestoreTicketQueries.js';
import { FirestoreContadorRepository } from '../infrastructure/firestore/FirestoreContadorRepository.js';
import { FirestoreIntentosLoginRepository } from '../infrastructure/firestore/FirestoreIntentosLoginRepository.js';
import { FirestoreFiltroGuardadoRepository } from '../infrastructure/firestore/FirestoreFiltroGuardadoRepository.js';
import { FirestoreAdjuntoTicketRepository } from '../infrastructure/firestore/FirestoreAdjuntoTicketRepository.js';
import { AdjuntoTicketService } from '../application/tickets/AdjuntoTicketService.js';
import { FiltrosGuardadosService } from '../application/shared/FiltrosGuardadosService.js';
import { FiltrosController } from '../interfaces/http/controllers/backoffice/FiltrosController.js';
import { NotasController } from '../interfaces/http/controllers/backoffice/NotasController.js';
import { ConectorStickyService } from '../application/notas/ConectorStickyService.js';
import { NotasPersonalesService } from '../application/notas/NotasPersonalesService.js';
import { FirestoreNotaPersonalRepository } from '../infrastructure/firestore/FirestoreNotaPersonalRepository.js';
import type { INotaPersonalRepository } from '../core/ports/repositories/INotaPersonalRepository.js';
import { RespuestasController } from '../interfaces/http/controllers/backoffice/RespuestasController.js';
import { RespuestasSinLeerService } from '../application/tickets/RespuestasSinLeerService.js';
import { FirestoreRespuestaSinLeerRepository } from '../infrastructure/firestore/FirestoreRespuestaSinLeerRepository.js';
import type { IRespuestaSinLeerRepository } from '../core/ports/repositories/IRespuestaSinLeerRepository.js';
import { FirestoreConfiguracionRepository } from '../infrastructure/firestore/FirestoreConfiguracionRepository.js';
import { FirestoreTicketPublicoRepository } from '../infrastructure/firestore/FirestoreTicketPublicoRepository.js';
import { FirestoreEmpresaRepository } from '../infrastructure/firestore/FirestoreEmpresaRepository.js';
import { FirestoreContactoRepository } from '../infrastructure/firestore/FirestoreContactoRepository.js';
import { FirestoreBitacoraRepository } from '../infrastructure/firestore/FirestoreBitacoraRepository.js';
import { FirestoreAvisoRepository } from '../infrastructure/firestore/FirestoreAvisoRepository.js';
import { FirestoreVersionRepository } from '../infrastructure/firestore/FirestoreVersionRepository.js';
import { FirestoreKnowledgeRepository } from '../infrastructure/firestore/FirestoreKnowledgeRepository.js';
import { FirestorePizarraKBRepository } from '../infrastructure/firestore/FirestorePizarraKBRepository.js';
import { FirestoreBusquedaKBRepository } from '../infrastructure/firestore/FirestoreBusquedaKBRepository.js';
import { FirestoreCotizacionRepository } from '../infrastructure/firestore/FirestoreCotizacionRepository.js';
import {
  FirestoreInteraccionRepository,
  FirestoreTareaRepository,
} from '../infrastructure/firestore/FirestoreSeguimientoRepository.js';
import {
  FirestoreEventoRepository,
  FirestoreInscripcionRepository,
  FirestoreListaNegraRepository,
} from '../infrastructure/firestore/FirestoreEventoRepository.js';
import { N8nWebhookPublisher } from '../infrastructure/webhooks/N8nWebhookPublisher.js';
import { HttpIntegracionesGateway } from '../infrastructure/integraciones/HttpIntegracionesGateway.js';
import { HttpDescargasContpaqi } from '../infrastructure/integraciones/HttpDescargasContpaqi.js';
import type { IDescargasContpaqi } from '../core/ports/services/IDescargasContpaqi.js';
import { ExceljsExcelIO } from '../infrastructure/excel/ExceljsExcelIO.js';
import { TurnstileVerifier, NullCaptchaVerifier } from '../infrastructure/captcha/TurnstileVerifier.js';
import { LoginService } from '../application/auth/LoginService.js';
import { SolicitarAccesoService } from '../application/auth/SolicitarAccesoService.js';
import { SolicitudAccesoService } from '../application/auth/SolicitudAccesoService.js';
import { CrearUsuarioService } from '../application/usuarios/CrearUsuarioService.js';
import { ActualizarUsuarioService } from '../application/usuarios/ActualizarUsuarioService.js';
import { EliminarUsuarioService } from '../application/usuarios/EliminarUsuarioService.js';
import { CumpleanosService } from '../application/dashboard/CumpleanosService.js';
import { EncuestaSatisfaccionService } from '../application/tickets/EncuestaSatisfaccionService.js';
import { EncuestaController } from '../interfaces/http/controllers/public/EncuestaController.js';
import { ReportesService } from '../application/reportes/ReportesService.js';
import { ReportesController } from '../interfaces/http/controllers/backoffice/ReportesController.js';
import { DosPasosController } from '../interfaces/http/controllers/backoffice/DosPasosController.js';
import type { IBuzonEntrante } from '../core/ports/services/IBuzonEntrante.js';
import { ZohoBuzonEntrante } from '../infrastructure/email/ZohoBuzonEntrante.js';
import { CorreoEntranteService } from '../application/tickets/CorreoEntranteService.js';
import { DosPasosService } from '../application/auth/DosPasosService.js';
import type { IOportunidadRepository } from '../core/ports/repositories/IOportunidadRepository.js';
import { FirestoreOportunidadRepository } from '../infrastructure/firestore/FirestoreOportunidadRepository.js';
import type { IUnionEmpresasRepository } from '../core/ports/repositories/IUnionEmpresasRepository.js';
import { FirestoreUnionEmpresasRepository } from '../infrastructure/firestore/FirestoreUnionEmpresasRepository.js';
import { CacheColecciones, conSelloDeCambios } from '../infrastructure/firestore/CacheColecciones.js';
import type { INotaImagenRepository } from '../core/ports/repositories/INotaImagenRepository.js';
import { FirestoreNotaImagenRepository } from '../infrastructure/firestore/FirestoreNotaImagenRepository.js';
import type { IConsumoFirestoreRepository } from '../core/ports/repositories/IConsumoFirestoreRepository.js';
import { FirestoreConsumoRepository } from '../infrastructure/firestore/FirestoreConsumoRepository.js';
import { ConsumoFirestoreService } from '../application/dashboard/ConsumoFirestoreService.js';
import { UnirEmpresasService } from '../application/empresas/UnirEmpresasService.js';
import { OportunidadService } from '../application/ventas/OportunidadService.js';
import { OportunidadController } from '../interfaces/http/controllers/backoffice/OportunidadController.js';
import { ContrasenaService } from '../application/usuarios/ContrasenaService.js';
import { ActualizarMiFirmaService } from '../application/usuarios/ActualizarMiFirmaService.js';
import { InvitarClienteService } from '../application/usuarios/InvitarClienteService.js';
import { AceptarInvitacionService } from '../application/usuarios/AceptarInvitacionService.js';
import { ActualizarMiPerfilService } from '../application/portal/ActualizarMiPerfilService.js';
import { CrearTicketPortalService } from '../application/portal/CrearTicketPortalService.js';
import { MisTicketsService } from '../application/portal/MisTicketsService.js';
import { ResponderMiTicketService } from '../application/portal/ResponderMiTicketService.js';
import { CrearTicketService } from '../application/tickets/CrearTicketService.js';
import { LigarTicketsEmpresaService } from '../application/tickets/LigarTicketsEmpresaService.js';
import { EditarTicketService } from '../application/tickets/EditarTicketService.js';
import { ticketRepoConBitacora } from '../application/tickets/ticketRepoConBitacora.js';
import { ImagenesRespaldoService } from '../application/configuracion/ImagenesRespaldoService.js';
import { LimpiezaAdjuntosService } from '../application/configuracion/LimpiezaAdjuntosService.js';
import { ActualizarGestionTicketService } from '../application/tickets/ActualizarGestionTicketService.js';
import { ActualizarEstadoTicketService } from '../application/tickets/ActualizarEstadoTicketService.js';
import { AsignarAgenteService } from '../application/tickets/AsignarAgenteService.js';
import { RegistrarNotaService } from '../application/tickets/RegistrarNotaService.js';
import { RedactarConIAService } from '../application/tickets/RedactarConIAService.js';
import { WorkersAIRedactor } from '../infrastructure/ia/WorkersAIRedactor.js';
import type { IRedactorIA } from '../core/ports/services/IRedactorIA.js';
import { ReenviarCorreoTicketService } from '../application/tickets/ReenviarCorreoTicketService.js';
import { MarcarFacturacionService } from '../application/tickets/MarcarFacturacionService.js';
import { ProgramarAtencionService } from '../application/tickets/ProgramarAtencionService.js';
import { AjustarTiempoService } from '../application/tickets/AjustarTiempoService.js';
import { ArchivarTicketService } from '../application/tickets/ArchivarTicketService.js';
import { ListarTicketsService } from '../application/tickets/ListarTicketsService.js';
import { VerTicketService } from '../application/tickets/VerTicketService.js';
import { PanelCargaAgentesService } from '../application/tickets/PanelCargaAgentesService.js';
import { CrearTicketPublicoService } from '../application/tickets/CrearTicketPublicoService.js';
import { GestionTicketPublicoService } from '../application/tickets/GestionTicketPublicoService.js';
import { ConfiguracionTicketsService } from '../application/configuracion/ConfiguracionTicketsService.js';
import { ConfiguracionCotizacionesService } from '../application/configuracion/ConfiguracionCotizacionesService.js';
import { AcercaDeService } from '../application/configuracion/AcercaDeService.js';
import { ConfiguracionIntegracionesService } from '../application/configuracion/ConfiguracionIntegracionesService.js';
import { ConfiguracionCalculadoraService } from '../application/configuracion/ConfiguracionCalculadoraService.js';
import { ConfiguracionLogoService } from '../application/configuracion/ConfiguracionLogoService.js';
import { ResumenDiarioService } from '../application/dashboard/ResumenDiarioService.js';
import { BitacoraService } from '../application/shared/BitacoraService.js';
import { EmpresaService } from '../application/empresas/EmpresaService.js';
import { EmpresaExcelService } from '../application/empresas/EmpresaExcelService.js';
import { ContactoService } from '../application/contactos/ContactoService.js';
import { ContactoExcelService } from '../application/contactos/ContactoExcelService.js';
import { TicketExcelService } from '../application/tickets/TicketExcelService.js';
import { ExcelUnificadoService } from '../application/excel/ExcelUnificadoService.js';
import { VersionService } from '../application/versiones/VersionService.js';
import { VersionesContpaqiService } from '../application/versiones/VersionesContpaqiService.js';
import { ReporteVersionesService } from '../application/versiones/ReporteVersionesService.js';
import { KnowledgeService } from '../application/knowledge/KnowledgeService.js';
import { PizarraKBService } from '../application/knowledge/PizarraKBService.js';
import { AccesoKBService } from '../application/knowledge/AccesoKBService.js';
import { HistorialBusquedaKBService } from '../application/knowledge/HistorialBusquedaKBService.js';
import { CotizacionService } from '../application/cotizaciones/CotizacionService.js';
import { CalculadoraCompacService } from '../application/cotizaciones/CalculadoraCompacService.js';
import { SeguimientoService } from '../application/seguimiento/SeguimientoService.js';
import { EventoService } from '../application/eventos/EventoService.js';
import { ObtenerMetricasService } from '../application/dashboard/ObtenerMetricasService.js';
import { AgendaService } from '../application/dashboard/AgendaService.js';
import { AuthController } from '../interfaces/http/controllers/public/AuthController.js';
import { UsuarioController } from '../interfaces/http/controllers/backoffice/UsuarioController.js';
import { SolicitudAccesoController } from '../interfaces/http/controllers/backoffice/SolicitudAccesoController.js';
import { PortalPerfilController } from '../interfaces/http/controllers/portal/PortalPerfilController.js';
import { PortalTicketController } from '../interfaces/http/controllers/portal/PortalTicketController.js';
import { TicketController } from '../interfaces/http/controllers/backoffice/TicketController.js';
import { ConfiguracionController } from '../interfaces/http/controllers/backoffice/ConfiguracionController.js';
import { BackupService } from '../application/configuracion/BackupService.js';
import { MigracionCrmViejoService } from '../application/migracion/MigracionCrmViejoService.js';
import { TicketPublicoController } from '../interfaces/http/controllers/public/TicketPublicoController.js';
import { BrevoWebhookController } from '../interfaces/http/controllers/webhooks/BrevoWebhookController.js';
import { CorreoEntranteWebhookController } from '../interfaces/http/controllers/webhooks/CorreoEntranteWebhookController.js';
import { EmpresaController } from '../interfaces/http/controllers/backoffice/EmpresaController.js';
import { AvisarEmpresasService } from '../application/empresas/AvisarEmpresasService.js';
import { ContactoController } from '../interfaces/http/controllers/backoffice/ContactoController.js';
import { BitacoraController } from '../interfaces/http/controllers/backoffice/BitacoraController.js';
import { VersionController } from '../interfaces/http/controllers/backoffice/VersionController.js';
import { KnowledgeController } from '../interfaces/http/controllers/KnowledgeController.js';
import { PizarraKBController } from '../interfaces/http/controllers/PizarraKBController.js';
import { ManualController } from '../interfaces/http/controllers/ManualController.js';
import { BusquedaGlobalService } from '../application/shared/BusquedaGlobalService.js';
import { BusquedaController } from '../interfaces/http/controllers/backoffice/BusquedaController.js';
import { CotizacionController } from '../interfaces/http/controllers/backoffice/CotizacionController.js';
import { SeguimientoController } from '../interfaces/http/controllers/backoffice/SeguimientoController.js';
import { PapeleraController } from '../interfaces/http/controllers/backoffice/PapeleraController.js';
import { PapeleraService } from '../application/papelera/PapeleraService.js';
import { EventoController } from '../interfaces/http/controllers/backoffice/EventoController.js';
import { EventoPublicoController } from '../interfaces/http/controllers/public/EventoPublicoController.js';
import { JobsController } from '../interfaces/http/controllers/webhooks/JobsController.js';
import { DashboardController } from '../interfaces/http/controllers/backoffice/DashboardController.js';
import { SESSION_COOKIE_MAX_AGE_MS, SESSION_IDLE_MAX_AGE_MS } from './constants.js';
import type { ILogger } from '../core/ports/services/ILogger.js';
import type { IClock } from '../core/ports/services/IClock.js';
import type { IIdGenerator } from '../core/ports/services/IIdGenerator.js';
import type { IAuthProvider } from '../core/ports/services/IAuthProvider.js';
import type { ISessionManager } from '../core/ports/services/ISessionManager.js';
import type { IEmailSender } from '../core/ports/services/IEmailSender.js';
import type { IUsuarioRepository } from '../core/ports/repositories/IUsuarioRepository.js';
import type { ISolicitudAccesoRepository } from '../core/ports/repositories/ISolicitudAccesoRepository.js';
import type { IInvitacionRepository } from '../core/ports/repositories/IInvitacionRepository.js';
import type { ITicketRepository } from '../core/ports/repositories/ITicketRepository.js';
import type { ITicketQueries } from '../core/ports/repositories/ITicketQueries.js';
import type { IContadorRepository } from '../core/ports/repositories/IContadorRepository.js';
import type { IIntentosLoginRepository } from '../core/ports/repositories/IIntentosLoginRepository.js';
import type { IFiltroGuardadoRepository } from '../core/ports/repositories/IFiltroGuardadoRepository.js';
import type { IAdjuntoTicketRepository } from '../core/ports/repositories/IAdjuntoTicketRepository.js';
import type { IConfiguracionRepository } from '../core/ports/repositories/IConfiguracionRepository.js';
import type { ITicketPublicoRepository } from '../core/ports/repositories/ITicketPublicoRepository.js';
import type { IWebhookPublisher } from '../core/ports/services/IWebhookPublisher.js';
import type { ICaptchaVerifier } from '../core/ports/services/ICaptchaVerifier.js';
import type { IIntegracionesGateway } from '../core/ports/services/IIntegracionesGateway.js';
import type { IExcelIO } from '../core/ports/services/IExcelIO.js';
import type { IAvisoRepository } from '../core/ports/repositories/IAvisoRepository.js';
import type { IEmpresaRepository } from '../core/ports/repositories/IEmpresaRepository.js';
import type { IContactoRepository } from '../core/ports/repositories/IContactoRepository.js';
import type { IBitacoraRepository } from '../core/ports/repositories/IBitacoraRepository.js';
import type { IVersionRepository } from '../core/ports/repositories/IVersionRepository.js';
import type { IKnowledgeRepository } from '../core/ports/repositories/IKnowledgeRepository.js';
import type { IPizarraKBRepository } from '../core/ports/repositories/IPizarraKBRepository.js';
import type { IBusquedaKBRepository } from '../core/ports/repositories/IBusquedaKBRepository.js';
import type { ICotizacionRepository } from '../core/ports/repositories/ICotizacionRepository.js';
import type {
  IInteraccionRepository,
  ITareaRepository,
} from '../core/ports/repositories/ISeguimientoRepository.js';
import type {
  IEventoRepository,
  IInscripcionRepository,
  IListaNegraRepository,
} from '../core/ports/repositories/IEventoRepository.js';

/**
 * Todo lo resoluble del contenedor. Las capas internas reciben estas dependencias por
 * constructor; SOLO el borde HTTP (routers) llama a `container.resolve`.
 */
export interface Cradle {
  config: AppConfig;
  logger: ILogger;
  clock: IClock;
  idGenerator: IIdGenerator;
  firebase: FirebaseServices | null;
  /** Acceso a Firestore según el driver activo (admin SDK o cliente REST). */
  firestoreDb: Firestore | null;

  // Puertos → adaptadores
  authProvider: IAuthProvider;
  sessionManager: ISessionManager;
  emailSender: IEmailSender;
  usuarioRepo: IUsuarioRepository;
  solicitudAccesoRepo: ISolicitudAccesoRepository;
  invitacionRepo: IInvitacionRepository;
  ticketRepo: ITicketRepository;
  ticketQueries: ITicketQueries;
  contadorRepo: IContadorRepository;
  intentosLoginRepo: IIntentosLoginRepository;
  filtroGuardadoRepo: IFiltroGuardadoRepository;
  oportunidadRepo: IOportunidadRepository;
  unionEmpresasRepo: IUnionEmpresasRepository;
  cacheColecciones: CacheColecciones;
  consumoFirestoreRepo: IConsumoFirestoreRepository;
  consumoFirestoreService: ConsumoFirestoreService;
  unirEmpresasService: UnirEmpresasService;
  oportunidadController: OportunidadController;
  adjuntoTicketRepo: IAdjuntoTicketRepository;
  adjuntoTicketService: AdjuntoTicketService;
  filtrosGuardadosService: FiltrosGuardadosService;
  filtrosController: FiltrosController;
  notaPersonalRepo: INotaPersonalRepository;
  notasPersonalesService: NotasPersonalesService;
  notaImagenRepo: INotaImagenRepository;
  notasController: NotasController;
  conectorStickyService: ConectorStickyService;
  respuestaSinLeerRepo: IRespuestaSinLeerRepository;
  respuestasSinLeerService: RespuestasSinLeerService;
  respuestasController: RespuestasController;
  configuracionRepo: IConfiguracionRepository;
  ticketPublicoRepo: ITicketPublicoRepository;
  webhookPublisher: IWebhookPublisher;
  integracionesGateway: IIntegracionesGateway;
  descargasContpaqi: IDescargasContpaqi;
  excelIO: IExcelIO;
  captchaVerifier: ICaptchaVerifier;
  empresaRepo: IEmpresaRepository;
  contactoRepo: IContactoRepository;
  bitacoraRepo: IBitacoraRepository;
  versionRepo: IVersionRepository;
  avisoRepo: IAvisoRepository;
  knowledgeRepo: IKnowledgeRepository;
  pizarraKBRepo: IPizarraKBRepository;
  busquedaKBRepo: IBusquedaKBRepository;
  cotizacionRepo: ICotizacionRepository;
  interaccionRepo: IInteraccionRepository;
  tareaRepo: ITareaRepository;
  eventoRepo: IEventoRepository;
  inscripcionRepo: IInscripcionRepository;
  listaNegraRepo: IListaNegraRepository;

  // Casos de uso
  loginService: LoginService;
  solicitarAccesoService: SolicitarAccesoService;
  solicitudAccesoService: SolicitudAccesoService;
  crearUsuarioService: CrearUsuarioService;
  actualizarUsuarioService: ActualizarUsuarioService;
  actualizarMiFirmaService: ActualizarMiFirmaService;
  contrasenaService: ContrasenaService;
  invitarClienteService: InvitarClienteService;
  aceptarInvitacionService: AceptarInvitacionService;
  actualizarMiPerfilService: ActualizarMiPerfilService;
  crearTicketPortalService: CrearTicketPortalService;
  misTicketsService: MisTicketsService;
  responderMiTicketService: ResponderMiTicketService;
  crearTicketService: CrearTicketService;
  ligarTicketsEmpresaService: LigarTicketsEmpresaService;
  editarTicketService: EditarTicketService;
  actualizarGestionTicketService: ActualizarGestionTicketService;
  actualizarEstadoTicketService: ActualizarEstadoTicketService;
  asignarAgenteService: AsignarAgenteService;
  registrarNotaService: RegistrarNotaService;
  redactorIA: IRedactorIA;
  redactarConIAService: RedactarConIAService;
  reenviarCorreoTicketService: ReenviarCorreoTicketService;
  marcarFacturacionService: MarcarFacturacionService;
  programarAtencionService: ProgramarAtencionService;
  ajustarTiempoService: AjustarTiempoService;
  archivarTicketService: ArchivarTicketService;
  listarTicketsService: ListarTicketsService;
  verTicketService: VerTicketService;
  panelCargaAgentesService: PanelCargaAgentesService;
  crearTicketPublicoService: CrearTicketPublicoService;
  gestionTicketPublicoService: GestionTicketPublicoService;
  configuracionTicketsService: ConfiguracionTicketsService;
  configuracionCotizacionesService: ConfiguracionCotizacionesService;
  configuracionIntegracionesService: ConfiguracionIntegracionesService;
  configuracionCalculadoraService: ConfiguracionCalculadoraService;
  configuracionLogoService: ConfiguracionLogoService;
  resumenDiarioService: ResumenDiarioService;
  acercaDeService: AcercaDeService;
  bitacoraService: BitacoraService;
  empresaService: EmpresaService;
  avisarEmpresasService: AvisarEmpresasService;
  empresaExcelService: EmpresaExcelService;
  contactoService: ContactoService;
  contactoExcelService: ContactoExcelService;
  ticketExcelService: TicketExcelService;
  excelUnificadoService: ExcelUnificadoService;
  versionService: VersionService;
  versionesContpaqiService: VersionesContpaqiService;
  reporteVersionesService: ReporteVersionesService;
  knowledgeService: KnowledgeService;
  pizarraKBService: PizarraKBService;
  historialBusquedaKBService: HistorialBusquedaKBService;
  accesoKBService: AccesoKBService;
  cotizacionService: CotizacionService;
  calculadoraCompacService: CalculadoraCompacService;
  seguimientoService: SeguimientoService;
  eventoService: EventoService;
  obtenerMetricasService: ObtenerMetricasService;
  agendaService: AgendaService;

  // Controllers
  authController: AuthController;
  usuarioController: UsuarioController;
  encuestaController: EncuestaController;
  dosPasosService: DosPasosService;
  buzonEntrante: IBuzonEntrante;
  correoEntranteService: CorreoEntranteService;
  dosPasosController: DosPasosController;
  reportesController: ReportesController;
  encuestaSatisfaccionService: EncuestaSatisfaccionService;
  solicitudAccesoController: SolicitudAccesoController;
  portalPerfilController: PortalPerfilController;
  portalTicketController: PortalTicketController;
  ticketController: TicketController;
  configuracionController: ConfiguracionController;
  backupService: BackupService;
  migracionCrmViejoService: MigracionCrmViejoService;
  ticketPublicoController: TicketPublicoController;
  brevoWebhookController: BrevoWebhookController;
  correoEntranteWebhookController: CorreoEntranteWebhookController;
  empresaController: EmpresaController;
  contactoController: ContactoController;
  bitacoraController: BitacoraController;
  versionController: VersionController;
  knowledgeController: KnowledgeController;
  pizarraKBController: PizarraKBController;
  manualController: ManualController;
  busquedaGlobalService: BusquedaGlobalService;
  busquedaController: BusquedaController;
  cotizacionController: CotizacionController;
  seguimientoController: SeguimientoController;
  papeleraService: PapeleraService;
  papeleraController: PapeleraController;
  eventoController: EventoController;
  eventoPublicoController: EventoPublicoController;
  jobsController: JobsController;
  dashboardController: DashboardController;
}

export type Container = AwilixContainer<Cradle>;

/** Overrides para tests: reemplazan registros por fakes. */
export type ContainerOverrides = Partial<{
  [K in keyof Cradle]: Cradle[K];
}>;

function requireFirebase(fb: FirebaseServices | null): FirebaseServices {
  if (!fb) {
    throw new Error(
      'Se necesita firebase-admin para esta operación (define credenciales o FIRESTORE_EMULATOR_HOST).',
    );
  }
  return fb;
}

function requireFirestore(db: Firestore | null): Firestore {
  if (!db) {
    throw new Error(
      'No hay acceso a Firestore (DISABLE_FIREBASE=true, o falta configuración del driver).',
    );
  }
  return db;
}

/** Composition root: único lugar donde se instancian adaptadores concretos. */
export function buildContainer(config: AppConfig, overrides: ContainerOverrides = {}): Container {
  const container = createContainer<Cradle>({ injectionMode: InjectionMode.PROXY, strict: true });

  // El logger se resuelve primero: lo usan `resolverDriverFirestore`/`initFirebase` antes
  // de que se apliquen los overrides genéricos (al final). `main.worker.ts` inyecta un
  // `ConsoleLogger` porque pino no corre en Cloudflare Workers.
  const logger =
    overrides.logger ??
    PinoLogger.create({
      level: config.logLevel,
      pretty: !config.isProduction && !config.isTest,
    });

  // Driver de datos: `rest` (Cloudflare Workers) o `admin` (firebase-admin, por defecto).
  const driverRest: DriverFirestore | null = resolverDriverFirestore(config, logger);
  const firebase = driverRest ? null : initFirebase(config, logger);
  const firestoreDb: Firestore | null = driverRest?.firestore ?? firebase?.firestore ?? null;

  container.register({
    config: asValue(config),
    logger: asValue(logger),
    clock: asFunction(() => new SystemClock()).singleton(),
    idGenerator: asFunction(() => new UuidGenerator()).singleton(),
    firebase: asValue(firebase),
    firestoreDb: asValue(firestoreDb),

    authProvider: asFunction(
      ({ firebase: fb, config: c, logger: l }: Cradle): IAuthProvider =>
        driverRest?.authProvider ??
        new FirebaseAuthProvider(requireFirebase(fb).auth, {
          apiKey: c.firebase.apiKey,
          emulatorHost: c.firebase.authEmulatorHost || process.env.FIREBASE_AUTH_EMULATOR_HOST || '',
        }, l),
    ).singleton(),

    sessionManager: asFunction(
      ({ config: c }: Cradle): ISessionManager =>
        new SignedCookieSessionManager(
          c.session.secret,
          SESSION_COOKIE_MAX_AGE_MS,
          SESSION_IDLE_MAX_AGE_MS,
        ),
    ).singleton(),

    emailSender: asFunction((c: Cradle): IEmailSender => {
      const { config: cfg, logger: l } = c;
      const base: IEmailSender = cfg.smtp.host
        ? new SmtpEmailSender(
            {
              host: cfg.smtp.host,
              port: cfg.smtp.port,
              secure: cfg.smtp.secure,
              user: cfg.smtp.user,
              pass: cfg.smtp.pass,
              senderName: cfg.brevo.senderName,
              senderEmail: cfg.brevo.senderEmail,
            },
            l,
          )
        : cfg.brevo.apiKey
          ? new BrevoEmailSender(
              { apiKey: cfg.brevo.apiKey, senderName: cfg.brevo.senderName, senderEmail: cfg.brevo.senderEmail },
              l,
            )
          : new LoggingEmailSender(l);
      return new LogoEmailSender(new RemitenteEmailSender(base, c.configuracionRepo), c.configuracionRepo, cfg.baseUrl);
    }).singleton(),

    usuarioRepo: asFunction(
      ({ firestoreDb }: Cradle): IUsuarioRepository =>
        new FirestoreUsuarioRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    solicitudAccesoRepo: asFunction(
      ({ firestoreDb }: Cradle): ISolicitudAccesoRepository =>
        new FirestoreSolicitudAccesoRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    invitacionRepo: asFunction(
      ({ firestoreDb }: Cradle): IInvitacionRepository =>
        new FirestoreInvitacionRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    // Copia en memoria de tickets/empresas/contactos con sello de cambios: cada clic lee el sello
    // (1 lectura) en vez de la colección completa. Los repos que escriben van envueltos con
    // `conSelloDeCambios` para que ningún guardado deje la copia vieja en otras instancias.
    cacheColecciones: asFunction(
      ({ firestoreDb }: Cradle) => new CacheColecciones(requireFirestore(firestoreDb)),
    ).singleton(),
    // 📊 Medidor de consumo (lo llena el Worker; el Dashboard y la barra de arriba lo leen).
    consumoFirestoreRepo: asFunction(
      ({ firestoreDb }: Cradle): IConsumoFirestoreRepository => new FirestoreConsumoRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    consumoFirestoreService: asFunction(
      (c: Cradle) => new ConsumoFirestoreService(c.consumoFirestoreRepo, c.clock),
    ).singleton(),
    ticketRepo: asFunction(
      ({ firestoreDb, bitacoraRepo, idGenerator, cacheColecciones }: Cradle): ITicketRepository =>
        ticketRepoConBitacora(
          conSelloDeCambios(new FirestoreTicketRepository(requireFirestore(firestoreDb)), cacheColecciones, ['tickets'], [
            'save',
            'eliminar',
            'eliminarVarios',
            'guardarConDetalle',
            'guardarVariosConDetalle',
            'agregarNota',
            'eliminarNota',
            'marcarConPlatica',
            'renombrarEstado',
            'renombrarEstadoSinMayusculas',
          ], ['eliminar', 'eliminarVarios']),
          bitacoraRepo,
          idGenerator,
        ),
    ).singleton(),
    ticketQueries: asFunction(
      ({ firestoreDb, cacheColecciones }: Cradle): ITicketQueries =>
        new FirestoreTicketQueries(requireFirestore(firestoreDb), cacheColecciones),
    ).singleton(),
    contadorRepo: asFunction(
      ({ firestoreDb }: Cradle): IContadorRepository =>
        new FirestoreContadorRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    intentosLoginRepo: asFunction(
      ({ firestoreDb }: Cradle): IIntentosLoginRepository =>
        new FirestoreIntentosLoginRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    unionEmpresasRepo: asFunction(
      ({ firestoreDb, cacheColecciones }: Cradle): IUnionEmpresasRepository =>
        // Mueve referencias sin `cacheMod`: los tickets se releen completos (es raro).
        conSelloDeCambios(new FirestoreUnionEmpresasRepository(requireFirestore(firestoreDb)), cacheColecciones, ['tickets', 'contactos'], [], [
          'moverReferencias',
          'moverReferenciasContacto',
        ]),
    ).singleton(),
    unirEmpresasService: asFunction(
      (c: Cradle) => new UnirEmpresasService(c.empresaRepo, c.unionEmpresasRepo, c.clock, c.bitacoraService, c.contactoRepo),
    ).singleton(),
    oportunidadRepo: asFunction(
      ({ firestoreDb }: Cradle): IOportunidadRepository =>
        new FirestoreOportunidadRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    oportunidadController: asFunction(
      (c: Cradle) =>
        new OportunidadController(
          new OportunidadService(c.oportunidadRepo, c.empresaRepo, c.usuarioRepo, c.idGenerator, c.clock, c.bitacoraService),
          c.empresaRepo,
          c.usuarioRepo,
        ),
    ).singleton(),
    filtroGuardadoRepo: asFunction(
      ({ firestoreDb }: Cradle): IFiltroGuardadoRepository =>
        new FirestoreFiltroGuardadoRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    adjuntoTicketRepo: asFunction(
      ({ firestoreDb }: Cradle): IAdjuntoTicketRepository =>
        new FirestoreAdjuntoTicketRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    adjuntoTicketService: asFunction(
      (c: Cradle) =>
        new AdjuntoTicketService(c.ticketRepo, c.adjuntoTicketRepo, c.idGenerator, c.clock, c.logger),
    ).singleton(),
    filtrosGuardadosService: asFunction(
      (c: Cradle) => new FiltrosGuardadosService(c.filtroGuardadoRepo, c.idGenerator, c.clock),
    ).singleton(),
    filtrosController: asFunction((c: Cradle) => new FiltrosController(c.filtrosGuardadosService)).singleton(),
    notaPersonalRepo: asFunction(
      ({ firestoreDb }: Cradle): INotaPersonalRepository =>
        new FirestoreNotaPersonalRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    notaImagenRepo: asFunction(
      ({ firestoreDb }: Cradle): INotaImagenRepository => new FirestoreNotaImagenRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    notasPersonalesService: asFunction(
      (c: Cradle) =>
        new NotasPersonalesService(c.notaPersonalRepo, c.idGenerator, c.clock, c.bitacoraService, c.notaImagenRepo),
    ).singleton(),
    conectorStickyService: asFunction(
      (c: Cradle) => new ConectorStickyService(c.usuarioRepo, c.notasPersonalesService, c.clock),
    ).singleton(),
    notasController: asFunction(
      (c: Cradle) => new NotasController(c.notasPersonalesService, c.clock, c.conectorStickyService, c.usuarioRepo, c.config.baseUrl),
    ).singleton(),
    respuestaSinLeerRepo: asFunction(
      ({ firestoreDb, cacheColecciones }: Cradle): IRespuestaSinLeerRepository =>
        new FirestoreRespuestaSinLeerRepository(requireFirestore(firestoreDb), cacheColecciones),
    ).singleton(),
    respuestasSinLeerService: asFunction(
      (c: Cradle) => new RespuestasSinLeerService(c.respuestaSinLeerRepo, c.logger),
    ).singleton(),
    respuestasController: asFunction((c: Cradle) => new RespuestasController(c.respuestasSinLeerService)).singleton(),
    configuracionRepo: asFunction(
      ({ firestoreDb }: Cradle): IConfiguracionRepository =>
        new FirestoreConfiguracionRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    ticketPublicoRepo: asFunction(
      ({ firestoreDb }: Cradle): ITicketPublicoRepository =>
        new FirestoreTicketPublicoRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    integracionesGateway: asFunction((): IIntegracionesGateway => new HttpIntegracionesGateway()).singleton(),
    descargasContpaqi: asFunction((): IDescargasContpaqi => new HttpDescargasContpaqi()).singleton(),
    excelIO: asFunction((): IExcelIO => new ExceljsExcelIO()).singleton(),
    webhookPublisher: asFunction(
      ({ config: c, configuracionRepo, integracionesGateway, logger: l }: Cradle): IWebhookPublisher =>
        new N8nWebhookPublisher(
          integracionesGateway,
          configuracionRepo,
          { tickets: c.n8n.ticketsWebhook, cotizaciones: c.n8n.cotizacionesWebhook },
          l,
        ),
    ).singleton(),
    captchaVerifier: asFunction(({ config: c, logger: l }: Cradle): ICaptchaVerifier =>
      c.turnstile.secret ? new TurnstileVerifier(c.turnstile.secret, l) : new NullCaptchaVerifier(),
    ).singleton(),
    empresaRepo: asFunction(
      ({ firestoreDb, cacheColecciones }: Cradle): IEmpresaRepository =>
        conSelloDeCambios(new FirestoreEmpresaRepository(requireFirestore(firestoreDb), cacheColecciones), cacheColecciones, ['empresas'], [
          'save',
          'guardarVarias',
        ], ['eliminar', 'eliminarVarias']),
    ).singleton(),
    contactoRepo: asFunction(
      ({ firestoreDb, cacheColecciones }: Cradle): IContactoRepository =>
        conSelloDeCambios(new FirestoreContactoRepository(requireFirestore(firestoreDb), cacheColecciones), cacheColecciones, ['contactos'], [
          'save',
          'guardarVarios',
        ], ['eliminar', 'eliminarVarios']),
    ).singleton(),
    bitacoraRepo: asFunction(
      ({ firestoreDb }: Cradle): IBitacoraRepository =>
        new FirestoreBitacoraRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    versionRepo: asFunction(
      ({ firestoreDb, cacheColecciones }: Cradle): IVersionRepository =>
        conSelloDeCambios(new FirestoreVersionRepository(requireFirestore(firestoreDb), cacheColecciones), cacheColecciones, ['versiones_sistemas'], [
          'save',
          'eliminar',
          'eliminarVarios',
        ]),
    ).singleton(),
    avisoRepo: asFunction(
      ({ firestoreDb }: Cradle): IAvisoRepository =>
        new FirestoreAvisoRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    knowledgeRepo: asFunction(
      ({ firestoreDb }: Cradle): IKnowledgeRepository =>
        new FirestoreKnowledgeRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    pizarraKBRepo: asFunction(
      ({ firestoreDb }: Cradle): IPizarraKBRepository =>
        new FirestorePizarraKBRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    busquedaKBRepo: asFunction(
      ({ firestoreDb }: Cradle): IBusquedaKBRepository =>
        new FirestoreBusquedaKBRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    cotizacionRepo: asFunction(
      ({ firestoreDb }: Cradle): ICotizacionRepository =>
        new FirestoreCotizacionRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    interaccionRepo: asFunction(
      ({ firestoreDb }: Cradle): IInteraccionRepository =>
        new FirestoreInteraccionRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    tareaRepo: asFunction(
      ({ firestoreDb }: Cradle): ITareaRepository =>
        new FirestoreTareaRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    eventoRepo: asFunction(
      ({ firestoreDb }: Cradle): IEventoRepository =>
        new FirestoreEventoRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    inscripcionRepo: asFunction(
      ({ firestoreDb }: Cradle): IInscripcionRepository =>
        new FirestoreInscripcionRepository(requireFirestore(firestoreDb)),
    ).singleton(),
    listaNegraRepo: asFunction(
      ({ firestoreDb }: Cradle): IListaNegraRepository =>
        new FirestoreListaNegraRepository(requireFirestore(firestoreDb)),
    ).singleton(),

    loginService: asFunction(
      (c: Cradle) =>
        new LoginService(
          c.usuarioRepo,
          c.authProvider,
          c.sessionManager,
          c.clock,
          c.logger,
          c.intentosLoginRepo,
          c.dosPasosService,
          c.bitacoraService,
        ),
    ).singleton(),
    dosPasosController: asFunction((c: Cradle) => new DosPasosController(c.dosPasosService)).singleton(),
    buzonEntrante: asFunction((): IBuzonEntrante => new ZohoBuzonEntrante()).singleton(),
    correoEntranteService: asFunction(
      (c: Cradle) =>
        new CorreoEntranteService(c.ticketRepo, c.configuracionRepo, c.buzonEntrante, c.idGenerator, c.clock, c.logger, {
          adjuntos: c.adjuntoTicketRepo,
          solicitudes: c.ticketPublicoRepo,
          usuarios: c.usuarioRepo,
          email: c.emailSender,
          respuestas: c.respuestasSinLeerService,
          // Desde aquí sale todo el correo del CRM: lo que llegue DE estas direcciones es un rebote propio.
          remitentesPropios: [c.config.brevo.senderEmail, c.config.smtp.user].filter(Boolean),
          secretoServidor: c.config.correoEntrante.secret,
          // Solo con Brevo se puede comprobar el remitente; con SMTP/log se guarda tal cual.
          ...(!c.config.smtp.host && c.config.brevo.apiKey
            ? { verificarRemitente: (email: string) => verificarRemitenteBrevo(c.config.brevo.apiKey, email) }
            : {}),
        }),
    ).singleton(),
    dosPasosService: asFunction(
      (c: Cradle) =>
        new DosPasosService(c.usuarioRepo, c.clock, c.logger, c.config.session.secret, 'DATTASOFT HD'),
    ).singleton(),
    solicitarAccesoService: asFunction(
      (c: Cradle) =>
        new SolicitarAccesoService(c.solicitudAccesoRepo, c.usuarioRepo, c.emailSender, c.logger),
    ).singleton(),
    solicitudAccesoService: asFunction(
      (c: Cradle) => new SolicitudAccesoService(c.solicitudAccesoRepo, c.bitacoraService),
    ).singleton(),
    crearUsuarioService: asFunction(
      (c: Cradle) =>
        new CrearUsuarioService(
          c.usuarioRepo,
          c.invitacionRepo,
          c.authProvider,
          c.emailSender,
          c.idGenerator,
          c.clock,
          c.logger,
          c.config.baseUrl,
          72,
          c.webhookPublisher,
          c.bitacoraService,
        ),
    ).singleton(),
    actualizarUsuarioService: asFunction(
      (c: Cradle) =>
        new ActualizarUsuarioService(c.usuarioRepo, c.authProvider, c.clock, c.logger, c.bitacoraService),
    ).singleton(),
    contrasenaService: asFunction(
      (c: Cradle) => new ContrasenaService(c.usuarioRepo, c.authProvider, c.logger, c.bitacoraService),
    ).singleton(),
    actualizarMiFirmaService: asFunction(
      (c: Cradle) => new ActualizarMiFirmaService(c.usuarioRepo, c.clock),
    ).singleton(),
    invitarClienteService: asFunction(
      (c: Cradle) =>
        new InvitarClienteService(
          c.usuarioRepo,
          c.invitacionRepo,
          c.authProvider,
          c.emailSender,
          c.idGenerator,
          c.clock,
          c.logger,
          c.config.baseUrl,
          72,
        ),
    ).singleton(),
    aceptarInvitacionService: asFunction(
      (c: Cradle) =>
        new AceptarInvitacionService(c.invitacionRepo, c.usuarioRepo, c.authProvider, c.clock, c.logger),
    ).singleton(),
    actualizarMiPerfilService: asFunction(
      (c: Cradle) => new ActualizarMiPerfilService(c.usuarioRepo, c.clock),
    ).singleton(),
    crearTicketPortalService: asFunction(
      (c: Cradle) => new CrearTicketPortalService(c.crearTicketService),
    ).singleton(),
    misTicketsService: asFunction(
      (c: Cradle) =>
        new MisTicketsService(c.ticketQueries, c.ticketRepo, c.configuracionRepo, c.adjuntoTicketRepo),
    ).singleton(),
    responderMiTicketService: asFunction(
      (c: Cradle) =>
        new ResponderMiTicketService(
          c.ticketRepo,
          c.usuarioRepo,
          c.idGenerator,
          c.clock,
          c.emailSender,
          c.logger,
          c.respuestasSinLeerService,
        ),
    ).singleton(),

    ligarTicketsEmpresaService: asFunction(
      (c: Cradle) => new LigarTicketsEmpresaService(c.ticketQueries, c.ticketRepo, c.idGenerator, c.clock),
    ).singleton(),
    crearTicketService: asFunction(
      (c: Cradle) =>
        new CrearTicketService(
          c.ticketRepo,
          c.contadorRepo,
          c.configuracionRepo,
          c.adjuntoTicketRepo,
          c.idGenerator,
          c.clock,
          c.webhookPublisher,
          c.logger,
        ),
    ).singleton(),
    editarTicketService: asFunction(
      (c: Cradle) =>
        new EditarTicketService(
          c.ticketRepo,
          c.configuracionRepo,
          c.adjuntoTicketRepo,
          c.idGenerator,
          c.clock,
          c.webhookPublisher,
        ),
    ).singleton(),
    actualizarGestionTicketService: asFunction(
      (c: Cradle) =>
        new ActualizarGestionTicketService(c.ticketRepo, c.idGenerator, c.clock, c.logger, c.webhookPublisher),
    ).singleton(),
    actualizarEstadoTicketService: asFunction(
      (c: Cradle) =>
        new ActualizarEstadoTicketService(
          c.ticketRepo,
          c.configuracionRepo,
          c.usuarioRepo,
          c.idGenerator,
          c.clock,
          c.emailSender,
          c.webhookPublisher,
          c.logger,
          c.encuestaSatisfaccionService,
        ),
    ).singleton(),
    asignarAgenteService: asFunction(
      (c: Cradle) =>
        new AsignarAgenteService(
          c.ticketRepo,
          c.ticketQueries,
          c.usuarioRepo,
          c.idGenerator,
          c.clock,
          c.emailSender,
          c.webhookPublisher,
          c.logger,
          c.config.baseUrl,
        ),
    ).singleton(),
    redactorIA: asFunction(() => new WorkersAIRedactor()).singleton(),
    redactarConIAService: asFunction((c: Cradle) => new RedactarConIAService(c.redactorIA, c.logger)).singleton(),
    registrarNotaService: asFunction(
      (c: Cradle) =>
        new RegistrarNotaService(
          c.ticketRepo,
          c.configuracionRepo,
          c.usuarioRepo,
          c.idGenerator,
          c.clock,
          c.emailSender,
          c.logger,
          c.webhookPublisher,
          c.adjuntoTicketRepo,
          c.config.baseUrl,
          c.respuestasSinLeerService,
        ),
    ).singleton(),
    reenviarCorreoTicketService: asFunction(
      (c: Cradle) =>
        new ReenviarCorreoTicketService(
          c.ticketRepo,
          c.configuracionRepo,
          c.usuarioRepo,
          c.adjuntoTicketRepo,
          c.idGenerator,
          c.clock,
          c.emailSender,
          c.logger,
          c.config.baseUrl,
        ),
    ).singleton(),
    marcarFacturacionService: asFunction(
      (c: Cradle) =>
        new MarcarFacturacionService(
          c.ticketRepo,
          c.configuracionRepo,
          c.idGenerator,
          c.clock,
          c.webhookPublisher,
          c.emailSender,
        ),
    ).singleton(),
    programarAtencionService: asFunction(
      (c: Cradle) =>
        new ProgramarAtencionService(c.ticketRepo, c.idGenerator, c.clock, c.webhookPublisher),
    ).singleton(),
    ajustarTiempoService: asFunction(
      (c: Cradle) => new AjustarTiempoService(c.ticketRepo, c.idGenerator, c.clock),
    ).singleton(),
    archivarTicketService: asFunction(
      (c: Cradle) => new ArchivarTicketService(c.ticketRepo, c.idGenerator, c.clock, c.contadorRepo, c.adjuntoTicketRepo),
    ).singleton(),
    listarTicketsService: asFunction(
      (c: Cradle) => new ListarTicketsService(c.ticketQueries, c.configuracionRepo),
    ).singleton(),
    verTicketService: asFunction(
      (c: Cradle) => new VerTicketService(c.ticketRepo, c.configuracionRepo, c.adjuntoTicketRepo),
    ).singleton(),
    panelCargaAgentesService: asFunction(
      (c: Cradle) => new PanelCargaAgentesService(c.ticketQueries, c.usuarioRepo, c.clock),
    ).singleton(),
    crearTicketPublicoService: asFunction(
      (c: Cradle) =>
        new CrearTicketPublicoService(
          c.ticketPublicoRepo,
          c.configuracionRepo,
          c.captchaVerifier,
          c.emailSender,
          c.clock,
          c.logger,
        ),
    ).singleton(),
    gestionTicketPublicoService: asFunction(
      (c: Cradle) =>
        new GestionTicketPublicoService(
          c.ticketPublicoRepo,
          c.crearTicketService,
          c.logger,
          c.adjuntoTicketRepo,
          c.idGenerator,
          c.clock,
        ),
    ).singleton(),
    configuracionTicketsService: asFunction(
      (c: Cradle) => new ConfiguracionTicketsService(c.configuracionRepo, c.logger, c.usuarioRepo, c.ticketRepo),
    ).singleton(),
    configuracionCotizacionesService: asFunction(
      (c: Cradle) => new ConfiguracionCotizacionesService(c.configuracionRepo, c.logger),
    ).singleton(),
    configuracionIntegracionesService: asFunction(
      (c: Cradle) =>
        new ConfiguracionIntegracionesService(c.configuracionRepo, c.integracionesGateway, c.emailSender, {
          modo: c.config.smtp.host ? 'smtp' : c.config.brevo.apiKey ? 'brevo' : 'log',
          remitente: c.config.brevo.senderEmail,
          brevoApiKey: c.config.smtp.host ? '' : c.config.brevo.apiKey,
        }, c.logger),
    ).singleton(),
    configuracionCalculadoraService: asFunction(
      (c: Cradle) => new ConfiguracionCalculadoraService(c.configuracionRepo, c.logger),
    ).singleton(),
    configuracionLogoService: asFunction(
      (c: Cradle) => new ConfiguracionLogoService(c.configuracionRepo, c.logger),
    ).singleton(),
    acercaDeService: asFunction(
      (c: Cradle) => new AcercaDeService(c.configuracionRepo, c.logger),
    ).singleton(),
    bitacoraService: asFunction(
      (c: Cradle) => new BitacoraService(c.bitacoraRepo, c.idGenerator, c.clock, c.logger),
    ).singleton(),
    empresaService: asFunction(
      (c: Cradle) => new EmpresaService(c.empresaRepo, c.idGenerator, c.clock, c.bitacoraService, c.webhookPublisher),
    ).singleton(),
    avisarEmpresasService: asFunction(
      (c: Cradle) =>
        new AvisarEmpresasService(
          c.empresaRepo,
          c.contactoRepo,
          c.versionRepo,
          c.configuracionRepo,
          c.emailSender,
          c.integracionesGateway,
          c.bitacoraService,
          c.clock,
          c.avisoRepo,
          c.idGenerator,
          c.usuarioRepo,
        ),
    ).singleton(),
    empresaExcelService: asFunction(
      (c: Cradle) => new EmpresaExcelService(c.empresaService, c.excelIO),
    ).singleton(),
    contactoService: asFunction(
      (c: Cradle) =>
        new ContactoService(c.contactoRepo, c.empresaRepo, c.idGenerator, c.clock, c.bitacoraService),
    ).singleton(),
    contactoExcelService: asFunction(
      (c: Cradle) => new ContactoExcelService(c.contactoService, c.empresaService, c.excelIO),
    ).singleton(),
    ticketExcelService: asFunction(
      (c: Cradle) => new TicketExcelService(c.ticketQueries, c.excelIO),
    ).singleton(),
    excelUnificadoService: asFunction(
      (c: Cradle) =>
        new ExcelUnificadoService(
          c.empresaExcelService,
          c.contactoExcelService,
          c.ticketExcelService,
          c.excelIO,
          c.bitacoraService,
        ),
    ).singleton(),
    versionService: asFunction(
      (c: Cradle) => new VersionService(c.versionRepo, c.idGenerator, c.clock, c.bitacoraService),
    ).singleton(),
    versionesContpaqiService: asFunction(
      (c: Cradle) =>
        new VersionesContpaqiService(c.configuracionRepo, c.versionRepo, c.descargasContpaqi, c.clock, c.logger),
    ).singleton(),
    reporteVersionesService: asFunction(
      (c: Cradle) =>
        new ReporteVersionesService(
          c.empresaRepo,
          c.contactoRepo,
          c.versionRepo,
          c.excelIO,
          c.emailSender,
          c.bitacoraService,
          c.clock,
        ),
    ).singleton(),
    knowledgeService: asFunction(
      (c: Cradle) => new KnowledgeService(c.knowledgeRepo, c.idGenerator, c.clock, c.bitacoraService),
    ).singleton(),
    pizarraKBService: asFunction(
      (c: Cradle) => new PizarraKBService(c.pizarraKBRepo, c.clock),
    ).singleton(),
    accesoKBService: asFunction(
      (c: Cradle) => new AccesoKBService(c.configuracionRepo, c.usuarioRepo, c.bitacoraService),
    ).singleton(),
    historialBusquedaKBService: asFunction(
      (c: Cradle) => new HistorialBusquedaKBService(c.busquedaKBRepo, c.idGenerator, c.clock),
    ).singleton(),
    cotizacionService: asFunction(
      (c: Cradle) =>
        new CotizacionService(
          c.cotizacionRepo,
          c.contadorRepo,
          c.empresaRepo,
          c.idGenerator,
          c.clock,
          c.bitacoraService,
          c.webhookPublisher,
          c.contactoRepo,
          c.emailSender,
          c.crearTicketService,
          c.configuracionRepo,
          c.config.baseUrl,
        ),
    ).singleton(),
    calculadoraCompacService: asFunction(
      (c: Cradle) => new CalculadoraCompacService(c.configuracionRepo),
    ).singleton(),
    seguimientoService: asFunction(
      (c: Cradle) =>
        new SeguimientoService(c.interaccionRepo, c.tareaRepo, c.idGenerator, c.clock, c.bitacoraService),
    ).singleton(),
    eventoService: asFunction(
      (c: Cradle) =>
        new EventoService(
          c.eventoRepo,
          c.inscripcionRepo,
          c.listaNegraRepo,
          c.empresaRepo,
          c.captchaVerifier,
          c.emailSender,
          c.excelIO,
          c.idGenerator,
          c.clock,
          c.logger,
          c.bitacoraService,
          c.config.baseUrl,
          c.config.isProduction,
          c.contactoRepo,
          c.usuarioRepo,
          async () =>
            (await c.configuracionRepo.obtenerCorreoEntrante().catch(() => null))?.remitenteEmail ||
            c.config.brevo.senderEmail ||
            null,
        ),
    ).singleton(),
    obtenerMetricasService: asFunction(
      (c: Cradle) =>
        new ObtenerMetricasService(
          c.ticketQueries,
          c.cotizacionRepo,
          c.eventoRepo,
          c.tareaRepo,
          c.bitacoraRepo,
          c.clock,
          c.empresaRepo,
          c.versionRepo,
          c.ticketPublicoRepo,
          c.contactoRepo,
          c.avisarEmpresasService,
          c.inscripcionRepo,
        ),
    ).singleton(),
    agendaService: asFunction(
      (c: Cradle) => new AgendaService(c.ticketQueries, c.eventoRepo, c.tareaRepo, c.clock),
    ).singleton(),
    resumenDiarioService: asFunction(
      (c: Cradle) =>
        new ResumenDiarioService(
          c.obtenerMetricasService,
          c.configuracionRepo,
          c.emailSender,
          c.bitacoraService,
          c.clock,
          c.logger,
        ),
    ).singleton(),

    authController: asFunction(
      (c: Cradle) =>
        new AuthController(
          c.loginService,
          c.solicitarAccesoService,
          c.aceptarInvitacionService,
          c.invitacionRepo,
          { notificarSolicitudesA: [c.config.brevo.senderEmail], cookieSecure: c.config.isProduction },
        ),
    ).singleton(),
    encuestaSatisfaccionService: asFunction(
      (c: Cradle) =>
        new EncuestaSatisfaccionService(c.ticketRepo, c.idGenerator, c.clock, c.config.session.secret, c.config.baseUrl),
    ).singleton(),
    reportesController: asFunction(
      (c: Cradle) => new ReportesController(new ReportesService(c.ticketQueries, c.clock)),
    ).singleton(),
    encuestaController: asFunction((c: Cradle) => new EncuestaController(c.encuestaSatisfaccionService)).singleton(),
    usuarioController: asFunction(
      (c: Cradle) =>
        new UsuarioController(
          c.usuarioRepo,
          c.crearUsuarioService,
          c.actualizarUsuarioService,
          c.invitarClienteService,
          c.empresaRepo,
          c.actualizarMiFirmaService,
          c.contrasenaService,
          c.configuracionTicketsService,
          c.accesoKBService,
          new EliminarUsuarioService(c.usuarioRepo, c.authProvider, c.ticketQueries, c.logger, c.bitacoraService),
        ),
    ).singleton(),
    solicitudAccesoController: asFunction(
      (c: Cradle) => new SolicitudAccesoController(c.solicitudAccesoService),
    ).singleton(),
    portalPerfilController: asFunction(
      (c: Cradle) => new PortalPerfilController(c.usuarioRepo, c.actualizarMiPerfilService),
    ).singleton(),
    portalTicketController: asFunction(
      (c: Cradle) =>
        new PortalTicketController(
          c.crearTicketPortalService,
          c.misTicketsService,
          c.responderMiTicketService,
          c.adjuntoTicketService,
          c.clock,
          c.empresaRepo,
        ),
    ).singleton(),
    ticketController: asFunction(
      (c: Cradle) =>
        new TicketController(
          c.crearTicketService,
          c.actualizarEstadoTicketService,
          c.asignarAgenteService,
          c.registrarNotaService,
          c.reenviarCorreoTicketService,
          c.adjuntoTicketService,
          c.actualizarGestionTicketService,
          c.marcarFacturacionService,
          c.programarAtencionService,
          c.ajustarTiempoService,
          c.archivarTicketService,
          c.listarTicketsService,
          c.verTicketService,
          c.panelCargaAgentesService,
          c.gestionTicketPublicoService,
          c.ticketPublicoRepo,
          c.usuarioRepo,
          c.contactoRepo,
          c.empresaRepo,
          c.clock,
          c.ticketExcelService,
          c.contadorRepo,
          c.editarTicketService,
          c.cotizacionRepo,
          c.respuestasSinLeerService,
          c.notasPersonalesService,
        ),
    ).singleton(),
    backupService: asFunction(
      (c: Cradle) =>
        new BackupService(
          c.empresaRepo,
          c.contactoRepo,
          c.ticketRepo,
          c.ticketQueries,
          c.cotizacionRepo,
          c.versionRepo,
          c.knowledgeRepo,
          c.usuarioRepo,
          c.configuracionRepo,
          c.contadorRepo,
          c.clock,
          c.oportunidadRepo,
          c.webhookPublisher,
          c.bitacoraService,
          {
            eventos: c.eventoRepo,
            inscripciones: c.inscripcionRepo,
            listaNegra: c.listaNegraRepo,
            avisos: c.avisoRepo,
            tareas: c.tareaRepo,
            interacciones: c.interaccionRepo,
            pizarras: c.pizarraKBRepo,
            filtros: c.filtroGuardadoRepo,
            bitacora: c.bitacoraRepo,
            notas: c.notaPersonalRepo,
            ticketsPublicos: c.ticketPublicoRepo,
            solicitudesAcceso: c.solicitudAccesoRepo,
          },
        ),
    ).singleton(),
    configuracionController: asFunction(
      (c: Cradle) =>
        new ConfiguracionController(
          c.configuracionTicketsService,
          c.configuracionIntegracionesService,
          c.backupService,
          c.migracionCrmViejoService,
          c.acercaDeService,
          c.configuracionCotizacionesService,
          c.configuracionCalculadoraService,
          c.configuracionLogoService,
          c.resumenDiarioService,
          c.adjuntoTicketService,
          c.excelUnificadoService,
          c.correoEntranteService,
          new ImagenesRespaldoService(c.adjuntoTicketRepo, c.ticketQueries, c.notaImagenRepo),
          new LimpiezaAdjuntosService(
            c.adjuntoTicketRepo,
            c.ticketQueries,
            c.ticketRepo,
            c.idGenerator,
            c.clock,
            c.logger,
            c.bitacoraService,
          ),
          c.bitacoraService,
        ),
    ).singleton(),
    ticketPublicoController: asFunction(
      (c: Cradle) =>
        new TicketPublicoController(
          c.crearTicketPublicoService,
          c.configuracionRepo,
          c.config.turnstile.siteKey,
        ),
    ).singleton(),
    brevoWebhookController: asFunction(
      (c: Cradle) => new BrevoWebhookController(c.eventoService, c.config.jobs.secret, c.logger),
    ).singleton(),
    correoEntranteWebhookController: asFunction(
      (c: Cradle) => new CorreoEntranteWebhookController(c.correoEntranteService, c.logger),
    ).singleton(),
    empresaController: asFunction(
      (c: Cradle) =>
        new EmpresaController(
          c.empresaService,
          c.contactoService,
          c.ticketQueries,
          c.seguimientoService,
          c.versionService,
          c.avisarEmpresasService,
          c.empresaExcelService,
          c.filtrosGuardadosService,
          c.cotizacionRepo,
          c.usuarioRepo,
          c.unirEmpresasService,
          c.ligarTicketsEmpresaService,
        ),
    ).singleton(),
    contactoController: asFunction(
      (c: Cradle) => new ContactoController(c.contactoService, c.empresaService, c.contactoExcelService),
    ).singleton(),
    bitacoraController: asFunction(
      (c: Cradle) => new BitacoraController(c.bitacoraService, c.usuarioRepo, c.clock),
    ).singleton(),
    versionController: asFunction(
      (c: Cradle) =>
        new VersionController(
          c.versionService,
          c.configuracionRepo,
          c.reporteVersionesService,
          c.empresaService,
          c.avisoRepo,
          c.excelIO,
          c.usuarioRepo,
          c.versionesContpaqiService,
        ),
    ).singleton(),
    knowledgeController: asFunction(
      (c: Cradle) => new KnowledgeController(c.knowledgeService, c.historialBusquedaKBService, c.accesoKBService),
    ).singleton(),
    pizarraKBController: asFunction(
      (c: Cradle) => new PizarraKBController(c.pizarraKBService),
    ).singleton(),
    manualController: asFunction(() => new ManualController()).singleton(),
    busquedaGlobalService: asFunction(
      (c: Cradle) => new BusquedaGlobalService(c.empresaRepo, c.contactoRepo, c.ticketQueries, c.knowledgeRepo),
    ).singleton(),
    busquedaController: asFunction(
      (c: Cradle) => new BusquedaController(c.busquedaGlobalService),
    ).singleton(),
    cotizacionController: asFunction(
      (c: Cradle) =>
        new CotizacionController(c.cotizacionService, c.calculadoraCompacService, c.empresaService),
    ).singleton(),
    seguimientoController: asFunction(
      (c: Cradle) => new SeguimientoController(c.seguimientoService, c.usuarioRepo, c.empresaService),
    ).singleton(),
    papeleraService: asFunction(
      (c: Cradle) =>
        new PapeleraService(
          c.empresaService,
          c.contactoService,
          c.archivarTicketService,
          c.empresaRepo,
          c.contactoRepo,
          c.ticketRepo,
          c.ticketQueries,
          c.adjuntoTicketRepo,
          c.bitacoraService,
          c.logger,
          c.clock,
        ),
    ).singleton(),
    papeleraController: asFunction(
      (c: Cradle) =>
        new PapeleraController(
          c.empresaService,
          c.contactoService,
          c.ticketQueries,
          c.papeleraService,
        ),
    ).singleton(),
    eventoController: asFunction((c: Cradle) => new EventoController(c.eventoService)).singleton(),
    dashboardController: asFunction(
      (c: Cradle) =>
        new DashboardController(
          c.obtenerMetricasService,
          c.agendaService,
          c.backupService,
          new CumpleanosService(c.contactoRepo, c.empresaRepo, c.clock),
          c.respuestasSinLeerService,
          c.consumoFirestoreService,
          c.notasPersonalesService,
        ),
    ).singleton(),
    eventoPublicoController: asFunction(
      (c: Cradle) => new EventoPublicoController(c.eventoService, c.config.turnstile.siteKey),
    ).singleton(),
    jobsController: asFunction(
      (c: Cradle) =>
        new JobsController(
          c.eventoService,
          c.ticketRepo,
          c.ticketQueries,
          c.idGenerator,
          c.clock,
          c.logger,
          c.config.jobs.secret,
          c.bitacoraService,
          c.resumenDiarioService,
          c.correoEntranteService,
          c.empresaRepo,
          c.backupService,
          c.contadorRepo,
          c.versionesContpaqiService,
        ),
    ).singleton(),
  });

  // Aparte del bloque de arriba porque necesita el `container` mismo (no el cradle): los
  // importadores del CRM viejo resuelven repositorios por nombre, igual que hacen los scripts
  // de migración, que es lo que les permite compartir el mismo código.
  container.register({
    migracionCrmViejoService: asFunction(() => new MigracionCrmViejoService(container)).singleton(),
  });

  for (const [nombre, valor] of Object.entries(overrides)) {
    container.register({ [nombre]: asValue(valor) });
  }

  return container;
}
