// ==UserScript==
// @name         Dodatki mobilne by Papiesz
// @namespace    margonem-zmieniacz-grafik
// @version      1.3.1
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
  console.log('[Dodatki mobilne] Załadowano v1.3.1');

  // ---------- ustawienia ----------
  const KEY = 'gimob_cfg_v1';
  const DEF = { open: true, size: 56, op: 70, fs: true, snap: true, scheme: 'arrows', dpad: true, edit: false, pos: {}, slots: [
    { label: 'Mapa', kind: 'click', sel: '' }, { label: '', kind: 'key', key: '' }, { label: '', kind: 'key', key: '' }, { label: '', kind: 'key', key: '' }
  ] };
  let cfg;
  try { cfg = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { cfg = Object.assign({}, DEF); }
  if (!Array.isArray(cfg.slots) || !cfg.slots.length) cfg.slots = DEF.slots.slice();
  if (!cfg.pos || typeof cfg.pos !== 'object') cfg.pos = {};
  cfg.slots.forEach(sl => { if (sl.kind === 'map') { sl.kind = 'click'; sl.sel = ''; } if (!sl.kind) sl.kind = 'key'; });
  if (!cfg.gv) { cfg.gv = 1; if (!cfg.slots.some(x => x.kind === 'gates')) cfg.slots.push({ label: 'Wyjścia', kind: 'gates' }); }
  cfg.edit = false;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* */ } };

  const LOG = []; const lg = m => { LOG.push(new Date().toISOString().slice(11, 23) + ' ' + m); if (LOG.length > 80) LOG.shift(); };
  window.addEventListener('error', e => lg('BŁĄD: ' + e.message));

  // ---------- klawisze ----------
  const KEYMAP = {
    'Spacja': [' ', 'Space', 32], 'Enter': ['Enter', 'Enter', 13], 'Esc': ['Escape', 'Escape', 27], 'Tab': ['Tab', 'Tab', 9],
    '↑': ['ArrowUp', 'ArrowUp', 38], '↓': ['ArrowDown', 'ArrowDown', 40], '←': ['ArrowLeft', 'ArrowLeft', 37], '→': ['ArrowRight', 'ArrowRight', 39]
  };
  const GROUPS = [['Litery', []], ['Cyfry', []], ['F', []], ['Inne', ['Spacja', 'Enter', 'Esc', 'Tab', '↑', '↓', '←', '→']]];
  for (let i = 65; i <= 90; i++) { const c = String.fromCharCode(i); KEYMAP[c] = [c.toLowerCase(), 'Key' + c, i]; GROUPS[0][1].push(c); }
  for (let i = 0; i <= 9; i++) { KEYMAP[String(i)] = [String(i), 'Digit' + i, 48 + i]; GROUPS[1][1].push(String(i)); }
  for (let i = 1; i <= 12; i++) { KEYMAP['F' + i] = ['F' + i, 'F' + i, 111 + i]; GROUPS[2][1].push('F' + i); }
  const DIR = { arrows: { up: '↑', down: '↓', left: '←', right: '→' }, wasd: { up: 'W', down: 'S', left: 'A', right: 'D' } };
  function mk(type, name) {
    const k = KEYMAP[name]; if (!k) return null;
    const ev = new KeyboardEvent(type, { key: k[0], code: k[1], bubbles: true, cancelable: true, repeat: false, keyCode: k[2], which: k[2] });
    try { Object.defineProperty(ev, 'keyCode', { get: () => k[2] }); Object.defineProperty(ev, 'which', { get: () => k[2] }); } catch (e) { /* */ }
    return ev;
  }
  const tgt = () => (document.activeElement && document.activeElement !== document.body && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) ? document.activeElement : document.body;
  const down = new Set();
  function kDown(name) { if (down.has(name)) return; const ev = mk('keydown', name); if (!ev) return; down.add(name); tgt().dispatchEvent(ev); }
  function kUp(name) { if (!down.has(name)) return; down.delete(name); const ev = mk('keyup', name); if (ev) tgt().dispatchEvent(ev); }
  function releaseAll() { [...down].forEach(kUp); }
  // pojedyncze wciśnięcie: keydown na dokument i okno, keyup po chwili
  function tapKey(name) {
    const a = mk('keydown', name); if (!a) return; const t = tgt(); const ret = t.dispatchEvent(a);
    lg('klawisz ' + name + ': keydown na <' + t.tagName.toLowerCase() + '> → ' + (ret ? 'gra nie anulowała zdarzenia' : 'gra OBSŁUŻYŁA (preventDefault)'));
    toast('Klawisz ' + name + ': ' + (ret ? 'wysłano' : 'wysłano, gra obsłużyła'), 1200);
    setTimeout(() => { const b = mk('keyup', name); if (b) { const r2 = t.dispatchEvent(b); lg('klawisz ' + name + ': keyup → ' + (r2 ? 'ok' : 'obsłużony')); } }, 130);
  }
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

  // ---------- klik w element gry ----------
  function selOf(el) {
    if (el.id && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) return '#' + CSS.escape(el.id);
    const parts = []; let n = el;
    for (let d = 0; n && n.nodeType === 1 && n !== document.body && d < 6; d++, n = n.parentElement) {
      let part = n.tagName.toLowerCase();
      const cls = [...n.classList].filter(c => !/^(on|active|hover|selected|disabled|gim-)/.test(c) && !/\d{3,}/.test(c)).slice(0, 3);
      if (cls.length) part += '.' + cls.map(c => CSS.escape(c)).join('.');
      const sib = n.parentElement && [...n.parentElement.children].filter(x => x.tagName === n.tagName);
      if (sib && sib.length > 1 && !cls.length) part += ':nth-of-type(' + (sib.indexOf(n) + 1) + ')';
      parts.unshift(part);
      const sel = parts.join(' > ');
      try { if (document.querySelectorAll(sel).length === 1) return sel; } catch (e) { /* */ }
    }
    return parts.join(' > ');
  }
  function clickGame(sel) {
    let el = null; try { el = sel && document.querySelector(sel); } catch (e) { /* */ }
    if (!el) { toast('Nie znaleziono tego przycisku w grze. Wskaż go ponownie.'); return false; }
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons: 1 };
    const P = (t, extra) => { try { el.dispatchEvent(new PointerEvent(t, Object.assign({ pointerId: 7, isPrimary: true, pointerType: 'touch', width: 1, height: 1, pressure: 0.5 }, o, extra || {}))); } catch (e) { /* */ } };
    const Mo = (t, extra) => el.dispatchEvent(new MouseEvent(t, Object.assign({}, o, extra || {})));
    P('pointerover'); P('pointerenter'); Mo('mouseover'); Mo('mouseenter');
    P('pointerdown'); Mo('mousedown');
    P('pointerup', { buttons: 0 }); Mo('mouseup', { buttons: 0 });
    const cr = Mo('click', { buttons: 0 });
    lg('klik ' + sel + ' → ' + (cr ? 'nieobsłużony' : 'OBSŁUŻONY') + ' isConnected=' + el.isConnected + ' rect=' + Math.round(r.width) + 'x' + Math.round(r.height));
    toast('Kliknięto: ' + el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''), 1500);
    return true;
  }
  let picking = null;
  function pickElement(done) {
    closeBox(); toast('Dotknij w grze przycisku, który ma być klikany.', 6000);
    const ov = document.createElement('div'); ov.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483646;background:rgba(255,200,0,.12);touch-action:none;pointer-events:auto';
    const cancel = document.createElement('div'); cancel.textContent = 'Anuluj'; cancel.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#a33;color:#fff;padding:8px 16px;border-radius:8px;font:14px sans-serif;pointer-events:auto';
    const end = () => { ov.remove(); cancel.remove(); picking = null; };
    cancel.addEventListener('pointerup', e => { e.preventDefault(); end(); openSettings(); });
    ov.addEventListener('pointerup', e => {
      e.preventDefault(); e.stopPropagation();
      ov.style.display = 'none'; cancel.style.display = 'none';
      const list = document.elementsFromPoint(e.clientX, e.clientY).filter(n => !root.contains(n) && n !== ov && n !== cancel && n !== document.documentElement && n !== document.body);
      ov.style.display = ''; cancel.style.display = '';
      if (!list.length) { toast('Nic tu nie ma. Spróbuj jeszcze raz.'); return; }
      const el = list[0]; // dokładnie ten element, którego dotknąłeś (to na nim gra zwykle ma obsługę)
      const sel = selOf(el); end(); done(sel, (el.getAttribute('title') || el.textContent || '').trim().slice(0, 20));
    });
    picking = ov; document.body.append(ov, cancel);
  }

  // ---------- sąsiednie mapy (przejścia) ----------
  function guessName(q, d) {
    for (const f of ['mapName', 'mapname', 'map_name', 'name', 'title', 'nick', 'tip', 'desc', 'label']) { const v = d[f] != null ? d[f] : (q && q[f]); if (typeof v === 'string' && v.trim()) return v.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }
    for (const o of [d, q]) { if (!o || typeof o !== 'object') continue; for (const k of Object.keys(o)) { const v = o[k]; if (typeof v !== 'string' || v.length < 3 || v.length > 50 || /[\/\\]|\.(png|gif|jpg)|^#/i.test(v)) continue; if (/^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(v) && /[a-ząćęłńóśźż]/.test(v)) return v.replace(/<[^>]*>/g, ' ').trim(); } }
    return '';
  }
  function getGates() {
    const E = window.Engine, out = [], seen = new Set();
    if (!E || !E.map) return out;
    let list = [];
    try { const g = E.map.gateways; list = (g && g.getList && g.getList()) || Object.values((g && g.list) || g || {}); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = Object.values(list || {});
    const hd = (E.hero && E.hero.d) || {};
    list.forEach(q => {
      const d = (q && q.d) ? q.d : q; if (!d || typeof d.x !== 'number' || typeof d.y !== 'number') return;
      const k = d.x + ',' + d.y; if (seen.has(k)) return; seen.add(k);
      let name = guessName(q, d); if (!name && d.id != null) name = 'Mapa #' + d.id;
      out.push({ x: d.x, y: d.y, name: name || 'Przejście', dist: Math.abs(d.x - (hd.x || 0)) + Math.abs(d.y - (hd.y || 0)) });
    });
    out.sort((a, b) => a.dist - b.dist);
    return out;
  }
  function dumpGates() {
    const E = window.Engine, o = {};
    const flat = v => { const r = {}; if (v && typeof v === 'object') Object.keys(v).slice(0, 40).forEach(k => { const x = v[k]; r[k] = (x === null || ['string', 'number', 'boolean'].includes(typeof x)) ? x : '[' + (Array.isArray(x) ? 'array' : typeof x) + ']'; }); return r; };
    try { const g = E.map.gateways; o.gatewaysKeys = Object.keys(g || {}).slice(0, 30); const l = (g.getList && g.getList()) || Object.values(g.list || {}); o.sample = (Array.isArray(l) ? l : Object.values(l)).slice(0, 3).map(q => ({ q: flat(q), d: flat(q && q.d) })); } catch (e) { o.err = String(e); }
    try { o.mapD = flat(E.map.d); } catch (e) { /* */ }
    return JSON.stringify(o, null, 1);
  }
  function goTo(g) {
    const E = window.Engine, hero = E && E.hero;
    if (!hero || typeof hero.autoGoTo !== 'function') { toast('Ta wersja gry nie ma wbudowanej nawigacji (autoGoTo).'); return; }
    const hasRoad = () => { const ap = hero.autoPath || {}; return !!((ap.road && ap.road.length) || (ap.roadNodes && ap.roadNodes.length)); };
    let err = ''; try { hero.autoGoTo({ x: g.x, y: g.y }); } catch (e) { err = String(e && e.message || e); }
    lg('autoGoTo(' + g.x + ',' + g.y + ') err=' + err);
    setTimeout(() => {
      if (hasRoad()) { toast('Idę: ' + g.name + ' (' + g.x + ', ' + g.y + ')'); return; }
      try { hero.autoGoTo(g.x, g.y); } catch (e) { err = String(e && e.message || e); }
      setTimeout(() => toast(hasRoad() ? 'Idę: ' + g.name : 'Gra nie przyjęła polecenia' + (err ? ': ' + err : '') + '. Cel (' + g.x + ', ' + g.y + ').'), 350);
    }, 350);
  }
  function openGates() {
    const b = box('<b>🚪 Sąsiednie mapy</b><div id="gim-gl"></div><div class="gim-row"><button id="gim-gr" class="alt">↻</button><button id="gim-gd" class="alt">🔍 Dane</button><button id="gim-gx" class="alt">✕</button></div>');
    b.style.cssText = 'left:8px;right:auto;top:8px;width:min(300px,62%);max-height:calc(100% - 16px);padding:8px';
    const fill = () => {
      const l = b.querySelector('#gim-gl'); l.textContent = ''; const gs = getGates();
      if (!gs.length) { l.textContent = 'Brak danych o przejściach.'; l.style.margin = '8px 0'; return; }
      gs.forEach(g => { const c = document.createElement('button'); c.style.cssText = 'display:block;width:100%;text-align:left;min-height:38px;font-size:14px;margin:3px 0;padding:6px 10px;background:#1f4a7a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'; c.textContent = '→ ' + g.name + ' · ' + g.dist; c.addEventListener('click', safe(() => { closeBox(); goTo(g); })); l.append(c); });
    };
    fill(); b.querySelector('#gim-gr').addEventListener('click', fill); b.querySelector('#gim-gx').addEventListener('click', closeBox);
    b.querySelector('#gim-gd').addEventListener('click', safe(() => {
      const t = document.createElement('textarea'); t.style.cssText = 'width:100%;height:120px;font-size:10px'; t.value = dumpGates(); b.append(t); t.select();
      try { navigator.clipboard.writeText(t.value); toast('Skopiowano dane przejść.'); } catch (e) { /* */ }
    }));
  }

  // ---------- UI ----------
  const css = document.createElement('style');
  css.textContent = `
    #gim-root{position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:2147483000;font-family:sans-serif;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
    #gim-root *{box-sizing:border-box;touch-action:none;-webkit-tap-highlight-color:transparent}
    .gim-b{pointer-events:auto;position:absolute;display:flex;align-items:center;justify-content:center;color:#fff;background:rgba(20,26,36,var(--gim-op));border:2px solid rgba(120,170,220,.75);border-radius:14px;font-weight:bold;text-shadow:0 1px 2px #000;cursor:pointer}
    .gim-b.on{background:rgba(70,130,200,.9)}
    .gim-edit .gim-b{border-style:dashed;border-color:#ffd54f}
    .gim-grp{position:absolute;pointer-events:none}
    .gim-edit .gim-grp{pointer-events:auto;outline:2px dashed #ffd54f;outline-offset:3px;background:rgba(255,213,79,.08);border-radius:10px;cursor:move}
    .gim-edit .gim-grp .gim-b{pointer-events:none}
    .gim-fab{pointer-events:auto;position:absolute;width:44px;height:44px;border-radius:50%;font-size:22px}
    .gim-bar{pointer-events:auto;position:absolute;left:50%;transform:translateX(-50%);top:6px;background:rgba(12,16,24,.95);border:1px solid #ffd54f;border-radius:10px;padding:6px 8px;color:#fff;font-size:13px;text-align:center;max-width:94%}
    .gim-bar button,.gim-box button{background:#24508a;color:#fff;border:0;border-radius:6px;padding:8px 12px;margin:3px 3px;font-size:14px}
    .gim-box{pointer-events:auto;position:absolute;left:8px;right:8px;top:8px;max-height:calc(100% - 16px);overflow:auto;background:rgba(12,16,24,.97);color:#e6edf3;border:1px solid #3a4a60;border-radius:10px;padding:10px;font-size:14px;touch-action:pan-y}
    .gim-box *{touch-action:auto}
    .gim-box label{display:block;margin:6px 0}
    .gim-box input[type=text],.gim-box select{background:#1a2230;color:#fff;border:1px solid #3a4a60;border-radius:6px;padding:6px;font-size:14px}
    .gim-row{display:flex;gap:6px;align-items:center;margin:4px 0;flex-wrap:wrap}
    .gim-chips{max-height:104px;overflow:auto;border:1px solid #2c3a50;border-radius:6px;padding:3px}
    .gim-box .gim-chips button{padding:6px 9px;margin:2px;background:#1c2a40}
    .gim-box .gim-chips button.sel{background:#e0a020;color:#000}
    .gim-box button.alt{background:#3a4658}
    .gim-toast{pointer-events:none;position:absolute;left:50%;transform:translateX(-50%);bottom:90px;background:rgba(0,0,0,.88);color:#fff;padding:7px 12px;border-radius:8px;font-size:13px;max-width:90%;text-align:center}`;
  document.head.append(css);

  const root = document.createElement('div'); root.id = 'gim-root'; document.body.append(root);
  let toastEl = null, toastT = 0;
  function toast(t, ms) { if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'gim-toast'; root.append(toastEl); } toastEl.textContent = t; toastEl.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.style.display = 'none'; }, ms || 2400); }
  const safe = fn => function () { try { return fn.apply(this, arguments); } catch (e) { toast('Błąd: ' + (e && e.message)); try { console.error('[Dodatki mobilne]', e); } catch (er) { /* */ } } };

  function btn(label, w, h, cls) {
    const b = document.createElement('div'); b.className = 'gim-b ' + (cls || ''); b.textContent = label;
    b.style.width = w + 'px'; b.style.height = h + 'px'; b.style.fontSize = Math.round(Math.min(w, h) * 0.42) + 'px';
    b.addEventListener('contextmenu', e => e.preventDefault());
    return b;
  }
  function holdBtn(b, name) {
    let pid = null;
    const end = () => { if (pid === null) return; pid = null; b.classList.remove('on'); kUp(name); };
    b.addEventListener('pointerdown', safe(e => { e.preventDefault(); pid = e.pointerId; try { b.setPointerCapture(pid); } catch (er) { /* */ } b.classList.add('on'); kDown(name); }));
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('lostpointercapture', end);
    return b;
  }
  function tapBtn(b, fn) {
    let st = null;
    b.addEventListener('pointerdown', e => { e.preventDefault(); st = { x: e.clientX, y: e.clientY }; b.classList.add('on'); });
    b.addEventListener('pointerup', safe(e => { e.preventDefault(); b.classList.remove('on'); if (st && Math.abs(e.clientX - st.x) < 24 && Math.abs(e.clientY - st.y) < 24) fn(); st = null; }));
    b.addEventListener('pointercancel', () => { b.classList.remove('on'); st = null; });
    return b;
  }
  // grupa przesuwana w trybie edycji; pozycja w ułamkach ekranu
  function group(id, w, h, def, onTap) {
    const g = document.createElement('div'); g.className = 'gim-grp'; g.style.width = w + 'px'; g.style.height = h + 'px';
    const vw = innerWidth, vh = innerHeight, P = cfg.pos[id];
    let x = P ? P.x * vw : def.x, y = P ? P.y * vh : def.y;
    x = Math.max(0, Math.min(vw - w, x)); y = Math.max(0, Math.min(vh - h, y));
    g.style.left = x + 'px'; g.style.top = y + 'px';
    if (cfg.edit) {
      let st = null;
      g.addEventListener('pointerdown', e => { e.preventDefault(); st = { px: e.clientX, py: e.clientY, x: parseFloat(g.style.left), y: parseFloat(g.style.top), moved: false }; try { g.setPointerCapture(e.pointerId); } catch (er) { /* */ } });
      g.addEventListener('pointermove', e => { if (!st) return; const dx = e.clientX - st.px, dy = e.clientY - st.py; if (Math.abs(dx) + Math.abs(dy) > 8) st.moved = true; if (!st.moved) return; g.style.left = Math.max(0, Math.min(innerWidth - w, st.x + dx)) + 'px'; g.style.top = Math.max(0, Math.min(innerHeight - h, st.y + dy)) + 'px'; });
      const up = safe(() => { if (!st) return; if (st.moved) { if (cfg.snap) { const T = 30; let lx = parseFloat(g.style.left), ty = parseFloat(g.style.top); if (lx < T) lx = 0; else if (innerWidth - (lx + w) < T) lx = innerWidth - w; if (ty < T) ty = 0; else if (innerHeight - (ty + h) < T) ty = innerHeight - h; g.style.left = lx + 'px'; g.style.top = ty + 'px'; } cfg.pos[id] = { x: parseFloat(g.style.left) / innerWidth, y: parseFloat(g.style.top) / innerHeight }; save(); } else if (onTap) onTap(); st = null; });
      g.addEventListener('pointerup', up); g.addEventListener('pointercancel', () => { st = null; });
    }
    return g;
  }

  let layer = null, panelBox = null;
  function build() {
    releaseAll();
    if (layer) layer.remove();
    layer = document.createElement('div'); layer.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none'; layer.style.setProperty('--gim-op', (cfg.op / 100).toFixed(2));
    layer.className = cfg.edit ? 'gim-edit' : '';
    root.append(layer);
    const S = cfg.size, G = 6, vw = innerWidth, vh = innerHeight, M = 14;
    const fab = btn('🎮', 44, 44, 'gim-fab'); fab.style.left = '50%'; fab.style.bottom = '6px'; fab.style.marginLeft = '-22px'; fab.style.opacity = '.75';
    tapBtn(fab, () => { cfg.open = !cfg.open; cfg.edit = false; save(); closeBox(); build(); });
    layer.append(fab);
    if (!cfg.open) return;
    // krzyżak
    if (cfg.dpad) {
      const D = DIR[cfg.scheme] || DIR.arrows, W3 = S * 3 + G * 2, g = group('dpad', W3, W3, { x: M, y: vh - W3 - M });
      [['up', 1, 0, '▲'], ['left', 0, 1, '◀'], ['right', 2, 1, '▶'], ['down', 1, 2, '▼']].forEach(([d, cx, cy, ic]) => { const b = btn(ic, S, S); b.style.left = cx * (S + G) + 'px'; b.style.top = cy * (S + G) + 'px'; g.append(cfg.edit ? b : holdBtn(b, D[d])); });
      layer.append(g);
    }
    // pojedyncze przyciski, każdy osobno
    const n = cfg.slots.length;
    cfg.slots.forEach((sl, i) => {
      const empty = sl.kind === 'key' ? !sl.key : (sl.kind === 'gates' ? false : !sl.sel);
      const g = group('s' + i, S, S, { x: vw - M - S - (i % 2) * (S + G), y: vh - M - S - Math.floor(i / 2) * (S + G) }, () => openEditor(i));
      const lab = sl.label || (empty ? '+' : (sl.kind === 'key' ? sl.key : '●'));
      const b = btn(lab, S, S); b.style.fontSize = Math.round(S * (String(lab).length > 4 ? 0.22 : 0.3)) + 'px';
      if (empty && !cfg.edit) b.style.opacity = '.6';
      b.style.left = '0'; b.style.top = '0';
      if (!cfg.edit) tapBtn(b, () => {
        if (sl.kind === 'gates') openGates();
        else if (sl.kind === 'key') { if (sl.key && KEYMAP[sl.key]) tapKey(sl.key); else openEditor(i); }
        else if (sl.sel) clickGame(sl.sel);
        else pickElement((sel, txt) => { sl.sel = sel; if (!sl.label) sl.label = (txt || '').slice(0, 6); save(); build(); toast('Zapisano przycisk gry.'); });
      });
      g.append(b); layer.append(g);
    });
    // pasek górny
    if (cfg.edit) {
      const bar = document.createElement('div'); bar.className = 'gim-bar';
      bar.innerHTML = '✎ Tryb edycji – przeciągaj przyciski, dotknij przycisku akcji, żeby go ustawić<br>';
      const mkb = (t, cls, fn) => { const b = document.createElement('button'); b.textContent = t; if (cls) b.className = cls; b.addEventListener('pointerup', safe(e => { e.preventDefault(); fn(); })); return b; };
      bar.append(mkb('✔ Gotowe (zamroź)', '', () => { cfg.edit = false; save(); closeBox(); build(); }), mkb('+ Przycisk', '', () => { cfg.slots.push({ label: '', kind: 'key', key: '' }); save(); build(); openEditor(cfg.slots.length - 1); }), mkb('⚙', 'alt', () => openSettings()), mkb('↺ Układ', 'alt', () => { cfg.pos = {}; save(); build(); toast('Przywrócono domyślne rozmieszczenie.'); }));
      layer.append(bar);
    } else {
      const ed = btn('✎', 44, 44, 'gim-fab'); ed.style.top = '8px'; ed.style.right = '58px'; ed.style.opacity = '.55';
      tapBtn(ed, () => { cfg.edit = true; closeBox(); build(); });
      const gear = btn('⚙', 44, 44, 'gim-fab'); gear.style.top = '8px'; gear.style.right = '8px'; gear.style.opacity = '.55';
      tapBtn(gear, openSettings);
      layer.append(ed, gear);
    }
  }

  function closeBox() { if (panelBox) { panelBox.remove(); panelBox = null; } }
  function box(html) { closeBox(); panelBox = document.createElement('div'); panelBox.className = 'gim-box'; panelBox.innerHTML = html; root.append(panelBox); return panelBox; }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function openSettings() {
    const b = box(`<b>Dodatki mobilne – ustawienia</b>
      <label>Wielkość przycisków: <span id="gim-sv">${cfg.size}</span> px<br><input id="gim-size" type="range" min="40" max="96" step="2" value="${cfg.size}" style="width:100%"></label>
      <label>Przezroczystość: <span id="gim-ov">${cfg.op}</span>%<br><input id="gim-op" type="range" min="15" max="100" step="5" value="${cfg.op}" style="width:100%"></label>
      <div class="gim-row">Kierunki: <select id="gim-scheme"><option value="arrows"${cfg.scheme === 'arrows' ? ' selected' : ''}>strzałki</option><option value="wasd"${cfg.scheme === 'wasd' ? ' selected' : ''}>W A S D</option></select></div>
      <label><input id="gim-dpad" type="checkbox"${cfg.dpad ? ' checked' : ''}> Pokaż krzyżak kierunków</label>
      <label><input id="gim-fs" type="checkbox"${cfg.fs ? ' checked' : ''}> Pełny ekran przy pierwszym dotknięciu po wejściu do gry</label>
      <label><input id="gim-snap" type="checkbox"${cfg.snap ? ' checked' : ''}> Przyklejaj przyciski do krawędzi ekranu</label>
      <div class="gim-row"><button id="gim-full">⛶ Pełny ekran teraz</button><button id="gim-log" class="alt">🔍 Log</button></div>
      <div class="gim-row"><button id="gim-edit">✎ Tryb edycji (rozmieść przyciski)</button><button id="gim-close" class="alt">Zamknij</button></div>
      <div style="color:#8aa;font-size:12px">Krzyżak działa jak klawiatura: klawisz jest wciśnięty, dopóki trzymasz palec. Przycisk akcji wciska klawisz raz albo klika wskazany przycisk gry.</div>`);
    const q = s => b.querySelector(s);
    const upd = safe(() => { cfg.size = +q('#gim-size').value; cfg.op = +q('#gim-op').value; cfg.scheme = q('#gim-scheme').value; cfg.dpad = q('#gim-dpad').checked; cfg.fs = q('#gim-fs').checked; cfg.snap = q('#gim-snap').checked; q('#gim-sv').textContent = cfg.size; q('#gim-ov').textContent = cfg.op; save(); const keep = panelBox; build(); if (keep) root.append(keep); });
    ['#gim-size', '#gim-op'].forEach(s => q(s).addEventListener('input', upd)); ['#gim-scheme', '#gim-dpad', '#gim-fs', '#gim-snap'].forEach(s => q(s).addEventListener('change', upd));
    q('#gim-log').addEventListener('click', safe(() => { const t = document.createElement('textarea'); t.style.cssText = 'width:100%;height:140px;font-size:10px'; t.value = 'v1.3.1 ' + navigator.userAgent + '\n' + (LOG.join('\n') || '(pusto – dotknij najpierw przycisku akcji)'); b.append(t); t.select(); try { navigator.clipboard.writeText(t.value); toast('Skopiowano log.'); } catch (e) { /* */ } }));
    q('#gim-full').addEventListener('click', safe(() => { if (document.fullscreenElement) document.exitFullscreen(); else goFull(); }));
    q('#gim-edit').addEventListener('click', safe(() => { cfg.edit = true; closeBox(); build(); }));
    q('#gim-close').addEventListener('click', closeBox);
  }
  function openEditor(i) {
    const sl = cfg.slots[i]; if (!sl) return;
    const b = box(`<b>Przycisk ${i + 1}</b>
      <label>Napis (do 6 znaków)<br><input id="gim-lab" type="text" maxlength="6" value="${esc(sl.label || '')}"></label>
      <div class="gim-row"><button id="gim-tk" class="${sl.kind === 'key' ? '' : 'alt'}">⌨ Wciska klawisz</button><button id="gim-tc" class="${sl.kind === 'click' ? '' : 'alt'}">👆 Klika przycisk gry</button><button id="gim-tg" class="${sl.kind === 'gates' ? '' : 'alt'}">🚪 Lista przejść</button></div>
      <div id="gim-body"></div>
      <div class="gim-row"><button id="gim-ok">Zapisz</button><button id="gim-del" class="alt">🗑 Usuń</button><button id="gim-cancel" class="alt">Anuluj</button></div>`);
    const q = s => b.querySelector(s); let kind = sl.kind, key = sl.key || '', sel = sl.sel || '';
    function body() {
      const d = q('#gim-body'); d.textContent = '';
      q('#gim-tk').className = kind === 'key' ? '' : 'alt'; q('#gim-tc').className = kind === 'click' ? '' : 'alt'; q('#gim-tg').className = kind === 'gates' ? '' : 'alt';
      if (kind === 'gates') { const t = document.createElement('div'); t.style.margin = '6px 0'; t.textContent = 'Ten przycisk otwiera listę przejść na bieżącej mapie. Dotknięcie przejścia prowadzi tam postać (natywne „idź” gry).'; d.append(t); }
      else if (kind === 'key') {
        const info = document.createElement('div'); info.textContent = 'Wybrany klawisz: ' + (key || '— brak —'); info.style.margin = '4px 0'; d.append(info);
        const box2 = document.createElement('div'); box2.className = 'gim-chips';
        GROUPS.forEach(([gn, ks]) => { const t = document.createElement('div'); t.textContent = gn; t.style.cssText = 'font-size:11px;color:#8aa;margin:3px 2px'; box2.append(t); ks.forEach(k => { const c = document.createElement('button'); c.textContent = k; if (k === key) c.className = 'sel'; c.addEventListener('click', () => { key = k; body(); }); box2.append(c); }); });
        d.append(box2);
      } else {
        const info = document.createElement('div'); info.style.margin = '4px 0'; info.textContent = sel ? 'Wskazany przycisk: ' + sel.slice(0, 80) : 'Nie wskazano jeszcze przycisku gry.'; d.append(info);
        const pk = document.createElement('button'); pk.textContent = '🎯 Wskaż przycisk w grze'; pk.addEventListener('click', safe(() => { sl.label = q('#gim-lab').value.trim().slice(0, 6); pickElement((s, txt) => { sl.kind = 'click'; sl.sel = s; if (!sl.label) sl.label = (txt || '').slice(0, 6); save(); build(); openEditor(i); }); })); d.append(pk);
        if (sel) { const tt = document.createElement('button'); tt.className = 'alt'; tt.textContent = '▶ Test kliknięcia'; tt.addEventListener('click', safe(() => clickGame(sel))); d.append(tt); }
      }
    }
    q('#gim-tk').addEventListener('click', () => { kind = 'key'; body(); }); q('#gim-tc').addEventListener('click', () => { kind = 'click'; body(); }); q('#gim-tg').addEventListener('click', () => { kind = 'gates'; if (!q('#gim-lab').value) q('#gim-lab').value = 'Wyjścia'; body(); }); body();
    q('#gim-ok').addEventListener('click', safe(() => { sl.label = q('#gim-lab').value.trim().slice(0, 6); sl.kind = kind; sl.key = key; sl.sel = sel; save(); closeBox(); build(); }));
    q('#gim-del').addEventListener('click', safe(() => { cfg.slots.splice(i, 1); const np = {}; Object.keys(cfg.pos).forEach(k => { const m = /^s(\d+)$/.exec(k); if (!m) np[k] = cfg.pos[k]; else if (+m[1] < i) np[k] = cfg.pos[k]; else if (+m[1] > i) np['s' + (+m[1] - 1)] = cfg.pos[k]; }); cfg.pos = np; save(); closeBox(); build(); }));
    q('#gim-cancel').addEventListener('click', closeBox);
  }

  // pełny ekran: przeglądarka wymaga dotknięcia, więc włączamy go przy pierwszym dotknięciu ekranu po każdym przeładowaniu strony
  function goFull() { const d = document.documentElement; if (document.fullscreenElement || !d.requestFullscreen) return; try { const pr = d.requestFullscreen({ navigationUI: 'hide' }); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* */ } }
  if (cfg.fs) { const once = () => { window.removeEventListener('pointerup', once, true); if (cfg.fs) goFull(); }; window.addEventListener('pointerup', once, true); }

  let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!picking) build(); }, 250); });
  build();
})();
