[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/notas/NotasPersonalesService](../README.md) / NotasPersonalesService

# Class: NotasPersonalesService

Notas personales tipo Sticky Notes (cada quien ve solo las suyas).

## Constructors

### Constructor

> **new NotasPersonalesService**(`repo`, `ids`, `clock`, `bitacora?`, `imagenes?`): `NotasPersonalesService`

#### Parameters

##### repo

[`INotaPersonalRepository`](../../../../core/ports/repositories/INotaPersonalRepository/interfaces/INotaPersonalRepository.md)

##### ids

[`IIdGenerator`](../../../../core/ports/services/IIdGenerator/interfaces/IIdGenerator.md)

##### clock

[`IClock`](../../../../core/ports/services/IClock/interfaces/IClock.md)

##### bitacora?

[`BitacoraService`](../../../shared/BitacoraService/classes/BitacoraService.md)

##### imagenes?

[`INotaImagenRepository`](../../../../core/ports/repositories/INotaImagenRepository/interfaces/INotaImagenRepository.md)

#### Returns

`NotasPersonalesService`

## Methods

### listarTodo()

> **listarTodo**(`uid`): `Promise`\<[`NotasDePersona`](../interfaces/NotasDePersona.md)\>

Las notas de la persona repartidas en activas, con ticket y papelera (1 lectura).

#### Parameters

##### uid

`string`

#### Returns

`Promise`\<[`NotasDePersona`](../interfaces/NotasDePersona.md)\>

***

### listar()

> **listar**(`uid`): `Promise`\<[`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)[]\>

Las notas activas (sin papelera), 📌 fijadas primero.

#### Parameters

##### uid

`string`

#### Returns

`Promise`\<[`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)[]\>

***

### recordatorios()

> **recordatorios**(`uid`, `hoy`): `Promise`\<[`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)[]\>

⏰ Notas con recordatorio para hoy o atrasado (`hoy` = «AAAA-MM-DD» de México).

#### Parameters

##### uid

`string`

##### hoy

`string`

#### Returns

`Promise`\<[`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)[]\>

***

### guardar()

> **guardar**(`persona`, `datos`): `Promise`\<[`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)\>

Crea (sin `id`) o actualiza una nota. Devuelve la nota guardada. Va en transacción: si la
página manda el texto y el color al mismo tiempo, ninguno borra al otro.

#### Parameters

##### persona

[`PersonaNotas`](../interfaces/PersonaNotas.md)

##### datos

[`CambiosNota`](../interfaces/CambiosNota.md)

#### Returns

`Promise`\<[`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)\>

***

### eliminar()

> **eliminar**(`persona`, `id`): `Promise`\<`void`\>

Manda la nota a la 🗑️ papelera (se puede restaurar durante [DIAS\_PAPELERA\_NOTAS](../../../../core/entities/NotaPersonal/variables/DIAS_PAPELERA_NOTAS.md) días).

#### Parameters

##### persona

[`PersonaNotas`](../interfaces/PersonaNotas.md)

##### id

`string`

#### Returns

`Promise`\<`void`\>

***

### restaurar()

> **restaurar**(`persona`, `id`): `Promise`\<[`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)\>

Saca la nota de la papelera.

#### Parameters

##### persona

[`PersonaNotas`](../interfaces/PersonaNotas.md)

##### id

`string`

#### Returns

`Promise`\<[`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)\>

***

### borrarDefinitivo()

> **borrarDefinitivo**(`persona`, `id`): `Promise`\<`void`\>

Borra la nota para siempre (solo desde la papelera).

#### Parameters

##### persona

[`PersonaNotas`](../interfaces/PersonaNotas.md)

##### id

`string`

#### Returns

`Promise`\<`void`\>

***

### marcarTicket()

> **marcarTicket**(`persona`, `id`, `ticket`): `Promise`\<[`ImagenDeNota`](../../../../core/entities/NotaPersonal/interfaces/ImagenDeNota.md)[]\>

🎫 Anota en la nota el ticket que salió de ella (si la nota ya no existe, no pasa nada).
Devuelve las imágenes de la nota si es su PRIMER ticket (para adjuntárselas sin repetirlas
en cada ticket que salga de la misma nota); si no, una lista vacía.

#### Parameters

##### persona

[`PersonaNotas`](../interfaces/PersonaNotas.md)

##### id

`string`

##### ticket

[`TicketDeNota`](../../../../core/entities/NotaPersonal/interfaces/TicketDeNota.md)

#### Returns

`Promise`\<[`ImagenDeNota`](../../../../core/entities/NotaPersonal/interfaces/ImagenDeNota.md)[]\>

***

### agregarImagen()

> **agregarImagen**(`persona`, `notaId`, `archivo`): `Promise`\<[`ImagenDeNota`](../../../../core/entities/NotaPersonal/interfaces/ImagenDeNota.md)\>

🖼 Agrega una imagen a la nota (pegada o elegida). Se guarda aparte; la nota solo la apunta.

#### Parameters

##### persona

[`PersonaNotas`](../interfaces/PersonaNotas.md)

##### notaId

`string`

##### archivo

###### nombre

`string`

###### contentType

`string`

###### base64

`string`

#### Returns

`Promise`\<[`ImagenDeNota`](../../../../core/entities/NotaPersonal/interfaces/ImagenDeNota.md)\>

***

### imagen()

> **imagen**(`uid`, `imagenId`): `Promise`\<[`NotaImagen`](../../../../core/entities/NotaPersonal/interfaces/NotaImagen.md)\>

La imagen con su contenido, solo si es de esta persona (si no, como si no existiera).

#### Parameters

##### uid

`string`

##### imagenId

`string`

#### Returns

`Promise`\<[`NotaImagen`](../../../../core/entities/NotaPersonal/interfaces/NotaImagen.md)\>

***

### quitarImagen()

> **quitarImagen**(`persona`, `notaId`, `imagenId`): `Promise`\<`void`\>

Quita una imagen de la nota (y la borra).

#### Parameters

##### persona

[`PersonaNotas`](../interfaces/PersonaNotas.md)

##### notaId

`string`

##### imagenId

`string`

#### Returns

`Promise`\<`void`\>
