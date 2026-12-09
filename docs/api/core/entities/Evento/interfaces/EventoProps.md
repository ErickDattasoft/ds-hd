[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/Evento](../README.md) / EventoProps

# Interface: EventoProps

Props para construir un [Evento](../classes/Evento.md).

## Properties

### id

> **id**: `string`

***

### titulo

> **titulo**: `string`

***

### tipo?

> `optional` **tipo?**: [`TipoEvento`](../type-aliases/TipoEvento.md)

***

### estilo?

> `optional` **estilo?**: [`EstiloEvento`](../type-aliases/EstiloEvento.md) \| `null`

Diseño de la invitación; si falta, el de su tipo.

***

### esPrueba?

> `optional` **esPrueba?**: `boolean`

Evento de ejemplo (botón «🧪 Crear eventos de ejemplo»): no sale en la lista pública.

***

### urlComunicado?

> `optional` **urlComunicado?**: `string` \| `null`

Comunicado: el link que pasa CONTPAQi; la invitación (personal o abierta) lleva directo ahí.

***

### lugarNombre?

> `optional` **lugarNombre?**: `string` \| `null`

Presencial: dónde.

***

### lugarDireccion?

> `optional` **lugarDireccion?**: `string` \| `null`

***

### lugarMapsUrl?

> `optional` **lugarMapsUrl?**: `string` \| `null`

Link de Google Maps («Cómo llegar»).

***

### vestimenta?

> `optional` **vestimenta?**: `string` \| `null`

Código de vestimenta o «qué llevar».

***

### itinerario?

> `optional` **itinerario?**: [`RenglonItinerario`](RenglonItinerario.md)[]

***

### maxPersonasRegistro?

> `optional` **maxPersonasRegistro?**: `number`

Registro público (link sin nombre): cuántas personas puede anotar cada quien (1 = solo él).

***

### descripcion?

> `optional` **descripcion?**: `string` \| `null`

***

### fechaHora

> **fechaHora**: `Date`

***

### cupo?

> `optional` **cupo?**: `number`

***

### estado?

> `optional` **estado?**: [`EstadoEvento`](../type-aliases/EstadoEvento.md)

***

### urlWebinar?

> `optional` **urlWebinar?**: `string` \| `null`

***

### horasRecordatorio?

> `optional` **horasRecordatorio?**: `number`

Horas antes del evento para enviar el recordatorio.

***

### limiteRegistrosPorIp?

> `optional` **limiteRegistrosPorIp?**: `number` \| `null`

Máximo de inscripciones desde una misma IP; `null` = usar [LIMITE\_REGISTROS\_POR\_IP\_DEFECTO](../variables/LIMITE_REGISTROS_POR_IP_DEFECTO.md).

***

### invitaciones?

> `optional` **invitaciones?**: `ConRsvpOpcional`\<[`InvitacionEmpresa`](InvitacionEmpresa.md)\>[]

Empresas de la cartera invitadas de forma dirigida (los datos de RSVP son opcionales:
 las de antes de esa función, o las importadas del CRM viejo, no los traen).

***

### invitadosExternos?

> `optional` **invitadosExternos?**: `ConRsvpOpcional`\<[`InvitadoExterno`](InvitadoExterno.md)\>[]

Invitados externos (redes sociales, referidos).

***

### difusion?

> `optional` **difusion?**: `Partial`\<[`DestinatarioLink`](DestinatarioLink.md)\>[]

A quién se le manda el link abierto (pestaña «🌐 Link abierto»).

***

### flayer?

> `optional` **flayer?**: [`EventoFlayer`](EventoFlayer.md) \| `null`

Imagen promocional (poster/flayer) del evento.

***

### sistema?

> `optional` **sistema?**: `string` \| `null`

Sistema al que aplica el evento (p. ej. "Contabilidad"); dispara la pregunta "¿lo usas?"
 en el registro público y alimenta el comodín `[sistema]` de la plantilla.

***

### contactoNombre?

> `optional` **contactoNombre?**: `string` \| `null`

Contacto de referencia de ESTE evento (distinto del "invitado por" de cada invitación).

***

### contactoWhatsapp?

> `optional` **contactoWhatsapp?**: `string` \| `null`

***

### envioWhatsapp?

> `optional` **envioWhatsapp?**: `string` \| `null`

«📤 Se envía desde»: el WhatsApp que debe estar abierto en la computadora al mandar invitaciones
 (el CRM no puede elegir el número: es un recordatorio visible para quien manda).

***

### envioCorreo?

> `optional` **envioCorreo?**: `string` \| `null`

«📤 Se envía desde»: a este correo llegan las respuestas de las invitaciones por correo.

***

### avisarRegistros?

> `optional` **avisarRegistros?**: `string`[]

🔔 A quién avisar por correo cada vez que alguien se registra o contesta su invitación.
 Vacío = al correo de envío (o a quien creó el evento).

***

### plantilla?

> `optional` **plantilla?**: `string` \| `null`

Plantilla de mensaje con comodines, propia de este evento — ver [resolverPlantillaEvento](../functions/resolverPlantillaEvento.md).

***

### mensajeSeguimiento?

> `optional` **mensajeSeguimiento?**: `string` \| `null`

Mensaje de seguimiento por correo tras el evento; vacío = no se manda (opcional a propósito).

***

### horasSeguimiento?

> `optional` **horasSeguimiento?**: `number` \| `null`

Horas después del evento para el seguimiento; `null` = usar el valor por defecto (24h).

***

### creadoPorUid?

> `optional` **creadoPorUid?**: `string` \| `null`

***

### createdAt?

> `optional` **createdAt?**: `Date`

***

### updatedAt?

> `optional` **updatedAt?**: `Date`
