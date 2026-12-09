[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/NotaPersonal](../README.md) / NotaPersonal

# Interface: NotaPersonal

Nota personal tipo Sticky Notes: solo la ve quien la escribió.

## Properties

### id

> **id**: `string`

***

### texto

> **texto**: `string`

***

### color

> **color**: `"amarillo"` \| `"verde"` \| `"rosa"` \| `"morado"` \| `"azul"` \| `"gris"`

***

### creadaEn

> **creadaEn**: `Date`

***

### actualizadaEn

> **actualizadaEn**: `Date`

***

### fijada

> **fijada**: `boolean`

📌 Fijada: sale hasta arriba.

***

### recordarEn

> **recordarEn**: `string` \| `null`

⏰ Día del recordatorio («AAAA-MM-DD», hora de México) o null.

***

### eliminadaEn

> **eliminadaEn**: `Date` \| `null`

En la papelera desde esta fecha (null = activa).

***

### tickets

> **tickets**: [`TicketDeNota`](TicketDeNota.md)[]

Tickets creados a partir de esta nota (🎫 #N).

***

### imagenes

> **imagenes**: [`ImagenDeNota`](ImagenDeNota.md)[]

🖼 Imágenes pegadas en la nota.
