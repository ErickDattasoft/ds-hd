[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/ports/services/IRedactorIA](../README.md) / SolicitudRedaccion

# Interface: SolicitudRedaccion

Lo que se le pide al corrector: el texto del agente y su contexto.

## Properties

### texto

> **texto**: `string`

Lo que escribió el agente (texto plano).

***

### asunto?

> `optional` **asunto?**: `string`

Asunto del ticket, solo como contexto.

***

### tips?

> `optional` **tips?**: `boolean`

Pedir también consejos de qué le falta al texto (el agente los prende/apaga).
