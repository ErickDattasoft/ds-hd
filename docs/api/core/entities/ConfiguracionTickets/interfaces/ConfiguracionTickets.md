[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/ConfiguracionTickets](../README.md) / ConfiguracionTickets

# Interface: ConfiguracionTickets

Catálogos configurables del módulo de tickets (documento `configuracion/tickets`).

## Properties

### tipos

> **tipos**: `string`[]

***

### sistemas

> **sistemas**: `string`[]

***

### grupos

> **grupos**: `string`[]

***

### distribuidores?

> `optional` **distribuidores?**: `string`[]

Distribuidores que atienden tickets (DATTASOFT siempre va primero; ver `distribuidoresDe`).

***

### estados

> **estados**: `string`[]

***

### prioridades

> **prioridades**: `string`[]

***

### slaHoras

> **slaHoras**: `Record`\<`string`, `number`\>

Horas objetivo de SLA por prioridad.

***

### tiposFacturables

> **tiposFacturables**: `string`[]

Tipos de ticket que ameritan facturación.

***

### facturacion?

> `optional` **facturacion?**: `string`[]

Estados de facturación que se pueden elegir (editable; ver `opcionesFacturacion`).

***

### estadoInicial

> **estadoInicial**: `string`

Estado con el que nace un ticket nuevo.

***

### correosNotificacion

> **correosNotificacion**: `string`[]

Correos que se notifican al llegar un ticket del portal público.

***

### predeterminados?

> `optional` **predeterminados?**: [`PredeterminadosTicket`](PredeterminadosTicket.md)

Valores con los que nace el formulario de ticket nuevo (⭐ en Configuración → Tickets).

***

### avisarClienteEstados?

> `optional` **avisarClienteEstados?**: `string`[]

Estados que, al aplicarse, mandan un correo de avance al cliente. Resuelto y cerrado ya
avisan siempre (con la encuesta), así que aquí se marcan los intermedios ("En proceso").

***

### respuestas?

> `optional` **respuestas?**: [`RespuestaGuardada`](RespuestaGuardada.md)[]

Respuestas guardadas (macros) que se insertan al redactar.

***

### avisosCierre?

> `optional` **avisosCierre?**: [`AvisoCierre`](AvisoCierre.md)[]

Quién recibe los avisos de cierre y de facturado, persona por persona. Sin definir (nadie lo
ha guardado aún) = la lista `correosNotificacion` recibe los dos, como antes.

***

### avisosCliente?

> `optional` **avisosCliente?**: [`AvisosCliente`](AvisosCliente.md)

👤 Qué correos AUTOMÁTICOS le llegan al cliente. Sin definir = todos (como antes). Las
respuestas que se le escriben en «💬 Respuestas al cliente» siempre le llegan.
