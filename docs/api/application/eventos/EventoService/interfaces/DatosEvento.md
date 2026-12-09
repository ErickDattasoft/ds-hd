[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/eventos/EventoService](../README.md) / DatosEvento

# Interface: DatosEvento

Datos editables de un evento (alta o edición, uso staff).

## Properties

### titulo

> **titulo**: `string`

***

### tipo?

> `optional` **tipo?**: [`TipoEvento`](../../../../core/entities/Evento/type-aliases/TipoEvento.md)

***

### estilo?

> `optional` **estilo?**: [`EstiloEvento`](../../../../core/entities/Evento/type-aliases/EstiloEvento.md)

***

### lugarNombre?

> `optional` **lugarNombre?**: `string`

***

### lugarDireccion?

> `optional` **lugarDireccion?**: `string`

***

### lugarMapsUrl?

> `optional` **lugarMapsUrl?**: `string`

***

### vestimenta?

> `optional` **vestimenta?**: `string`

***

### itinerario?

> `optional` **itinerario?**: `string`

Un renglón por actividad: «3:00 PM - Recepción».

***

### maxPersonasRegistro?

> `optional` **maxPersonasRegistro?**: `number`

***

### descripcion?

> `optional` **descripcion?**: `string`

***

### fechaHora

> **fechaHora**: `string`

***

### cupo?

> `optional` **cupo?**: `number`

***

### urlWebinar?

> `optional` **urlWebinar?**: `string`

***

### urlComunicado?

> `optional` **urlComunicado?**: `string`

Comunicado: el link que pasa CONTPAQi.

***

### horasRecordatorio?

> `optional` **horasRecordatorio?**: `number`

***

### limiteRegistrosPorIp?

> `optional` **limiteRegistrosPorIp?**: `number` \| `null`

***

### estado?

> `optional` **estado?**: [`EstadoEvento`](../../../../core/entities/Evento/type-aliases/EstadoEvento.md)

***

### sistema?

> `optional` **sistema?**: `string`

***

### contactoNombre?

> `optional` **contactoNombre?**: `string`

***

### contactoWhatsapp?

> `optional` **contactoWhatsapp?**: `string`

***

### plantilla?

> `optional` **plantilla?**: `string`

***

### mensajeSeguimiento?

> `optional` **mensajeSeguimiento?**: `string`

***

### horasSeguimiento?

> `optional` **horasSeguimiento?**: `number` \| `null`
