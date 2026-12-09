[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/ports/repositories/IConsumoFirestoreRepository](../README.md) / IConsumoFirestoreRepository

# Interface: IConsumoFirestoreRepository

Lee el medidor de consumo que el Worker va llenando (`consumo_firestore/{dia}`).

## Methods

### delDia()

> **delDia**(`dia`): `Promise`\<[`ConsumoDia`](ConsumoDia.md) \| `null`\>

El consumo del día (1 lectura); null si todavía no hay nada anotado.

#### Parameters

##### dia

`string`

#### Returns

`Promise`\<[`ConsumoDia`](ConsumoDia.md) \| `null`\>
