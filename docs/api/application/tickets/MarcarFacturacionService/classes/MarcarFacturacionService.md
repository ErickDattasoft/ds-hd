[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/tickets/MarcarFacturacionService](../README.md) / MarcarFacturacionService

# Class: MarcarFacturacionService

Caso de uso: cambiar el estado de facturación de un ticket (catálogo fijo).

## Constructors

### Constructor

> **new MarcarFacturacionService**(`tickets`, `config`, `ids`, `clock`, `webhooks`, `email`): `MarcarFacturacionService`

#### Parameters

##### tickets

[`ITicketRepository`](../../../../core/ports/repositories/ITicketRepository/interfaces/ITicketRepository.md)

##### config

[`IConfiguracionRepository`](../../../../core/ports/repositories/IConfiguracionRepository/interfaces/IConfiguracionRepository.md)

##### ids

[`IIdGenerator`](../../../../core/ports/services/IIdGenerator/interfaces/IIdGenerator.md)

##### clock

[`IClock`](../../../../core/ports/services/IClock/interfaces/IClock.md)

##### webhooks

[`IWebhookPublisher`](../../../../core/ports/services/IWebhookPublisher/interfaces/IWebhookPublisher.md)

##### email

[`IEmailSender`](../../../../core/ports/services/IEmailSender/interfaces/IEmailSender.md)

#### Returns

`MarcarFacturacionService`

## Methods

### ejecutar()

> **ejecutar**(`input`): `Promise`\<`void`\>

#### Parameters

##### input

###### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

###### ticketId

`string`

###### estado

`string`

###### folio?

`string`

🧾 Folio de la factura (vacío = quitarlo; sin mandar = no se toca).

###### nota?

`string`

📝 Nota al cliente de la factura (vacío = quitarla; sin mandar = no se toca).

###### avisarFolio?

`boolean`

✉️ Mandarle al cliente un correo corto con el folio (solo a él, sin copias al equipo).

#### Returns

`Promise`\<`void`\>
