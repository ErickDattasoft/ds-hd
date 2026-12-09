[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/ConfiguracionTickets](../README.md) / correosCopia

# Function: correosCopia()

> **correosCopia**(`config`, `tipo`): `string`[]

Quién del equipo recibe copia de un tipo de correo. Parte de «Correos de notificación» y aplica
lo elegido en la tabla «¿Quién recibe qué avisos?»: una palomita quitada saca a esa persona y una
puesta la agrega. Quien no tiene renglón (o no lo ha elegido) sigue como antes.

## Parameters

### config

`Pick`\<[`ConfiguracionTickets`](../interfaces/ConfiguracionTickets.md), `"avisosCierre"` \| `"correosNotificacion"`\>

### tipo

[`TipoCopiaEquipo`](../type-aliases/TipoCopiaEquipo.md)

## Returns

`string`[]
