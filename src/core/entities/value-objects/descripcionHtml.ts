/**
 * Saneador de HTML para la descripción enriquecida de un ticket (editor con imágenes inline,
 * ver `tickets/form.njk` + `data-editor-html` en `app.js`). Lista blanca estricta — nunca lista
 * negra — implementada sin dependencias (ni `DOMParser` ni una librería de sanitizado: el
 * runtime de Cloudflare Workers no trae DOM, y cualquier librería con dependencias de Node puede
 * tumbar el Worker completo al cargar, como ya pasó con `exceljs`/`multer`). El mismo criterio
 * que `FflateExcelIO`: parseo manual, portátil a Node y Workers por igual.
 *
 * Garantía: el HTML de salida solo contiene las etiquetas y atributos de las listas de abajo;
 * todo lo demás se descarta (las etiquetas de contenido peligroso, su CONTENIDO también se
 * descarta — nunca se "desenvuelven" como texto). El texto se decodifica y se vuelve a escapar
 * siempre (nunca se copia tal cual), para no heredar ninguna ambigüedad del HTML de entrada.
 */

const TAG_RE =
  /<\/?([a-zA-Z][a-zA-Z0-9]*)((?:\s+[a-zA-Z_:][-a-zA-Z0-9_:.]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
const ATTR_RE = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/** Etiquetas cuyo CONTENIDO se descarta por completo (nunca se muestra como texto). */
const TAGS_CONTENIDO_PELIGROSO = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'noscript',
  'template',
]);

/** Etiquetas permitidas en la descripción de un ticket. */
const TAGS_PERMITIDAS = new Set(['b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'br', 'div', 'p', 'span', 'img']);
const AUTOCIERRE = new Set(['br', 'img']);

/** Una declaración CSS `propiedad: valor` segura — sin `url()`, `expression()`, ni nada dinámico. */
const ESTILO_DECLARACION_RE =
  /^(max-width|max-height|width|height|float|clear|margin|margin-top|margin-bottom|margin-left|margin-right|display|border-radius|text-align|font-size)\s*:\s*[a-zA-Z0-9%.\- ]{1,40}$/;

/** Quita del valor de `style` cualquier declaración que no esté en la lista blanca. */
function limpiarEstilo(valor: string): string | null {
  const declaraciones = valor
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean)
    .filter((d) => ESTILO_DECLARACION_RE.test(d));
  return declaraciones.length ? declaraciones.slice(0, 10).join('; ') : null;
}

/** `data-adj-id` referencia un adjunto propio del ticket — solo un id alfanumérico simple. */
function limpiarAdjId(valor: string): string | null {
  return /^[A-Za-z0-9_-]{1,64}$/.test(valor) ? valor : null;
}

/** El texto alternativo de una imagen — se acota nada más, no hay nada peligroso que validar. */
function limpiarAlt(valor: string): string | null {
  return valor.slice(0, 200);
}

type ValidadorAtributo = (valor: string) => string | null;
const ATRIBUTOS_PERMITIDOS: Record<string, Record<string, ValidadorAtributo>> = {
  img: { 'data-adj-id': limpiarAdjId, alt: limpiarAlt, style: limpiarEstilo },
  div: { style: limpiarEstilo },
  span: { style: limpiarEstilo },
  p: { style: limpiarEstilo },
};

/** Decodifica las entidades que un navegador real emite al serializar texto (`&amp; &lt; …`). */
function decodificarEntidadesBasicas(s: string): string {
  return s
    // El editor del navegador mete «&nbsp;» al escribir dos espacios o un espacio al final; antes
    // se guardaba como texto («&amp;nbsp;») y salía «2&nbsp;» en el correo y el detalle.
    .replace(/&(?:amp;)?nbsp;/gi, '\u00a0')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, '&');
}

