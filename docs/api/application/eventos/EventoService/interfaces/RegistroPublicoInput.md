[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/eventos/EventoService](../README.md) / RegistroPublicoInput

# Interface: RegistroPublicoInput

Datos del formulario público de registro a un evento/webinar.

## Properties

### eventoId

> **eventoId**: `string`

***

### nombre

> **nombre**: `string`

***

### email

> **email**: `string`

***

### telefono?

> `optional` **telefono?**: `string`

***

### empresa?

> `optional` **empresa?**: `string`

***

### asistira?

> `optional` **asistira?**: `string`

"Sí" / "No" / "Tal vez".

***

### personas?

> `optional` **personas?**: `number`

Cuántos van con este registro (solo si el evento permite más de 1).

***

### usaSistema?

> `optional` **usaSistema?**: `string`

Solo tiene sentido si el evento tiene `sistema`.

***

### fuente?

> `optional` **fuente?**: `string`

***

### deseaCanalWhatsapp?

> `optional` **deseaCanalWhatsapp?**: `boolean`

***

### captchaToken?

> `optional` **captchaToken?**: `string`

***

### ip?

> `optional` **ip?**: `string`
