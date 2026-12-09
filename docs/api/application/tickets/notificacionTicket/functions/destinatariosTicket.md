[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/tickets/notificacionTicket](../README.md) / destinatariosTicket

# Function: destinatariosTicket()

> **destinatariosTicket**(`ticket`, `correosNotificacion`, `copiaInterna`, `listaRespuesta?`): [`DestinatariosTicket`](../interfaces/DestinatariosTicket.md)

Decide los destinatarios de un correo de ticket: va al contacto (si tiene correo), con copia
a los `correosNotificacion` de la configuración y a `copiaInterna` (agente asignado o quien
hace la acción). Si el contacto no tiene correo, el mensaje va directo a esa lista para que
no se pierda. `responderA` = primer correo de la lista de configuración.

## Parameters

### ticket

`Pick`\<[`Ticket`](../../../../core/entities/Ticket/classes/Ticket.md), `"contactoNombre"` \| `"contactoCorreo"`\> & `Partial`\<`Pick`\<[`Ticket`](../../../../core/entities/Ticket/classes/Ticket.md), `"cc"` \| `"cco"`\>\>

### correosNotificacion

readonly `string`[]

### copiaInterna

`string` \| `null`

### listaRespuesta?

readonly `string`[] = `correosNotificacion`

De dónde sale la dirección de respuesta (por defecto, la misma lista de copias).

## Returns

[`DestinatariosTicket`](../interfaces/DestinatariosTicket.md)
