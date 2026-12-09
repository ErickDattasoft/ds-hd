[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/ports/repositories/ITicketRepository](../README.md) / ITicketRepository

# Interface: ITicketRepository

Persistencia (lado comando) de tickets: `tickets/{id}` + subcolecciones `notas` y `eventos`.
Las consultas de listado/tablero viven en `ITicketQueries` (ISP).

Semántica compartida por la impl Firestore y los fakes (LSP): `findById` → `null` si no
existe; `save` hace upsert por `id`.

## Methods

### findById()

> **findById**(`id`): `Promise`\<[`Ticket`](../../../../entities/Ticket/classes/Ticket.md) \| `null`\>

#### Parameters

##### id

`string`

#### Returns

`Promise`\<[`Ticket`](../../../../entities/Ticket/classes/Ticket.md) \| `null`\>

***

### findByNumero()

> **findByNumero**(`numero`): `Promise`\<[`Ticket`](../../../../entities/Ticket/classes/Ticket.md) \| `null`\>

#### Parameters

##### numero

`number`

#### Returns

`Promise`\<[`Ticket`](../../../../entities/Ticket/classes/Ticket.md) \| `null`\>

***

### save()

> **save**(`ticket`): `Promise`\<`void`\>

#### Parameters

##### ticket

[`Ticket`](../../../../entities/Ticket/classes/Ticket.md)

#### Returns

`Promise`\<`void`\>

***

### eliminar()

> **eliminar**(`id`): `Promise`\<`void`\>

Borrado permanente, incluidas notas y eventos (solo desde la papelera).

#### Parameters

##### id

`string`

#### Returns

`Promise`\<`void`\>

***

### agregarNota()

> **agregarNota**(`ticketId`, `nota`): `Promise`\<`void`\>

Guarda la nota; si es pública, marca el ticket `conPlatica`.

#### Parameters

##### ticketId

`string`

##### nota

[`NotaTicket`](../../../../entities/NotaTicket/interfaces/NotaTicket.md)

#### Returns

`Promise`\<`void`\>

***

### contarNotas()

> **contarNotas**(`ticketId`): `Promise`\<`number`\>

Cuántas notas tiene el ticket (para que el chat abierto sepa si llegó algo, a 1 lectura).

#### Parameters

##### ticketId

`string`

#### Returns

`Promise`\<`number`\>

***

### editarNota()

> **editarNota**(`ticketId`, `notaId`, `cuerpo`, `editadaEn`): `Promise`\<`void`\>

Cambia el texto de una nota y marca cuándo se editó.

#### Parameters

##### ticketId

`string`

##### notaId

`string`

##### cuerpo

`string`

##### editadaEn

`Date`

#### Returns

`Promise`\<`void`\>

***

### eliminarNota()

> **eliminarNota**(`ticketId`, `notaId`): `Promise`\<`void`\>

Borra una nota; si ya no queda ningún mensaje público, el ticket deja de contar en el 💬.

#### Parameters

##### ticketId

`string`

##### notaId

`string`

#### Returns

`Promise`\<`void`\>

***

### marcarConPlatica()

> **marcarConPlatica**(): `Promise`\<`number`\>

Relleno de una vez: marca `conPlatica` en los tickets que ya tenían mensajes públicos. Devuelve cuántos.

#### Returns

`Promise`\<`number`\>

***

### renombrarEstado()

> **renombrarEstado**(`viejo`, `nuevo`): `Promise`\<`number`\>

Cambia el estado `viejo` por `nuevo` en todos los tickets que lo tengan (renombrar en Configuración). Devuelve cuántos.

#### Parameters

##### viejo

`string`

##### nuevo

`string`

#### Returns

`Promise`\<`number`\>

***

### renombrarEstadoSinMayusculas()

> **renombrarEstadoSinMayusculas**(`viejo`, `nuevo`): `Promise`\<`number`\>

Igual, pero `viejo` sin importar mayúsculas (busca también por `estadoSlug`).

#### Parameters

##### viejo

`string`

##### nuevo

`string`

#### Returns

`Promise`\<`number`\>

***

### listarNotas()

> **listarNotas**(`ticketId`): `Promise`\<[`NotaTicket`](../../../../entities/NotaTicket/interfaces/NotaTicket.md)[]\>

#### Parameters

##### ticketId

`string`

#### Returns

`Promise`\<[`NotaTicket`](../../../../entities/NotaTicket/interfaces/NotaTicket.md)[]\>

***

### registrarEvento()

> **registrarEvento**(`ticketId`, `evento`): `Promise`\<`void`\>

#### Parameters

##### ticketId

`string`

##### evento

[`EventoTicket`](../../../../entities/NotaTicket/interfaces/EventoTicket.md)

#### Returns

`Promise`\<`void`\>

***

### listarEventos()

> **listarEventos**(`ticketId`): `Promise`\<[`EventoTicket`](../../../../entities/NotaTicket/interfaces/EventoTicket.md)[]\>

#### Parameters

##### ticketId

`string`

#### Returns

`Promise`\<[`EventoTicket`](../../../../entities/NotaTicket/interfaces/EventoTicket.md)[]\>

***

### guardarConDetalle()

> **guardarConDetalle**(`ticket`, `notas`, `eventos`): `Promise`\<`void`\>

Guarda el ticket con sus notas y eventos en UNA sola escritura.

Es para cargas masivas (importar el respaldo del CRM viejo): hacerlo documento a documento
son cientos de llamadas HTTP y la importación se corta al chocar con el tope de
subpeticiones del worker.

#### Parameters

##### ticket

[`Ticket`](../../../../entities/Ticket/classes/Ticket.md)

##### notas

[`NotaTicket`](../../../../entities/NotaTicket/interfaces/NotaTicket.md)[]

##### eventos

[`EventoTicket`](../../../../entities/NotaTicket/interfaces/EventoTicket.md)[]

#### Returns

`Promise`\<`void`\>

***

### guardarVariosConDetalle()

> **guardarVariosConDetalle**(`items`): `Promise`\<`void`\>

Muchos tickets con su detalle, en el menor número de escrituras posible.

#### Parameters

##### items

`object`[]

#### Returns

`Promise`\<`void`\>

***

### eliminarVarios()

> **eliminarVarios**(`ids`): `Promise`\<`void`\>

Borrado permanente de varios tickets (con sus notas y eventos), agrupando las llamadas.

#### Parameters

##### ids

`string`[]

#### Returns

`Promise`\<`void`\>

***

### listarDetalleTodos()

> **listarDetalleTodos**(): `Promise`\<`Map`\<`string`, \{ `notas`: [`NotaTicket`](../../../../entities/NotaTicket/interfaces/NotaTicket.md)[]; `eventos`: [`EventoTicket`](../../../../entities/NotaTicket/interfaces/EventoTicket.md)[]; \}\>\>

Notas (la conversación) y eventos (la actividad) de TODOS los tickets, por id de ticket — para
el respaldo. Dos lecturas en total, no dos por ticket (el tope de subpeticiones del worker).

#### Returns

`Promise`\<`Map`\<`string`, \{ `notas`: [`NotaTicket`](../../../../entities/NotaTicket/interfaces/NotaTicket.md)[]; `eventos`: [`EventoTicket`](../../../../entities/NotaTicket/interfaces/EventoTicket.md)[]; \}\>\>
