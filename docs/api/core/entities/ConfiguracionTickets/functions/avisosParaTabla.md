[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/ConfiguracionTickets](../README.md) / avisosParaTabla

# Function: avisosParaTabla()

> **avisosParaTabla**(`config`): `Required`\<[`AvisoCierre`](../interfaces/AvisoCierre.md)\>[]

Renglones para la tabla de Configuración: los guardados más quien está en «Correos de
notificación» y aún no tiene renglón, con cada casilla como funciona HOY para esa persona.

## Parameters

### config

`Pick`\<[`ConfiguracionTickets`](../interfaces/ConfiguracionTickets.md), `"avisosCierre"` \| `"correosNotificacion"`\>

## Returns

`Required`\<[`AvisoCierre`](../interfaces/AvisoCierre.md)\>[]
