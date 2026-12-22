import type { SessionUser } from '../../../application/shared/SessionUser.js';
import type { Permiso } from '../rbac/permissions.js';

/** Secciones de la barra lateral. El orden es el de aparición. */
export type NavGrupo = 'principal' | 'soporte' | 'comercial' | 'admin';

export const NAV_GRUPO_ETIQUETA: Record<NavGrupo, string> = {
  principal: 'Principal',
  soporte: 'Soporte',
  comercial: 'Comercial',
  admin: 'Administración',
};

const ORDEN_GRUPOS: readonly NavGrupo[] = ['principal', 'soporte', 'comercial', 'admin'];

/** Claves de los contadores de la barra lateral (ver `ContadoresNav`). */
export type ContadorNavKey =
  | 'ticketsAbiertos'
  | 'ticketsConPlatica'
  | 'cotizacionesBorrador'
  | 'solicitudesAccesoPendientes'
  | 'empresasTotal'
  | 'contactosTotal'
  | 'versionesNuevas'
  /** Avisos globales (no son de un item del menú): buzón público y tickets de correo abiertos. */
  | 'ticketsPublicosPendientes'
  | 'ticketsCorreoSinLeer'
  /** % de la cuota diaria de Firestore gastado hoy (aviso arriba a partir del 80 %). */
  | 'consumoFirestore'
  /** Respuestas de clientes que ESTA persona no ha leído (la campana 🔔; no va en el caché compartido). */
  | 'respuestasSinLeer'
  /** Avisos 👥 de compañeros (notas internas o respuestas en tus tickets) que ESTA persona no ha leído. */
  | 'companerosSinLeer';

export interface NavItem {
  etiqueta: string;
  href: string;
  icono: string;
  /** Permiso necesario para ver el item. Si falta, no se renderiza. */
  permiso: Permiso;
  /** Sección de la barra lateral en la que aparece. */
  grupo: NavGrupo;
  /** Si tiene badge de conteo, qué valor de `ContadoresNav` usar. */
  contadorKey?: ContadorNavKey;
  /** Texto al pasar el mouse sobre el badge; `{n}` se sustituye por el número. */
  contadorTitulo?: string;
  /** Emoji antes del número del badge principal. */
  contadorIcono?: string;
  /** Adónde lleva el clic en el badge principal (si no, el clic va al enlace del renglón). */
  contadorHref?: string;
  /** Clase extra de color para el badge principal y el segundo badge. */
  contadorClase?: string;
  contadorTotalClase?: string;
  /** Segundo badge opcional, que va antes del principal (p. ej. total junto a pendientes). */
  contadorTotalKey?: ContadorNavKey;
  contadorTotalTitulo?: string;
  /** Emoji antes del número del segundo badge, para no confundirlo con el principal. */
  contadorTotalIcono?: string;
  /** Adónde lleva el clic en el globo del total (si no, el clic va al enlace del renglón). */
  contadorTotalHref?: string;
  /** Valores de los badges para esta request — los llena `conContadores`, nunca el catálogo estático. */
  contador?: number;
  contadorTotal?: number;
  /** Subapartados: el item se vuelve un desplegable en cascada. Cada uno con su permiso. */
  hijos?: NavSubItem[];
  /** Solo para quien prendió 🗒️ Mis notas en Mi perfil. */
  soloConNotas?: boolean;
}

/** Un subapartado de un desplegable del menú lateral. */
export interface NavSubItem {
  etiqueta: string;
  href: string;
  icono: string;
  permiso: Permiso;
}

/** Conteos para los badges del sidebar, uno por `ContadorNavKey`. */
export type ContadoresNav = Partial<Record<ContadorNavKey, number>>;

/** Un grupo de navegación con al menos un item visible para el usuario. */
export interface NavSeccion {
  grupo: NavGrupo;
  etiqueta: string;
  items: NavItem[];
}

