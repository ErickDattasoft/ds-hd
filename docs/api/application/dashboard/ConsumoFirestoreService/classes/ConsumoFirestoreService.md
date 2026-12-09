[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/dashboard/ConsumoFirestoreService](../README.md) / ConsumoFirestoreService

# Class: ConsumoFirestoreService

«📊 Consumo de Firebase»: cuántas de las 50 mil lecturas diarias gratuitas se llevan gastadas,
para ver venir el corte (sin cuota nadie puede entrar al CRM). Lo cuenta el propio Worker, así
que es aproximado: no incluye lo que se lee desde la consola de Firebase.

## Constructors

### Constructor

> **new ConsumoFirestoreService**(`repo`, `clock`): `ConsumoFirestoreService`

#### Parameters

##### repo

[`IConsumoFirestoreRepository`](../../../../core/ports/repositories/IConsumoFirestoreRepository/interfaces/IConsumoFirestoreRepository.md)

##### clock

[`IClock`](../../../../core/ports/services/IClock/interfaces/IClock.md)

#### Returns

`ConsumoFirestoreService`

## Methods

### hoy()

> **hoy**(): `Promise`\<[`ResumenConsumo`](../interfaces/ResumenConsumo.md)\>

#### Returns

`Promise`\<[`ResumenConsumo`](../interfaces/ResumenConsumo.md)\>
