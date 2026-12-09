[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/tickets/dto](../README.md) / AsignarAgenteInput

# Interface: AsignarAgenteInput

Datos para asignar un ticket a un agente.

## Properties

### actor

> **actor**: [`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

***

### ticketId

> **ticketId**: `string`

***

### agenteUid

> **agenteUid**: `string`

***

### forzar?

> `optional` **forzar?**: `boolean`

Ignora el límite de capacidad del agente.

***

### notificar?

> `optional` **notificar?**: `boolean`

`false` = no mandar el correo «asignado a ti» (p. ej. al crear el ticket con «Enviar
correo al cliente», donde el agente ya va en copia de ese correo).
