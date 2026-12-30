# Manual de staff — ds-hd

> Generado automáticamente por `npm run docs:manuals` desde `docs/manual/_sources/`. No editar a mano.

## Contenido

1. [Iniciar sesión y solicitar acceso](#iniciar-sesion-y-solicitar-acceso)
2. [Panel principal (dashboard)](#panel-principal-dashboard)
3. [Tickets y agentes técnicos](#tickets-y-agentes-tecnicos)
4. [Mis notas y Captura rápida](#mis-notas-y-captura-rapida)
5. [Empresas y contactos](#empresas-y-contactos)
6. [Cotizaciones y Calculadora Compac](#cotizaciones-y-calculadora-compac)
7. [Versiones de sistemas](#versiones-de-sistemas)
8. [Base de conocimiento](#base-de-conocimiento)
9. [Seguimiento comercial (tareas e interacciones)](#seguimiento-comercial-tareas-e-interacciones)
10. [Papelera de reciclaje](#papelera-de-reciclaje)
11. [Bitácora de auditoría](#bitacora-de-auditoria)
12. [Eventos, invitaciones y comunicados (gestión)](#eventos-invitaciones-y-comunicados-gestion)
13. [Usuarios, roles y permisos](#usuarios-roles-y-permisos)
14. [Mi perfil, firma y Acerca de](#mi-perfil-firma-y-acerca-de)
15. [Configuración](#configuracion)

---

## Iniciar sesión y solicitar acceso

Todo el sistema vive detrás de una sola pantalla de inicio de sesión en `/login`.

*(captura pendiente: login-y-acceso-login.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Iniciar sesión

1. Entra a la URL de la app (por ejemplo `https://soporte.dattasoft.mx`); si no tienes
   sesión, te redirige a `/login`.
2. Escribe tu correo y contraseña y pulsa **Entrar**.
3. Según tu rol, caerás en el back-office (`/app`) si eres staff (admin, supervisor, agente
   o lectura), o en tu portal (`/portal`) si eres cliente.

Si tu cuenta está desactivada o la contraseña es incorrecta, verás un aviso en rojo arriba
del formulario y podrás intentarlo de nuevo.

## No tengo cuenta todavía

- **Staff nuevo**: pide a un administrador que te dé de alta desde
  *Usuarios → Nuevo usuario* (ver [Usuarios y permisos](usuarios-y-permisos.md)), o entra a
  `/solicitar-acceso` y llena el formulario; un administrador recibirá tu solicitud por
  correo y decidirá si te da de alta.
- **Cliente nuevo**: no te registras tú mismo. El equipo de soporte te invita desde el
  módulo de Usuarios (*Invitar cliente*); recibirás un correo con un enlace de un solo uso
  para fijar tu contraseña. El enlace vence a las 72 horas; si expira, pide que te reenvíen
  la invitación.

## Cerrar sesión

Usa el enlace **Salir** del menú superior en cualquier pantalla, o entra a `/logout`.

---

## Panel principal (dashboard)

Al entrar al back-office (`/app`) llegas al panel principal, con métricas acotadas a lo que
tu rol puede ver (un agente solo ve lo suyo; admin/supervisor/lectura ven el global).

*(captura pendiente: dashboard-panel.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Qué muestra

- **👤 Mis tickets**: hasta arriba, los tickets abiertos que tienes asignados, los más nuevos
  primero (hasta 12; en el celular, 5), con su empresa, su fecha programada 📅 y si ya están vencidos. Un clic abre
  el ticket; «Ver todos» lleva a *Mis asignados*.
- **Tickets**: abiertos, pendientes, resueltos en el periodo, y los que están por vencer o
  vencidos de SLA.
- **Cotizaciones**: cuántas están en borrador, enviadas y aprobadas.
- **Próximos eventos**: los de los siguientes 30 días (webinars, presenciales y felicitaciones), con su tipo y fecha. Los que siguen en borrador salen con «📝 en preparación».
- **Actividad reciente**: últimas entradas de la bitácora relevantes a tu rol.
- **⏰ Recordatorios de tus notas**: las notas de *Mis notas* a las que les pusiste recordatorio
  para hoy (o que ya se pasaron). Solo ves las tuyas.
- **🔥 Consumo de Firebase hoy**: cuántas de las 50 mil lecturas diarias gratuitas de la base
  de datos se llevan gastadas (ver abajo).

Las barras y totales se recalculan en cada carga de la página; no hay botón de "actualizar"
porque no cachea nada.

## Para qué sirve

Es el punto de partida del día: de un vistazo ves si hay tickets urgentes sin atender o
vencidos, y saltas a *Tickets* o a tu panel de *Mis asignados* desde el menú lateral.

## 🔥 Consumo de Firebase

El CRM guarda sus datos en Firebase (Firestore), que en el plan gratuito permite **50 mil
lecturas al día**. Si se acaban, **nadie puede entrar al CRM** hasta que se reinicia la cuota:
a las **2:00 a.m.** (1:00 a.m. cuando EE. UU. está en horario de verano).

La tarjeta muestra:

- El **porcentaje** gastado hoy y la barra de color: verde, amarilla a partir del 60 % y roja a
  partir del 80 %.
- El **ritmo** de la última hora y, si a ese ritmo se acabaría antes de reiniciarse, cuántas
  horas quedan (⚠️).
- Una gráfica de **lecturas por hora**, para ver a qué hora se gasta más.

Cuando pasa del **80 %**, en la barra de arriba de **todas** las pantallas aparece el botón rojo
**«🔥 Firebase N %»**. Si lo ves, conviene cerrar pestañas del CRM que no se estén usando: cada
pestaña abierta consulta la campana 🔔 cada minuto.

La cuenta la lleva el propio CRM y es **aproximada** (no incluye lo que se consulta desde la
consola de Firebase). El dato exacto está en Firebase → Firestore → Uso.

## 🧭 Moverse por el CRM

- **Colores por apartado**: cada apartado tiene su color (Tickets morado, Empresas azul,
  Contactos verde, Cotizaciones ámbar, Eventos rosa, Versiones turquesa…). Ese color marca el
  apartado activo en el menú, la barra junto al título de la página y el cuadro de búsqueda,
  para saber de un vistazo dónde estás.
- **← Volver**: en toda página de detalle (un ticket, una empresa, un contacto, una cotización,
  un evento, el historial de versiones, editar algo…) hay un botón **← Volver** a la izquierda del
  título. Te regresa a la página de donde entraste, con sus filtros y búsqueda, como la flecha
  del navegador pero sin contar las vueltas dentro del mismo registro (guardar, contestar,
  editar). Cada pestaña lleva su propio camino.

---

## Tickets y agentes técnicos

El módulo de tickets (`/app/tickets`) es el corazón del sistema de soporte.

*(captura pendiente: tickets-lista.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Vistas disponibles

| Vista | Ruta | Para qué |
| --- | --- | --- |
| Lista | `/app/tickets` | filtrar/ordenar todos los tickets que puedes ver |
| Tablero (kanban) | `/app/tickets/tablero` | arrastrar un ticket entre columnas para cambiar su estado |
| Mis asignados | `/app/tickets/mis-asignados` | los tickets asignados a ti (agente) |
| Carga de agentes | `/app/tickets/carga-agentes` | cuántos tickets abiertos tiene cada agente frente a su capacidad máxima (requiere permiso de asignar) |
| Solicitudes de ticket | `/app/tickets/buzon` | solicitudes del formulario público o de un correo sin número de ticket, pendientes de convertir o descartar |

*(captura pendiente: tickets-tablero.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## 🔎 Buscar y filtrar

El cuadro de búsqueda de la lista (el de borde morado) busca en el asunto, el número, la
empresa, el contacto y el agente. Busca **por palabras**, sin importar mayúsculas, acentos ni
signos y en cualquier orden: «tere cazola mid» encuentra «TERE CAZOLA - MID». Todas las palabras
deben aparecer (cada una puede estar en un campo distinto).

No hace falta darle a *Filtrar*: la lista se actualiza sola medio segundo después de que dejas
de escribir, sin mover la página ni quitarte el cursor, así que puedes seguir escribiendo. Los
demás filtros (estado, prioridad, tipo, agente, facturación) se aplican al instante. Marca
**incluir cerrados** para ver también los cerrados.

Marca **mostrar prioridad y SLA** para ver esos dos datos juntos en la última columna; sin
marcarla, la lista queda más corta. Se recuerda en tu navegador. Si ensanchas una columna y la
tabla ya no cabe, se recorre con la **barra de abajo**, sin mover el resto de la página.

## 📊 Exportar a Excel

**Exportar Excel** descarga los tickets que estás viendo, con los filtros que tengas puestos:
número, asunto, distribuidor, empresa, contacto, tipo, sistema, estado, prioridad, canal,
agente, facturación, **folio de factura**, fecha de creación y, al final (porque puede ser
largo), la **descripción** en texto. La descripción sale sin la firma (desde «Saludos, favor de
confirmar…», nombre, CID, celular) y con sus renglones separados por « | ».

## ← Volver

En el detalle de un ticket, **← Volver** (a la izquierda del título) te regresa a donde
estabas: la lista con tus filtros y búsqueda, el tablero, *Mis asignados*, la empresa o el
Dashboard. Contestar, cambiar el estado o editar el ticket no cuenta como «de dónde venías».
Desde *Editar*, Volver regresa al ticket.

## Ciclo de vida de un ticket

Estados, en orden: **Abierto → En proceso → Pendiente → Resuelto → Cerrado**. El tiempo
trabajado solo corre mientras el ticket está en un estado que no sea "Pendiente"; el SLA se
pausa exactamente en ese mismo estado. Si el ticket tiene **📅 fecha para atenderlo**, el SLA
empieza a contar **desde esa fecha y hora** (mientras llega dice «📅 Programado 4 ene» y no sale
vencido); sin fecha, cuenta desde que se creó. Cambiar el estado se hace desde el detalle del
ticket o arrastrando su tarjeta en el tablero.

## Crear un ticket (interno)

*Tickets → Nuevo* (`/app/tickets/nuevo`). Requiere asunto, descripción, tipo y prioridad;
opcionalmente lo ligas a una empresa/contacto existentes. Al guardar, el sistema le asigna
un folio consecutivo y calcula su fecha de vencimiento de SLA según la prioridad.

## Solicitudes de ticket (formulario público y correo)

Cuando alguien externo crea un ticket desde `/ticket-publico` (sin cuenta), o manda un correo
que no trae número de ticket en el asunto, cae primero en *Solicitudes de ticket*
(`/app/tickets/buzon`) y **no** es un ticket real todavía. Arriba de la lista de tickets sale un
aviso con cuántas esperan. Desde ahí:

- **🎫 Convertir a ticket**: lo vuelve un ticket normal (folio, SLA, todo); las imágenes pasan a adjuntos.
- **🗑️ Descartar**: lo quita sin crear ticket.

## Conversación por correo

En el detalle del ticket, **📝 Descripción** muestra la solicitud original y todo lo que se ha
escrito: en verde lo que llegó por correo, en azul lo que se mandó desde el CRM y en amarillo las
notas internas. Abajo hay **dos recuadros separados**:

- **💬 Respuesta al cliente** (verde): lo que escribas ahí **se le manda por correo al cliente**
  (con *Con copia* opcional y hasta 5 capturas, que también puedes pegar con Ctrl+V).
- **🔒 Notas internas** (amarillo): solo para el equipo — folio de factura, avances, pendientes.
  **No la ve el cliente ni manda correo.** También acepta capturas. Todos los correos de un ticket llevan `[Ticket #N]` en el asunto: cuando el cliente o un
agente en copia contesta, su respuesta (con sus capturas) aparece sola en la conversación y queda
en la actividad del ticket y en la Bitácora. Se configura en *Configuración → Correo entrante*.

## 🧾 Folio de factura

En el recuadro **🧾 Factura** del ticket (junto a «💬 Respuesta al cliente» y «🔒 Notas internas»), además del estado, va el **🧾 Folio de
factura** (p. ej. «SER 1445»). Se guarda **sin mandar correo** y se ve en el ticket, en la lista,
en el Excel, en el portal del cliente, en todos los correos del ticket y al imprimir. Si el cliente lo pide, marca **«✉️ Mandárselo al cliente»**:
le llega un solo correo corto con el folio, sin copias al equipo. Al cerrar el ticket, el folio va
también en el correo de cierre al cliente y en el aviso interno «[FACTURADO]».

## 🔔 Respuestas sin leer (cada quien la suya)

Cuando un cliente contesta (por correo o desde su portal), el ticket aparece en la **🔔 campana**
de arriba y en el **💬** junto a *Tickets* en el menú — los dos muestran el mismo número: las
respuestas que **tú** no has leído.

- Al **abrir el ticket**, baja a cero **solo para ti**; tus compañeros lo siguen viendo hasta que
  lo abran ellos. En la lista de la campana se ve **«👁 Leído por: …»** para no contestar dos veces.
- Cuando **alguien le contesta al cliente**, sale de la lista de todos.
- Si el cliente vuelve a escribir, queda pendiente otra vez para todos.
- Los avisos de más de 15 días se quitan solos.
- **👥 Avisos de compañeros:** si alguien del equipo escribe (respuesta o nota interna) en un ticket
  **asignado a otra persona**, a esa persona le llega el aviso en su campana (con la etiqueta
  «👥 de …»). Se quita cuando ella abre el ticket. Quien escribe en su propio ticket no genera aviso.

## Quién ve qué ticket

Administradores, supervisores y lectura ven todos. Un agente (o soporte) ve los suyos —por
**Agente** o por **Canalizado a**, aunque el nombre esté corto ("DIEGO") o completo— más los que
nadie tiene asignados todavía, para que no queden invisibles. El filtro *Agente* de la lista busca
igual, en los dos campos.

## Asignar y trabajar un ticket

Desde el detalle: **Asignar** elige un agente (respeta su `capacidadMax`, salvo que fuerces
la asignación); **Cambiar estado** avanza el ciclo de vida; **Agregar nota** deja constancia
del trabajo — marca la nota como **pública** (la ve el cliente en su portal) o **interna**
(solo staff). Al cerrar puedes marcarlo para **facturar**.

**📌 Correo al agente:** cuando alguien le asigna un ticket a otra persona (al crearlo o después),
a esa persona le llega «📌 Te asignaron un ticket: #N», con quién se lo asignó, los datos y tres
botones: **Abrir ticket**, **📅 Agregar a Google Calendar** y **📅 Outlook / Apple**. La cita sale
con la **📅 Fecha para atenderlo** del ticket (junto a *Asignado a*); si no tiene, propone la
siguiente hora hábil y se cambia antes de guardar. Es un aviso interno: el cliente no lo recibe.
Si después cambia la fecha en el CRM, la cita ya guardada no se mueve sola. Los dos botones de
calendario también están arriba en el detalle del ticket (mientras no esté resuelto o cerrado),
para los que te asignas tú mismo. Junto a ellos, **📌 Mandar aviso al agente** le manda ese mismo
correo al agente asignado (aunque seas tú), para recordarle el ticket; al cliente no le llega nada.

## Adjuntos

En el detalle del ticket se suben imágenes, PDF y XML (o se pega una imagen con Ctrl+V). El
botón 📍/📌 marca un adjunto como **permanente**: mientras lo esté no se puede quitar y el
mantenimiento de adjuntos de *Configuración → Backup* no lo toca.

## Panel de carga de agentes

Muestra, por agente, cuántos tickets abiertos tiene contra su capacidad máxima configurada
en su perfil (*Usuarios*) — útil para decidir a quién asignar el siguiente ticket sin
saturar a nadie.

---

## Mis notas y Captura rápida

## 🗒️ Mis notas

**Se prende por persona:** en **Mi perfil → 🗒️ Mis notas → ✅ Prender Mis notas**. Mientras está
apagado (así viene para todos) no ves nada de notas: ni en el menú, ni en el Dashboard, ni el
botón 🗒️ de arriba, ni Alt + N. Apagarlo no borra tus notas.

Prendido, tu **Dashboard** muestra arriba el recuadro **«🗒️ Mis notas — N por pasar a ticket»**
con tus notas pendientes en miniatura (las 📌 fijadas primero): con clic se abre la nota y con
**🎫 Ticket** pasa directo a ⚡ Captura rápida. **▴ Esconder** lo deja como una sola línea (título y número de notas) y **▾ Mostrar notas** las regresa; se queda como lo dejaste. Un clic en cualquier parte del recuadro abre Mis notas.

`/app/notas` es tu borrador personal, como las notas adhesivas (Sticky Notes) de Windows:
**solo tú ves tus notas** y se guardan solas mientras escribes (el ✓ de arriba de la nota dice
que ya quedó guardada).

- **＋ Nota** crea una nota nueva; los círculos de colores le cambian el color.
- **📌** la fija hasta arriba (otra vez 📌 la desfija).
- **🙈** la oculta, para notas personales que no quieres que se lean en tu pantalla: la nota sale
  tapada («🙈 Nota oculta») y **no aparece en el recuadro del Dashboard** (si tiene ⏰ recordatorio,
  sale sin el texto). Con clic encima la ves mientras sigues en la página; al salir o recargar se
  vuelve a tapar. **👁** la deja de ocultar.
- **👤 Personal** (casilla dentro de la nota): márcala en las que **no van a ser ticket**.
  «Seleccionar todas» no las toma, pierden el ☑ y el botón 🎫 Ticket, y en el recuadro del
  Dashboard salen al final como «👤 Personal», sin contar como «por pasar a ticket». Aquí las sigues viendo normal; desmárcala para poder pasarla a ticket.
- **⏰** le pone un recordatorio: ese día la nota sale marcada en rojo y aparece en tu
  **Dashboard** en «⏰ Recordatorios de tus notas». Para quitarlo, borra la fecha.
- **🖼** le agrega imágenes (también puedes **pegar una captura con Ctrl+V** o arrastrarla a la
  nota). Se ven en miniatura; con clic se abren en grande y con la **✕** se quitan. Máximo 10 por
  nota. Si la nota pasa a ticket con **🎫 Ticket**, sus imágenes se van como **adjuntos** del
  ticket. En el respaldo van en el **.zip de imágenes**, carpeta `notas/`.
- **🔍 Buscar** filtra tus notas por lo que escribiste.
- **🗑** la manda a la **🗑️ Papelera** (abajo de la página). Durante unos segundos aparece
  **↩ Deshacer** por si fue sin querer. Desde la papelera puedes **↩ Restaurar** o **❌ borrarla
  para siempre**; las notas que llevan **30 días** en la papelera se borran solas.

### Nota rápida desde cualquier pantalla

Con **Alt + N** (o el botón **🗒️** de la barra de arriba) se abre una nota sin salir de donde
estás. Escribe y dale **💾 Guardar** (o **Ctrl + Enter**): queda en *Mis notas*. **Esc** cierra.

### 🟨 Traer tus notas de Sticky Notes (Windows)

Puedes seguir usando Sticky Notes en tu pantalla y que tus notas lleguen solas a *Mis notas* con su
texto, color y fecha de creación. Abajo de tus notas, en **«🟨 Traer mis notas de Sticky Notes»**:

- **🔌 Automático (recomendado):** dale **⬇️ Descargar conector**. En tu carpeta Descargas, clic
  derecho a **conector-sticky-notes.zip** → **Extraer todo…**, y en la carpeta que se abre doble
  clic a **Instalar.cmd**. Se instala solo
  (sin permisos de administrador) y cada 5 minutos, si cambiaste algo en Sticky Notes, lo manda al
  CRM sin abrir ventanas. En la misma sección ves cuándo mandó notas por última vez. El archivo
  trae tu clave personal: no lo compartas. **Volver a descargar** crea una clave nueva (el conector
  anterior deja de funcionar); **🔌 Quitar conector** la anula. Para borrarlo de la PC, ejecuta
  `conector.ps1 -Desinstalar`.
- **🔄 Traer de Sticky** (arriba, junto a ＋ Nota): si no quieres esperar los 5 minutos, pide al
  conector de tu PC que mande tus notas en ese momento; cuando llegan, la página se recarga sola.
  La primera vez el navegador pregunta si abrir el conector: dale **Abrir** y marca **Permitir
  siempre**. Si dice que no llegó nada, vuelve a descargar el conector y ejecútalo (los instalados
  antes del 22 de diciembre de 2026 no traen este botón).
- **📥 Importar archivo (si el conector falla):** **Elegir archivos**, pega en la barra de dirección
  `%LOCALAPPDATA%\Microsoft\OneNote\16.0\Memory`, elige los `notes.sdk_….db` y dale **📥 Importar**.
- **📅 Traer desde:** si eliges un día, solo se traen las notas que cambiaste desde ese día (para no
  traer las antiguas que ya pasaste a ticket).

**Sticky Notes manda:** si cambias una nota allá, aquí se actualiza; si la borras allá, aquí va a la
papelera (salvo que ya tenga ticket); si la borras aquí, no se vuelve a traer. Las notas que vienen
de Sticky Notes llevan un 🟨 junto a la hora. Las imágenes de Sticky Notes no se traen.

### De nota a ticket

El botón **🎫 Ticket** de una nota la manda a **⚡ Captura rápida**. Al crear los tickets, la nota
queda marcada con su número (**🎫 #1129**, con enlace al ticket) y pasa a la sección
**«🎫 Ya convertidas en ticket»**, para que no se capture dos veces.

**Varias a la vez:** marca la casilla **☑** de cada nota (o **Seleccionar todas**) y dale
**🎫 Pasar a ticket (N)**. Las 👤 personales nunca se seleccionan. Llegan juntas a ⚡ Captura rápida, un renglón por nota, y al crear los
tickets cada nota queda marcada con el suyo y le pasa sus imágenes.

## ⚡ Captura rápida

`/app/tickets/captura` convierte varias notas en tickets de una vez (útil para el trabajo que
se hizo por teléfono y se anotó a la carrera).

1. **Pega tus notas**, todas juntas. Cada una empieza con un renglón de encabezado, por ejemplo
   **«CANUL Y ASOCIADOS - ALFONSO 28/10/2026»**, y abajo lo que pasó. Si alguna no se separa
   bien, pon una línea con `---` entre notas.
2. Dale **🔍 Separar y revisar**. Todavía **no se crea nada**: sale una tabla con lo que el CRM
   reconoció (empresa, contacto, distribuidor, agente, fecha y sistema). Corrige lo que haga falta.
   - El **distribuidor** sale del encabezado: si dice **ALFONSO** (o TONY, XELCRON…, los de
     *Configuración → Tickets*), el ticket es de ese distribuidor; también entre paréntesis,
     como «ESPADAS VERA 15/10/2026 (Alfonso)». Si no dice ninguno, queda DATTASOFT.
   - El **agente** es el que dice la nota; si no dice, quien inició sesión (o el que elijas en
     «Agente si la nota no dice»).
   - **Empresa que todavía no das de alta**: escribe su nombre igual. Sale en azul
     **🆕 Sin empresa creada** (ver abajo).
   - **📝 Ver / editar descripción** muestra lo que se guarda en el ticket.
   - La **fecha** del ticket es la de la nota (nunca en el futuro).
   - **✕ Descartar** quita ese renglón (no se crea su ticket) y sigues con los demás; **✕ Cancelar
     todo** sale sin crear nada. En los dos casos la nota se queda en Mis notas.
3. **✅ Crear tickets marcados**. Se crean uno por uno **📝 EN REVISIÓN**, con tu **firma** (la del
   agente asignado) al final de la descripción, y **sin mandar ningún correo**.

Los tickets EN REVISIÓN se ven en *Tickets* con el botón **📝 En revisión**. Ábrelos: arriba sale
el aviso y abajo la descripción completa (lo que le llegaría al cliente). Si hay que corregir
algo, usa **✏️ Editar** (guardar **no** quita «En revisión») y regresa. Después elige:

- **✅ Aceptar y enviar correo al cliente**: le manda el correo del ticket y queda como ticket
  normal. Solo aparece si el ticket tiene correo de contacto y su empresa ya existe.
- **✅ Aceptar sin correo**: queda como ticket normal sin escribirle al cliente.

En **✏️ Editar** de un ticket EN REVISIÓN puedes corregir y aceptar en un solo paso:
**💾 Guardar y enviar correo** (guarda, acepta y le manda el correo), **💾 Guardar sin correo**
(guarda y acepta sin escribirle) o **💾 Solo guardar** (guarda y sigue en revisión).

Desde el listado, el menú **⋯** de cada ticket también tiene **✅ Revisado (enviar correo)**,
**✅ Revisado (sin correo)** y, en los que ya no están en revisión, **📝 Poner EN REVISIÓN** para
dejarlos pendientes de revisar.

## 🆕 Tickets de clientes sin empresa creada

En **cualquier ticket** (Nuevo ticket o Captura rápida) puedes escribir el nombre de una empresa
que todavía no das de alta, por ejemplo un cliente nuevo que aún no te pasa sus datos. El ticket
queda marcado **🆕 Sin empresa creada**:

- **Al cliente no le llega ningún correo** de ese ticket (ni al crearlo, ni respuestas, ni cambios
  de estado, ni factura). Al equipo sí le llegan, con un aviso de que el cliente no lo recibió.
- En *Tickets*, el botón **🆕 Sin empresa creada** los muestra todos juntos.
- Cuando tengas sus datos, en el ticket da **➕ Crear empresa** (el nombre ya viene puesto). Al
  guardarla, **todos** los tickets 🆕 con ese mismo nombre quedan ligados a la empresa y desde ahí
  ya funcionan los correos normalmente. También se ligan si la creas desde *Empresas → Nueva*
  con el mismo nombre.
- Los tickets que vinieron del CRM viejo sin empresa ligada no llevan esta marca: a ellos no les
  cambia nada.

---

## Empresas y contactos

Empresas (`/app/empresas`) y contactos (`/app/contactos`) son el directorio de clientes del
CRM; casi todo lo demás (tickets, cotizaciones, seguimiento) se liga a una empresa.

*(captura pendiente: empresas-contactos-empresas.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Empresas

Una empresa guarda RFC, razón social, datos de contacto, los **sistemas contratados**
(p. ej. CONTPAQi Contabilidad, Nóminas) y sus **vigencias** de licencia por sistema.

- **Nueva empresa** (`/app/empresas/nueva`): el nombre debe ser único.
- **Ver / Editar**: desde el detalle también ves sus contactos, tickets e interacciones
  comerciales ligadas.
- **Archivar**: no borra la empresa; la manda a la [Papelera](papelera.md), de donde se
  puede restaurar.

## Contactos

*(captura pendiente: empresas-contactos-contactos.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

Cada contacto pertenece a una empresa (`empresaId` obligatorio). Un contacto marcado como
**de portal** (`esPortal`) es el que tiene o puede tener una cuenta de cliente vinculada —
eso se configura al invitarlo desde [Usuarios y permisos](usuarios-y-permisos.md), no desde
aquí directamente.

- **Borrar un contacto**: **🗑️** en su renglón, en Contactos o en la ficha de la empresa. Va a la
  Papelera (se puede recuperar) y sus tickets no se borran.
- **Nuevo contacto** (`/app/contactos/nuevo`): elige la empresa a la que pertenece.
- **Archivar**: igual que empresas, va a la papelera y es reversible.

## 🔖 Filtros guardados

En Empresas, arma la búsqueda que usas seguido (texto, sistema, filtros de pendientes…),
escríbele un nombre en «Guardar esta búsqueda como…» y da **Guardar filtro**. Queda como una
etiqueta arriba de la tabla: un clic la vuelve a aplicar y la ✕ la borra. Cada usuario tiene
los suyos.

---

## Cotizaciones y Calculadora Compac

`/app/cotizaciones` administra cotizaciones formales para una empresa, con folio
consecutivo `COT-{año}-{n}`.

*(captura pendiente: cotizaciones-lista.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Crear una cotización

*Cotizaciones → Nueva* (`/app/cotizaciones/nueva`): elige empresa y contacto, agrega
conceptos (uno o varios, cada uno con cantidad y precio) y el sistema calcula subtotal e
IVA. Cada cotización tiene una vigencia y un estado (borrador → enviada → aprobada/rechazada).

## Calculadora Compac

*(captura pendiente: cotizaciones-calculadora.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

`/app/cotizaciones/calculadora` arma el licenciamiento CONTPAQi por **grupos de equipos
iguales**: tipo de equipo (Servidor, Terminal…), cantidad, los sistemas que llevan y, en
Servidor, si incluyen SQL. Cada equipo cobra el precio del *1er sistema* de su tipo más el
*adicional* por cada sistema extra; SQL va en un renglón aparte. El desglose se calcula en
vivo, con el conteo de servidores/terminales y un aviso si no coincide con lo que esperabas.

Al terminar, **Enviar a una cotización nueva** abre el formulario con los renglones ya
capturados (se pueden editar antes de guardar). Los precios se cambian en
*Configuración → Calculadora* (botón ⚙️ Editar precios).

## Editar y cambiar estado

Desde el detalle de una cotización puedes editarla mientras siga en borrador, y cambiar su
estado a medida que avanza con el cliente (enviada, aprobada, rechazada). Aprobar una
cotización queda registrado en la [Bitácora](bitacora.md).

---

## Versiones de sistemas

`/app/versiones` lleva el catálogo de versiones disponibles de cada sistema CONTPAQi
(Contabilidad, Nóminas, Bancos, etc.): versión actual, fecha de liberación, notas de la
versión y el link de descarga.

*(captura pendiente: versiones-sistemas-lista.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Para qué sirve

Es la referencia que usa soporte para confirmar si un cliente está desactualizado (comparando
contra `sistemasContratados` de su empresa) y para dirigirlo al instalador correcto. Se edita
desde *Versiones → Nueva* o abriendo un sistema existente; **Eliminar** quita la entrada del
catálogo (no afecta empresas que ya tengan ese sistema contratado).

## Historial de avisos enviados

*Versiones → Historial de avisos* lleva el registro de todos los avisos de versiones y
licencias que se han mandado, **una fila por empresa y por sistema** — no una por envío. Cada
fila dice de qué versión a cuál se avisó (o la fecha de vencimiento, si fue de licencia), por
qué canal salió (correo o WhatsApp), a qué correo o teléfono, cuándo y quién lo mandó.

Se llena solo: cada vez que alguien manda avisos desde *Empresas*, quedan ahí registrados.

Sirve para responder cosas que la ficha de la empresa no puede, porque ahí solo se guarda la
fecha del último aviso: *"¿ya le avisamos a esta empresa de Nóminas, o solo de Contabilidad?"*,
*"¿de qué versión venía cuando le escribimos?"*, *"¿quién del equipo la contactó?"*.

Se filtra por empresa y por rango de fechas, y se exporta a Excel con las mismas columnas.

### Qué cuenta como "ya avisado"

El historial también decide qué sigue pendiente en *Empresas*. Un sistema cuenta como avisado
si ya se le mandó aviso a esa empresa **con la misma versión oficial**; si sale una versión
nueva, vuelve a aparecer como pendiente. Una licencia cuenta como avisada si fue **con la misma
fecha de vencimiento**; si se renueva y vuelve a vencer, vuelve a aparecer.

En *Empresas*, los contadores **🔔 sistemas desactualizados sin avisar** y **⏰ licencias por
vencer sin avisar** (y las opciones del mismo nombre en el filtro *Pendientes*) muestran solo
las empresas que tienen algo aún sin avisar. La opción *Con pendientes (licencia o versión)*
muestra todas, avisadas o no. Al elegir qué avisar, lo ya avisado aparece **desmarcado** y con
la fecha del aviso; se puede volver a marcar si hace falta reenviarlo.

## Reporte de desactualizadas

*Versiones → Reporte de desactualizadas* lista las empresas con sistemas por actualizar o
licencias vencidas/por vencer, con su contacto. Se puede filtrar por empresa, imprimir,
exportar a Excel y **enviar por correo**: al enviarlo puedes marcar con casillas a la gente
del equipo, o escribir otros correos a mano.

---

## Base de conocimiento

Los archivos de soporte del equipo, separados en dos carpetas igual que en Windows:
**🏢 Empresas** y **🛠 Soporte**. Son de **solo lectura**: se buscan, se leen y se
copian (📋 Copiar); nadie los edita en el CRM. El contenido solo cambia al **indexar** las
carpetas.

*(captura pendiente: base-conocimiento-staff.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Quién la ve

No depende del rol. El propietario (Erick) decide persona por persona en **👥 Acceso**: solo
quien tenga su casilla marcada la ve — un administrador sin marcar **no** la ve. Quien tiene
acceso solo busca, lee y copia; indexar, eliminar, exportar y dar acceso es exclusivo del
propietario. Lo mismo se marca en *Usuarios* → **🔐 Permisos por apartado**, columna **📚 KB**
(solo el propietario la ve; es la misma lista). El cambio se aplica en menos de un minuto.

## Buscar

El buscador encuentra por **nombre** del archivo, **empresa o subcarpeta** (la ruta) y
**contenido** — incluidos números de versión como `14.2.1` —, sin importar mayúsculas ni
acentos. Cada resultado muestra el pedazo del contenido donde coincidió, resaltado. Con
**frase exacta** exige la frase completa. Las pestañas separan *Empresas* y *Soporte y
licencias* (con el conteo de resultados de cada una) y, dentro de una carpeta, puedes filtrar
por subcarpeta. Tus búsquedas recientes quedan abajo del buscador y se pueden borrar.

## Indexar (solo el propietario)

Arriba de la lista hay un botón **🔄 Indexar** por carpeta:

1. La primera vez te pide elegir la carpeta de Windows. El navegador (Chrome / Edge) la recuerda;
   desde entonces basta con el botón. 📂 sirve para elegir otra.
2. Compara cada archivo con lo ya indexado y sube **solo lo nuevo o modificado**. Un archivo se
   reconoce por su ruta dentro de la carpeta, así que reindexar nunca duplica (aunque renombres
   la carpeta raíz).
3. Si en el CRM hay archivos que ya no existen en la carpeta, lo avisa y ofrece
   **🗑️ Quitarlos del CRM**.

Solo se indexan archivos de texto (`.md`, `.txt`, `.ps1`, `.bat`, `.sql`…); imágenes y
ejecutables se ignoran. Los `.md` se muestran con formato; los scripts y `.txt`, tal cual. La
ruta de Windows de cada carpeta se anota en **👥 Acceso** como recordatorio (el navegador no
puede abrir una ruta escrita a mano).

## Respaldo

**💾 Respaldo ZIP** (solo el propietario) baja los archivos indexados con sus carpetas.

---

## Seguimiento comercial (tareas e interacciones)

`/app/tareas` lleva el seguimiento comercial: **tareas** asignables (llamar al cliente,
enviar propuesta, dar seguimiento a una cotización) e **interacciones** (bitácora de
contacto con una empresa: llamada, correo, visita).

*(captura pendiente: seguimiento-comercial-tareas.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Tareas

Cada tarea tiene un responsable, una fecha límite y una empresa (opcional). Se crean desde
*Tareas → Nueva* o desde el detalle de una empresa. **Marcar** una tarea la da por
completada; sigue visible en el historial pero deja de contar como pendiente.

## Interacciones

Se registran desde el detalle de una empresa (*Registrar interacción*): tipo de contacto,
fecha y una nota libre. Sirven como bitácora comercial — quién habló con quién y cuándo —
independiente de los tickets de soporte.

---

## Papelera de reciclaje

`/app/papelera` reúne las empresas y contactos que alguien archivó desde su pantalla de
detalle (botón **Archivar**), en vez de borrarlos.

*(captura pendiente: papelera-lista.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Restaurar

Cada elemento archivado tiene un botón **Restaurar** que lo regresa a su listado normal
(*Empresas* o *Contactos*) tal cual estaba, sin perder su historial ni sus relaciones (una
empresa restaurada conserva sus contactos, tickets y cotizaciones).

No hay borrado permanente desde la UI — es una papelera, no una eliminación irreversible.

## ♻️ Eliminar y reusar folio (tickets hechos por error)

Al mandar un ticket a la papelera, su folio se queda en la lista como «Ticket eliminado por
administrador» y no se vuelve a usar. Si el ticket se hizo por error y es **el último que se
creó**, en su detalle y en su menú ⋯ del listado aparece **♻️ Eliminar y reusar folio** (administrador o supervisor): lo
borra por completo (también si ya estaba en la papelera) y el **siguiente ticket nuevo vuelve a
usar ese folio**. Si son varios, bórralos del más nuevo al más viejo: al borrar uno, el botón
aparece en el anterior. No se puede deshacer.

---

## Bitácora de auditoría

`/app/bitacora` es el registro de auditoría transversal del sistema: cada acción relevante
(crear/editar/archivar una empresa, aprobar una cotización, cambiar el estado de un ticket,
etc.) queda anotada aquí de forma automática — no se edita a mano.

*(captura pendiente: bitacora-lista.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Qué muestra cada entrada

Se registra, entre otros: los inicios de sesión; toda la actividad de los tickets (creación,
cambios de estado, notas, adjuntos, correos, facturación y papelera); el alta y los cambios de
usuarios y contraseñas; cada guardado de Configuración; backups descargados o restaurados;
exportaciones e importaciones de Excel; y la limpieza de adjuntos.



Fecha, quién hizo la acción, en qué módulo, sobre qué entidad y un resumen en texto plano.
Es de solo lectura: sirve para reconstruir "quién tocó qué y cuándo" ante una duda o un
reclamo, y para todos los roles con acceso es visible sin importar si tienen permiso de
edición en el módulo original.

---

## Eventos, invitaciones y comunicados (gestión)

**Eventos** (`/app/eventos`) sirve para invitar a clientes y prospectos a webinars y eventos
presenciales, mandar felicitaciones y compartir comunicados de CONTPAQi. Todo se manda desde
el CRM por WhatsApp o por correo, y ves quién lo abrió y quién confirmó. El lado del
visitante está en [Eventos — registro público](eventos-publico.md).

## La página principal

- **Arriba, «➕ ¿Qué quieres hacer?»**: una tarjeta por tipo. Al darle clic se abre el
  formulario de nuevo evento con ese tipo ya elegido.

| Tipo | Para qué |
| --- | --- |
| 💻 Webinar | En línea, con la liga para entrar. Pide confirmar asistencia. |
| 📍 Presencial | En un lugar, con mapa, programa y vestimenta. Pide confirmar y cuántos van. |
| 🎉 Felicitación | Una tarjeta para leer (cumpleaños, Navidad…). No pide confirmar. |
| 📢 Comunicado | Pegas el link que pasa CONTPAQi y lo mandas. No pide confirmar. |

- **Abajo, un recuadro por tipo** (Webinars, Eventos presenciales, Felicitaciones,
  Comunicados) con sus eventos, la fecha y el estado. Clic en el título para abrirlo.
- **🧪 Crear eventos de ejemplo**: crea uno de cada estilo y te manda las invitaciones a tu
  correo, para probar. No salen en la lista pública y se borran con **🗑 Borrar ejemplos**.

## Crear un evento

El formulario va en pasos:

1. **¿Qué vas a hacer?** — el tipo (las mismas tarjetas de arriba).
2. **Lo básico** — nombre, fecha y hora, 🎟 personas por invitación (cuántos puede llevar cada
   invitado), mensaje para el invitado y, según el tipo, la liga del webinar o el lugar.
   En un **comunicado** solo se pide el nombre y el **🔗 link del comunicado**: pega el que
   pasó CONTPAQi (si lo pegas sin `https://`, se agrega solo). No lleva fecha.
3. **¿Cómo se ve?** — el estilo: Corporativo, Elegante, Fiesta, Cumpleaños o Navidad (colores,
   letra y adorno de la invitación y del correo).

**➕ Más detalles** (programa, vestimenta, mapa, a quién contactar) y **⚙️ Opciones
avanzadas** (cupo, recordatorio, correo de confirmación, seguimiento) son opcionales.

**¿Cómo está?** — *En preparación* (borrador: puedes probar todo, solo no sale en la lista
pública), *Publicado*, *Ya pasó* o *Cancelado*.

## La página del evento

### ① Revisa la invitación

- **👁 Ver cómo se ve**: la invitación con un nombre de ejemplo («Juan Pérez»).
- **✉️ Mandarme una prueba**: te llega el correo con asunto «[Prueba]». No te agrega a la lista.
- **🖼 Poner imagen**: el flayer (PNG, JPG o WebP, máx. 700 KB). Sale en la invitación, en el
  correo y en la vista previa al compartir el link.
- En un **comunicado** este paso muestra el link con **🔗 Abrir el comunicado**, para revisar
  que sea el correcto, y **✏️ Cambiar el link**.

### ② Elige cómo invitar

Hay dos pestañas:

**👥 Con nombre** — cada quien recibe su propio link («¡Hola, Ana!»).

- Agrega invitados con **🏢 De mis clientes** (casillas con buscador; usa el contacto
  principal de cada empresa), **👤 Otra persona** o **📄 Lista de Excel** (descarga la
  plantilla, llénala con Nombre, Correo, WhatsApp y Personas, y súbela).
- Manda con **💬 Mandar por WhatsApp uno por uno** (abre WhatsApp Web en la misma pestaña,
  persona por persona) o **✉️ Enviar por correo a los que faltan** (de 25 en 25 por clic).
  También hay 💬 y ✉️ en cada renglón.
- Cada renglón muestra cómo va: ⏳ Sin mandar · ✉️💬 Enviada · 👁 La abrió · ✅ Van N de M ·
  ❌ No va. Con ✏️ cambias sus datos o anotas su respuesta si te contestó por teléfono.

**🌐 Link abierto** — un solo link para todos (redes, grupos de WhatsApp). Quien entra pone
sus datos y cuántos van. Abajo aparecen los que se registraron.

- **📋 Copiar link** y **💬 Pegar en un grupo de WhatsApp**.
- **📨 Mandar el link a una lista**: agrega personas (📄 Lista de Excel o 👤 Una persona) y
  mándalo por WhatsApp uno por uno o por correo, igual que en «Con nombre».

**📤 Se envía desde / ⚙️ Configuración de envío** (en las dos pestañas): anota con qué
WhatsApp se mandan (el CRM no puede elegir el número: sale del WhatsApp abierto en esa
computadora) y a qué correo llegan las respuestas.

### 🔔 Avisos de registro y correo de confirmado

- **A ti**: cada vez que alguien se registra en el link abierto (no importa si el link se
  compartió desde el CRM, por WhatsApp a mano o en redes) o contesta su invitación con nombre,
  llega un correo «🎟 Nuevo registro», «✅ Confirmó» o «❌ No podrá ir» con sus datos y el
  **Total que van**. Los correos que lo reciben se anotan en **⚙️ Configuración de envío →
  🔔 Avisar de cada registro a** (varios, separados por coma). Si lo dejas vacío, llega al
  correo de envío o, si tampoco hay, a quien creó el evento.
- **A la persona**: si se registró en el link abierto con correo, le llega «Registro
  confirmado». Si confirmó con su link personal y tiene correo, le llega «Confirmado: …» con
  la fecha, el lugar, cuántos van y el botón para volver a su invitación. Quien dice que no
  va no recibe correo.

### Comunicados

En un comunicado el envío es el mismo, con estas diferencias:

- El mensaje dice «📢 Comunicado de DATTASOFT — Te compartimos este comunicado» y el botón
  del correo es «Ver el comunicado». El asunto es «Comunicado: …».
- **Con nombre**: al dar clic en su link, la persona llega directo al comunicado de
  CONTPAQi y en su renglón queda **👁 La abrió**.
- **Link abierto**: es el link de CONTPAQi tal cual.
- No sale en la lista pública de eventos.

### Total que van

En webinars y presenciales, arriba de la página: **👥 Total que van** (con nombre + link
abierto), cuántos dijeron que sí, que no, sin contestar y cuántos la abrieron.

## Registrados del link abierto

Los datos los captura el propio interesado, así que la tabla es **editable**: corrige
nombre, empresa, correo y teléfono en la misma fila y dale **Guardar**.

| Columna | Qué significa |
| --- | --- |
| 📧 | Entrega del correo: 🟢 entregado · 🟡 aún sin confirmar · 🔴 rebotó (probablemente un correo falso) |
| 🚩 | Correo temporal o desechable: probablemente no es un prospecto real |
| 🚫 | Marcado como problemático (pasa el mouse para ver el motivo y quién lo marcó) |
| 🔁 Antes | Ya asistió **de verdad** a otro evento |
| ✅ Asistió | Asistencia real confirmada (alimenta el 🔁 de los eventos siguientes) |
| 💬 | Ya se le mandó el mensaje por WhatsApp |

Acciones: 💬 WhatsApp con la plantilla del evento, ✉️ reenviar confirmación, 🚫 lista negra,
🗑️ eliminar y **📥 Exportar Excel**.

La **lista negra** vale para todos los eventos: quien esté ahí, por correo o teléfono, no
puede volver a registrarse en ninguno.

## Recordatorios y seguimiento automáticos

El CRM manda solo un recordatorio por correo a los registrados antes del evento (24 h por
defecto; 0 = no mandar) y, si el evento tiene **mensaje de seguimiento**, otro después.
Ambos se configuran en ⚙️ Opciones avanzadas.

## Dónde más aparece

- **Dashboard**: «Próximos eventos» de los siguientes 30 días.
- **Calendario**: los eventos en su fecha.
- **Bitácora**: módulo *eventos* (crear, editar, envíos, cambios de invitados).
- **Respaldo** (🛡️ Respaldar): incluye los eventos con sus invitados, links personales,
  confirmaciones, la lista del link abierto, los registrados y la lista negra.

---

## Usuarios, roles y permisos

`/app/usuarios` administra las cuentas de staff y las invitaciones a clientes. Solo quien
tiene el permiso `usuarios:gestionar` (admin, y supervisor salvo por defecto sobre
`roles:gestionar`) ve este módulo.

*(captura pendiente: usuarios-y-permisos-lista.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## Roles disponibles

| Rol | Alcance |
| --- | --- |
| `admin` | todo el sistema, sin restricciones |
| `supervisor` | todo el back-office salvo integraciones de configuración y gestión de roles |
| `agente` | tickets (según configuración: todos o solo su grupo), KB de escritura, lectura de empresas/contactos/cotizaciones/versiones |
| `lectura` | auditor: solo lectura en todo el back-office, sin poder editar nada |
| `cliente` | solo su portal (`/portal`), acotado a sus propios tickets y a su empresa |

## Crear un usuario de staff

*Usuarios → Nuevo usuario* (`/app/usuarios/nuevo`): correo, nombre y rol. Si el rol es
`agente`, además defines su **grupo** (p. ej. Soporte, Sistemas) y su **capacidad máxima**
de tickets abiertos simultáneos (0 = sin límite) — eso es lo que usa el panel de carga de
agentes en [Tickets](tickets.md).

## Invitar a un cliente al portal

*Usuarios → Invitar cliente* (`/app/usuarios/invitar-cliente`): correo, nombre y la empresa
a la que pertenece. El sistema envía un correo con un enlace de invitación de un solo uso
(vence a las 72 h); cuando el cliente lo abre y fija su contraseña, su cuenta de portal
queda activa y vinculada a esa empresa.

## Permisos por usuario

Además del rol, cada usuario puede tener **permisos extra** (por encima de su rol) o
**permisos revocados** (por debajo) desde su pantalla de edición — así puedes darle a un
agente en particular, por ejemplo, acceso a Cotizaciones sin subirlo a supervisor. El motor
de permisos combina rol base + extras − revocados; el cambio tarda hasta un minuto en
reflejarse (la sesión cachea el perfil brevemente) y no requiere que el usuario vuelva a
iniciar sesión.

## Permisos por apartado (panel de casillas)

En *Usuarios* → **🔐 Permisos por apartado** ves a todo el equipo contra todos los apartados,
como el panel del CRM viejo. Cada apartado tiene casillas **Ver** (entra) y **Editar** (crea y
modifica; incluye Ver); en Tickets, además, **Todos** (ve los tickets de todo el equipo, no solo
los suyos y los que nadie tiene). Ejemplo: alguien de Comercial que factura y necesita editar
tickets → marca *Tickets · Editar* en su fila y *Guardar permisos*. Solo se guardan las casillas
que cambiaste. Los administradores tienen todo siempre, salvo la base de conocimiento: la columna **📚 KB** solo
la ve el propietario de la KB y ahí decide quién la ve, admins incluidos. Lo más fino (eliminar, aprobar
cotizaciones…) sigue en *Permisos avanzados* de cada usuario.

**Para que alguien no cambie datos de las empresas:** en su fila desmarca *Empresas · Editar* y
*Contactos · Editar* y deja *Ver*. Podrá consultarlas, cotizar y facturar tickets, pero no
modificarlas; el RFC que escriba en una cotización se queda solo en esa cotización.

## Secciones visibles

En la ficha de un usuario que no es administrador aparece **👁️ Secciones visibles**, con una
casilla por sección que su rol le permite (Empresas, Contactos, Cotizaciones y embudo, Tickets,
Eventos, Versiones, Tareas, Configuración). La base de conocimiento no está aquí: su acceso lo
decide su propietario (ver *Base de conocimiento*). Desmarcar una la quita de su
menú y le impide entrar; todas marcadas = sin restricción. Por dentro revoca el permiso de
lectura de esa sección, así que también se ve en *Permisos avanzados*.

## Desactivar una cuenta

Editar el usuario y desmarcar **Activo**. No borra su historial (tickets asignados, notas,
bitácora); solo le impide iniciar sesión de nuevo.

---

## Mi perfil, firma y Acerca de

`/app/mi-perfil` (clic en tu nombre, arriba a la derecha) reúne lo que cada quien configura
para sí mismo. Nadie más lo ve ni lo cambia.

## ✍️ Firma y encabezado

- **Firma**: se agrega al final de tus respuestas públicas en tickets y se inserta con el
  botón 🖊️ Firma al redactar.
- **Encabezado**: plantilla que se inserta con el botón 📋 Encabezado al redactar un ticket.
  Escribe `[fecha]` y se cambia por la fecha de hoy.

## 📞 Mis contactos para avisos

Uno por línea (`Nombre, teléfono`). Salen como contacto (`[contacto_soporte]`) en los avisos de
versiones y licencias que **tú** mandas por correo o WhatsApp. Si lo dejas vacío se usa la
lista general de Configuración.

## Valores predeterminados de tickets

Tipo, prioridad, sistema, grupo y facturación con los que arranca tu formulario de ticket
nuevo, y si los tickets que creas se te asignan a ti.

## 📱 WhatsApp en esta computadora

Si los botones 💬 abren **WhatsApp Web** o la **app instalada**. Se guarda en ese navegador:
en otra computadora eliges de nuevo.

En la misma tarjeta, **✉️ Correo en esta computadora**: con *Zoho Mail (web)* (lo de siempre)
los botones ✉️ abren la redacción de Zoho y copian el correo del destinatario para pegarlo en
«Para:»; con *Programa de correo* abren Outlook u otro programa instalado.

## 🔔 Avisos del navegador

Con **Activar avisos**, el navegador te avisa cuando llega un ticket nuevo del portal público
(se revisa al navegar por el CRM). La pestaña del navegador muestra además «(N sin leer)»
cuando hay tickets de correo abiertos.

## 🔐 Seguridad

- **Verificación en dos pasos**: actívala con una app de autenticación (Google
  Authenticator, Microsoft Authenticator…); al entrar te pedirá el código de 6 dígitos.
- **Cambiar mi contraseña**: con tu contraseña actual; mínimo 6 caracteres.

## ℹ️ Acerca de

`/app/acerca-de` (menú lateral, abajo) muestra la versión del sistema, la fecha de la última
actualización y las notas de cambios. Quien tiene permiso de Configuración puede editar la
versión, la fecha y las notas.

---

## Configuración

`/app/configuracion` reúne los catálogos y parámetros del sistema, repartidos en subpáginas
con botones arriba para saltar entre ellas.

En el menú de la izquierda, Configuración sale cerrada: se abre sola cuando entras a ella, o con
la flechita **▸** para ver sus apartados sin entrar (se recuerda en tu navegador). Al cambiar de
apartado, el menú se queda en la posición donde lo dejaste.

*(captura pendiente: configuracion-tickets.png — corre `npm run docs:screenshots` contra la app corriendo y con datos de `npm run seed:demo`)*

## 🎫 Tickets

- **Catálogos**: tipos, sistemas, grupos, estados (y cuál es el inicial) y prioridades.
- **SLA**: horas máximas por prioridad; lo que las pase se marca en rojo. En un ticket con
  fecha programada se cuentan desde esa fecha.
- **Facturación y avisos**: tipos facturables y en qué estados se le avisa al cliente del avance.
- **📨 Correos de notificación**: el primero es la dirección a la que contesta el cliente.
- **🔔 ¿Quién recibe qué avisos?**: cada persona del equipo marca qué copias quiere —
  **🆕 Ticket nuevo**, **💬 Respuestas** (lo que se le contesta al cliente y cuando el cliente
  responde), **📈 Avances** (el aviso al cliente cuando su ticket pasa a un estado intermedio, como
  «En proceso»), **✔️ Cerrado** y **💲 Facturado**. El agente asignado también respeta sus casillas. Para que alguien no reciba nada, se le quitan
  todas las palomitas.
  La primera fila, **👤 CLIENTE**, decide qué correos automáticos recibe el contacto de cada ticket:
  🆕 ticket nuevo, 📈 avances y ✔️ cerrado (con la encuesta) se pueden apagar; lo que le escribes en
  «💬 Respuesta al cliente» siempre le llega. Las notas internas no mandan correo.
- **Respuestas rápidas** y **valores predeterminados** del formulario de ticket nuevo.

## 💰 Cotizaciones y 🧮 Calculadora

- **Cotizaciones**: condiciones por defecto, cargo/teléfono del emisor y el catálogo de
  conceptos rápidos que aparecen como sugerencia al capturar una cotización.
- **Calculadora Compac**: el catálogo de sistemas que se pueden marcar (agregar, quitar,
  reordenar), los **tipos de equipo** con su precio del *1er sistema* y del *adicional*, y el
  **precio de SQL**, que solo aplica a Servidor. Ver [Cotizaciones](cotizaciones.md).

## 🔌 Integraciones

Webhooks de n8n, WhatsApp del equipo (CallMeBot), WhatsApp a clientes y prueba de correo. La
**matriz de reglas** dice, evento por evento, si se manda al webhook, por WhatsApp y **a
quién del equipo** (sin nadie marcado le llega a todos). Eventos disponibles: ticket creado
por el equipo, ticket creado por el cliente, cambio de estado, nota interna, asignado,
resuelto, cerrado, facturado, cerrado y facturado, recordatorio de ticket programado,
cotización creada, empresa nueva, usuario nuevo y backup no realizado.

## 💾 Backup

- **Descargar backup completo (JSON)**; también desde el botón 🛡️ Respaldar de la barra
  superior. La página muestra la fecha del último backup y quién lo hizo.
- Un respaldo completo son **dos archivos**:
  - **📄 JSON**: empresas, contactos, tickets (con conversación, actividad y folio de factura),
    cotizaciones, oportunidades, versiones e historial de avisos, estado de las versiones
    CONTPAQi, base de conocimiento y pizarras, eventos con invitados y registros, tareas y
    seguimiento, 🗒️ Mis notas, filtros guardados, bitácora, usuarios (sin contraseñas), las
    solicitudes de ticket y de acceso pendientes, y toda la configuración (sin llaves ni secretos).
  - **📎 ZIP**: justo después del JSON se abre una ventana con los tickets que tienen archivos
    (imágenes, PDF, XML, Excel…) y las imágenes de 🗒️ Mis notas. Marca lo que quieras y se baja
    en un ZIP, cada archivo con el folio de su ticket (`ticket-1105-1.png`,
    `ticket-1105-2-factura.pdf`). Lo que ya bajaste en esta computadora sale desmarcado, salvo
    que tenga archivos nuevos.
- Al **restaurar**, los folios de tickets y de cotizaciones siguen desde el mayor que traiga el
  archivo (nunca bajan, para no repetir folios).
- Si pasan **7 días o más** sin backup (o nunca se ha hecho), aparece un aviso aquí y en el
  Dashboard, y el cron manda el evento *backup no realizado* una vez al día.
- **🧹 Mantenimiento de adjuntos**: busca los adjuntos de tickets *Cerrados* hace más de N
  días que no estén marcados 📌 permanentes; los descargas en un ZIP (nombrados
  `ticket_empresa_fecha_nombre`) y, ya guardado, los eliminas de Firestore para liberar la
  cuota. Va por tandas de hasta 25 archivos. Nunca toca las imágenes pegadas en la descripción.
- Restaurar un backup de ds-hd, importar el respaldo del CRM viejo y crear puntos de
  restauración en GitHub.

## Otras

- **🎨 Apariencia**: logo de la empresa y tema.
- **📰 Resumen diario**: correo automático con lo pendiente, a la hora indicada.
- **📥 Correo entrante**: buzón de Zoho del que se leen las respuestas de clientes.
- **📊 Excel unificado**: exportar/importar empresas, contactos y tickets.

La preferencia de **WhatsApp Web o app instalada** para los botones 💬 es de cada quien y se
elige en *Mi perfil* (se guarda en ese navegador).
