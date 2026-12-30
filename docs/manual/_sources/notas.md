---
titulo: Mis notas y Captura rápida
audiencia: [staff]
rol_minimo: lectura
orden: 35
---

## 🗒️ Mis notas

**Se prende por persona:** en **Mi perfil → 🗒️ Mis notas → ✅ Prender Mis notas**. Mientras está
apagado (así viene para todos) no ves nada de notas: ni en el menú, ni en el Dashboard, ni el
botón 🗒️ de arriba, ni Alt + N. Apagarlo no borra tus notas.

Prendido, tu **Dashboard** muestra arriba el recuadro **«🗒️ Mis notas — N por pasar a ticket»**
con tus notas pendientes en miniatura (las 📌 fijadas primero): con clic se abre la nota y con
**🎫 Ticket** pasa directo a ⚡ Captura rápida. **▴ Esconder** lo deja como una sola línea (título y número de notas) y **▾ Mostrar notas** las regresa; se queda como lo dejaste. Un clic en cualquier parte del recuadro abre Mis notas.

`/app/notas` es tu borrador personal, como las notas adhesivas (Sticky Notes) de Windows:
**solo tú ves tus notas** y se guardan solas mientras escribes (el ✓ de arriba de la nota dice
que ya quedó guardada).

- **＋ Nota** crea una nota nueva; los círculos de colores le cambian el color.
- **📌** la fija hasta arriba (otra vez 📌 la desfija).
- **🙈** la oculta, para notas personales que no quieres que se lean en tu pantalla: la nota sale
  tapada («🙈 Nota oculta») y **no aparece en el recuadro del Dashboard** (si tiene ⏰ recordatorio,
  sale sin el texto). Con clic encima la ves mientras sigues en la página; al salir o recargar se
  vuelve a tapar. **👁** la deja de ocultar.
- **👤 Personal** (casilla dentro de la nota): márcala en las que **no van a ser ticket**.
  «Seleccionar todas» no las toma, pierden el ☑ y el botón 🎫 Ticket, y en el recuadro del
  Dashboard salen al final como «👤 Personal», sin contar como «por pasar a ticket». Aquí las sigues viendo normal; desmárcala para poder pasarla a ticket.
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

### 🟨 Traer tus notas de Sticky Notes (Windows)

Puedes seguir usando Sticky Notes en tu pantalla y que tus notas lleguen solas a *Mis notas* con su
texto, color y fecha de creación. Abajo de tus notas, en **«🟨 Traer mis notas de Sticky Notes»**:

- **🔌 Automático (recomendado):** dale **⬇️ Descargar conector**. En tu carpeta Descargas, clic
  derecho a **conector-sticky-notes.zip** → **Extraer todo…**, y en la carpeta que se abre doble
  clic a **Instalar.cmd**. Se instala solo
  (sin permisos de administrador) y cada 5 minutos, si cambiaste algo en Sticky Notes, lo manda al
  CRM sin abrir ventanas. En la misma sección ves cuándo mandó notas por última vez. El archivo
  trae tu clave personal: no lo compartas. **Volver a descargar** crea una clave nueva (el conector
  anterior deja de funcionar); **🔌 Quitar conector** la anula. Para borrarlo de la PC, ejecuta
  `conector.ps1 -Desinstalar`.
- **🔄 Traer de Sticky** (arriba, junto a ＋ Nota): si no quieres esperar los 5 minutos, pide al
  conector de tu PC que mande tus notas en ese momento; cuando llegan, la página se recarga sola.
  La primera vez el navegador pregunta si abrir el conector: dale **Abrir** y marca **Permitir
  siempre**. Si dice que no llegó nada, vuelve a descargar el conector y ejecútalo (los instalados
  antes del 22 de diciembre de 2026 no traen este botón).
- **📥 Importar archivo (si el conector falla):** **Elegir archivos**, pega en la barra de dirección
  `%LOCALAPPDATA%\Microsoft\OneNote\16.0\Memory`, elige los `notes.sdk_….db` y dale **📥 Importar**.
- **📅 Traer desde:** si eliges un día, solo se traen las notas que cambiaste desde ese día (para no
  traer las antiguas que ya pasaste a ticket).

**Sticky Notes manda:** si cambias una nota allá, aquí se actualiza; si la borras allá, aquí va a la
papelera (salvo que ya tenga ticket); si la borras aquí, no se vuelve a traer. Las notas que vienen
de Sticky Notes llevan un 🟨 junto a la hora. Las imágenes de Sticky Notes no se traen.

### De nota a ticket

El botón **🎫 Ticket** de una nota la manda a **⚡ Captura rápida**. Al crear los tickets, la nota
queda marcada con su número (**🎫 #1129**, con enlace al ticket) y pasa a la sección
**«🎫 Ya convertidas en ticket»**, para que no se capture dos veces.

**Varias a la vez:** marca la casilla **☑** de cada nota (o **Seleccionar todas**) y dale
**🎫 Pasar a ticket (N)**. Las 👤 personales nunca se seleccionan. Llegan juntas a ⚡ Captura rápida, un renglón por nota, y al crear los
tickets cada nota queda marcada con el suyo y le pasa sus imágenes.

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
   - **✕ Descartar** quita ese renglón (no se crea su ticket) y sigues con los demás; **✕ Cancelar
     todo** sale sin crear nada. En los dos casos la nota se queda en Mis notas.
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
