[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/ports/repositories/INotaPersonalRepository](../README.md) / INotaPersonalRepository

# Interface: INotaPersonalRepository

Notas personales: todas las de una persona en un documento (`notas_personales/{uid}`).

## Methods

### obtener()

> **obtener**(`uid`): `Promise`\<[`NotaPersonal`](../../../../entities/NotaPersonal/interfaces/NotaPersonal.md)[]\>

Las notas de la persona (1 lectura).

#### Parameters

##### uid

`string`

#### Returns

`Promise`\<[`NotaPersonal`](../../../../entities/NotaPersonal/interfaces/NotaPersonal.md)[]\>

***

### modificar()

> **modificar**\<`T`\>(`uid`, `cambiar`): `Promise`\<`T`\>

Lee, cambia y guarda las notas de la persona en UNA transacción: dos guardados al mismo
tiempo (texto y color, dos pestañas) ya no se pisan. `cambiar` puede lanzar para no guardar.

#### Type Parameters

##### T

`T`

#### Parameters

##### uid

`string`

##### cambiar

(`notas`) => `object`

#### Returns

`Promise`\<`T`\>

***

### guardar()

> **guardar**(`uid`, `notas`): `Promise`\<`void`\>

Reemplaza todas las notas de la persona (1 escritura; lo usa restaurar el respaldo).

#### Parameters

##### uid

`string`

##### notas

[`NotaPersonal`](../../../../entities/NotaPersonal/interfaces/NotaPersonal.md)[]

#### Returns

`Promise`\<`void`\>

***

### listarTodas()

> **listarTodas**(): `Promise`\<`object`[]\>

Las de todos, en UNA consulta (para el respaldo).

#### Returns

`Promise`\<`object`[]\>
