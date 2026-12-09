[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/configuracion/ImagenesRespaldoService](../README.md) / ImagenesRespaldoService

# Class: ImagenesRespaldoService

Los archivos de los tickets (imágenes pegadas o adjuntas, y también PDF, XML, Excel…) no van
en el JSON del respaldo: viven aparte, en `tickets_adjuntos`. Al respaldar se avisa qué tickets
tienen y se bajan en un .zip, cada uno con el folio de su ticket en el nombre
(`ticket-1059-1.png`, `ticket-1059-2-factura.pdf`). (El campo `imagenes` del resumen cuenta
todos los archivos del ticket; se llama así por compatibilidad con la página.)

## Constructors

### Constructor

> **new ImagenesRespaldoService**(`adjuntos`, `tickets`, `notaImagenes?`): `ImagenesRespaldoService`

#### Parameters

##### adjuntos

[`IAdjuntoTicketRepository`](../../../../core/ports/repositories/IAdjuntoTicketRepository/interfaces/IAdjuntoTicketRepository.md)

##### tickets

[`ITicketQueries`](../../../../core/ports/repositories/ITicketQueries/interfaces/ITicketQueries.md)

##### notaImagenes?

[`INotaImagenRepository`](../../../../core/ports/repositories/INotaImagenRepository/interfaces/INotaImagenRepository.md)

#### Returns

`ImagenesRespaldoService`

## Methods

### resumen()

> **resumen**(`actor`): `Promise`\<[`ResumenImagenes`](../interfaces/ResumenImagenes.md)\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

#### Returns

`Promise`\<[`ResumenImagenes`](../interfaces/ResumenImagenes.md)\>

***

### zip()

> **zip**(`actor`, `soloFolios?`, `conNotas?`): `Promise`\<`Buffer`\<`ArrayBufferLike`\>\>

Zip con los archivos de los folios indicados (todos, si no se pasa la lista) y, si se pide, las imágenes de Mis notas.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### soloFolios?

readonly `number`[]

##### conNotas?

`boolean` = `false`

#### Returns

`Promise`\<`Buffer`\<`ArrayBufferLike`\>\>
