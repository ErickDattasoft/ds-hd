[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/eventos/EventoService](../README.md) / EventoService

# Class: EventoService

Eventos/webinars: gestión (staff), registro público, lista negra.

## Constructors

### Constructor

> **new EventoService**(`eventos`, `inscripciones`, `listaNegra`, `empresas`, `captcha`, `email`, `excel`, `ids`, `clock`, `logger`, `bitacora`, `baseUrl`, `exigirCaptcha?`, `contactos?`, `usuarios?`, `remitente?`): `EventoService`

#### Parameters

##### eventos

[`IEventoRepository`](../../../../core/ports/repositories/IEventoRepository/interfaces/IEventoRepository.md)

##### inscripciones

[`IInscripcionRepository`](../../../../core/ports/repositories/IEventoRepository/interfaces/IInscripcionRepository.md)

##### listaNegra

[`IListaNegraRepository`](../../../../core/ports/repositories/IEventoRepository/interfaces/IListaNegraRepository.md)

##### empresas

[`IEmpresaRepository`](../../../../core/ports/repositories/IEmpresaRepository/interfaces/IEmpresaRepository.md)

##### captcha

[`ICaptchaVerifier`](../../../../core/ports/services/ICaptchaVerifier/interfaces/ICaptchaVerifier.md)

##### email

[`IEmailSender`](../../../../core/ports/services/IEmailSender/interfaces/IEmailSender.md)

##### excel

[`IExcelIO`](../../../../core/ports/services/IExcelIO/interfaces/IExcelIO.md)

##### ids

[`IIdGenerator`](../../../../core/ports/services/IIdGenerator/interfaces/IIdGenerator.md)

##### clock

[`IClock`](../../../../core/ports/services/IClock/interfaces/IClock.md)

##### logger

[`ILogger`](../../../../core/ports/services/ILogger/interfaces/ILogger.md)

##### bitacora

[`BitacoraService`](../../../shared/BitacoraService/classes/BitacoraService.md)

##### baseUrl

`string`

##### exigirCaptcha?

`boolean` = `false`

En producción, sin Turnstile configurado el registro público se rechaza.

##### contactos?

[`IContactoRepository`](../../../../core/ports/repositories/IContactoRepository/interfaces/IContactoRepository.md)

Para tomar el contacto principal (correo/celular) al invitar una empresa de la cartera.

##### usuarios?

[`IUsuarioRepository`](../../../../core/ports/repositories/IUsuarioRepository/interfaces/IUsuarioRepository.md)

Para avisar de los registros a quien creó el evento cuando no hay otro correo anotado.

##### remitente?

() => `Promise`\<`string` \| `null`\>

De qué correo sale el CRM (remitente de Configuración → Correo entrante o el del servidor).

#### Returns

`EventoService`

## Methods

### totalQueVan()

> **totalQueVan**(`evento`): `Promise`\<`number`\>

👥 Total que van: invitados con nombre que confirmaron (con sus acompañantes) + quienes dijeron
«Sí» en el link abierto. Lo mismo que muestra la página del evento.

#### Parameters

##### evento

[`Evento`](../../../../core/entities/Evento/classes/Evento.md)

#### Returns

`Promise`\<`number`\>

***

### listar()

> **listar**(`soloPublicados?`): `Promise`\<[`Evento`](../../../../core/entities/Evento/classes/Evento.md)[]\>

#### Parameters

##### soloPublicados?

`boolean` = `false`

#### Returns

`Promise`\<[`Evento`](../../../../core/entities/Evento/classes/Evento.md)[]\>

***

### obtener()

> **obtener**(`id`): `Promise`\<[`Evento`](../../../../core/entities/Evento/classes/Evento.md)\>

#### Parameters

##### id

`string`

#### Returns

`Promise`\<[`Evento`](../../../../core/entities/Evento/classes/Evento.md)\>

***

### detalleConInscritos()

