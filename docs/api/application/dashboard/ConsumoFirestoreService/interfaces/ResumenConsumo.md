[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/dashboard/ConsumoFirestoreService](../README.md) / ResumenConsumo

# Interface: ResumenConsumo

Resumen del consumo de hoy, listo para pintar en el Dashboard.

## Properties

### lecturas

> **lecturas**: `number`

***

### limite

> **limite**: `number`

***

### porcentaje

> **porcentaje**: `number`

0–100 (puede pasar de 100 si ya se acabó).

***

### nivel

> **nivel**: [`NivelConsumo`](../type-aliases/NivelConsumo.md)

***

### ritmoPorHora

> **ritmoPorHora**: `number`

Lecturas de la hora anterior completa (o de la actual si apenas empieza el día).

***

### horasRestantes

> **horasRestantes**: `number` \| `null`

A ese ritmo, cuántas horas quedan antes de acabarse (null si no hay ritmo).

***

### seAcabaAntesDelReinicio

> **seAcabaAntesDelReinicio**: `boolean`

¿A ese ritmo se acaba antes de que se reinicie?

***

### reinicia

> **reinicia**: `string`

«2:00 a.m.»: cuándo vuelve a empezar de cero (hora de México).

***

### anchoBarra

> **anchoBarra**: `number`

Ancho de la barra (0–100).

***

### horas

> **horas**: `object`[]

Lecturas por hora de México, para la gráfica (solo horas con consumo); `alto` en % de la hora pico.

#### hora

> **hora**: `string`

#### valor

> **valor**: `number`

#### alto

> **alto**: `number`
