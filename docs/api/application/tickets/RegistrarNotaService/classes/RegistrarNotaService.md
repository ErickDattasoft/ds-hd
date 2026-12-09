[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/tickets/RegistrarNotaService](../README.md) / RegistrarNotaService

# Class: RegistrarNotaService

Caso de uso: agregar una nota (pública o interna) a un ticket.

## Constructors

### Constructor

> **new RegistrarNotaService**(`tickets`, `config`, `usuarios`, `ids`, `clock`, `email`, `logger`, `webhooks?`, `adjuntos?`, `baseUrl?`, `respuestas?`): `RegistrarNotaService`

#### Parameters

##### tickets

[`ITicketRepository`](../../../../core/ports/repositories/ITicketRepository/interfaces/ITicketRepository.md)

##### config

[`IConfiguracionRepository`](../../../../core/ports/repositories/IConfiguracionRepository/interfaces/IConfiguracionRepository.md)

##### usuarios

[`IUsuarioRepository`](../../../../core/ports/repositories/IUsuarioRepository/interfaces/IUsuarioRepository.md)

##### ids

[`IIdGenerator`](../../../../core/ports/services/IIdGenerator/interfaces/IIdGenerator.md)

##### clock

[`IClock`](../../../../core/ports/services/IClock/interfaces/IClock.md)

##### email

[`IEmailSender`](../../../../core/ports/services/IEmailSender/interfaces/IEmailSender.md)

##### logger

[`ILogger`](../../../../core/ports/services/ILogger/interfaces/ILogger.md)

##### webhooks?

[`IWebhookPublisher`](../../../../core/ports/services/IWebhookPublisher/interfaces/IWebhookPublisher.md)

##### adjuntos?

[`IAdjuntoTicketRepository`](../../../../core/ports/repositories/IAdjuntoTicketRepository/interfaces/IAdjuntoTicketRepository.md)

##### baseUrl?

`string` = `''`

URL pública del CRM: las imágenes del correo apuntan a `/adjunto/<id>`.

##### respuestas?

[`RespuestasSinLeerService`](../../RespuestasSinLeerService/classes/RespuestasSinLeerService.md)

Contestarle al cliente también quita su respuesta del buzón 🔔.

#### Returns

`RegistrarNotaService`

## Properties

### MAX\_IMAGENES

> `readonly` `static` **MAX\_IMAGENES**: `5` = `5`

Máximo de capturas por respuesta.

## Methods

### puedeModificarNota()

> `static` **puedeModificarNota**(`actor`, `nota`): `boolean`

¿Puede editar o borrar este mensaje? El autor (staff) lo suyo; un admin cualquiera
(incluidos los migrados y los que llegaron por correo).

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### nota

`Pick`\<[`NotaTicket`](../../../../core/entities/NotaTicket/interfaces/NotaTicket.md), `"autorUid"`\>

#### Returns

`boolean`

***

### editar()

> **editar**(`input`): `Promise`\<`void`\>

Cambia el texto de un mensaje de la conversación (no vuelve a mandar correo).

#### Parameters

##### input

###### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

###### ticketId

`string`

###### notaId

`string`

###### cuerpo

`string`

#### Returns

`Promise`\<`void`\>

***

### eliminar()

> **eliminar**(`input`): `Promise`\<`void`\>

Borra un mensaje de la conversación (con sus imágenes).

#### Parameters

##### input

###### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

###### ticketId

`string`

###### notaId

`string`

#### Returns

`Promise`\<`void`\>

***

### ejecutar()

> **ejecutar**(`input`): `Promise`\<[`NotaTicket`](../../../../core/entities/NotaTicket/interfaces/NotaTicket.md)\>

#### Parameters

##### input

[`RegistrarNotaInput`](../../dto/interfaces/RegistrarNotaInput.md)

#### Returns

`Promise`\<[`NotaTicket`](../../../../core/entities/NotaTicket/interfaces/NotaTicket.md)\>
