[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/tickets/capturaRapida](../README.md) / separarNotas

# Function: separarNotas()

> **separarNotas**(`texto`): `string`[]

Parte el texto pegado en notas. Empieza nota nueva una línea de separación («---») o un
renglón con fecha que parece encabezado (trae « - » o va solo). Los renglones con fecha
dentro del cuerpo («se instaló el 22/10/2026») no parten la nota.

## Parameters

### texto

`string`

## Returns

`string`[]
