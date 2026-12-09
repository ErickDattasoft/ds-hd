[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/dashboard/ObtenerMetricasService](../README.md) / ResumenEventoDashboard

# Interface: ResumenEventoDashboard

Lo que la tarjeta «Próximos eventos» enseña de cada evento, para no tener que entrar a él.

## Properties

### id

> **id**: `string`

***

### titulo

> **titulo**: `string`

***

### fechaHora

> **fechaHora**: `Date`

***

### borrador

> **borrador**: `boolean`

***

### tipo

> **tipo**: `string`

***

### dias

> **dias**: `number`

Días completos que faltan (0 = hoy).

***

### lugar

> **lugar**: `string` \| `null`

***

### pideConfirmacion

> **pideConfirmacion**: `boolean`

Felicitaciones y comunicados no piden confirmar: solo se enseña a cuántos se mandó.

***

### invitados

> **invitados**: `number`

***

### asistiran

> **asistiran**: `number`

***

### noAsistiran

> **noAsistiran**: `number`

***

### pendientes

> **pendientes**: `number`

***

### abiertas

> **abiertas**: `number`

***

### registradosLink

> **registradosLink**: `number`

Registrados por el link abierto (todos, digan que sí o no).

***

### van

> **van**: `number`

Personas que van: confirmados con nombre + los «Sí» del link, cada quien con sus acompañantes.
