[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/tickets/RespuestasSinLeerService](../README.md) / RespuestasSinLeerService

# Class: RespuestasSinLeerService

Buzón «🔔 Respuestas» del back-office: avisa dentro del CRM (no solo por correo) que un cliente
contestó en un ticket. Se marca al llegar la respuesta y se limpia al abrir el ticket.

Nunca rompe el flujo que lo llama: si Firestore falla, la respuesta ya quedó guardada como nota
y el aviso por correo sigue saliendo.

## Constructors

### Constructor

> **new RespuestasSinLeerService**(`repo`, `logger`): `RespuestasSinLeerService`

#### Parameters

##### repo

[`IRespuestaSinLeerRepository`](../../../../core/ports/repositories/IRespuestaSinLeerRepository/interfaces/IRespuestaSinLeerRepository.md)

##### logger

[`ILogger`](../../../../core/ports/services/ILogger/interfaces/ILogger.md)

#### Returns

`RespuestasSinLeerService`

## Methods

### registrar()

> **registrar**(`ticket`, `autorNombre`, `cuerpo`, `at`): `Promise`\<`void`\>

#### Parameters

##### ticket

[`Ticket`](../../../../core/entities/Ticket/classes/Ticket.md)

##### autorNombre

`string`

##### cuerpo

`string`

##### at

`Date`

#### Returns

`Promise`\<`void`\>

***

### registrarDeCompanero()

> **registrarDeCompanero**(`ticket`, `autor`, `cuerpo`, `tipoNota`, `at`): `Promise`\<`void`\>

👥 Un compañero escribió (respuesta o nota interna) en un ticket asignado a OTRA persona: a
esa persona le llega el aviso en su campana. Quien escribe en su propio ticket no se avisa.

#### Parameters

##### ticket

[`Ticket`](../../../../core/entities/Ticket/classes/Ticket.md)

##### autor

###### uid

`string`

###### nombre

`string`

##### cuerpo

`string`

##### tipoNota

`"publica"` \| `"interna"`

##### at

`Date`

#### Returns

`Promise`\<`void`\>

***

### marcarLeida()

> **marcarLeida**(`ticketId`): `Promise`\<`void`\>

Alguien del equipo ya le contestó al cliente: el aviso se quita para todos.

#### Parameters

##### ticketId

`string`

#### Returns

`Promise`\<`void`\>

***

### marcarLeidaPor()

> **marcarLeidaPor**(`ticketId`, `persona`): `Promise`\<`void`\>

Esta persona abrió el ticket: deja de contarle a ella (los demás lo siguen viendo).

#### Parameters

##### ticketId

`string`

##### persona

`Pick`\<[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md), `"uid"` \| `"nombre"`\>

#### Returns

`Promise`\<`void`\>

***

### listarPara()

> **listarPara**(`actor`): `Promise`\<[`RespuestaSinLeer`](../../../../core/entities/RespuestaSinLeer/interfaces/RespuestaSinLeer.md)[]\>

Las que el actor puede abrir y AÚN NO HA LEÍDO él, la más reciente primero.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

#### Returns

`Promise`\<[`RespuestaSinLeer`](../../../../core/entities/RespuestaSinLeer/interfaces/RespuestaSinLeer.md)[]\>

***

### listarVisibles()

> **listarVisibles**(`actor`): `Promise`\<[`RespuestaSinLeer`](../../../../core/entities/RespuestaSinLeer/interfaces/RespuestaSinLeer.md)[]\>

Todas las que el actor puede abrir (leídas o no por él), para ver quién ya las leyó.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

#### Returns

`Promise`\<[`RespuestaSinLeer`](../../../../core/entities/RespuestaSinLeer/interfaces/RespuestaSinLeer.md)[]\>

***

### marcarTodasLeidas()

> **marcarTodasLeidas**(`actor`): `Promise`\<`number`\>

Marca como leídas (para el actor) todas las que ve.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

#### Returns

`Promise`\<`number`\>
