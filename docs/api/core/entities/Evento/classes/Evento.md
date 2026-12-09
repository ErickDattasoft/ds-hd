[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/Evento](../README.md) / Evento

# Class: Evento

Evento / webinar con registro público.

## Constructors

### Constructor

> **new Evento**(`props`): `Evento`

#### Parameters

##### props

[`EventoProps`](../interfaces/EventoProps.md)

#### Returns

`Evento`

## Properties

### id

> `readonly` **id**: `string`

***

### titulo

> **titulo**: `string`

***

### tipo

> **tipo**: [`TipoEvento`](../type-aliases/TipoEvento.md)

***

### estilo

> **estilo**: [`EstiloEvento`](../type-aliases/EstiloEvento.md)

***

### esPrueba

> **esPrueba**: `boolean`

***

### urlComunicado

> **urlComunicado**: `string` \| `null`

***

### lugarNombre

> **lugarNombre**: `string` \| `null`

***

### lugarDireccion

> **lugarDireccion**: `string` \| `null`

***

### lugarMapsUrl

> **lugarMapsUrl**: `string` \| `null`

***

### vestimenta

> **vestimenta**: `string` \| `null`

***

### itinerario

> **itinerario**: [`RenglonItinerario`](../interfaces/RenglonItinerario.md)[]

***

### maxPersonasRegistro

> **maxPersonasRegistro**: `number`

***

### descripcion

> **descripcion**: `string` \| `null`

***

### fechaHora

> **fechaHora**: `Date`

***

### cupo

> **cupo**: `number`

***

### estado

> **estado**: [`EstadoEvento`](../type-aliases/EstadoEvento.md)

***

### urlWebinar

> **urlWebinar**: `string` \| `null`

***

### horasRecordatorio

> **horasRecordatorio**: `number`

***

### limiteRegistrosPorIp

> **limiteRegistrosPorIp**: `number` \| `null`

***

### invitaciones

> **invitaciones**: [`InvitacionEmpresa`](../interfaces/InvitacionEmpresa.md)[]

***

### invitadosExternos

> **invitadosExternos**: [`InvitadoExterno`](../interfaces/InvitadoExterno.md)[]

***

### difusion

> **difusion**: [`DestinatarioLink`](../interfaces/DestinatarioLink.md)[]

***

### flayer

> **flayer**: [`EventoFlayer`](../interfaces/EventoFlayer.md) \| `null`

***

### sistema

> **sistema**: `string` \| `null`

***

### contactoNombre

> **contactoNombre**: `string` \| `null`

***

### contactoWhatsapp

> **contactoWhatsapp**: `string` \| `null`

***

### envioWhatsapp

> **envioWhatsapp**: `string` \| `null`

***

### envioCorreo

> **envioCorreo**: `string` \| `null`

***

### avisarRegistros

> **avisarRegistros**: `string`[]

***

### plantilla

> **plantilla**: `string` \| `null`

***

### mensajeSeguimiento

> **mensajeSeguimiento**: `string` \| `null`

***

### horasSeguimiento

> **horasSeguimiento**: `number` \| `null`

***

### creadoPorUid

> `readonly` **creadoPorUid**: `string` \| `null`

***

### createdAt

> `readonly` **createdAt**: `Date`

***

### updatedAt

> **updatedAt**: `Date`

## Accessors

### abiertoARegistro

#### Get Signature

> **get** **abiertoARegistro**(): `boolean`

##### Returns

`boolean`

***

### yaPaso

#### Get Signature

> **get** **yaPaso**(): `boolean`

La fecha del evento ya quedó atrás — para explicar por qué cerró el registro.

##### Returns

`boolean`

***

### sinCupo

#### Get Signature

> **get** **sinCupo**(): `boolean`

##### Returns

`boolean`

***

### limiteIpEfectivo

#### Get Signature

> **get** **limiteIpEfectivo**(): `number`

El tope de inscripciones por IP que aplica de verdad (el propio o el de por defecto).

##### Returns

`number`

***

### resumenInvitaciones

#### Get Signature

> **get** **resumenInvitaciones**(): [`ResumenInvitaciones`](../interfaces/ResumenInvitaciones.md)

Conteos combinados de empresas invitadas + invitados externos.

##### Returns

