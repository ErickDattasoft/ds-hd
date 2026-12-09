[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/dashboard/ObtenerMetricasService](../README.md) / ObtenerMetricasService

# Class: ObtenerMetricasService

Caso de uso: métricas del dashboard, acotadas al alcance del actor.

## Constructors

### Constructor

> **new ObtenerMetricasService**(`ticketQueries`, `cotizaciones`, `eventos`, `tareas`, `bitacora`, `clock`, `empresas`, `versiones`, `ticketsPublicos`, `contactos?`, `avisar?`, `inscripciones?`): `ObtenerMetricasService`

#### Parameters

##### ticketQueries

[`ITicketQueries`](../../../../core/ports/repositories/ITicketQueries/interfaces/ITicketQueries.md)

##### cotizaciones

[`ICotizacionRepository`](../../../../core/ports/repositories/ICotizacionRepository/interfaces/ICotizacionRepository.md)

##### eventos

[`IEventoRepository`](../../../../core/ports/repositories/IEventoRepository/interfaces/IEventoRepository.md)

##### tareas

[`ITareaRepository`](../../../../core/ports/repositories/ISeguimientoRepository/interfaces/ITareaRepository.md)

##### bitacora

[`IBitacoraRepository`](../../../../core/ports/repositories/IBitacoraRepository/interfaces/IBitacoraRepository.md)

##### clock

[`IClock`](../../../../core/ports/services/IClock/interfaces/IClock.md)

##### empresas

[`IEmpresaRepository`](../../../../core/ports/repositories/IEmpresaRepository/interfaces/IEmpresaRepository.md)

##### versiones

[`IVersionRepository`](../../../../core/ports/repositories/IVersionRepository/interfaces/IVersionRepository.md)

##### ticketsPublicos

[`ITicketPublicoRepository`](../../../../core/ports/repositories/ITicketPublicoRepository/interfaces/ITicketPublicoRepository.md)

##### contactos?

[`IContactoRepository`](../../../../core/ports/repositories/IContactoRepository/interfaces/IContactoRepository.md)

##### avisar?

[`AvisarEmpresasService`](../../../empresas/AvisarEmpresasService/classes/AvisarEmpresasService.md)

##### inscripciones?

[`IInscripcionRepository`](../../../../core/ports/repositories/IEventoRepository/interfaces/IInscripcionRepository.md)

Registros del link abierto de cada evento (sin él, la tarjeta solo cuenta invitaciones).

#### Returns

`ObtenerMetricasService`

## Methods

### ejecutar()

> **ejecutar**(`actor`, `opciones?`): `Promise`\<[`Metricas`](../interfaces/Metricas.md)\>

#### Parameters

##### actor

[`SessionUser`](../../../shared/SessionUser/interfaces/SessionUser.md)

##### opciones?

###### mesesGrafica?

`number`

#### Returns

`Promise`\<[`Metricas`](../interfaces/Metricas.md)\>
