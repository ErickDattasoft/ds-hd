---
titulo: Empresas y contactos
audiencia: [staff]
rol_minimo: lectura
orden: 40
---

Empresas (`/app/empresas`) y contactos (`/app/contactos`) son el directorio de clientes del
CRM; casi todo lo demás (tickets, cotizaciones, seguimiento) se liga a una empresa.

![Lista de empresas](../screenshots/empresas-contactos-empresas.png)

## Empresas

Una empresa guarda RFC, razón social, datos de contacto, los **sistemas contratados**
(p. ej. CONTPAQi Contabilidad, Nóminas) y sus **vigencias** de licencia por sistema.

- **Nueva empresa** (`/app/empresas/nueva`): el nombre debe ser único.
- **Ver / Editar**: desde el detalle también ves sus contactos, tickets e interacciones
  comerciales ligadas.
- **Archivar**: no borra la empresa; la manda a la [Papelera](papelera.md), de donde se
  puede restaurar.

## Contactos

![Lista de contactos](../screenshots/empresas-contactos-contactos.png)

Cada contacto pertenece a una empresa (`empresaId` obligatorio). Un contacto marcado como
**de portal** (`esPortal`) es el que tiene o puede tener una cuenta de cliente vinculada —
eso se configura al invitarlo desde [Usuarios y permisos](usuarios-y-permisos.md), no desde
aquí directamente.

- **Borrar un contacto**: **🗑️** en su renglón, en Contactos o en la ficha de la empresa. Va a la
  Papelera (se puede recuperar) y sus tickets no se borran.
- **Nuevo contacto** (`/app/contactos/nuevo`): elige la empresa a la que pertenece.
- **Archivar**: igual que empresas, va a la papelera y es reversible.

## 🔖 Filtros guardados

En Empresas, arma la búsqueda que usas seguido (texto, sistema, filtros de pendientes…),
escríbele un nombre en «Guardar esta búsqueda como…» y da **Guardar filtro**. Queda como una
etiqueta arriba de la tabla: un clic la vuelve a aplicar y la ✕ la borra. Cada usuario tiene
los suyos.