[`ResumenInvitaciones`](../interfaces/ResumenInvitaciones.md)

***

### pideConfirmacion

#### Get Signature

> **get** **pideConfirmacion**(): `boolean`

Las felicitaciones y los comunicados solo se leen; los demás tipos piden confirmar asistencia.

##### Returns

`boolean`

***

### esComunicado

#### Get Signature

> **get** **esComunicado**(): `boolean`

Comunicado: sus links (personal y abierto) llevan directo al link de CONTPAQi.

##### Returns

`boolean`

## Methods

### buscarPorToken()

> **buscarPorToken**(`token`): \{ `clase`: `"empresa"` \| `"externo"`; `inv`: [`InvitacionEmpresa`](../interfaces/InvitacionEmpresa.md) \| [`InvitadoExterno`](../interfaces/InvitadoExterno.md); `nombre`: `string`; \} \| `null`

Busca la invitación (empresa o externo) dueña del token.

#### Parameters

##### token

`string`

#### Returns

\{ `clase`: `"empresa"` \| `"externo"`; `inv`: [`InvitacionEmpresa`](../interfaces/InvitacionEmpresa.md) \| [`InvitadoExterno`](../interfaces/InvitadoExterno.md); `nombre`: `string`; \} \| `null`

***

### buscarInvitado()

> **buscarInvitado**(`id`): [`InvitacionEmpresa`](../interfaces/InvitacionEmpresa.md) \| [`InvitadoExterno`](../interfaces/InvitadoExterno.md) \| `null`

Busca una invitación (empresa o externo) por su id.

#### Parameters

##### id

`string`

#### Returns

[`InvitacionEmpresa`](../interfaces/InvitacionEmpresa.md) \| [`InvitadoExterno`](../interfaces/InvitadoExterno.md) \| `null`

***

### marcarEnviada()

> **marcarEnviada**(`id`, `ahora`): `void`

Registra que se le mandó la invitación por correo.

#### Parameters

##### id

`string`

##### ahora

`Date`

#### Returns

`void`

***

### marcarEnviadaWsp()

> **marcarEnviadaWsp**(`id`, `ahora`): `void`

Registra que se abrió su WhatsApp con la invitación (💬).

#### Parameters

##### id

`string`

##### ahora

`Date`

#### Returns

`void`

***

### cambiarEnvio()

> **cambiarEnvio**(`datos`): `void`

«📤 Se envía desde»: el WhatsApp y el correo de quien manda las invitaciones de este evento.

#### Parameters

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

`void`

***

### asignarTokensFaltantes()

> **asignarTokensFaltantes**(`generar`): `boolean`

Da link a las invitaciones que aún no tienen (las de antes de esta función).

#### Parameters

##### generar

() => `string`

#### Returns

`boolean`

***

### marcarAbierta()

> **marcarAbierta**(`token`, `ahora`): `boolean`

Marca que el invitado abrió su link. Solo la primera vez (devuelve si hubo cambio).

#### Parameters

##### token

`string`

##### ahora

`Date`

#### Returns

`boolean`

***

### responderInvitacion()

> **responderInvitacion**(`token`, `resp`, `ahora`): [`InvitacionEmpresa`](../interfaces/InvitacionEmpresa.md) \| [`InvitadoExterno`](../interfaces/InvitadoExterno.md)

El invitado contesta desde su link: asiste (con cuántos, hasta sus pases) o no.

#### Parameters

##### token

`string`

##### resp

[`RespuestaRsvp`](../interfaces/RespuestaRsvp.md)

##### ahora

`Date`

#### Returns

[`InvitacionEmpresa`](../interfaces/InvitacionEmpresa.md) \| [`InvitadoExterno`](../interfaces/InvitadoExterno.md)

***

### agregarEmpresaInvitada()

> **agregarEmpresaInvitada**(`entrada`): [`InvitacionEmpresa`](../interfaces/InvitacionEmpresa.md)

#### Parameters

##### entrada

###### id

`string`

###### empresaId?

`string` \| `null`

###### empresaNombre

`string`

###### sistemas?

`string`[]

###### invitadoPor?

`string` \| `null`

###### token?

`string` \| `null`

###### pases?

`number`

###### paraNombre?

`string` \| `null`

