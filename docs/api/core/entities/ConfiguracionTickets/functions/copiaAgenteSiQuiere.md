[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/ConfiguracionTickets](../README.md) / copiaAgenteSiQuiere

# Function: copiaAgenteSiQuiere()

> **copiaAgenteSiQuiere**(`config`, `correo`, `tipo`): `string` \| `null`

La copia al agente asignado (o a quien hace el cambio) respeta su propia casilla: si su correo
está en «¿Quién recibe qué avisos?» con ese aviso desmarcado, no se le manda. Si no está en la
tabla, la recibe como siempre (es su ticket).

## Parameters

### config

`Pick`\<[`ConfiguracionTickets`](../interfaces/ConfiguracionTickets.md), `"avisosCierre"`\>

### correo

`string` \| `null` \| `undefined`

### tipo

`"cerrado"` \| [`TipoCopiaEquipo`](../type-aliases/TipoCopiaEquipo.md)

## Returns

`string` \| `null`
