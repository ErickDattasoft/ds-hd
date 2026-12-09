[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/Evento](../README.md) / DestinatarioLink

# Interface: DestinatarioLink

Persona a la que se le manda el LINK ABIERTO (sin invitación personal): se carga de Excel o se
captura en la pestaña «🌐 Link abierto». Solo lleva la palomita de enviado; la respuesta llega
cuando la persona se registra en el link.

## Properties

### id

> **id**: `string`

***

### nombre

> **nombre**: `string`

***

### correo

> **correo**: `string` \| `null`

***

### telefono

> **telefono**: `string` \| `null`

***

### enviadaAt

> **enviadaAt**: `string` \| `null`

Se le mandó el link por correo desde el CRM.

***

### enviadaWspAt

> **enviadaWspAt**: `string` \| `null`

Se abrió su WhatsApp con el link desde el CRM.
