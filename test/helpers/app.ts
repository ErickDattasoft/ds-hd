import { InMemoryNotaImagenRepository } from '../fakes/InMemoryNotaImagenRepository.js';
import { InMemoryConsumoFirestoreRepository } from '../fakes/InMemoryConsumoFirestoreRepository.js';
import { ticketRepoConBitacora } from '../../src/application/tickets/ticketRepoConBitacora.js';
import { createApp } from '../../src/app.js';
import { buildContainer, type ContainerOverrides } from '../../src/config/container.js';
import { loadConfig } from '../../src/config/env.js';
import { SignedCookieSessionManager } from '../../src/infrastructure/auth/SignedCookieSessionManager.js';
import { Usuario } from '../../src/core/entities/Usuario.js';
import { InMemoryUsuarioRepository } from '../fakes/InMemoryUsuarioRepository.js';
import { FakeAuthProvider } from '../fakes/FakeAuthProvider.js';
import { FakeEmailSender } from '../fakes/FakeEmailSender.js';
import {
  InMemoryInvitacionRepository,
  InMemorySolicitudAccesoRepository,
} from '../fakes/InMemoryRepos.js';
import {
  InMemoryTicketStore,
  InMemoryTicketRepository,
  InMemoryTicketQueries,
  InMemoryContadorRepository,
  InMemoryConfiguracionRepository,
  InMemoryTicketPublicoRepository,
  FakeWebhookPublisher,
  FakeCaptchaVerifier,
} from '../fakes/tickets.js';
import {
  InMemoryEmpresaRepository,
  InMemoryContactoRepository,
  InMemoryBitacoraRepository,
} from '../fakes/crm.js';
import { InMemoryIntentosLoginRepository } from '../fakes/InMemoryIntentosLoginRepository.js';
import { InMemoryOportunidadRepository } from '../fakes/InMemoryOportunidadRepository.js';
import { InMemoryUnionEmpresasRepository } from '../fakes/unionEmpresas.js';
import { InMemoryNotaPersonalRepository } from '../fakes/InMemoryNotaPersonalRepository.js';
import { InMemoryFiltroGuardadoRepository } from '../fakes/InMemoryFiltroGuardadoRepository.js';
import { InMemoryRespuestaSinLeerRepository } from '../fakes/InMemoryRespuestaSinLeerRepository.js';
import { InMemoryAdjuntoTicketRepository } from '../fakes/InMemoryAdjuntoTicketRepository.js';
import {
  InMemoryVersionRepository,
  InMemoryAvisoRepository,
  InMemoryKnowledgeRepository,
  InMemoryPizarraKBRepository,
  InMemoryBusquedaKBRepository,
} from '../fakes/kb.js';
import { InMemoryCotizacionRepository } from '../fakes/cotizaciones.js';
import { InMemoryInteraccionRepository, InMemoryTareaRepository } from '../fakes/seguimiento.js';
import {
  InMemoryEventoRepository,
  InMemoryInscripcionRepository,
  InMemoryListaNegraRepository,
} from '../fakes/eventos.js';

