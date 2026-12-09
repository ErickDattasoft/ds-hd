[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/ports/repositories/INotaImagenRepository](../README.md) / INotaImagenRepository

# Interface: INotaImagenRepository

Imágenes de las notas personales: un documento por imagen (`notas_imagenes/{id}`).

## Methods

### crear()

> **crear**(`imagen`): `Promise`\<`void`\>

#### Parameters

##### imagen

[`NotaImagen`](../../../../entities/NotaPersonal/interfaces/NotaImagen.md)

#### Returns

`Promise`\<`void`\>

***

### obtener()

> **obtener**(`id`): `Promise`\<[`NotaImagen`](../../../../entities/NotaPersonal/interfaces/NotaImagen.md) \| `null`\>

Una imagen con su contenido, o null.

#### Parameters

##### id

`string`

#### Returns

`Promise`\<[`NotaImagen`](../../../../entities/NotaPersonal/interfaces/NotaImagen.md) \| `null`\>

***

### eliminarVarias()

> **eliminarVarias**(`ids`): `Promise`\<`void`\>

Borra varias (al quitarlas de la nota o al borrar la nota para siempre).

#### Parameters

##### ids

readonly `string`[]

#### Returns

`Promise`\<`void`\>

***

### listarTodas()

> **listarTodas**(): `Promise`\<[`NotaImagen`](../../../../entities/NotaPersonal/interfaces/NotaImagen.md)[]\>

Todas, con contenido (para el .zip de imágenes del respaldo).

#### Returns

`Promise`\<[`NotaImagen`](../../../../entities/NotaPersonal/interfaces/NotaImagen.md)[]\>
