[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/ports/repositories/ITicketQueries](../README.md) / FiltroTickets

# Interface: FiltroTickets

Filtros para listar/contar tickets.

## Properties

### estado?

> `optional` **estado?**: `string`

***

### prioridad?

> `optional` **prioridad?**: `string`

***

### grupo?

> `optional` **grupo?**: `string`

***

### agenteAsignadoUid?

> `optional` **agenteAsignadoUid?**: `string`

***

### deAgente?

> `optional` **deAgente?**: `object`

Tickets de este agente: por uid o por su nombre en "Agente" / "Canalizado a" (ver
`ticketEsDeAgente`). Se filtra en memoria.

#### uid

> **uid**: `string`

#### nombre

> **nombre**: `string`

***

### alcanceAgente?

> `optional` **alcanceAgente?**: `object`

Alcance de un agente sin `tickets:leer_todos`: los suyos (como `deAgente`) más los que nadie
tiene asignados todavía (o que tiene un admin sin canalizar, ver `ticketDisponibleParaEquipo`).
Se filtra en memoria.

#### uid

> **uid**: `string`

#### nombre

> **nombre**: `string`

#### admins?

> `optional` **admins?**: readonly `object`[]

***

### sinAsignar?

> `optional` **sinAsignar?**: `boolean`

`true` = solo sin asignar.

***

### empresaId?

> `optional` **empresaId?**: `string`

***

### solicitanteUid?

> `optional` **solicitanteUid?**: `string`

***

### canal?

> `optional` **canal?**: `string`

***

### soloAbiertos?

> `optional` **soloAbiertos?**: `boolean`

Excluye estados finales (resuelto/cerrado).

***

### soloProgramados?

> `optional` **soloProgramados?**: `boolean`

`true` = solo tickets con atención programada (agenda), ordenados por fecha/hora asc.

***

### texto?

> `optional` **texto?**: `string`

Busca en asunto, #, empresa, contacto y agente (como el buscador del CRM viejo).

***

### tipo?

> `optional` **tipo?**: `string`

***

### facturacion?

> `optional` **facturacion?**: `string`

Estado de facturación (`no_facturado`, `facturado`…).

***

### limite?

> `optional` **limite?**: `number`

***

### conPlatica?

> `optional` **conPlatica?**: `boolean`

`true` = solo los que tienen o tuvieron plática con el cliente (ver `Ticket.conPlatica`).

***

### preTicket?

> `optional` **preTicket?**: `boolean`

`true` = solo pre-tickets de la captura rápida, por revisar.

***

### distribuidor?

> `optional` **distribuidor?**: `string`

Solo tickets de este distribuidor (filtro de la lista o restricción del usuario). Los
tickets de antes del campo no lo traen y cuentan como DATTASOFT.

***

### archivado?

> `optional` **archivado?**: `boolean`

`false` (por defecto en las vistas normales) excluye tickets en la papelera.
