[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/configuracion/BackupService](../README.md) / ReposExtraBackup

# Interface: ReposExtraBackup

Repositorios que el backup respalda además de los básicos (opcionales para no romper pruebas
viejas): Eventos, historial de avisos, seguimiento, pizarras de KB y filtros guardados.

## Properties

### eventos

> **eventos**: [`IEventoRepository`](../../../../core/ports/repositories/IEventoRepository/interfaces/IEventoRepository.md)

***

### inscripciones

> **inscripciones**: [`IInscripcionRepository`](../../../../core/ports/repositories/IEventoRepository/interfaces/IInscripcionRepository.md)

***

### listaNegra

> **listaNegra**: [`IListaNegraRepository`](../../../../core/ports/repositories/IEventoRepository/interfaces/IListaNegraRepository.md)

***

### avisos

> **avisos**: [`IAvisoRepository`](../../../../core/ports/repositories/IAvisoRepository/interfaces/IAvisoRepository.md)

***

### tareas

> **tareas**: [`ITareaRepository`](../../../../core/ports/repositories/ISeguimientoRepository/interfaces/ITareaRepository.md)

***

### interacciones

> **interacciones**: [`IInteraccionRepository`](../../../../core/ports/repositories/ISeguimientoRepository/interfaces/IInteraccionRepository.md)

***

### pizarras

> **pizarras**: [`IPizarraKBRepository`](../../../../core/ports/repositories/IPizarraKBRepository/interfaces/IPizarraKBRepository.md)

***

### filtros

> **filtros**: [`IFiltroGuardadoRepository`](../../../../core/ports/repositories/IFiltroGuardadoRepository/interfaces/IFiltroGuardadoRepository.md)

***

### bitacora

> **bitacora**: [`IBitacoraRepository`](../../../../core/ports/repositories/IBitacoraRepository/interfaces/IBitacoraRepository.md)

***

### notas?

> `optional` **notas?**: [`INotaPersonalRepository`](../../../../core/ports/repositories/INotaPersonalRepository/interfaces/INotaPersonalRepository.md)

🗒️ Notas personales (opcional: los tests viejos no lo pasan).

***

### ticketsPublicos?

> `optional` **ticketsPublicos?**: [`ITicketPublicoRepository`](../../../../core/ports/repositories/ITicketPublicoRepository/interfaces/ITicketPublicoRepository.md)

📥 Buzón: solicitudes de ticket (correo/formulario) que esperan revisión.

***

### solicitudesAcceso?

> `optional` **solicitudesAcceso?**: [`ISolicitudAccesoRepository`](../../../../core/ports/repositories/ISolicitudAccesoRepository/interfaces/ISolicitudAccesoRepository.md)

Solicitudes de acceso al CRM que esperan aprobación.
