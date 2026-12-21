---
titulo: Papelera de reciclaje
audiencia: [staff]
rol_minimo: supervisor
orden: 90
---

`/app/papelera` reúne las empresas y contactos que alguien archivó desde su pantalla de
detalle (botón **Archivar**), en vez de borrarlos.

![Papelera](../screenshots/papelera-lista.png)

## Restaurar

Cada elemento archivado tiene un botón **Restaurar** que lo regresa a su listado normal
(*Empresas* o *Contactos*) tal cual estaba, sin perder su historial ni sus relaciones (una
empresa restaurada conserva sus contactos, tickets y cotizaciones).

No hay borrado permanente desde la UI — es una papelera, no una eliminación irreversible.

## ♻️ Eliminar y reusar folio (tickets hechos por error)

Al mandar un ticket a la papelera, su folio se queda en la lista como «Ticket eliminado por
administrador» y no se vuelve a usar. Si el ticket se hizo por error y es **el último que se
creó**, en su detalle y en su menú ⋯ del listado aparece **♻️ Eliminar y reusar folio** (administrador o supervisor): lo
borra por completo (también si ya estaba en la papelera) y el **siguiente ticket nuevo vuelve a
usar ese folio**. Si son varios, bórralos del más nuevo al más viejo: al borrar uno, el botón
aparece en el anterior. No se puede deshacer.
