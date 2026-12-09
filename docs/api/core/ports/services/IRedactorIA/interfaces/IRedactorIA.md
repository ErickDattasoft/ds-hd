[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/ports/services/IRedactorIA](../README.md) / IRedactorIA

# Interface: IRedactorIA

Corrector con IA: devuelve varias versiones del texto sin inventar datos.

## Methods

### disponible()

> **disponible**(): `boolean`

`false` si en este entorno no hay modelo disponible (p. ej. Node local sin Workers AI).

#### Returns

`boolean`

***

### proponer()

> **proponer**(`solicitud`): `Promise`\<[`ResultadoRedaccion`](ResultadoRedaccion.md)\>

#### Parameters

##### solicitud

[`SolicitudRedaccion`](SolicitudRedaccion.md)

#### Returns

`Promise`\<[`ResultadoRedaccion`](ResultadoRedaccion.md)\>
