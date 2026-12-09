[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/NotaPersonal](../README.md) / NotaImagen

# Interface: NotaImagen

Imagen pegada en una nota, con su contenido (`data:<tipo>;base64,…`). Solo la ve su dueño.

## Properties

### id

> **id**: `string`

***

### uid

> **uid**: `string`

***

### notaId

> **notaId**: `string`

***

### nombre

> **nombre**: `string`

***

### contentType

> **contentType**: `string`

***

### tamano

> **tamano**: `number`

Bytes del archivo (antes de base64).

***

### data

> **data**: `string`

`data:<contentType>;base64,<...>`.

***

### creadaEn

> **creadaEn**: `Date`
