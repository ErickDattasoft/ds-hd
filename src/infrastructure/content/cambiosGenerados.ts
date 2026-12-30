// Generado automáticamente por `npm run docs:cambios` (historial de git) — no editar a mano.
import type { CambioCRM } from './cambiosTipos.js';

/** Cambios del CRM desde que entró a producción, del más reciente al más viejo. */
export const CAMBIOS_CRM: CambioCRM[] = [
  {
    "fecha": "2026-12-29",
    "tipo": "mejora",
    "area": "firestore",
    "texto": "el CRM gasta muchas menos lecturas de la cuota diaria gratuita de Firebase, para que no se vuelva a quedar sin acceso — cada vez que el servidor arranca (p. ej. tras publicar un cambio) usa una copia comprimida en vez de releer todos los tickets, empresas y contactos; estos ya no se releen completos cada 10 minutos, y el Dashboard ya no relee todas las versiones en cada visita"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "arreglo",
    "area": "papelera",
    "texto": "las tres tablas quedan alineadas (mismas columnas de fecha y botones, en la orilla derecha) y los botones de abajo ya no salen pegados a la tabla"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "arreglo",
    "area": "nav",
    "texto": "el menú de la izquierda ya no se baja solo al entrar a un apartado (Configuración se abría en todas las pantallas) y se queda donde lo dejaste al cambiar de página"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "en la lista, prioridad y SLA van juntos en la última columna y solo se ven al marcar «mostrar prioridad y SLA»; al ensanchar columnas, la barra horizontal queda siempre a la vista"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "la columna SLA ya no sale cortada en la lista; con columnas ajustadas a mano, la tabla aprovecha el espacio que sobra para que quepa completa"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "nuevo",
    "area": "dashboard",
    "texto": "«👤 Mis tickets» sale hasta arriba, con los tickets que tienes asignados (los más nuevos primero), su empresa, su fecha programada 📅 y si ya están vencidos"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "arreglo",
    "area": "ui",
    "texto": "al ensanchar columnas, la tabla se recorre dentro de su recuadro con los títulos fijos; ya no se mueve la página completa ni el menú de la izquierda (en todas las listas)"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "la casilla «mostrar SLA» de la lista vuelve a esconder y mostrar la columna, y el SLA de un ticket programado sale corto («📅 Programado 4 ene») sin cortarse"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "nuevo",
    "area": "notas",
    "texto": "las notas «👤 Personal» también se ven en el recuadro del Dashboard, al final, sin botón 🎫 Ticket y sin contar como «por pasar a ticket» (las 🙈 ocultas siguen sin salir)"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "el SLA de un ticket con fecha programada empieza a contar desde esa fecha y hora (mientras llega dice «📅 Programado 4 ene» y no sale vencido); sin fecha, cuenta desde que se creó"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "botón «📌 Mandar aviso al agente» en el ticket (le manda solo a él el correo con los botones de calendario, aunque seas tú mismo); el calendario usa siempre la fecha y hora del ticket, aunque ya hayan pasado"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "nuevo",
    "area": "notas",
    "texto": "casilla «👤 Personal» en Mis notas para las que no van a ser ticket («Seleccionar todas» no las toma y no salen en el Dashboard); botones «📅 Agregar a Google Calendar» y «📅 Outlook / Apple» dentro del ticket"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "a quien le asignan un ticket le llega su propio correo «📌 Te asignaron un ticket», con quién se lo asignó y botones para abrirlo y agregarlo a Google Calendar u Outlook / Apple (ya no va en copia del correo del cliente); la fecha y hora para atenderlo quedan a la vista junto a «Asignado a»"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "nuevo",
    "area": "empresas",
    "texto": "botón 🗑️ junto a cada contacto en la ficha de la empresa para mandarlo a la papelera; avisa si es el contacto principal"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "arreglo",
    "area": "ui",
    "texto": "las casillas de teléfono y de enlaces ya se ven como las demás en oscuro (salían grises)"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "arreglo",
    "area": "cotizaciones",
    "texto": "quien no tiene permiso de editar empresas ya no les cambia el RFC al cotizar (el RFC que escribe se queda solo en la cotización)"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "nuevo",
    "area": "notas",
    "texto": "pasar varias notas a ticket a la vez desde Mis notas (casilla ☑ en cada nota, «Seleccionar todas» y «🎫 Pasar a ticket»); en Captura rápida, «✕ Descartar» quita un renglón y «✕ Cancelar todo» sale sin crear tickets, sin borrar las notas"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "los avisos y preguntas del CRM salen al centro de la pantalla (ya no los del navegador, arriba); la Captura rápida pone el contacto principal de la empresa y el grupo Soporte; ✏️ Editar resalta como botón en los tickets EN REVISIÓN y las casillas y botones se ven mejor en oscuro"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "arreglo",
    "area": "notas",
    "texto": "el conector de Sticky Notes se descarga como .zip (Instalar.cmd + conector.ps1) porque Windows Defender marcaba el .cmd anterior como virus y no dejaba ejecutarlo; se extrae y se da doble clic a Instalar.cmd"
  },
  {
    "fecha": "2026-12-29",
    "tipo": "arreglo",
    "area": "notas",
    "texto": "las notas recientes de Sticky Notes ya no se van solas a la papelera (el conector ahora manda también el archivo -wal, donde Sticky guarda lo más reciente); las que se fueron por error regresan solas en la siguiente sincronización y las copias repetidas en la papelera se ven una sola vez"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "nuevo",
    "area": "notas",
    "texto": "botón «🗑️ Vaciar papelera» en Mis notas; las notas muestran su fecha y hora de creación en formato de 12 horas (p. ej. 22/12/2026 3:16 p.m.), también en el Dashboard"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "nuevo",
    "area": "dashboard",
    "texto": "el recuadro «Mis notas» ya no desaparece con «✕ Hoy no»: «▴ Esconder» lo deja como una sola línea y «▾ Mostrar notas» las regresa cuando quieras (se queda como lo dejaste)"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "nuevo",
    "area": "notas",
    "texto": "«Traer de Sticky» muestra barra de avance con los segundos y al terminar avisa al centro si llegaron las notas (✅ con el resumen) o si falló (❌ con el motivo)"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "arreglo",
    "area": "notas",
    "texto": "«Traer de Sticky» abre el conector directo en la ventana (Brave y Chrome bloqueaban sin avisar el enlace desde el marco invisible y la página se quedaba en «Esperando a tu PC…»)"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "nuevo",
    "area": "dashboard",
    "texto": "en el recuadro «Mis notas» del Dashboard, un clic en cualquier parte abre Mis notas (sobre una nota abre esa nota); los botones siguen igual"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "arreglo",
    "area": "notas",
    "texto": "«Traer de Sticky» espera hasta 90 s, no cancela la pregunta «¿Abrir?» del navegador, avisa errores del conector y, si no llega nada, explica en ventana al centro cuándo mandó la PC por última vez y cómo ver la bitácora"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "nuevo",
    "area": "notas",
    "texto": "botón 🙈 para ocultar notas personales (salen tapadas y no aparecen en el Dashboard) y botón 🔄 Traer de Sticky para que el conector mande las notas en el momento"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "arreglo",
    "area": "notas",
    "texto": "el texto de ayuda de Mis notas ya no se ve siempre; queda escondido en el botón ❔ junto a «＋ Nota»"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "arreglo",
    "area": "notas",
    "texto": "el conector de Sticky Notes solo toma la base que Sticky Notes usa hoy (no las copias viejas de la carpeta) y manda a la papelera las notas que ya no están allá"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "arreglo",
    "area": "notas",
    "texto": "el conector de Sticky Notes se baja como .cmd y se instala con doble clic (Windows bloqueaba el .ps1 y la ventana se cerraba sola); ya no dice «conectado» hasta que la PC mande notas y el botón de descarga ya no se queda girando"
  },
  {
    "fecha": "2026-12-22",
    "tipo": "nuevo",
    "area": "notas",
    "texto": "Mis notas solo para quien lo prende en Mi perfil; recuadro de pendientes en el Dashboard; traer notas de Sticky Notes con conector automático para Windows o importando el archivo"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "en el ticket, el botón ✏️ Editar y los demás quedan siempre en el mismo lugar (abajo del título, a la izquierda), sin importar lo largo del asunto"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "abrir un ticket con adjuntos pesados ya no tumba el Worker (Error 1102): la lista de adjuntos ya no baja el contenido de cada archivo y las imágenes de la descripción se cargan aparte por URL"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "arreglo",
    "area": "empresas",
    "texto": "ya se puede renombrar una empresa aunque exista una archivada (papelera o unida con otra) con ese nombre; los tickets se ligan a la activa"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "empresas",
    "texto": "al editar una empresa puedes corregir nombre, correo y teléfonos del contacto principal y alternativo, o dar de alta uno nuevo con «➕ Nuevo contacto…»"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "en el ticket, la barra verde del contacto se abre con un clic en cualquier parte (no solo en «Cambiar»), y el botón ahora dice «Cambiar contacto»"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "ui",
    "texto": "las confirmaciones («¿Guardar y mandar el correo?», «¿Enviar a la papelera?»…) salen en una ventana al centro de la pantalla en vez del aviso del navegador de arriba"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "arreglo",
    "area": "ui",
    "texto": "en las tablas solo la flechita ⇅ junto al título ordena la columna (antes cualquier clic en el encabezado cambiaba el orden sin querer)"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "en el menú ⋯ del listado, «✅ Revisado (enviar correo)», «✅ Revisado (sin correo)» y «📝 Poner EN REVISIÓN»"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "«♻️ Eliminar y reusar folio» también en el menú ⋯ del último ticket del listado; los «Ticket eliminado por administrador» ya no ofrecen Editar ni Papelera"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "«♻️ Eliminar y reusar folio» en el último ticket creado (administrador/supervisor): lo borra por completo y el siguiente ticket nuevo vuelve a usar ese folio"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "en ✏️ Editar de un ticket EN REVISIÓN hay «💾 Guardar y enviar correo», «💾 Guardar sin correo» (guardan y aceptan la revisión) y «💾 Solo guardar»"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "ui",
    "texto": "la pestaña muestra el número de tickets abiertos (se actualiza solo), el nombre queda «DATTASOFT» con logo más grande en el menú, y en el listado de Tickets los botones Ver/Editar/Papelera se juntan en un menú ⋯"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "el listado de Tickets cabe completo en pantallas de laptop (1366–1440 px) y los botones 👁 ✏️ 🗑️ siempre se ven, aunque la pantalla sea angosta"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "tickets 🆕 «Sin empresa creada» para clientes nuevos (sin correo al cliente, filtro propio y se ligan solos al dar de alta la empresa) y la Captura rápida crea los tickets 📝 EN REVISIÓN sin correo, con «Aceptar y enviar correo» o «Aceptar sin correo» en el ticket"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "en la Captura rápida puedes escribir una empresa que aún no existe y queda «🆕 Sin empresa creada» (con botón ➕ Crear empresa en el ticket); «Ver / editar descripción» más visible y la columna ✉️ ya cabe en pantalla"
  },
  {
    "fecha": "2026-12-21",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "la Captura rápida reconoce al distribuidor (ALFONSO, TONY…) en el encabezado de la nota, también entre paréntesis, y lo guarda en el ticket; columna Distribuidor para corregirlo"
  },
  {
    "fecha": "2026-12-16",
    "tipo": "mejora",
    "area": "versiones",
    "texto": "revisar CONTPAQi cada 3 horas ya no gasta lecturas de más — el cron ya no lee todas las versiones cada hora solo para el log, y el aviso del menú solo se recalcula cuando CONTPAQi publica algo nuevo"
  },
  {
    "fecha": "2026-12-16",
    "tipo": "arreglo",
    "area": "versiones",
    "texto": "la página de descargas de CONTPAQi se revisa cada 3 horas en vez de una vez al día (Contabilidad y Bancos 20.1.0 salió hoy después de la lectura y no avisó)"
  },
  {
    "fecha": "2026-12-16",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "el correo del ticket ahora trae los archivos adjuntos (PDF, imágenes, XML) y no solo su nombre; si no caben o el correo los rechaza, el aviso sale igual sin ellos"
  },
  {
    "fecha": "2026-12-16",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "el ticket nuevo sale asignado a quien inició sesión (si es agente); el agente ★ de Configuración solo queda de respaldo"
  },
  {
    "fecha": "2026-12-16",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "el correo del ticket trae «Solicitado por» y «Canalizado a»; la descripción ya no muestra «&nbsp;» como texto (también en tickets ya guardados)"
  },
  {
    "fecha": "2026-12-09",
    "tipo": "nuevo",
    "area": "",
    "texto": "respaldo completo — el ZIP trae todos los archivos de los tickets (imágenes, PDF, XML, Excel) y las imágenes de Mis notas (antes no se podían bajar), el JSON trae el estado de versiones CONTPAQi y las solicitudes pendientes, y al restaurar el folio de cotizaciones sigue donde iba; «📝 Bitácora de cambios» en Acerca de, por mes y día, que se llena sola con cada actualización; manual al día (búsqueda, Excel, Volver, colores, respaldo)"
  },
  {
    "fecha": "2026-12-09",
    "tipo": "nuevo",
    "area": "",
    "texto": "«← Volver» a la izquierda del título en todas las páginas de detalle (empresas, contactos, cotizaciones, eventos, versiones…); regresa a la página anterior con sus filtros usando el historial de la pestaña (salta la misma página y sus subpáginas), y los «Volver a…» que había a la derecha se pasan a la izquierda"
  },
  {
    "fecha": "2026-12-09",
    "tipo": "nuevo",
    "area": "",
    "texto": "el color de cada sección también en el menú (apartado activo con su color y barra; tinte al pasar el mouse) y en el título de la página (barra de color a la izquierda)"
  },
  {
    "fecha": "2026-12-09",
    "tipo": "nuevo",
    "area": "",
    "texto": "barra de búsqueda de cada sección con su color (Tickets morado, Empresas azul, Contactos verde, Cotizaciones ámbar…) y lupa; Excel de tickets: descripción con renglones separados por « | » y sin «&nbsp;» doble del CRM viejo"
  },
  {
    "fecha": "2026-12-09",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "«← Volver» del ticket a la izquierda del título y regresa a la página de donde se entró (lista con filtros, tablero, empresa…); buscar «tere cazola mid» encuentra «TERE CAZOLA - MID» (por palabras, sin signos ni acentos); al filtrar mientras se escribe ya no se pierde el cursor, el texto ni la posición de la página"
  },
  {
    "fecha": "2026-12-09",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "el Excel de tickets trae al final la columna «Descripción» en texto, sin la firma (desde «Saludos…» y renglones de CID/Cel./Soporte ContPAQi), y las columnas salen con su ancho"
  },
  {
    "fecha": "2026-12-09",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "«Exportar Excel» ya descarga el archivo en vez de pintarlo como texto en la página (el hx-boost del formulario ignoraba el hx-boost=\"false\" del botón)"
  },
  {
    "fecha": "2026-11-27",
    "tipo": "arreglo",
    "area": "eventos",
    "texto": "editar el evento (✏️ Editar → Guardar) ya no borra la «⚙️ Configuración de envío» (🔔 Avisar de cada registro a, correo y WhatsApp de envío), la lista «Mandar el link a una lista» ni la marca de ejemplo"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "«⚙️ Configuración de envío» con 👤 Nombre de contacto (firma de los correos) y muestra a qué correo llegan las respuestas (si «Correo de envío» va vacío, el remitente del CRM)"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "arreglo",
    "area": "eventos",
    "texto": "el correo de confirmación ya no dice «escríbenos por WhatsApp:» sin número — si el evento no tiene WhatsApp de contacto usa el de «📤 Se envía desde», y si tampoco hay, quita ese renglón (igual con lugar, liga y firma vacíos)"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "nuevo",
    "area": "dashboard",
    "texto": "tarjetas con más resumen — Próximos eventos con días que faltan, lugar, 👥 cuántos van (invitaciones + «Sí» del link, guardado 10 min), ✅/⏳/❌, 👁 abiertas y registros por link; leyendas de estado/prioridad/cotizaciones abren la lista filtrada; «más de 5 días» con total y estado; «Respuestas sin leer» distingue 💬 cliente y 🔒 compañero"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "si en «🔒 Notas internas» se escribe solo un folio de factura («SER 4122»), también pregunta «¿Es el folio de la factura?» con «🧾 Guardarlo como folio» (lo pone en el recuadro Factura) o «🔒 Dejarlo como nota interna»"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "mejora",
    "area": "firestore",
    "texto": "«Versiones nuevas» del menú lee las versiones como mucho una vez al día; si CONTPAQi se revisó de nuevo (1 lectura de configuración) se recuenta al momento, y al guardar una versión también"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "mejora",
    "area": "firestore",
    "texto": "el contador «Versiones nuevas» del menú se guarda 30 min (leía toda la colección de versiones, ~150 lecturas, cada 2 min en cada instancia); al guardar una versión se sigue refrescando al momento"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "nuevo",
    "area": "menú",
    "texto": "los dos globos de Tickets siempre visibles y con su color — 💬 verde y 🔒 amarillo, aunque estén en 0"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "nuevo",
    "area": "menú",
    "texto": "globos de Tickets con color — 💬 verde (chat con el cliente) y 🔒 amarillo (notas internas), como sus recuadros; las notas de compañeros solo suben el 🔒, sin aviso emergente ni del navegador"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "mejora",
    "area": "firestore",
    "texto": "las consultas automáticas (chat del ticket cada 20 s, campana 🔔 en JSON y Ctrl+K por htmx) ya no arman el menú: recalculaban sus contadores (~150 lecturas cada 2 min por pestaña abierta) y eran lo que más gastaba hoy"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "📝 «Nota al cliente» en el recuadro 🧾 Factura (debajo del folio): se guarda sin correo, sale al imprimir y en el recuadro, y va en el correo al cliente si se marca «Mandárselo al cliente» (también sin folio)"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "nuevo",
    "area": "menú",
    "texto": "junto a Tickets, 💬 = respuestas de clientes y 🔒 = mensajes de compañeros (notas internas) sin leer, con clic a /app/tickets/respuestas; se quita el número de tickets sin cerrar (ya está en las tarjetas de la lista); la campana 🔔 sigue sumando ambos y los dos globos se actualizan solos"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "pegar una captura en la Descripción ya no la guarda también como adjunto «image.png» (salía repetida); al imprimir se ocultan esas copias de tickets anteriores, papel blanco y logo más grande (hasta 80 px de alto) para que se lea"
  },
  {
    "fecha": "2026-11-26",
    "tipo": "arreglo",
    "area": "imprimir",
    "texto": "hoja impresa siempre en tema claro (ticket, cotización, reporte de versiones) aunque se use el oscuro; la imagen pegada en la descripción y adjuntada aparte ya no se repite en Adjuntos (mismo tipo y tamaño ±2 bytes)"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "👥 aviso de compañeros — si alguien del equipo escribe (respuesta o nota interna) en un ticket asignado a otra persona, a ella le llega en su 🔔/💬 («👥 de Gaby · 🔒 nota interna»); se quita al abrir el ticket; abrir un ticket sin avisos sigue sin costar lecturas"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "mejora",
    "area": "firestore",
    "texto": "la copia de tickets se actualiza POR PARTES — cada escritura deja `cacheMod` y, al cambiar el sello, cada instancia lee solo los tickets que cambiaron (antes releía los ~1,130 completos por cada guardado y en cada instancia del Worker: agotaba la cuota en minutos); recarga completa solo al borrar o cada 6 h; un solo sello por petición para todas las colecciones. + impresión del ticket reorganizada (cabecera compacta, imágenes de alto limitado sin partirse, cada imagen una vez, Seguimiento vs 🔒 Notas internas opcionales, adjuntos en miniatura)"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "si en «💬 Respuesta al cliente» se escribe solo un folio de factura («SER 4120», «MID 1574 - SER 4115»), antes de enviar pregunta «¿Es el folio de la factura?» con «🧾 Guardarlo como folio» (lo pone en el recuadro Factura, sin correo) o «Enviarlo de todos modos»"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "«🔄 Estado del ticket» muestra seleccionado el estado actual («Resuelto (actual)») en vez del primero de los demás; si se envía sin cambiarlo solo guarda el motivo como nota interna, sin error ni diálogo de cobro"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "«Cambiar estado» del panel ahora dice «🔄 Estado del ticket — hoy: …», la caja «Motivo del cambio (opcional, queda como nota interna)» y el botón «🔄 Cambiar estado del ticket», para no confundirlo con el estado de la factura"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "recuadro «🧾 Factura» junto a «💬 Respuesta al cliente» y «🔒 Notas internas» (folio grande, estado y guardar; sale del panel derecho) y el folio en todos los correos del ticket (nuevo/reenvío, respuestas, avances, cierre) y en la hoja para imprimir"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "🧾 folio de factura en el recuadro Facturación (se guarda sin mandar correo; se ve en el ticket, la lista, el Excel y el portal); «✉️ Mandárselo al cliente» manda un solo correo corto al cliente sin copias; va en el correo de cierre y en el aviso [FACTURADO]; el diálogo «¿lo cierras también?» ya no sale si solo cambia el folio"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "la copia al agente asignado (o a quien cierra/contesta) respeta sus casillas de «¿Quién recibe qué avisos?» — con ✔️ Cerrado desmarcado ya no le llega el correo de cierre; si no está en la tabla, la recibe como siempre"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "los folios vuelven a funcionar como siempre (se quita la liberación de folio al borrar de la papelera: el marcador «Ticket eliminado por administrador» lo conserva) y, como seguro, un ticket nuevo se salta cualquier folio ya ocupado — el contador había regresado a 1128 con el marcador #1129 en la lista y el siguiente se habría repetido"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "config",
    "texto": "fila «👤 CLIENTE» en ¿Quién recibe qué avisos? — se le pueden apagar los correos automáticos de 🆕 ticket nuevo, 📈 avances y ✔️ cerrado (con encuesta); las respuestas del recuadro verde siempre le llegan; sin guardar, todo igual que antes"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "config",
    "texto": "«📈 Avances» separado de «💬 Respuestas» en ¿Quién recibe qué avisos? (sin elegir sigue a Respuestas) + fix: los contadores del menú y la 🔔 ya salen también en la página que se muestra después de guardar (p. ej. Configuración)"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "🔔 respuestas sin leer POR PERSONA — al abrir el ticket baja a cero solo para quien lo abrió (los demás lo siguen viendo, con «👁 Leído por»); contestarle al cliente lo quita para todos; el 💬 del menú muestra ese mismo número y lleva a la campana; avisos de más de 15 días se borran solos; manual actualizado"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "config",
    "texto": "«🔔 ¿Quién recibe qué avisos?» por persona con 🆕 Ticket nuevo y 💬 Respuestas y avances además de ✔️ Cerrado y 💲 Facturado (p. ej. facturas solo 💲); sin guardar sigue igual que antes y una página vieja no borra las casillas nuevas; «Correos de notificación» queda como dirección de respuesta"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "columna «👥 Van» en la lista (total que van, igual que en la página del evento: invitados que confirmaron + los «Sí» del link abierto) y tablas de todos los tipos con las mismas columnas y anchos para que Fecha, Estado, Van y Cupo queden alineados"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "las notas internas salen de la conversación y van dentro de su recuadro amarillo «🔒 Notas internas» (lista con fecha, autor y ⋮ arriba de la caja para escribir); la conversación queda solo con el cliente; ambas se refrescan solas"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "se quita el recuadro «Gestión» del detalle (Solicitado por / Canalizado a se llenan al crear y se cambian con ✏️ Editar; se ven en el panel derecho) y la caja «Notas internas» del formulario; la nota interna de antes se muestra en la conversación como «🔒 Nota interna anterior» si no está ya ahí"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "",
    "texto": "🖼 imágenes en Mis notas + ticket con «💬 Respuesta al cliente» y «🔒 Notas internas» en recuadros separados"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "papelera",
    "texto": "al borrar definitivamente el ÚLTIMO ticket creado, si nunca se le escribió al cliente (sin correos ni respuestas), su folio se libera y el siguiente ticket lo vuelve a usar (contador regresa en transacción solo si nadie creó otro; sin marcador; queda en bitácora)"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "«📝 Descripción» en vez de «Conversación» también en el portal del cliente y en la hoja para imprimir"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "",
    "texto": "🔥 medidor de consumo de Firebase + 🗒️ Mis notas con 📌 fijar, ⏰ recordatorio, 🎫 nota→ticket, 🗑️ papelera con deshacer y nota rápida (Alt+N)"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "en el detalle del ticket el recuadro se llama «📝 Descripción» en vez de «💬 Conversación»"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "mejora",
    "area": "firestore",
    "texto": "la campana 🔔 de respuestas usa la copia en memoria con sello — cada consulta (cada minuto por pestaña) leía TODOS los avisos sin leer (~50 lecturas) y con dos personas se acababa la cuota diaria; ahora lee 1 (el sello) y solo cambia el sello si de verdad llega o se lee un aviso"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "⚡ Captura rápida — la descripción de cada pre-ticket lleva siempre la firma (la del agente asignado; si no tiene, la de quien captura)"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "⚡ Captura rápida — el agente por defecto es quien inició sesión (admin y supervisor también, y al llegar desde 🗒️ Mis notas); «Sin asignar» elegido a propósito se respeta y el tipo toma el predeterminado"
  },
  {
    "fecha": "2026-11-25",
    "tipo": "arreglo",
    "area": "notas",
    "texto": "guardar Mis notas en transacción (texto y color o dos pestañas ya no se pisan) + aviso claro si ya no caben (~900 KB); perf(tickets): Nuevo ticket y Captura rápida piden solo la configuración en vez de traer todos los tickets dos veces"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "nuevo",
    "area": "notas",
    "texto": "🗒️ Mis notas — borrador personal tipo Sticky Notes (tarjetas de colores, se guardan solas, buscador; solo las ve quien las escribe; todas en un documento por persona = 1 lectura) con botón «🎫 Ticket» que la manda a ⚡ Captura rápida; van en el respaldo"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "⚡ Captura rápida — pegar varias notas, revisar en tabla y crear pre-tickets (fecha de la nota, agente, estado Resuelto, correo opcional por renglón); filtro 📝 Pre-tickets y Editar los confirma"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "mejora",
    "area": "firestore",
    "texto": "copia en memoria de tickets, empresas y contactos con sello de cambios (cada clic lee 1 sello en vez de la colección completa; quien guarda pone sello nuevo para las demás instancias) — se acababa la cuota gratuita de 50 mil lecturas; Ctrl+K usa la copia y la KB se guarda 10 min; el botón 🛡️ Respaldar avisa si ya se bajó uno en las últimas 4 h"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "arreglo",
    "area": "eventos",
    "texto": "se quita del registro público la casilla «Quiero unirme al canal de WhatsApp» (todavía no existe el canal); lo ya marcado se conserva"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "a quien confirma con su link personal le llega el correo «Confirmado: …» (fecha, lugar/mapa o link del webinar, cuántos van y botón a su invitación); manual de Eventos con los avisos de registro"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "nuevo",
    "area": "empresas",
    "texto": "«👯 Contactos repetidos» en la ficha con botón «🔗 Juntar repetidos» (mismo nombre o correo; se queda el Principal, pasa tickets/cotizaciones/tareas, copia lo que falte y archiva el repetido) y unir empresas ya junta solos los contactos repetidos; la ficha ya no muestra contactos archivados; fix: en celular el encabezado de las tablas tapaba el primer renglón"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "🔔 aviso por correo al equipo cada vez que alguien se registra en el link abierto o contesta su invitación (con sus datos y el total que van); se eligen los correos en ⚙️ Configuración de envío (vacío = correo de envío o quien creó el evento)"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "nuevo",
    "area": "empresas",
    "texto": "botón «🔗 Unir con otra» en la ficha de empresa: pasa contactos, tickets, cotizaciones, tareas, seguimiento, oportunidades, cuentas del portal y avisos a la empresa buena, copia los datos que le falten y archiva la duplicada"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "arreglo",
    "area": "eventos",
    "texto": "los ejemplos en gris y los títulos del formulario cambian según el tipo (webinar, presencial, felicitación, comunicado) en vez de ser siempre de la Posada"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "nuevo",
    "area": "dashboard",
    "texto": "tarjetas «💬 Respuestas sin leer» y «👤 Mis tickets» (vencidos primero); las tarjetas del último renglón se estiran para no dejar huecos a la derecha"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "Dashboard muestra también los borradores («📝 en preparación») con su tipo, sin ejemplos ni comunicados; manual de Eventos reescrito (tipos, invitaciones con nombre, link abierto, comunicados, respaldo); prueba de respaldo con comunicado y lista del link abierto"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "página principal con tarjetas de cada tipo arriba (Webinar, Presencial, Felicitación, Comunicado → ＋ Nuevo con el tipo ya elegido) y abajo un recuadro por tipo con sus eventos"
  },
  {
    "fecha": "2026-11-24",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "nuevo tipo «📢 Comunicado»: se pega el link que pasa CONTPAQi y se manda con el mismo envío (con nombre, lista de Excel, WhatsApp, correo); el link personal marca «La abrió» y lleva directo al comunicado"
  },
  {
    "fecha": "2026-11-23",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "en «🌐 Link abierto» lista para mandar el link (Excel o una persona) con «💬 Mandar por WhatsApp uno por uno» y «✉️ Enviar por correo», palomita de enviado por persona y «📤 Se envía desde / ⚙️ Configuración de envío» a la vista en cada pestaña; mensajes de WhatsApp y correo con encabezado «Invitación de DATTASOFT»"
  },
  {
    "fecha": "2026-11-23",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "«⚙️ Configuración de envío» (WhatsApp y correo de envío) arriba de las dos pestañas, también para el link abierto; botón «✉️ Compartir por correo» del link abierto"
  },
  {
    "fecha": "2026-11-23",
    "tipo": "arreglo",
    "area": "eventos",
    "texto": "link abierto con una sola pregunta de asistencia («Asistiremos 3 / 2 / Solo yo / No podré / Aún no sé») según Personas por invitación"
  },
  {
    "fecha": "2026-11-23",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "plantilla de Excel para la lista de invitados, cargar .xlsx directo, «💬 Mandar por WhatsApp uno por uno» (marca enviada por WhatsApp) y recuadro «📤 Se envía desde» (WhatsApp de envío + correo para respuestas)"
  },
  {
    "fecha": "2026-11-21",
    "tipo": "arreglo",
    "area": "respaldo",
    "texto": "restaurar va por tandas (avance «parte X de Y») para no pasar el tope de consultas del Worker; tickets en lote, el folio ya no baja y la bitácora se anota una sola vez"
  },
  {
    "fecha": "2026-11-21",
    "tipo": "arreglo",
    "area": "respaldo",
    "texto": "la descarga daba error 500 (demasiadas consultas en el Worker); registros, pizarras y filtros se leen en una sola consulta cada uno"
  },
  {
    "fecha": "2026-11-21",
    "tipo": "nuevo",
    "area": "respaldo",
    "texto": "el backup también incluye la bitácora completa (y se restaura sin duplicar)"
  },
  {
    "fecha": "2026-11-21",
    "tipo": "nuevo",
    "area": "respaldo",
    "texto": "el backup incluye todo — eventos con invitados/links/confirmaciones, registros del link abierto, lista negra, historial de avisos de versiones, tareas, seguimiento, pizarras KB, filtros guardados y config KB/integraciones/correo entrante (sin claves)"
  },
  {
    "fecha": "2026-11-21",
    "tipo": "arreglo",
    "area": "ui",
    "texto": "enlaces y marca del login legibles en tema oscuro"
  },
  {
    "fecha": "2026-11-19",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "formulario de evento en pasos (qué es, lo básico, cómo se ve); muestra solo los campos del tipo elegido; lo raro en «Más detalles» y «Opciones avanzadas»; estados con nombres claros"
  },
  {
    "fecha": "2026-11-19",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "página del evento rediseñada como guía de pasos, más simple"
  },
  {
    "fecha": "2026-11-19",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "en borrador todo funciona para probar (mandar, links personales, confirmar, link público); solo no sale en la lista pública"
  },
  {
    "fecha": "2026-11-19",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "agregar varias empresas con casillas, cargar lista de invitados (CSV o pegar de Excel) y la invitación con nombre ya no pide el nombre"
  },
  {
    "fecha": "2026-11-19",
    "tipo": "arreglo",
    "area": "eventos",
    "texto": "el mensaje de la invitación respeta los saltos de línea; la vista previa aclara que «Juan Pérez» es un nombre de ejemplo"
  },
  {
    "fecha": "2026-11-19",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "personas por invitación y el invitado elige cuántos van en una sola pregunta"
  },
  {
    "fecha": "2026-11-19",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "al cerrar un ticket en «No facturado», preguntar «💲 ¿Ya se facturó?»"
  },
  {
    "fecha": "2026-11-19",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "al marcar Facturado o Factura mensual con el ticket abierto, preguntar «¿Lo cierras también?»"
  },
  {
    "fecha": "2026-11-19",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "avisos de cerrado y facturado por persona"
  },
  {
    "fecha": "2026-11-18",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "👁 Vista previa de la invitación (como la verá el invitado, sirve en borrador, no guarda nada) y ✉️ Enviarme una prueba (asunto [Prueba], sin agregarte a la lista)"
  },
  {
    "fecha": "2026-11-18",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "«🧪 Invitar a alguien más a los ejemplos» — agrega un correo a los 5 eventos de ejemplo y le envía cada invitación (sin duplicar)"
  },
  {
    "fecha": "2026-11-18",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "🧪 botón «Crear eventos de ejemplo» (uno por estilo, invitación a tu correo, ocultos de la lista pública) y «Borrar ejemplos»"
  },
  {
    "fecha": "2026-11-18",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "vista previa al compartir el link en redes/WhatsApp (Open Graph: título, fecha, lugar y flayer)"
  },
  {
    "fecha": "2026-11-18",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "🎨 estilo de la invitación (Corporativo, Elegante, Fiesta, Cumpleaños, Navidad): colores, letra y adorno en la invitación, la página del evento y el correo"
  },
  {
    "fecha": "2026-11-18",
    "tipo": "arreglo",
    "area": "versiones",
    "texto": "el número del menú se actualiza al guardar versiones (se olvida la caché de contadores)"
  },
  {
    "fecha": "2026-11-18",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "link público para presenciales (sin nombre, «¿Cuántos van?», textos sin «acceso») y saludo sin nombre"
  },
  {
    "fecha": "2026-11-18",
    "tipo": "nuevo",
    "area": "eventos",
    "texto": "invitaciones con link personal, pases y confirmación; tipo webinar/presencial/felicitación"
  },
  {
    "fecha": "2026-11-17",
    "tipo": "nuevo",
    "area": "buscar",
    "texto": "resultados de Ctrl+K separados por apartado con su nombre (Empresas, Contactos, Tickets, Base de conocimiento)"
  },
  {
    "fecha": "2026-11-17",
    "tipo": "nuevo",
    "area": "configuracion",
    "texto": "catálogos de Tickets y «Cambiar estado» en barras desplegables como el resto (se recuerdan abiertas/cerradas)"
  },
  {
    "fecha": "2026-11-17",
    "tipo": "nuevo",
    "area": "buscar",
    "texto": "en Ctrl+K el clic en un artículo de la KB lo muestra ahí mismo (← Resultados, 📋 Copiar, abrir en la KB); Ctrl+clic abre su página"
  },
  {
    "fecha": "2026-11-17",
    "tipo": "arreglo",
    "area": "nav",
    "texto": "el submenú de Configuración se abre solo en sus apartados y el menú baja para mostrarlo al desplegarlo"
  },
  {
    "fecha": "2026-11-17",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "ticket nuevo = un solo correo (cliente + lista de notificación + agente); sin «Enviar correo al cliente» ese mismo correo va solo al equipo"
  },
  {
    "fecha": "2026-11-17",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "un solo correo al crear con agente (sin «asignado a ti» si ya va en copia o es uno mismo); feat(buscar): Ctrl+K con KB por relevancia, fragmento y caché"
  },
  {
    "fecha": "2026-11-17",
    "tipo": "nuevo",
    "area": "versiones",
    "texto": "botones «⬇ Descargar» / «📄 Carta» (misma pestaña) y 📋 para copiar el enlace"
  },
  {
    "fecha": "2026-11-13",
    "tipo": "nuevo",
    "area": "nombres",
    "texto": "empresas siempre en MAYÚSCULAS y contactos como Nombre Propio (conectores en minúscula, C.P.), al guardar y al leer — también en tickets"
  },
  {
    "fecha": "2026-11-13",
    "tipo": "nuevo",
    "area": "backup",
    "texto": "el nombre de los respaldos y descargas lleva fecha y hora de México (ds-hd-backup-2026-11-13_17-42.json) para no chocar ni salir «(1)»"
  },
  {
    "fecha": "2026-11-13",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "contacto del ticket nuevo más guiado — solo buscador, al elegir tarjeta con ✏️ Cambiar y salta a Asunto; CC/CCO en «＋ Copias»"
  },
  {
    "fecha": "2026-11-13",
    "tipo": "nuevo",
    "area": "empresas",
    "texto": "«Nombre de la empresa» + contacto principal (nombre, correo, celular) justo abajo, también al editar una empresa sin contactos; tel/correo de la empresa toman los del contacto si van vacíos"
  },
  {
    "fecha": "2026-11-13",
    "tipo": "nuevo",
    "area": "empresas",
    "texto": "al crear la empresa, el contacto principal va arriba y abierto, y queda marcado como principal"
  },
  {
    "fecha": "2026-11-13",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "el buscador del ticket nuevo también ofrece empresas sin contactos (recién creadas) y llena solo la empresa"
  },
  {
    "fecha": "2026-11-13",
    "tipo": "arreglo",
    "area": "tickets",
    "texto": "«No facturado» en rojo para todo ticket resuelto/cerrado sin facturar, sin importar el tipo (todo se cobra salvo Sin costo)"
  },
  {
    "fecha": "2026-11-13",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "los correos al cliente avisan que puede responder sin modificar el asunto ([Ticket #N])"
  },
  {
    "fecha": "2026-11-10",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "«✨ Corregir» en el editor propone 3 redacciones (corregido/profesional/breve) con Workers AI gratis y 💡 tips que se prenden/apagan"
  },
  {
    "fecha": "2026-11-09",
    "tipo": "arreglo",
    "area": "kb",
    "texto": "en Brave, explica cómo activar elegir carpetas (brave://flags/#file-system-access-api)"
  },
  {
    "fecha": "2026-11-09",
    "tipo": "nuevo",
    "area": "kb",
    "texto": "botón «📂 Elegir» en Rutas de las carpetas abre el explorador y deja la carpeta recordada para 🔄 Indexar"
  },
  {
    "fecha": "2026-11-09",
    "tipo": "nuevo",
    "area": "versiones",
    "texto": "Ctrl + clic en una casilla de descarga o carta técnica abre el enlace en otra pestaña"
  },
  {
    "fecha": "2026-11-09",
    "tipo": "arreglo",
    "area": "versiones",
    "texto": "«Traer de CONTPAQi» propone lo publicado cuando la registrada es mayor (error de captura como 14.1.10) y lo avisa"
  },
  {
    "fecha": "2026-11-09",
    "tipo": "arreglo",
    "area": "migración",
    "texto": "importar un respaldo del viejo ya no borra descargas, fechas ni SP de Versiones; la carta técnica va a su columna"
  },
  {
    "fecha": "2026-11-06",
    "tipo": "arreglo",
    "area": "menú",
    "texto": "el 💬 se actualiza al momento al escribir o borrar un mensaje (se olvida la caché de contadores)"
  },
  {
    "fecha": "2026-11-06",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "⋮ en cada mensaje del chat para editar o eliminar (autor o admin); oculta la marca «Facturación original del CRM viejo» en la conversación"
  },
  {
    "fecha": "2026-11-06",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "clic en el 💬 del menú abre la lista de tickets con plática (?platica=1)"
  },
  {
    "fecha": "2026-11-06",
    "tipo": "nuevo",
    "area": "config",
    "texto": "recuadro para pasar tickets de un estado viejo (fuera de la lista) a uno del catálogo"
  },
  {
    "fecha": "2026-11-06",
    "tipo": "nuevo",
    "area": "config",
    "texto": "al renombrar un estado en Configuración → Tickets, los tickets que lo tienen pasan al nuevo nombre"
  },
  {
    "fecha": "2026-11-06",
    "tipo": "nuevo",
    "area": "ui",
    "texto": "columna «Distribuidor», facturación «Sin costo», botón ☰ para colapsar el menú y título separado"
  },
  {
    "fecha": "2026-11-04",
    "tipo": "arreglo",
    "area": "cron",
    "texto": "los jobs horarios corren en el cron de Cloudflare (GitHub se atrasaba 5-6 h); quita el relleno 💬 que fallaba siempre; resumen diario sale aunque el cron se salte la hora; lint verde"
  },
  {
    "fecha": "2026-11-04",
    "tipo": "nuevo",
    "area": "config",
    "texto": "Facturación editable en Configuración → Tickets (＋ Agregar, renombrar, quitar, ★), como en el CRM viejo; el respaldo trae su lista"
  },
  {
    "fecha": "2026-11-04",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "facturación «En proceso» y «Garantía» como en el CRM viejo; el respaldo ya no los convierte en No facturado"
  },
  {
    "fecha": "2026-11-03",
    "tipo": "nuevo",
    "area": "",
    "texto": "íconos de tema (monitor/sol/luna), visor de capturas en la misma página, modo privacidad pregunta si ocultar también nombres"
  },
  {
    "fecha": "2026-11-03",
    "tipo": "arreglo",
    "area": "empresas",
    "texto": "«Aniversario» en vez de «Fundación»; las notas ya no muestran las leyendas del CRM viejo"
  },
  {
    "fecha": "2026-11-03",
    "tipo": "nuevo",
    "area": "empresas",
    "texto": "ficha en cascada (ficha y contactos a la vista, lo demás desplegable con resumen); fundación y cumpleaños visibles"
  },
  {
    "fecha": "2026-11-03",
    "tipo": "nuevo",
    "area": "",
    "texto": "cumpleaños de contactos y aniversario de fundación de empresas, con aviso y felicitación en el tablero"
  },
  {
    "fecha": "2026-11-03",
    "tipo": "arreglo",
    "area": "usuarios",
    "texto": "desactivar la cuenta sí surte efecto; feat: eliminar usuario (pide reasignar tickets abiertos)"
  },
  {
    "fecha": "2026-11-03",
    "tipo": "nuevo",
    "area": "",
    "texto": "modo privacidad (difumina RFC, montos, correos, teléfonos), roles con puede/no puede, aviso si la invitación no salió"
  },
  {
    "fecha": "2026-10-31",
    "tipo": "arreglo",
    "area": "nav",
    "texto": "la flechita de Configuración despliega y recoge (se recuerda); el nombre abre la página"
  },
  {
    "fecha": "2026-10-31",
    "tipo": "nuevo",
    "area": "configuracion",
    "texto": "el resto de Configuración en cascada debajo de Tickets"
  },
  {
    "fecha": "2026-10-31",
    "tipo": "arreglo",
    "area": "nav",
    "texto": "Configuración vuelve a abrir su página; la cascada se despliega al estar dentro"
  },
  {
    "fecha": "2026-10-31",
    "tipo": "nuevo",
    "area": "configuracion",
    "texto": "Configuración en cascada en el menú lateral; botones de arriba siempre todos"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "nuevo",
    "area": "configuracion",
    "texto": "catálogos de tickets en tarjetas como el viejo, mejorado"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "mejora",
    "area": "firestore",
    "texto": "menos lecturas para no agotar la cuota diaria"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "DISTRIBUIDOR — se elige en cada ticket, se ve y se filtra en la lista; usuarios de un distribuidor solo ven lo suyo"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "arreglo",
    "area": "correo-entrante",
    "texto": "Zoho marca las imágenes pegadas con hasInline \"true\" (no \"1\")"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "arreglo",
    "area": "correo-entrante",
    "texto": "el Client ID/Secret se guardan aunque falle el código de Zoho, y cada resultado sale junto a su botón"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "nuevo",
    "area": "correo-entrante",
    "texto": "las respuestas con imágenes llegan desde Zoho cada 5 minutos"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "el chat se actualiza solo cuando llega un mensaje; imágenes pegadas en el correo"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "arreglo",
    "area": "correo-entrante",
    "texto": "las imágenes adjuntas a una respuesta ya no se pierden sin aviso"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "arreglo",
    "area": "config",
    "texto": "«Correo saliente» abierto (con la revisión de entregas a la vista) y sin pasar la clave de Brevo a la vista"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "nuevo",
    "area": "config",
    "texto": "«¿Le llegó?» consulta en Brevo si lo enviado a una dirección se entregó, rebotó o lo bloquearon"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "nuevo",
    "area": "empresas",
    "texto": "contadores de «ya avisadas» arriba de los de «sin avisar», con su filtro"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "nuevo",
    "area": "empresas",
    "texto": "«Regresar» desde el resultado del aviso a elegir de nuevo, por correo o WhatsApp, con las mismas empresas"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "arreglo",
    "area": "formularios",
    "texto": "el botón elegido ya llega al servidor (Avisar por WhatsApp se iba por correo)"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "nuevo",
    "area": "whatsapp",
    "texto": "los botones 💬 preguntan si abrir WhatsApp Web o la app (con «Recordar»)"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "arreglo",
    "area": "fechas",
    "texto": "eventos y agenda de tickets se capturan en hora de México"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "arreglo",
    "area": "fechas",
    "texto": "las horas se muestran en hora de México (el Worker corre en UTC y salían 6 h adelantadas)"
  },
  {
    "fecha": "2026-10-30",
    "tipo": "arreglo",
    "area": "versiones",
    "texto": "Bancos toma lo publicado de Contabilidad (mismo instalador; sus SP solo dicen «Contabilidad»)"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "arreglo",
    "area": "login",
    "texto": "anotar en el registro el error inesperado al iniciar sesión"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "nuevo",
    "area": "dashboard",
    "texto": "«Tickets por mes» con 3, 6, 12, 18 o 24 meses; se recuerda lo elegido"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "nuevo",
    "area": "ui",
    "texto": "formularios a todo lo ancho en toda la app, con los campos cortos acomodados en columnas"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "arreglo",
    "area": "versiones",
    "texto": "el mercado no se ordena por un orden guardado de antes y empieza con anchos limpios"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "nuevo",
    "area": "versiones",
    "texto": "cada SP en su renglón con su descarga; Anticipa y Servidor de Licencias Común; columnas que se ajustan al contenido con doble clic"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "nuevo",
    "area": "versiones",
    "texto": "«📥 Traer de CONTPAQi» a la vista en la página de Versiones"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "arreglo",
    "area": "versiones",
    "texto": "mercado a todo lo ancho, solo sistemas de CONTPAQi, y completa fecha/links si la versión es la misma"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "mejora",
    "area": "versiones",
    "texto": "leer la página de CONTPAQi con menos CPU (palabras de cada título una sola vez)"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "arreglo",
    "area": "topbar",
    "texto": "en celular «➕ Ticket» y «🛡️ Respaldar» quedan a la vista (solo ícono)"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "nuevo",
    "area": "versiones",
    "texto": "traer las versiones del mercado de la página de descargas de CONTPAQi"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "arreglo",
    "area": "kb",
    "texto": "la carpeta se llama «🛠 Soporte» (las licencias no van en la KB)"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "arreglo",
    "area": "migracion",
    "texto": "importar del CRM viejo ya no borra la base de conocimiento"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "arreglo",
    "area": "nav",
    "texto": "el 💬 de Tickets se muestra también en 0"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "nuevo",
    "area": "dashboard",
    "texto": "Tickets por mes arriba, a lo ancho y con 12 meses; Tickets recientes al final"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "nuevo",
    "area": "nav",
    "texto": "Tickets muestra 💬 los que tienen o tuvieron plática en lugar del total (ya está en el recuadro)"
  },
  {
    "fecha": "2026-10-29",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "resaltar en lista, tablero y mis asignados los tickets con respuesta del cliente sin leer; la campana 🔔 muestra 0"
  },
  {
    "fecha": "2026-10-28",
    "tipo": "nuevo",
    "area": "tickets",
    "texto": "conversación tipo chat y buzón 🔔 de respuestas de clientes"
  }
];
