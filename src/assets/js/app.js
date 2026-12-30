/* JS de cliente de ds-hd. Sin dependencias más allá de htmx (cargado aparte). */
(function () {
  'use strict';

  // Este archivo engancha manejadores a nivel de documento. Si por lo que sea se llegara a
  // ejecutar dos veces en la misma página (un intercambio de htmx que arrastre el <script>),
  // enganchar todo de nuevo haría que cada clic se procese tantas veces como copias haya.
  if (window.__dsHdAppCargada) return;
  window.__dsHdAppCargada = true;
  var root = document.documentElement;

  // ── Descargas desde un formulario con hx-boost ─────────────────────────────
  // htmx decide el boost por el <form>, no por el botón: un `hx-boost="false"` en el botón
  // no basta y el archivo (Excel) se metía en la página como texto. Un botón con
  // `data-descargar="/ruta"` arma la URL con los campos de su formulario y navega directo.
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-descargar]');
    if (!btn || !btn.form) return;
    e.preventDefault();
    var params = new URLSearchParams(new FormData(btn.form)).toString();
    window.location.href = btn.getAttribute('data-descargar') + (params ? '?' + params : '');
  });

  // ── Tema (claro / oscuro / sistema) ───────────────────────────────────────
  function setTheme(mode) {
    if (mode === 'light' || mode === 'dark') {
      root.setAttribute('data-theme', mode);
      document.cookie = 'theme=' + mode + ';path=/;max-age=31536000;samesite=lax';
    } else {
      root.removeAttribute('data-theme');
      document.cookie = 'theme=;path=/;max-age=0';
    }
    updateToggle();
  }
  function currentTheme() {
    return root.getAttribute('data-theme') || 'system';
  }
  function updateToggle() {
    var btn = document.querySelector('[data-theme-toggle]');
    if (!btn) return;
    var t = currentTheme();
    // El ícono (monitor / sol / luna) lo elige el CSS según data-theme; aquí solo el texto.
    var nombre = t === 'dark' ? 'oscuro' : t === 'light' ? 'claro' : 'automático (como el equipo)';
    btn.setAttribute('aria-label', 'Tema: ' + nombre + ' (clic para cambiar)');
    btn.setAttribute('title', 'Tema: ' + nombre + ' (clic para cambiar)');
  }
  document.addEventListener('click', function (e) {
    var toggle = e.target.closest('[data-theme-toggle]');
    if (!toggle) return;
    var order = ['system', 'light', 'dark'];
    var next = order[(order.indexOf(currentTheme()) + 1) % order.length];
    setTheme(next);
  });

  // ── Modo privacidad: difumina datos sensibles (.sensible, correos, teléfonos…) ──
  // Para enseñar el sistema a alguien de fuera. Se recuerda en cookie para que el servidor
  // pinte la página ya difuminada y no se alcance a ver nada al navegar.
  // Al activarlo pregunta qué ocultar: solo datos (RFC, montos, correos…) o también los
  // nombres de empresas y contactos (.nombre-sensible). Cookie: 1 = datos, 2 = con nombres.
  function ponerPrivacidad(nivel) {
    if (nivel) root.setAttribute('data-privacidad', nivel);
    else root.removeAttribute('data-privacidad');
    document.cookie = 'privacidad=' + (nivel ? (nivel === 'nombres' ? '2' : '1') + ';max-age=31536000' : ';max-age=0') + ';path=/;samesite=lax';
    var btn = document.querySelector('[data-privacidad-toggle]');
    if (btn) {
      btn.textContent = nivel ? '🙈' : '👁';
      btn.setAttribute('aria-pressed', nivel ? 'true' : 'false');
      btn.setAttribute('title', nivel
        ? 'Modo privacidad activo (' + (nivel === 'nombres' ? 'datos y nombres' : 'solo datos') + ') — clic para quitarlo (Alt+P)'
        : 'Modo privacidad: difumina datos sensibles al enseñar la pantalla (Alt+P)');
    }
    cerrarMenuPrivacidad();
  }
  function menuPrivacidad() { return document.querySelector('[data-privacidad-menu]'); }
  function cerrarMenuPrivacidad() { var m = menuPrivacidad(); if (m) m.hidden = true; }
  function alternarPrivacidad() {
    if (root.hasAttribute('data-privacidad')) return ponerPrivacidad(null);
    var m = menuPrivacidad();
    if (!m) return ponerPrivacidad('datos');
    m.hidden = !m.hidden;
    if (!m.hidden) { var primero = m.querySelector('[data-privacidad-nivel]'); if (primero) primero.focus(); }
  }
  document.addEventListener('click', function (e) {
    var nivel = e.target.closest('[data-privacidad-nivel]');
    if (nivel) return ponerPrivacidad(nivel.getAttribute('data-privacidad-nivel'));
    if (e.target.closest('[data-privacidad-toggle]')) return alternarPrivacidad();
    if (!e.target.closest('[data-privacidad-menu]')) cerrarMenuPrivacidad();
  });
  document.addEventListener('keydown', function (e) {
    var m = menuPrivacidad();
    if (m && !m.hidden) {
      if (e.key === 'Escape') { cerrarMenuPrivacidad(); return; }
      if (e.key === '1' || e.key === '2') { e.preventDefault(); ponerPrivacidad(e.key === '2' ? 'nombres' : 'datos'); return; }
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'p' || e.key === 'P' || e.code === 'KeyP')) {
      if (!document.querySelector('[data-privacidad-toggle]')) return;
      e.preventDefault();
      alternarPrivacidad();
    }
  });

  // ── Visor de imágenes: las capturas del ticket se abren encima de la página ──
  // (antes abrían otra pestaña). Clic fuera, ✕ o Esc lo cierran; «Abrir aparte» sigue a mano.
  function abrirVisor(src, alt) {
    var v = document.createElement('div');
    v.className = 'visor-img';
    v.setAttribute('role', 'dialog');
    v.setAttribute('aria-modal', 'true');
    v.innerHTML = '<div class="visor-img__barra"><a class="visor-img__btn" target="_blank" rel="noopener" title="Abrir en otra pestaña">↗ Abrir aparte</a>' +
      '<button type="button" class="visor-img__btn" data-visor-cerrar title="Cerrar (Esc)">✕</button></div><img alt="" />';
    v.querySelector('a').href = src;
    var img = v.querySelector('img');
    img.src = src;
    img.alt = alt || '';
    img.addEventListener('click', function (e) { e.stopPropagation(); img.classList.toggle('visor-img__img--real'); });
    v.addEventListener('click', function (e) { if (!e.target.closest('a')) cerrarVisor(); });
    document.body.appendChild(v);
    document.body.classList.add('visor-abierto');
  }
  function cerrarVisor() {
    var v = document.querySelector('.visor-img');
    if (v) v.remove();
    document.body.classList.remove('visor-abierto');
  }
  document.addEventListener('click', function (e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return; // Ctrl+clic: pestaña nueva, como siempre
    var img = e.target.closest('img.adjunto-thumb, .ticket-descripcion img, .chat__cuerpo img');
    if (!img || img.closest('.visor-img')) return;
    var a = img.closest('a');
    e.preventDefault();
    abrirVisor(a && /^(\/|data:image\/|https?:)/.test(a.getAttribute('href') || '') ? a.getAttribute('href') : img.currentSrc || img.src, img.alt);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.querySelector('.visor-img')) cerrarVisor();
  });
  document.addEventListener('htmx:beforeSwap', cerrarVisor);

  // Un globo dentro de un enlace del menú que lleva a otra parte (no se pueden anidar <a>).
  document.addEventListener('click', function (e) {
    var ir = e.target.closest && e.target.closest('[data-ir]');
    if (!ir) return;
    e.preventDefault();
    e.stopPropagation();
    location.href = ir.getAttribute('data-ir');
  }, true);

  // ⋮ de un mensaje del chat → Editar: cambia el texto por un cuadro para corregirlo.
  document.addEventListener('click', function (e) {
    var msg;
    if (e.target.closest('[data-nota-editar]')) {
      msg = e.target.closest('.chat__msg');
      var menu = msg.querySelector('.chat__menu');
      if (menu) menu.open = false;
      msg.querySelector('[data-nota-cuerpo]').hidden = true;
      var f = msg.querySelector('[data-nota-edicion]');
      f.hidden = false;
      var ta = f.querySelector('textarea');
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    } else if (e.target.closest('[data-nota-cancelar]')) {
      msg = e.target.closest('.chat__msg');
      msg.querySelector('[data-nota-edicion]').hidden = true;
      msg.querySelector('[data-nota-cuerpo]').hidden = false;
    } else if (!e.target.closest('.chat__menu')) {
      Array.prototype.forEach.call(document.querySelectorAll('.chat__menu[open]'), function (d) { d.open = false; });
    }
  });

  // ── Colapsar menú lateral (escritorio) ─────────────────────────────────────
  function pintarColapsar() {
    var btn = document.querySelector('[data-nav-colapsar]');
    if (!btn) return;
    var mini = root.getAttribute('data-sidebar') === 'mini';
    btn.textContent = '☰';
    btn.setAttribute('aria-label', mini ? 'Expandir menú' : 'Colapsar menú');
  }
  pintarColapsar();
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-nav-colapsar]')) return;
    var mini = root.getAttribute('data-sidebar') !== 'mini';
    if (mini) root.setAttribute('data-sidebar', 'mini');
    else root.removeAttribute('data-sidebar');
    document.cookie = 'sidebar=' + (mini ? 'mini;max-age=31536000' : ';max-age=0') + ';path=/;samesite=lax';
    pintarColapsar();
  });

  // ── Nav móvil ────────────────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    var sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;
    if (e.target.closest('[data-nav-toggle]')) {
      sidebar.classList.toggle('is-open');
      toggleBackdrop(sidebar.classList.contains('is-open'));
    } else if (e.target.classList.contains('sidebar-backdrop')) {
      sidebar.classList.remove('is-open');
      toggleBackdrop(false);
    }
  });
  function toggleBackdrop(show) {
    var bd = document.querySelector('.sidebar-backdrop');
    if (show && !bd) {
      bd = document.createElement('div');
      bd.className = 'sidebar-backdrop';
      document.body.appendChild(bd);
    } else if (!show && bd) {
      bd.remove();
    }
  }

  // ── Respaldar: además del JSON, ofrecer los archivos de los tickets y de Mis notas ─
  // El JSON no los lleva (viven aparte, como adjuntos: imágenes, PDF, XML…). Se deja que la
  // descarga del JSON siga su curso y luego se muestra qué tickets tienen archivos, con una
  // casilla por ticket (y otra para las imágenes de 🗒️ Mis notas), para bajar en un .zip solo
  // lo que haga falta (cada archivo con el folio de su ticket en el nombre).
  // Este navegador recuerda cuáles ya se bajaron: esas salen desmarcadas para no repetirlas.
  var CLAVE_IMG_BAJADAS = 'respaldo-imagenes-bajadas';
  function leerBajadas() {
    try { return JSON.parse(localStorage.getItem(CLAVE_IMG_BAJADAS) || '{}') || {}; } catch (e) { void e; return {}; }
  }
  function guardarBajadas(v) {
    try { localStorage.setItem(CLAVE_IMG_BAJADAS, JSON.stringify(v)); } catch (e) { void e; /* sin almacenamiento */ }
  }
  function ventanaImagenes(d) {
    var bajadas = leerBajadas();
    var dlg = document.createElement('dialog');
    dlg.className = 'card';
    dlg.style.maxWidth = '32rem';
    var h = document.createElement('h3');
    h.textContent = '📎 Archivos de tickets y Mis notas';
    var p = document.createElement('p');
    p.className = 'muted';
    p.textContent = d.total + (d.total === 1 ? ' archivo' : ' archivos') + ' (imágenes, PDF, XML…) en ' + d.tickets.length +
      (d.tickets.length === 1 ? ' ticket' : ' tickets') + '. No van dentro del JSON: marca lo que quieras guardar (se baja en un .zip, cada archivo con el número de su ticket).';
    var lista = document.createElement('div');
    lista.style.cssText = 'max-height:18rem;overflow:auto;margin:0.5rem 0';
    d.tickets.forEach(function (t) {
      var ya = bajadas[t.numero];
      var lbl = document.createElement('label');
      lbl.className = 'field--check';
      lbl.style.display = 'flex';
      var chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.value = t.numero;
      // Ya bajadas con el mismo número de imágenes: desmarcadas. Si el ticket tiene nuevas, marcado.
      chk.checked = !ya || ya.n !== t.imagenes;
      var span = document.createElement('span');
      span.textContent = 'Ticket #' + t.numero + ' — ' + t.imagenes + (t.imagenes === 1 ? ' archivo' : ' archivos') +
        (ya ? ' · ya bajadas el ' + ya.fecha + (ya.n !== t.imagenes ? ' (tiene nuevas)' : '') : '');
      lbl.appendChild(chk);
      lbl.appendChild(span);
      lista.appendChild(lbl);
    });
    // 🗒️ Imágenes de Mis notas (de todo el equipo): una sola casilla, van en la carpeta notas/.
    var chkNotas = null;
    if (d.notas) {
      var ln = document.createElement('label');
      ln.className = 'field--check';
      ln.style.display = 'flex';
      chkNotas = document.createElement('input');
      chkNotas.type = 'checkbox';
      chkNotas.checked = !bajadas.notas || bajadas.notas.n !== d.notas;
      var sn = document.createElement('span');
      sn.textContent = '🗒️ Mis notas — ' + d.notas + (d.notas === 1 ? ' imagen' : ' imágenes') +
        (bajadas.notas ? ' · ya bajadas el ' + bajadas.notas.fecha + (bajadas.notas.n !== d.notas ? ' (tiene nuevas)' : '') : '');
      ln.appendChild(chkNotas);
      ln.appendChild(sn);
      lista.insertBefore(ln, lista.firstChild);
    }
    var acciones = document.createElement('div');
    acciones.className = 'page-head__actions';
    function boton(texto, clase, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn--sm ' + clase;
      b.textContent = texto;
      b.addEventListener('click', fn);
      acciones.appendChild(b);
    }
    function casillas() { return [].slice.call(lista.querySelectorAll('input[type=checkbox]')); }
    boton('Descargar seleccionadas', '', function () {
      var marcadas = casillas().filter(function (c) { return c.checked && c !== chkNotas; });
      var conNotas = !!(chkNotas && chkNotas.checked);
      if (!marcadas.length && !conNotas) { toast('Marca al menos un ticket'); return; }
      var hoy = new Date().toLocaleDateString('es-MX');
      if (conNotas) bajadas.notas = { n: d.notas, fecha: hoy };
      marcadas.forEach(function (c) {
        var t = d.tickets.filter(function (x) { return String(x.numero) === c.value; })[0];
        bajadas[c.value] = { n: t ? t.imagenes : 0, fecha: hoy };
      });
      guardarBajadas(bajadas);
      // Sin tickets marcados se manda «ninguno» (no es folio): el .zip trae solo las notas.
      window.location.href = '/app/configuracion/backup/imagenes.zip?tickets=' +
        (marcadas.length ? marcadas.map(function (c) { return c.value; }).join(',') : 'ninguno') +
        (conNotas ? '&notas=1' : '');
      dlg.close();
    });
    boton('Marcar todas', 'btn--ghost', function () { casillas().forEach(function (c) { c.checked = true; }); });
    boton('Ninguna', 'btn--ghost', function () { casillas().forEach(function (c) { c.checked = false; }); });
    boton('Ahora no', 'btn--ghost', function () { dlg.close(); });
    dlg.appendChild(h);
    dlg.appendChild(p);
    dlg.appendChild(lista);
    dlg.appendChild(acciones);
    dlg.addEventListener('close', function () { dlg.remove(); });
    document.body.appendChild(dlg);
    dlg.showModal();
  }
  document.addEventListener('click', function (e) {
    var link = e.target.closest('[data-respaldar]');
    if (!link) return;
    // Cada respaldo lee TODA la base (≈2,000 lecturas de las 50,000 gratis del día): si ya se
    // bajó uno hace poco en esta computadora, se pregunta antes de bajar otro.
    var ultimo = 0;
    try { ultimo = Number(localStorage.getItem('ds-ultimo-respaldo')) || 0; } catch { ultimo = 0; }
    var horas = (Date.now() - ultimo) / 3600000;
    if (ultimo && horas < 4 && !link.__aceptado) {
      var hora = new Date(ultimo).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
      e.preventDefault();
      preguntarAlCentro('Ya descargaste un respaldo hoy a las ' + hora + '.\n\nCada respaldo lee TODA la base de datos (unas 2,000 lecturas de las 50,000 gratis del día; si se acaban, el CRM deja de funcionar hasta las 2:00 AM).\nCon uno al día basta, al final de la jornada.\n\n¿Descargar otro de todos modos?', function (ok) {
        if (!ok) return;
        link.__aceptado = true;
        link.click();
      });
      return;
    }
    link.__aceptado = false;
    try { localStorage.setItem('ds-ultimo-respaldo', String(Date.now())); } catch { /* sin almacenamiento */ }
    fetch('/app/configuracion/backup/imagenes', { headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && (d.total || d.notas)) setTimeout(function () { ventanaImagenes(d); }, 600);
      })
      .catch(function () {});
  });

  // ── Acciones del ⋯ del listado (Revisado / Poner EN REVISIÓN): regresan a la misma lista ──
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('[data-volver-aqui]');
    if (!f) return;
    var campo = f.querySelector('input[name=volver]');
    if (campo) campo.value = location.pathname + location.search;
  }, true);

  // ── Editar empresa: al elegir principal/alternativo se cargan sus datos para corregirlos;
  // «➕ Nuevo contacto…» deja los campos vacíos para darlo de alta. ──
  document.addEventListener('change', function (e) {
    var sel = e.target.closest && e.target.closest('[data-contacto-rol-select]');
    if (!sel) return;
    var caja = sel.closest('[data-contacto-rol]').querySelector('[data-contacto-rol-datos]');
    var op = sel.options[sel.selectedIndex];
    caja.hidden = !sel.value;
    ['nombre', 'email', 'telefono', 'celular'].forEach(function (k) {
      var input = caja.querySelector('[data-cr="' + k + '"]');
      if (input) input.value = sel.value === '__nuevo__' ? '' : (op.getAttribute('data-' + k) || '');
    });
    if (sel.value === '__nuevo__') { var n = caja.querySelector('[data-cr="nombre"]'); if (n) n.focus(); }
  });

  // ── Confirmación en acciones destructivas ───────────────────────────────
  // El botón que envía puede traer su propio aviso (p. ej. «Eliminar definitivo»), que gana al del form.
  // Se pregunta con una ventana propia al centro de la pantalla (el confirm() del navegador sale
  // arriba y pequeño). Se escucha en captura sobre window para ir antes que todos los demás: el
  // envío se detiene, y si se acepta se vuelve a mandar con el mismo botón.
  function preguntarAlCentro(msg, alResponder, si, no) {
    if (typeof HTMLDialogElement === 'undefined') { alResponder(window.confirm(msg)); return; }
    var dlg = document.createElement('dialog');
    dlg.className = 'card confirmar-centro';
    dlg.innerHTML = '<p class="confirmar-centro__texto"></p><div class="confirmar-centro__botones">' +
      '<button type="button" class="btn" data-si>Aceptar</button>' +
      '<button type="button" class="btn btn--ghost" data-no>Cancelar</button></div>';
    dlg.querySelector('.confirmar-centro__texto').textContent = msg;
    if (si) dlg.querySelector('[data-si]').textContent = si;
    if (no) dlg.querySelector('[data-no]').textContent = no;
    var respuesta = false;
    dlg.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-si]')) { respuesta = true; dlg.close(); }
      else if (ev.target.closest('[data-no]') || ev.target === dlg) dlg.close(); // clic fuera = cancelar
    });
    dlg.addEventListener('close', function () { dlg.remove(); alResponder(respuesta); });
    document.body.appendChild(dlg);
    dlg.showModal();
    dlg.querySelector('[data-si]').focus();
  }
  // La misma pregunta, para usarse con await.
  function confirmarAlCentro(msg) {
    return new Promise(function (resolver) { preguntarAlCentro(msg, resolver); });
  }
  // Aviso al centro con un solo botón (en vez del alert() del navegador).
  function avisarAlCentro(msg) {
    if (typeof HTMLDialogElement === 'undefined') { window.alert(msg); return; }
    // El mismo aviso ya está en pantalla (p. ej. varias peticiones sin internet): no se encima otro.
    var repetido = Array.prototype.some.call(document.querySelectorAll('dialog.confirmar-centro[open] .confirmar-centro__texto'), function (p) { return p.textContent === msg; });
    if (repetido) return;
    var dlg = document.createElement('dialog');
    dlg.className = 'card confirmar-centro';
    dlg.innerHTML = '<p class="confirmar-centro__texto"></p><div class="confirmar-centro__botones"><button type="button" class="btn" data-si>Aceptar</button></div>';
    dlg.querySelector('.confirmar-centro__texto').textContent = msg;
    dlg.addEventListener('click', function (ev) { if (ev.target.closest('[data-si]') || ev.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { dlg.remove(); });
    document.body.appendChild(dlg);
    dlg.showModal();
    dlg.querySelector('[data-si]').focus();
  }
  // Pide un texto al centro (en vez del prompt() del navegador): responde lo escrito, o null si se cancela.
  function escribirAlCentro(msg, valor, alResponder) {
    if (typeof HTMLDialogElement === 'undefined') { alResponder(window.prompt(msg, valor)); return; }
    var dlg = document.createElement('dialog');
    dlg.className = 'card confirmar-centro';
    dlg.innerHTML = '<form method="dialog" data-no-loading><label class="field"><span class="confirmar-centro__texto"></span><input type="text" autocomplete="off" /></label>' +
      '<div class="confirmar-centro__botones"><button type="submit" class="btn">Aceptar</button>' +
      '<button type="button" class="btn btn--ghost" data-no>Cancelar</button></div></form>';
    dlg.querySelector('.confirmar-centro__texto').textContent = msg;
    var campo = dlg.querySelector('input');
    campo.value = valor;
    var respuesta = null;
    dlg.querySelector('form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      respuesta = campo.value;
      dlg.close();
    });
    dlg.addEventListener('click', function (ev) { if (ev.target.closest('[data-no]') || ev.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { dlg.remove(); alResponder(respuesta); });
    document.body.appendChild(dlg);
    dlg.showModal();
    campo.focus();
    campo.select();
  }
  // Para los formularios que preguntan desde su propio código: la primera vez detiene el envío y
  // pregunta; si se acepta, lo repite con el mismo botón y entonces devuelve true.
  function yaAceptado(form, sub, msg) {
    if (form.__aceptado) { form.__aceptado = false; return true; }
    preguntarAlCentro(msg, function (ok) {
      if (!ok) return;
      form.__aceptado = true;
      form.requestSubmit(sub && sub.form === form ? sub : undefined);
    });
    return false;
  }
  window.addEventListener('submit', function (e) {
    var form = e.target;
    var sub = e.submitter;
    var msg = (sub && sub.getAttribute('data-confirm')) || (form.getAttribute && form.getAttribute('data-confirm'));
    if (!msg) return;
    if (form.__confirmado) { form.__confirmado = false; return; }
    e.preventDefault();
    e.stopImmediatePropagation();
    preguntarAlCentro(msg, function (ok) {
      if (!ok) return;
      form.__confirmado = true;
      if (form.requestSubmit) form.requestSubmit(sub && sub.form === form ? sub : undefined);
      else form.submit();
    });
  }, true);
  // Buscador que filtra una lista: <input data-filtrar-lista="#id"> oculta los renglones
  // `[data-texto]` de ese contenedor que no traen lo escrito (sin acentos ni mayúsculas).
  document.addEventListener('input', function (e) {
    var t = e.target.closest && e.target.closest('[data-filtrar-lista]');
    if (!t) return;
    var lista = document.querySelector(t.getAttribute('data-filtrar-lista'));
    if (!lista) return;
    var limpio = function (x) { return String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    var q = limpio(t.value).trim();
    Array.prototype.forEach.call(lista.querySelectorAll('[data-texto]'), function (r) {
      r.hidden = q !== '' && limpio(r.getAttribute('data-texto')).indexOf(q) === -1;
    });
  });
  // «Seleccionar todo» en tablas con casillas `name="ids"` (papelera).
  document.addEventListener('change', function (e) {
    var t = e.target.closest && e.target.closest('[data-seleccionar-todo]');
    if (!t) return;
    var form = t.closest('form');
    if (!form) return;
    Array.prototype.forEach.call(form.querySelectorAll('input[type="checkbox"][name="ids"]'), function (c) {
      c.checked = t.checked;
    });
  });

  // ── CSRF en peticiones htmx ──────────────────────────────────────────────
  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }
  document.body.addEventListener('htmx:configRequest', function (evt) {
    var m = (evt.detail.verb || 'get').toLowerCase();
    if (m !== 'get' && m !== 'head') {
      evt.detail.headers['x-csrf-token'] = cookie('x-csrf-token');
    }
  });

  // ── Toasts ──────────────────────────────────────────────────────────────
  function toast(msg, tipo) {
    var box = document.querySelector('.toasts');
    if (!box) {
      box = document.createElement('div');
      box.className = 'toasts';
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    var el = document.createElement('div');
    el.className = 'toast toast--' + (tipo || 'ok');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 4000);
  }
  window.dsToast = toast;
  document.body.addEventListener('htmx:responseError', function () {
    toast('No se pudo completar la acción. Recarga la página.', 'error');
  });

  // ── Puntos de restauración (GitHub): crea un tag anotado sobre HEAD de main ──
  // El PAT nunca sale del navegador — fetch directo del cliente a api.github.com,
  // igual que hacía el CRM viejo (localStorage, sin pasar por el servidor de ds-hd).
  (function () {
    var GH_OWNER = 'ErickDattasoft';
    var GH_REPO = 'ds-hd';
    var GH_PAT_KEY = 'ds_hd_gh_pat';
    var contenedor = document.querySelector('[data-gh-punto]');
    if (!contenedor) return;
    var patInput = contenedor.querySelector('[data-gh-pat]');
    if (patInput) {
      patInput.value = localStorage.getItem(GH_PAT_KEY) || '';
      // Se guarda apenas lo escribes, no solo al crear un punto — si no, un campo "Nombre"
      // vacío al hacer clic en "Crear" perdía el token ya tecleado (nunca llegaba a guardarse).
      patInput.addEventListener('input', function () {
        try { localStorage.setItem(GH_PAT_KEY, patInput.value.trim()); } catch (e) { void e; }
      });
    }
    contenedor.querySelector('[data-gh-crear]').addEventListener('click', function () {
      var pat = (patInput.value || '').trim();
      var nombre = contenedor.querySelector('[data-gh-nombre]').value.trim().replace(/\s+/g, '-');
      var desc = contenedor.querySelector('[data-gh-desc]').value.trim() || ('Punto de restauración ' + nombre);
      var estado = contenedor.querySelector('[data-gh-estado]');
      var btn = contenedor.querySelector('[data-gh-crear]');
      if (!pat) { toast('Falta el Personal Access Token de GitHub'); return; }
      if (!nombre) { toast('El nombre del punto no puede estar vacío'); return; }

      var headers = { Authorization: 'Bearer ' + pat, Accept: 'application/vnd.github+json' };
      btn.disabled = true;
      estado.textContent = '⏳ Obteniendo commit actual…';

      fetch('https://api.github.com/repos/' + GH_OWNER + '/' + GH_REPO + '/git/ref/heads/main', { headers: headers })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status === 401 ? 'Token inválido o sin permiso' : 'Error ' + r.status);
          return r.json();
        })
        .then(function (ref) {
          estado.textContent = '⏳ Creando tag anotado…';
          return fetch('https://api.github.com/repos/' + GH_OWNER + '/' + GH_REPO + '/git/tags', {
            method: 'POST',
            headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
            body: JSON.stringify({
              tag: nombre,
              message: desc,
              object: ref.object.sha,
              type: 'commit',
              tagger: { name: 'ds-hd', email: 'erick.casas@dattasoft.mx', date: new Date().toISOString() },
            }),
          }).then(function (r) {
            if (!r.ok) return r.json().then(function (err) { throw new Error(err.message || 'Error ' + r.status); });
            return r.json();
          });
        })
        .then(function (tag) {
          return fetch('https://api.github.com/repos/' + GH_OWNER + '/' + GH_REPO + '/git/refs', {
            method: 'POST',
            headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
            body: JSON.stringify({ ref: 'refs/tags/' + nombre, sha: tag.sha }),
          }).then(function (r) {
            if (!r.ok) return r.json().then(function (err) { throw new Error(err.message || 'Error ' + r.status); });
          });
        })
        .then(function () {
          estado.textContent = '✓ Punto "' + nombre + '" creado en GitHub';
          toast('🔖 Punto de restauración "' + nombre + '" guardado');
        })
        .catch(function (err) {
          estado.textContent = '✗ ' + err.message;
        })
        .finally(function () {
          btn.disabled = false;
        });
    });
  })();

  // ── Restaurar backup: lee el archivo en el navegador y lo manda como JSON ──
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-restaurar-backup]');
    if (!form) return;
    e.preventDefault();
    var input = form.querySelector('input[type="file"]');
    var file = input && input.files[0];
    var salida = document.getElementById('resultado-restaurar-backup');
    if (!file || !salida) return;
    if (!yaAceptado(form, e.submitter, '¿Restaurar este backup? Se agregará o actualizará lo que traiga el archivo — no se borra nada existente.')) return;
    var btn = e.submitter || form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.classList.add('is-loading'); }
    var reader = new FileReader();
    reader.onload = function () {
      var datos;
      try {
        datos = JSON.parse(reader.result);
      } catch {
        salida.innerHTML = '<p class="alert alert--error">El archivo no es un JSON válido.</p>';
        if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }
        return;
      }
      var partes = partirRespaldo(datos);
      var totales = { errores: [] };
      var i = 0;
      function terminar(ok, msg) {
        if (ok) {
          var r = totales;
          var n = function (k) { return r[k] || 0; };
          salida.innerHTML =
            '<p class="alert alert--ok">Restaurado: ' +
            n('empresas') + ' empresas, ' + n('contactos') + ' contactos, ' + n('tickets') + ' tickets, ' +
            n('cotizaciones') + ' cotizaciones, ' + n('versiones') + ' versiones, ' + n('kb') + ' artículos de KB, ' +
            n('usuarios') + ' usuarios, ' + n('eventos') + ' eventos (con sus invitados), ' +
            n('inscritos') + ' registros del link abierto, ' + n('avisos') + ' avisos de versiones, ' +
            n('tareas') + ' tareas, ' + n('interacciones') + ' de seguimiento, ' + n('bitacora') + ' de bitácora.' +
            (r.errores.length ? ' ' + r.errores.length + ' con error (revisa la consola).' : '') +
            '</p>';
          if (r.errores.length) console.warn('Errores al restaurar:', r.errores);
        } else {
          salida.innerHTML = '<p class="alert alert--error">' + msg + '</p>';
        }
        if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }
      }
      // Una tanda tras otra: el servidor tiene tope de consultas por petición, así que el
      // respaldo completo no cabe en un solo envío. Restaurar es «agregar o actualizar», así
      // que si algo se corta a la mitad basta con volver a restaurar el mismo archivo.
      function siguiente() {
        if (i >= partes.length) return terminar(true);
        var parte = partes[i];
        if (i === partes.length - 1 && partes.length > 1) parte._totalesPrevios = totales;
        salida.innerHTML = '<p class="muted">Restaurando… parte ' + (i + 1) + ' de ' + partes.length + '</p>';
        fetch(form.getAttribute('action'), {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
          body: JSON.stringify(parte),
        })
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (!data.ok) {
              return terminar(false, data.error + (i > 0 ? ' (se detuvo en la parte ' + (i + 1) + ' de ' + partes.length + '; lo anterior ya quedó — puedes volver a restaurar el mismo archivo)' : ''));
            }
            Object.keys(data.resumen).forEach(function (k) {
              if (k === 'errores') totales.errores = totales.errores.concat(data.resumen.errores);
              else totales[k] = (totales[k] || 0) + data.resumen[k];
            });
            i++;
            siguiente();
          })
          .catch(function () {
            terminar(false, 'No se pudo restaurar' + (i > 0 ? ' (se detuvo en la parte ' + (i + 1) + ' de ' + partes.length + ')' : '') + '. Revisa tu conexión y vuelve a restaurar el mismo archivo: lo que ya entró solo se actualiza, no se duplica.');
          });
      }
      siguiente();
    };
    reader.readAsText(file);
  });

  // Parte un respaldo de ds-hd en tandas que caben en una petición del servidor. Cada registro
  // de estas secciones cuesta una consulta (usuarios, dos); tickets, bitácora y avisos se
  // guardan en lote. La configuración va en la última tanda. Un archivo que no es respaldo de
  // ds-hd (p. ej. el del CRM viejo) se manda entero para que el servidor diga qué es.
  function partirRespaldo(datos) {
    var UNO_POR_UNO = ['empresas', 'contactos', 'cotizaciones', 'oportunidades', 'versiones', 'kb', 'eventos',
      'inscripcionesEventos', 'listaNegraEventos', 'tareas', 'interacciones', 'pizarrasKB', 'filtrosGuardados', 'notasPersonales', 'usuarios'];
    var EN_LOTE = { tickets: 150, bitacora: 400, avisosVersiones: 400 };
    var PRESUPUESTO = 30;
    var todas = UNO_POR_UNO.concat(Object.keys(EN_LOTE));
    var esRespaldo = todas.some(function (k) { return Array.isArray(datos[k]); });
    if (!esRespaldo) return [datos];
    var partes = [];
    var actual = null;
    var gasto = 0;
    function nueva() {
      actual = { version: datos.version, _parcial: true };
      partes.push(actual);
      gasto = 0;
    }
    nueva();
    // Mismo orden que el servidor: primero empresas y contactos, luego lo que los referencia.
    var orden = ['empresas', 'contactos', 'tickets', 'cotizaciones', 'oportunidades', 'versiones', 'kb', 'usuarios',
      'eventos', 'inscripcionesEventos', 'listaNegraEventos', 'avisosVersiones', 'tareas', 'interacciones',
      'pizarrasKB', 'filtrosGuardados', 'notasPersonales', 'bitacora'];
    orden.forEach(function (k) {
      var lista = Array.isArray(datos[k]) ? datos[k] : [];
      if (!lista.length) return;
      if (EN_LOTE[k]) {
        for (var j = 0; j < lista.length; j += EN_LOTE[k]) {
          if (gasto + 2 > PRESUPUESTO) nueva();
          var trozo = lista.slice(j, j + EN_LOTE[k]);
          actual[k] = (actual[k] || []).concat(trozo);
          if (k === 'tickets') {
            actual.ticketsDetalle = actual.ticketsDetalle || {};
            trozo.forEach(function (t) {
              if (datos.ticketsDetalle && datos.ticketsDetalle[t.id]) actual.ticketsDetalle[t.id] = datos.ticketsDetalle[t.id];
            });
          }
          gasto += 2;
        }
        return;
      }
      var costo = k === 'usuarios' ? 2 : 1;
      lista.forEach(function (reg) {
        if (gasto + costo > PRESUPUESTO) nueva();
        (actual[k] = actual[k] || []).push(reg);
        gasto += costo;
      });
    });
    var ultima = { version: datos.version, _parcial: false };
    if (datos.configuracion) ultima.configuracion = datos.configuracion;
    // La tanda vacía del principio (si no había nada de lo de arriba) no se manda.
    partes = partes.filter(function (p) { return Object.keys(p).length > 2; });
    // Sin configuración, la última tanda de datos es la que cierra (y deja huella en la bitácora).
    if (ultima.configuracion) partes.push(ultima);
    else if (partes.length) partes[partes.length - 1]._parcial = false;
    return partes;
  }

  // Casilla "Todo" de las secciones a importar: marca/desmarca la lista completa, y ella
  // misma refleja si las de abajo quedaron todas marcadas, todas no, o a medias.
  document.addEventListener('change', function (e) {
    var form = e.target.closest('[data-importar-crm-viejo]');
    if (!form) return;
    var todo = form.querySelector('[data-marcar-todo-secciones]');
    var casillas = [].slice.call(form.querySelectorAll('input[name="seccion"]'));
    if (!todo || !casillas.length) return;
    if (e.target === todo) {
      casillas.forEach(function (c) { c.checked = todo.checked; });
      todo.indeterminate = false;
      return;
    }
    if (e.target.name !== 'seccion') return;
    var marcadas = casillas.filter(function (c) { return c.checked; }).length;
    todo.checked = marcadas === casillas.length;
    todo.indeterminate = marcadas > 0 && marcadas < casillas.length;
  });

  // ── Importar respaldo del CRM viejo: mismo motor que scripts/migrate, desde la UI ──
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-importar-crm-viejo]');
    if (!form) return;
    e.preventDefault();
    var input = form.querySelector('input[type="file"]');
    var file = input && input.files[0];
    var salida = document.getElementById('resultado-importar-crm-viejo');
    if (!file || !salida) return;
    var modoEl = form.querySelector('input[name="modo"]:checked');
    var modo = modoEl ? modoEl.value : 'actualizar';
    var simulacro = form.querySelector('input[name="simulacro"]').checked;
    var secciones = [].slice
      .call(form.querySelectorAll('input[name="seccion"]:checked'))
      .map(function (el) { return el.value; });
    if (!secciones.length) {
      salida.innerHTML = '<p class="alert alert--error">Marca al menos una cosa que traer (tickets, empresas, contactos…).</p>';
      return;
    }
    var nombres = [].slice
      .call(form.querySelectorAll('input[name="seccion"]:checked'))
      .map(function (el) { return el.parentNode.textContent.trim(); })
      .join(', ');
    if (!simulacro) {
      var aviso =
        modo === 'sustituir'
          ? 'SUSTITUIR borra de ds-hd lo que marcaste (' + nombres + ') y lo deja como venga en este archivo. No se puede deshacer. ¿Continuar?'
          : '¿Importar ' + nombres + ' de este respaldo? Se agregará y actualizará lo que traiga el archivo (no se borra nada).';
      if (!yaAceptado(form, e.submitter, aviso)) return;
    }
    var btn = e.submitter || form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.classList.add('is-loading'); }
    var reader = new FileReader();
    reader.onload = function () {
      // Una petición POR SECCIÓN, en cadena, en vez de una sola con todo.
      //
      // El worker tiene un presupuesto por request (tiempo de CPU y número de subpeticiones)
      // y el archivo completo no cabía: la corrida moría a media carga —con el borrado ya
      // hecho— y dejaba la base a medias sin decir por qué. Troceado, cada sección entra
      // holgada, se ve el avance una por una, y si alguna falla las anteriores ya están.
      var total = { empresas: 0, contactos: 0, tickets: 0, ticketsEnArchivo: 0, eventos: 0,
        cotizaciones: 0, versiones: 0, kb: 0, bitacora: 0, usuariosFaltantes: 0,
        contactosSinEmpresa: [], cotizacionesSinEmpresa: [], empresasSobrantes: [], contactosSobrantes: [],
        lineas: [], simulacro: simulacro };
      var fallo = null;

      function etiqueta(clave) {
        var el = form.querySelector('input[name="seccion"][value="' + clave + '"]');
        return el ? el.parentNode.textContent.trim() : clave;
      }

      function paso(i) {
        if (i >= secciones.length || fallo) return pintar();
        salida.innerHTML =
          '<p class="muted">' + (simulacro ? 'Simulando' : 'Importando') + ' ' + etiqueta(secciones[i]) +
          ' — sección ' + (i + 1) + ' de ' + secciones.length + '. No cierres la página.</p>';
        return fetch(
          form.getAttribute('action') + '?modo=' + modo + (simulacro ? '&simulacro=1' : '') +
            '&secciones=' + secciones[i],
          {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
            body: reader.result,
          },
        )
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (!data.ok) { fallo = etiqueta(secciones[i]) + ': ' + data.error; return pintar(); }
            var d = data.resultado;
            ['empresas','contactos','tickets','ticketsEnArchivo','eventos','cotizaciones','versiones','kb','bitacora','usuariosFaltantes']
              .forEach(function (k) { total[k] += d[k] || 0; });
            total.contactosSinEmpresa = total.contactosSinEmpresa.concat(d.contactosSinEmpresa || []);
            total.cotizacionesSinEmpresa = total.cotizacionesSinEmpresa.concat(d.cotizacionesSinEmpresa || []);
            total.empresasSobrantes = total.empresasSobrantes.concat(d.empresasSobrantes || []);
            total.contactosSobrantes = total.contactosSobrantes.concat(d.contactosSobrantes || []);
            total.lineas = total.lineas.concat(d.lineas || []);
            return paso(i + 1);
          })
          .catch(function () {
            fallo = 'Se cortó al traer ' + etiqueta(secciones[i]) + '. Lo anterior sí quedó guardado; vuelve a intentarlo marcando solo lo que falte.';
            return pintar();
          });
      }

      function pintar() {
        var d = total;
        var detalle = document.createElement('details');
        var resumen = document.createElement('summary');
        resumen.textContent = 'Ver el detalle línea por línea (' + d.lineas.length + ')';
        var pre = document.createElement('pre');
        pre.textContent = d.lineas.join('\n');
        detalle.appendChild(resumen);
        detalle.appendChild(pre);
        var p = document.createElement('p');
        p.className = 'alert ' + (fallo ? 'alert--error' : d.simulacro ? 'alert--warn' : 'alert--ok');
        p.textContent =
          (fallo ? 'Se interrumpió — ' + fallo + ' Alcanzó a traer: ' :
            d.simulacro ? 'SIMULACRO (no se escribió nada) — se importarían: ' : 'Importado: ') +
          d.empresas + ' empresas, ' + d.contactos + ' contactos, ' +
          d.tickets + (d.ticketsEnArchivo && d.ticketsEnArchivo !== d.tickets ? ' de ' + d.ticketsEnArchivo : '') + ' tickets, ' +
          d.eventos + ' eventos, ' + d.cotizaciones + ' cotizaciones, ' +
          d.versiones + ' versiones, ' + d.kb + ' artículos de KB, ' + d.bitacora + ' entradas de bitácora.' +
          (d.usuariosFaltantes ? ' ' + d.usuariosFaltantes + ' usuario(s) del respaldo aún sin cuenta en ds-hd.' : '') +
          (d.ticketsEnArchivo > d.tickets ? ' ⚠️ ' + (d.ticketsEnArchivo - d.tickets) + ' ticket(s) del archivo NO se importaron — abre el detalle para ver cuáles y por qué.' : '') +
          (d.contactosSinEmpresa.length ? ' ' + d.contactosSinEmpresa.length + ' contacto(s) sin empresa emparejada, quedan en "Sin empresa (revisar tras migración)".' : '') +
          (d.cotizacionesSinEmpresa.length ? ' ' + d.cotizacionesSinEmpresa.length + ' cotización(es) sin empresa emparejada.' : '');
        salida.innerHTML = '';
        salida.appendChild(p);
        // Lo que ds-hd tiene y el respaldo ya no: no se borra, se lista para revisarlo a mano.
        [['empresas', d.empresasSobrantes], ['contactos', d.contactosSobrantes]].forEach(function (par) {
          if (!par[1].length) return;
          var caja = document.createElement('div');
          caja.className = 'alert alert--warn';
          var t = document.createElement('p');
          t.textContent = par[1].length + ' ' + par[0] + ' están en ds-hd pero ya NO vienen en este respaldo ' +
            '(se borraron o renombraron en el CRM viejo, o se dieron de alta solo aquí). No se tocaron; revísalos y archívalos si sobran:';
          var ul = document.createElement('ul');
          par[1].forEach(function (x) { var li = document.createElement('li'); li.textContent = x; ul.appendChild(li); });
          caja.appendChild(t);
          caja.appendChild(ul);
          salida.appendChild(caja);
        });
        salida.appendChild(detalle);
        if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }
      }

      paso(0);
    };
    reader.readAsText(file);
  });

  // ── Importar Excel (empresas/contactos): sube el archivo por FormData ──
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-importar-excel]');
    if (!form) return;
    e.preventDefault();
    var input = form.querySelector('input[type="file"]');
    var file = input && input.files[0];
    var salida = document.getElementById('resultado-importar-excel');
    if (!file || !salida) return;
    var btn = e.submitter || form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.classList.add('is-loading'); }
    salida.innerHTML = '<p class="muted">Importando…</p>';
    var fd = new FormData();
    fd.append('archivo', file);
    fetch(form.getAttribute('action'), {
      method: 'POST',
      headers: { 'x-csrf-token': cookie('x-csrf-token') },
      body: fd,
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.ok) {
          var r = data.resultado;
          var html =
            '<p class="alert alert--ok">' + r.total + ' filas leídas: ' +
            r.creadas + ' creadas, ' + r.actualizadas + ' actualizadas.</p>';
          if (r.errores.length) {
            html += '<p class="alert alert--warning">' + r.errores.length + ' fila(s) con error:</p><ul>';
            r.errores.forEach(function (msg) {
              var li = document.createElement('li');
              li.textContent = msg;
              html += li.outerHTML;
            });
            html += '</ul>';
          }
          salida.innerHTML = html;
        } else {
          salida.innerHTML = '<p class="alert alert--error">' + data.error + '</p>';
        }
      })
      .catch(function () {
        salida.innerHTML = '<p class="alert alert--error">No se pudo importar. Revisa tu conexión e inténtalo de nuevo.</p>';
      })
      .finally(function () {
        if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }
      });
  });

  // ── Base de conocimiento: 🔄 Indexar (solo el propietario) ──────────────────
  // La primera vez se elige la carpeta de Windows y el navegador la recuerda (File System Access
  // API, Chrome/Edge; el handle vive en IndexedDB). Cada indexado compara la huella SHA-256 de
  // cada archivo contra el índice del servidor y sube SOLO lo nuevo o cambiado, en tandas (todo
  // en una petición se come el presupuesto por petición del worker). Solo archivos de texto.
  var KB_EXT_TEXTO = /\.(md|markdown|txt|ps1|bat|cmd|sql|sh|py|json|ya?ml|ini|reg|log|csv|xml|cfg|conf)$/i;
  var KB_TANDA_ARCHIVOS = 25;
  var KB_TANDA_BYTES = 1500000;
  var KB_MAX_BYTES = 3500000;
  var kbFaltantes = {};

  function kbIdb() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open('ds-hd-kb', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('carpetas'); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  async function kbCarpetaRecordada(carpeta) {
    try {
      var db = await kbIdb();
      return await new Promise(function (resolve) {
        var r = db.transaction('carpetas').objectStore('carpetas').get(carpeta);
        r.onsuccess = function () { resolve(r.result || null); };
        r.onerror = function () { resolve(null); };
      });
    } catch { return null; }
  }
  async function kbRecordarCarpeta(carpeta, handle) {
    try {
      var db = await kbIdb();
      db.transaction('carpetas', 'readwrite').objectStore('carpetas').put(handle, carpeta);
    } catch { /* sin IndexedDB: se pedirá la carpeta cada vez */ }
  }
  async function kbPintarRecordadas() {
    var etiquetas = document.querySelectorAll('[data-kb-carpeta-recordada]');
    for (var i = 0; i < etiquetas.length; i++) {
      var el = etiquetas[i];
      var h = await kbCarpetaRecordada(el.getAttribute('data-kb-carpeta-recordada'));
      el.textContent = h ? '📁 Carpeta recordada: ' + h.name : (window.showDirectoryPicker ? 'La primera vez te pedirá elegir la carpeta.' : (navigator.brave ? 'Brave tiene apagado elegir carpetas: actívalo en brave://flags/#file-system-access-api (o usa Chrome / Edge).' : 'Este navegador no recuerda carpetas: la elegirás cada vez.'));
    }
  }

  // Misma clave que `claveRutaKB` del servidor: ruta sin la carpeta raíz, en minúsculas.
  function kbClave(ruta) {
    var n = ruta.replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/^\/+|\/+$/g, '').trim().toLowerCase();
    var i = n.indexOf('/');
    return i >= 0 ? n.slice(i + 1) : n;
  }
  async function kbHuella(texto) {
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  async function kbRecorrer(dir, prefijo, salida) {
    for await (var par of dir.entries()) {
      var nombre = par[0];
      var h = par[1];
      if (nombre.charAt(0) === '.' || nombre.charAt(0) === '~') continue;
      var ruta = prefijo + '/' + nombre;
      if (h.kind === 'directory') await kbRecorrer(h, ruta, salida);
      else if (KB_EXT_TEXTO.test(nombre)) salida.archivos.push({ ruta: ruta, leer: h.getFile.bind(h) });
      else salida.ignorados += 1;
    }
  }
  function kbEstado(html) {
    var el = document.querySelector('[data-kb-indexar-estado]');
    if (el) el.innerHTML = html;
  }
  function kbEsc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function kbBotones(deshabilitar) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-kb-indexar],[data-kb-elegir]'), function (b) { b.disabled = deshabilitar; });
  }
  function kbPost(url, cuerpo) {
    return fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
      body: JSON.stringify(cuerpo),
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'Respuesta inválida del servidor (HTTP ' + r.status + ')' }; })
        .then(function (d) {
          // El errorHandler responde `{ error: CÓDIGO, mensaje }` a quien pide JSON.
          if (!r.ok) { d.ok = false; d.error = d.mensaje || d.error; }
          return d;
        });
    });
  }

  async function kbIndexar(carpeta, fuente) {
    kbBotones(true);
    try {
      var total = fuente.archivos.length;
      if (!total) {
        kbEstado('<p class="alert alert--error">La carpeta no tiene archivos de texto (.md, .txt, .ps1, .bat, .sql…).</p>');
        return;
      }
      kbEstado('<p class="muted">Comparando ' + total + ' archivo(s) con lo ya indexado…</p><progress style="width:100%"></progress>');
      var idx = await fetch('/app/kb/indice.json?carpeta=' + carpeta, { headers: { accept: 'application/json' } }).then(function (r) { return r.json(); });
      if (!idx.ok) throw new Error(idx.mensaje || idx.error || 'No se pudo leer el índice');
      var porClave = new Map(idx.indice.map(function (e) { return [e.clave, e]; }));
      var vistos = new Set();
      var cambios = [];
      var grandes = [];
      for (var i = 0; i < total; i++) {
        if (i % 25 === 0) kbEstado('<p class="muted">Revisando ' + (i + 1) + ' / ' + total + '…</p><progress max="' + total + '" value="' + (i + 1) + '" style="width:100%"></progress>');
        var a = fuente.archivos[i];
        var file = await a.leer();
        var clave = kbClave(a.ruta);
        vistos.add(clave);
        if (file.size > KB_MAX_BYTES) { grandes.push(a.ruta); continue; }
        var texto = await file.text();
        var previo = porClave.get(clave);
        if (previo && previo.huella === (await kbHuella(texto))) continue;
        cambios.push({ ruta: a.ruta, contenido: texto, bytes: file.size });
      }

      // Tandas por cantidad y por tamaño.
      var tandas = [[]];
      var bytes = 0;
      cambios.forEach(function (c) {
        var actual = tandas[tandas.length - 1];
        if (actual.length && (actual.length >= KB_TANDA_ARCHIVOS || bytes + c.bytes > KB_TANDA_BYTES)) { tandas.push([]); bytes = 0; }
        tandas[tandas.length - 1].push({ ruta: c.ruta, contenido: c.contenido });
        bytes += c.bytes;
      });
      var res = { creados: 0, actualizados: 0, omitidos: grandes.map(function (r) { return r + ': muy grande'; }) };
      var enviados = 0;
      for (var t = 0; t < tandas.length && cambios.length; t++) {
        kbEstado('<p class="muted">Subiendo cambios: ' + enviados + ' / ' + cambios.length + '…</p><progress max="' + cambios.length + '" value="' + enviados + '" style="width:100%"></progress>');
        var d = await kbPost('/app/kb/indexar', { carpeta: carpeta, archivos: tandas[t] });
        if (!d.ok) throw new Error('Se detuvo en la tanda ' + (t + 1) + ' de ' + tandas.length + ': ' + (d.error || 'error') + '. Vuelve a indexar: lo ya subido no se repite.');
        res.creados += d.creados || 0;
        res.actualizados += d.actualizados || 0;
        res.omitidos = res.omitidos.concat(d.omitidos || []);
        enviados += tandas[t].length;
      }

      var faltantes = idx.indice.filter(function (e) { return !vistos.has(e.clave); });
      kbFaltantes[carpeta] = faltantes.map(function (e) { return e.id; });
      var html = '<div class="alert alert--ok" role="status">✅ <strong>' + kbEsc(fuente.nombre) + '</strong>: ' +
        res.creados + ' nuevo(s), ' + res.actualizados + ' actualizado(s), ' + (total - cambios.length - grandes.length) + ' sin cambios' +
        (fuente.ignorados ? ' · ' + fuente.ignorados + ' archivo(s) que no son de texto se ignoraron' : '') + '.</div>';
      if (res.omitidos.length) {
        html += '<p class="alert alert--error">No se guardaron ' + res.omitidos.length + ': ' + res.omitidos.slice(0, 10).map(kbEsc).join(' · ') + (res.omitidos.length > 10 ? '…' : '') + '</p>';
      }
      if (faltantes.length) {
        html += '<div class="alert">⚠️ ' + faltantes.length + ' archivo(s) están en el CRM pero ya no en la carpeta: ' +
          faltantes.slice(0, 15).map(function (e) { return kbEsc(e.titulo); }).join(', ') + (faltantes.length > 15 ? '…' : '') +
          ' <button type="button" class="btn btn--sm btn--ghost" data-kb-quitar="' + carpeta + '">🗑️ Quitarlos del CRM</button></div>';
      }
      if (res.creados || res.actualizados) html += '<p><a class="btn btn--sm" href="/app/kb?carpeta=' + carpeta + '&orden=recientes">Ver lo indexado</a></p>';
      kbEstado(html);
    } catch (err) {
      kbEstado('<p class="alert alert--error">' + kbEsc(err && err.message ? err.message : 'Se perdió la conexión. Vuelve a indexar: lo ya subido no se repite.') + '</p>');
    } finally {
      kbBotones(false);
    }
  }

  async function kbIndexarConHandle(carpeta, handle) {
    var permiso = await handle.queryPermission({ mode: 'read' });
    if (permiso !== 'granted') permiso = await handle.requestPermission({ mode: 'read' });
    if (permiso !== 'granted') { kbEstado('<p class="alert alert--error">Sin permiso para leer la carpeta.</p>'); return; }
    kbEstado('<p class="muted">Leyendo la carpeta ' + kbEsc(handle.name) + '…</p>');
    var fuente = { nombre: handle.name, archivos: [], ignorados: 0 };
    await kbRecorrer(handle, handle.name, fuente);
    await kbIndexar(carpeta, fuente);
  }

  async function kbElegir(carpeta) {
    if (!window.showDirectoryPicker) {
      var input = document.querySelector('[data-kb-input="' + carpeta + '"]');
      if (input) input.click();
      return;
    }
    try {
      var handle = await window.showDirectoryPicker({ id: 'kb-' + carpeta, mode: 'read' });
      await kbRecordarCarpeta(carpeta, handle);
      kbPintarRecordadas();
      await kbIndexarConHandle(carpeta, handle);
    } catch (err) {
      if (err && err.name === 'AbortError') return; // canceló el selector
      kbEstado('<p class="alert alert--error">' + kbEsc(err && err.message ? err.message : 'No se pudo abrir la carpeta') + '</p>');
    }
  }

  // Acceso a la KB → Rutas: «📂 Elegir» abre el explorador, recuerda la carpeta para 🔄 Indexar
  // (sin indexar todavía) y, si la casilla está vacía o es de otra carpeta, pone su nombre.
  document.addEventListener('click', async function (e) {
    var btn = e.target.closest && e.target.closest('[data-kb-recordar]');
    if (!btn) return;
    var carpeta = btn.getAttribute('data-kb-recordar');
    if (!window.showDirectoryPicker) {
      avisarAlCentro(navigator.brave
        ? 'Brave trae apagada la opción de elegir carpetas.\n\n1. Abre en otra pestaña: brave://flags/#file-system-access-api\n2. Ponla en «Enabled» y dale «Relaunch».\n\nO usa Chrome / Edge.'
        : 'Este navegador no deja elegir carpetas. Usa Chrome o Edge.');
      return;
    }
    try {
      var handle = await window.showDirectoryPicker({ id: 'kb-' + carpeta, mode: 'read' });
      await kbRecordarCarpeta(carpeta, handle);
      kbPintarRecordadas();
      var input = document.querySelector('[data-kb-ruta="' + carpeta + '"]');
      if (input) {
        var actual = input.value.trim().replace(/[\\/]+$/, '');
        var ultimo = actual.split(/[\\/]/).pop() || '';
        if (ultimo.toLowerCase() !== handle.name.toLowerCase()) input.value = handle.name;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      avisarAlCentro(err && err.message ? err.message : 'No se pudo abrir la carpeta');
    }
  });

  document.addEventListener('click', function (e) {
    var indexar = e.target.closest('[data-kb-indexar]');
    var elegir = e.target.closest('[data-kb-elegir]');
    var quitar = e.target.closest('[data-kb-quitar]');
    if (indexar) {
      var carpeta = indexar.getAttribute('data-kb-indexar');
      kbCarpetaRecordada(carpeta).then(function (handle) {
        if (handle && window.showDirectoryPicker) {
          kbIndexarConHandle(carpeta, handle).catch(function (err) {
            // La carpeta se movió o se borró: volver a elegirla.
            kbEstado('<p class="alert alert--error">No se pudo abrir «' + kbEsc(handle.name) + '» (' + kbEsc(err && err.message ? err.message : 'error') + '). Elige la carpeta otra vez con 📂.</p>');
          });
        } else {
          kbElegir(carpeta);
        }
      });
    } else if (elegir) {
      kbElegir(elegir.getAttribute('data-kb-elegir'));
    } else if (quitar) {
      var c = quitar.getAttribute('data-kb-quitar');
      var ids = kbFaltantes[c] || [];
      if (!ids.length) return;
      preguntarAlCentro('¿Quitar del CRM ' + ids.length + ' archivo(s) que ya no están en la carpeta?', function (ok) {
        if (!ok) return;
        quitar.disabled = true;
        kbPost('/app/kb/quitar', { carpeta: c, ids: ids }).then(function (d) {
          if (!d.ok) throw new Error(d.error || 'No se pudo quitar');
          kbFaltantes[c] = [];
          kbEstado('<div class="alert alert--ok" role="status">🗑️ ' + d.quitados + ' archivo(s) quitados del CRM.</div>');
        }).catch(function (err) {
          quitar.disabled = false;
          kbEstado('<p class="alert alert--error">' + kbEsc(err.message) + '</p>');
        });
      });
    }
  });

  // Respaldo para navegadores sin File System Access (Firefox): elegir la carpeta cada vez.
  document.addEventListener('change', function (e) {
    var input = e.target.closest && e.target.closest('[data-kb-input]');
    if (!input || !input.files || !input.files.length) return;
    var files = Array.prototype.slice.call(input.files);
    var nombre = (files[0].webkitRelativePath || '').split('/')[0] || 'carpeta';
    var fuente = { nombre: nombre, archivos: [], ignorados: 0 };
    files.forEach(function (f) {
      if (KB_EXT_TEXTO.test(f.name || '')) fuente.archivos.push({ ruta: f.webkitRelativePath || f.name, leer: function () { return Promise.resolve(f); } });
      else fuente.ignorados += 1;
    });
    kbIndexar(input.getAttribute('data-kb-input'), fuente);
    input.value = '';
  });

  // ── Configuración → Integraciones: "probar conexión" (webhook n8n / WhatsApp) ──
  document.addEventListener('click', function (e) {
    var btnWebhook = e.target.closest('[data-probar-webhook]');
    if (btnWebhook) {
      var canal = btnWebhook.getAttribute('data-probar-webhook');
      var input = document.querySelector('[data-n8n-url="' + canal + '"]');
      var salida = document.querySelector('[data-resultado-webhook="' + canal + '"]');
      if (!input || !salida) return;
      if (!input.value) {
        salida.textContent = 'Escribe una URL primero.';
        return;
      }
      btnWebhook.disabled = true;
      btnWebhook.classList.add('is-loading');
      salida.textContent = 'Probando…';
      fetch('/app/configuracion/integraciones/probar-webhook', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
        body: JSON.stringify({ url: input.value }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          salida.textContent = (data.ok ? '✅ ' : '❌ ') + data.detalle;
        })
        .catch(function () {
          salida.textContent = '❌ No se pudo probar. Revisa tu conexión.';
        })
        .finally(function () {
          btnWebhook.disabled = false;
          btnWebhook.classList.remove('is-loading');
        });
      return;
    }

    var btnWhatsapp = e.target.closest('[data-probar-whatsapp]');
    if (btnWhatsapp) {
      var tel = document.querySelector('[data-whatsapp-tel]');
      var key = document.querySelector('[data-whatsapp-key]');
      var salidaWa = document.querySelector('[data-resultado-whatsapp]');
      if (!tel || !key || !salidaWa) return;
      if (!tel.value || !key.value) {
        salidaWa.textContent = 'Completa teléfono y API key primero.';
        return;
      }
      btnWhatsapp.disabled = true;
      btnWhatsapp.classList.add('is-loading');
      salidaWa.textContent = 'Probando…';
      fetch('/app/configuracion/integraciones/probar-whatsapp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
        body: JSON.stringify({ telefono: tel.value, apiKey: key.value }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          salidaWa.textContent = (data.ok ? '✅ ' : '❌ ') + data.detalle;
        })
        .catch(function () {
          salidaWa.textContent = '❌ No se pudo probar. Revisa tu conexión.';
        })
        .finally(function () {
          btnWhatsapp.disabled = false;
          btnWhatsapp.classList.remove('is-loading');
        });
      return;
    }

    var btnWaCli = e.target.closest('[data-probar-wa-clientes]');
    if (btnWaCli) {
      var telCli = document.querySelector('[data-wa-prueba-tel]');
      var salidaCli = document.querySelector('[data-resultado-wa-clientes]');
      if (!telCli || !salidaCli) return;
      btnWaCli.disabled = true;
      salidaCli.textContent = 'Enviando…';
      fetch('/app/configuracion/integraciones/probar-whatsapp-clientes', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
        body: JSON.stringify({ telefono: telCli.value }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) { salidaCli.textContent = (data.ok ? '✅ ' : '❌ ') + data.detalle; })
        .catch(function () { salidaCli.textContent = '❌ No se pudo probar.'; })
        .finally(function () { btnWaCli.disabled = false; });
      return;
    }

    var btnWaOtros = e.target.closest('[data-probar-whatsapp-otros]');
    if (btnWaOtros) {
      var area = document.querySelector('[data-whatsapp-otros]');
      var lista = document.querySelector('[data-resultado-whatsapp-otros]');
      if (!area || !lista) return;
      lista.innerHTML = '';
      var filas = area.value.split(/\r?\n/).map(function (l) {
        return l.split(/[,|\t]/).map(function (p) { return p.trim(); });
      }).filter(function (p) { return p.length >= 3 && p[1] && p[2]; });
      if (!filas.length) {
        lista.textContent = 'Escribe al menos una línea: Nombre, teléfono, API key.';
        return;
      }
      btnWaOtros.disabled = true;
      Promise.all(filas.map(function (p) {
        var li = document.createElement('li');
        li.textContent = p[0] + ': probando…';
        lista.appendChild(li);
        return fetch('/app/configuracion/integraciones/probar-whatsapp', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
          body: JSON.stringify({ telefono: p[1], apiKey: p[2] }),
        })
          .then(function (r) { return r.json(); })
          .then(function (data) { li.textContent = p[0] + ': ' + (data.ok ? '✅ ' : '❌ ') + data.detalle; })
          .catch(function () { li.textContent = p[0] + ': ❌ no se pudo probar'; });
      })).finally(function () { btnWaOtros.disabled = false; });
      return;
    }

    var btnCorreo = e.target.closest('[data-probar-correo]');
    if (btnCorreo) {
      var dest = document.querySelector('[data-correo-prueba]');
      var salidaCorreo = document.querySelector('[data-resultado-correo]');
      if (!dest || !salidaCorreo) return;
      if (!dest.value || dest.value.indexOf('@') === -1) {
        salidaCorreo.textContent = 'Escribe un correo de destino primero.';
        return;
      }
      btnCorreo.disabled = true;
      btnCorreo.classList.add('is-loading');
      salidaCorreo.textContent = 'Enviando…';
      fetch('/app/configuracion/integraciones/probar-correo', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
        body: JSON.stringify({ email: dest.value }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          salidaCorreo.textContent = (data.ok ? '✅ ' : '❌ ') + data.detalle;
        })
        .catch(function () {
          salidaCorreo.textContent = '❌ No se pudo probar. Revisa tu conexión.';
        })
        .finally(function () {
          btnCorreo.disabled = false;
          btnCorreo.classList.remove('is-loading');
        });
    }
  });
  // ¿Le llegó? Lo que Brevo registró de lo enviado a una dirección.
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-revisar-entregas]');
    if (!btn) return;
    var dest = document.querySelector('[data-entregas-correo]');
    var salida = document.querySelector('[data-resultado-entregas]');
    if (!dest || !salida) return;
    if (!dest.value || dest.value.indexOf('@') === -1) { salida.textContent = 'Escribe un correo primero.'; return; }
    btn.disabled = true;
    btn.classList.add('is-loading');
    salida.textContent = 'Consultando…';
    fetch('/app/configuracion/integraciones/entregas-correo', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
      body: JSON.stringify({ email: dest.value }),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        salida.textContent = '';
        var p = document.createElement('p');
        p.className = 'muted';
        p.textContent = (data.ok ? '' : '❌ ') + data.detalle;
        salida.appendChild(p);
        if (!data.eventos || !data.eventos.length) return;
        var tabla = document.createElement('table');
        tabla.className = 'data-table';
        tabla.innerHTML = '<thead><tr><th>Fecha</th><th>Qué pasó</th><th>Asunto</th><th>Motivo</th></tr></thead>';
        var cuerpo = document.createElement('tbody');
        data.eventos.forEach(function (ev) {
          var tr = document.createElement('tr');
          var fecha = ev.fecha ? new Date(ev.fecha).toLocaleString('es-MX') : '';
          [fecha, ev.evento, ev.asunto, ev.motivo].forEach(function (v) {
            var td = document.createElement('td');
            td.textContent = v || '—';
            tr.appendChild(td);
          });
          cuerpo.appendChild(tr);
        });
        tabla.appendChild(cuerpo);
        salida.appendChild(tabla);
      })
      .catch(function () { salida.textContent = '❌ No se pudo consultar. Revisa tu conexión.'; })
      .finally(function () { btn.disabled = false; btn.classList.remove('is-loading'); });
  });

  // ── Adjuntos de ticket ──────────────────────────────────────────────────
  // Modo "detalle": sube al instante contra el ticket. Modo "crear": acumula en un
  // campo oculto (JSON) que se manda al crear el ticket.
  var ADJ_MAX = 700 * 1024;
  function leerBase64(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var d = String(reader.result || '');
      cb(d.indexOf(',') >= 0 ? d.slice(d.indexOf(',') + 1) : d);
    };
    reader.readAsDataURL(file);
  }
  function nuevosCrear(cont) {
    var campo = document.querySelector('[data-adjuntos-nuevos]');
    var lista = cont.querySelector('[data-adjuntos-preview]');
    try { return { campo: campo, lista: lista, arr: JSON.parse(campo.value || '[]') }; }
    catch (e) { void e; return { campo: campo, lista: lista, arr: [] }; }
  }
  function pintaPreview(st) {
    if (!st.lista) return;
    st.lista.innerHTML = st.arr.length
      ? st.arr.map(function (a, i) {
          return '<li>📎 ' + a.nombre + ' <button type="button" class="btn btn--ghost btn--sm" data-quitar-nuevo="' + i + '">✕</button></li>';
        }).join('')
      : '<li class="muted">Sin adjuntos.</li>';
  }
  function agregarAdjunto(file) {
    var cont = file.__cont || document.querySelector('[data-adjuntos]');
    if (!cont) return;
    var modo = cont.getAttribute('data-adjuntos-modo') || 'detalle';
    var salida = cont.querySelector('[data-adjunto-resultado]');
    if (file.size > ADJ_MAX) { if (salida) salida.textContent = '❌ "' + file.name + '" supera 700 KB'; return; }

    if (modo === 'crear') {
      leerBase64(file, function (b64) {
        var st = nuevosCrear(cont);
        if (st.arr.length >= 20) return;
        st.arr.push({ nombre: file.name || 'adjunto', contentType: file.type || 'application/octet-stream', base64: b64 });
        st.campo.value = JSON.stringify(st.arr);
        pintaPreview(st);
      });
      return;
    }
    var base = cont.getAttribute('data-adjuntos-base');
    if (!base) return;
    if (salida) salida.textContent = 'Subiendo "' + file.name + '"…';
    leerBase64(file, function (b64) {
      fetch(base + '/adjuntos', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
        body: JSON.stringify({ nombre: file.name || 'adjunto', contentType: file.type || 'application/octet-stream', base64: b64 }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data.ok) {
            // Recargar borraría una respuesta a medio escribir: en ese caso solo se avisa.
            var borrador = Array.prototype.some.call(document.querySelectorAll('[data-nota-form] textarea'), function (t) { return t.value.trim(); });
            if (borrador) { if (salida) salida.textContent = '✅ "' + file.name + '" adjuntado al ticket (aparecerá en la lista al recargar).'; }
            else window.location.reload();
          }
          else if (salida) salida.textContent = '❌ ' + (data.detalle || 'No se pudo subir');
        })
        .catch(function () { if (salida) salida.textContent = '❌ No se pudo subir. Revisa tu conexión.'; });
    });
  }

  document.addEventListener('change', function (e) {
    var input = e.target.closest('[data-adjunto-file]');
    if (!input || !input.files) return;
    var cont = input.closest('[data-adjuntos]');
    Array.prototype.forEach.call(input.files, function (f) { f.__cont = cont; agregarAdjunto(f); });
    input.value = '';
  });
  document.addEventListener('click', function (e) {
    var q = e.target.closest('[data-quitar-nuevo]');
    if (!q) return;
    var cont = q.closest('[data-adjuntos]');
    var st = nuevosCrear(cont);
    st.arr.splice(parseInt(q.getAttribute('data-quitar-nuevo'), 10), 1);
    st.campo.value = JSON.stringify(st.arr);
    pintaPreview(st);
  });
  document.addEventListener('paste', function (e) {
    // Pegar dentro de la descripción la inserta en el texto (ver rteImagenes): no se agrega
    // además como adjunto, o la misma captura quedaba guardada dos veces.
    if (e.target.closest && e.target.closest('[data-descripcion-editor]')) return;
    var cont = document.querySelector('[data-adjuntos] [data-adjunto-file]');
    if (!cont) return;
    cont = cont.closest('[data-adjuntos]');
    var items = (e.clipboardData && e.clipboardData.items) || [];
    Array.prototype.forEach.call(items, function (it) {
      if (it.kind === 'file') { var f = it.getAsFile(); if (f) { f.__cont = cont; agregarAdjunto(f); } }
    });
  });
  // ── Capturas en la respuesta de un ticket ───────────────────────────────
  // Se comprimen en el navegador (máx. 1600 px, JPEG) y viajan en un campo oculto (JSON) con la
  // respuesta; el servidor las guarda como adjuntos y las muestra en el hilo y en el correo.
  (function () {
    var MAX_IMGS = 5;
    var MAX_DIM = 1600;
    function campoDe(form) { return form.querySelector('[data-nota-imagenes-campo]'); }
    function leer(form) { try { return JSON.parse(campoDe(form).value || '[]'); } catch (e) { void e; return []; } }
    function pintar(form, arr) {
      campoDe(form).value = arr.length ? JSON.stringify(arr) : '';
      var prev = form.querySelector('[data-nota-imagenes-preview]');
      if (!prev) return;
      prev.innerHTML = arr.map(function (a, i) {
        return '<span><img class="adjunto-thumb" alt="" src="data:' + a.contentType + ';base64,' + a.base64 + '" />' +
          ' <button type="button" class="btn btn--ghost btn--sm" data-nota-quitar-img="' + i + '">✕</button></span>';
      }).join('');
    }
    function comprimir(file, cb) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var escala = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * escala);
          c.height = Math.round(img.height * escala);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var d = c.toDataURL('image/jpeg', 0.82);
          cb(d.slice(d.indexOf(',') + 1));
        };
        img.onerror = function () { toast('No se pudo leer la imagen'); };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    }
    function agregar(form, file) {
      if (!file || !/^image\//.test(file.type)) return;
      comprimir(file, function (b64) {
        var arr = leer(form);
        if (arr.length >= MAX_IMGS) { toast('Máximo ' + MAX_IMGS + ' imágenes por respuesta'); return; }
        if (b64.length * 0.75 > ADJ_MAX) { toast('"' + (file.name || 'captura') + '" sigue pesando más de 700 KB'); return; }
        arr.push({ nombre: (file.name || 'captura').replace(/\.[^.]+$/, '') + '.jpg', contentType: 'image/jpeg', base64: b64 });
        pintar(form, arr);
      });
    }
    document.addEventListener('change', function (e) {
      var input = e.target.closest('[data-nota-imagenes-file]');
      if (!input || !input.files) return;
      var form = input.closest('[data-nota-form]');
      Array.prototype.forEach.call(input.files, function (f) { agregar(form, f); });
      input.value = '';
    });
    document.addEventListener('click', function (e) {
      var q = e.target.closest('[data-nota-quitar-img]');
      if (!q) return;
      var form = q.closest('[data-nota-form]');
      var arr = leer(form);
      arr.splice(parseInt(q.getAttribute('data-nota-quitar-img'), 10), 1);
      pintar(form, arr);
    });
    // Pegar una captura en la caja de respuesta la agrega a la respuesta (no a los adjuntos
    // generales del ticket): fase de captura para ganarle al pegado de adjuntos de abajo.
    document.addEventListener('paste', function (e) {
      var form = e.target.closest && e.target.closest('[data-nota-form]');
      if (!form) return;
      var items = (e.clipboardData && e.clipboardData.items) || [];
      var hubo = false;
      Array.prototype.forEach.call(items, function (it) {
        if (it.kind === 'file' && /^image\//.test(it.type)) { hubo = true; agregar(form, it.getAsFile()); }
      });
      if (hubo) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  })();

  // Botón 🖼️ Imagen del editor: si el destino es el editor enriquecido de la descripción,
  // inserta la imagen INLINE (ver rteImagenes abajo); si no (p. ej. "Agregar nota"), abre el
  // selector de adjuntos normal como antes.
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-insertar-imagen]');
    if (!btn) return;
    e.preventDefault();
    var destino = btn.getAttribute('data-destino') && document.querySelector(btn.getAttribute('data-destino'));
    if (destino && destino.hasAttribute('data-descripcion-editor')) {
      var input = destino.parentElement.querySelector('[data-descripcion-img-input]');
      if (input) input.click();
      return;
    }
    // En la caja de respuesta la imagen va a las capturas de ESA respuesta. Antes caía en los
    // adjuntos generales, que suben y recargan la página: se perdía lo escrito y la imagen no
    // salía en la respuesta.
    var notaForm = destino && destino.closest('[data-nota-form]');
    var notaFile = notaForm && notaForm.querySelector('[data-nota-imagenes-file]');
    if (notaFile) { notaFile.click(); return; }
    var f = document.querySelector('[data-adjuntos] [data-adjunto-file]');
    if (f) f.click();
    else toast('Abre la sección "Adjuntos" para agregar imágenes');
  });

  // ── Editor enriquecido de descripción: pegar/insertar imágenes inline ────
  // Las imágenes se comprimen en el navegador (canvas) e insertan como
  // data: URI para verse al instante; el servidor las "desinfla" a adjuntos
  // reales al crear el ticket (ver desinflarImagenesDescripcion en el backend).
  (function () {
    var RTE_MAX_DIM = 1400;
    var RTE_MAX_BYTES = 680 * 1024;

    function comprimirImagen(file, maxDim, calidad) {
      return new Promise(function (resolve, reject) {
        // FileReader (data:) y no createObjectURL: la CSP (`img-src 'self' data: https:`)
        // bloquea las imágenes `blob:` y la imagen nunca cargaba.
        var lector = new FileReader();
        var img = new Image();
        img.onload = function () {
          var w = img.naturalWidth || 1;
          var h = img.naturalHeight || 1;
          var escala = Math.min(1, maxDim / Math.max(w, h));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(w * escala));
          cv.height = Math.max(1, Math.round(h * escala));
          var ctx = cv.getContext('2d');
          if (!ctx) { reject(new Error('sin canvas')); return; }
          ctx.drawImage(img, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL('image/jpeg', calidad));
        };
        img.onerror = function () { reject(new Error('No se pudo leer la imagen')); };
        lector.onload = function () { img.src = lector.result; };
        lector.onerror = function () { reject(new Error('No se pudo leer la imagen')); };
        lector.readAsDataURL(file);
      });
    }

    function tamanoDataUri(d) {
      var i = d.indexOf(',');
      var b64 = i >= 0 ? d.slice(i + 1) : d;
      return Math.ceil((b64.length * 3) / 4);
    }

    function insertarNodoEnEditor(editor, nodo) {
      editor.focus();
      var sel = window.getSelection();
      var range = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
      if (range && editor.contains(range.commonAncestorContainer)) {
        range.deleteContents();
        range.insertNode(nodo);
        range.setStartAfter(nodo);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      } else {
        editor.appendChild(nodo);
      }
    }

    function insertarImagenEnEditor(editor, file) {
      if (!file || file.type.indexOf('image/') !== 0) { toast('Solo se pueden insertar imágenes'); return; }
      comprimirImagen(file, RTE_MAX_DIM, 0.72)
        .then(function (d) {
          if (tamanoDataUri(d) <= RTE_MAX_BYTES) return d;
          return comprimirImagen(file, 1000, 0.55);
        })
        .then(function (d) {
          if (tamanoDataUri(d) > RTE_MAX_BYTES) { toast('La imagen es muy grande, incluso comprimida'); return; }
          var img = document.createElement('img');
          img.src = d;
          insertarNodoEnEditor(editor, img);
        })
        .catch(function () { toast('No se pudo procesar la imagen'); });
    }

    document.addEventListener('paste', function (e) {
      var editor = e.target.closest('[data-descripcion-editor]');
      if (!editor) return;
      var items = (e.clipboardData && e.clipboardData.items) || [];
      var archivo = null;
      Array.prototype.forEach.call(items, function (it) {
        if (!archivo && it.kind === 'file' && it.type.indexOf('image/') === 0) archivo = it.getAsFile();
      });
      if (archivo) { e.preventDefault(); insertarImagenEnEditor(editor, archivo); }
    });

    document.addEventListener('change', function (e) {
      var input = e.target.closest('[data-descripcion-img-input]');
      if (!input || !input.files || !input.files[0]) return;
      var editor = input.parentElement.querySelector('[data-descripcion-editor]');
      if (editor) insertarImagenEnEditor(editor, input.files[0]);
      input.value = '';
    });

    // ── Selección de imagen dentro del editor: barra flotante (tamaño/flotar/quitar) ──
    var toolbar = null;
    var imgSeleccionada = null;

    function quitarToolbar() {
      if (toolbar) { toolbar.remove(); toolbar = null; }
      if (imgSeleccionada) { imgSeleccionada.classList.remove('rte-img--seleccionada'); imgSeleccionada = null; }
    }

    function posicionarToolbar() {
      if (!toolbar || !imgSeleccionada) return;
      var r = imgSeleccionada.getBoundingClientRect();
      toolbar.style.top = Math.max(4, r.top - toolbar.offsetHeight - 6) + 'px';
      toolbar.style.left = Math.max(4, r.left) + 'px';
    }

    function mostrarToolbar(img) {
      quitarToolbar();
      imgSeleccionada = img;
      img.classList.add('rte-img--seleccionada');
      toolbar = document.createElement('div');
      toolbar.className = 'rte-img-toolbar';
      toolbar.innerHTML =
        '<button type="button" data-rte-size="240px" title="Chica">S</button>' +
        '<button type="button" data-rte-size="420px" title="Mediana">M</button>' +
        '<button type="button" data-rte-size="100%" title="Grande">L</button>' +
        '<button type="button" data-rte-float="none" title="Sin flotar">▭</button>' +
        '<button type="button" data-rte-float="left" title="Flotar a la izquierda">◧</button>' +
        '<button type="button" data-rte-float="right" title="Flotar a la derecha">◨</button>' +
        '<button type="button" data-rte-quitar title="Quitar imagen">🗑️</button>';
      document.body.appendChild(toolbar);
      posicionarToolbar();
    }

    document.addEventListener('click', function (e) {
      var img = e.target.closest('.rte-editor img');
      if (img) { e.preventDefault(); mostrarToolbar(img); return; }
      if (e.target.closest('.rte-img-toolbar')) return;
      quitarToolbar();
    });

    document.addEventListener('click', function (e) {
      if (!imgSeleccionada) return;
      var tb = e.target.closest('.rte-img-toolbar');
      if (!tb) return;
      var tam = e.target.closest('[data-rte-size]');
      var flot = e.target.closest('[data-rte-float]');
      var quitar = e.target.closest('[data-rte-quitar]');
      if (tam) {
        imgSeleccionada.style.width = tam.getAttribute('data-rte-size');
        imgSeleccionada.style.height = 'auto';
      } else if (flot) {
        var f = flot.getAttribute('data-rte-float');
        if (f === 'none') { imgSeleccionada.style.float = ''; imgSeleccionada.style.margin = ''; }
        else { imgSeleccionada.style.float = f; imgSeleccionada.style.margin = f === 'left' ? '0 0.75rem 0.5rem 0' : '0 0 0.5rem 0.75rem'; }
      } else if (quitar) {
        var img = imgSeleccionada;
        quitarToolbar();
        img.remove();
        return;
      }
      posicionarToolbar();
    });

    window.addEventListener('scroll', function () { if (imgSeleccionada) posicionarToolbar(); }, true);
    window.addEventListener('resize', function () { if (imgSeleccionada) posicionarToolbar(); });

    // ── Sincroniza el HTML del editor al textarea oculto antes de enviar ────
    document.addEventListener('submit', function (e) {
      var form = e.target.closest('[data-form-ticket]');
      if (!form) return;
      var editor = form.querySelector('[data-descripcion-editor]');
      var oculto = form.querySelector('#ticket-descripcion');
      if (!editor || !oculto) return;
      quitarToolbar();
      var texto = editor.textContent || '';
      if (!texto.trim() && !editor.querySelector('img')) {
        e.preventDefault();
        toast('Describe el problema antes de guardar');
        editor.focus();
        return;
      }
      // Las imágenes que ya son adjuntos del ticket (al editar) viajan solo con su referencia:
      // el servidor ya las tiene, y reenviar su contenido puede pasar el límite del formulario.
      var copia = editor.cloneNode(true);
      copia.querySelectorAll('img[data-adj-id]').forEach(function (img) { img.removeAttribute('src'); });
      oculto.value = copia.innerHTML;
    });
  })();

  // ── Form de ticket: buscador de contacto → autocompleta empresa y correo ──
  // Lista propia (no <datalist>): el datalist nativo solo compara contra el nombre en algunos
  // navegadores (Brave/Chrome) y "no hacía nada" al buscar por empresa o correo. Los datos siguen
  // viviendo en el <datalist> (data-opciones), que el navegador no muestra solo.
  function opcionesContacto(busca) {
    var dl = busca && document.getElementById(busca.getAttribute('data-opciones'));
    return dl ? Array.prototype.slice.call(dl.options) : [];
  }
  function sinAcentosMin(t) {
    return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function aplicarContacto(busca, opt) {
    var wrap = busca.closest('[data-contacto-picker]');
    if (!wrap) return;
    var nombre = wrap.querySelector('[data-c-nombre]');
    var correo = wrap.querySelector('[data-c-correo]');
    var empresa = wrap.querySelector('[data-c-empresa]');
    var sugerir = wrap.querySelector('[data-c-sugerir-cc]');
    var otroEmail = opt ? opt.getAttribute('data-otro-email') : '';
    if (sugerir) {
      sugerir.hidden = !otroEmail;
      var btnCc = sugerir.querySelector('[data-c-agregar-cc]');
      if (btnCc && otroEmail) {
        btnCc.textContent = '＋ Copia (CC) a ' + opt.getAttribute('data-otro-nombre') + ' — contacto ' + opt.getAttribute('data-otro-rol');
        btnCc.setAttribute('data-email', otroEmail);
      }
    }
    if (otroEmail) {
      var copias = wrap.querySelector('[data-c-copias]');
      if (copias) copias.open = true;
    }
    if (opt && opt.getAttribute('data-solo-empresa')) {
      // Empresa sin contactos: solo se llena la empresa; el contacto se escribe a mano.
      if (nombre) nombre.value = '';
      if (correo) correo.value = '';
      if (empresa) empresa.value = opt.getAttribute('data-empresa');
      verCamposContacto(wrap, true);
      if (nombre) nombre.focus();
    } else if (opt) {
      if (nombre) nombre.value = opt.value;
      if (correo) correo.value = opt.getAttribute('data-email') || '';
      if (empresa && opt.getAttribute('data-empresa')) empresa.value = opt.getAttribute('data-empresa');
      // Contacto elegido: se resume en una tarjeta y se sigue con el asunto.
      mostrarTarjetaContacto(wrap);
      var asunto = wrap.closest('form') && wrap.closest('form').querySelector('[name="asunto"]');
      if (asunto) asunto.focus();
    } else if (nombre) {
      nombre.value = busca.value;
      // Lo escrito no es un contacto de la lista: se muestran los campos para completarlo.
      verCamposContacto(wrap, !!busca.value.trim());
    }
    poblarCcPicker(wrap);
  }
  function verCamposContacto(wrap, ver) {
    var campos = wrap.querySelector('[data-c-campos]');
    if (campos) campos.hidden = !ver;
  }
  function mostrarTarjetaContacto(wrap) {
    var tarjeta = wrap.querySelector('[data-c-tarjeta]');
    if (!tarjeta) return;
    var val = function (sel) { var el = wrap.querySelector(sel); return el ? el.value.trim() : ''; };
    var empresa = val('[data-c-empresa]');
    tarjeta.querySelector('[data-c-t-nombre]').textContent = '✔ ' + (val('[data-c-nombre]') || '(sin nombre)');
    tarjeta.querySelector('[data-c-t-empresa]').textContent = empresa ? ' · ' + empresa : '';
    tarjeta.querySelector('[data-c-t-correo]').textContent = val('[data-c-correo]') || 'sin correo';
    tarjeta.hidden = false;
    verCamposContacto(wrap, false);
    var buscador = wrap.querySelector('[data-c-buscador]');
    if (buscador) buscador.hidden = true;
  }
  // ✏️ Cambiar: vuelve a mostrar el buscador y los campos para corregir o elegir a otro.
  document.addEventListener('click', function (e) {
    // Toda la tarjeta verde sirve (no solo el botón): antes había que atinarle a «Cambiar».
    var btn = e.target.closest && (e.target.closest('[data-c-cambiar]') || e.target.closest('[data-c-tarjeta]'));
    if (!btn) return;
    var wrap = btn.closest('[data-contacto-picker]');
    wrap.querySelector('[data-c-tarjeta]').hidden = true;
    verCamposContacto(wrap, true);
    var buscador = wrap.querySelector('[data-c-buscador]');
    if (buscador) buscador.hidden = false;
    var busca = wrap.querySelector('[data-buscar-contacto]');
    if (busca) { busca.focus(); busca.select(); }
  });
  function cajaSugerencias(busca) {
    var caja = busca.parentNode.querySelector('.sugerencias');
    if (!caja) {
      caja = document.createElement('ul');
      caja.className = 'sugerencias';
      caja.setAttribute('role', 'listbox');
      caja.hidden = true;
      busca.parentNode.style.position = 'relative';
      busca.parentNode.appendChild(caja);
    }
    return caja;
  }
  function pintarSugerencias(busca) {
    var caja = cajaSugerencias(busca);
    var palabras = sinAcentosMin(busca.value).split(/\s+/).filter(Boolean);
    caja.__ops = [];
    if (!palabras.length) { caja.hidden = true; return; }
    caja.__ops = opcionesContacto(busca).filter(function (o) {
      var texto = sinAcentosMin(o.value + ' ' + o.getAttribute('data-empresa') + ' ' + o.getAttribute('data-email'));
      return palabras.every(function (p) { return texto.indexOf(p) !== -1; });
    }).slice(0, 12);
    caja.__activo = -1;
    caja.innerHTML = caja.__ops.length
      ? caja.__ops.map(function (o, i) {
          return '<li role="option" data-i="' + i + '"><strong>' + escHtmlTexto(o.value) + '</strong> <span class="muted">' +
            escHtmlTexto(o.textContent.trim()) + '</span></li>';
        }).join('')
      : '<li class="muted" aria-disabled="true">Sin coincidencias — se usará lo escrito como contacto nuevo</li>';
    caja.hidden = false;
  }
  function elegirSugerencia(busca, i) {
    var caja = cajaSugerencias(busca);
    var opt = caja.__ops && caja.__ops[i];
    if (!opt) return;
    busca.value = opt.value;
    caja.hidden = true;
    aplicarContacto(busca, opt);
  }
  document.addEventListener('input', function (e) {
    var busca = e.target.closest && e.target.closest('[data-buscar-contacto]');
    if (!busca) return;
    pintarSugerencias(busca);
    aplicarContacto(busca, null);
  });
  document.addEventListener('keydown', function (e) {
    var busca = e.target.closest && e.target.closest('[data-buscar-contacto]');
    if (!busca) return;
    var caja = cajaSugerencias(busca);
    if (caja.hidden || !caja.__ops || !caja.__ops.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      var n = caja.__ops.length;
      caja.__activo = ((caja.__activo + (e.key === 'ArrowDown' ? 1 : -1)) % n + n) % n;
      Array.prototype.forEach.call(caja.children, function (li, i) { li.classList.toggle('is-activo', i === caja.__activo); });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      elegirSugerencia(busca, caja.__activo >= 0 ? caja.__activo : 0);
    } else if (e.key === 'Escape') {
      caja.hidden = true;
    }
  });
  document.addEventListener('mousedown', function (e) {
    var li = e.target.closest && e.target.closest('.sugerencias li[data-i]');
    if (li) {
      e.preventDefault();
      var busca = li.closest('.sugerencias').parentNode.querySelector('[data-buscar-contacto]');
      if (busca) elegirSugerencia(busca, Number(li.getAttribute('data-i')));
      return;
    }
    Array.prototype.forEach.call(document.querySelectorAll('.sugerencias'), function (c) {
      if (!c.parentNode.contains(e.target)) c.hidden = true;
    });
  });

  // Lista de CC: los demás contactos (con correo) de la misma empresa, sin el contacto del
  // ticket ni los que ya están en CC — igual que el selector del CRM viejo.
  function poblarCcPicker(wrap) {
    var sel = wrap && wrap.querySelector('[data-c-cc-picker]');
    var busca = wrap && wrap.querySelector('[data-buscar-contacto]');
    var dl = busca && document.getElementById(busca.getAttribute('data-opciones'));
    if (!sel || !dl) return;
    var empresa = (wrap.querySelector('[data-c-empresa]') || {}).value || '';
    var correoPrincipal = ((wrap.querySelector('[data-c-correo]') || {}).value || '').toLowerCase();
    var cc = ((wrap.querySelector('[data-c-cc]') || {}).value || '').toLowerCase().split(/[,;\s]+/).filter(Boolean);
    if (!empresa.trim()) {
      sel.innerHTML = '<option value="">Elige primero el contacto</option>';
      sel.disabled = true;
      return;
    }
    var vistos = {};
    var opciones = Array.prototype.filter.call(dl.options, function (o) {
      var mail = (o.getAttribute('data-email') || '').toLowerCase();
      if (!mail || o.getAttribute('data-empresa') !== empresa || mail === correoPrincipal || cc.indexOf(mail) !== -1 || vistos[mail]) return false;
      vistos[mail] = true;
      return true;
    });
    sel.innerHTML = '<option value="">' + (opciones.length ? '➕ Agregar contacto a CC…' : 'No hay más contactos con correo') + '</option>' +
      opciones.map(function (o) {
        var mail = o.getAttribute('data-email');
        return '<option value="' + escHtmlTexto(mail).replace(/"/g, '&quot;') + '">' + escHtmlTexto(o.value) + ' — ' + escHtmlTexto(mail) + '</option>';
      }).join('');
    sel.disabled = !opciones.length;
  }
  document.addEventListener('change', function (e) {
    var sel = e.target.closest && e.target.closest('[data-c-cc-picker]');
    if (sel && sel.value) {
      var wrap = sel.closest('[data-contacto-picker]');
      var cc = wrap.querySelector('[data-c-cc]');
      var ya = cc.value.split(/[,;\s]+/).filter(Boolean);
      ya.push(sel.value);
      cc.value = ya.join(', ');
      poblarCcPicker(wrap);
      return;
    }
    var campo = e.target.closest && e.target.closest('[data-c-empresa], [data-c-cc]');
    if (campo) poblarCcPicker(campo.closest('[data-contacto-picker]'));
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-contacto-picker]'), poblarCcPicker);

  // El principal o el alternativo, en copia con un clic (sin repetirlo si ya está).
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-c-agregar-cc]');
    if (!btn) return;
    var cc = btn.closest('[data-contacto-picker]').querySelector('[data-c-cc]');
    var email = btn.getAttribute('data-email');
    if (!cc || !email) return;
    var ya = cc.value.split(/[,;\s]+/).filter(Boolean);
    if (ya.map(function (x) { return x.toLowerCase(); }).indexOf(email.toLowerCase()) === -1) ya.push(email);
    cc.value = ya.join(', ');
  });

  // Casillas de enlace (descargas y cartas técnicas de Versiones): Ctrl + clic (⌘ + clic en
  // Mac) abre el enlace en otra pestaña; el clic normal sigue siendo para editar.
  var SEL_LINK = 'input[name="linkDescarga"], input[name="linkCartaTecnica"], input[name="spDescarga"]';
  document.addEventListener('click', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    var input = e.target.closest && e.target.closest(SEL_LINK);
    if (!input) return;
    var url = input.value.trim();
    if (!/^https?:\/\//i.test(url)) return;
    e.preventDefault();
    window.open(url, '_blank', 'noopener');
  });
  // Mientras se tiene Ctrl apretado, las casillas con enlace muestran la manita.
  function marcarCtrl(e) { document.documentElement.classList.toggle('ctrl-abre-link', e.ctrlKey || e.metaKey); }
  document.addEventListener('keydown', marcarCtrl);
  document.addEventListener('keyup', marcarCtrl);
  window.addEventListener('blur', function () { document.documentElement.classList.remove('ctrl-abre-link'); });
  document.addEventListener('mouseover', function (e) {
    var input = e.target.closest && e.target.closest(SEL_LINK);
    if (input && input.value && !input.dataset.tituloLink) {
      input.dataset.tituloLink = '1';
      input.title = input.value + '\n(Ctrl + clic para abrir)';
    }
  });

  // Versiones del mercado: «＋ SP» agrega un renglón de service pack debajo de los de ese sistema.
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-agregar-sp]');
    if (!btn) return;
    var form = btn.closest('form');
    var plantilla = form && form.querySelector('template[data-plantilla-sp]');
    if (!plantilla) return;
    var sistema = btn.getAttribute('data-agregar-sp');
    var fila = btn.closest('tr');
    var ultima = fila;
    while (ultima.nextElementSibling && ultima.nextElementSibling.getAttribute('data-sp-de') === sistema) ultima = ultima.nextElementSibling;
    var tmp = document.createElement('tbody');
    tmp.innerHTML = plantilla.innerHTML.trim();
    var nueva = tmp.firstElementChild;
    nueva.setAttribute('data-sp-de', sistema);
    nueva.querySelector('[name="spSistema"]').value = sistema;
    // Siguiente número: uno más que el SP más alto que ya tenga el sistema.
    var max = 0;
    form.querySelectorAll('tr[data-sp-de]').forEach(function (tr) {
      if (tr.getAttribute('data-sp-de') !== sistema) return;
      var n = parseInt((tr.querySelector('[name="spNumero"]') || {}).value, 10);
      if (n > max) max = n;
    });
    nueva.querySelector('[name="spNumero"]').value = String(max + 1);
    ultima.parentNode.insertBefore(nueva, ultima.nextSibling);
    nueva.querySelector('[name="spDescarga"]').focus();
  });

  // Filtro de una lista larga de casillas (p. ej. empresas adicionales de un cliente).
  document.addEventListener('input', function (e) {
    var f = e.target.closest('[data-filtro-casillas]');
    if (!f) return;
    var q = f.value.trim().toLowerCase();
    f.parentNode.querySelectorAll('[data-casilla]').forEach(function (el) {
      el.hidden = q && el.getAttribute('data-casilla').indexOf(q) === -1;
    });
  });

  // ── Configuración de tickets: catálogos en tarjetas (como el CRM viejo) ──────────────
  // Cada tarjeta [data-cat] tiene renglones [data-cat-fila]; tras cada cambio se reescriben
  // los campos ocultos (un valor por línea), que es lo que recibe el servidor.
  function catSincronizar(card) {
    var filas = Array.prototype.slice.call(card.querySelectorAll('[data-cat-lista] > [data-cat-fila]'));
    var vistos = {};
    var valores = [];
    var marcados = [];
    var renombres = {};
    filas.forEach(function (f) {
      var inp = f.querySelector('[data-cat-valor]');
      var v = inp.value.trim();
      var orig = inp.getAttribute('data-cat-original') || '';
      if (orig && v && orig !== v) renombres[orig] = v;
      var clave = v.toLowerCase();
      var repetido = !!(v && vistos[clave]);
      inp.classList.toggle('is-repetido', repetido);
      inp.title = repetido ? 'Repetido: solo se guarda una vez' : v;
      if (v && !repetido) { vistos[clave] = true; valores.push(v); }
      var sla = f.querySelector('[data-cat-sla]');
      if (sla) sla.name = 'sla_' + v;
      var m = f.querySelector('[data-cat-marca]');
      if (m && v && !repetido && m.classList.contains('is-on')) marcados.push(v);
    });
    var salida = card.querySelector('[data-cat-salida]');
    if (salida) salida.value = valores.join('\n');
    var ren = card.querySelector('[data-cat-renombres]');
    if (ren) ren.value = JSON.stringify(renombres);
    var n = card.querySelector('[data-cat-n]');
    if (n) n.textContent = valores.length;
    var pred = card.querySelector('[data-cat-pred]');
    var on = card.querySelector('[data-cat-lista] [data-cat-estrella].is-on');
    if (pred) pred.value = on ? on.closest('[data-cat-fila]').querySelector('[data-cat-valor]').value.trim() : '';
    var ms = card.querySelector('[data-cat-marca-salida]');
    if (ms && ms.hasAttribute('data-multi')) {
      var nombre = ms.getAttribute('data-nombre');
      ms.innerHTML = '';
      marcados.forEach(function (v) {
        var h = document.createElement('input');
        h.type = 'hidden'; h.name = nombre; h.value = v;
        ms.appendChild(h);
      });
    } else if (ms) ms.value = marcados.join('\n');
  }
  function catCambio(card) {
    if (!card.hasAttribute('data-cat-fija')) catSincronizar(card);
    var aviso = document.querySelector('[data-cat-pendiente]');
    if (aviso) aviso.hidden = false;
  }
  document.addEventListener('click', function (e) {
    var card = e.target.closest('[data-cat]');
    if (!card) return;
    var fila = e.target.closest('[data-cat-fila]');
    var b;
    if ((b = e.target.closest('[data-cat-mover]')) && fila) {
      var lista = fila.parentNode;
      if (b.getAttribute('data-cat-mover') === '-1') {
        if (fila.previousElementSibling) lista.insertBefore(fila, fila.previousElementSibling);
      } else if (fila.nextElementSibling) lista.insertBefore(fila.nextElementSibling, fila);
      b.focus();
      catCambio(card);
    } else if ((b = e.target.closest('[data-cat-estrella]')) && fila) {
      var yaEstaba = b.classList.contains('is-on');
      Array.prototype.forEach.call(card.querySelectorAll('[data-cat-estrella].is-on'), function (x) { x.classList.remove('is-on'); });
      // El estado inicial no puede quedar vacío; los demás se pueden desmarcar.
      if (!yaEstaba || card.hasAttribute('data-cat-obligatoria')) b.classList.add('is-on');
      if (card.hasAttribute('data-cat-fija')) {
        var p = card.querySelector('[data-cat-pred]');
        var elegido = card.querySelector('[data-cat-estrella].is-on');
        if (p) p.value = elegido ? elegido.getAttribute('data-valor') : '';
      }
      catCambio(card);
    } else if ((b = e.target.closest('[data-cat-marca]'))) {
      b.classList.toggle('is-on');
      catCambio(card);
    } else if (e.target.closest('[data-cat-quitar]') && fila) {
      var nombre = fila.querySelector('[data-cat-valor]').value.trim();
      var quitarFila = function () {
        var eraEstrella = fila.querySelector('[data-cat-estrella].is-on');
        fila.remove();
        if (eraEstrella && card.hasAttribute('data-cat-obligatoria')) {
          var primera = card.querySelector('[data-cat-lista] [data-cat-estrella]');
          if (primera) primera.classList.add('is-on');
        }
        catCambio(card);
      };
      if (!nombre) quitarFila();
      else preguntarAlCentro('¿Quitar «' + nombre + '»? Los tickets que ya lo tienen lo conservan.', function (ok) { if (ok) quitarFila(); });
    } else if (e.target.closest('[data-cat-agregar]')) {
      var molde = card.querySelector('template[data-cat-molde]');
      var lst = card.querySelector('[data-cat-lista]');
      if (!molde || !lst) return;
      lst.appendChild(molde.content.cloneNode(true));
      var nueva = lst.lastElementChild;
      nueva.scrollIntoView({ block: 'nearest' });
      nueva.querySelector('[data-cat-valor]').focus();
      catCambio(card);
    }
  });
  document.addEventListener('input', function (e) {
    if (!e.target.closest('[data-cat-valor], [data-cat-sla]')) return;
    catCambio(e.target.closest('[data-cat]'));
  });
  // Enter en un nombre agrega otro renglón abajo (no manda el formulario).
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target.matches('[data-cat-valor]')) return;
    e.preventDefault();
    var btn = e.target.closest('[data-cat]').querySelector('[data-cat-agregar]');
    if (btn && e.target.value.trim()) btn.click();
  });
  // Arrastrar por el asa ⠿ (solo el asa activa el arrastre; así el texto se puede seleccionar).
  var catArrastrada = null;
  document.addEventListener('pointerdown', function (e) {
    var asa = e.target.closest('[data-cat-asa]');
    if (asa) asa.closest('[data-cat-fila]').draggable = true;
  });
  document.addEventListener('dragstart', function (e) {
    var fila = e.target.closest && e.target.closest('[data-cat-fila]');
    if (!fila || !fila.draggable) return;
    catArrastrada = fila;
    fila.classList.add('is-arrastrando');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', '');
  });
  document.addEventListener('dragover', function (e) {
    if (!catArrastrada) return;
    var sobre = e.target.closest('[data-cat-fila]');
    if (!sobre || sobre === catArrastrada || sobre.parentNode !== catArrastrada.parentNode) return;
    e.preventDefault();
    var r = sobre.getBoundingClientRect();
    var antes = e.clientY < r.top + r.height / 2;
    sobre.parentNode.insertBefore(catArrastrada, antes ? sobre : sobre.nextElementSibling);
  });
  document.addEventListener('drop', function (e) { if (catArrastrada) e.preventDefault(); });
  document.addEventListener('dragend', function () {
    if (!catArrastrada) return;
    var fila = catArrastrada;
    catArrastrada = null;
    fila.classList.remove('is-arrastrando');
    fila.draggable = false;
    catCambio(fila.closest('[data-cat]'));
  });
  // Salir con cambios sin guardar pregunta antes: links del menú (htmx) y cerrar/recargar la pestaña.
  document.addEventListener('submit', function (e) {
    if (e.target.matches('[data-cat-form]')) {
      var aviso = document.querySelector('[data-cat-pendiente]');
      if (aviso) aviso.hidden = true;
    }
  });
  // htmx:confirm solo sale con un clic real (la precarga al pasar el mouse no trae triggerEvent).
  document.addEventListener('htmx:confirm', function (e) {
    var aviso = document.querySelector('[data-cat-pendiente]');
    if (!aviso || aviso.hidden || !e.detail.triggerEvent || e.detail.elt.closest('[data-cat-form]')) return;
    e.preventDefault();
    preguntarAlCentro('Hay cambios sin guardar en la configuración. ¿Salir sin guardar?', function (ok) {
      if (!ok) return;
      aviso.hidden = true;
      e.detail.issueRequest(true);
    });
  });
  window.addEventListener('beforeunload', function (e) {
    var aviso = document.querySelector('[data-cat-pendiente]');
    if (aviso && !aviso.hidden) { e.preventDefault(); e.returnValue = ''; }
  });

  // ── Ticket: al marcar Facturado/Factura mensual con el ticket abierto, «¿Lo cierras también?» ──
  // Si se facturó es porque el trabajo ya terminó; dejarlo abierto queda como opción explícita.
  var FACTURACION_CIERRA = ['facturado', 'factura_mensual'];
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-facturar-cerrar]');
    if (!form || form.dataset.decidido) return;
    // En el detalle el select de facturación se llama «estado»; en ✏️ Editar, «estadoFacturacion»
    // (y ahí el «estado» es el del ticket: se cambia a Cerrado en vez del campo cerrarCon).
    var campo = form.getAttribute('data-facturar-campo') || 'estado';
    var sel = form.querySelector('select[name=' + campo + ']');
    if (!sel || FACTURACION_CIERRA.indexOf(sel.value) < 0) return;
    if (form.hasAttribute('data-facturar-original') && form.getAttribute('data-facturar-original') === sel.value) return;
    var selEstado = campo !== 'estado' ? form.querySelector('select[name=estado]') : null;
    if (selEstado && selEstado.value === form.dataset.facturarCerrar) return; // ya lo están cerrando ellos
    e.preventDefault();
    e.stopPropagation(); // que htmx (hx-boost) no lo mande antes de decidir
    var boton = e.submitter && e.submitter.name ? e.submitter : null; // p. ej. «💾 Guardar sin correo»
    var etiqueta = sel.options[sel.selectedIndex].text;
    var puede = form.hasAttribute('data-puede-cerrar');
    var dlg = document.createElement('dialog');
    dlg.className = 'card facturar-cerrar';
    dlg.innerHTML =
      '<h2>💲 Este ticket sigue abierto</h2>' +
      '<p>Lo vas a marcar como <strong></strong>. Si ya se facturó es porque el trabajo terminó: ¿lo cierras también?</p>' +
      (puede
        ? '<p class="muted">Al cerrar, el cliente recibe su aviso de cierre y salen los avisos de ✔️ Cerrado y 💲 Facturado.</p>'
        : '<p class="alert alert--error">No tienes permiso para cerrar tickets: se guarda la facturación y un técnico debe cerrarlo.</p>') +
      '<div class="facturar-cerrar__botones">' +
      (puede ? '<button type="button" class="btn" data-fc="cerrar">✅ Facturar y cerrar</button>' : '') +
      '<button type="button" class="btn btn--ghost" data-fc="solo">Solo facturar, dejarlo abierto</button>' +
      '<button type="button" class="btn btn--ghost" data-fc="cancelar">Cancelar</button></div>';
    dlg.querySelector('strong').textContent = etiqueta;
    document.body.appendChild(dlg);
    dlg.addEventListener('close', function () { dlg.remove(); });
    dlg.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-fc]');
      if (!b) return;
      var accion = b.getAttribute('data-fc');
      dlg.close();
      if (accion === 'cancelar') return;
      if (selEstado) {
        if (accion === 'cerrar') selEstado.value = form.dataset.facturarCerrar;
      } else {
        form.querySelector('input[name=cerrarCon]').value = accion === 'cerrar' ? form.dataset.facturarCerrar : '';
      }
      form.dataset.decidido = '1';
      if (form.requestSubmit) form.requestSubmit(boton || undefined); else form.submit();
    });
    dlg.showModal();
    var primero = dlg.querySelector('[data-fc]');
    if (primero) primero.focus();
  }, true);

  // ── 🧾 Una «Respuesta al cliente» o «Nota interna» que es solo un folio de factura («SER 4120») ──
  // Como respuesta llega por correo al cliente y al equipo; como nota interna queda perdida en las
  // notas y le avisa (🔒) al agente. Lo normal es guardarlo en el recuadro «🧾 Factura» (no manda
  // correo, sale en los correos y al imprimir). Se pregunta antes de enviar.
  var FOLIO_SOLO = /^\s*(folio\s*(de\s*factura)?\s*[:#]?\s*|factura\s*[:#]?\s*)?[A-Za-z]{1,5}[\s-]?\d{1,7}(\s*([-,/]|y)\s*[A-Za-z]{1,5}[\s-]?\d{1,7}){0,3}\s*$/i;
  document.addEventListener('submit', function (e) {
    var form = e.target.closest && e.target.closest('form.chat__escribir--cliente, form.notas-internas__form');
    if (!form || form.dataset.folioDecidido) return;
    var ta = form.querySelector('textarea[name=cuerpo]');
    var texto = ta ? ta.value.trim() : '';
    var factura = document.querySelector('form.factura-box__form');
    if (!texto || !factura || !FOLIO_SOLO.test(texto)) return;
    e.preventDefault();
    e.stopPropagation();
    var interna = form.classList.contains('notas-internas__form');
    var folio = texto.replace(/^\s*(folio\s*(de\s*factura)?\s*[:#]?\s*|factura\s*[:#]?\s*)/i, '').trim().toUpperCase();
    var dlg = document.createElement('dialog');
    dlg.className = 'card facturar-cerrar';
    dlg.innerHTML =
      '<h2>🧾 ¿Es el folio de la factura?</h2>' +
      (interna
        ? '<p>Escribiste <strong></strong> en «🔒 Notas internas»: ahí queda como nota del equipo y no como el folio de la factura.</p>'
        : '<p>Escribiste <strong></strong> en «Respuesta al cliente»: eso le manda un correo al cliente (y copias al equipo).</p>') +
      '<p class="muted">Si es el folio, guárdalo en el recuadro «🧾 Factura»: queda a la vista en el ticket, sale en los correos y al imprimir, y no manda correo.</p>' +
      '<div class="facturar-cerrar__botones">' +
      '<button type="button" class="btn" data-fo="folio">🧾 Guardarlo como folio</button>' +
      (interna
        ? '<button type="button" class="btn btn--ghost" data-fo="enviar">🔒 Dejarlo como nota interna</button>'
        : '<button type="button" class="btn btn--ghost" data-fo="enviar">✉️ Enviarlo al cliente de todos modos</button>') +
      '<button type="button" class="btn btn--ghost" data-fo="cancelar">Cancelar</button></div>';
    dlg.querySelector('strong').textContent = folio;
    document.body.appendChild(dlg);
    dlg.addEventListener('close', function () { dlg.remove(); });
    dlg.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-fo]');
      if (!b) return;
      var accion = b.getAttribute('data-fo');
      dlg.close();
      if (accion === 'cancelar') return;
      if (accion === 'enviar') {
        form.dataset.folioDecidido = '1';
        if (form.requestSubmit) form.requestSubmit(); else form.submit();
        return;
      }
      var campo = factura.querySelector('input[name=folioFactura]');
      if (campo) campo.value = folio;
      var est = factura.querySelector('select[name=estado]');
      if (est && est.value === 'no_facturado' && est.querySelector('option[value=facturado]')) est.value = 'facturado';
      if (ta) ta.value = '';
      if (factura.requestSubmit) factura.requestSubmit(); else factura.submit();
    });
    dlg.showModal();
    dlg.querySelector('[data-fo]').focus();
  }, true);

  // ── Ticket: al CERRAR uno que sigue en «No facturado», «💲 ¿Ya se facturó?» ──
  // data-cerrar-cobro = «facturado|Facturado;factura_mensual|Factura mensual» (las del catálogo).
  // alElegir(valor): valor de facturación, '' = cerrar sin facturar; Cancelar no lo llama.
  function preguntarCobro(cobro, numero, alElegir, alCancelar) {
    var opciones = String(cobro || '').split(';').filter(Boolean).map(function (o) { return o.split('|'); });
    var dlg = document.createElement('dialog');
    dlg.className = 'card facturar-cerrar';
    var h = document.createElement('h2');
    h.textContent = '💲 ¿Ya se facturó?';
    var p = document.createElement('p');
    p.textContent = 'El ticket' + (numero ? ' #' + numero : '') + ' sigue en «No facturado». Si ya se facturó, márcalo de una vez al cerrarlo.';
    var botones = document.createElement('div');
    botones.className = 'facturar-cerrar__botones';
    function boton(texto, clase, accion) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = clase;
      b.textContent = texto;
      b.addEventListener('click', function () {
        dlg.dataset.elegido = '1';
        dlg.close();
        accion();
      });
      botones.appendChild(b);
      return b;
    }
    opciones.forEach(function (o, i) {
      var icono = o[0] === 'factura_mensual' ? '🗓 ' : '💲 ';
      boton(icono + (i === 0 ? 'Sí, ' : '') + o[1] + ' y cerrar', i === 0 ? 'btn' : 'btn btn--secondary', function () { alElegir(o[0]); });
    });
    boton('Cerrar sin facturar', 'btn btn--ghost', function () { alElegir(''); });
    boton('Cancelar', 'btn btn--ghost', function () { if (alCancelar) alCancelar(); });
    dlg.appendChild(h);
    dlg.appendChild(p);
    dlg.appendChild(botones);
    document.body.appendChild(dlg);
    dlg.addEventListener('close', function () {
      if (!dlg.dataset.elegido && alCancelar) alCancelar(); // Esc
      dlg.remove();
    });
    dlg.showModal();
    botones.firstChild.focus();
  }
  function esCerrado(estado) { return String(estado || '').trim().toLowerCase() === 'cerrado'; }
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('form[data-cerrar-cobro]');
    if (!form || form.dataset.decidido) return;
    var selEstado = form.querySelector('select[name=estado]');
    if (!selEstado || !esCerrado(selEstado.value)) return;
    // Ya estaba cerrado y no lo cambiaron (el actual viene seleccionado): no hay nada que preguntar.
    var actual = form.querySelector('input[name=estadoActual]');
    if (actual && actual.value === selEstado.value) return;
    // En ✏️ Editar la facturación está en el mismo formulario; en el detalle, en otro.
    var selFact = form.querySelector('select[name=estadoFacturacion]');
    if (selFact && selFact.value !== 'no_facturado') return;
    e.preventDefault();
    e.stopPropagation();
    preguntarCobro(form.getAttribute('data-cerrar-cobro'), form.getAttribute('data-ticket-numero'), function (valor) {
      if (selFact) { if (valor) selFact.value = valor; }
      else form.querySelector('input[name=facturarCon]').value = valor;
      form.dataset.decidido = '1';
      if (form.requestSubmit) form.requestSubmit(); else form.submit();
    });
  }, true);

  // ── Eventos: pestañas «👥 Con nombre / 🌐 Link abierto» (recordada por evento) y paneles ✏️ ──
  function evTabs() {
    document.querySelectorAll('[data-ev-tabs]').forEach(function (tabs) {
      if (tabs.dataset.listo) return;
      tabs.dataset.listo = '1';
      var clave = 'evTab:' + tabs.getAttribute('data-ev-tabs');
      var guardada = null;
      try { guardada = localStorage.getItem(clave); } catch (e) { void e; }
      // ?tab=abierto (al volver de guardar algo de esa pestaña) gana sobre la recordada.
      var pedida = new URLSearchParams(location.search).get('tab');
      evMostrarTab(tabs, pedida || guardada || tabs.getAttribute('data-ev-tab-inicial') || 'nombre');
    });
  }
  function evMostrarTab(tabs, cual) {
    var seccion = tabs.parentNode;
    tabs.querySelectorAll('[data-ev-tab]').forEach(function (b) {
      var on = b.getAttribute('data-ev-tab') === cual;
      b.classList.toggle('is-activa', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    seccion.querySelectorAll('[data-ev-panel]').forEach(function (p) {
      p.hidden = p.getAttribute('data-ev-panel') !== cual;
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ev-tab]');
    if (b) {
      var tabs = b.closest('[data-ev-tabs]');
      var cual = b.getAttribute('data-ev-tab');
      evMostrarTab(tabs, cual);
      try { localStorage.setItem('evTab:' + tabs.getAttribute('data-ev-tabs'), cual); } catch (err) { void err; }
      return;
    }
    // data-abre="id": abre/cierra ese panel; dentro de [data-paneles] solo uno abierto a la vez.
    var a = e.target.closest('[data-abre]');
    if (!a) return;
    var panel = document.getElementById(a.getAttribute('data-abre'));
    if (!panel) return;
    var abrir = panel.hidden;
    var grupo = a.closest('[data-paneles]');
    if (grupo) {
      grupo.querySelectorAll('[data-abre]').forEach(function (otro) {
        var p = document.getElementById(otro.getAttribute('data-abre'));
        if (p) p.hidden = true;
        otro.classList.remove('is-activa');
      });
    }
    panel.hidden = !abrir;
    a.classList.toggle('is-activa', abrir);
    if (abrir) {
      var foco = panel.querySelector('input:not([type=hidden]):not([type=checkbox]), textarea');
      if (foco) foco.focus({ preventScroll: true });
    }
  });
  document.addEventListener('focusin', function (e) {
    if (e.target.matches && e.target.matches('[data-seleccionar]')) e.target.select();
  });

  // ── Eventos: «☑️ Agregar varias de la cartera» (buscador, marcar visibles, lotes de 25) ──
  function variasContar(form) {
    var n = form.querySelectorAll('input[name=empresas]:checked').length;
    form.querySelector('[data-varias-n]').textContent = n;
    form.querySelector('[data-varias-boton]').disabled = n === 0;
  }
  document.addEventListener('input', function (e) {
    var buscar = e.target.closest('[data-varias-buscar]');
    if (!buscar) return;
    var q = buscar.value.trim().toLowerCase();
    buscar.closest('[data-varias]').querySelectorAll('[data-varias-fila]').forEach(function (li) {
      li.hidden = q !== '' && li.getAttribute('data-texto').indexOf(q) < 0;
    });
  });
  document.addEventListener('change', function (e) {
    var form = e.target.closest('[data-varias]');
    if (form && e.target.name === 'empresas') variasContar(form);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-varias-todas], [data-varias-ninguna]');
    if (!b) return;
    var form = b.closest('[data-varias]');
    var marcar = b.hasAttribute('data-varias-todas');
    form.querySelectorAll('[data-varias-fila]').forEach(function (li) {
      var c = li.querySelector('input[name=empresas]:not(:disabled)');
      if (c && (!marcar || !li.hidden)) c.checked = marcar;
    });
    variasContar(form);
  });
  // Más de 25: se mandan en lotes (el servidor agrega 25 por petición) y al final se recarga.
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-varias]');
    if (!form) return;
    var marcadas = Array.prototype.map.call(form.querySelectorAll('input[name=empresas]:checked'), function (c) { return c.value; });
    if (marcadas.length <= 25 || !window.fetch) return;
    e.preventDefault();
    e.stopPropagation();
    var boton = form.querySelector('[data-varias-boton]');
    var estado = form.querySelector('[data-varias-estado]');
    var csrf = form.querySelector('input[name=_csrf]').value;
    var pases = form.querySelector('input[name=pases]');
    boton.disabled = true;
    var hechas = 0;
    (function siguiente() {
      if (hechas >= marcadas.length) {
        location.href = location.pathname + '?aviso=' + encodeURIComponent('✅ Se agregaron las ' + marcadas.length + ' empresas marcadas (las que ya estaban se saltaron)') + '#invitaciones';
        return;
      }
      var lote = marcadas.slice(hechas, hechas + 25);
      var datos = new URLSearchParams();
      datos.append('_csrf', csrf);
      if (pases) datos.append('pases', pases.value);
      lote.forEach(function (n) { datos.append('empresas', n); });
      estado.textContent = '⏳ Agregando ' + Math.min(hechas + 25, marcadas.length) + ' de ' + marcadas.length + '…';
      fetch(form.action, { method: 'POST', body: datos, credentials: 'same-origin' })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          hechas += lote.length;
          siguiente();
        })
        .catch(function () {
          estado.textContent = '⚠️ Se cortó después de ' + hechas + '. Recarga la página y vuelve a marcar las que falten.';
          boton.disabled = false;
        });
    })();
  }, true);

  // ── Eventos: «📄 Cargar lista» — el CSV elegido se pasa al cuadro de texto (no hay subida de archivos) ──
  function listaContar(form) {
    var t = form.querySelector('[data-lista-texto]');
    var n = t.value.split(/\r?\n/).filter(function (l) { return l.trim(); }).length;
    form.querySelector('[data-lista-conteo]').textContent = n ? n + ' renglón(es) — si el primero es encabezado, no cuenta como invitado.' : '';
  }
  document.addEventListener('change', function (e) {
    var input = e.target.closest('[data-lista-archivo]');
    if (!input || !input.files || !input.files[0]) return;
    var form = input.closest('[data-lista-invitados]');
    var conteo = form.querySelector('[data-lista-conteo]');
    if (/\.xlsx$/i.test(input.files[0].name)) {
      // El Excel lo lee el servidor y regresa el texto, para revisarlo antes de agregar.
      var fd = new FormData();
      fd.append('archivo', input.files[0]);
      conteo.textContent = '⏳ Leyendo el Excel…';
      fetch('/app/eventos/lista-excel', { method: 'POST', body: fd, headers: { 'x-csrf-token': cookie('x-csrf-token') } })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d.error) { conteo.textContent = '⚠ ' + d.error; return; }
          form.querySelector('[data-lista-texto]').value = d.texto;
          listaContar(form);
        })
        .catch(function () { conteo.textContent = '⚠ No se pudo leer el archivo. Revisa tu conexión e intenta de nuevo.'; });
      return;
    }
    var lector = new FileReader();
    lector.onload = function () {
      var texto = String(lector.result || '');
      // Excel en español guarda CSV en Windows-1252: si salen «�», se relee con esa codificación.
      if (texto.indexOf('\uFFFD') >= 0 && !input.dataset.releido) {
        input.dataset.releido = '1';
        lector.readAsText(input.files[0], 'windows-1252');
        return;
      }
      delete input.dataset.releido;
      form.querySelector('[data-lista-texto]').value = texto;
      listaContar(form);
    };
    lector.readAsText(input.files[0], 'utf-8');
  });
  document.addEventListener('input', function (e) {
    var t = e.target.closest('[data-lista-texto]');
    if (t) listaContar(t.closest('[data-lista-invitados]'));
  });

  // ── Configuración → Tickets: ¿quién recibe los avisos de cerrado/facturado? ──
  // Cada casilla tiene junto un <input hidden> con 1/0, para que las tres listas lleguen parejas.
  function avisoPendiente() {
    var aviso = document.querySelector('[data-cat-pendiente]');
    if (aviso) aviso.hidden = false;
  }
  document.addEventListener('change', function (e) {
    var c = e.target.closest('[data-aviso-check]');
    if (!c) return;
    c.nextElementSibling.value = c.checked ? '1' : '0';
    avisoPendiente();
  });
  document.addEventListener('input', function (e) {
    if (e.target.closest('[data-aviso-fila]')) avisoPendiente();
  });
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-aviso-quitar]'))) {
      b.closest('[data-aviso-fila]').remove();
      avisoPendiente();
    } else if ((b = e.target.closest('[data-aviso-agregar]'))) {
      var caja = b.closest('[data-avisos]');
      var tpl = caja.querySelector('[data-aviso-plantilla]');
      var filas = caja.querySelector('[data-avisos-filas]');
      filas.appendChild(tpl.content.cloneNode(true));
      var nuevo = filas.lastElementChild.querySelector('input[type=email]');
      if (nuevo) nuevo.focus();
      avisoPendiente();
    }
  });

  // ── Form de ticket: "Otro" sistema + "Guardar y crear otro" ──────────────
  document.addEventListener('change', function (e) {
    var sel = e.target.closest('[data-sistema-select]');
    if (!sel) return;
    var otro = document.querySelector('[data-sistema-otro]');
    if (otro) otro.hidden = sel.value !== '__otro__';
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-submit-y-nuevo]')) return;
    var f = document.querySelector('[data-guardar-y-nuevo]');
    if (f) f.value = '1';
  });

  // ── Form de empresa: licencias por sistema (desde el textarea) + campos extra ──
  function sincroLicencias() {
    var ta = document.querySelector('[data-sistemas-textarea]');
    var tabla = document.querySelector('[data-licencias-tabla]');
    if (!ta || !tabla) return;
    var vig, ver;
    try { vig = JSON.parse(tabla.getAttribute('data-vigencias') || '{}'); } catch (e) { void e; vig = {}; }
    try { ver = JSON.parse(tabla.getAttribute('data-versiones') || '{}'); } catch (e) { void e; ver = {}; }
    var tb = tabla.tBodies[0];
    // conserva lo ya escrito
    Array.prototype.forEach.call(tb.querySelectorAll('tr[data-sistema]'), function (tr) {
      var s = tr.getAttribute('data-sistema');
      var vi = tr.querySelector('input[type="date"]'); if (vi) vig[s] = vi.value;
      var vr = tr.querySelector('input[type="text"]'); if (vr) ver[s] = vr.value;
    });
    var sistemas = ta.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    tb.innerHTML = sistemas.length
      ? sistemas.map(function (s) {
          return '<tr data-sistema="' + s + '"><td>' + s + '</td>' +
            '<td><input type="date" name="vigencia:' + s + '" value="' + (vig[s] || '') + '"></td>' +
            '<td><input type="text" name="version:' + s + '" value="' + (ver[s] || '') + '" placeholder="ej. 16.3.1 SP2"></td></tr>';
        }).join('')
      : '<tr><td colspan="3" class="muted">Agrega sistemas arriba.</td></tr>';
  }
  document.addEventListener('input', function (e) {
    if (e.target.closest('[data-sistemas-textarea]')) sincroLicencias();
  });
  // Botones del catálogo: agregan el sistema con su nombre exacto (como la lista fija del viejo).
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-agregar-sistema]');
    if (!b) return;
    var ta = document.querySelector('[data-sistemas-textarea]');
    if (!ta) return;
    var nombre = b.getAttribute('data-agregar-sistema');
    var actuales = ta.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var ya = actuales.some(function (x) { return x.toLowerCase() === nombre.toLowerCase(); });
    if (!ya) { actuales.push(nombre); ta.value = actuales.join('\n'); sincroLicencias(); }
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-agregar-campo-extra]')) {
      var tb = document.querySelector('[data-campos-extra-body]');
      if (!tb) return;
      var tr = document.createElement('tr');
      tr.innerHTML = '<td><input name="campoExtraEtiqueta" placeholder="Ej: Contrato"></td>' +
        '<td><input name="campoExtraValor"></td>' +
        '<td><button type="button" class="btn btn--ghost btn--sm" data-quitar-fila>✕</button></td>';
      tb.appendChild(tr);
      return;
    }
    var q = e.target.closest('[data-quitar-fila]');
    if (q) { var row = q.closest('tr'); if (row) row.remove(); return; }
    // Fila nueva desde un <template id>, dentro del <tbody data-filas="id">.
    var ag = e.target.closest('[data-agregar-fila-de]');
    if (ag) {
      var id = ag.getAttribute('data-agregar-fila-de');
      var tpl = document.getElementById(id);
      var destino = document.querySelector('[data-filas="' + id + '"]');
      if (!tpl || !destino) return;
      var frag = tpl.content.cloneNode(true);
      // `__i__` en los name de la plantilla → índice único (grupos de la calculadora).
      var idx = 'n' + Date.now().toString(36);
      Array.prototype.forEach.call(frag.querySelectorAll('[name*="__i__"]'), function (el) {
        el.name = el.name.replace('__i__', idx);
      });
      destino.appendChild(frag);
      var nueva = destino.lastElementChild;
      var foco = nueva && nueva.querySelector('input');
      if (foco) foco.focus();
      destino.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    var mv = e.target.closest('[data-subir-fila], [data-bajar-fila]');
    if (mv) {
      var fila = mv.closest('tr');
      if (!fila) return;
      if (mv.hasAttribute('data-subir-fila') && fila.previousElementSibling) {
        fila.parentNode.insertBefore(fila, fila.previousElementSibling);
      } else if (mv.hasAttribute('data-bajar-fila') && fila.nextElementSibling) {
        fila.parentNode.insertBefore(fila.nextElementSibling, fila);
      }
    }
  });

  // ── Cotizaciones: al elegir un concepto del catálogo (datalist), llena el precio ─
  document.addEventListener('input', function (e) {
    if (!e.target.matches('[data-conceptos-catalogo] input[name="concepto_descripcion"]')) return;
    var input = e.target;
    var list = document.getElementById(input.getAttribute('list') || '');
    if (!list) return;
    var opt = list.querySelector('option[value="' + CSS.escape(input.value) + '"]');
    if (!opt) return;
    var row = input.closest('tr');
    var precioInput = row && row.querySelector('input[name="concepto_precio"]');
    if (precioInput) precioInput.value = opt.dataset.precio || '0';
    var descuentoInput = row && row.querySelector('input[name="concepto_descuento"]');
    if (descuentoInput) descuentoInput.value = opt.dataset.descuento || '0';
  });

  // ── Configuración → Excel unificado: sube el archivo por FormData ───────
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-importar-excel-unificado]');
    if (!form) return;
    e.preventDefault();
    var input = form.querySelector('input[type="file"]');
    var file = input && input.files[0];
    var salida = document.getElementById('resultado-importar-excel-unificado');
    if (!file || !salida) return;
    var btn = e.submitter || form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.classList.add('is-loading'); }
    salida.innerHTML = '<p class="muted">Importando…</p>';
    var fd = new FormData();
    fd.append('archivo', file);
    fetch(form.getAttribute('action'), {
      method: 'POST',
      headers: { 'x-csrf-token': cookie('x-csrf-token') },
      body: fd,
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data.ok) { salida.innerHTML = '<p class="alert alert--error">' + data.error + '</p>'; return; }
        var html = '';
        ['empresas', 'contactos'].forEach(function (tipo) {
          var r = data.resultado[tipo];
          if (!r) return;
          html += '<p class="alert alert--ok"><strong>' + tipo + ':</strong> ' + r.total + ' filas leídas: ' +
            r.creadas + ' creadas, ' + r.actualizadas + ' actualizadas.</p>';
          if (r.errores.length) {
            html += '<p class="alert alert--warning">' + r.errores.length + ' fila(s) con error (' + tipo + '):</p><ul>';
            r.errores.forEach(function (msg) {
              var li = document.createElement('li');
              li.textContent = msg;
              html += li.outerHTML;
            });
            html += '</ul>';
          }
        });
        salida.innerHTML = html || '<p class="alert alert--error">El archivo no trae hojas reconocibles.</p>';
      })
      .catch(function () {
        salida.innerHTML = '<p class="alert alert--error">No se pudo importar. Revisa tu conexión e inténtalo de nuevo.</p>';
      })
      .finally(function () {
        if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }
      });
  });

  // ── WhatsApp: abrir en WhatsApp Web o en la app instalada. Por defecto pregunta cada vez
  // (unos usan la web y otros la app); "Recordar" lo deja fijo en esta computadora. ─
  function modoWhatsApp() {
    try { return localStorage.getItem('crm_whatsapp_modo') || 'preguntar'; } catch { return 'preguntar'; }
  }
  /** Un enlace wa.me → WhatsApp Web o la app (`whatsapp://`), con el mismo número y texto. */
  function urlWhatsApp(href, modo) {
    if (href.indexOf('https://wa.me/') !== 0) return href;
    var u;
    try { u = new URL(href); } catch { return href; }
    var tel = u.pathname.replace(/\D/g, '');
    if (!tel) return href;
    var texto = u.searchParams.get('text');
    var qs = 'phone=' + tel + (texto ? '&text=' + encodeURIComponent(texto) : '');
    return modo === 'app' ? 'whatsapp://send?' + qs : 'https://web.whatsapp.com/send?' + qs;
  }
  function abrirWhatsApp(href, modo, pestana) {
    var url = urlWhatsApp(href, modo);
    // La app se abre por su protocolo: con window.open quedaría una pestaña en blanco.
    if (modo === 'app') window.location.href = url;
    else if (pestana) window.open(url, pestana); // misma pestaña para uno tras otro
    else window.open(url, '_blank', 'noopener');
  }
  /** Pregunta dónde abrir (si no hay preferencia guardada) y llama a `listo(modo)`. */
  function elegirWhatsApp(listo) {
    var modo = modoWhatsApp();
    if (modo === 'web' || modo === 'app') { listo(modo); return; }
    var dlg = document.createElement('dialog');
    dlg.className = 'card';
    dlg.style.maxWidth = '26rem';
    var h = document.createElement('h3');
    h.textContent = '💬 ¿Dónde abrir WhatsApp?';
    var lbl = document.createElement('label');
    lbl.className = 'field--check';
    var chk = document.createElement('input');
    chk.type = 'checkbox';
    var span = document.createElement('span');
    span.textContent = 'Recordar en esta computadora (se cambia en Mi perfil)';
    lbl.appendChild(chk);
    lbl.appendChild(span);
    var acciones = document.createElement('div');
    acciones.className = 'page-head__actions';
    acciones.style.marginTop = '0.75rem';
    function boton(texto, clase, valor) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn--sm ' + clase;
      b.textContent = texto;
      b.addEventListener('click', function () {
        dlg.close();
        if (!valor) return;
        if (chk.checked) { try { localStorage.setItem('crm_whatsapp_modo', valor); } catch { /* sin almacenamiento */ } }
        listo(valor);
      });
      acciones.appendChild(b);
    }
    boton('🌐 WhatsApp Web', '', 'web');
    boton('📲 App instalada', 'btn--secondary', 'app');
    boton('Cancelar', 'btn--ghost', null);
    dlg.appendChild(h);
    dlg.appendChild(lbl);
    dlg.appendChild(acciones);
    dlg.addEventListener('close', function () { dlg.remove(); });
    document.body.appendChild(dlg);
    dlg.showModal();
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
    if (!a || e.defaultPrevented) return;
    e.preventDefault();
    elegirWhatsApp(function (modo) {
      abrirWhatsApp(a.href, modo);
      a.dispatchEvent(new CustomEvent('whatsapp-abierto', { bubbles: true }));
    });
  }, true);

  // ── Eventos: 💬 de un invitado → queda marcado «💬 Enviada» (sin recargar) ──
  function marcarWspInvitado(a) {
    var evento = (location.pathname.match(/\/app\/eventos\/([^/]+)/) || [])[1];
    if (!evento) return Promise.resolve();
    a.removeAttribute('data-wsp-pendiente');
    var fila = a.closest('.ev-invitado');
    var chip = fila && fila.querySelector('[data-wsp-chip]');
    if (chip && chip.hasAttribute('data-chip-difusion')) {
      if (chip.textContent.indexOf('💬') < 0) chip.textContent = (chip.textContent.indexOf('✉️') >= 0 ? '✉️💬' : '💬') + ' Enviado';
      chip.className = 'ev-chip ev-chip--si';
      chip = null;
    }
    if (chip && chip.textContent.indexOf('💬') < 0) {
      chip.textContent = chip.textContent.indexOf('✉️') >= 0 ? '✉️💬 Enviada' : '💬 Enviada';
      chip.className = 'ev-chip';
    }
    // La lista del link abierto marca en su propia ruta (data-wsp-marcar).
    var url = a.dataset.wspMarcar || '/app/eventos/' + evento + '/invitaciones/' + a.dataset.wspInv + '/whatsapp';
    return fetch(url, {
      method: 'POST',
      headers: { 'x-csrf-token': cookie('x-csrf-token') },
    }).catch(function () { /* si falla, solo no queda marcado */ });
  }
  document.addEventListener('whatsapp-abierto', function (e) {
    var a = e.target.closest && e.target.closest('[data-wsp-inv],[data-wsp-dif]');
    if (a) marcarWspInvitado(a);
  });

  // ── Eventos: «💬 Mandar por WhatsApp uno por uno» — abre el chat de cada quien, en orden ──
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-wsp-uno-a-uno]');
    if (!btn) return;
    // Cada botón dice qué lista recorre: invitados con nombre o la lista del link abierto.
    var cola = [].slice.call(document.querySelectorAll((btn.dataset.cola || '[data-wsp-inv]') + '[data-wsp-pendiente]'));
    if (!cola.length) { toast('✔️ Ya no hay a quién mandar por WhatsApp'); return; }
    var total = cola.length;
    var hechos = 0;
    var numero = btn.dataset.envioWsp;
    var dlg = document.createElement('dialog');
    dlg.className = 'card';
    dlg.style.maxWidth = '30rem';
    dlg.innerHTML =
      '<h3>💬 Mandar por WhatsApp, uno por uno</h3>' +
      '<p class="wsp-cola__aviso"></p>' +
      '<p class="muted" data-paso></p>' +
      '<p class="wsp-cola__quien"></p>' +
      '<p class="muted" data-hint>Se abre su chat con ' + (btn.dataset.cola ? 'el link' : 'la invitación') + ' escrit' + (btn.dataset.cola ? 'o' : 'a') + ': solo da <strong>Enviar</strong> en WhatsApp y regresa aquí para el siguiente.</p>' +
      '<div class="page-head__actions" style="margin-top:0.75rem"></div>';
    var aviso = dlg.querySelector('.wsp-cola__aviso');
    aviso.textContent = numero
      ? '📤 Se manda desde el WhatsApp ' + numero + '. Antes de empezar, revisa que ese número sea el que está abierto en esta computadora.'
      : '📤 Se manda desde el WhatsApp que esté abierto en esta computadora. (Puedes anotar el número en «⚙️ Configuración de envío».)';
    var paso = dlg.querySelector('[data-paso]');
    var quien = dlg.querySelector('.wsp-cola__quien');
    var acciones = dlg.querySelector('.page-head__actions');
    function boton(texto, clase, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + clase;
      b.textContent = texto;
      b.addEventListener('click', fn);
      acciones.appendChild(b);
      return b;
    }
    var bAbrir = boton('', '', function () {
      var a = cola[0];
      elegirWhatsApp(function (modo) {
        abrirWhatsApp(a.href, modo, 'crm_whatsapp');
        marcarWspInvitado(a);
        hechos++;
        cola.shift();
        mostrar();
      });
    });
    var bSaltar = boton('⏭ Saltar', 'btn--secondary', function () { cola.shift(); mostrar(); });
    boton('Terminar', 'btn--ghost', function () { dlg.close(); });
    function mostrar() {
      if (!cola.length) {
        paso.textContent = '';
        quien.textContent = '✅ Listo: se abrieron ' + hechos + ' de ' + total + '.';
        bAbrir.hidden = true;
        bSaltar.hidden = true;
        return;
      }
      var a = cola[0];
      paso.textContent = (total - cola.length + 1) + ' de ' + total + (hechos ? ' · ya van ' + hechos : '');
      quien.textContent = (a.dataset.wspNombre || 'Sin nombre') + ' · ' + a.dataset.wspTel;
      bAbrir.textContent = '💬 Abrir WhatsApp de ' + (a.dataset.wspNombre || 'este invitado').split(' ')[0];
    }
    mostrar();
    dlg.addEventListener('close', function () {
      dlg.remove();
      if (hechos) window.location.reload();
    });
    document.body.appendChild(dlg);
    dlg.showModal();
  });
  document.addEventListener('change', function (e) {
    if (!e.target.matches || !e.target.matches('[data-whatsapp-modo]')) return;
    try { localStorage.setItem('crm_whatsapp_modo', e.target.value); } catch { /* sin almacenamiento */ }
    toast(e.target.value === 'preguntar' ? '📱 WhatsApp preguntará cada vez dónde abrir' : '📱 WhatsApp se abrirá con: ' + (e.target.value === 'app' ? 'la app instalada' : 'el navegador'));
  });
  // ── ✉️ Correo: Zoho Mail web (como el viejo, por defecto) o el programa de la computadora ─
  function modoCorreo() {
    try { return localStorage.getItem('crm_correo_modo') || 'zoho'; } catch { return 'zoho'; }
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (!a || modoCorreo() !== 'zoho' || !document.querySelector('.sidebar')) return;
    e.preventDefault();
    var para = decodeURIComponent(a.getAttribute('href').slice(7).split('?')[0]);
    window.open('https://mail.zoho.com/zm/#compose', '_blank', 'noopener');
    if (navigator.clipboard && para) {
      navigator.clipboard.writeText(para).then(function () {
        toast('✉️ Zoho abierto · Correo copiado: ' + para + ' — pégalo en «Para:»');
      }, function () { toast('✉️ Zoho abierto · Destinatario: ' + para); });
    }
  });
  document.addEventListener('change', function (e) {
    if (!e.target.matches || !e.target.matches('[data-correo-modo]')) return;
    try { localStorage.setItem('crm_correo_modo', e.target.value); } catch { /* sin almacenamiento */ }
    toast('✉️ Los botones de correo abrirán: ' + (e.target.value === 'zoho' ? 'Zoho Mail' : 'tu programa de correo'));
  });
  function iniciarModoWhatsApp() {
    var mc = modoCorreo();
    Array.prototype.forEach.call(document.querySelectorAll('[data-correo-modo]'), function (r) { r.checked = r.value === mc; });
    var modo = modoWhatsApp();
    Array.prototype.forEach.call(document.querySelectorAll('[data-whatsapp-modo]'), function (r) {
      r.checked = r.value === modo;
    });
  }

  // ── Ticket público: hasta 3 imágenes, reducidas a 900 px en el navegador (como el viejo) ─
  function comprimirParaPublico(file) {
    return new Promise(function (resolve, reject) {
      // FileReader (data:) y no createObjectURL: la CSP no permite imágenes `blob:`.
      var lector = new FileReader();
      var img = new Image();
      img.onload = function () {
        var r = Math.min(1, 900 / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * r);
        c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var q = 0.82, data = c.toDataURL('image/jpeg', q);
        while (data.length > 270000 && q > 0.3) { q -= 0.12; data = c.toDataURL('image/jpeg', q); }
        if (data.length > 270000) reject(new Error('grande')); else resolve(data);
      };
      img.onerror = function () { reject(new Error('inválida')); };
      lector.onload = function () { img.src = lector.result; };
      lector.onerror = function () { reject(new Error('ilegible')); };
      lector.readAsDataURL(file);
    });
  }
  document.addEventListener('change', function (e) {
    var input = e.target.closest && e.target.closest('[data-imagenes-publico-input]');
    if (!input) return;
    var caja = input.closest('[data-imagenes-publico]');
    var vista = caja.querySelector('[data-imagenes-publico-vista]');
    var libres = 3 - vista.querySelectorAll('[data-imagen-publica]').length;
    var archivos = [].slice.call(input.files || []).filter(function (f) { return /^image\//.test(f.type); });
    if (archivos.length > libres) toast('Máximo 3 imágenes');
    archivos.slice(0, Math.max(0, libres)).forEach(function (f) {
      comprimirParaPublico(f).then(function (data) {
        var item = document.createElement('span');
        item.setAttribute('data-imagen-publica', '');
        item.style.position = 'relative';
        item.innerHTML = '<img class="adjunto-thumb" alt=""><input type="hidden" name="imagen">' +
          '<button type="button" class="btn btn--ghost btn--sm" title="Quitar" data-quitar-imagen-publica>✕</button>';
        item.querySelector('img').src = data;
        item.querySelector('input').value = data;
        vista.appendChild(item);
      }).catch(function () { toast('No se pudo usar la imagen «' + f.name + '»'); });
    });
    input.value = '';
  });
  document.addEventListener('click', function (e) {
    var q = e.target.closest && e.target.closest('[data-quitar-imagen-publica]');
    if (q) q.closest('[data-imagen-publica]').remove();
  });

  // ── Aviso del navegador cuando llegan tickets del portal público (como el viejo) ─
  // El conteo viene en cada página; se compara con el último que vio este navegador.
  function revisarBuzonPublico() {
    var el = document.querySelector('[data-avisos-globales]');
    if (!el) return;
    var n = Number(el.getAttribute('data-buzon')) || 0;
    var previo = null;
    try { previo = localStorage.getItem('crm_buzon_publico_visto'); } catch { /* sin almacenamiento */ }
    try { localStorage.setItem('crm_buzon_publico_visto', String(n)); } catch { /* sin almacenamiento */ }
    if (previo === null || n <= Number(previo)) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var aviso = new Notification('🎫 Ticket nuevo del portal', {
      body: (n - Number(previo)) + ' solicitud(es) de clientes esperan ser revisadas',
      icon: '/logo',
      tag: 'ticket-pub',
    });
    aviso.onclick = function () { window.focus(); location.href = '/app/tickets/buzon'; };
  }

  // ── Conversación del ticket (chat) y buzón 🔔 de respuestas de clientes ─────
  // El hilo arranca abajo, en lo más reciente. Marcar «leída» va aquí y no en el servidor al
  // pintar la página: la lista precarga el detalle al pasar el mouse, y eso no es leerlo.
  function initChat() {
    var hilo = document.querySelector('[data-chat-hilo]');
    if (hilo) hilo.scrollTop = hilo.scrollHeight;
    var chat = document.querySelector('[data-marcar-leida]');
    if (!chat || chat.hasAttribute('data-leida')) return;
    chat.setAttribute('data-leida', '');
    fetch(chat.getAttribute('data-marcar-leida'), {
      method: 'POST',
      headers: { 'x-csrf-token': cookie('x-csrf-token') },
      credentials: 'same-origin',
    }).then(function () { revisarRespuestas(false); }).catch(function () { /* se reintenta al volver a abrir */ });
  }
  function pintarCampana(n, d) {
    var a = document.querySelector('[data-campana-respuestas]');
    if (!a) return;
    var badge = a.querySelector('[data-campana-n]');
    badge.textContent = String(n);
    a.classList.toggle('campana--activa', n > 0);
    a.setAttribute('aria-label', 'Respuestas de clientes sin leer: ' + n);
    // Junto a Tickets en el menú: 💬 = de clientes y 🔒 = de compañeros (la campana suma ambos).
    var nCliente = d && typeof d.nCliente === 'number' ? d.nCliente : n;
    var nEquipo = d && typeof d.nEquipo === 'number' ? d.nEquipo : 0;
    document.querySelectorAll('.sidebar__badge--total[data-ir="/app/tickets/respuestas"]').forEach(function (b) {
      b.textContent = '💬' + nCliente;
      var candado = b.parentNode.querySelector('.sidebar__badge:not(.sidebar__badge--total)');
      if (!d) return;
      if (!candado) {
        candado = document.createElement('span');
        candado.className = 'badge sidebar__badge sidebar__badge--interna';
        candado.setAttribute('data-ir', '/app/tickets/respuestas');
        candado.setAttribute('role', 'link');
        candado.style.cursor = 'pointer';
        b.parentNode.insertBefore(candado, b.nextSibling);
      }
      candado.textContent = '🔒' + nEquipo;
      candado.title = nEquipo + ' mensajes de compañeros (notas internas) en tus tickets que no has leído — clic para verlos';
    });
  }
  /** Pide el conteo al servidor; con `avisar`, una respuesta nueva da toast y aviso del navegador. */
  function revisarRespuestas(avisar) {
    // Pestaña oculta (o de noche) no consulta: cada vuelta gasta cuota de Firestore.
    if (!document.querySelector('[data-campana-respuestas]') || (avisar && document.hidden)) return;
    fetch('/app/tickets/respuestas/contador', { headers: { accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        pintarCampana(d.n, d);
        var previo = null;
        try { previo = localStorage.getItem('crm_respuestas_vistas'); } catch { /* sin almacenamiento */ }
        try { localStorage.setItem('crm_respuestas_vistas', String(d.n)); } catch { /* sin almacenamiento */ }
        // Notas de compañeros: solo suben el 🔒 del menú, sin aviso emergente.
        if (!avisar || previo === null || d.n <= Number(previo) || !d.ultima || d.ultima.deEquipo) return;
        var titulo = '💬 ' + d.ultima.autorNombre + ' respondió en el ticket #' + d.ultima.numero;
        toast(titulo, 'ok');
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        var aviso = new Notification(titulo, { body: d.ultima.extracto, icon: '/logo', tag: 'respuesta-' + d.ultima.ticketId });
        aviso.onclick = function () { window.focus(); location.href = '/app/tickets/' + d.ultima.ticketId; };
      })
      .catch(function () { /* sin red: se reintenta en el siguiente minuto */ });
  }
  // Un solo intervalo por pestaña (sobrevive a las navegaciones con hx-boost).
  setInterval(function () { revisarRespuestas(true); }, 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) revisarRespuestas(true); });

  // ── Chat del ticket en vivo: si llegó un mensaje (por correo o de otro agente), se pinta solo ─
  // Pregunta cuántas notas hay (1 conteo, barato) y solo si cambió vuelve a pedir la página y
  // reemplaza el hilo; la caja de respuesta no se toca, así no se pierde lo que estés escribiendo.
  var revisandoChat = false;
  function revisarChat() {
    var hilo = document.querySelector('[data-chat-hilo][data-chat-conteo]');
    if (!hilo || revisandoChat || document.hidden) return;
    revisandoChat = true;
    fetch(hilo.getAttribute('data-chat-conteo'), { headers: { accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || String(d.n) === hilo.getAttribute('data-chat-n')) return null;
        return fetch(location.pathname, { credentials: 'same-origin' })
          .then(function (r) { return r.ok ? r.text() : null; })
          .then(function (html) {
            if (!html) return;
            var nuevo = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-chat-hilo]');
            var actual = document.querySelector('[data-chat-hilo]');
            if (!nuevo || !actual) return;
            var abajo = actual.scrollHeight - actual.scrollTop - actual.clientHeight < 80;
            actual.innerHTML = nuevo.innerHTML;
            // Las notas internas van en su recuadro amarillo: también se refrescan.
            var internasNuevas = html && new DOMParser().parseFromString(html, 'text/html').querySelector('.notas-internas__lista');
            var internas = document.querySelector('.notas-internas__lista');
            if (internasNuevas && internas) internas.innerHTML = internasNuevas.innerHTML;
            actual.setAttribute('data-chat-n', nuevo.getAttribute('data-chat-n') || String(d.n));
            if (abajo) actual.scrollTop = actual.scrollHeight;
            toast('💬 Llegó un mensaje nuevo al chat');
            // Ya lo viste aquí: que no quede pendiente en la campana.
            var chat = document.querySelector('[data-marcar-leida]');
            if (chat) {
              fetch(chat.getAttribute('data-marcar-leida'), {
                method: 'POST',
                headers: { 'x-csrf-token': cookie('x-csrf-token') },
                credentials: 'same-origin',
              }).then(function () { revisarRespuestas(false); }).catch(function () { /* se reintenta */ });
            }
          });
      })
      .catch(function () { /* sin red: se reintenta en la siguiente vuelta */ })
      .finally(function () { revisandoChat = false; });
  }
  setInterval(revisarChat, 20 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) revisarChat(); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-activar-notificaciones]');
    if (!b || !('Notification' in window)) return;
    Notification.requestPermission().then(function (p) {
      toast(p === 'granted' ? '🔔 Avisos del navegador activados' : 'El navegador no dio permiso para avisos');
      pintarEstadoNotificaciones();
    });
  });
  function pintarEstadoNotificaciones() {
    var el = document.querySelector('[data-estado-notificaciones]');
    if (!el) return;
    el.textContent = !('Notification' in window) ? 'Este navegador no permite avisos.'
      : Notification.permission === 'granted' ? '✅ Activados en este navegador.'
      : Notification.permission === 'denied' ? '🚫 Bloqueados — actívalos en la configuración del sitio del navegador.'
      : 'Aún no activados.';
  }

  // ── KB: «desde mi última exportación» (fecha guardada en este navegador, como el viejo) ─
  function ultimaExportacionKB() {
    try { return localStorage.getItem('crm_kb_ultima_exportacion') || ''; } catch { return ''; }
  }
  function conUltima(url) {
    if (url.indexOf('desde=ultima') < 0) return url;
    return url.replace(/([?&])ultima=[^&]*/, '$1').replace('desde=ultima', 'desde=ultima&ultima=' + encodeURIComponent(ultimaExportacionKB()));
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="/app/kb"]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (href.indexOf('desde=ultima') >= 0) a.setAttribute('href', conUltima(href));
    if (/\/app\/kb\/export\.(zip|json)/.test(href)) {
      try { localStorage.setItem('crm_kb_ultima_exportacion', new Date().toISOString()); } catch { /* sin almacenamiento */ }
    }
  }, true);
  document.addEventListener('submit', function (e) {
    var sel = e.target.querySelector && e.target.querySelector('select[name="desde"]');
    if (!sel || sel.value !== 'ultima') return;
    var campo = e.target.querySelector('input[name="ultima"]');
    if (!campo) { campo = document.createElement('input'); campo.type = 'hidden'; campo.name = 'ultima'; e.target.appendChild(campo); }
    campo.value = ultimaExportacionKB();
  }, true);

  // ── Limpieza de adjuntos: «Eliminar» se habilita al descargar el ZIP de la tanda ─
  document.addEventListener('click', function (e) {
    var zip = e.target.closest && e.target.closest('[data-limpieza-zip]');
    if (!zip) return;
    var btn = document.querySelector('[data-limpieza-eliminar]');
    if (btn) setTimeout(function () { btn.disabled = false; }, 1500);
  });

  // ── Calculadora Compac: desglose en vivo (mismo cálculo que CalculadoraCompac) ─
  function recalcularCompac(form) {
    var cfg;
    try { cfg = JSON.parse(form.getAttribute('data-config') || '{}'); } catch { return; }
    var fmt = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
    var total = 0, servidores = 0, terminales = 0, conComponentes = 0;
    Array.prototype.forEach.call(form.querySelectorAll('[data-grupo-compac]'), function (tr) {
      var tipo = tr.querySelector('[data-compac-tipo]').value;
      var cantidad = Math.max(0, Math.floor(Number(tr.querySelector('[data-compac-cantidad]').value) || 0));
      var sistemas = [].slice.call(tr.querySelectorAll('[data-compac-sistema]:checked')).map(function (c) { return c.value; });
      var sql = tr.querySelector('[data-compac-sql]');
      var esServidor = tipo === 'Servidor';
      sql.disabled = !esServidor;
      if (!esServidor) sql.checked = false;
      tr.querySelector('[data-compac-sql-wrap]').style.opacity = esServidor ? '1' : '.4';
      var eq = (cfg.catalogoEquipos || []).filter(function (e) { return e.nombre === tipo; })[0] || { precioPrimerSistema: 0, precioAdicional: 0 };
      var porSistemas = sistemas.length ? eq.precioPrimerSistema + (sistemas.length - 1) * eq.precioAdicional : 0;
      var unitario = porSistemas + (sql.checked ? cfg.precioSQL || 0 : 0);
      var subtotal = unitario * cantidad;
      var vale = cantidad > 0 && (sistemas.length || sql.checked);
      tr.querySelector('[data-compac-unitario]').textContent = vale ? fmt.format(unitario) : '—';
      tr.querySelector('[data-compac-subtotal]').textContent = vale ? fmt.format(subtotal) : '—';
      if (!vale) return;
      total += subtotal;
      if (tipo === 'Servidor') servidores += cantidad;
      else if (tipo === 'Terminal') terminales += cantidad;
      if (sistemas.indexOf('Componentes') >= 0) conComponentes += cantidad;
    });
    form.querySelector('[data-compac-total]').textContent = fmt.format(total);
    form.querySelector('[data-compac-conteos]').textContent =
      '🖥️ Servidores: ' + servidores + ' · 💻 Terminales: ' + terminales + ' · 🧩 Con Componentes: ' + conComponentes;
    var espS = Number(form.querySelector('[data-compac-esperados-servidores]').value) || 0;
    var espT = Number(form.querySelector('[data-compac-esperados-terminales]').value) || 0;
    var avisos = [];
    if (espS && espS !== servidores) avisos.push('Servidores: capturaste ' + servidores + ', esperabas ' + espS);
    if (espT && espT !== terminales) avisos.push('Terminales: capturaste ' + terminales + ', esperabas ' + espT);
    var aviso = form.querySelector('[data-compac-aviso]');
    aviso.hidden = !avisos.length;
    aviso.textContent = avisos.length ? '⚠️ ' + avisos.join(' · ') : '';
  }
  ['input', 'change'].forEach(function (tipo) {
    document.addEventListener(tipo, function (e) {
      var form = e.target.closest && e.target.closest('[data-calc-compac]');
      if (form) recalcularCompac(form);
    });
  });
  document.addEventListener('click', function (e) {
    var form = e.target.closest && e.target.closest('[data-calc-compac]');
    if (form && e.target.closest('[data-quitar-fila]')) setTimeout(function () { recalcularCompac(form); }, 0);
  });
  function iniciarCompac() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-calc-compac]'), recalcularCompac);
  }

  // ── Configuración → Cotizaciones: catálogo de conceptos ─────────────────
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-agregar-catalogo-concepto]')) return;
    var tb = document.querySelector('[data-catalogo-conceptos-body]');
    if (!tb) return;
    var tr = document.createElement('tr');
    tr.innerHTML = '<td><input name="catDescripcion" placeholder="Ej: Instalación remota" style="width:100%"></td>' +
      '<td><input name="catPrecio" type="number" min="0" step="0.01" value="0"></td>' +
      '<td><input name="catDescuento" type="number" min="0" max="100" step="1" value="0"></td>' +
      '<td><button type="button" class="btn btn--ghost btn--sm" data-quitar-fila>✕</button></td>';
    tb.appendChild(tr);
  });

  // ── Imprimir / guardar como PDF ────────────────────────────────────────
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-print]')) {
      e.preventDefault();
      window.print();
    }
  });
  function initImprimirAuto() {
    if (document.querySelector('[data-print-auto]')) setTimeout(function () { window.print(); }, 150);
  }

  // ── Impresión: checkbox de "incluir logo", recordado entre documentos ───
  function initLogoImpresion() {
    // Impresión: «Incluir 🔒 notas internas» (por defecto no: la hoja suele ser para el cliente).
    var chkInt = document.querySelector('[data-toggle-internas]');
    if (chkInt && !chkInt.dataset.listo) {
      chkInt.dataset.listo = '1';
      chkInt.addEventListener('change', function () { document.body.classList.toggle('con-internas', chkInt.checked); });
    }
    var chk = document.querySelector('[data-toggle-logo]');
    if (!chk) return;
    var clave = 'ds_hd_imprimir_logo';
    var url = new URL(location.href);
    if (!url.searchParams.has('logo')) {
      var guardado = lee(clave);
      if (guardado === false) {
        url.searchParams.set('logo', '0');
        location.replace(url.toString());
        return;
      }
    }
    chk.addEventListener('change', function () {
      guarda(clave, chk.checked);
      var u = new URL(location.href);
      u.searchParams.set('logo', chk.checked ? '1' : '0');
      location.href = u.toString();
    });
  }

  // ── Doble clic en una fila de tabla → abrir el primer enlace de la fila ──
  document.addEventListener('dblclick', function (e) {
    if (e.target.closest('a, button, input, select, textarea, label')) return;
    var row = e.target.closest('.data-table tbody tr');
    if (!row) return;
    var link = row.querySelector('a[href]');
    if (link) window.location.href = link.href;
  });

  // ── Búsqueda global (Ctrl/Cmd+K) ─────────────────────────────────────────
  function abrirBusquedaGlobal() {
    var dialog = document.getElementById('busqueda-global');
    if (!dialog) return;
    dialog.showModal();
    var input = dialog.querySelector('input[name="q"]');
    if (input) {
      input.value = '';
      input.focus();
    }
    var resultados = document.getElementById('busqueda-global-resultados');
    if (resultados) resultados.innerHTML = '';
    cerrarArticuloBusqueda();
  }
  // Artículo de la KB dentro de Ctrl+K: clic lo muestra aquí mismo (Ctrl+clic abre su página).
  function cerrarArticuloBusqueda() {
    var dialog = document.getElementById('busqueda-global');
    var art = document.getElementById('busqueda-global-articulo');
    var res = document.getElementById('busqueda-global-resultados');
    if (!art || art.hidden) return;
    art.hidden = true;
    art.innerHTML = '';
    if (res) res.hidden = false;
    if (dialog) dialog.classList.remove('busqueda-global--articulo');
  }
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('#busqueda-global [data-kb-rapida]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    // En captura y sin propagar: si no, el hx-boost del enlace navega a la página de la KB.
    e.preventDefault();
    e.stopPropagation();
    var dialog = document.getElementById('busqueda-global');
    var art = document.getElementById('busqueda-global-articulo');
    var res = document.getElementById('busqueda-global-resultados');
    if (!dialog || !art) return;
    art.innerHTML = '<p class="muted busqueda-global__hint">Cargando…</p>';
    art.hidden = false;
    if (res) res.hidden = true;
    dialog.classList.add('busqueda-global--articulo');
    fetch(link.getAttribute('data-kb-rapida'), { headers: { 'HX-Request': 'true' }, credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then(function (html) { art.innerHTML = html; art.scrollTop = 0; })
      .catch(function () { window.location.href = link.href; });
  }, true);
  document.addEventListener('click', function (e) {
    if (!(e.target.closest && e.target.closest('[data-busqueda-volver]'))) return;
    cerrarArticuloBusqueda();
    var input = document.querySelector('#busqueda-global input[name="q"]');
    if (input) input.focus();
  });
  // Escribir otra búsqueda regresa a la lista de resultados.
  document.addEventListener('input', function (e) {
    if (e.target.closest && e.target.closest('#busqueda-global')) cerrarArticuloBusqueda();
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      abrirBusquedaGlobal();
    }
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-busqueda-abrir]')) abrirBusquedaGlobal();
  });
  document.addEventListener('click', function (e) {
    var dialog = document.getElementById('busqueda-global');
    if (dialog && e.target === dialog) dialog.close();
  });

  // ── Logo del sidebar: clic para verlo en grande ──────────────────────────
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-logo-agrandar]')) {
      var dialog = document.getElementById('logo-grande');
      if (dialog) dialog.showModal();
    }
  });
  document.addEventListener('click', function (e) {
    var dialog = document.getElementById('logo-grande');
    if (dialog && e.target === dialog) dialog.close();
  });

  // ── Kanban: arrastrar tarjeta → cambiar estado ──────────────────────────
  function initKanban() {
    var board = document.querySelector('[data-kanban]');
    if (!board || !window.htmx) return;
    var dragged = null;
    board.querySelectorAll('.kanban__card').forEach(function (card) {
      card.setAttribute('draggable', 'true');
      card.addEventListener('dragstart', function () {
        dragged = card;
        setTimeout(function () {
          card.style.opacity = '0.4';
        }, 0);
      });
      card.addEventListener('dragend', function () {
        card.style.opacity = '';
      });
    });
    board.querySelectorAll('[data-col-estado]').forEach(function (col) {
      col.addEventListener('dragover', function (e) {
        e.preventDefault();
        col.classList.add('is-dragover');
      });
      col.addEventListener('dragleave', function () {
        col.classList.remove('is-dragover');
      });
      col.addEventListener('drop', function (e) {
        e.preventDefault();
        col.classList.remove('is-dragover');
        if (!dragged) return;
        var id = dragged.getAttribute('data-ticket-id');
        var estado = col.getAttribute('data-col-estado');
        col.appendChild(dragged);
        window.htmx.ajax('POST', '/app/tickets/' + id + '/estado', {
          values: { estado: estado, _csrf: cookie('x-csrf-token') },
          swap: 'none',
        });
        toast('Ticket movido a "' + estado + '"');
      });
    });
  }
  // ── Tablas: scroll horizontal, ordenar por columna y ancho ajustable ─────
  function claveTabla(tabla) {
    if (tabla.getAttribute('data-tabla')) return 'tbl:' + tabla.getAttribute('data-tabla');
    var ths = tabla.tHead ? tabla.tHead.rows[0].cells : [];
    var cols = Array.prototype.map.call(ths, function (th) { return th.textContent.trim().slice(0, 12); }).join('|');
    return 'tbl:' + location.pathname + '#' + cols;
  }
  function lee(clave) { try { return JSON.parse(localStorage.getItem(clave) || 'null'); } catch (e) { void e; return null; } }
  function guarda(clave, val) { try { localStorage.setItem(clave, JSON.stringify(val)); } catch (e) { void e; } }

  function valorCelda(fila, idx) {
    var td = fila.cells[idx];
    if (!td) return '';
    var raw = td.getAttribute('data-sort-value');
    var txt = raw != null ? raw : td.textContent.trim();
    var num = parseFloat(txt.replace(/[^0-9.,-]/g, '').replace(/\.(?=.*\.)/g, '').replace(',', '.'));
    return { txt: txt, num: isNaN(num) || !/[0-9]/.test(txt) ? null : num };
  }

  function ordenarPor(tabla, idx, dir) {
    var tb = tabla.tBodies[0];
    if (!tb) return;
    var filas = Array.prototype.filter.call(tb.rows, function (r) {
      return r.cells.length > 1 && !r.querySelector('[colspan]');
    });
    if (filas.length < 2) return;
    filas.sort(function (a, b) {
      var va = valorCelda(a, idx), vb = valorCelda(b, idx), c;
      if (va.num !== null && vb.num !== null) c = va.num - vb.num;
      else c = va.txt.localeCompare(vb.txt, 'es', { numeric: true });
      return dir === 'desc' ? -c : c;
    });
    filas.forEach(function (f) { tb.appendChild(f); });
  }

  // Al ajustar a mano, todas las columnas se quedan en su ancho actual y la tabla mide la suma:
  // así ensanchar una ya no encoge a las demás (antes, con la tabla al 100 %, casi no se movía).
  function congelarAnchos(tabla) {
    var ths = tabla.tHead.rows[0].cells;
    if (tabla.style.tableLayout !== 'fixed') {
      var anchos = Array.prototype.map.call(ths, function (th) { return th.offsetWidth; });
      Array.prototype.forEach.call(ths, function (th, i) { if (!th.style.width && !th.hidden) th.style.width = anchos[i] + 'px'; });
      tabla.style.tableLayout = 'fixed';
    }
    anchoTablaFijo(tabla);
  }
  function anchoTablaFijo(tabla) {
    var total = 0;
    Array.prototype.forEach.call(tabla.tHead.rows[0].cells, function (th) {
      if (!th.hidden) total += parseInt(th.style.width, 10) || th.offsetWidth;
    });
    tabla.style.width = total + 'px';
    tabla.style.minWidth = '100%';
  }
  // Tabla más ancha que la pantalla (p. ej. al ensanchar columnas): se recorre dentro de su
  // recuadro, no la página completa (se iba hasta el menú de la izquierda).
  function marcarTablaAncha(tabla) {
    var wrap = tabla.parentElement;
    if (!wrap || !wrap.classList.contains('table-wrap')) return;
    var ancha = tabla.offsetWidth > wrap.offsetWidth + 1;
    wrap.classList.toggle('table-wrap--ancha', ancha);
    // El recuadro termina donde termina la ventana: así la barra horizontal queda a la vista sin
    // bajar la página. Si la tabla empieza muy abajo, se usa el alto normal (el del CSS).
    var libre = window.innerHeight - (wrap.getBoundingClientRect().top + window.scrollY) - 12;
    if (ancha && libre >= 240) wrap.style.setProperty('--alto-tabla', Math.floor(libre) + 'px');
    else wrap.style.removeProperty('--alto-tabla');
  }
  window.addEventListener('resize', function () {
    document.querySelectorAll('.table-wrap > table.data-table').forEach(marcarTablaAncha);
  });
  // Ancho para que quepa lo más largo de la columna: en los cuadros de texto cuenta lo escrito
  // (o el texto de ayuda), que scrollWidth no ve porque el cuadro lo recorta.
  var lienzoMedir;
  function anchoAlContenido(tabla, i) {
    lienzoMedir = lienzoMedir || document.createElement('canvas');
    var ctx = lienzoMedir.getContext('2d');
    var max = 0;
    var copias = []; // se miden todas juntas al final (una sola vez, sin recalcular por renglón)
    Array.prototype.forEach.call(tabla.rows, function (tr) {
      if (tr.hidden || tr.style.display === 'none') return;
      var celda = tr.cells[i];
      if (!celda || celda.colSpan > 1) return;
      var cc = getComputedStyle(celda);
      var relleno = parseFloat(cc.paddingLeft) + parseFloat(cc.paddingRight) + 6;
      var campo = celda.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="date"]):not([type="number"]), textarea');
      var ancho;
      if (campo) {
        var cs = getComputedStyle(campo);
        ctx.font = cs.font;
        ancho = ctx.measureText(campo.value || campo.placeholder || '').width + relleno +
          parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
      } else {
        // El contenido sin cortes de línea, medido fuera de la tabla.
        var copia = document.createElement('div');
        copia.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px;top:0';
        copia.className = celda.className;
        copia.innerHTML = celda.innerHTML;
        Array.prototype.forEach.call(copia.querySelectorAll('.col-ajuste'), function (x) { x.remove(); });
        copias.push({ celda: celda, copia: copia, relleno: relleno });
        return;
      }
      if (ancho > max) max = ancho;
    });
    copias.forEach(function (c) { c.celda.appendChild(c.copia); });
    copias.forEach(function (c) { max = Math.max(max, c.copia.getBoundingClientRect().width + c.relleno); });
    copias.forEach(function (c) { c.copia.remove(); });
    return Math.max(48, Math.ceil(max));
  }

  // Con anchos ajustados a mano, si la tabla se pasa del recuadro se le quita a las columnas el
  // espacio que les sobra (nunca lo que ocupa su texto) para que quepa completa. Si solo falta un
  // poco, también ceden las de texto largo, que se parten en renglones. Si aun así no cabe, se
  // respeta lo que ensanchó el usuario y la tabla se recorre dentro de su recuadro.
  function acomodarTabla(tabla) {
    var wrap = tabla.parentElement;
    if (tabla.style.tableLayout !== 'fixed' || !wrap || !wrap.offsetWidth || !tabla.tHead) return;
    var ths = Array.prototype.slice.call(tabla.tHead.rows[0].cells);
    var ancho = function (th) { return parseInt(th.style.width, 10) || th.offsetWidth; };
    var exceso = -wrap.clientWidth;
    if (wrap.classList.contains('table-wrap--ancha')) exceso = -wrap.offsetWidth;
    ths.forEach(function (th) { if (!th.hidden) exceso += ancho(th); });
    if (exceso <= 0) return;
    var sobra = [], cede = [];
    ths.forEach(function (th, i) {
      if (th.hidden) return;
      var w = ancho(th), justo = anchoAlContenido(tabla, i);
      if (w > justo) sobra.push({ th: th, w: w, extra: w - justo });
      else if (w > 160) cede.push({ th: th, w: w, extra: w - 160 });
    });
    function quitar(lista, cuanto) {
      var total = lista.reduce(function (a, c) { return a + c.extra; }, 0);
      if (!total) return 0;
      var parte = Math.min(1, cuanto / total), quitado = 0;
      lista.forEach(function (c) {
        var q = Math.min(c.extra, Math.ceil(c.extra * parte));
        c.th.style.width = (c.w - q) + 'px';
        quitado += q;
      });
      return quitado;
    }
    var falta = exceso - quitar(sobra, exceso);
    if (falta > 0 && falta <= 150) quitar(cede, falta);
    anchoTablaFijo(tabla);
    marcarTablaAncha(tabla);
  }

  function initTablas(scope) {
    (scope || document).querySelectorAll('table.data-table').forEach(function (tabla) {
      // Tablas con encabezado de dos filas (la matriz de permisos): sin ordenar ni ajustar columnas.
      if (tabla.__enh || tabla.hasAttribute('data-sin-mejoras')) return;
      tabla.__enh = true;

      if (!tabla.parentElement.classList.contains('table-wrap')) {
        var wrap = document.createElement('div');
        wrap.className = 'table-wrap';
        tabla.parentNode.insertBefore(wrap, tabla);
        wrap.appendChild(tabla);
      }
      marcarTablaAncha(tabla);
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { marcarTablaAncha(tabla); });
        ro.observe(tabla);
        ro.observe(tabla.parentElement);
      }
      var thead = tabla.tHead;
      if (!thead || !thead.rows.length) return;
      var clave = claveTabla(tabla);
      var estado = lee(clave) || {};

      // Anchos guardados
      if (estado.anchos) {
        Array.prototype.forEach.call(thead.rows[0].cells, function (th, i) {
          if (estado.anchos[i]) th.style.width = estado.anchos[i] + 'px';
        });
        congelarAnchos(tabla);
      }

      Array.prototype.forEach.call(thead.rows[0].cells, function (th, idx) {
        if (!th.hasAttribute('data-no-ordenar')) {
          // Solo la flechita ordena (antes todo el encabezado: se reordenaba con clics sin querer).
          th.classList.add('th-ordenable');
          var btnOrden = document.createElement('button');
          btnOrden.type = 'button';
          btnOrden.className = 'col-ordenar';
          btnOrden.textContent = '⇅';
          btnOrden.title = 'Ordenar por esta columna';
          btnOrden.setAttribute('aria-label', 'Ordenar por ' + th.textContent.trim());
          th.appendChild(btnOrden);
          btnOrden.addEventListener('click', function (e) {
            e.stopPropagation();
            var dir = estado.orden && estado.orden.idx === idx && estado.orden.dir === 'asc' ? 'desc' : 'asc';
            estado.orden = { idx: idx, dir: dir };
            guarda(clave, estado);
            marcarFlechas(thead.rows[0], idx, dir);
            ordenarPor(tabla, idx, dir);
          });
        }
        // Asa de ajuste de ancho: arrastrar cambia el ancho; doble clic lo ajusta al contenido
        // (como en Excel). El doble clic se cuenta aquí: el preventDefault del mousedown, que
        // evita seleccionar texto al arrastrar, también se come el dblclick del navegador.
        var h = document.createElement('span');
        h.className = 'col-ajuste';
        h.title = 'Arrastra para cambiar el ancho · doble clic: se ajusta al contenido';
        th.appendChild(h);
        var ultimoClic = 0;
        h.addEventListener('mousedown', function (e) {
          e.preventDefault();
          e.stopPropagation();
          congelarAnchos(tabla);
          if (e.timeStamp - ultimoClic < 400) {
            ultimoClic = 0;
            th.style.width = anchoAlContenido(tabla, idx) + 'px';
            anchoTablaFijo(tabla);
            guardarAnchos();
            return;
          }
          ultimoClic = e.timeStamp;
          var x0 = e.pageX, w0 = th.offsetWidth;
          function mover(ev) {
            var w = Math.max(48, w0 + (ev.pageX - x0));
            th.style.width = w + 'px';
            anchoTablaFijo(tabla);
          }
          function soltar() {
            document.removeEventListener('mousemove', mover);
            document.removeEventListener('mouseup', soltar);
            guardarAnchos();
          }
          document.addEventListener('mousemove', mover);
          document.addEventListener('mouseup', soltar);
        });
        h.addEventListener('click', function (e) { e.stopPropagation(); });
      });
      function guardarAnchos() {
        var antes = estado.anchos || {};
        estado.anchos = {};
        Array.prototype.forEach.call(thead.rows[0].cells, function (c, i) {
          // Una columna escondida («mostrar SLA») conserva el ancho que tenía.
          estado.anchos[i] = c.hidden ? antes[i] : c.offsetWidth;
        });
        guarda(clave, estado);
      }

      // Un orden guardado de antes de que la columna se marcara «no ordenar» ya no se aplica.
      var thOrden = estado.orden && thead.rows[0].cells[estado.orden.idx];
      if (estado.orden && (!thOrden || thOrden.hasAttribute('data-no-ordenar'))) {
        delete estado.orden;
        guarda(clave, estado);
      }
      if (estado.orden) {
        marcarFlechas(thead.rows[0], estado.orden.idx, estado.orden.dir);
        ordenarPor(tabla, estado.orden.idx, estado.orden.dir);
      }
    });
  }
  function marcarFlechas(tr, idx, dir) {
    Array.prototype.forEach.call(tr.cells, function (th, i) {
      var b = th.querySelector('.col-ordenar');
      if (!b) return;
      var activa = i === idx;
      b.textContent = activa ? (dir === 'desc' ? '▼' : '▲') : '⇅';
      b.classList.toggle('col-ordenar--activa', activa);
    });
  }

  // ── Insertar encabezado / firma en el editor de tickets ──────────────────
  function escHtmlTexto(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  // Editores con formato fuera del ticket (firma y encabezado en Mi perfil): al enviar, su HTML
  // pasa al campo oculto `data-rte-destino`.
  document.addEventListener('submit', function (e) {
    Array.prototype.forEach.call(e.target.querySelectorAll('[data-rte-destino]'), function (ed) {
      var campo = e.target.querySelector(ed.getAttribute('data-rte-destino'));
      if (campo) campo.value = (ed.textContent || '').trim() ? ed.innerHTML : '';
    });
  }, true);
  function htmlATexto(html) {
    var d = document.createElement('div');
    d.innerHTML = html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li)>/gi, '\n');
    return (d.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-insertar]');
    if (!btn) return;
    e.preventDefault();
    var tipo = btn.getAttribute('data-insertar');
    var caja = document.querySelector(btn.getAttribute('data-destino') || '#nota-cuerpo, [name="descripcion"], [name="cuerpo"]');
    if (!caja) return;
    var texto = btn.getAttribute('data-texto') || '';
    if (tipo === 'encabezado') {
      var hoy = new Date().toLocaleDateString('es-MX');
      texto = (texto || 'Fecha: [fecha]\n\nSíntoma:\n\nProblema:\n\nSolución:\n\nTiempo trabajado:\n').replace(/\[fecha\]/g, hoy);
    } else if (!texto) {
      toast('No tienes una firma configurada — ponla en "Mi perfil"');
      return;
    }
    // Firma/encabezado guardados con formato (HTML saneado en el servidor, como en el viejo).
    var esHtml = /<\/?(p|br|div|span|b|strong|i|em|u|ul|ol|li|img|font|a|h[1-6])\b[^>]*>/i.test(texto);
    if (esHtml && !caja.isContentEditable) texto = htmlATexto(texto);
    if (caja.isContentEditable) {
      var html = esHtml ? texto : texto.split('\n').map(escHtmlTexto).join('<br>');
      var actual = caja.innerHTML;
      caja.innerHTML = tipo === 'encabezado'
        ? html + (actual ? '<br><br>' + actual : '')
        : (actual ? actual.replace(/(<br\s*\/?>\s*)+$/i, '') + '<br><br>' : '') + html;
    } else if (tipo === 'encabezado') {
      caja.value = texto + (caja.value ? '\n\n' + caja.value : '');
    } else {
      caja.value = (caja.value ? caja.value.replace(/\s+$/, '') + '\n\n' : '') + texto;
    }
    caja.focus();
  });

  // «✨ Corregir»: manda el texto del editor a Workers AI y muestra varias versiones para elegir.
  // Lo elegido reemplaza el texto (las imágenes pegadas se conservan al final) y se puede deshacer.
  function textoAHtmlCorregido(texto) {
    return texto.split('\n').map(function (l) {
      var esc = escHtmlTexto(l);
      return esc.replace(/^(Fecha|Síntoma|Sintoma|Problema|Causa|Solución|Solucion|Tiempo trabajado|Observaciones):/i, '<b>$1:</b>');
    }).join('<br>');
  }
  function aplicarCorreccion(caja, texto, btn) {
    var antes = caja.isContentEditable ? caja.innerHTML : caja.value;
    if (caja.isContentEditable) {
      var imgs = Array.prototype.map.call(caja.querySelectorAll('img'), function (i) { return i.outerHTML; }).join('<br>');
      caja.innerHTML = textoAHtmlCorregido(texto) + (imgs ? '<br><br>' + imgs : '');
    } else {
      caja.value = texto;
    }
    caja.dispatchEvent(new Event('input', { bubbles: true }));
    caja.focus();
    var barra = btn.closest('.editor-toolbar');
    var viejo = barra && barra.querySelector('[data-deshacer-ia]');
    if (viejo) viejo.remove();
    if (!barra) return;
    var deshacer = document.createElement('button');
    deshacer.type = 'button';
    deshacer.className = 'btn btn--ghost btn--sm';
    deshacer.setAttribute('data-deshacer-ia', '');
    deshacer.textContent = '↩ Deshacer corrección';
    deshacer.addEventListener('click', function () {
      if (caja.isContentEditable) caja.innerHTML = antes; else caja.value = antes;
      caja.dispatchEvent(new Event('input', { bubbles: true }));
      deshacer.remove();
    });
    btn.insertAdjacentElement('afterend', deshacer);
    setTimeout(function () { deshacer.remove(); }, 120000);
  }
  // «💡 Tips» (qué dato le falta al ticket): se prende/apaga en la ventana y se recuerda en el navegador.
  function tipsCorrectorActivos() {
    try { return localStorage.getItem('corrector-tips') !== '0'; } catch { return true; }
  }
  function guardarTipsCorrector(v) {
    try { localStorage.setItem('corrector-tips', v ? '1' : '0'); } catch { /* sin almacenamiento: no se recuerda */ }
  }
  function ventanaCorrector(caja, btn, texto) {
    var dlg = document.createElement('dialog');
    dlg.className = 'card corrector-ia';
    dlg.innerHTML = '<div class="corrector-ia__cabeza"><h3 style="margin:0">✨ Elige cómo quieres que quede</h3>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-tips-toggle aria-pressed="false"></button></div>' +
      '<p class="text-muted" data-estado>Preparando opciones… (tarda unos segundos)</p>' +
      '<div class="corrector-ia__tips" data-tips hidden></div>' +
      '<div class="corrector-ia__opciones" data-opciones></div>' +
      '<p class="text-muted" style="font-size:.85em">Revisa antes de usarla: la IA puede equivocarse. Si algo dice «[pendiente]», complétalo tú.</p>' +
      '<div class="corrector-ia__acciones"><button type="button" class="btn btn--ghost" data-otra>🔄 Otras opciones</button>' +
      '<button type="button" class="btn btn--ghost" data-cerrar>Cancelar</button></div>';
    dlg.addEventListener('close', function () { dlg.remove(); });
    dlg.querySelector('[data-cerrar]').addEventListener('click', function () { dlg.close(); });
    var tipsOn = tipsCorrectorActivos();
    var tipsPedidos = false;
    var tipsBox = dlg.querySelector('[data-tips]');
    var tipsBtn = dlg.querySelector('[data-tips-toggle]');
    function pintarTipsBtn() {
      tipsBtn.textContent = tipsOn ? '💡 Tips: encendidos' : '💡 Tips: apagados';
      tipsBtn.setAttribute('aria-pressed', tipsOn ? 'true' : 'false');
      tipsBtn.title = tipsOn ? 'Clic para apagar los consejos' : 'Clic para que te diga qué dato le falta al ticket';
      tipsBox.hidden = !tipsOn || !tipsBox.childNodes.length;
    }
    function pintarTips(lista) {
      tipsBox.innerHTML = '';
      if (!lista || !lista.length) { pintarTipsBtn(); return; }
      var t = document.createElement('strong');
      t.textContent = '💡 Para que quede más completo:';
      var ul = document.createElement('ul');
      lista.forEach(function (x) { var li = document.createElement('li'); li.textContent = x; ul.appendChild(li); });
      tipsBox.appendChild(t);
      tipsBox.appendChild(ul);
      pintarTipsBtn();
    }
    tipsBtn.addEventListener('click', function () {
      tipsOn = !tipsOn;
      guardarTipsCorrector(tipsOn);
      pintarTipsBtn();
      if (tipsOn && !tipsPedidos) pedir();
    });
    pintarTipsBtn();
    var asunto = document.querySelector('[name="asunto"]');
    var asuntoTxt = asunto ? asunto.value : ((document.querySelector('h1') || {}).textContent || '');
    function pedir() {
      var estado = dlg.querySelector('[data-estado]');
      var caj = dlg.querySelector('[data-opciones]');
      var otra = dlg.querySelector('[data-otra]');
      estado.hidden = false;
      estado.textContent = 'Preparando opciones… (tarda unos segundos)';
      caj.innerHTML = '';
      pintarTips([]);
      otra.disabled = true;
      tipsPedidos = tipsOn;
      fetch('/app/tickets/corregir-texto', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
        body: JSON.stringify({ texto: texto, asunto: asuntoTxt, tips: tipsOn }),
      })
        .then(function (r) { return r.json().catch(function () { return { ok: false, detalle: 'Respuesta inválida del servidor' }; }); })
        .then(function (d) {
          otra.disabled = false;
          if (!d.ok) { estado.textContent = '⚠ ' + (d.detalle || 'No se pudo corregir'); return; }
          estado.hidden = true;
          pintarTips(d.tips);
          d.opciones.forEach(function (o) {
            var card = document.createElement('div');
            card.className = 'corrector-ia__opcion';
            var h = document.createElement('strong');
            h.textContent = o.titulo || 'Opción';
            var p = document.createElement('div');
            p.className = 'corrector-ia__texto';
            p.textContent = o.texto;
            var usar = document.createElement('button');
            usar.type = 'button';
            usar.className = 'btn btn--primary btn--sm';
            usar.textContent = '✔ Usar esta';
            usar.addEventListener('click', function () {
              aplicarCorreccion(caja, o.texto, btn);
              dlg.close();
              toast('Texto reemplazado — puedes deshacerlo con «↩ Deshacer corrección»');
            });
            card.appendChild(h);
            card.appendChild(p);
            card.appendChild(usar);
            caj.appendChild(card);
          });
        })
        .catch(function () {
          otra.disabled = false;
          estado.textContent = '⚠ Sin conexión con el servidor';
        });
    }
    dlg.querySelector('[data-otra]').addEventListener('click', pedir);
    document.body.appendChild(dlg);
    dlg.showModal();
    pedir();
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-corregir-ia]');
    if (!btn) return;
    e.preventDefault();
    var caja = document.querySelector(btn.getAttribute('data-destino'));
    if (!caja) return;
    var texto = caja.isContentEditable ? htmlATexto(caja.innerHTML.replace(/<img[^>]*>/gi, '')) : caja.value.trim();
    if (texto.length < 5) { toast('Escribe algo antes de corregir', 'error'); return; }
    ventanaCorrector(caja, btn, texto);
  });

  // Totales en vivo del formulario de cotización (el IVA solo de las líneas marcadas).
  function recalcularTotalesCot() {
    var tabla = document.querySelector('[data-conceptos-catalogo]');
    var caja = document.querySelector('[data-cot-totales]');
    if (!tabla || !caja) return;
    var sub = 0, gravado = 0;
    Array.prototype.forEach.call(tabla.tBodies[0].rows, function (tr) {
      var d = tr.querySelector('[name="concepto_descripcion"]');
      if (!d || !d.value.trim()) return;
      var cant = parseFloat((tr.querySelector('[name="concepto_cantidad"]') || {}).value) || 1;
      var precio = parseFloat((tr.querySelector('[name="concepto_precio"]') || {}).value) || 0;
      var dto = Math.min(100, Math.max(0, parseFloat((tr.querySelector('[name="concepto_descuento"]') || {}).value) || 0));
      var imp = Math.round(cant * precio * (1 - dto / 100) * 100) / 100;
      sub += imp;
      if ((tr.querySelector('[name="concepto_iva"]') || {}).value !== '0') gravado += imp;
    });
    var iva = Math.round(gravado * 0.16 * 100) / 100;
    var fmt = function (n) { return n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' }); };
    caja.querySelector('[data-cot-subtotal]').textContent = fmt(sub);
    caja.querySelector('[data-cot-iva]').textContent = fmt(iva);
    caja.querySelector('[data-cot-total]').textContent = fmt(sub + iva);
  }
  document.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('[data-conceptos-catalogo]')) recalcularTotalesCot(); });
  document.addEventListener('change', function (e) { if (e.target.closest && e.target.closest('[data-conceptos-catalogo]')) recalcularTotalesCot(); });
  recalcularTotalesCot();

  // Botones de formato (negrita, listas, tamaño) del editor enriquecido de la descripción.
  Array.prototype.forEach.call(document.querySelectorAll('[data-formato-grupo]'), function (g) {
    var caja = document.querySelector(g.getAttribute('data-destino'));
    if (caja && caja.isContentEditable) g.hidden = false;
  });
  document.addEventListener('mousedown', function (e) {
    // mousedown + preventDefault: el editor no pierde la selección al dar clic en el botón.
    var btn = e.target.closest && e.target.closest('[data-formato]');
    if (!btn) return;
    e.preventDefault();
    var caja = document.querySelector(btn.closest('[data-formato-grupo]').getAttribute('data-destino'));
    if (!caja) return;
    if (!caja.contains(document.activeElement) && document.activeElement !== caja) caja.focus();
    var cmd = btn.getAttribute('data-formato');
    if (cmd === 'fontSize') {
      // Con CSS sale <span style="font-size:…">, que el sanitizador sí deja pasar (no <font>).
      document.execCommand('styleWithCSS', false, true);
      document.execCommand('fontSize', false, btn.getAttribute('data-valor'));
      document.execCommand('styleWithCSS', false, false);
    } else {
      document.execCommand(cmd, false, null);
    }
    caja.dispatchEvent(new Event('input', { bubbles: true }));
  });

  // Respuestas guardadas: se agregan al final de la caja, como la firma.
  document.addEventListener('change', function (e) {
    var sel = e.target.closest && e.target.closest('[data-insertar-respuesta]');
    if (!sel || !sel.value) return;
    var caja = document.querySelector(sel.getAttribute('data-destino'));
    var texto = sel.value.replace(/\[fecha\]/g, new Date().toLocaleDateString('es-MX'));
    sel.value = '';
    if (!caja) return;
    if (caja.isContentEditable) {
      var html = texto.split('\n').map(escHtmlTexto).join('<br>');
      var actual = caja.innerHTML;
      caja.innerHTML = (actual ? actual.replace(/(<br\s*\/?>\s*)+$/i, '') + '<br><br>' : '') + html;
    } else {
      caja.value = (caja.value ? caja.value.replace(/\s+$/, '') + '\n\n' : '') + texto;
    }
    caja.focus();
  });

  // ── Integraciones: mostrar solo los campos del proveedor de WhatsApp elegido ──
  document.addEventListener('change', function (e) {
    if (!e.target.matches || !e.target.matches('[data-wa-proveedor]')) return;
    var valor = e.target.value;
    document.querySelectorAll('[data-wa-panel]').forEach(function (p) {
      p.hidden = p.getAttribute('data-wa-panel').split(' ').indexOf(valor) === -1;
    });
  });

  // hx-boost está puesto en todo el shell para que los ENLACES naveguen sin recargar. Los
  // formularios se quedan fuera a propósito: varios se interceptan aquí con submit +
  // preventDefault (confirmaciones, favoritas por fetch, subida de archivos) y htmx mandaría
  // la petición antes de que corriera ese código. Se exceptúan las barras de filtro GET, que
  // no tienen lógica propia y son justo donde se nota la espera.
  // Descargas (Excel, CSV, backup, logo) y enlaces que abren otra pestaña: navegación normal,
  // porque htmx intentaría meter el archivo dentro de la página.
  var SIN_BOOST = /\/(exportar|descargar|export\.(json|zip)|logo)(\?|$)|\.(csv|xlsx|zip|json|pdf)(\?|$)/;
  function ajustarBoost(nodo) {
    if (!nodo || !nodo.querySelectorAll) return;
    var formularios = nodo instanceof HTMLFormElement ? [nodo] : nodo.querySelectorAll('form');
    Array.prototype.forEach.call(formularios, function (f) {
      if (f.hasAttribute('hx-boost')) return;
      var esFiltroGet = f.classList.contains('filterbar') && f.method.toLowerCase() === 'get';
      f.setAttribute('hx-boost', esFiltroGet ? 'true' : 'false');
      // Filtrar no debe mandar la página hasta arriba (la navegación normal sí lo hace).
      if (esFiltroGet && !f.hasAttribute('hx-swap')) f.setAttribute('hx-swap', 'innerHTML show:none');
    });
    var enlaces = nodo.tagName === 'A' ? [nodo] : nodo.querySelectorAll('a[href]');
    Array.prototype.forEach.call(enlaces, function (a) {
      if (a.hasAttribute('hx-boost')) return;
      var href = a.getAttribute('href') || '';
      if (a.hasAttribute('download') || a.target || SIN_BOOST.test(href) || href.charAt(0) === '#') {
        a.setAttribute('hx-boost', 'false');
      }
    });
  }
  ajustarBoost(document);
  document.addEventListener('htmx:beforeProcessNode', function (e) {
    ajustarBoost(e.target);
  });

  // ── Filtros que se aplican solos al cambiar (sin darle a "Filtrar") ────────
  // El texto espera a que dejes de escribir; lo demás se aplica al instante. Los controles
  // que solo tocan la vista en el navegador (mostrar/ocultar columnas) se quedan fuera.
  var temporizadorFiltro = null;
  function enviarFiltro(form) {
    if (!form) return;
    clearTimeout(temporizadorFiltro);
    if (window.htmx && form.closest('[hx-boost]')) {
      window.htmx.trigger(form, 'submit');
    } else if (form.requestSubmit) {
      form.requestSubmit();
    } else {
      form.submit();
    }
  }
  function esControlDeFiltro(el) {
    return (
      el.form &&
      el.form.matches('form.filterbar') &&
      el.form.method.toLowerCase() === 'get' &&
      el.name &&
      !el.hasAttribute('data-toggle-columna') &&
      !el.hasAttribute('data-sin-autofiltro')
    );
  }
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.matches || !esControlDeFiltro(el)) return;
    if (el.type === 'search' || el.type === 'text') return; // el texto se maneja abajo
    enviarFiltro(el.form);
  });
  // Al llegar los resultados se cambia toda la página: el cuadro de búsqueda nuevo traería el
  // texto recortado (sin el espacio del final) y sin cursor, y lo que se tecleara en ese momento
  // (un «-», otra palabra) se perdía. Se guarda lo que hay escrito y dónde iba el cursor justo
  // antes del cambio y se devuelve al cuadro nuevo, para seguir escribiendo sin interrupción.
  var escribiendoFiltro = null;
  document.addEventListener('htmx:beforeSwap', function () {
    var el = document.activeElement;
    escribiendoFiltro = null;
    if (!el || !el.matches || !esControlDeFiltro(el) || (el.type !== 'search' && el.type !== 'text')) return;
    escribiendoFiltro = { nombre: el.name, valor: el.value, inicio: el.selectionStart, fin: el.selectionEnd };
  });
  document.addEventListener('htmx:afterSettle', function () {
    var guardado = escribiendoFiltro;
    escribiendoFiltro = null;
    if (!guardado) return;
    var el = document.querySelector('form.filterbar [name="' + guardado.nombre + '"]');
    if (!el) return;
    el.value = guardado.valor;
    el.focus({ preventScroll: true });
    try { el.setSelectionRange(guardado.inicio, guardado.fin); } catch { /* type=search sin selección */ }
  });
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el.matches || !esControlDeFiltro(el) || (el.type !== 'search' && el.type !== 'text')) return;
    clearTimeout(temporizadorFiltro);
    var form = el.form;
    temporizadorFiltro = setTimeout(function () { enviarFiltro(form); }, 500);
  });

  // ── Selects que envían su formulario al cambiar (filtros, embudo de ventas) ──
  document.addEventListener('change', function (e) {
    var sel = e.target;
    if (!sel.matches) return;
    if (sel.matches('[data-autoenviar]')) {
      sel.form.submit();
    } else if (sel.matches('[data-mover-etapa]')) {
      if (sel.value === 'perdida') {
        escribirAlCentro('¿Por qué se perdió? (opcional)', '', function (motivo) {
          if (motivo === null) {
            sel.value = sel.getAttribute('data-etapa-actual');
            return;
          }
          sel.form.elements.motivoPerdida.value = motivo;
          sel.form.submit();
        });
        return;
      }
      sel.form.submit();
    }
  });

  // ── Logo de empresa: si no hay uno configurado, oculta el <img> roto ────
  document.addEventListener(
    'error',
    function (e) {
      if (e.target && e.target.matches && e.target.matches('[data-logo-img]')) e.target.hidden = true;
    },
    true,
  );

  // ── Configuración → Apariencia: subir logo ──────────────────────────────
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-logo-form]');
    if (!form) return;
    e.preventDefault();
    var input = form.querySelector('input[type=file]');
    var file = input.files[0];
    var msg = document.getElementById('logo-mensaje');
    if (!file) return;
    var btn = e.submitter || form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.classList.add('is-loading'); }
    if (msg) msg.textContent = 'Subiendo…';
    leerBase64(file, function (b64) {
      fetch('/app/configuracion/apariencia/logo', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
        body: JSON.stringify({ contentType: file.type, base64: b64 }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data.ok) window.location.reload();
          else if (msg) msg.textContent = '❌ ' + (data.error || 'No se pudo subir el logo');
        })
        .catch(function () { if (msg) msg.textContent = '❌ No se pudo subir. Revisa tu conexión.'; })
        .finally(function () {
          if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }
        });
    });
  });

  // ── KB: pizarra personal con autoguardado (debounce, guarda en el servidor) ──
  (function () {
    var caja = document.querySelector('[data-pizarra-texto]');
    if (!caja) return;
    var estado = document.querySelector('[data-pizarra-estado]');
    var timer = null;
    function guardar() {
      fetch(window.location.pathname, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
        body: JSON.stringify({ contenido: caja.value }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (estado) estado.textContent = data.ok ? '✓ Guardado' : '✗ ' + (data.error || 'No se pudo guardar');
        })
        .catch(function () { if (estado) estado.textContent = '✗ No se pudo guardar. Revisa tu conexión.'; });
    }
    caja.addEventListener('input', function () {
      if (estado) estado.textContent = 'Guardando…';
      clearTimeout(timer);
      timer = setTimeout(guardar, 800);
    });
  })();

  // ── Registro público de eventos: reenviar link si ya estás registrado ────
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-reenviar-link]');
    if (!btn) return;
    var msg = document.getElementById('reenviar-link-mensaje');
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    fetch('/eventos/' + btn.dataset.eventoId + '/reenviar-link', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
      body: JSON.stringify({ correo: btn.dataset.correo }),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (msg) msg.textContent = data.mensaje || 'Listo.';
        btn.remove();
      })
      .catch(function () {
        btn.disabled = false;
        btn.textContent = '🔁 No encuentro el correo, reenviármelo';
        if (msg) msg.textContent = 'No se pudo reenviar en este momento — intenta de nuevo en un rato.';
      });
  });

  // ── Invitación a evento: cuenta regresiva y «¿cuántos van?» solo si asiste ──
  var cuentaTimer = null;
  function initCuentaRegresiva() {
    clearInterval(cuentaTimer);
    var caja = document.querySelector('[data-cuenta-regresiva]');
    if (!caja) return;
    var meta = new Date(caja.getAttribute('data-cuenta-regresiva')).getTime();
    if (!meta) return;
    function pintar() {
      var falta = Math.max(0, meta - Date.now());
      var s = Math.floor(falta / 1000);
      var valores = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
      Object.keys(valores).forEach(function (k) {
        var el = caja.querySelector('[data-cr="' + k + '"]');
        if (el) el.textContent = k === 'd' ? String(valores[k]) : String(valores[k]).padStart(2, '0');
      });
      if (!falta) clearInterval(cuentaTimer);
    }
    pintar();
    cuentaTimer = setInterval(pintar, 1000);
  }
  function rsvpPersonasVisible(form) {
    var personas = form.querySelector('[data-rsvp-personas]');
    if (!personas) return;
    var no = form.querySelector('input[name="asistira"][value="no"]');
    var sel = form.querySelector('select[name="asistira"]');
    // Invitación personal: radios «Ahí estaré / No podré ir»; registro público: select Sí/No/Tal vez.
    personas.hidden = no ? no.checked : sel ? sel.value === 'No' : false;
  }
  document.addEventListener('change', function (e) {
    var form = e.target.closest && e.target.closest('[data-form-rsvp]');
    if (form && e.target.name === 'asistira') rsvpPersonasVisible(form);
  });
  /**
   * Formulario del evento: al elegir «Felicitación» se propone el estilo Fiesta (y al volver,
   * Corporativo), mientras la persona no haya escogido un estilo a mano.
   */
  function initEstiloEvento() {
    const caja = document.querySelector('[data-estilos]');
    if (!caja || caja.dataset.listo) return;
    caja.dataset.listo = '1';
    let tocado = false;
    caja.addEventListener('change', () => { tocado = true; });
    document.querySelectorAll('input[name="tipo"]').forEach((r) => {
      r.addEventListener('change', () => {
        if (tocado || !r.checked) return;
        const valor = r.value === 'felicitacion' ? 'fiesta' : 'corporativo';
        const op = caja.querySelector(`input[value="${valor}"]`);
        if (op) op.checked = true;
      });
    });
  }

  /**
   * Formulario del evento: esconde los campos que no aplican al tipo elegido (liga solo en
   * webinar, lugar/programa solo en presencial, personas no en felicitación). Solo se esconden:
   * se siguen mandando para no perder lo capturado.
   */
  function aplicarTipoEvento(form) {
    const marcado = form.querySelector('input[name="tipo"]:checked');
    const tipo = marcado ? marcado.value : 'webinar';
    form.querySelectorAll('[data-solo-tipo]').forEach((el) => {
      el.hidden = !el.dataset.soloTipo.split(' ').includes(tipo);
    });
    form.querySelectorAll('[data-sin-tipo]').forEach((el) => {
      el.hidden = el.dataset.sinTipo.split(' ').includes(tipo);
    });
    // Ejemplos (placeholder) y títulos de los campos que dependen del tipo.
    const clave = tipo.charAt(0).toUpperCase() + tipo.slice(1);
    form.querySelectorAll('[data-por-tipo]').forEach((el) => {
      const ph = el.dataset['ph' + clave];
      const tx = el.dataset['tx' + clave];
      if (ph !== undefined) el.placeholder = ph;
      if (tx !== undefined) el.textContent = tx;
    });
    // Lo obligatorio solo se exige si se ve (la fecha no aplica al comunicado; el link solo a él).
    form.querySelectorAll('[data-requerido]').forEach((input) => {
      input.required = !input.closest('[hidden]');
    });
  }
  document.addEventListener('change', (e) => {
    const form = e.target.closest && e.target.closest('[data-form-evento]');
    if (form && e.target.name === 'tipo') aplicarTipoEvento(form);
  });

  function initRsvp() {
    document.querySelectorAll('[data-form-rsvp]').forEach(rsvpPersonasVisible);
  }

  // ── Login / invitación: mostrar/ocultar contraseña ───────────────────────
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-toggle-password]');
    if (!btn) return;
    var input = btn.previousElementSibling;
    if (!input || input.tagName !== 'INPUT') return;
    var mostrar = input.type === 'password';
    input.type = mostrar ? 'text' : 'password';
    btn.textContent = mostrar ? '🙈' : '👁';
    btn.setAttribute('aria-label', mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña');
  });

  // ── Login / invitación: aviso de Bloq Mayús ──────────────────────────────
  function initCapsLock() {
    document.querySelectorAll('[data-capslock-check]').forEach(function (input) {
      var aviso = input.parentElement && input.parentElement.querySelector('[data-capslock-aviso]');
      if (!aviso) return;
      var check = function (e) {
        aviso.hidden = !(e.getModifierState && e.getModifierState('CapsLock'));
      };
      input.addEventListener('keyup', check);
      input.addEventListener('keydown', check);
    });
  }

  // ── Eventos → Detalle: subir flayer ──────────────────────────────────────
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('[data-flayer-form]');
    if (!form) return;
    e.preventDefault();
    var input = form.querySelector('input[type=file]');
    var file = input.files[0];
    var msg = document.getElementById('flayer-mensaje');
    if (!file) return;
    var btn = e.submitter || form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.classList.add('is-loading'); }
    if (msg) msg.textContent = 'Subiendo…';
    leerBase64(file, function (b64) {
      fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
        body: JSON.stringify({ contentType: file.type, base64: b64 }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data.ok) window.location.reload();
          else if (msg) msg.textContent = '❌ ' + (data.error || 'No se pudo subir el flayer');
        })
        .catch(function () { if (msg) msg.textContent = '❌ No se pudo subir. Revisa tu conexión.'; })
        .finally(function () {
          if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }
        });
    });
  });

  // ── Registro público a un evento: avisar antes de enviar sin captcha ─────
  // El servidor lo rechaza de todos modos; esto es solo para que la persona entienda por qué,
  // en vez de mandar el formulario y que se le regrese con error.
  document.addEventListener('submit', function (e) {
    var form = e.target.closest && e.target.closest('[data-form-registro-evento]');
    if (!form) return;
    var widget = form.querySelector('.cf-turnstile');
    if (!widget) return; // sin Turnstile configurado no hay nada que exigir aquí
    var respuesta = form.querySelector('[name="cf-turnstile-response"]');
    if (respuesta && respuesta.value) return;
    e.preventDefault();
    var aviso = form.querySelector('[data-captcha-aviso]');
    if (!aviso) {
      aviso = document.createElement('em');
      aviso.className = 'field__error';
      aviso.setAttribute('data-captcha-aviso', '');
      widget.parentNode.appendChild(aviso);
    }
    aviso.textContent =
      'Falta la verificación de seguridad. Marca la casilla de arriba (si aún está cargando, espera un momento) y vuelve a intentar.';
    widget.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });

  // ── Copiar un link al portapapeles (Eventos → 🔗 Link Registro) ──────────
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-copiar-link]');
    if (!btn) return;
    var url = btn.getAttribute('data-link');
    if (!url) return;
    navigator.clipboard
      .writeText(url)
      .then(function () {
        var original = btn.textContent;
        btn.textContent = btn.getAttribute('data-copiado') || '✅ Link copiado';
        setTimeout(function () { btn.textContent = original; }, 1800);
        toast(btn.getAttribute('data-toast') || '🔗 Link de registro copiado');
      })
      .catch(function () {
        // Sin permiso de portapapeles (o sin HTTPS): al menos déjalo seleccionable a mano.
        escribirAlCentro('Copia este link:', url, function () {});
      });
  });

  // ── Eventos → Inscritos: motivo del 🚫, WhatsApp uno por uno y masivo ────
  // El motivo va en un campo oculto porque el CRM anterior lo pedía con un prompt() después
  // de confirmar; se conserva ese flujo para no cambiarle el hábito a quien ya lo usaba.
  document.addEventListener('submit', function (e) {
    if (e.defaultPrevented) return;
    var form = e.target.closest && e.target.closest('[data-prompt-motivo]');
    if (!form) return;
    if (form.__conMotivo) { form.__conMotivo = false; return; }
    e.preventDefault();
    var sub = e.submitter;
    escribirAlCentro('Motivo (opcional) — ej. "conducta indebida en cámara durante el webinar":', '', function (motivo) {
      if (motivo === null) return;
      var campo = form.querySelector('input[name="motivo"]');
      if (campo) campo.value = motivo;
      form.__conMotivo = true;
      form.__confirmado = true; // ya se aceptó el data-confirm: no volver a preguntarlo
      form.requestSubmit(sub && sub.form === form ? sub : undefined);
    });
  });

  function marcarContactado(url) {
    return fetch(url, {
      method: 'POST',
      headers: { 'x-csrf-token': cookie('x-csrf-token') },
    }).catch(function () {});
  }

  // Mandarle WhatsApp a mano cuenta como "ya lo contacté": se marca solo, sin obligar a
  // también tildar la casilla aparte.
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('[data-wsp-inscrito]');
    if (!link) return;
    var url = link.getAttribute('data-marcar');
    if (url) marcarContactado(url);
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-wsp-masivo]');
    if (!btn) return;
    var pendientes = [].slice
      .call(document.querySelectorAll('[data-wsp-inscrito]'))
      .filter(function (a) {
        var fila = a.closest('tr');
        var chk = fila && fila.querySelector('input[name="contactadoWsp"]');
        return !chk || !chk.checked;
      });
    if (!pendientes.length) { toast('✅ No hay pendientes de contactar por WhatsApp'); return; }
    preguntarAlCentro('¿Abrir WhatsApp para ' + pendientes.length + ' persona(s) que aún no están marcadas como contactadas? Se abren una por una — hay que darle Enviar en cada una.', function (ok) {
      if (!ok) return;
      elegirWhatsApp(function (modo) {
        btn.disabled = true;
        // Espaciadas 500ms para que el navegador no las bloquee como spam de ventanas.
        pendientes.forEach(function (a, idx) {
          setTimeout(function () {
            abrirWhatsApp(a.href, modo);
            var url = a.getAttribute('data-marcar');
            var ultimo = idx === pendientes.length - 1;
            var p = url ? marcarContactado(url) : Promise.resolve();
            if (ultimo) p.then(function () { window.location.reload(); });
          }, idx * 500);
        });
      });
    });
  });

  // ── Dashboard: descartar el banner de licencias por vencer (por hoy) ─────
  var ALERTAS_DESCARTADAS_KEY = 'ds_hd_alertas_vencimiento_descartadas';
  function hoyISO() {
    return new Date().toISOString().slice(0, 10);
  }
  function aplicarDescarteBanner(banner) {
    var firma = banner.getAttribute('data-firma-alertas') || '';
    var guardado;
    try { guardado = JSON.parse(localStorage.getItem(ALERTAS_DESCARTADAS_KEY) || 'null'); } catch (e) { void e; guardado = null; }
    if (guardado && guardado.fecha === hoyISO() && guardado.firma === firma) banner.hidden = true;
  }
  document.querySelectorAll('#banner-licencias[data-firma-alertas]').forEach(aplicarDescarteBanner);
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-descartar-banner]');
    if (!btn) return;
    var banner = document.querySelector(btn.getAttribute('data-descartar-banner'));
    if (!banner) return;
    try {
      localStorage.setItem(ALERTAS_DESCARTADAS_KEY, JSON.stringify({ fecha: hoyISO(), firma: banner.getAttribute('data-firma-alertas') || '' }));
    } catch (e) { void e; }
    banner.hidden = true;
  });

  // ── KB: copiar el documento (los documentos son de solo lectura: se copian, no se editan) ──
  document.addEventListener('click', function (e) {
    var copiar = e.target.closest('[data-kb-copiar]');
    if (!copiar) return;
    var fuente = (copiar.closest('.kb-article') || document).querySelector('[data-kb-markdown]');
    if (!fuente) return;
    navigator.clipboard.writeText(fuente.value).then(function () {
      var original = copiar.textContent;
      copiar.textContent = '✅ Copiado';
      setTimeout(function () { copiar.textContent = original; }, 1500);
    }, function () { avisarAlCentro('No se pudo copiar al portapapeles.'); });
  });

  // ── Favoritas: alternar sin recargar la página ────────────────────────────
  // Se intercepta el CLIC del botón, no el "submit" del formulario. Enganchados al submit,
  // htmx llegaba a mandar también su propia petición del formulario boosteado y volvía a
  // pintar la página con el estado anterior — la estrella se revertía sola y solo se veía el
  // cambio al salir y volver a entrar. El formulario además lleva hx-boost="false" escrito en
  // la plantilla, para no depender de en qué orden corran htmx y este archivo.
  document.addEventListener('click', function (ev) {
    var boton = ev.target.closest && ev.target.closest('button[form^="fav-"]');
    if (!boton || !window.fetch) return;
    var form = document.getElementById(boton.getAttribute('form'));
    if (!form) return;
    // Sin submit no hay navegación ni petición de htmx que compita con la nuestra.
    ev.preventDefault();
    var input = form.querySelector('input[name="favorita"]');
    var marcar = input.value === 'true';
    // La fila se reacomoda en el momento con el mismo criterio del servidor (favoritas
    // arriba; dentro de cada grupo, el orden original que viene en data-orden). Así marcar
    // una empresa la sube al instante, sin recargar toda la lista ni perder el scroll.
    var fila = boton.closest('tr');
    var cuerpo = fila && fila.parentNode;
    var reordenar = function () {
      if (!cuerpo || !fila.hasAttribute('data-orden')) return;
      var filas = [].slice.call(cuerpo.rows).filter(function (f) { return f.hasAttribute('data-orden'); });
      filas
        .sort(function (a, b) {
          var favA = a.getAttribute('data-favorita') === 'true' ? 1 : 0;
          var favB = b.getAttribute('data-favorita') === 'true' ? 1 : 0;
          if (favA !== favB) return favB - favA;
          return Number(a.getAttribute('data-orden')) - Number(b.getAttribute('data-orden'));
        })
        .forEach(function (f) { cuerpo.appendChild(f); });
    };
    var pintar = function (on) {
      boton.textContent = on ? '⭐' : '☆';
      boton.setAttribute('aria-pressed', on ? 'true' : 'false');
      boton.title = on ? 'Quitar de favoritas' : 'Marcar como favorita';
      input.value = on ? 'false' : 'true';
      if (fila) fila.setAttribute('data-favorita', on ? 'true' : 'false');
      reordenar();
    };
    // El cuerpo se arma ANTES de repintar y se le fija el valor a mano. Armándolo después,
    // se enviaba el valor que `pintar` ya había dejado listo para el clic SIGUIENTE — es
    // decir, el contrario: quitar una favorita mandaba "marcar" y la empresa reaparecía
    // marcada al volver a entrar a la pantalla.
    var datos = new URLSearchParams(new FormData(form));
    datos.set('favorita', marcar ? 'true' : 'false');
    pintar(marcar);
    fetch(form.action, {
      method: 'POST',
      body: datos,
      headers: { 'X-Requested-With': 'fetch' },
      credentials: 'same-origin',
    }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
    }).catch(function () {
      pintar(!marcar);
      avisarAlCentro('No se pudo actualizar la favorita. Intenta de nuevo.');
    });
  });

  // ── Tablas largas: encabezado fijo justo debajo del topbar (--topbar-h real) ─
  function medirTopbar() {
    var topbar = document.querySelector('.topbar');
    if (topbar) document.documentElement.style.setProperty('--topbar-h', topbar.offsetHeight + 'px');
  }

  // ── Tablas: columnas opcionales (ej. ocultar SLA si no se usa), por página ───
  function indiceColumna(tabla, nombre) {
    var ths = tabla.tHead ? tabla.tHead.rows[0].cells : [];
    for (var i = 0; i < ths.length; i++) {
      // Sin la flechita de ordenar (⇅ ▲ ▼), que se agrega dentro del mismo encabezado.
      if (ths[i].textContent.replace(/[⇅▲▼]/g, '').trim().toLowerCase() === nombre.toLowerCase()) return i;
    }
    return -1;
  }
  function aplicarColumna(tabla, idx, visible) {
    if (idx < 0) return;
    Array.prototype.forEach.call(tabla.rows, function (r) {
      if (r.cells[idx]) r.cells[idx].hidden = !visible;
    });
    // Con anchos ajustados a mano la tabla mide la suma de las columnas que se ven.
    if (tabla.style.tableLayout === 'fixed') {
      var th = tabla.tHead.rows[0].cells[idx];
      // Que siempre quepa lo que dice (el SLA salía cortado: «Pr…», «Resue…»).
      if (visible) th.style.width = Math.max(parseInt(th.style.width, 10) || 0, anchoAlContenido(tabla, idx)) + 'px';
      anchoTablaFijo(tabla);
      acomodarTabla(tabla);
    }
  }
  function initColumnasOpcionales() {
    document.querySelectorAll('[data-toggle-columna]').forEach(function (chk) {
      var nombre = chk.getAttribute('data-toggle-columna');
      var tabla = document.querySelector('table.data-table');
      if (!tabla || chk.__enh) return;
      chk.__enh = true;
      // "col2": versión bumpeada a propósito — el default de "mostrar SLA" cambió de
      // mostrado a oculto, así que se invalida cualquier preferencia vieja guardada bajo
      // la clave anterior (quedaba "encendida" para quien ya la había tocado antes).
      var clave = 'ds_hd_col2_' + location.pathname + ':' + nombre;
      var guardado = lee(clave);
      if (guardado !== null) chk.checked = guardado;
      aplicarColumna(tabla, indiceColumna(tabla, nombre), chk.checked);
      chk.addEventListener('change', function () {
        guarda(clave, chk.checked);
        aplicarColumna(tabla, indiceColumna(tabla, nombre), chk.checked);
      });
    });
  }

  // ── Filtros que se recuerdan entre visitas (ej. "incluir cerrados") ──────────
  // El checkbox se marca `data-filtro-recordar="<clave>"`. Si llegas a la página SIN pasar
  // por el formulario (nav lateral, "Tickets" del sidebar, etc. — se detecta por la ausencia
  // del marcador `f=1` que el propio formulario siempre manda), y la última vez lo dejaste
  // marcado, se re-aplica solo con un redirect. Si SÍ vienes de enviar el formulario
  // (`f=1` presente), se respeta tal cual lo mandaste, incluso desmarcado.
  function initFiltrosRecordados() {
    document.querySelectorAll('[data-filtro-recordar]').forEach(function (cb) {
      var clave = 'ds_hd_filtro_' + cb.getAttribute('data-filtro-recordar');
      var url = new URL(location.href);
      if (!url.searchParams.has('f')) {
        var guardado = lee(clave);
        if (guardado === true && !cb.checked) {
          url.searchParams.set(cb.name, cb.value);
          url.searchParams.set('f', '1');
          location.replace(url.toString());
          return;
        }
      }
      cb.addEventListener('change', function () { guarda(clave, cb.checked); });
    });
  }

  // ── Feedback de envío: deshabilita el botón mientras un form normal viaja ──
  // Se registra AL FINAL a propósito: si algún listener anterior (confirm(), o un
  // handler que intercepta el submit para mandar fetch a mano) ya llamó
  // preventDefault(), no hay que tocar el botón aquí — esos casos manejan su
  // propio disabled/enabled porque solo ellos saben cuándo termina la petición.
  document.addEventListener('submit', function (e) {
    if (e.defaultPrevented) return;
    var form = e.target;
    if (!(form instanceof HTMLFormElement) || form.hasAttribute('data-no-loading')) return;
    var btn = e.submitter || form.querySelector('button[type="submit"], input[type="submit"]');
    if (!btn || btn.hasAttribute('data-no-loading')) return;
    btn.classList.add('is-loading');
    // Se deshabilita en el siguiente turno: deshabilitado ya durante el submit, el navegador y
    // htmx dejan fuera su name/value (los avisos llegaban sin `accion` y se iban por correo).
    setTimeout(function () { btn.disabled = true; }, 0);
  });

  /**
   * Todo lo que hay que preparar al pintar una página. Se llama al cargar y también después de
   * cada navegación con hx-boost (htmx reemplaza el <body> sin recargar, así que no hay un
   * DOMContentLoaded nuevo). Cada init es idempotente: volver a llamarlo no duplica nada.
   */
  /**
   * Cascada del menú lateral (Configuración): la flechita despliega o recoge los subapartados.
   * Se recuerda en este navegador; como el <body> se repinta en cada navegación, se reaplica.
   */
  var NAV_CASCADA_KEY = 'navCascadaAbierta';
  function navCascadaAbiertas() {
    try { return JSON.parse(localStorage.getItem(NAV_CASCADA_KEY) || '[]'); } catch { return []; }
  }
  function pintarNavCascada(btn, abierta) {
    btn.setAttribute('aria-expanded', abierta ? 'true' : 'false');
    var sub = document.getElementById(btn.getAttribute('aria-controls'));
    if (sub) sub.hidden = !abierta;
  }
  /** Mueve el menú lateral (que se desplaza por su cuenta) para que se vea el submenú abierto:
   *  Configuración está hasta abajo y sus apartados quedaban fuera de la pantalla. */
  function mostrarSubmenu(btn, alCargar) {
    var sub = document.getElementById(btn.getAttribute('aria-controls'));
    if (!sub || sub.hidden) return;
    var destino = sub.querySelector('[aria-current="page"]') || sub.lastElementChild || sub;
    try { destino.scrollIntoView({ block: 'nearest', behavior: alCargar ? 'auto' : 'smooth' }); } catch { destino.scrollIntoView(false); }
  }
  // Al cambiar de apartado se repinta todo el <body>: el menú se queda recorrido donde estaba.
  var menuRecorrido = 0;
  document.addEventListener('htmx:beforeSwap', function () {
    var menu = document.getElementById('menu-lateral');
    menuRecorrido = menu ? menu.scrollTop : 0;
  });
  function initNavCascada() {
    var abiertas = navCascadaAbiertas();
    document.querySelectorAll('[data-nav-cascada]').forEach(function (btn) {
      var sub = document.getElementById(btn.getAttribute('aria-controls'));
      // Si estás en uno de sus apartados (p. ej. Configuración → Tickets), se abre solo.
      var dentro = !!(sub && sub.querySelector('[aria-current="page"]'));
      var padreActivo = !!(btn.parentElement && btn.parentElement.querySelector(':scope > [aria-current="page"]'));
      pintarNavCascada(btn, dentro || padreActivo || abiertas.indexOf(btn.getAttribute('data-nav-cascada')) !== -1);
    });
    var menu = document.getElementById('menu-lateral');
    if (menu && menuRecorrido) menu.scrollTop = menuRecorrido;
    menuRecorrido = 0;
    // Solo si estás en un subapartado se mueve lo necesario para que se vea.
    document.querySelectorAll('[data-nav-cascada]').forEach(function (btn) {
      var sub = document.getElementById(btn.getAttribute('aria-controls'));
      if (sub && sub.querySelector('[aria-current="page"]')) mostrarSubmenu(btn, true);
    });
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-nav-cascada]');
    if (!btn) return;
    var clave = btn.getAttribute('data-nav-cascada');
    var abierta = btn.getAttribute('aria-expanded') !== 'true';
    pintarNavCascada(btn, abierta);
    var abiertas = navCascadaAbiertas().filter(function (k) { return k !== clave; });
    if (abierta) abiertas.push(clave);
    try { localStorage.setItem(NAV_CASCADA_KEY, JSON.stringify(abiertas)); } catch { /* sin storage: solo esta vez */ }
    if (abierta) mostrarSubmenu(btn);
  });

  /**
   * Secciones desplegables de las fichas (p. ej. la de empresa): cada una recuerda en este
   * navegador si se dejó abierta o cerrada, para todas las empresas. Si la URL apunta a una
   * (#historial) o el servidor la manda abierta por un filtro, se respeta eso.
   */
  var SECCIONES_KEY = 'seccionesFicha';
  function seccionesGuardadas() {
    try { return JSON.parse(localStorage.getItem(SECCIONES_KEY) || '{}') || {}; } catch { return {}; }
  }
  function initSecciones() {
    var guardadas = seccionesGuardadas();
    var hash = location.hash ? location.hash.slice(1) : '';
    document.querySelectorAll('details[data-seccion]').forEach(function (d) {
      if (d.dataset.seccionLista) return;
      d.dataset.seccionLista = '1';
      if (hash && (d.id === hash || d.querySelector('[id="' + hash + '"]'))) { d.open = true; return; }
      if (d.hasAttribute('data-forzar-abierta')) return;
      var k = d.getAttribute('data-seccion');
      if (Object.prototype.hasOwnProperty.call(guardadas, k)) d.open = !!guardadas[k];
    });
  }
  document.addEventListener('click', function (e) {
    var sum = e.target.closest && e.target.closest('details[data-seccion] > summary');
    if (!sum) return;
    var d = sum.parentElement;
    var g = seccionesGuardadas();
    g[d.getAttribute('data-seccion')] = !d.open; // el clic aún no la cambió
    try { localStorage.setItem(SECCIONES_KEY, JSON.stringify(g)); } catch { /* sin storage */ }
  });

  function iniciarPagina() {
    initNavCascada();
    initSecciones();
    updateToggle();
    pintarColapsar();
    initKanban();
    initTablas();
    medirTopbar();
    initColumnasOpcionales();
    initFiltrosRecordados();
    initImprimirAuto();
    initLogoImpresion();
    initCapsLock();
    iniciarCompac();
    iniciarModoWhatsApp();
    revisarBuzonPublico();
    initChat();
    pintarEstadoNotificaciones();
    kbPintarRecordadas();
    initCuentaRegresiva();
    initRsvp();
    initEstiloEvento();
    document.querySelectorAll('[data-form-evento]').forEach(aplicarTipoEvento);
    evTabs();
  }
  // ── «← Volver» en todas las páginas de detalle (a la izquierda del título) ────
  // La pestaña lleva su propio historial de páginas del back-office (sessionStorage). «Volver»
  // regresa a la página anterior que no sea esta misma ni una subpágina suya: contestar un ticket
  // o editarlo y guardar no cuentan como «de dónde vine». Al volver se recorta el historial hasta
  // ese punto, para que el siguiente «Volver» siga hacia atrás y no rebote entre dos páginas.
  // Sale en toda página con dos o más niveles (/app/empresas/abc, /app/versiones/historial…); si
  // ya tenía un «Volver a…» en su cabecera, ese mismo se pasa a la izquierda (no quedan dos).
  var HIST_KEY = 'ds-hd:historial';
  var VOLVIENDO_KEY = 'ds-hd:volviendo';
  var HIST_MAX = 40;
  function leerHistorial() {
    try {
      var h = JSON.parse(sessionStorage.getItem(HIST_KEY) || '[]');
      return Array.isArray(h) ? h : [];
    } catch {
      return [];
    }
  }
  function guardarHistorial(h) {
    try {
      sessionStorage.setItem(HIST_KEY, JSON.stringify(h.slice(-HIST_MAX)));
    } catch {
      /* sin sessionStorage: «Volver» usa la página de arriba (padre) */
    }
  }
  /**
   * ¿`ruta` es la página actual o una de sus subpáginas? Desde un ticket, su «editar» o una
   * respuesta guardada no cuentan como «de dónde vine»; desde «editar», el ticket sí.
   */
  function esMismaOHija(ruta, actual) {
    var r = ruta.split('?')[0];
    var a = actual.split('?')[0];
    return r === a || r.indexOf(a + '/') === 0;
  }
  function destinoVolver(historial, actual) {
    for (var i = historial.length - 1; i >= 0; i--) {
      if (!esMismaOHija(historial[i], actual)) return { url: historial[i], indice: i };
    }
    // Sin historial (se abrió el enlace directo): la página de arriba.
    var partes = location.pathname.split('/');
    return { url: partes.slice(0, partes.length - 1).join('/') || '/app', indice: -1 };
  }
  function prepararVolver() {
    if (location.pathname.indexOf('/app') !== 0) return;
    var actual = location.pathname + location.search;
    var historial = leerHistorial();
    var volviendo = null;
    try {
      volviendo = sessionStorage.getItem(VOLVIENDO_KEY);
      sessionStorage.removeItem(VOLVIENDO_KEY);
    } catch {
      /* nada */
    }
    if (volviendo !== null && historial[Number(volviendo)] === actual) historial = historial.slice(0, Number(volviendo) + 1);
    else if (historial[historial.length - 1] !== actual) historial.push(actual);
    guardarHistorial(historial);

    if (location.pathname.split('/').length < 4) return; // listas principales: sin «Volver»
    var head = document.querySelector('.app-content .page-head');
    var h1 = head && head.querySelector('h1');
    if (!h1) return;
    var boton = head.querySelector('[data-volver]');
    if (!boton) {
      boton = Array.prototype.find.call(head.querySelectorAll('a.btn'), function (a) {
        return /^\s*(←\s*)?volver\b/i.test(a.textContent || '');
      });
      if (!boton) {
        boton = document.createElement('a');
        boton.className = 'btn btn--sm btn--ghost';
      }
      boton.setAttribute('data-volver', '');
      boton.textContent = '← Volver';
      boton.title = 'Regresa a la página de donde entraste';
    }
    if (!h1.parentElement.classList.contains('page-head__titulo')) {
      var titulo = document.createElement('div');
      titulo.className = 'page-head__titulo';
      h1.parentElement.insertBefore(titulo, h1);
      titulo.appendChild(boton);
      titulo.appendChild(h1);
    }
    var destino = destinoVolver(historial.slice(0, -1), actual);
    boton.setAttribute('href', destino.url);
    boton.setAttribute('data-volver-indice', String(destino.indice));
    // htmx guarda el href del enlace cuando procesa la página: sin esto navegaría al de antes.
    if (window.htmx) window.htmx.process(boton);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-volver]');
    if (!b) return;
    var i = b.getAttribute('data-volver-indice');
    try {
      if (i !== null && i !== '-1') sessionStorage.setItem(VOLVIENDO_KEY, i);
    } catch {
      /* nada */
    }
  });
  document.addEventListener('DOMContentLoaded', prepararVolver);
  document.addEventListener('htmx:afterSettle', function (e) {
    if (e.target === document.body || e.target === document.documentElement) prepararVolver();
  });

  document.addEventListener('DOMContentLoaded', iniciarPagina);
  window.addEventListener('resize', medirTopbar);
  document.addEventListener('htmx:afterSettle', function (e) {
    // Swap del <body> entero (navegación boosted) → preparar toda la página; si solo cambió
    // un trozo (htmx puntual, como la búsqueda global), basta con mejorar ese trozo.
    if (e.target === document.body || e.target === document.documentElement) iniciarPagina();
    else {
      initKanban();
      initTablas(e.target);
    }
  });
  // Errores de red en una navegación boosted: sin esto la página se queda como estaba.
  document.addEventListener('htmx:responseError', function () {
    location.reload();
  });


  // ── 🗒️ Mis notas (tipo Sticky Notes): se guardan solas mientras escribes ──
  var notaPendientes = new Map(); // tarjeta → temporizador del guardado
  function notaPost(url, datos, keepalive) {
    return fetch(url, {
      method: 'POST',
      keepalive: !!keepalive,
      headers: { 'content-type': 'application/json', accept: 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
      body: JSON.stringify(datos || {}),
    }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); });
  }
  function notaCrecer(ta) { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
  function notaEstado(card, txt) { var e = card.querySelector('[data-nota-estado]'); if (e) e.textContent = txt; }
  function notaGuardar(card, keepalive) {
    clearTimeout(notaPendientes.get(card));
    notaPendientes.delete(card);
    var ta = card.querySelector('[data-nota-texto]');
    notaEstado(card, '⏳');
    return notaPost('/app/notas', { id: card.dataset.id, texto: ta.value }, keepalive).then(function (d) {
      if (!d.ok) { notaEstado(card, '⚠️ No se guardó'); return; }
      notaEstado(card, '✓');
      card.querySelector('[data-nota-cuando]').textContent = d.nota.cuando;
      setTimeout(function () { if (!notaPendientes.has(card)) notaEstado(card, ''); }, 1500);
    }).catch(function () { notaEstado(card, '⚠️ Sin conexión'); });
  }
  function notasContar(caja) {
    var n = caja.querySelectorAll('[data-notas-lista] [data-nota]').length;
    caja.querySelector('[data-notas-total]').textContent = '(' + n + ')';
    caja.querySelector('[data-notas-vacio]').hidden = n > 0;
    notasElegidasPintar(caja);
  }
  // ☑ Varias notas a ticket: cuántas van elegidas y el estado de «Seleccionar todas» (solo cuenta
  // las que se ven, por si hay una búsqueda).
  // 👤 Personal: nunca se elige para ticket.
  function notaEsPersonal(card) { return card.classList.contains('nota--personal'); }
  function notasElegidasPintar(caja) {
    var barra = caja.querySelector('[data-notas-elegir]');
    if (!barra) return;
    var todas = Array.prototype.slice.call(caja.querySelectorAll('[data-notas-lista] [data-nota]'));
    var marcada = function (c) { return c.querySelector('[data-nota-elegir]').checked; };
    var visibles = todas.filter(function (c) { return !c.hidden && !notaEsPersonal(c); });
    var n = todas.filter(marcada).length;
    var v = visibles.filter(marcada).length;
    barra.hidden = !todas.length;
    var b = barra.querySelector('[data-notas-a-ticket]');
    b.disabled = !n;
    b.textContent = '🎫 Pasar a ticket (' + n + ')';
    var t = barra.querySelector('[data-notas-elegir-todas]');
    t.checked = v > 0 && v === visibles.length;
    t.indeterminate = v > 0 && v < visibles.length;
  }
  document.addEventListener('change', function (e) {
    var c = e.target.closest && e.target.closest('[data-nota-elegir], [data-notas-elegir-todas]');
    if (!c) return;
    var caja = c.closest('[data-notas]');
    if (c.hasAttribute('data-notas-elegir-todas')) {
      caja.querySelectorAll('[data-notas-lista] [data-nota]').forEach(function (n) {
        if (!n.hidden && !notaEsPersonal(n)) n.querySelector('[data-nota-elegir]').checked = c.checked;
      });
    }
    notasElegidasPintar(caja);
  });
  document.addEventListener('click', async function (e) {
    var b = e.target.closest && e.target.closest('[data-notas-a-ticket]');
    if (!b) return;
    var caja = b.closest('[data-notas]');
    var elegidas = Array.prototype.filter.call(caja.querySelectorAll('[data-notas-lista] [data-nota]'), function (c) {
      return !notaEsPersonal(c) && c.querySelector('[data-nota-elegir]').checked && c.querySelector('[data-nota-texto]').value.trim();
    });
    if (!elegidas.length) { avisarAlCentro('Las notas elegidas están vacías.'); return; }
    if (elegidas.length > 100) { avisarAlCentro('Elige máximo 100 notas a la vez.'); return; }
    b.disabled = true;
    // Lo último que se escribió se guarda antes: el servidor lee las notas ya guardadas.
    await Promise.all(elegidas.filter(function (c) { return notaPendientes.has(c); }).map(function (c) { return notaGuardar(c); }));
    var f = caja.querySelector('[data-nota-ticket-form]');
    // Con una sola va su texto, igual que el 🎫 Ticket de la nota.
    f.querySelector('[name="texto"]').value = elegidas.length === 1 ? elegidas[0].querySelector('[data-nota-texto]').value.trim() : '';
    f.querySelector('[name="notaId"]').value = elegidas.map(function (c) { return c.dataset.id; }).join(',');
    f.submit();
  });
  // Al regresar con «atrás» el navegador puede traer la página tal como se dejó.
  window.addEventListener('pageshow', function () { document.querySelectorAll('[data-notas]').forEach(notasElegidasPintar); });
  function notasIniciar() {
    document.querySelectorAll('[data-notas-lista] [data-nota-texto]').forEach(notaCrecer);
  }
  document.addEventListener('DOMContentLoaded', notasIniciar);
  document.addEventListener('htmx:afterSettle', notasIniciar);
  document.addEventListener('input', function (e) {
    var ta = e.target.closest && e.target.closest('[data-nota-texto]');
    if (ta) {
      var card = ta.closest('[data-nota]');
      notaCrecer(ta);
      notaEstado(card, '✏️');
      clearTimeout(notaPendientes.get(card));
      notaPendientes.set(card, setTimeout(function () { notaGuardar(card); }, 1200));
      return;
    }
    var q = e.target.closest && e.target.closest('[data-notas-buscar]');
    if (q) {
      var t = q.value.trim().toLowerCase();
      q.closest('[data-notas]').querySelectorAll('[data-notas-lista] [data-nota]').forEach(function (c) {
        c.hidden = !!t && c.querySelector('[data-nota-texto]').value.toLowerCase().indexOf(t) < 0;
      });
      notasElegidasPintar(q.closest('[data-notas]'));
    }
  });
  // Las notas de una sección plegada («Ya convertidas en ticket») se ajustan al abrirla.
  document.addEventListener('toggle', function (e) {
    if (e.target.open && e.target.querySelectorAll) e.target.querySelectorAll('[data-nota-texto]').forEach(notaCrecer);
  }, true);

  // ── 🗒️ Nota rápida (Alt+N o 🗒️ de arriba): una nota sin salir de la pantalla ──
  function notaRapidaAbrir() {
    var dlg = document.querySelector('[data-nota-rapida]');
    if (!dlg || dlg.open) return;
    dlg.showModal();
    var ta = dlg.querySelector('textarea');
    ta.focus();
  }
  async function notaRapidaGuardar() {
    var dlg = document.querySelector('[data-nota-rapida]');
    var ta = dlg && dlg.querySelector('textarea');
    if (!ta) return;
    var texto = ta.value.trim();
    if (!texto) { dlg.close(); return; }
    var btn = dlg.querySelector('[data-nota-rapida-guardar]');
    btn.disabled = true;
    var d = await notaPost('/app/notas', { texto: texto }).catch(function () { return { ok: false, detalle: 'Sin conexión' }; });
    btn.disabled = false;
    if (!d.ok) { toast('⚠️ ' + (d.detalle || 'No se guardó la nota'), 'error'); return; }
    ta.value = '';
    dlg.close();
    toast('🗒️ Nota guardada en Mis notas', 'ok');
  }
  document.addEventListener('keydown', function (e) {
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'n' || e.key === 'N' || e.code === 'KeyN')) {
      if (!document.querySelector('[data-nota-rapida]')) return;
      e.preventDefault();
      notaRapidaAbrir();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && e.target.closest && e.target.closest('[data-nota-rapida]')) {
      e.preventDefault();
      notaRapidaGuardar();
    }
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-nota-rapida-abrir]')) { notaRapidaAbrir(); return; }
    if (e.target.closest && e.target.closest('[data-nota-rapida-guardar]')) notaRapidaGuardar();
  });

  // ── 🗒️ Mis notas en el Dashboard: «▴ Esconder» lo deja como una sola línea (se recuerda hasta que
  // se vuelva a abrir con «▾ Mostrar notas»); 🎫 pasa la nota a ⚡ Captura rápida.
  function notasDashPintar(caja, recogido) {
    caja.classList.toggle('notas-dash--recogido', recogido);
    var b = caja.querySelector('[data-notas-dash-recoger]');
    if (!b) return;
    b.textContent = recogido ? '▾ Mostrar notas' : '▴ Esconder';
    b.title = recogido ? 'Volver a mostrar tus notas aquí' : 'Dejar el recuadro como una sola línea (lo regresas con «▾ Mostrar notas»)';
    b.setAttribute('aria-expanded', String(!recogido));
  }
  function notasDashIniciar() {
    var caja = document.querySelector('[data-notas-dash]');
    if (!caja) return;
    var recogido = false;
    try {
      localStorage.removeItem('notasDashOculto'); // el viejo «✕ Hoy no» ya no existe
      recogido = localStorage.getItem('notasDashRecogido') === '1';
    } catch { /* sin storage */ }
    notasDashPintar(caja, recogido);
  }
  document.addEventListener('DOMContentLoaded', notasDashIniciar);
  document.addEventListener('htmx:afterSettle', notasDashIniciar);
  // ── 🗒️ Recuadro de Mis notas del Dashboard: un clic en cualquier parte abre Mis notas (sobre una
  // nota, abre esa nota). Los botones (＋ Nota, 🎫 Ticket, ▴ Esconder) y los enlaces siguen igual.
  document.addEventListener('click', function (e) {
    var caja = e.target.closest && e.target.closest('[data-notas-dash]');
    if (!caja || e.defaultPrevented || e.button !== 0) return;
    if (e.target.closest('a, button, input, textarea, select, label, summary, form')) return;
    if (String(window.getSelection && window.getSelection()) !== '') return; // estaba seleccionando texto
    var mini = e.target.closest('.notas-dash__mini');
    var destino = (mini && mini.querySelector('a.notas-dash__abrir')) || caja.querySelector('a[href="/app/notas"]');
    if (destino) destino.click(); // como clic al enlace: lo lleva hx-boost (y Ctrl+clic no aplica aquí)
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-notas-dash-recoger], [data-notas-dash-ticket]');
    if (!t) return;
    var caja = t.closest('[data-notas-dash]');
    if (t.hasAttribute('data-notas-dash-recoger')) {
      var recoger = !caja.classList.contains('notas-dash--recogido');
      try { localStorage.setItem('notasDashRecogido', recoger ? '1' : '0'); } catch { /* sin storage */ }
      notasDashPintar(caja, recoger);
      return;
    }
    var f = caja.querySelector('[data-notas-dash-form]');
    f.querySelector('[name="texto"]').value = t.getAttribute('data-texto') || '';
    f.querySelector('[name="notaId"]').value = t.getAttribute('data-id') || '';
    f.submit();
  });

  // La descarga del conector no cambia de página: al rato se recarga para mostrar su estado.
  document.addEventListener('submit', function (e) {
    if (e.defaultPrevented || !e.target.closest || !e.target.closest('[data-sticky-descargar]')) return;
    toast('⬇️ Descargando el conector… luego dale doble clic en tu carpeta Descargas', 'ok');
    setTimeout(function () { location.reload(); }, 3000);
  });
  // ── 🟨 Traer notas de Sticky Notes: importar los archivos notes.sdk_*.db y «Traer desde» ──
  function archivoABase64(file) {
    return file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf), partes = [];
      for (var i = 0; i < bytes.length; i += 0x8000) partes.push(String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)));
      return btoa(partes.join(''));
    });
  }
  document.addEventListener('click', async function (e) {
    var btn = e.target.closest && e.target.closest('[data-sticky-importar]');
    if (!btn) return;
    var caja = btn.closest('[data-sticky-manual]');
    var input = caja.querySelector('[data-sticky-archivo]');
    var res = caja.querySelector('[data-sticky-resultado]');
    var files = Array.from(input.files || []);
    if (!files.length) { input.click(); return; }
    btn.disabled = true;
    res.hidden = false;
    res.textContent = '⏳ Leyendo ' + files.length + ' archivo' + (files.length === 1 ? '' : 's') + '…';
    try {
      var archivos = await Promise.all(files.map(function (f) {
        return archivoABase64(f).then(function (b) { return { nombre: f.name, base64: b }; });
      }));
      var d = await notaPost('/app/notas/sticky/importar', { archivos: archivos });
      if (!d.ok) { res.textContent = '⚠️ ' + (d.detalle || 'No se pudieron leer las notas'); return; }
      res.textContent = '✅ Listo: ' + d.texto + '.' + (d.resumen.nuevas + d.resumen.actualizadas + d.resumen.aPapelera ? ' Recargando…' : '');
      if (d.resumen.nuevas + d.resumen.actualizadas + d.resumen.aPapelera) setTimeout(function () { location.reload(); }, 1200);
    } catch (err) {
      res.textContent = '⚠️ No se pudieron leer los archivos (' + (err && err.message || err) + ')';
    } finally {
      btn.disabled = false;
    }
  });
  document.addEventListener('change', async function (e) {
    var inp = e.target.closest && e.target.closest('[data-sticky-desde]');
    if (!inp) return;
    var d = await notaPost('/app/notas/sticky/desde', { desde: inp.value }).catch(function () { return { ok: false }; });
    toast(d.ok ? (inp.value ? '📅 Se traerán notas cambiadas desde ' + inp.value : '📅 Se traerán todas las notas') : '⚠️ ' + (d.detalle || 'No se guardó'), d.ok ? 'ok' : 'error');
  });

  // ── 🔄 Traer de Sticky: abre el enlace dattasoft-notas:// (lo registra el conector en la PC) y
  // espera a que el conector mande las notas; cuando llegan, recarga la página.
  function stickyHora(iso) {
    try { return new Date(iso).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', dateStyle: 'short', timeStyle: 'short' }); } catch { return iso; }
  }
  var STICKY_SEGUNDOS = 90; // subir la base de Sticky Notes puede tardar
  async function stickyTraerAhora(b) {
    var antes = b.getAttribute('data-ultima') || '';
    var texto = b.getAttribute('data-texto') || b.textContent;
    b.setAttribute('data-texto', texto);
    b.disabled = true;
    b.classList.add('sticky-ahora--esperando');
    b.innerHTML = '<span class="sticky-ahora__barra"></span><span class="sticky-ahora__texto"></span>';
    var barra = b.querySelector('.sticky-ahora__barra');
    var letrero = b.querySelector('.sticky-ahora__texto');
    var inicio = Date.now();
    function pintar() {
      var seg = Math.min(STICKY_SEGUNDOS, (Date.now() - inicio) / 1000);
      barra.style.width = (seg / STICKY_SEGUNDOS * 100) + '%';
      letrero.textContent = '⏳ Esperando a tu PC… ' + Math.floor(seg) + ' s';
    }
    pintar();
    var reloj = setInterval(pintar, 250);
    function terminar() {
      clearInterval(reloj);
      b.classList.remove('sticky-ahora--esperando');
      b.disabled = false;
      b.textContent = texto;
    }
    // Se abre directo en la ventana (no en un marco invisible: Brave y Chrome bloquean sin avisar los
    // enlaces a programas desde marcos). Como lo atiende un programa de la PC, la página no se va.
    window.location.href = 'dattasoft-notas://traer-ahora';
    var d = null;
    while (Date.now() - inicio < STICKY_SEGUNDOS * 1000) {
      await new Promise(function (r) { setTimeout(r, 2000); });
      d = await fetch('/app/notas/sticky/estado', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return null; }) || d;
      if (d && d.ultimaSync && d.ultimaSync !== antes) {
        b.setAttribute('data-ultima', d.ultimaSync);
        var resumen = String(d.resumen || '');
        if (resumen.indexOf('⚠️') === 0) {
          terminar();
          avisarAlCentro('❌ Tu PC contestó, pero no se pudieron traer las notas:\n\n' + resumen.replace(/^⚠️\s*/, '') + '\n\nSi no sabes qué hacer, mándale foto de este aviso a soporte.');
          return;
        }
        // Éxito: se recarga para enseñar las notas y el aviso sale ya con la página nueva.
        clearInterval(reloj);
        barra.style.width = '100%';
        letrero.textContent = '✅ ¡Listo!';
        try { sessionStorage.setItem('stickyAviso', '✅ Listo: llegaron tus notas de Sticky Notes.\n\n' + (resumen || 'Sin cambios.')); } catch { /* sin sessionStorage: solo recarga */ }
        setTimeout(function () { location.reload(); }, 600);
        return;
      }
    }
    terminar();
    var ultima = d && d.ultimaSync ? 'La última vez que tu PC mandó notas fue el ' + stickyHora(d.ultimaSync) + (d.resumen ? ' (' + d.resumen + ').' : '.') : 'Tu PC todavía no ha mandado notas.';
    preguntarAlCentro('❌ No llegó nada de tu PC en ' + STICKY_SEGUNDOS + ' segundos.\n\n' + ultima + '\n\n' +
      'Revisa que: el navegador no se haya quedado preguntando «¿Abrir?» (dale «Abrir» y marca «Permitir siempre»), la PC tenga internet, y que el conector sea el más nuevo (si no, en «Traer mis notas de Sticky Notes» dale «Volver a descargar» y ejecútalo otra vez).\n\n' +
      'Si sigue sin llegar, en tu PC abre la bitácora: tecla Windows + R, escribe  notepad %LOCALAPPDATA%\\DattasoftNotas\\conector.log  y dale Enter.\n\n¿Lo intento otra vez?', function (ok) {
      if (ok) stickyTraerAhora(b);
    });
  }
  // Tras recargar por un «Traer de Sticky» exitoso, se avisa el resultado.
  (function () {
    var aviso = null;
    try { aviso = sessionStorage.getItem('stickyAviso'); sessionStorage.removeItem('stickyAviso'); } catch { /* nada */ }
    if (aviso) setTimeout(function () { avisarAlCentro(aviso); }, 300);
  })();
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sticky-ahora]');
    if (b && !b.disabled) stickyTraerAhora(b);
  });

  // ── 🖼 Imágenes en las notas: pegar (Ctrl+V), arrastrar o elegir. Se comprimen como en los tickets.
  function notaComprimir(file) {
    return new Promise(function (ok, mal) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var escala = Math.min(1, 1600 / Math.max(img.width, img.height));
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * escala);
          c.height = Math.round(img.height * escala);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var d = c.toDataURL('image/jpeg', 0.82);
          ok(d.slice(d.indexOf(',') + 1));
        };
        img.onerror = function () { mal(new Error('No se pudo leer la imagen')); };
        img.src = String(reader.result || '');
      };
      reader.onerror = function () { mal(new Error('No se pudo leer la imagen')); };
      reader.readAsDataURL(file);
    });
  }
  async function notaSubirImagenes(card, files) {
    var imgs = Array.prototype.filter.call(files || [], function (f) { return /^image\//.test(f.type); });
    if (!imgs.length || !card.dataset.id) return;
    for (var i = 0; i < imgs.length; i++) {
      notaEstado(card, '⏳ Subiendo imagen…');
      try {
        var b64 = await notaComprimir(imgs[i]);
        var nombre = (imgs[i].name || 'captura').replace(/\.[^.]+$/, '') + '.jpg';
        var d = await notaPost('/app/notas/' + encodeURIComponent(card.dataset.id) + '/imagenes', { nombre: nombre, contentType: 'image/jpeg', base64: b64 });
        if (!d.ok) { notaEstado(card, '⚠️ ' + (d.detalle || 'No se subió')); return; }
        var s = document.createElement('span');
        s.className = 'nota__img';
        s.setAttribute('data-nota-img', d.imagen.id);
        s.innerHTML = '<a target="_blank" rel="noopener"><img class="adjunto-thumb" alt="" /></a>' +
          '<button type="button" class="nota__img-quitar" data-nota-img-quitar title="Quitar imagen" aria-label="Quitar imagen">✕</button>';
        s.querySelector('a').href = d.imagen.url;
        s.querySelector('img').src = d.imagen.url;
        card.querySelector('[data-nota-imgs]').appendChild(s);
        notaEstado(card, '✓');
      } catch (err) {
        notaEstado(card, '⚠️ ' + (err && err.message ? err.message : 'No se subió'));
        return;
      }
    }
  }
  document.addEventListener('paste', function (e) {
    var card = e.target.closest && e.target.closest('[data-notas] [data-nota]');
    var files = e.clipboardData && e.clipboardData.files;
    if (!card || !files || !files.length) return;
    e.preventDefault();
    notaSubirImagenes(card, files);
  });
  document.addEventListener('dragover', function (e) {
    if (e.target.closest && e.target.closest('[data-notas] [data-nota]')) e.preventDefault();
  });
  document.addEventListener('drop', function (e) {
    var card = e.target.closest && e.target.closest('[data-notas] [data-nota]');
    if (!card || !e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault();
    notaSubirImagenes(card, e.dataTransfer.files);
  });
  document.addEventListener('change', function (e) {
    var inp = e.target.closest && e.target.closest('[data-nota-img-file]');
    if (!inp) return;
    notaSubirImagenes(inp.closest('[data-nota]'), inp.files).then(function () { inp.value = ''; });
  });
  document.addEventListener('click', async function (e) {
    var b = e.target.closest && e.target.closest('[data-nota-img-quitar]');
    if (!b) return;
    e.preventDefault();
    if (!(await confirmarAlCentro('¿Quitar esta imagen de la nota?'))) return;
    var s = b.closest('[data-nota-img]');
    var card = b.closest('[data-nota]');
    var d = await notaPost('/app/notas/' + encodeURIComponent(card.dataset.id) + '/imagenes/' + encodeURIComponent(s.getAttribute('data-nota-img')) + '/eliminar').catch(function () { return { ok: false }; });
    if (d.ok) s.remove(); else notaEstado(card, '⚠️ No se quitó');
  });

  // 👤 Personal: no se pasa a ticket; si estaba ☑ elegida, se desmarca.
  document.addEventListener('change', async function (e) {
    var ck = e.target.closest && e.target.closest('[data-nota-personal]');
    if (!ck) return;
    var card = ck.closest('[data-nota]');
    var personal = ck.checked;
    ck.disabled = true;
    var r = await notaPost('/app/notas', { id: card.dataset.id, personal: personal }).catch(function () { return { ok: false }; });
    ck.disabled = false;
    if (!r.ok) { ck.checked = !personal; notaEstado(card, '⚠️ No se guardó'); return; }
    card.classList.toggle('nota--personal', personal);
    if (personal) card.querySelector('[data-nota-elegir]').checked = false;
    notasElegidasPintar(card.closest('[data-notas]'));
    toast(personal ? '👤 Nota personal: no se pasará a ticket' : '🎫 La nota ya se puede pasar a ticket', 'ok');
  });

  // ⏰ Recordatorio: se guarda al elegir el día (vacío = quitarlo).
  document.addEventListener('change', function (e) {
    var inp = e.target.closest && e.target.closest('[data-nota-recordar]');
    if (!inp) return;
    var card = inp.closest('[data-nota]');
    notaPost('/app/notas', { id: card.dataset.id, recordarEn: inp.value || '' }).then(function (d) {
      if (!d.ok) { notaEstado(card, '⚠️ ' + (d.detalle || 'No se guardó')); return; }
      var r = d.nota.recordatorio;
      var aviso = card.querySelector('[data-nota-aviso]');
      aviso.hidden = !r;
      card.querySelector('[data-nota-aviso-texto]').textContent = r ? r.texto : '';
      card.classList.remove('nota--recordar-hoy', 'nota--recordar-vencido', 'nota--recordar-futuro');
      if (r) card.classList.add('nota--recordar-' + r.estado);
      notaEstado(card, '✓');
    }).catch(function () { notaEstado(card, '⚠️ Sin conexión'); });
  });
  document.addEventListener('focusout', function (e) {
    var ta = e.target.closest && e.target.closest('[data-nota-texto]');
    if (ta) { var card = ta.closest('[data-nota]'); if (notaPendientes.has(card)) notaGuardar(card); }
  });
  // Al salir de la página (o cambiar de sección con hx-boost) no se pierde lo último escrito.
  function notasVaciarPendientes() { Array.from(notaPendientes.keys()).forEach(function (c) { notaGuardar(c, true); }); }
  window.addEventListener('pagehide', notasVaciarPendientes);
  document.addEventListener('htmx:beforeRequest', notasVaciarPendientes);
  document.addEventListener('click', async function (e) {
    var t = e.target.closest && e.target.closest('[data-nota-nueva], [data-nota-color], [data-nota-borrar], [data-nota-ticket], [data-nota-fijar], [data-nota-ver], [data-nota-ocultar], [data-nota-deshacer], [data-nota-restaurar], [data-nota-borrar-definitivo], [data-notas-vaciar]');
    if (!t) return;
    var caja = t.closest('[data-notas]');
    if (!caja) return;
    if (t.hasAttribute('data-nota-nueva')) {
      t.disabled = true;
      var d = await notaPost('/app/notas', { texto: '' }).catch(function () { return { ok: false }; });
      t.disabled = false;
      if (!d.ok) { avisarAlCentro(d.detalle || 'No se pudo crear la nota.'); return; }
      var card = caja.querySelector('[data-nota-plantilla]').content.firstElementChild.cloneNode(true);
      card.dataset.id = d.nota.id;
      card.querySelector('[data-nota-cuando]').textContent = d.nota.cuando;
      caja.querySelector('[data-notas-lista]').prepend(card);
      notasContar(caja);
      card.querySelector('[data-nota-texto]').focus();
      return;
    }
    var card2 = t.closest('[data-nota]');
    if (t.hasAttribute('data-nota-color')) {
      var color = t.getAttribute('data-nota-color');
      var antes = card2.dataset.color;
      card2.classList.remove('nota--' + antes);
      card2.classList.add('nota--' + color);
      card2.dataset.color = color;
      var r = await notaPost('/app/notas', { id: card2.dataset.id, color: color }).catch(function () { return { ok: false }; });
      if (!r.ok) notaEstado(card2, '⚠️ No se guardó el color');
      return;
    }
    // Restaurar / borrar para siempre: desde la 🗑️ Papelera (recarga para reacomodar todo).
    var borrada = t.closest('[data-nota-borrada]');
    if (borrada && t.hasAttribute('data-nota-restaurar')) {
      var rr = await notaPost('/app/notas/' + encodeURIComponent(borrada.dataset.id) + '/restaurar').catch(function () { return { ok: false }; });
      if (!rr.ok) { avisarAlCentro(rr.detalle || 'No se pudo restaurar.'); return; }
      location.reload();
      return;
    }
    if (borrada && t.hasAttribute('data-nota-borrar-definitivo')) {
      preguntarAlCentro('¿Borrar esta nota para siempre? Ya no se podrá recuperar.', async function (ok) {
        if (!ok) return;
        await notaPost('/app/notas/' + encodeURIComponent(borrada.dataset.id) + '/borrar-definitivo');
        location.reload();
      });
      return;
    }
    if (t.hasAttribute('data-notas-vaciar')) {
      var nPap = caja.querySelectorAll('[data-nota-borrada]').length;
      preguntarAlCentro('¿Vaciar la papelera? Se borran para siempre ' + nPap + ' nota' + (nPap === 1 ? '' : 's') + '. No se puede deshacer.', async function (ok) {
        if (!ok) return;
        t.disabled = true;
        var rv = await notaPost('/app/notas/papelera/vaciar').catch(function () { return { ok: false }; });
        if (!rv.ok) { t.disabled = false; avisarAlCentro(rv.detalle || 'No se pudo vaciar la papelera.'); return; }
        location.reload();
      });
      return;
    }
    if (t.hasAttribute('data-nota-deshacer')) {
      var barra = caja.querySelector('[data-notas-deshacer]');
      var ultima = barra && barra._nota;
      if (!ultima) return;
      barra.hidden = true;
      var rd = await notaPost('/app/notas/' + encodeURIComponent(ultima.card.dataset.id) + '/restaurar').catch(function () { return { ok: false }; });
      if (!rd.ok) { avisarAlCentro(rd.detalle || 'No se pudo deshacer.'); return; }
      ultima.lista.insertBefore(ultima.card, ultima.siguiente && ultima.siguiente.parentNode === ultima.lista ? ultima.siguiente : null);
      notasContar(caja);
      return;
    }
    if (!card2) return;
    if (t.hasAttribute('data-nota-ver')) {
      // 🙈 Destapar solo en esta pantalla (al recargar o salir vuelve a salir tapada).
      card2.classList.add('nota--vista');
      var taV = card2.querySelector('[data-nota-texto]');
      notaCrecer(taV);
      taV.focus();
      return;
    }
    if (t.hasAttribute('data-nota-ocultar')) {
      var ocultar = t.getAttribute('aria-pressed') !== 'true';
      var ro = await notaPost('/app/notas', { id: card2.dataset.id, oculta: ocultar }).catch(function () { return { ok: false }; });
      if (!ro.ok) { notaEstado(card2, '⚠️ No se guardó'); return; }
      t.setAttribute('aria-pressed', String(ocultar));
      t.textContent = ocultar ? '👁' : '🙈';
      t.title = ocultar ? 'Dejar de ocultar' : 'Ocultar: la nota sale tapada y no aparece en el Dashboard';
      card2.classList.toggle('nota--oculta', ocultar);
      card2.classList.remove('nota--vista');
      if (!ocultar) notaCrecer(card2.querySelector('[data-nota-texto]'));
      toast(ocultar ? '🙈 Nota oculta: ya no sale en el Dashboard' : '👁 La nota ya se ve', 'ok');
      return;
    }
    if (t.hasAttribute('data-nota-fijar')) {
      var fijar = t.getAttribute('aria-pressed') !== 'true';
      t.setAttribute('aria-pressed', String(fijar));
      card2.classList.toggle('nota--fijada', fijar);
      var rf = await notaPost('/app/notas', { id: card2.dataset.id, fijada: fijar }).catch(function () { return { ok: false }; });
      if (!rf.ok) { notaEstado(card2, '⚠️ No se guardó'); return; }
      if (fijar) card2.parentNode.prepend(card2);
      return;
    }
    if (t.hasAttribute('data-nota-borrar')) {
      clearTimeout(notaPendientes.get(card2));
      notaPendientes.delete(card2);
      var rb = await notaPost('/app/notas/' + encodeURIComponent(card2.dataset.id) + '/eliminar').catch(function () { return { ok: false }; });
      if (!rb.ok) { notaEstado(card2, '⚠️ No se borró'); return; }
      // A la papelera, con unos segundos para ↩ Deshacer.
      var barraD = caja.querySelector('[data-notas-deshacer]');
      barraD._nota = { card: card2, lista: card2.parentNode, siguiente: card2.nextElementSibling };
      card2.remove();
      notasContar(caja);
      barraD.hidden = false;
      clearTimeout(barraD._timer);
      barraD._timer = setTimeout(function () { barraD.hidden = true; }, 8000);
      return;
    }
    if (t.hasAttribute('data-nota-ticket')) {
      var texto = card2.querySelector('[data-nota-texto]').value.trim();
      if (!texto) { avisarAlCentro('La nota está vacía.'); return; }
      if (notaPendientes.has(card2)) await notaGuardar(card2);
      var f = caja.querySelector('[data-nota-ticket-form]');
      f.querySelector('[name="texto"]').value = texto;
      f.querySelector('[name="notaId"]').value = card2.dataset.id;
      f.submit();
    }
  });
  // ── Tickets: «⚡ Captura rápida» — crea los renglones marcados uno por uno (cada petición
  // del Worker tiene un tope de consultas) y deja en cada uno su enlace para ajustarlo. ──
  // ── 🔢 Icono de la pestaña con los tickets abiertos (como el día en el de Google Calendar) ──
  // Lo trae cada página (data-tickets-abiertos) y se vuelve a preguntar cada 3 min aunque la
  // pestaña esté oculta: el servidor lo guarda 2 min, así que cuesta a lo más un conteo.
  var faviconUltimo = null, faviconUrl = '';
  function pintarFavicon(n) {
    if (typeof n !== 'number' || isNaN(n)) return;
    var actual = document.querySelector('link[rel="icon"]');
    // Mismo número y el icono sigue puesto (una navegación pudo regresar el logo): nada que hacer.
    if (n === faviconUltimo && actual && actual.href === faviconUrl) return;
    faviconUltimo = n;
    var c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    var g = c.getContext('2d');
    if (!g) return;
    g.fillStyle = '#2563eb';
    g.beginPath();
    if (g.roundRect) g.roundRect(0, 0, 64, 64, 14); else g.rect(0, 0, 64, 64);
    g.fill();
    var txt = n > 99 ? '99+' : String(n);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 ' + (txt.length >= 3 ? 30 : txt.length === 2 ? 40 : 48) + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    g.fillText(txt, 32, 35);
    var link = document.querySelector('link[rel="icon"]');
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
    link.type = 'image/png';
    faviconUrl = c.toDataURL('image/png');
    link.href = faviconUrl;
  }
  function faviconDePagina() {
    var el = document.querySelector('[data-tickets-abiertos]');
    if (el) pintarFavicon(Number(el.getAttribute('data-tickets-abiertos')));
  }
  function faviconDelServidor() {
    if (!document.querySelector('[data-tickets-abiertos]')) return;
    fetch('/app/tickets/abiertos/contador', { headers: { accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d) pintarFavicon(Number(d.n)); })
      .catch(function () { /* sin red: se reintenta en la siguiente vuelta */ });
  }
  faviconDePagina();
  document.addEventListener('htmx:afterSettle', faviconDePagina);
  setInterval(faviconDelServidor, 3 * 60 * 1000);

  // ── ⋯ Menú de acciones de un renglón (listado de tickets): la lista se pone junto al botón con
  // position: fixed; se cierra al abrir otro, al dar clic fuera, con Esc o al recorrer la página. ──
  // La lista se muda a <body> mientras está abierta: dentro de la tabla la recortaba la celda y la
  // tapaba la columna fija de botones del renglón de abajo. Al cerrarse regresa a su lugar.
  function cerrarMenusAcciones(excepto) {
    document.querySelectorAll('[data-acciones-menu][open]').forEach(function (d) { if (d !== excepto) d.removeAttribute('open'); });
  }
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (!d.matches || !d.matches('[data-acciones-menu]')) return;
    var lista = d.__lista || d.querySelector('.acciones-menu__lista');
    if (!lista) return;
    d.__lista = lista;
    if (!d.open) { d.appendChild(lista); return; }
    cerrarMenusAcciones(d);
    var r = d.querySelector('summary').getBoundingClientRect();
    lista.style.visibility = 'hidden';
    document.body.appendChild(lista);
    var w = lista.offsetWidth, h = lista.offsetHeight;
    var left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8));
    var top = r.bottom + 4 + h > innerHeight - 8 ? Math.max(8, r.top - h - 4) : r.bottom + 4;
    lista.style.left = left + 'px'; lista.style.top = top + 'px'; lista.style.visibility = '';
  }, true);
  document.addEventListener('click', function (e) {
    if (!e.target.closest || e.target.closest('[data-acciones-menu], .acciones-menu__lista')) return;
    cerrarMenusAcciones(null);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarMenusAcciones(null); });
  window.addEventListener('scroll', function () { cerrarMenusAcciones(null); }, true);
  // Antes de que hx-boost cambie de página, la lista abierta regresa a su renglón (no se queda flotando).
  document.addEventListener('htmx:beforeSwap', function () { cerrarMenusAcciones(null); });

  // Empresa escrita a mano: si no está en el catálogo, avisa que el ticket queda «🆕 Sin empresa
  // creada» (se guarda con ese nombre y la empresa se da de alta después desde el ticket).
  document.addEventListener('input', function (e) {
    var inp = e.target;
    if (!inp.matches || !inp.matches('[data-captura] [data-c="empresaNombre"]')) return;
    var aviso = inp.parentNode.querySelector('[data-captura-empresa-aviso]');
    var lista = document.getElementById('captura-empresas');
    var v = inp.value.trim().toLowerCase();
    var existe = !!v && !!lista && Array.prototype.some.call(lista.options, function (o) { return o.value.toLowerCase() === v; });
    // El contacto era de la empresa anterior: se vacía y al crear se pone el de la nueva.
    var fila = inp.closest('[data-captura-fila]');
    ['contactoNombre', 'contactoCorreo'].forEach(function (k) { fila.querySelector('[data-c="' + k + '"]').value = ''; });
    fila.querySelector('[data-captura-contacto]').textContent = existe ? '👤 Se pondrá el contacto principal de esta empresa' : '';
    inp.classList.toggle('captura-falta', !v);
    inp.classList.toggle('captura-nueva', !!v && !existe);
    if (!aviso) return;
    aviso.classList.toggle('es-nueva', !!v && !existe);
    aviso.textContent = !v ? '⚠️ Escribe el nombre aunque no exista' : existe ? '' : '🆕 Sin empresa creada: se guarda con este nombre';
  });

  // ✕ Descartar un renglón / ✕ Cancelar todo: no se crea el ticket y la nota no se toca.
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-captura-descartar], [data-captura-cancelar]');
    if (!b) return;
    var caja = b.closest('[data-captura]');
    var cancelar = caja.querySelector('[data-captura-cancelar]');
    var salir = function () { location.href = cancelar.getAttribute('data-regreso'); };
    var creados = caja.querySelectorAll('[data-captura-fila][data-creado]').length;
    if (b === cancelar) {
      preguntarAlCentro(creados
        ? '¿Salir de la captura?\nLos ' + creados + ' ticket(s) ya creados se quedan; los demás no se crean.'
        : '¿Cancelar todo?\nNo se crea ningún ticket y tus notas de Mis notas no se borran.', function (ok) { if (ok) salir(); },
        creados ? 'Sí, salir' : 'Sí, cancelar todo', 'Seguir revisando');
      return;
    }
    b.closest('[data-captura-fila]').remove();
    var quedan = caja.querySelectorAll('[data-captura-fila]').length;
    if (!quedan) { salir(); return; } // era el último: no queda nada por revisar
    caja.querySelector('[data-captura-total]').textContent = '(' + quedan + ' nota' + (quedan === 1 ? '' : 's') + ')';
    toast('✕ Descartada: no se crea su ticket', 'ok');
  });
  document.addEventListener('click', async function (e) {
    var btn = e.target.closest && e.target.closest('[data-captura-crear]');
    if (!btn) return;
    var caja = btn.closest('[data-captura]');
    var filas = Array.prototype.slice.call(caja.querySelectorAll('[data-captura-fila]')).filter(function (tr) {
      return tr.querySelector('[data-c="incluir"]').checked && !tr.dataset.creado;
    });
    if (!filas.length) { avisarAlCentro('No hay renglones marcados por crear.'); return; }
    if (!(await confirmarAlCentro('¿Crear ' + filas.length + ' ticket(s) EN REVISIÓN?\nNo se manda correo a nadie: lo mandas al aceptar cada uno.'))) return;
    var tipo = (document.querySelector('form[action="/app/tickets/captura"] [name="tipo"]') || {}).value || caja.dataset.tipo || '';
    var avance = caja.querySelector('[data-captura-avance]');
    // Mientras se crean no se puede descartar ni cancelar (el ticket podría ya estar en camino).
    var otros = caja.querySelectorAll('[data-captura-descartar], [data-captura-cancelar]');
    btn.disabled = true;
    otros.forEach(function (o) { o.disabled = true; });
    var bien = 0, mal = 0;
    for (var i = 0; i < filas.length; i++) {
      var tr = filas[i];
      var v = function (k) { var el = tr.querySelector('[data-c="' + k + '"]'); return el ? (el.type === 'checkbox' ? el.checked : el.value) : ''; };
      var res = tr.querySelector('[data-c="resultado"]');
      avance.textContent = '⏳ Creando ' + (i + 1) + ' de ' + filas.length + '…';
      res.textContent = '⏳';
      try {
        var r = await fetch('/app/tickets/captura/crear', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-csrf-token': cookie('x-csrf-token') },
          body: JSON.stringify({
            tipo: tipo, empresaNombre: v('empresaNombre'), asunto: v('asunto'), descripcion: v('descripcion'),
            fecha: v('fecha'), distribuidor: v('distribuidor'), agenteUid: v('agenteUid'), estado: v('estado'),
            contactoNombre: v('contactoNombre'), contactoCorreo: v('contactoCorreo'), solicitadoPor: v('solicitadoPor'), sistema: v('sistema'),
            notaId: tr.dataset.notaId || '',
          }),
        });
        var d = await r.json().catch(function () { return { ok: false, detalle: 'Respuesta inválida' }; });
        if (!d.ok) throw new Error(d.detalle || 'No se pudo crear');
        tr.dataset.creado = '1';
        tr.classList.add('captura-ok');
        tr.querySelector('[data-captura-descartar]').remove();
        tr.querySelectorAll('input, select, textarea').forEach(function (el) { el.disabled = true; });
        res.innerHTML = '';
        var a = document.createElement('a');
        a.href = '/app/tickets/' + d.id; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = '📝 #' + d.numero + ' revisar';
        a.title = 'Abrir para revisar la descripción y aceptarlo (con o sin correo al cliente)';
        res.appendChild(a);
        bien++;
      } catch (err) {
        res.textContent = '❌ ' + err.message;
        mal++;
      }
    }
    avance.textContent = '✅ ' + bien + ' creado(s)' + (mal ? ' · ❌ ' + mal + ' con error (corrígelos y vuelve a dar clic)' : '');
    btn.disabled = false;
    otros.forEach(function (o) { o.disabled = false; });
  });
  document.addEventListener('htmx:sendError', function () {
    avisarAlCentro('Se perdió la conexión. Revisa tu internet e intenta de nuevo.');
  });
})();