/** Escapa texto plano para insertarlo de vuelta como contenido de un elemento. */
function escaparTexto(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Escapa un valor para insertarlo de vuelta dentro de `atributo="…"`. */
function escaparAtributo(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Parsea y valida los atributos crudos de una etiqueta contra su lista blanca; arma el `" a=\"b\""` final. */
function parsearAtributos(nombreTag: string, crudo: string): string {
  const permitidos = ATRIBUTOS_PERMITIDOS[nombreTag];
  if (!permitidos || !crudo.trim()) return '';
  let salida = '';
  let m: RegExpExecArray | null;
  ATTR_RE.lastIndex = 0;
  while ((m = ATTR_RE.exec(crudo))) {
    const nombre = m[1]!.toLowerCase();
    const validador = permitidos[nombre];
    if (!validador) continue;
    const crudoValor = m[2] ?? m[3] ?? m[4] ?? '';
    const limpio = validador(decodificarEntidadesBasicas(crudoValor));
    if (limpio === null) continue;
    salida += ` ${nombre}="${escaparAtributo(limpio)}"`;
  }
  return salida;
}

/**
 * Sanea HTML de entrada (del editor de descripción de tickets) a una lista blanca estricta de
 * etiquetas/atributos. Idempotente: sanear un HTML ya saneado da el mismo resultado.
 */
export function sanitizarDescripcionHtml(html: string): string {
  if (!html) return '';
  let salida = '';
  let cursor = 0;
  let tagPeligrosa: string | null = null;
  let profundidadPeligrosa = 0;
  const abiertas: string[] = [];

  TAG_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TAG_RE.exec(html))) {
    const textoPrevio = html.slice(cursor, m.index);
    cursor = TAG_RE.lastIndex;
    const esCierre = m[0][1] === '/';
    const nombre = m[1]!.toLowerCase();
    const atributosCrudos = m[2] ?? '';
    const autocierre = m[3] === '/' || AUTOCIERRE.has(nombre);

    if (tagPeligrosa) {
      if (esCierre && nombre === tagPeligrosa) {
        profundidadPeligrosa--;
        if (profundidadPeligrosa <= 0) tagPeligrosa = null;
      } else if (!esCierre && nombre === tagPeligrosa && !autocierre) {
        profundidadPeligrosa++;
      }
      continue;
    }

    salida += escaparTexto(decodificarEntidadesBasicas(textoPrevio));

    if (esCierre) {
      if (TAGS_PERMITIDAS.has(nombre)) {
        const idx = abiertas.lastIndexOf(nombre);
        if (idx !== -1) {
          while (abiertas.length > idx) salida += `</${abiertas.pop()}>`;
        }
      }
      continue;
    }

    if (TAGS_CONTENIDO_PELIGROSO.has(nombre)) {
      if (!autocierre) {
        tagPeligrosa = nombre;
        profundidadPeligrosa = 1;
      }
      continue;
    }

    if (!TAGS_PERMITIDAS.has(nombre)) continue;

    salida += `<${nombre}${parsearAtributos(nombre, atributosCrudos)}>`;
    if (!autocierre) abiertas.push(nombre);
  }

  salida += escaparTexto(decodificarEntidadesBasicas(html.slice(cursor)));
  while (abiertas.length) salida += `</${abiertas.pop()}>`;
  return salida;
}

/** Texto plano de una descripción HTML — para validar longitud y para vistas sin HTML (búsqueda, Excel). */
export function descripcionATextoPlano(html: string): string {
  if (!html) return '';
  const sinTags = html.replace(/<[^>]*>/g, ' ');
  return decodificarEntidadesBasicas(sinTags).replace(/\s+/g, ' ').trim();
}

/** Renglón donde empieza la despedida/firma de quien escribió el ticket. */
const INICIO_FIRMA_RE = /^(saludos|atentamente|cordialmente|quedo (a sus [oó]rdenes|al pendiente)|sin m[aá]s por el momento)\b/i;
/** Renglones de contacto que quedan al final de una firma (aunque no empiece con «Saludos»). */
const RENGLON_CONTACTO_RE = /^(cid|cel|cel\.|celular|tel|tel\.|tel[eé]fono|whats ?app|soporte contpaqi|soporte t[eé]cnico)\b/i;

/**
 * Descripción en texto plano, con los renglones separados por « | » y sin la firma — para el
 * Excel de tickets.
 * La firma se corta desde la despedida («Saludos, favor de confirmar…») y también se quitan los
 * renglones de contacto que queden al final (CID, Cel., «Soporte ContPAQi»…).
 */
export function descripcionSinFirma(html: string): string {
  if (!html) return '';
  const conSaltos = html
    .replace(/<img\b[^>]*>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|div|li|ul|ol|h[1-6]|hr|tr)\b[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ');
  // Lo migrado del CRM viejo a veces trae las entidades escapadas dos veces («&amp;nbsp;»).
  const renglones = decodificarEntidadesBasicas(decodificarEntidadesBasicas(conSaltos).replace(/&nbsp;/g, ' '))
    .replace(/&nbsp;/g, ' ')
    .split('\n')
    .map((r) => r.replace(/[ \t\u00a0]+/g, ' ').trim())
    .filter(Boolean);
  const corte = renglones.findIndex((r, i) => i > 0 && INICIO_FIRMA_RE.test(r));
  const cuerpo = corte === -1 ? renglones : renglones.slice(0, corte);
  while (cuerpo.length > 1 && RENGLON_CONTACTO_RE.test(cuerpo[cuerpo.length - 1]!)) cuerpo.pop();
  // En un solo renglón: Excel no muestra los saltos si la celda no ajusta el texto y quedaban
  // las palabras pegadas («13/11/2026NOMINAS»).
  return cuerpo.join(' | ');
}

const TIENE_ETIQUETAS_RE = /<\/?(p|br|div|span|b|strong|i|em|u|ul|ol|li|img|font|a|h[1-6])\b[^>]*>/i;

/**
 * Firma/encabezado del usuario como HTML seguro. Se guardan como HTML (editor con formato,
 * como en el CRM viejo); una firma antigua de solo texto conserva sus saltos de línea.
 */
export function textoOHtmlASeguro(valor: string | null | undefined): string {
  const v = (valor ?? '').trim();
  if (!v) return '';
  if (TIENE_ETIQUETAS_RE.test(v)) return sanitizarDescripcionHtml(v);
  return escaparTexto(v).replace(/\r?\n/g, '<br>');
}