export interface TestApp {
  app: ReturnType<typeof createApp>;
  usuarioRepo: InMemoryUsuarioRepository;
  authProvider: FakeAuthProvider;
  emailSender: FakeEmailSender;
  invitacionRepo: InMemoryInvitacionRepository;
  ticketStore: InMemoryTicketStore;
  ticketPublicoRepo: InMemoryTicketPublicoRepository;
  webhookPublisher: FakeWebhookPublisher;
  configuracionRepo: InMemoryConfiguracionRepository;
  empresaRepo: InMemoryEmpresaRepository;
  contactoRepo: InMemoryContactoRepository;
  bitacoraRepo: InMemoryBitacoraRepository;
  versionRepo: InMemoryVersionRepository;
  avisoRepo: InMemoryAvisoRepository;
  knowledgeRepo: InMemoryKnowledgeRepository;
  pizarraKBRepo: InMemoryPizarraKBRepository;
  busquedaKBRepo: InMemoryBusquedaKBRepository;
  cotizacionRepo: InMemoryCotizacionRepository;
  interaccionRepo: InMemoryInteraccionRepository;
  tareaRepo: InMemoryTareaRepository;
  eventoRepo: InMemoryEventoRepository;
  inscripcionRepo: InMemoryInscripcionRepository;
  listaNegraRepo: InMemoryListaNegraRepository;
  captchaVerifier: FakeCaptchaVerifier;
  filtroGuardadoRepo: InMemoryFiltroGuardadoRepository;
  notaPersonalRepo: InMemoryNotaPersonalRepository;
  contadorRepo: InMemoryContadorRepository;
  notaImagenRepo: InMemoryNotaImagenRepository;
  consumoFirestoreRepo: InMemoryConsumoFirestoreRepository;
  respuestaSinLeerRepo: InMemoryRespuestaSinLeerRepository;
  oportunidadRepo: InMemoryOportunidadRepository;
  adjuntoTicketRepo: InMemoryAdjuntoTicketRepository;
  solicitudAccesoRepo: InMemorySolicitudAccesoRepository;
  /** La página de descargas de CONTPAQi que «se lee» (nunca se sale a internet en tests). */
  descargasContpaqi: { html: string; leerPagina(): Promise<string> };
}

/**
 * App con todas las dependencias de infraestructura sustituidas por fakes en memoria.
 * Útil para tests e2e de HTTP sin emulador ni credenciales.
 */
