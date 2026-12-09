[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/tickets/RedactarConIAService](../README.md) / RedactarConIAService

# Class: RedactarConIAService

«✨ Corregir» del editor de tickets: propone varias redacciones; el agente elige una.

## Constructors

### Constructor

> **new RedactarConIAService**(`redactor`, `logger`): `RedactarConIAService`

#### Parameters

##### redactor

[`IRedactorIA`](../../../../core/ports/services/IRedactorIA/interfaces/IRedactorIA.md)

##### logger

[`ILogger`](../../../../core/ports/services/ILogger/interfaces/ILogger.md)

#### Returns

`RedactarConIAService`

## Methods

### proponer()

> **proponer**(`actor`, `texto`, `asunto?`, `tips?`): `Promise`\<[`ResultadoRedaccion`](../../../../core/ports/services/IRedactorIA/interfaces/ResultadoRedaccion.md)\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### texto

`string`

##### asunto?

`string` = `''`

##### tips?

`boolean` = `false`

#### Returns

`Promise`\<[`ResultadoRedaccion`](../../../../core/ports/services/IRedactorIA/interfaces/ResultadoRedaccion.md)\>
