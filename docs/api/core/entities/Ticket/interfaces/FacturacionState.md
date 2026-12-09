[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/Ticket](../README.md) / FacturacionState

# Interface: FacturacionState

Estado de facturación de un ticket.

## Properties

### requiere

> **requiere**: `boolean`

Si el tipo de ticket amerita facturación (p. ej. consultorías).

***

### estado

> **estado**: `string`

Catálogo fijo: no_facturado/en_proceso/facturado/garantia/no_aplica/factura_mensual/consulta_sin_costo.

***

### notificadaEn

> **notificadaEn**: `Date` \| `null`

***

### folio?

> `optional` **folio?**: `string` \| `null`

🧾 Folio de la factura (p. ej. «SER 1445»), si ya se facturó.

***

### nota?

> `optional` **nota?**: `string` \| `null`

📝 Nota para el cliente sobre la factura: sale al imprimir y en el correo del folio.