export function makeTestApp(opts: { usuarios?: { uid: string; email: string; password: string; nombre: string; rol: Usuario['rol']; empresaId?: string; usarNotas?: boolean }[] } = {}): TestApp {
  const authProvider = new FakeAuthProvider();
  const usuarios: Usuario[] = [];
  for (const u of opts.usuarios ?? []) {
    authProvider.sembrar(u.email, u.password, u.uid);
    usuarios.push(
      new Usuario({
        uid: u.uid,
        email: u.email,
        nombre: u.nombre,
        rol: u.rol,
        ...(u.empresaId ? { empresaId: u.empresaId } : {}),
        ...(u.usarNotas ? { usarNotas: true } : {}),
      }),
    );
  }
  const usuarioRepo = new InMemoryUsuarioRepository(usuarios);
  const emailSender = new FakeEmailSender();
  const invitacionRepo = new InMemoryInvitacionRepository();
  const captchaVerifier = new FakeCaptchaVerifier();
  const ticketStore = new InMemoryTicketStore();
  const ticketPublicoRepo = new InMemoryTicketPublicoRepository();
  const webhookPublisher = new FakeWebhookPublisher();
  const configuracionRepo = new InMemoryConfiguracionRepository();
  const empresaRepo = new InMemoryEmpresaRepository();
  const contactoRepo = new InMemoryContactoRepository();
  const bitacoraRepo = new InMemoryBitacoraRepository();
  const versionRepo = new InMemoryVersionRepository();
  const avisoRepo = new InMemoryAvisoRepository();
  const knowledgeRepo = new InMemoryKnowledgeRepository();
  const pizarraKBRepo = new InMemoryPizarraKBRepository();
  const busquedaKBRepo = new InMemoryBusquedaKBRepository();
  const cotizacionRepo = new InMemoryCotizacionRepository();
  const interaccionRepo = new InMemoryInteraccionRepository();
  const tareaRepo = new InMemoryTareaRepository();
  const eventoRepo = new InMemoryEventoRepository();
  const inscripcionRepo = new InMemoryInscripcionRepository();
  const listaNegraRepo = new InMemoryListaNegraRepository();
  const adjuntoTicketRepo = new InMemoryAdjuntoTicketRepository();

  const descargasContpaqi = {
    html: '',
    async leerPagina(): Promise<string> {
      return this.html;
    },
  };

  const oportunidadRepo = new InMemoryOportunidadRepository();
  const overrides: ContainerOverrides = {
    descargasContpaqi,
    usuarioRepo,
    authProvider,
    emailSender,
    invitacionRepo,
    solicitudAccesoRepo: new InMemorySolicitudAccesoRepository(),
    sessionManager: new SignedCookieSessionManager(
      'test-secret-1234567890',
      1000 * 60 * 60,
      1000 * 60 * 60,
    ),
    intentosLoginRepo: new InMemoryIntentosLoginRepository(),
    filtroGuardadoRepo: new InMemoryFiltroGuardadoRepository(),
    notaPersonalRepo: new InMemoryNotaPersonalRepository(),
    notaImagenRepo: new InMemoryNotaImagenRepository(),
    consumoFirestoreRepo: new InMemoryConsumoFirestoreRepository(),
    respuestaSinLeerRepo: new InMemoryRespuestaSinLeerRepository(),
    oportunidadRepo,
    unionEmpresasRepo: new InMemoryUnionEmpresasRepository({
      contactos: contactoRepo,
      tickets: ticketStore,
      cotizaciones: cotizacionRepo,
      tareas: tareaRepo,
      interacciones: interaccionRepo,
      oportunidades: oportunidadRepo,
      usuarios: usuarioRepo,
      avisos: avisoRepo,
    }),
    adjuntoTicketRepo,
    // Igual que en el contenedor real: la actividad de los tickets se copia a la bitácora.
    ticketRepo: ticketRepoConBitacora(new InMemoryTicketRepository(ticketStore), bitacoraRepo, {
      newId: () => crypto.randomUUID(),
      newToken: () => crypto.randomUUID(),
    }),
    ticketQueries: new InMemoryTicketQueries(ticketStore),
    contadorRepo: new InMemoryContadorRepository(),
    configuracionRepo,
    ticketPublicoRepo,
    webhookPublisher,
    captchaVerifier,
    empresaRepo,
    contactoRepo,
    bitacoraRepo,
    versionRepo,
    avisoRepo,
    knowledgeRepo,
    pizarraKBRepo,
    busquedaKBRepo,
    cotizacionRepo,
    interaccionRepo,
    tareaRepo,
    eventoRepo,
    inscripcionRepo,
    listaNegraRepo,
  };

  const container = buildContainer(loadConfig(), overrides);
  return {
    app: createApp(container),
    usuarioRepo,
    authProvider,
    emailSender,
    invitacionRepo,
    ticketStore,
    ticketPublicoRepo,
    webhookPublisher,
    configuracionRepo,
    empresaRepo,
    contactoRepo,
    bitacoraRepo,
    versionRepo,
    avisoRepo,
    knowledgeRepo,
    pizarraKBRepo,
    busquedaKBRepo,
    cotizacionRepo,
    interaccionRepo,
    tareaRepo,
    eventoRepo,
    inscripcionRepo,
    listaNegraRepo,
    captchaVerifier,
    filtroGuardadoRepo: overrides.filtroGuardadoRepo as InMemoryFiltroGuardadoRepository,
    notaPersonalRepo: overrides.notaPersonalRepo as InMemoryNotaPersonalRepository,
    contadorRepo: overrides.contadorRepo as InMemoryContadorRepository,
    notaImagenRepo: overrides.notaImagenRepo as InMemoryNotaImagenRepository,
    consumoFirestoreRepo: overrides.consumoFirestoreRepo as InMemoryConsumoFirestoreRepository,
    respuestaSinLeerRepo: overrides.respuestaSinLeerRepo as InMemoryRespuestaSinLeerRepository,
    oportunidadRepo: overrides.oportunidadRepo as InMemoryOportunidadRepository,
    adjuntoTicketRepo,
    solicitudAccesoRepo: overrides.solicitudAccesoRepo as InMemorySolicitudAccesoRepository,
    descargasContpaqi,
  };
}

/** Extrae el valor de una cookie de la cabecera Set-Cookie. */
export function cookieValor(setCookie: string[] | undefined, nombre: string): string | undefined {
  for (const c of setCookie ?? []) {
    const m = c.match(new RegExp(`^${nombre}=([^;]+)`));
    if (m) return decodeURIComponent(m[1]!);
  }
  return undefined;
}