/** Navegación del back-office (`/app`). El orden es el de aparición en el menú. */
export const NAV_BACKOFFICE: readonly NavItem[] = [
  { etiqueta: 'Dashboard', href: '/app', icono: '📊', permiso: 'dashboard:ver', grupo: 'principal' },
  { etiqueta: 'Calendario', href: '/app/calendario', icono: '📅', permiso: 'dashboard:ver', grupo: 'principal' },
  { etiqueta: 'Mis notas', href: '/app/notas', icono: '🗒️', permiso: 'dashboard:ver', grupo: 'principal', soloConNotas: true },
  { etiqueta: 'Base de conocimiento', href: '/app/kb', icono: '📚', permiso: 'kb:leer', grupo: 'principal' },
  { etiqueta: 'Versiones', href: '/app/versiones', icono: '🧩', permiso: 'versiones:leer', grupo: 'principal',
    contadorKey: 'versionesNuevas', contadorTitulo: 'Versión nueva publicada por CONTPAQi en {n} de tus sistemas' },
  { etiqueta: 'Eventos', href: '/app/eventos', icono: '📅', permiso: 'eventos:leer', grupo: 'principal' },

  { etiqueta: 'Tickets', href: '/app/tickets', icono: '🎫', permiso: 'tickets:leer', grupo: 'soporte',
    // Lo que tienes que leer: 💬 de clientes y 🔒 de compañeros. Los tickets sin cerrar ya están en
    // las tarjetas de arriba de la lista.
    contadorKey: 'companerosSinLeer', contadorIcono: '🔒', contadorHref: '/app/tickets/respuestas',
    // Mismos colores que los recuadros del ticket: verde = cliente, amarillo = notas internas.
    contadorClase: 'sidebar__badge--interna', contadorTotalClase: 'sidebar__badge--cliente',
    contadorTitulo: '{n} mensajes de compañeros (notas internas) en tus tickets que no has leído — clic para verlos',
    contadorTotalKey: 'respuestasSinLeer', contadorTotalIcono: '💬', contadorTotalHref: '/app/tickets/respuestas',
    contadorTotalTitulo: '{n} respuestas de clientes que no has leído — clic para verlas (cada quien lleva su cuenta)' },
  { etiqueta: 'Reportes', href: '/app/reportes', icono: '📈', permiso: 'tickets:leer_todos', grupo: 'soporte' },

  { etiqueta: 'Empresas', href: '/app/empresas', icono: '🏢', permiso: 'empresas:leer', grupo: 'comercial', contadorKey: 'empresasTotal', contadorTitulo: '{n} empresas' },
  { etiqueta: 'Contactos', href: '/app/contactos', icono: '👥', permiso: 'contactos:leer', grupo: 'comercial', contadorKey: 'contactosTotal', contadorTitulo: '{n} contactos' },
  { etiqueta: 'Cotizaciones', href: '/app/cotizaciones', icono: '📄', permiso: 'cotizaciones:leer', grupo: 'comercial', contadorKey: 'cotizacionesBorrador' },
  { etiqueta: 'Embudo de ventas', href: '/app/ventas', icono: '💼', permiso: 'cotizaciones:leer', grupo: 'comercial' },
  { etiqueta: 'Tareas', href: '/app/tareas', icono: '✅', permiso: 'seguimiento:leer', grupo: 'comercial' },

  { etiqueta: 'Usuarios', href: '/app/usuarios', icono: '🔑', permiso: 'usuarios:gestionar', grupo: 'admin' },
  { etiqueta: 'Solicitudes de acceso', href: '/app/solicitudes-acceso', icono: '📨', permiso: 'usuarios:gestionar', grupo: 'admin', contadorKey: 'solicitudesAccesoPendientes' },
  { etiqueta: 'Configuración', href: '/app/configuracion', icono: '⚙️', permiso: 'configuracion:catalogos', grupo: 'admin',
    hijos: [
      { etiqueta: 'Tickets', href: '/app/configuracion/tickets', icono: '🎫', permiso: 'configuracion:catalogos' },
      { etiqueta: 'Cotizaciones', href: '/app/configuracion/cotizaciones', icono: '💰', permiso: 'configuracion:catalogos' },
      { etiqueta: 'Calculadora', href: '/app/configuracion/calculadora', icono: '🧮', permiso: 'configuracion:catalogos' },
      { etiqueta: 'Apariencia', href: '/app/configuracion/apariencia', icono: '🎨', permiso: 'configuracion:catalogos' },
      { etiqueta: 'Resumen diario', href: '/app/configuracion/resumen', icono: '📰', permiso: 'configuracion:catalogos' },
      { etiqueta: 'Correo entrante', href: '/app/configuracion/correo-entrante', icono: '📥', permiso: 'configuracion:integraciones' },
      { etiqueta: 'Integraciones', href: '/app/configuracion/integraciones', icono: '🔌', permiso: 'configuracion:integraciones' },
      { etiqueta: 'Backup', href: '/app/configuracion/backup', icono: '💾', permiso: 'configuracion:integraciones' },
      { etiqueta: 'Excel unificado', href: '/app/configuracion/excel', icono: '📊', permiso: 'configuracion:integraciones' },
    ] },
  { etiqueta: 'Bitácora', href: '/app/bitacora', icono: '📓', permiso: 'bitacora:leer', grupo: 'admin' },
  { etiqueta: 'Papelera', href: '/app/papelera', icono: '🗑️', permiso: 'papelera:gestionar', grupo: 'admin' },
];

