[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/Evento](../README.md) / DatosRsvp

# Interface: DatosRsvp

Lo que comparte toda invitación dirigida para que el invitado confirme SOLO desde su link
personal (`/eventos/:id/i/:token`): sus pases y lo que contestó. Las fechas van como texto ISO
porque viven dentro de un arreglo en Firestore (ahí un Date regresa como Timestamp).

## Extended by

- [`InvitacionEmpresa`](InvitacionEmpresa.md)
- [`InvitadoExterno`](InvitadoExterno.md)

## Properties

### token

> **token**: `string` \| `null`

Clave del link personal; `null` en invitaciones viejas hasta que se les asigna.

***

### pases

> **pases**: `number`

Personas que puede llevar esta invitación (incluido el invitado).

***

### personas

> **personas**: `number` \| `null`

Cuántas personas confirmó que van; `null` si no ha contestado o no asiste.

***

### respondioNombre

> **respondioNombre**: `string` \| `null`

Nombre de quien contestó desde el link (puede no ser el invitado mismo).

***

### mensaje

> **mensaje**: `string` \| `null`

Mensaje que dejó al confirmar.

***

### respondioAt

> **respondioAt**: `string` \| `null`

***

### abiertaAt

> **abiertaAt**: `string` \| `null`

Primera vez que se abrió el link personal.

***

### paraNombre

> **paraNombre**: `string` \| `null`

A quién va dirigida (en empresas: su contacto principal al invitarla).

***

### correo

> **correo**: `string` \| `null`

***

### telefono

> **telefono**: `string` \| `null`

***

### enviadaAt

> **enviadaAt**: `string` \| `null`

Última vez que se le mandó la invitación por correo desde el CRM.

***

### enviadaWspAt

> **enviadaWspAt**: `string` \| `null`

Última vez que se abrió su WhatsApp con la invitación desde el CRM (💬).
