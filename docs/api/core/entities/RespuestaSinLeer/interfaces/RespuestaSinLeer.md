[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/RespuestaSinLeer](../README.md) / RespuestaSinLeer

# Interface: RespuestaSinLeer

Respuesta de un cliente pendiente de leer (`respuestas_sin_leer/{ticketId}`). Es el «🔔 buzón»
del CRM: una por ticket (la última respuesta pisa a la anterior). Se lleva **por persona**: al
abrir el ticket se anota en `leidaPor` y deja de contar solo para quien lo abrió; los demás la
siguen viendo. Se borra cuando alguien del equipo le contesta al cliente, o sola a los
[DIAS\_RESPUESTA\_SIN\_LEER](../variables/DIAS_RESPUESTA_SIN_LEER.md) días.

Guarda una copia de los campos de asignación del ticket para filtrar por alcance de agente sin
tener que leer cada ticket en cada página.

## Properties

### ticketId

> **ticketId**: `string`

***

### numero

> **numero**: `number`

***

### asunto

> **asunto**: `string`

***

### empresaNombre

> **empresaNombre**: `string` \| `null`

***

### autorNombre

> **autorNombre**: `string`

Quién respondió (nombre o correo).

***

### extracto

> **extracto**: `string`

Inicio del mensaje, para el listado.

***

### at

> **at**: `Date`

***

### agenteAsignadoUid

> **agenteAsignadoUid**: `string` \| `null`

***

### agenteAsignadoNombre

> **agenteAsignadoNombre**: `string` \| `null`

***

### canalizadoA

> **canalizadoA**: `string` \| `null`

***

### distribuidor

> **distribuidor**: `string`

Distribuidor del ticket (para que la gente de otro distribuidor solo vea las suyas).

***

### leidaPor?

> `optional` **leidaPor?**: `object`[]

Quiénes del equipo ya la leyeron (abrieron el ticket después de que llegó).

#### uid

> **uid**: `string`

#### nombre

> **nombre**: `string`

***

### paraUid?

> `optional` **paraUid?**: `string` \| `null`

👥 Aviso de un COMPAÑERO (no del cliente): alguien del equipo escribió en un ticket asignado a
otra persona. Solo lo ve esa persona (`paraUid`) y se quita cuando ella abre el ticket.

***

### tipoNota?

> `optional` **tipoNota?**: `"publica"` \| `"interna"` \| `null`

«nota interna» o «respuesta al cliente» (solo en avisos de compañero).
