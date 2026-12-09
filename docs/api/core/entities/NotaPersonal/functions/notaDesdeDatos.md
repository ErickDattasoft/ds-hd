[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/NotaPersonal](../README.md) / notaDesdeDatos

# Function: notaDesdeDatos()

> **notaDesdeDatos**(`n`): [`NotaPersonal`](../interfaces/NotaPersonal.md) \| `null`

Arma una nota desde datos guardados (Firestore o respaldo), con valores por defecto para lo que
falte (las notas de antes no traían fijada/recordatorio/papelera/tickets). Null si no trae id.

## Parameters

### n

`Record`\<`string`, `unknown`\> \| `null` \| `undefined`

## Returns

[`NotaPersonal`](../interfaces/NotaPersonal.md) \| `null`
