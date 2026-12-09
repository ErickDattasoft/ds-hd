[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/Ticket](../README.md) / coincideTexto

# Function: coincideTexto()

> **coincideTexto**(`t`, `texto`): `boolean`

Búsqueda libre del listado: asunto, #, empresa, contacto y agente. Por palabras, sin
mayúsculas, acentos ni signos: «tere cazola mid» encuentra «TERE CAZOLA - MID» (cada palabra
debe estar en algún campo, en cualquier orden). Sin palabras (solo signos) no filtra.

## Parameters

### t

`Pick`\<[`Ticket`](../classes/Ticket.md), `"asunto"` \| `"numero"` \| `"empresaNombre"` \| `"contactoNombre"` \| `"agenteAsignadoNombre"`\>

### texto

`string`

## Returns

`boolean`
