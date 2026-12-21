---
titulo: Mis notas y Captura rápida
audiencia: [staff]
rol_minimo: lectura
orden: 35
---

## 🗒️ Mis notas

`/app/notas` es tu borrador personal, como las notas adhesivas (Sticky Notes) de Windows:
**solo tú ves tus notas** y se guardan solas mientras escribes (el ✓ de arriba de la nota dice
que ya quedó guardada).

- **＋ Nota** crea una nota nueva; los círculos de colores le cambian el color.
- **📌** la fija hasta arriba (otra vez 📌 la desfija).
- **⏰** le pone un recordatorio: ese día la nota sale marcada en rojo y aparece en tu
  **Dashboard** en «⏰ Recordatorios de tus notas». Para quitarlo, borra la fecha.
- **🖼** le agrega imágenes (también puedes **pegar una captura con Ctrl+V** o arrastrarla a la
  nota). Se ven en miniatura; con clic se abren en grande y con la **✕** se quitan. Máximo 10 por
  nota. Si la nota pasa a ticket con **🎫 Ticket**, sus imágenes se van como **adjuntos** del
  ticket. En el respaldo van en el **.zip de imágenes**, carpeta `notas/`.
- **🔍 Buscar** filtra tus notas por lo que escribiste.
- **🗑** la manda a la **🗑️ Papelera** (abajo de la página). Durante unos segundos aparece
  **↩ Deshacer** por si fue sin querer. Desde la papelera puedes **↩ Restaurar** o **❌ borrarla
  para siempre**; las notas que llevan **30 días** en la papelera se borran solas.

### Nota rápida desde cualquier pantalla

Con **Alt + N** (o el botón **🗒️** de la barra de arriba) se abre una nota sin salir de donde
estás. Escribe y dale **💾 Guardar** (o **Ctrl + Enter**): queda en *Mis notas*. **Esc** cierra.

### De nota a ticket

El botón **🎫 Ticket** de una nota la manda a **⚡ Captura rápida**. Al crear los tickets, la nota
queda marcada con su número (**🎫 #1129**, con enlace al ticket) y pasa a la sección
**«🎫 Ya convertidas en ticket»**, para que no se capture dos veces.

## ⚡ Captura rápida

`/app/tickets/captura` convierte varias notas en tickets de una vez (útil para el trabajo que
se hizo por teléfono y se anotó a la carrera).

1. **Pega tus notas**, todas juntas. Cada una empieza con un renglón de encabezado, por ejemplo
   **«CANUL Y ASOCIADOS - ALFONSO 28/10/2026»**, y abajo lo que pasó. Si alguna no se separa
   bien, pon una línea con `---` entre notas.
2. Dale **🔍 Separar y revisar**. Todavía **no se crea nada**: sale una tabla con lo que el CRM
   reconoció (empresa, contacto, distribuidor, agente, fecha y sistema). Corrige lo que haga falta.
   - El **distribuidor** sale del encabezado: si dice **ALFONSO** (o TONY, XELCRON…, los de
     *Configuración → Tickets*), el ticket es de ese distribuidor; también entre paréntesis,
     como «ESPADAS VERA 15/10/2026 (Alfonso)». Si no dice ninguno, queda DATTASOFT.
   - El **agente** es el que dice la nota; si no dice, quien inició sesión (o el que elijas en
     «Agente si la nota no dice»).
   - **Empresa que todavía no das de alta**: escribe su nombre igual. Sale en azul
     **🆕 Sin empresa creada** (ver abajo).
   - **📝 Ver / editar descripción** muestra lo que se guarda en el ticket.
   - La **fecha** del ticket es la de la nota (nunca en el futuro).
3. **✅ Crear tickets marcados**. Se crean uno por uno **📝 EN REVISIÓN**, con tu **firma** (la del
   agente asignado) al final de la descripción, y **sin mandar ningún correo**.

Los tickets EN REVISIÓN se ven en *Tickets* con el botón **📝 En revisión**. Ábrelos: arriba sale
el aviso y abajo la descripción completa (lo que le llegaría al cliente). Si hay que corregir
algo, usa **✏️ Editar** (guardar **no** quita «En revisión») y regresa. Después elige:

- **✅ Aceptar y enviar correo al cliente**: le manda el correo del ticket y queda como ticket
  normal. Solo aparece si el ticket tiene correo de contacto y su empresa ya existe.
- **✅ Aceptar sin correo**: queda como ticket normal sin escribirle al cliente.

En **✏️ Editar** de un ticket EN REVISIÓN puedes corregir y aceptar en un solo paso:
**💾 Guardar y enviar correo** (guarda, acepta y le manda el correo), **💾 Guardar sin correo**
(guarda y acepta sin escribirle) o **💾 Solo guardar** (guarda y sigue en revisión).

Desde el listado, el menú **⋯** de cada ticket también tiene **✅ Revisado (enviar correo)**,
**✅ Revisado (sin correo)** y, en los que ya no están en revisión, **📝 Poner EN REVISIÓN** para
dejarlos pendientes de revisar.

## 🆕 Tickets de clientes sin empresa creada

En **cualquier ticket** (Nuevo ticket o Captura rápida) puedes escribir el nombre de una empresa
que todavía no das de alta, por ejemplo un cliente nuevo que aún no te pasa sus datos. El ticket
queda marcado **🆕 Sin empresa creada**:

- **Al cliente no le llega ningún correo** de ese ticket (ni al crearlo, ni respuestas, ni cambios
  de estado, ni factura). Al equipo sí le llegan, con un aviso de que el cliente no lo recibió.
- En *Tickets*, el botón **🆕 Sin empresa creada** los muestra todos juntos.
- Cuando tengas sus datos, en el ticket da **➕ Crear empresa** (el nombre ya viene puesto). Al
  guardarla, **todos** los tickets 🆕 con ese mismo nombre quedan ligados a la empresa y desde ahí
  ya funcionan los correos normalmente. También se ligan si la creas desde *Empresas → Nueva*
  con el mismo nombre.
- Los tickets que vinieron del CRM viejo sin empresa ligada no llevan esta marca: a ellos no les
  cambia nada.
