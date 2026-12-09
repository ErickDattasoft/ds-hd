[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/Evento](../README.md) / normalizarLinkComunicado

# Function: normalizarLinkComunicado()

> **normalizarLinkComunicado**(`v`): `string` \| `null`

Limpia el link pegado de un comunicado: sin espacios y con `https://` si venía sin él
(«www.contpaqi.com/…»). Vacío = `null`. Lanza `ValidationError` si no parece un link.

## Parameters

### v

`string` \| `null` \| `undefined`

## Returns

`string` \| `null`
