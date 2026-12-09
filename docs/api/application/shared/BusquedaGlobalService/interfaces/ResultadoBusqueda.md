[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/shared/BusquedaGlobalService](../README.md) / ResultadoBusqueda

# Interface: ResultadoBusqueda

Un resultado de la búsqueda global, ya listo para pintar (título + enlace).

## Properties

### tipo

> **tipo**: `"empresa"` \| `"ticket"` \| `"kb"` \| `"contacto"`

***

### etiquetaTipo

> **etiquetaTipo**: `string`

***

### titulo

> **titulo**: `string`

***

### subtitulo

> **subtitulo**: `string`

***

### href

> **href**: `string`

***

### fragmento?

> `optional` **fragmento?**: [`FragmentoKB`](../../../../core/entities/ArticuloKB/interfaces/FragmentoKB.md) \| `null`

Solo KB: el pedazo del contenido donde apareció lo buscado.

***

### vista?

> `optional` **vista?**: `string`

Solo KB: vista rápida para leer el artículo dentro de la misma ventana de Ctrl+K.