> **detalleConInscritos**(`id`): `Promise`\<\{ `evento`: [`Evento`](../../../../core/entities/Evento/classes/Evento.md); `inscritos`: [`Inscripcion`](../../../../core/entities/Inscripcion/interfaces/Inscripcion.md)[]; \}\>

#### Parameters

##### id

`string`

#### Returns

`Promise`\<\{ `evento`: [`Evento`](../../../../core/entities/Evento/classes/Evento.md); `inscritos`: [`Inscripcion`](../../../../core/entities/Inscripcion/interfaces/Inscripcion.md)[]; \}\>

***

### guardar()

> **guardar**(`actor`, `datos`, `id?`): `Promise`\<[`Evento`](../../../../core/entities/Evento/classes/Evento.md)\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### datos

[`DatosEvento`](../interfaces/DatosEvento.md)

##### id?

`string`

#### Returns

`Promise`\<[`Evento`](../../../../core/entities/Evento/classes/Evento.md)\>

***

### crearEjemplos()

> **crearEjemplos**(`actor`): `Promise`\<\{ `creados`: `number`; `enviadas`: `number`; \}\>

«🧪 Crear eventos de ejemplo»: uno por estilo (webinar, cena elegante, aniversario, posada y
felicitación de cumpleaños), publicados, con quien los crea como invitado (2 pases) y su
invitación ya enviada a su correo, para probar todo con correos reales. No salen en la lista
pública. Si ya había ejemplos, se borran y se crean de nuevo.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

#### Returns

`Promise`\<\{ `creados`: `number`; `enviadas`: `number`; \}\>

***

### invitarAEjemplos()

> **invitarAEjemplos**(`actor`, `datos`): `Promise`\<\{ `eventos`: `number`; `enviadas`: `number`; \}\>

Agrega a una persona como invitada en TODOS los eventos de ejemplo y le manda cada
invitación, para que otros del equipo vean las pruebas. Si ya estaba (mismo correo), no se
duplica ni se le reenvía.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### datos

###### nombre?

`string`

###### correo

`string`

#### Returns

`Promise`\<\{ `eventos`: `number`; `enviadas`: `number`; \}\>

***

### eliminarEjemplos()

> **eliminarEjemplos**(`actor`): `Promise`\<`number`\>

Borra todos los eventos de ejemplo (🧪) con sus inscripciones.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

#### Returns

`Promise`\<`number`\>

***

### enviarPrueba()

> **enviarPrueba**(`actor`, `eventoId`): `Promise`\<`string`\>

«✉️ Enviarme una prueba»: manda a quien da clic el mismo correo que recibirán los invitados
(asunto «[Prueba]»), con el botón a la vista previa. Funciona en borrador y no lo agrega a la
lista de invitados.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

#### Returns

`Promise`\<`string`\>

***

### eliminar()

> **eliminar**(`actor`, `id`): `Promise`\<`void`\>

Borra el evento y todas sus inscripciones. Permanente.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### id

`string`

#### Returns

`Promise`\<`void`\>

***

### marcarInscripcion()