/** Navegación del portal de clientes (`/portal`). */
export const NAV_PORTAL: readonly NavItem[] = [
  { etiqueta: 'Mis tickets', href: '/portal/tickets', icono: '🎫', permiso: 'portal:tickets', grupo: 'principal' },
  { etiqueta: 'Mi perfil', href: '/portal/perfil', icono: '👤', permiso: 'portal:perfil', grupo: 'principal' },
];

/** Filtra la navegación al conjunto que el usuario puede ver (lista plana). */
export function construirNav(user: SessionUser): NavItem[] {
  const fuente = user.esCliente ? NAV_PORTAL : NAV_BACKOFFICE;
  return fuente
    .filter((item) => user.permisos.includes(item.permiso) && (!item.soloConNotas || user.usarNotas))
    .map((item) =>
      item.hijos ? { ...item, hijos: item.hijos.filter((h) => user.permisos.includes(h.permiso)) } : item,
    );
}

/**
 * La navegación agrupada por sección, saltando las secciones que quedarían vacías.
 * Así un usuario `soporte` solo ve "Principal" + "Soporte" y uno `ventas` ve "Comercial".
 */
export function construirNavSecciones(user: SessionUser): NavSeccion[] {
  const items = construirNav(user);
  return ORDEN_GRUPOS.map((grupo) => ({
    grupo,
    etiqueta: NAV_GRUPO_ETIQUETA[grupo],
    items: items.filter((i) => i.grupo === grupo),
  })).filter((s) => s.items.length > 0);
}

/** `contadorKey`s presentes en unas secciones ya filtradas por permiso — para no calcular
 * conteos que el usuario no va a ver. */
export function contadoresNecesarios(secciones: NavSeccion[]): ContadorNavKey[] {
  const claves = new Set<ContadorNavKey>();
  for (const s of secciones)
    for (const i of s.items) {
      if (i.contadorKey) claves.add(i.contadorKey);
      if (i.contadorTotalKey) claves.add(i.contadorTotalKey);
    }
  return [...claves];
}

/** Devuelve secciones nuevas con `contador` lleno en cada item que tenga `contadorKey` — nunca
 * muta los `NavItem` del catálogo estático (`NAV_BACKOFFICE`/`NAV_PORTAL`), que son compartidos
 * entre todas las requests. */
export function conContadores(secciones: NavSeccion[], contadores: ContadoresNav): NavSeccion[] {
  return secciones.map((s) => ({
    ...s,
    items: s.items.map((i) =>
      i.contadorKey || i.contadorTotalKey
        ? {
            ...i,
            contador: i.contadorKey ? contadores[i.contadorKey] : undefined,
            contadorTotal: i.contadorTotalKey ? contadores[i.contadorTotalKey] : undefined,
          }
        : i,
    ),
  }));
}
