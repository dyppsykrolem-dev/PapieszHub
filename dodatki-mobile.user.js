// ==UserScript==
// @name         Dodatki mobilne by Papiesz
// @namespace    margonem-zmieniacz-grafik
// @version      1.0.0
// @description  Przyciski dotykowe do grania na telefonie: sterowanie klawiszami (strzałki / WASD), otwieranie mapy i własne przyciski z dowolnym klawiszem.
// @homepageURL  https://github.com/dyppsykrolem-dev/PapieszHub
// @updateURL    https://raw.githubusercontent.com/dyppsykrolem-dev/PapieszHub/main/dodatki-mobile.user.js
// @downloadURL  https://raw.githubusercontent.com/dyppsykrolem-dev/PapieszHub/main/dodatki-mobile.user.js
// @match        *://*.margonem.pl/*
// @match        *://*.margonem.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  if (window.top !== window.self || window.__giMobile) return;
  window.__giMobile = true;
  console.log('[Dodatki mobilne] Załadowano v1.0.0');

  // ---------- ustawienia ----------
  const KEY = 'gimob_cfg_v1';
  const DEF = { open: true, size: 56, op: 70, side: 'l', scheme: 'arrows', dpad: true, slots: [
    { label: 'Mapa', kind: 'map' },
    { label: '', key: '' }, { label: '', key: '' }, { label: '', key: '' }, { label: '', key: '' }
  ] };
  let cfg;
  try { cfg = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { cfg = Object.assign({}, DEF); }
  if (!Array.isArray(cfg.slots) || !cfg.slots.length) cfg.slots = DEF.slots.slice();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* */ } };

  // ---------- klawisze ----------
  // [key, code, keyCode]
  const KEYMAP = {
    'Strzałka w górę': ['ArrowUp', 'ArrowUp', 38], 'Strzałka w dół': ['ArrowDown', 'ArrowDown', 40], 'Strzałka w lewo': ['ArrowLeft', 'ArrowLeft', 37], 'Strzałka w prawo': ['ArrowRight', 'ArrowRight', 39],
    'Spacja': [' ', 'Space', 32], 'Enter': ['Enter', 'Enter', 13], 'Esc': ['Escape', 'Escape', 27], 'Tab': ['Tab', 'Tab', 9]
  };
  for (let i = 65; i <= 90; i++) { const c = String.fromCharCode(i); KEYMAP[c] = [c.toLowerCase(), 'Key' + c, i]; }
  for (let i = 0; i <= 9; i++) KEYMAP[String(i)] = [String(i), 'Digit' + i, 48 + i];
  for (let i = 1; i <= 12; i++) KEYMAP['F' + i] = ['F' + i, 'F' + i, 111 + i];
  const DIR = {
    arrows: { up: 'Strzałka w górę', down: 'Strzałka w dół', left: 'Strzałka w lewo', right: 'Strzałka w prawo' },
    wasd: { up: 'W', down: 'S', left: 'A', right: 'D' }
  };
  function mk(type, name) {
    const k = KEYMAP[name]; if (!k) return null;
    const ev = new KeyboardEvent(type, { key: k[0], code: k[1], bubbles: true, cancelable: true, repeat: false, keyCode: k[2], which: k[2] });
    try { Object.defineProperty(ev, 'keyCode', { get: () => k[2] }); Object.defineProperty(ev, 'which', { get: () => k[2] }); } catch (e) { /* */ }
    return ev;
  }
  const tgt = () => (document.activeElement && document.activeElement !== document.body && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) ? document.activeElement : document.body;
  const down = new Set(); // klawisze aktualnie trzymane przez przyciski
  function kDown(name) { if (down.has(name)) return; const ev = mk('keydown', name); if (!ev) return; down.add(name); tgt().dispatchEvent(ev); }
  function kUp(name) { if (!down.has(name)) return; down.delete(name); const ev = mk('keyup', name); if (ev) tgt().dispatchEvent(ev); }
  function releaseAll() { [...down].forEach(kUp); }
  function tap(name) { const a = mk('keydown', name), b = mk('keyup', name); if (!a) return; tgt().dispatchEvent(a); setTimeout(() => tgt().dispatchEvent(b), 40); }
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

  // ---------- mapa (natywny przycisk gry) ----------
  function openMap() {
    const b = document.querySelector('.hud-container .map_ball') || document.querySelector('.map_ball');
    if (b) { b.click(); return true; }
    toast('Nie znaleziono przycisku mapy w grze.');
    return false;
  }

  // ---------- UI ----------
  const css = document.createElement('style');
  css.textContent = `
    #gim-root{position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:2147483000;font-family:sans-serif;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
    #gim-root *{box-sizing:border-box;touch-action:none;-webkit-tap-highlight-color:transparent}
    .gim-b{pointer-events:auto;position:absolute;display:flex;align-items:center;justify-content:center;color:#fff;background:rgba(20,26,36,var(--gim-op));border:2px solid rgba(120,170,220,.75);border-radius:14px;font-weight:bold;text-shadow:0 1px 2px #000;cursor:pointer}
    .gim-b.on{background:rgba(70,130,200,.9)}
    .gim-fab{pointer-events:auto;position:absolute;width:44px;height:44px;border-radius:50%;font-size:22px}
    .gim-box{pointer-events:auto;position:absolute;left:8px;right:8px;top:8px;max-height:calc(100% - 16px);overflow:auto;background:rgba(12,16,24,.96);color:#e6edf3;border:1px solid #3a4a60;border-radius:10px;padding:10px;font-size:14px;touch-action:pan-y}
    .gim-box *{touch-action:auto}
    .gim-box label{display:block;margin:6px 0}
    .gim-box select,.gim-box input[type=text]{background:#1a2230;color:#fff;border:1px solid #3a4a60;border-radius:6px;padding:5px;font-size:14px}
    .gim-box button{background:#24508a;color:#fff;border:0;border-radius:6px;padding:7px 12px;margin:3px 4px 3px 0;font-size:14px}
    .gim-row{display:flex;gap:6px;align-items:center;margin:4px 0;flex-wrap:wrap}
    .gim-toast{pointer-events:none;position:absolute;left:50%;transform:translateX(-50%);bottom:90px;background:rgba(0,0,0,.85);color:#fff;padding:7px 12px;border-radius:8px;font-size:13px}`;
  document.head.append(css);

  const root = document.createElement('div'); root.id = 'gim-root'; document.body.append(root);
  let toastEl = null, toastT = 0;
  function toast(t) { if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'gim-toast'; root.append(toastEl); } toastEl.textContent = t; toastEl.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.style.display = 'none'; }, 2200); }

  function btn(label, x, y, w, h, cls) {
    const b = document.createElement('div'); b.className = 'gim-b ' + (cls || ''); b.textContent = label;
    b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = w + 'px'; b.style.height = h + 'px'; b.style.fontSize = Math.round(Math.min(w, h) * 0.42) + 'px';
    b.addEventListener('contextmenu', e => e.preventDefault());
    return b;
  }
  // przycisk „trzymany”: klawisz wciśnięty, dopóki trzymasz palec
  function holdBtn(b, name) {
    let pid = null;
    const end = () => { if (pid === null) return; pid = null; b.classList.remove('on'); kUp(name); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); pid = e.pointerId; try { b.setPointerCapture(pid); } catch (er) { /* */ } b.classList.add('on'); kDown(name); });
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('lostpointercapture', end);
    return b;
  }
  function tapBtn(b, fn) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); });
    b.addEventListener('pointerup', e => { e.preventDefault(); b.classList.remove('on'); fn(); });
    b.addEventListener('pointercancel', () => b.classList.remove('on'));
    return b;
  }

  let layer = null, panelBox = null;
  function build() {
    releaseAll();
    if (layer) layer.remove();
    layer = document.createElement('div'); layer.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none'; layer.style.setProperty('--gim-op', (cfg.op / 100).toFixed(2));
    root.append(layer);
    const S = cfg.size, G = 6, L = cfg.side === 'l';
    const pad = 'max(14px, env(safe-area-inset-bottom))', side = 'max(14px, env(safe-area-inset-' + (L ? 'left' : 'right') + '))';
    // fab
    const fab = btn('🎮', 0, 0, 44, 44, 'gim-fab'); fab.style.left = 'auto'; fab.style.top = 'auto';
    fab.style.bottom = '6px'; fab.style.left = '50%'; fab.style.marginLeft = '-22px'; fab.style.opacity = '.75';
    tapBtn(fab, () => { cfg.open = !cfg.open; save(); build(); });
    layer.append(fab);
    if (!cfg.open) return;
    // D-pad
    if (cfg.dpad) {
      const D = DIR[cfg.scheme] || DIR.arrows, wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;pointer-events:none;bottom:' + pad + ';' + (L ? 'left' : 'right') + ':' + side + ';width:' + (S * 3 + G * 2) + 'px;height:' + (S * 3 + G * 2) + 'px';
      [['up', 1, 0, '▲'], ['left', 0, 1, '◀'], ['right', 2, 1, '▶'], ['down', 1, 2, '▼']].forEach(([d, cx, cy, ic]) => { wrap.append(holdBtn(btn(ic, cx * (S + G), cy * (S + G), S, S), D[d])); });
      layer.append(wrap);
    }
    // przyciski akcji (po przeciwnej stronie)
    const acts = document.createElement('div'); acts.style.cssText = 'position:absolute;pointer-events:none;bottom:' + pad + ';' + (L ? 'right' : 'left') + ':' + (L ? 'max(14px, env(safe-area-inset-right))' : 'max(14px, env(safe-area-inset-left))') + ';width:' + (S * 2 + G) + 'px';
    const n = cfg.slots.length, rows = Math.ceil(n / 2); acts.style.height = (rows * (S + G)) + 'px';
    cfg.slots.forEach((sl, i) => {
      const b = btn(sl.label || (sl.kind === 'map' ? 'Mapa' : '+'), (i % 2) * (S + G), (rows - 1 - Math.floor(i / 2)) * (S + G), S, S);
      if (!sl.label && sl.kind !== 'map') b.style.opacity = '.55';
      b.style.fontSize = Math.round(S * (String(sl.label || '+').length > 4 ? 0.22 : 0.3)) + 'px';
      tapBtn(b, () => {
        if (sl.kind === 'map') openMap();
        else if (sl.key && KEYMAP[sl.key]) tap(sl.key);
        else openEditor(i);
      });
      acts.append(b);
    });
    layer.append(acts);
    // ustawienia (zębatka)
    const gear = btn('⚙', 0, 0, 44, 44, 'gim-fab'); gear.style.left = 'auto'; gear.style.top = '8px'; gear.style.right = '8px'; gear.style.opacity = '.6';
    tapBtn(gear, openSettings);
    layer.append(gear);
  }

  function closeBox() { if (panelBox) { panelBox.remove(); panelBox = null; } }
  function box(html) { closeBox(); panelBox = document.createElement('div'); panelBox.className = 'gim-box'; panelBox.innerHTML = html; root.append(panelBox); return panelBox; }
  const keyOpts = (sel) => '<option value="">— brak —</option>' + Object.keys(KEYMAP).map(k => '<option' + (k === sel ? ' selected' : '') + '>' + k + '</option>').join('');

  function openSettings() {
    const b = box(`<b>Dodatki mobilne – ustawienia</b>
      <label>Wielkość przycisków: <span id="gim-sv">${cfg.size}</span> px<br><input id="gim-size" type="range" min="40" max="96" step="2" value="${cfg.size}" style="width:100%"></label>
      <label>Przezroczystość: <span id="gim-ov">${cfg.op}</span>%<br><input id="gim-op" type="range" min="15" max="100" step="5" value="${cfg.op}" style="width:100%"></label>
      <div class="gim-row">Kierunki: <select id="gim-scheme"><option value="arrows"${cfg.scheme === 'arrows' ? ' selected' : ''}>strzałki</option><option value="wasd"${cfg.scheme === 'wasd' ? ' selected' : ''}>W A S D</option></select></div>
      <div class="gim-row">Krzyżak po stronie: <select id="gim-side"><option value="l"${cfg.side === 'l' ? ' selected' : ''}>lewej</option><option value="r"${cfg.side === 'r' ? ' selected' : ''}>prawej</option></select></div>
      <label><input id="gim-dpad" type="checkbox"${cfg.dpad ? ' checked' : ''}> Pokaż krzyżak kierunków</label>
      <div style="margin-top:6px"><b>Przyciski akcji</b> (dotknij, żeby edytować)</div>
      <div id="gim-sl"></div>
      <div class="gim-row"><button id="gim-add">+ Dodaj przycisk</button><button id="gim-close">Zamknij</button></div>
      <div style="color:#8aa;font-size:12px;margin-top:4px">Krzyżak działa jak klawiatura: klawisz jest wciśnięty, dopóki trzymasz palec. Przyciski akcji wciskają dany klawisz raz. „Mapa” otwiera natywną mapę gry.</div>`);
    const q = s => b.querySelector(s);
    const upd = () => { cfg.size = +q('#gim-size').value; cfg.op = +q('#gim-op').value; cfg.scheme = q('#gim-scheme').value; cfg.side = q('#gim-side').value; cfg.dpad = q('#gim-dpad').checked; q('#gim-sv').textContent = cfg.size; q('#gim-ov').textContent = cfg.op; save(); const keep = panelBox; build(); if (keep) root.append(keep); };
    ['#gim-size', '#gim-op'].forEach(s => q(s).addEventListener('input', upd)); ['#gim-scheme', '#gim-side', '#gim-dpad'].forEach(s => q(s).addEventListener('change', upd));
    const list = q('#gim-sl');
    cfg.slots.forEach((sl, i) => { const r = document.createElement('div'); r.className = 'gim-row'; r.innerHTML = '<span style="min-width:90px">' + (sl.kind === 'map' ? '🗺 Mapa (natywna)' : (sl.label || '(pusty)') + (sl.key ? ' → ' + sl.key : '')) + '</span>'; const e = document.createElement('button'); e.textContent = sl.kind === 'map' ? 'Zmień nazwę' : 'Edytuj'; e.onclick = () => openEditor(i); r.append(e); const d = document.createElement('button'); d.textContent = '🗑'; d.onclick = () => { cfg.slots.splice(i, 1); save(); build(); openSettings(); }; r.append(d); list.append(r); });
    q('#gim-add').onclick = () => { cfg.slots.push({ label: '', key: '' }); save(); build(); openEditor(cfg.slots.length - 1); };
    q('#gim-close').onclick = closeBox;
  }
  function openEditor(i) {
    const sl = cfg.slots[i]; if (!sl) return;
    const b = box(`<b>Przycisk ${i + 1}</b>
      <label>Napis na przycisku (do 6 znaków)<br><input id="gim-lab" type="text" maxlength="6" value="${(sl.label || '').replace(/"/g, '&quot;')}"></label>
      ${sl.kind === 'map' ? '<div style="color:#8aa;font-size:12px">Ten przycisk otwiera natywną mapę gry.</div>' : '<label>Klawisz, który ma być wciśnięty<br><select id="gim-key">' + keyOpts(sl.key) + '</select></label>'}
      <div class="gim-row"><button id="gim-ok">Zapisz</button><button id="gim-cancel">Anuluj</button></div>`);
    b.querySelector('#gim-ok').onclick = () => { sl.label = b.querySelector('#gim-lab').value.trim().slice(0, 6); if (sl.kind !== 'map') sl.key = b.querySelector('#gim-key').value; save(); closeBox(); build(); };
    b.querySelector('#gim-cancel').onclick = closeBox;
  }

  build();
})();
