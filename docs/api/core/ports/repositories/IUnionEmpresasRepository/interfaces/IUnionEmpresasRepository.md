[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/ports/repositories/IUnionEmpresasRepository](../README.md) / IUnionEmpresasRepository

# Interface: IUnionEmpresasRepository

Lo que hace falta para unir una empresa duplicada con la buena: contar qué cuelga de ella y
cambiar de golpe el `empresaId` de todo eso (una consulta por colección + escrituras en lote,
por el tope de subpeticiones del Worker).

## Methods

### contarReferencias()

> **contarReferencias**(`empresaId`): `Promise`\<[`ReferenciasEmpresa`](ReferenciasEmpresa.md)\>

#### Parameters

##### empresaId

`string`

#### Returns

`Promise`\<[`ReferenciasEmpresa`](ReferenciasEmpresa.md)\>

***

### moverReferencias()

> **moverReferencias**(`deId`, `a`): `Promise`\<[`ReferenciasEmpresa`](ReferenciasEmpresa.md)\>

Pasa todo lo de `deId` a `a`. Donde el registro guarda también el nombre de la empresa
(tickets, cotizaciones, oportunidades) se pone el nuevo; el historial de avisos conserva
el nombre con el que se mandó.

#### Parameters

##### deId

`string`

##### a

###### id

`string`

###### nombre

`string`

#### Returns

`Promise`\<[`ReferenciasEmpresa`](ReferenciasEmpresa.md)\>

***

### moverReferenciasContacto()

> **moverReferenciasContacto**(`deId`, `aId`): `Promise`\<`number`\>

Pasa a `aId` los tickets, cotizaciones, tareas y seguimiento del contacto `deId`. Devuelve cuántos.

#### Parameters

##### deId

`string`

##### aId

`string`

#### Returns

`Promise`\<`number`\>