> **marcarInscripcion**(`actor`, `eventoId`, `inscripcionId`, `estado`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### inscripcionId

`string`

##### estado

[`EstadoInscripcion`](../../../../core/entities/Inscripcion/type-aliases/EstadoInscripcion.md)

#### Returns

`Promise`\<`void`\>

***

### reenviarConfirmacion()

> **reenviarConfirmacion**(`actor`, `eventoId`, `inscripcionId`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### inscripcionId

`string`

#### Returns

`Promise`\<`void`\>

***

### actualizarInscripcion()

> **actualizarInscripcion**(`actor`, `eventoId`, `inscripcionId`, `cambios`): `Promise`\<`void`\>

Corrige a mano los datos de un inscrito (el registro público los captura el propio
interesado y a veces vienen con erratas), y las dos marcas de seguimiento del staff:
`contactadoWsp` y `asistioReal`. Solo se tocan los campos presentes en `cambios`.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### inscripcionId

`string`

##### cambios

[`CambiosInscripcion`](../interfaces/CambiosInscripcion.md)

#### Returns

`Promise`\<`void`\>

***

### marcarContactadoWsp()

> **marcarContactadoWsp**(`actor`, `eventoId`, `inscripcionId`): `Promise`\<`void`\>

Marca como ya contactado por WhatsApp — lo usa el botón 💬 al abrir wa.me.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### inscripcionId

`string`

#### Returns

`Promise`\<`void`\>

***

### eliminarInscripcion()

> **eliminarInscripcion**(`actor`, `eventoId`, `inscripcionId`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### inscripcionId

`string`

#### Returns

`Promise`\<`void`\>

***

### marcarInscritoEnListaNegra()

> **marcarInscritoEnListaNegra**(`actor`, `eventoId`, `inscripcionId`, `motivo?`): `Promise`\<`void`\>

Manda a la lista negra a partir de una inscripción — así queda registrado también su
teléfono, no solo el correo, y el 🚫 lo cruza si vuelve a registrarse en otro evento.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### inscripcionId

`string`

##### motivo?

`string`

#### Returns

`Promise`\<`void`\>

***

### historialAsistencias()

> **historialAsistencias**(`eventoIdActual`): `Promise`\<`Record`\<`string`, `string`\>\>

Por cada persona, si ya asistió de verdad (`asistioReal`) a OTRO evento: el título de ese
evento. Indexado por correo y por teléfono, porque puede volver con uno u otro distinto.
Sirve para no reinvitar a quien ya fue cuando un webinar se repite.

#### Parameters

##### eventoIdActual

`string`

#### Returns

`Promise`\<`Record`\<`string`, `string`\>\>

***

### exportarInscritosExcel()

> **exportarInscritosExcel**(`actor`, `eventoId`): `Promise`\<\{ `buffer`: `Buffer`; `nombre`: `string`; \}\>

Inscritos del evento en `.xlsx` — mismas columnas que exportaba el CRM anterior.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

#### Returns

`Promise`\<\{ `buffer`: `Buffer`; `nombre`: `string`; \}\>

***

### empresasParaInvitar()

> **empresasParaInvitar**(): `Promise`\<`object`[]\>

Nombres de empresas activas de la cartera, para el autocompletado del panel.

#### Returns

`Promise`\<`object`[]\>

***

### historialEmpresas()

> **historialEmpresas**(`eventoId`): `Promise`\<`Record`\<`string`, \{ `eventos`: `number`; `asistio`: `number`; \}\>\>

Historial cruzado: por cada empresa invitada al evento dado, en cuántos OTROS eventos
participó y a cuántos asistió (respuesta `asistira`). Sirve para no reinvitar de más.

#### Parameters

##### eventoId

`string`

#### Returns

`Promise`\<`Record`\<`string`, \{ `eventos`: `number`; `asistio`: `number`; \}\>\>

***

### agregarEmpresaInvitada()

> **agregarEmpresaInvitada**(`actor`, `eventoId`, `datos`): `Promise`\<[`InvitacionEmpresa`](../../../../core/entities/Evento/interfaces/InvitacionEmpresa.md)\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### datos

`object` & `Partial`\<`Pick`\<[`DatosRsvp`](../../../../core/entities/Evento/interfaces/DatosRsvp.md), `"correo"` \| `"telefono"` \| `"paraNombre"`\>\>

#### Returns

`Promise`\<[`InvitacionEmpresa`](../../../../core/entities/Evento/interfaces/InvitacionEmpresa.md)\>

***

### agregarEmpresasInvitadas()

> **agregarEmpresasInvitadas**(`actor`, `eventoId`, `datos`): `Promise`\<\{ `agregadas`: `number`; `yaEstaban`: `number`; `sobrantes`: `number`; \}\>

Agrega de golpe varias empresas de la cartera (casillas en el detalle del evento), cada una
con su contacto principal. Las que ya están invitadas o no existen se saltan. Máximo
ENVIOS\_POR\_LOTE por llamada (lecturas por petición del Worker): el JS manda lotes.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### datos

###### nombres

`string`[]

###### pases?

`number`

#### Returns

`Promise`\<\{ `agregadas`: `number`; `yaEstaban`: `number`; `sobrantes`: `number`; \}\>

***

### actualizarEmpresaInvitada()

> **actualizarEmpresaInvitada**(`actor`, `eventoId`, `invId`, `cambios`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### invId

`string`

##### cambios

`Partial`\<`Pick`\<[`InvitacionEmpresa`](../../../../core/entities/Evento/interfaces/InvitacionEmpresa.md), `"invitadoPor"` \| `"notas"` \| `"pases"` \| `"personas"` \| `"contactado"` \| `"respuesta"`\>\> & `Partial`\<`Pick`\<[`DatosRsvp`](../../../../core/entities/Evento/interfaces/DatosRsvp.md), `"correo"` \| `"telefono"` \| `"paraNombre"`\>\>

#### Returns

`Promise`\<`void`\>

***

### quitarEmpresaInvitada()

> **quitarEmpresaInvitada**(`actor`, `eventoId`, `invId`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### invId

`string`

#### Returns

`Promise`\<`void`\>

***

### agregarInvitadoExterno()

> **agregarInvitadoExterno**(`actor`, `eventoId`, `datos`): `Promise`\<[`InvitadoExterno`](../../../../core/entities/Evento/interfaces/InvitadoExterno.md)\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### datos

###### nombre?

`string`

###### fuente?

`string`

###### pases?

`number`

###### correo?

`string`

###### telefono?

`string`

#### Returns

`Promise`\<[`InvitadoExterno`](../../../../core/entities/Evento/interfaces/InvitadoExterno.md)\>

***

### cargarListaExternos()

> **cargarListaExternos**(`actor`, `eventoId`, `datos`): `Promise`\<\{ `agregados`: `number`; `repetidos`: `number`; `errores`: `string`[]; \}\>

«📄 Cargar lista» de Otros invitados: una invitación personalizada por renglón (CSV o pegado
de Excel). Se salta a quien ya está invitado (mismo correo o celular) y se informa lo que no
se pudo leer. Un solo guardado para toda la lista.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### datos

###### texto

`string`

###### pases?

`number`

###### fuente?

`string`

#### Returns

`Promise`\<\{ `agregados`: `number`; `repetidos`: `number`; `errores`: `string`[]; \}\>

***

### plantillaListaInvitados()

> **plantillaListaInvitados**(): `Promise`\<`Buffer`\<`ArrayBufferLike`\>\>

Plantilla vacía para «📄 Lista de Excel»: las columnas que entiende [leerListaInvitados](../../listaInvitados/functions/leerListaInvitados.md).

#### Returns

`Promise`\<`Buffer`\<`ArrayBufferLike`\>\>

***

### excelListaATexto()

> **excelListaATexto**(`buffer`): `Promise`\<`string`\>

Un Excel (.xlsx) de invitados → el mismo texto que si se hubiera pegado (tabuladores), para
mostrarlo en el cuadro antes de agregar. Sin renglones, avisa.

#### Parameters

##### buffer

`Buffer`

#### Returns

`Promise`\<`string`\>

***

### correoRemitente()

> **correoRemitente**(): `Promise`\<`string` \| `null`\>

De qué correo salen los correos del CRM: ahí llegan las respuestas si el evento no pone otro.

#### Returns

`Promise`\<`string` \| `null`\>

***

### cambiarEnvio()

> **cambiarEnvio**(`actor`, `eventoId`, `datos`): `Promise`\<`void`\>

«📤 Se envía desde»: WhatsApp y correo de quien manda las invitaciones de este evento.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### datos

###### whatsapp

`string`

###### correo

`string`

###### avisar?

`string`

###### contactoNombre?

`string`

#### Returns

`Promise`\<`void`\>

***

### marcarEnviadaWsp()

> **marcarEnviadaWsp**(`actor`, `eventoId`, `invId`): `Promise`\<`void`\>

💬 Se abrió el WhatsApp de un invitado con su invitación: queda marcado como enviado.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### invId

`string`

#### Returns

`Promise`\<`void`\>

***

### actualizarInvitadoExterno()

> **actualizarInvitadoExterno**(`actor`, `eventoId`, `extId`, `cambios`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### extId

`string`

##### cambios

`Partial`\<`Pick`\<[`InvitadoExterno`](../../../../core/entities/Evento/interfaces/InvitadoExterno.md), `"nombre"` \| `"notas"` \| `"pases"` \| `"personas"` \| `"contactado"` \| `"respuesta"` \| `"fuente"`\>\> & `Partial`\<`Pick`\<[`DatosRsvp`](../../../../core/entities/Evento/interfaces/DatosRsvp.md), `"correo"` \| `"telefono"` \| `"paraNombre"`\>\>

#### Returns

`Promise`\<`void`\>

***

### quitarInvitadoExterno()

> **quitarInvitadoExterno**(`actor`, `eventoId`, `extId`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### extId

`string`

#### Returns

`Promise`\<`void`\>

***

### urlAbsoluta()

> **urlAbsoluta**(`ruta`): `string`

URL completa de una ruta del sitio (para la vista previa en redes, que pide links absolutos).

#### Parameters

##### ruta

`string`

#### Returns

`string`

***

### linkInvitacion()

> **linkInvitacion**(`evento`, `inv`): `string`

#### Parameters

##### evento

[`Evento`](../../../../core/entities/Evento/classes/Evento.md)

##### inv

`Pick`\<[`DatosRsvp`](../../../../core/entities/Evento/interfaces/DatosRsvp.md), `"token"`\>

#### Returns

`string`

***

### mensajeWhatsAppInvitacion()

> **mensajeWhatsAppInvitacion**(`evento`, `inv`, `nombre`): `string`

Texto para mandar la invitación por WhatsApp (corto, con el link personal).

#### Parameters

##### evento

[`Evento`](../../../../core/entities/Evento/classes/Evento.md)

##### inv

[`DatosRsvp`](../../../../core/entities/Evento/interfaces/DatosRsvp.md) & `object`

##### nombre

`string`

#### Returns

`string`

***

### enviarInvitacion()

> **enviarInvitacion**(`actor`, `eventoId`, `invId`): `Promise`\<`void`\>

Manda por correo la invitación de UN invitado (empresa o externo).

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### invId

`string`

#### Returns

`Promise`\<`void`\>

***

### enviarInvitacionesPendientes()

> **enviarInvitacionesPendientes**(`actor`, `eventoId`): `Promise`\<\{ `enviadas`: `number`; `fallidas`: `number`; `sinCorreo`: `number`; `faltan`: `number`; \}\>

Manda la invitación a todos los que tienen correo y aún no se les ha mandado.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

#### Returns

`Promise`\<\{ `enviadas`: `number`; `fallidas`: `number`; `sinCorreo`: `number`; `faltan`: `number`; \}\>

***

### linkAbierto()

> **linkAbierto**(`evento`): `string`

El link abierto del evento (sin nombre: cada quien pone sus datos).

#### Parameters

##### evento

[`Evento`](../../../../core/entities/Evento/classes/Evento.md)

#### Returns

`string`

***

### mensajeWhatsAppLinkAbierto()

> **mensajeWhatsAppLinkAbierto**(`evento`, `nombre`): `string`

Texto para mandar el link abierto por WhatsApp.

#### Parameters

##### evento

[`Evento`](../../../../core/entities/Evento/classes/Evento.md)

##### nombre

`string`

#### Returns

`string`

***

### cargarListaDifusion()

> **cargarListaDifusion**(`actor`, `eventoId`, `texto`): `Promise`\<\{ `agregados`: `number`; `repetidos`: `number`; `errores`: `string`[]; \}\>

Carga una lista (Excel/CSV/pegado) a la lista del link abierto. Se salta a quien ya está
(mismo correo o WhatsApp). Un solo guardado.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### texto

`string`

#### Returns

`Promise`\<\{ `agregados`: `number`; `repetidos`: `number`; `errores`: `string`[]; \}\>

***

### agregarADifusion()

> **agregarADifusion**(`actor`, `eventoId`, `datos`): `Promise`\<`void`\>

Agrega a UNA persona (capturada a mano) a la lista del link abierto.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### datos

###### nombre

`string`

###### correo

`string`

###### telefono

`string`

#### Returns

`Promise`\<`void`\>

***

### quitarDeDifusion()

> **quitarDeDifusion**(`actor`, `eventoId`, `id`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### id

`string`

#### Returns

`Promise`\<`void`\>

***

### vaciarDifusion()

> **vaciarDifusion**(`actor`, `eventoId`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

#### Returns

`Promise`\<`void`\>

***

### marcarDifusionWsp()

> **marcarDifusionWsp**(`actor`, `eventoId`, `id`): `Promise`\<`void`\>

💬 Se abrió el WhatsApp de alguien de la lista con el link abierto.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### id

`string`

#### Returns

`Promise`\<`void`\>

***

### enviarDifusionCorreo()

> **enviarDifusionCorreo**(`actor`, `eventoId`, `id`): `Promise`\<`void`\>

✉️ Manda el link abierto por correo a UNA persona de la lista.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### id

`string`

#### Returns

`Promise`\<`void`\>

***

### enviarDifusionPendientes()

> **enviarDifusionPendientes**(`actor`, `eventoId`): `Promise`\<\{ `enviadas`: `number`; `fallidas`: `number`; `faltan`: `number`; \}\>

✉️ Manda el link abierto a quien tiene correo y aún no se le manda (ENVIOS\_POR\_LOTE por clic).

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

#### Returns

`Promise`\<\{ `enviadas`: `number`; `fallidas`: `number`; `faltan`: `number`; \}\>

***

### asegurarLinksInvitados()

> **asegurarLinksInvitados**(`evento`): `Promise`\<`void`\>

Las invitaciones de antes de esta función no tienen link: se les da al abrir el evento.

#### Parameters

##### evento

[`Evento`](../../../../core/entities/Evento/classes/Evento.md)

#### Returns

`Promise`\<`void`\>

***

### abrirInvitacion()

> **abrirInvitacion**(`eventoId`, `token`, `vistaStaff?`): `Promise`\<\{ `evento`: [`Evento`](../../../../core/entities/Evento/classes/Evento.md); `nombre`: `string`; `inv`: [`InvitacionEmpresa`](../../../../core/entities/Evento/interfaces/InvitacionEmpresa.md) \| [`InvitadoExterno`](../../../../core/entities/Evento/interfaces/InvitadoExterno.md); \}\>

Abre la invitación personal (sin sesión). Registra la primera apertura.

#### Parameters

##### eventoId

`string`

##### token

`string`

##### vistaStaff?

`boolean` = `false`

El equipo revisando la invitación: no cuenta como «abierta». (En borrador también funciona: sirve para probar.)

#### Returns

`Promise`\<\{ `evento`: [`Evento`](../../../../core/entities/Evento/classes/Evento.md); `nombre`: `string`; `inv`: [`InvitacionEmpresa`](../../../../core/entities/Evento/interfaces/InvitacionEmpresa.md) \| [`InvitadoExterno`](../../../../core/entities/Evento/interfaces/InvitadoExterno.md); \}\>

***

### responderInvitacion()

> **responderInvitacion**(`eventoId`, `token`, `resp`): `Promise`\<\{ `evento`: [`Evento`](../../../../core/entities/Evento/classes/Evento.md); `nombre`: `string`; `inv`: [`InvitacionEmpresa`](../../../../core/entities/Evento/interfaces/InvitacionEmpresa.md) \| [`InvitadoExterno`](../../../../core/entities/Evento/interfaces/InvitadoExterno.md); \}\>

El invitado contesta desde su link personal.

#### Parameters

##### eventoId

`string`

##### token

`string`

##### resp

[`RespuestaRsvp`](../../../../core/entities/Evento/interfaces/RespuestaRsvp.md)

#### Returns

`Promise`\<\{ `evento`: [`Evento`](../../../../core/entities/Evento/classes/Evento.md); `nombre`: `string`; `inv`: [`InvitacionEmpresa`](../../../../core/entities/Evento/interfaces/InvitacionEmpresa.md) \| [`InvitadoExterno`](../../../../core/entities/Evento/interfaces/InvitadoExterno.md); \}\>

***

### actualizarFlayer()

> **actualizarFlayer**(`actor`, `eventoId`, `input`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

##### input

###### contentType

`string`

###### base64

`string`

#### Returns

`Promise`\<`void`\>

***

### eliminarFlayer()

> **eliminarFlayer**(`actor`, `eventoId`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### eventoId

`string`

#### Returns

`Promise`\<`void`\>

***

### listaNegraTodos()

> **listaNegraTodos**(): `Promise`\<[`EntradaListaNegra`](../../../../core/entities/Inscripcion/interfaces/EntradaListaNegra.md)[]\>

#### Returns

`Promise`\<[`EntradaListaNegra`](../../../../core/entities/Inscripcion/interfaces/EntradaListaNegra.md)[]\>

***

### agregarListaNegra()

> **agregarListaNegra**(`actor`, `email`, `motivo?`, `telefono?`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### email

`string`

##### motivo?

`string`

##### telefono?

`string`

#### Returns

`Promise`\<`void`\>

***

### quitarListaNegra()

> **quitarListaNegra**(`actor`, `email`): `Promise`\<`void`\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### email

`string`

#### Returns

`Promise`\<`void`\>

***

### registrarPublico()

> **registrarPublico**(`input`): `Promise`\<[`Inscripcion`](../../../../core/entities/Inscripcion/interfaces/Inscripcion.md)\>

#### Parameters

##### input

[`RegistroPublicoInput`](../interfaces/RegistroPublicoInput.md)

#### Returns

`Promise`\<[`Inscripcion`](../../../../core/entities/Inscripcion/interfaces/Inscripcion.md)\>

***

### reenviarLinkPublico()

> **reenviarLinkPublico**(`eventoId`, `email`): `Promise`\<`void`\>

Reenvía la confirmación si el correo ya está registrado en el evento — respuesta genérica
 a propósito (no revela si el correo existe o no, para no facilitar enumeración).

#### Parameters

##### eventoId

`string`

##### email

`string`

#### Returns

`Promise`\<`void`\>

***

### procesarWebhookBrevo()

> **procesarWebhookBrevo**(`payload`): `Promise`\<\{ `actualizada`: `boolean`; \}\>

#### Parameters

##### payload

###### event?

`string`

###### email?

`string`

###### tag?

`string`

###### tags?

`string`[]

#### Returns

`Promise`\<\{ `actualizada`: `boolean`; \}\>

***

### enviarRecordatorios()

> **enviarRecordatorios**(): `Promise`\<\{ `eventos`: `number`; `correos`: `number`; \}\>

#### Returns

`Promise`\<\{ `eventos`: `number`; `correos`: `number`; \}\>

***

### enviarSeguimiento()

> **enviarSeguimiento**(): `Promise`\<\{ `eventos`: `number`; `correos`: `number`; \}\>

Mensaje de seguimiento por correo tras el evento — opcional a propósito (vacío = no se
manda, evento por evento), horas configurables después de `fechaHora` (default 24h). Mismo
patrón que [enviarRecordatorios](#enviarrecordatorios) (marca `recordatoriosEnviados` para no repetir).

#### Returns

`Promise`\<\{ `eventos`: `number`; `correos`: `number`; \}\>
