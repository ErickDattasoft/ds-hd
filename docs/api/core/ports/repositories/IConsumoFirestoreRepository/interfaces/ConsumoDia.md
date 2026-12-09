[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/ports/repositories/IConsumoFirestoreRepository](../README.md) / ConsumoDia

# Interface: ConsumoDia

Lecturas de Firestore de un día de cuota, contadas por el propio CRM.

## Properties

### dia

> **dia**: `string`

«AAAA-MM-DD» del día de cuota (medianoche del Pacífico).

***

### lecturas

> **lecturas**: `number`

***

### porHora

> **porHora**: `Record`\<`string`, `number`\>

Lecturas por hora de México («08» → 1234).
