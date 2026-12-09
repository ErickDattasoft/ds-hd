[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/Evento](../README.md) / InvitacionEmpresa

# Interface: InvitacionEmpresa

Empresa de la cartera invitada de forma dirigida a un evento (paridad con el CRM viejo).

## Extends

- [`DatosRsvp`](DatosRsvp.md)

## Properties

### token

> **token**: `string` \| `null`

Clave del link personal; `null` en invitaciones viejas hasta que se les asigna.

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`token`](DatosRsvp.md#token)

***

### pases

> **pases**: `number`

Personas que puede llevar esta invitación (incluido el invitado).

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`pases`](DatosRsvp.md#pases)

***

### personas

> **personas**: `number` \| `null`

Cuántas personas confirmó que van; `null` si no ha contestado o no asiste.

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`personas`](DatosRsvp.md#personas)

***

### respondioNombre

> **respondioNombre**: `string` \| `null`

Nombre de quien contestó desde el link (puede no ser el invitado mismo).

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`respondioNombre`](DatosRsvp.md#respondionombre)

***

### mensaje

> **mensaje**: `string` \| `null`

Mensaje que dejó al confirmar.

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`mensaje`](DatosRsvp.md#mensaje)

***

### respondioAt

> **respondioAt**: `string` \| `null`

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`respondioAt`](DatosRsvp.md#respondioat)

***

### abiertaAt

> **abiertaAt**: `string` \| `null`

Primera vez que se abrió el link personal.

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`abiertaAt`](DatosRsvp.md#abiertaat)

***

### paraNombre

> **paraNombre**: `string` \| `null`

A quién va dirigida (en empresas: su contacto principal al invitarla).

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`paraNombre`](DatosRsvp.md#paranombre)

***

### correo

> **correo**: `string` \| `null`

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`correo`](DatosRsvp.md#correo)

***

### telefono

> **telefono**: `string` \| `null`

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`telefono`](DatosRsvp.md#telefono)

***

### enviadaAt

> **enviadaAt**: `string` \| `null`

Última vez que se le mandó la invitación por correo desde el CRM.

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`enviadaAt`](DatosRsvp.md#enviadaat)

***

### enviadaWspAt

> **enviadaWspAt**: `string` \| `null`

Última vez que se abrió su WhatsApp con la invitación desde el CRM (💬).

#### Inherited from

[`DatosRsvp`](DatosRsvp.md).[`enviadaWspAt`](DatosRsvp.md#enviadawspat)

***

### id

> **id**: `string`

Id estable de la entrada (para editar/quitar sin depender del índice del arreglo).

***

### empresaId

> **empresaId**: `string` \| `null`

Empresa de la cartera, si se eligió de ahí; `null` si es un nombre suelto.

***

### empresaNombre

> **empresaNombre**: `string`

***

### sistemas

> **sistemas**: `string`[]

Sistemas contratados de la empresa, copiados al invitar (referencia rápida).

***

### invitadoPor

> **invitadoPor**: `string` \| `null`

Quién de DATTASOFT se encarga de contactarla.

***

### contactado

> **contactado**: `boolean`

Ya se le contactó/invitó.

***

### respuesta

> **respuesta**: [`RespuestaInvitacion`](../type-aliases/RespuestaInvitacion.md)

***

### notas

> **notas**: `string` \| `null`