###### correo?

`string` \| `null`

###### telefono?

`string` \| `null`

#### Returns

[`InvitacionEmpresa`](../interfaces/InvitacionEmpresa.md)

***

### actualizarEmpresaInvitada()

> **actualizarEmpresaInvitada**(`id`, `cambios`): `void`

#### Parameters

##### id

`string`

##### cambios

`Partial`\<`Pick`\<[`InvitacionEmpresa`](../interfaces/InvitacionEmpresa.md), `"invitadoPor"` \| `"notas"` \| `"pases"` \| `"personas"` \| `"contactado"` \| `"respuesta"`\>\> & `Partial`\<`Pick`\<[`DatosRsvp`](../interfaces/DatosRsvp.md), `"correo"` \| `"telefono"` \| `"paraNombre"`\>\>

#### Returns

`void`

***

### quitarEmpresaInvitada()

> **quitarEmpresaInvitada**(`id`): `void`

#### Parameters

##### id

`string`

#### Returns

`void`

***

### agregarADifusion()

> **agregarADifusion**(`entrada`): [`DestinatarioLink`](../interfaces/DestinatarioLink.md)

Agrega a alguien a la lista del link abierto (necesita correo o WhatsApp).

#### Parameters

##### entrada

###### id

`string`

###### nombre?

`string`

###### correo?

`string` \| `null`

###### telefono?

`string` \| `null`

#### Returns

[`DestinatarioLink`](../interfaces/DestinatarioLink.md)

***

### buscarEnDifusion()

> **buscarEnDifusion**(`id`): [`DestinatarioLink`](../interfaces/DestinatarioLink.md)

Busca a alguien de la lista del link abierto.

#### Parameters

##### id

`string`

#### Returns

[`DestinatarioLink`](../interfaces/DestinatarioLink.md)

***

### quitarDeDifusion()

> **quitarDeDifusion**(`id`): `void`

#### Parameters

##### id

`string`

#### Returns

`void`

***

### vaciarDifusion()

> **vaciarDifusion**(): `void`

Borra toda la lista del link abierto (los registrados no se tocan).

#### Returns

`void`

***

### marcarDifusionCorreo()

> **marcarDifusionCorreo**(`id`, `ahora`): `void`

✉️ Se le mandó el link abierto por correo.

#### Parameters

##### id

`string`

##### ahora

`Date`

#### Returns

`void`

***

### marcarDifusionWsp()

> **marcarDifusionWsp**(`id`, `ahora`): `void`

💬 Se abrió su WhatsApp con el link abierto.

#### Parameters

##### id

`string`

##### ahora

`Date`

#### Returns

`void`

***

### agregarInvitadoExterno()

> **agregarInvitadoExterno**(`entrada`): [`InvitadoExterno`](../interfaces/InvitadoExterno.md)

#### Parameters

##### entrada

###### id

`string`

###### nombre?

`string`

###### fuente?

`string` \| `null`

###### token?

`string` \| `null`

###### pases?

`number`

###### correo?

`string` \| `null`

###### telefono?

`string` \| `null`

#### Returns

[`InvitadoExterno`](../interfaces/InvitadoExterno.md)

***

### actualizarInvitadoExterno()

> **actualizarInvitadoExterno**(`id`, `cambios`): `void`

#### Parameters

##### id

`string`

##### cambios

`Partial`\<`Pick`\<[`InvitadoExterno`](../interfaces/InvitadoExterno.md), `"nombre"` \| `"notas"` \| `"pases"` \| `"personas"` \| `"contactado"` \| `"respuesta"` \| `"fuente"`\>\> & `Partial`\<`Pick`\<[`DatosRsvp`](../interfaces/DatosRsvp.md), `"correo"` \| `"telefono"` \| `"paraNombre"`\>\>

#### Returns

`void`

***

### quitarInvitadoExterno()

> **quitarInvitadoExterno**(`id`): `void`

#### Parameters

##### id

`string`

#### Returns

`void`

***

### actualizarFlayer()

> **actualizarFlayer**(`flayer`): `void`

Reemplaza el flayer del evento; `null` lo quita.

#### Parameters

##### flayer

[`EventoFlayer`](../interfaces/EventoFlayer.md) \| `null`

#### Returns

`void`
