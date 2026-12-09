[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/ConfiguracionTickets](../README.md) / AvisoCierre

# Interface: AvisoCierre

Un renglón de «¿Quién recibe los avisos de cierre?»: a quién y cuáles de los dos.

## Properties

### correo

> **correo**: `string`

***

### cerrado

> **cerrado**: `boolean`

Copia del correo de resuelto/cerrado que se le manda al cliente.

***

### facturado

> **facturado**: `boolean`

Aviso interno «✅ Ticket #N cerrado [FACTURADO]».

***

### nuevo?

> `optional` **nuevo?**: `boolean`

🆕 Copia del correo de ticket nuevo (y reenvíos) y aviso de ticket del portal público.
Sin definir = lo que diga la lista «Correos de notificación» (como antes).

***

### respuestas?

> `optional` **respuestas?**: `boolean`

💬 Copia de las respuestas que se le mandan al cliente, y aviso cuando el cliente contesta.
Sin definir = lo que diga la lista «Correos de notificación» (como antes).

***

### avances?

> `optional` **avances?**: `boolean`

📈 Copia del aviso de avance que recibe el cliente cuando su ticket pasa a un estado intermedio
(«En proceso»…). Sin definir = igual que `respuestas` (antes iban juntos).
