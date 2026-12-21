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
     **🆕 Sin empresa creada** y el ticket se guarda con ese nombre; después, en el ticket, el botón
     **➕ Crear empresa** abre el alta con el nombre ya puesto.
   - **📝 Ver / editar descripción** muestra lo que se guarda en el ticket (y lo que le llega al
     cliente si marcas ✉️). Revísalo ahí antes de marcar el correo.
   - La **fecha** del ticket es la de la nota (nunca en el futuro).
   - La casilla **✉️** de cada renglón manda el correo del ticket al cliente. Viene **sin marcar**
     y solo se puede marcar si hay correo de contacto.
3. **✅ Crear tickets marcados**. Se crean uno por uno como **📝 Pre-tickets**, en estado
   *Resuelto*, con tu **firma** (la del agente asignado) al final de la descripción.

Los pre-tickets se ven en *Tickets* con el filtro **📝 Pre-tickets**. Ábrelos con **✏️ Editar**,
revisa tipo, sistema y contacto, y al guardar quedan como ticket normal. Confirmarlo **no manda
ningún correo**; si quieres avisarle al cliente, usa **✉️ Reenviar correo** en el ticket.
