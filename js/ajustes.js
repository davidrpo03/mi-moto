'use strict';
(function () {
  const MM = window.MM, U = MM.U, C = MM.C, ui = MM.ui;
  const $ = ui.$;
  MM.VERSION = '1.0.0';

  MM.screens.ajustes = {
    title: 'Ajustes',
    render(s) {
      const b = s.bike, st = s.settings;
      const name = [b.brand, b.model].filter(Boolean).join(' ') || 'Sin datos';
      let h = ui.title('Ajustes');
      h += `<section>${ui.sh('Moto')}<div class="list">
        <button class="row" data-act="bike-edit"><span class="dot c-blue">${b.photo ? `<img class="av" src="${b.photo}" alt="">` : U.icon('moto')}</span><span><span class="t">${U.esc(name)}</span><br><span class="s">${[b.year, b.cc ? b.cc + ' cc' : '', b.plate].filter(Boolean).map(U.esc).join(' · ') || 'Marca, modelo, año, foto'}</span></span>${U.icon('chev', 'i chev')}</button>
      </div></section>`;
      h += `<section class="sec">${ui.sh('Unidades y moneda')}<div class="card form">
        <div class="fld"><span class="lbl">Distancia</span>${ui.seg('dist', [['km', 'Kilómetros'], ['mi', 'Millas']], st.dist)}</div>
        <div class="fld"><span class="lbl">Combustible</span>${ui.seg('vol', [['gal', 'Galones'], ['l', 'Litros']], st.vol)}</div>
        <label class="fld"><span class="lbl">Moneda</span><span class="inw"><select name="currency" id="cur">${[['COP', 'Peso colombiano (COP)'], ['USD', 'Dólar (USD)'], ['EUR', 'Euro (EUR)'], ['MXN', 'Peso mexicano (MXN)'], ['PEN', 'Sol peruano (PEN)'], ['CLP', 'Peso chileno (CLP)'], ['ARS', 'Peso argentino (ARS)']].map(([v, l]) => `<option value="${v}" ${st.currency === v ? 'selected' : ''}>${l}</option>`).join('')}</select></span><small class="hint">Solo cambia cómo se muestran los valores; no convierte montos.</small></label>
      </div></section>`;
      const plans = s.plans.slice().sort((a, b) => (b.active !== false) - (a.active !== false));
      h += `<section class="sec">${ui.sh('Planes de mantenimiento', 'Activar más', 'plans-pick')}<div class="list">
        ${plans.length ? plans.map(p => `<button class="row" data-act="plan-edit" data-id="${p.id}"><span class="dot ${p.active === false ? 'n' : p.cat || 'c-blue'}">${U.icon(p.icon || 'wrench')}</span><span><span class="t">${U.esc(p.name)}</span><br><span class="s">${p.active === false ? 'Apagado' : [p.everyKm ? 'Cada ' + U.dist(p.everyKm) : '', p.everyMonths ? p.everyMonths + ' meses' : '', p.cost ? U.money(p.cost) : ''].filter(Boolean).join(' · ') || 'Sin configurar'}</span></span>${U.icon('chev', 'i chev')}</button>`).join('') : `<button class="row" data-act="plans-pick"><span class="dot n">${U.icon('plus')}</span><span class="t">Elegir planes</span>${U.icon('chev', 'i chev')}</button>`}
      </div></section>`;
      h += `<section class="sec">${ui.sh('Ahorro y documentos')}<div class="list">
        <button class="row" data-act="go" data-to="fondos"><span class="dot c-violet">${U.icon('piggy')}</span><span><span class="t">Fondos de ahorro</span><br><span class="s">${U.plural(s.funds.length, 'fondo', 'fondos')}</span></span>${U.icon('chev', 'i chev')}</button>
        <button class="row" data-act="go" data-to="docs"><span class="dot c-cyan">${U.icon('doc')}</span><span><span class="t">Documentos</span><br><span class="s">${U.plural(s.docs.length, 'documento', 'documentos')}</span></span>${U.icon('chev', 'i chev')}</button>
      </div></section>`;
      h += `<section class="sec">${ui.sh('Respaldo')}<div class="list">
        <button class="row" data-act="backup"><span class="dot c-blue">${U.icon('share')}</span><span><span class="t">Exportar respaldo</span><br><span class="s">${st.lastBackup ? 'Último: ' + U.fdate(st.lastBackup.slice(0, 10)) : 'Nunca has hecho un respaldo'}</span></span>${U.icon('chev', 'i chev')}</button>
        <label class="row"><span class="dot c-blue">${U.icon('up')}</span><span><span class="t">Restaurar desde archivo</span><br><span class="s">Agrega los datos de un respaldo sin borrar nada</span></span>${U.icon('chev', 'i chev')}<input type="file" accept="application/json,.json,text/plain" id="impFile" class="sr"></label>
        <button class="row" data-act="import-paste"><span class="dot c-violet">${U.icon('paste')}</span><span><span class="t">Importar datos</span><br><span class="s">Pega el texto JSON de tus datos iniciales</span></span>${U.icon('chev', 'i chev')}</button>
        <button class="row" data-act="csv"><span class="dot c-cyan">${U.icon('down')}</span><span><span class="t">Exportar historial (CSV)</span><br><span class="s">Para abrir en Excel o Google Sheets</span></span>${U.icon('chev', 'i chev')}</button>
      </div>
      <div class="list sec1"><div class="row tg">${ui.toggle('backupReminder', 'Recordarme el respaldo los domingos', st.backupReminder)}</div></div></section>`;
      h += `<section class="sec">${ui.sh('Compartir')}<div class="list">
        <button class="row" data-act="share-app"><span class="dot c-pink">${U.icon('share')}</span><span><span class="t">Compartir la app con un amigo</span><br><span class="s">Cada quien configura su propia moto; tus datos no se comparten</span></span>${U.icon('chev', 'i chev')}</button>
      </div></section>`;
      h += `<section class="sec">${ui.sh('Zona de peligro')}<div class="list">
        <button class="row" data-act="reset"><span class="dot red">${U.icon('trash')}</span><span><span class="t st-red">Restablecer la app</span><br><span class="s">Borra todos los datos de este celular</span></span>${U.icon('chev', 'i chev')}</button>
      </div></section>`;
      h += `<p class="k foot center">Mi moto ${MM.VERSION} · Tus datos se guardan solo en este celular.</p>`;
      return h;
    },
    bind(main, s) {
      main.querySelectorAll('[data-seg]').forEach(g => g.addEventListener('segchange', e => { MM._keepScroll = true; MM.commit(st => { st.settings[g.dataset.seg] = e.detail; }); }));
      $('#cur', main).onchange = e => { MM._keepScroll = true; MM.commit(st => { st.settings.currency = e.target.value; }); };
      main.querySelector('[name=backupReminder]').onchange = e => { MM._keepScroll = true; MM.commit(st => { st.settings.backupReminder = e.target.checked; }); };
      $('#impFile', main).onchange = async e => {
        const file = e.target.files[0]; e.target.value = '';
        if (!file) return;
        try { MM.importText(await file.text()); }
        catch (err) { ui.toast(err.message, { error: true }); }
      };
    }
  };

  // ---------- moto ----------
  MM.actions['bike-edit'] = () => MM.bikeSheet();
  MM.bikeSheet = function () {
    const b = MM.state.bike;
    let photo = b.photo || null;
    ui.sheet({
      title: 'Tu moto',
      body: `<form class="form" novalidate>
        <div class="photo-row"><span class="avbig" id="bph">${photo ? `<img src="${photo}" alt="Foto de la moto">` : U.icon('moto')}</span>
          <label class="btn ghost sm press">${U.icon('camera')}${photo ? 'Cambiar foto' : 'Agregar foto'}<input type="file" accept="image/*" name="photo" class="sr"></label>
          ${photo ? '<button type="button" class="btn ghost sm" data-x="nophoto">Quitar</button>' : ''}</div>
        <small class="hint">La foto aparece arriba a la izquierda y se guarda solo en este celular.</small>
        <div class="two">${ui.field({ name: 'brand', label: 'Marca', value: b.brand, req: true, placeholder: 'Ej.: Yamaha' })}${ui.field({ name: 'model', label: 'Modelo', value: b.model, req: true, placeholder: 'Ej.: FZ 2.0' })}</div>
        <div class="two">${ui.intField({ name: 'year', label: 'Año (modelo)', value: b.year ? String(b.year) : null, attrs: 'data-fmt="int" maxlength="4"' })}${ui.intField({ name: 'cc', label: 'Cilindraje', value: b.cc, suffix: 'cc' })}</div>
        ${ui.field({ name: 'plate', label: 'Placa', value: b.plate, attrs: 'autocapitalize="characters" spellcheck="false"' })}
        <div class="acts"><span></span><button class="btn acc press" type="submit">Guardar</button></div></form>`,
      onMount: h => {
        const f = $('form', h.body);
        f.year.removeAttribute('data-fmt'); f.year.value = b.year || '';
        f.photo.onchange = async () => {
          const file = f.photo.files[0]; if (!file) return;
          try { photo = await U.squareThumb(file, 256); $('#bph', h.body).innerHTML = `<img src="${photo}" alt="Foto de la moto">`; }
          catch (e) { ui.toast('No se pudo leer la foto. Intenta con otra.', { error: true }); }
        };
        const np = $('[data-x=nophoto]', h.body);
        if (np) np.onclick = () => { photo = null; $('#bph', h.body).innerHTML = U.icon('moto'); };
        f.onsubmit = e => {
          e.preventDefault();
          const v = n => ui.val(f, n);
          let bad = false;
          if (!v('brand')) { ui.err(f, 'brand', 'Escribe la marca.'); bad = true; }
          if (!v('model')) { ui.err(f, 'model', 'Escribe el modelo.'); bad = true; }
          const y = U.parseInt(f.year.value);
          if (y != null && (y < 1950 || y > new Date().getFullYear() + 2)) { ui.err(f, 'year', 'Escribe el año con 4 dígitos, por ejemplo 2024.'); bad = true; }
          if (bad) return ui.focusFirstErr(f);
          MM.commit(st => Object.assign(st.bike, { brand: v('brand'), model: v('model'), year: y, cc: v('cc'), plate: (v('plate') || '').toUpperCase(), photo }));
          h.close(); ui.toast('Datos de la moto guardados.');
        };
      }
    });
  };

  // ---------- respaldo ----------
  const stamp = () => U.today();
  MM.actions.backup = async () => {
    const res = await ui.shareFile(`mi-moto-respaldo-${stamp()}.json`, MM.exportData(), 'application/json');
    if (res === 'cancel') return;
    MM.state.settings.lastBackup = new Date().toISOString();
    MM._keepScroll = true; MM.save(); MM.render();
    ui.toast(res === 'shared' ? 'Respaldo listo. Guárdalo en Archivos o envíatelo por WhatsApp.' : 'Respaldo descargado.');
  };

  MM.actions.csv = () => {
    const s = MM.state;
    const q = v => { const t = String(v == null ? '' : v); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    const rows = [['Fecha', 'Tipo', 'Categoría', 'Descripción', `Kilometraje (${U.distU()})`, `Cantidad (${U.volU()})`, 'Valor']];
    s.fuel.forEach(r => rows.push([r.date, 'Tanqueo', 'Gasolina', r.full ? 'Tanque lleno' : 'Parcial', Math.round(U.toDist(r.km)), U.dec(U.toVol(r.gal), 2), r.cost]));
    s.services.forEach(r => rows.push([r.date, 'Servicio', 'Mantenimiento', C.serviceLabel(s, r) + (r.shop ? ' · ' + r.shop : '') + (r.notes ? ' · ' + r.notes : ''), r.km != null ? Math.round(U.toDist(r.km)) : '', '', (+r.parts || 0) + (+r.labor || 0)]));
    s.docs.forEach(d => (d.history || []).forEach(p => rows.push([p.date || '', 'Pago', 'Documentos', d.name, '', '', p.amount])));
    s.expenses.forEach(r => rows.push([r.date, 'Gasto', (MM.EXP_CATS.find(c => c.key === r.cat) || {}).name || 'Otro', r.note || '', '', '', r.amount]));
    s.odo.forEach(r => rows.push([r.date, 'Lectura', 'Kilometraje', '', Math.round(U.toDist(r.km)), '', '']));
    s.funds.forEach(f => (f.moves || []).forEach(m => rows.push([m.date, m.type === 'out' ? 'Uso de fondo' : 'Aporte', 'Fondo: ' + f.name, m.note || '', '', '', m.amount])));
    const body = [rows[0]].concat(rows.slice(1).sort((a, b) => (a[0] < b[0] ? 1 : -1)));
    if (body.length === 1) return ui.toast('Aún no hay registros para exportar.');
    ui.shareFile(`mi-moto-historial-${stamp()}.csv`, '﻿' + body.map(r => r.map(q).join(';')).join('\r\n'), 'text/csv');
  };

  MM.importText = function (text) {
    const inc = MM.parseImport(text);
    const c = MM.counts(inc);
    const parts = Object.entries(c).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`);
    const bike = [inc.bike.brand, inc.bike.model].filter(Boolean).join(' ');
    ui.confirm({
      title: 'Importar datos',
      text: `Se agregará lo que no tengas: ${bike ? `<b>${U.esc(bike)}</b>, ` : ''}${parts.join(', ') || 'configuración'}. <br><br>Nada de lo que ya tienes se borra ni se cambia; solo se completan los campos vacíos.`,
      ok: 'Importar'
    }).then(ok => {
      if (!ok) return;
      const snap = JSON.stringify(MM.state);
      MM.merge(MM.state, inc);
      MM.save();
      ui.closeAll();
      if (!MM.state.settings.onboarded) MM.onboarding.start();
      else MM.render();
      ui.toast('Datos importados.', { undo: () => { MM.state = JSON.parse(snap); MM.save(); MM.render(); } });
    });
  };

  MM.actions['import-paste'] = () => {
    ui.sheet({
      title: 'Importar datos',
      body: `<form class="form" novalidate><p class="lead">Pega aquí el texto JSON completo (empieza con <b>{</b> y termina con <b>}</b>). Se fusiona con lo que ya tienes, sin borrar nada.</p>
        <label class="fld" data-f="json"><span class="lbl">Texto JSON</span><span class="inw"><textarea name="json" rows="7" class="mono small" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea></span><small class="err" role="alert"></small></label>
        <div class="acts"><button type="button" class="btn ghost" data-x="clip">${U.icon('paste')}Pegar</button><button class="btn acc press" type="submit">Continuar</button></div></form>`,
      onMount: h => {
        const f = $('form', h.body);
        const clip = $('[data-x=clip]', h.body);
        if (!navigator.clipboard || !navigator.clipboard.readText) clip.hidden = true;
        clip.onclick = async () => { try { f.json.value = await navigator.clipboard.readText(); } catch (e) { ui.toast('No pude leer el portapapeles. Mantén presionado el campo y elige Pegar.'); } };
        f.onsubmit = e => {
          e.preventDefault();
          const t = f.json.value.trim();
          if (!t) { ui.err(f, 'json', 'Pega el texto primero.'); return; }
          try { MM.importText(t); } catch (err) { ui.err(f, 'json', err.message); }
        };
      }
    });
  };

  MM.actions['share-app'] = async () => {
    const url = location.origin + location.pathname.replace(/index\.html$/, '');
    const text = 'Te comparto Mi moto: lleva el mantenimiento, los documentos y la gasolina de tu moto. En iPhone ábrela en Safari → Compartir → Agregar a pantalla de inicio.';
    try {
      if (navigator.share) { await navigator.share({ title: 'Mi moto', text, url }); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); ui.toast('Enlace copiado: ' + url); } catch (e) { ui.toast(url); }
  };

  MM.actions.reset = async () => {
    const a = await ui.confirm({ title: 'Restablecer la app', text: 'Se borrarán <b>todos</b> los datos de este celular: moto, planes, tanqueos, servicios, documentos y fondos. Te recomiendo exportar un respaldo antes.', ok: 'Continuar', danger: true });
    if (!a) return;
    const b = await ui.confirm({ title: '¿Seguro?', text: 'Esta acción no se puede deshacer.', ok: 'Borrar todo', danger: true, typed: 'BORRAR' });
    if (!b) return;
    MM.reset();
    MM.view = 'inicio';
    MM.onboarding.start();
    ui.toast('La app quedó como nueva.');
  };
})();
