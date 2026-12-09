[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/configuracion/ConfiguracionTicketsService](../README.md) / ConfiguracionTicketsService

# Class: ConfiguracionTicketsService

Casos de uso: leer y actualizar los catálogos del módulo de tickets.

## Constructors

### Constructor

> **new ConfiguracionTicketsService**(`repo`, `logger`, `usuarios?`, `tickets?`): `ConfiguracionTicketsService`

#### Parameters

##### repo

[`IConfiguracionRepository`](../../../../core/ports/repositories/IConfiguracionRepository/interfaces/IConfiguracionRepository.md)

##### logger

[`ILogger`](../../../../core/ports/services/ILogger/interfaces/ILogger.md)

##### usuarios?

[`IUsuarioRepository`](../../../../core/ports/repositories/IUsuarioRepository/interfaces/IUsuarioRepository.md)

##### tickets?

[`ITicketRepository`](../../../../core/ports/repositories/ITicketRepository/interfaces/ITicketRepository.md)

#### Returns

`ConfiguracionTicketsService`

## Methods

### agentesAsignables()

> **agentesAsignables**(): `Promise`\<`object`[]\>

Quiénes pueden ser el agente predeterminado (los mismos que se pueden asignar a un ticket).

#### Returns

`Promise`\<`object`[]\>

***

### cambiarEstadoDeTickets()

> **cambiarEstadoDeTickets**(`actor`, `de`, `a`): `Promise`\<`number`\>

Pasa los tickets con un estado que ya no está en el catálogo (`de`, sin importar mayúsculas) al estado `a`.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### de

`string`

##### a

`string`

#### Returns

`Promise`\<`number`\>

***

### obtener()

> **obtener**(): `Promise`\<[`ConfiguracionTickets`](../../../../core/entities/ConfiguracionTickets/interfaces/ConfiguracionTickets.md)\>

#### Returns

`Promise`\<[`ConfiguracionTickets`](../../../../core/entities/ConfiguracionTickets/interfaces/ConfiguracionTickets.md)\>

***

### actualizar()

> **actualizar**(`input`): `Promise`\<\{ `ticketsRenombrados`: `number`; \}\>

#### Parameters

##### input

###### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

###### tipos

`string`

###### sistemas

`string`

###### grupos

`string`

###### distribuidores?

`string`

Un distribuidor por línea; DATTASOFT se agrega solo si falta.

###### estados

`string`

###### prioridades

`string`

###### tiposFacturables

`string`

###### facturacion?

`string`

Estados de facturación, uno por línea.

###### estadoInicial

`string`

###### correosNotificacion

`string`

###### slaHoras

`Record`\<`string`, `string` \| `number`\>

###### predeterminados?

[`PredeterminadosTicket`](../../../../core/entities/ConfiguracionTickets/interfaces/PredeterminadosTicket.md)

###### respuestas?

`string`

###### avisarClienteEstados?

`string`[]

Estados marcados para avisar al cliente.

###### avisosCierre?

[`AvisoCierre`](../../../../core/entities/ConfiguracionTickets/interfaces/AvisoCierre.md)[]

Quién recibe los avisos de cerrado y de facturado; sin definir = se queda lo guardado.

###### avisosCliente?

[`AvisosCliente`](../../../../core/entities/ConfiguracionTickets/interfaces/AvisosCliente.md)

👤 Qué correos automáticos le llegan al cliente (sin mandar = se quedan como estaban).

###### renombresEstados?

`Record`\<`string`, `string`\>

Estados renombrados en su renglón (nombre anterior → nuevo): los tickets que lo tienen se pasan al nuevo.

#### Returns

`Promise`\<\{ `ticketsRenombrados`: `number`; \}\>
