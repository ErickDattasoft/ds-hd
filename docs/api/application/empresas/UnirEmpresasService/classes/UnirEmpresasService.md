[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/empresas/UnirEmpresasService](../README.md) / UnirEmpresasService

# Class: UnirEmpresasService

Une una empresa duplicada (origen) con la buena (destino): todo lo que colgaba del origen
(contactos, tickets, cotizaciones, tareas, seguimiento, cuentas del portal, avisos) pasa al
destino; los datos que al destino le faltan se toman del origen, y el origen queda archivado
(en la Papelera, de donde se puede borrar ya vacío).

## Constructors

### Constructor

> **new UnirEmpresasService**(`empresas`, `union`, `clock`, `bitacora`, `contactos`): `UnirEmpresasService`

#### Parameters

##### empresas

[`IEmpresaRepository`](../../../../core/ports/repositories/IEmpresaRepository/interfaces/IEmpresaRepository.md)

##### union

[`IUnionEmpresasRepository`](../../../../core/ports/repositories/IUnionEmpresasRepository/interfaces/IUnionEmpresasRepository.md)

##### clock

[`IClock`](../../../../core/ports/services/IClock/interfaces/IClock.md)

##### bitacora

[`BitacoraService`](../../../shared/BitacoraService/classes/BitacoraService.md)

##### contactos

[`IContactoRepository`](../../../../core/ports/repositories/IContactoRepository/interfaces/IContactoRepository.md)

#### Returns

`UnirEmpresasService`

## Methods

### contar()

> **contar**(`empresaId`): `Promise`\<[`ReferenciasEmpresa`](../../../../core/ports/repositories/IUnionEmpresasRepository/interfaces/ReferenciasEmpresa.md)\>

Cuánto cuelga de una empresa (para enseñarlo antes de unir).

#### Parameters

##### empresaId

`string`

#### Returns

`Promise`\<[`ReferenciasEmpresa`](../../../../core/ports/repositories/IUnionEmpresasRepository/interfaces/ReferenciasEmpresa.md)\>

***

### unir()

> **unir**(`actor`, `origenId`, `destinoId`): `Promise`\<[`ResultadoUnion`](../interfaces/ResultadoUnion.md)\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### origenId

`string`

##### destinoId

`string`

#### Returns

`Promise`\<[`ResultadoUnion`](../interfaces/ResultadoUnion.md)\>

***

### repetidosDe()

> **repetidosDe**(`empresaId`): `Promise`\<[`GrupoRepetido`](../../contactosRepetidos/interfaces/GrupoRepetido.md)[]\>

Contactos de la empresa que son la misma persona (para enseñar el aviso en su ficha).

#### Parameters

##### empresaId

`string`

#### Returns

`Promise`\<[`GrupoRepetido`](../../contactosRepetidos/interfaces/GrupoRepetido.md)[]\>

***

### juntarContactosRepetidos()

> **juntarContactosRepetidos**(`actor`, `empresaId`): `Promise`\<`number`\>

«🔗 Juntar contactos repetidos» de la ficha de la empresa. Devuelve cuántos se juntaron.

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### empresaId

`string`

#### Returns

`Promise`\<`number`\>

***

### completarDatos()

> `static` **completarDatos**(`destino`, `origen`): `void`

Rellena en `destino` lo que le falta con lo de `origen`; lo que ya tiene el destino se respeta.

#### Parameters

##### destino

[`Empresa`](../../../../core/entities/Empresa/classes/Empresa.md)

##### origen

[`Empresa`](../../../../core/entities/Empresa/classes/Empresa.md)

#### Returns

`void`
