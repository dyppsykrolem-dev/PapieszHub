// ==UserScript==
// @name         Dodatki by Papiesz
// @namespace    margonem-zmieniacz-grafik
// @version      2.203.0
// @description  Dodatki by Papiesz – zbiór dodatków do nowego interfejsu Margonem: Zmieniacz grafik przedmiotów i Minutnik respawnów (E2, Heros, Tytan).
// @homepageURL  https://github.com/dyppsykrolem-dev/PapieszHub
// @updateURL    https://raw.githubusercontent.com/dyppsykrolem-dev/PapieszHub/main/dodatki-by-papiesz.user.js
// @downloadURL  https://raw.githubusercontent.com/dyppsykrolem-dev/PapieszHub/main/dodatki-by-papiesz.user.js
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMzAiIGZpbGw9IiNmN2Q0NGMiIHN0cm9rZT0iI2I4OTAxZSIgc3Ryb2tlLXdpZHRoPSIzIi8+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMjQiIGZpbGw9IiNmZmY4ZGMiLz48ZyBmaWxsPSIjYjg5MDFlIj48cmVjdCB4PSIyOSIgeT0iOSIgd2lkdGg9IjYiIGhlaWdodD0iMzQiIHJ4PSIxIi8+PHJlY3QgeD0iMjIiIHk9IjE1IiB3aWR0aD0iMjAiIGhlaWdodD0iNSIgcng9IjEiLz48cmVjdCB4PSIxOSIgeT0iMjQiIHdpZHRoPSIyNiIgaGVpZ2h0PSI1IiByeD0iMSIvPjxyZWN0IHg9IjE2IiB5PSIzMyIgd2lkdGg9IjMyIiBoZWlnaHQ9IjUiIHJ4PSIxIi8+PC9nPjx0ZXh0IHg9IjMyIiB5PSI1NSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtd2VpZ2h0PSJib2xkIiBmb250LXNpemU9IjEzIiBmaWxsPSIjN2E1YTBhIj4yMTM3PC90ZXh0Pjwvc3ZnPg==
// @match        *://*.margonem.pl/*
// @match        *://*.margonem.com/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      margolab.pl
// @connect      margonem.pl
// @connect      www.margonem.pl
// @connect      margonem.com
// @connect      www.margonem.com
// @connect      margoworld.pl
// @connect      www.margoworld.pl
// ==/UserScript==

(function () {
  'use strict';

  // ===== Profiler wydajności (pomiar czasu, który zabierają nasze dodatki; włączany tylko na czas testu) =====
  const PERF = { on: false, m: new Map(), long: 0, frames: 0, t0: 0 };
  const perfAdd = (k, ms) => { let r = PERF.m.get(k); if (!r) { r = { ms: 0, n: 0, max: 0 }; PERF.m.set(k, r); } r.ms += ms; r.n++; if (ms > r.max) r.max = ms; };
  const PERF_L = new WeakMap();
  const perfLabel = (fn, pre) => { let l = PERF_L.get(fn); if (!l) { l = pre + ' ' + String(fn).replace(/\s+/g, ' ').slice(0, 80); PERF_L.set(fn, l); } return l; };
  const perfWrap = (fn, pre) => { const f = function () { if (!PERF.on) return fn.apply(this, arguments); const t = performance.now(); try { return fn.apply(this, arguments); } finally { perfAdd(perfLabel(fn, pre), performance.now() - t); } }; return f; };
  const __SI = window.setInterval.bind(window);
  const setInterval = (fn, ms, ...a) => typeof fn === 'function' ? __SI(perfWrap(fn, 'timer ' + ms + 'ms ·'), ms, ...a) : __SI(fn, ms, ...a);

  // ===== Ustawienia per postać =====
  // Klucze „gi_…” są zapisywane osobno dla każdej postaci (sufiks @ID postaci). Dane wspólne (pamięci podręczne MargoWorld, czasy respawnów świata) zostają globalne.
  // Postać bez własnych ustawień dziedziczy dotychczasowe (stare, wspólne) wartości, aż je zmieni.
  const GI_GLOBAL = new Set(['gi_init_v1', 'gi_drop_v1', 'gi_legtxt_v1', 'gi_lt_heroes_v2', 'gi_mw_wt_v1', 'gi_npcicon_v1', 'gi_up_icons_v1', 'gi_ks_img_v1', 'gi_ks_rank_v1', 'gi_resp_v1', 'gi_resp_learn_v1', 'gi_resp_dismissed_v1', 'gi_lt_seen_v1', 'gi_hit_off_v1']);
  const GI_GPFX = ['gi_drops_v2_', 'gi_ks_v1_', 'gi_kc_s_v1_'];
  // Wspólne ustawienia wizualne: dla wybranych dodatków klucze zapisują się bez sufiksu postaci (te same na wszystkich postaciach).
  const SHARE_KEY = 'gi_share_v1'; GI_GLOBAL.add(SHARE_KEY); GI_GLOBAL.add('gi_prof_v1');
  const SHARE_MAP = { flame: ['gi_flame_on_v1', 'gi_flame_cfg_v1'], haura: ['gi_haura_on_v1', 'gi_haura_cfg_v1'], legend: ['gi_lg_on_v1', 'gi_lg_cfg_v1'], gamefont: ['gi_gf_on_v1', 'gi_gf_cfg_v1'], cursor: ['gi_cursor_on_v1', 'gi_cursor_cfg_v1'], mapfx: ['gi_mapfx_on_v1', 'gi_mapfx_cfg_v1'], clock: ['gi_clock_on_v1', 'gi_clock_cfg_v1'], bars: ['gi_bars_on_v1', 'gi_bars_cfg_v1'], hudfx: ['gi_hudfx_on_v1', 'gi_hudfx_cfg_v1'], nicks: ['gi_nk_on_v1', 'gi_nk_cfg_v1'], itemfr: ['gi_if_on_v1', 'gi_if_cfg_v1'], bg: ['gi_bg_on_v1', 'gi_bg_cfg_v1'], dmg: ['gi_dmg_on_v1', 'gi_dmg_cfg_v1'], aura: ['gi_aura_on_v1', 'gi_aura_cfg_v1'], gt: ['gi_gt_on_v1', 'gi_gt_cfg_v1'], e2border: ['gi_e2b_on_v1', 'gi_e2b_cfg_v1'], grouphl: ['gi_gh_on_v1', 'gi_gh_cfg_v1'], mapbright: ['gi_mb_on_v1', 'gi_mb_cfg_v1'] };
  const SHARE_KEYS = {}; Object.keys(SHARE_MAP).forEach(id => SHARE_MAP[id].forEach(k => { SHARE_KEYS[k] = id; }));
  let SHARE_CFG = null;
  const shareCfg = () => { if (!SHARE_CFG) { try { SHARE_CFG = JSON.parse(window.localStorage.getItem(SHARE_KEY) || 'null') || {}; } catch (e) { SHARE_CFG = {}; } if (!SHARE_CFG.ids) SHARE_CFG.ids = {}; } return SHARE_CFG; };
  // Domyślnie wygląd (dodatki wizualne) jest wspólny dla wszystkich postaci. Jednorazowa migracja: wartości bieżącej postaci stają się wspólne.
  function shareMigrate() {
    const cfg = shareCfg(); if (cfg.v === 2) return; const c = giChar(); if (!c) return;
    Object.keys(SHARE_MAP).forEach(id => { if (cfg.ids[id] === undefined) { SHARE_MAP[id].forEach(k => { try { const v = LSX.getItem(k + '@' + c); if (v !== null) LSX.setItem(k, v); } catch (e) { /* */ } }); cfg.ids[id] = true; } });
    cfg.v = 2; try { LSX.setItem(SHARE_KEY, JSON.stringify(cfg)); } catch (e) { /* */ }
  }
  const isShared = id => { shareMigrate(); return shareCfg().ids[id] !== false; };
  let GI_CHAR = '';
  function giChar() {
    if (GI_CHAR) return GI_CHAR;
    try { const m = /(?:^|;\s*)mchar_id=(\d+)/.exec(document.cookie); if (m) { GI_CHAR = m[1]; return GI_CHAR; } } catch (e) { /* */ }
    try { const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window, id = w.Engine && w.Engine.hero && w.Engine.hero.d && w.Engine.hero.d.id; if (id) GI_CHAR = String(id); } catch (e) { /* */ }
    return GI_CHAR;
  }
  function lsKey(k) { if (k.indexOf('gi_') !== 0 || GI_GLOBAL.has(k) || GI_GPFX.some(x => k.indexOf(x) === 0)) return k; if (SHARE_KEYS[k] && isShared(SHARE_KEYS[k])) return k; const c = giChar(); return c ? k + '@' + c : k; }
  const LSX = window.localStorage;
  const lsGet = k => { const sk = lsKey(k); let v = LSX['getItem'](sk); if (v === null && sk !== k) v = LSX['getItem'](k); return v; };
  const lsSet = (k, v) => LSX['setItem'](lsKey(k), v);
  const lsDel = k => LSX['removeItem'](lsKey(k));
  // Włącza/wyłącza wspólne ustawienia dodatku. Włączenie: wartości tej postaci stają się wspólne. Wyłączenie: ta postać zachowuje obecny wygląd jako własny.
  function setShare(id, on) {
    const c = giChar(), cfg = shareCfg(); shareMigrate(); if (!SHARE_MAP[id] || (cfg.ids[id] !== false) === !!on) return;
    SHARE_MAP[id].forEach(k => { try {
      if (on) { const v = c ? LSX.getItem(k + '@' + c) : null; if (v !== null) LSX.setItem(k, v); }
      else { const v = LSX.getItem(k); if (c && v !== null) LSX.setItem(k + '@' + c, v); }
    } catch (e) { /* */ } });
    cfg.ids[id] = !!on; try { LSX.setItem(SHARE_KEY, JSON.stringify(cfg)); } catch (e) { /* */ }
  }

  const RULES_KEY = 'gi_rules_v1';
  try {
    if (!lsGet('gi_init_v1')) {
      const fresh = !Object.keys(localStorage).some(k => k.indexOf('gi_') === 0);
      ['gi_on_v1', 'gi_resp_on_v1', 'gi_drops_on_v1', 'gi_relog_on_v1', 'gi_flame_on_v1'].forEach(k => { if (lsGet(k) === null) lsSet(k, fresh ? '0' : '1'); });
      if (fresh && lsGet('gi_theme_v1') === null) lsSet('gi_theme_v1', 'game');
      lsSet('gi_init_v1', '1');
    }
  } catch (e) {  }
  const ON_KEY = 'gi_on_v1';
  const SCOPES = { id: 'tylko ten egzemplarz (zalecane)', name: 'wszystkie o tej nazwie', icon: 'wszystkie o tej grafice' };

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); kids.forEach(k => n.append(k)); return n; };
  const safe = (fn, fb) => { try { const r = fn(); return r === undefined ? fb : r; } catch (e) { return fb; } };
  const log = (...a) => console.log('%c[Zmieniacz grafik]', 'color:#4fc3f7;font-weight:bold', ...a);
  const W = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
  // oryginalny requestAnimationFrame zapisany na starcie – nakładki dodatków rysują się niezależnie od limitu FPS z Margo Booster
  const RAF0 = (W.requestAnimationFrame || window.requestAnimationFrame).bind(W), giRaf = cb => RAF0(perfWrap(cb, 'klatka ·'));
  const GI_ERRS = []; try { window.addEventListener('error', e => { GI_ERRS.push(String(e.message || '').slice(0, 160) + ' @' + String(e.filename || '').slice(-50) + ':' + (e.lineno || '')); if (GI_ERRS.length > 12) GI_ERRS.shift(); }, true); } catch (e) { /* */ }
  const DRW = { on: false, box: null };
  try {
    const CP = W.CanvasRenderingContext2D && W.CanvasRenderingContext2D.prototype;
    if (CP && !CP.drawImage.__giDW) {
      const od = CP.drawImage;
      const nd = function () {
        if (DRW.on && !DRW.box) {
          try {
            const a = arguments, n = a.length; let dx, dy, dw, dh;
            if (n >= 9) { dx = a[5]; dy = a[6]; dw = a[7]; dh = a[8]; } else if (n >= 5) { dx = a[1]; dy = a[2]; dw = a[3]; dh = a[4]; } else { dx = a[1]; dy = a[2]; dw = a[0].width || 0; dh = a[0].height || 0; }
            if (dh >= 16 && dw >= 8) { const t = this.getTransform ? this.getTransform() : { a: 1, c: 0, e: 0, b: 0, d: 1, f: 0 }, cx = dx + dw / 2; DRW.box = { x: t.a * cx + t.c * dy + t.e, top: t.b * cx + t.d * dy + t.f, bot: t.b * cx + t.d * (dy + dh) + t.f, cw: this.canvas ? this.canvas.width : 0 };
              if (!t.b && !t.c) { const im = a[0], x0 = t.a * dx + t.e, x1 = t.a * (dx + dw) + t.e; DRW.box.img = im; DRW.box.fl = t.a < 0; DRW.box.l = Math.min(x0, x1); DRW.box.t = t.d * dy + t.f; DRW.box.w = Math.abs(x1 - x0); DRW.box.h = Math.abs(t.d * dh);
                if (n >= 9) { DRW.box.sx = a[1]; DRW.box.sy = a[2]; DRW.box.sw = a[3]; DRW.box.sh = a[4]; } else { DRW.box.sx = 0; DRW.box.sy = 0; DRW.box.sw = im.width || dw; DRW.box.sh = im.height || dh; } } }
          } catch (e) {  }
        }
        return od.apply(this, arguments);
      };
      nd.__giDW = true; CP.drawImage = nd;
    }
  } catch (e) {  }
  // Wiele dodatków może podpiąć się pod rysowanie tego samego obiektu: każdy ma własny klucz, wszystkie wywołania dostają ten sam obrys sprite'a.
  const hasHk = (o, k) => !!(o && typeof o.draw === 'function' && o.draw.__cbs && o.draw.__cbs.has(k));
  function hookDraw(o, cb, key) {
    key = key || '_'; if (!o || typeof o.draw !== 'function') return false;
    if (o.draw.__cbs) { o.draw.__cbs.set(key, cb); return true; }
    if (o.draw.__giDW) return false;
    const orig = o.draw, cbs = new Map([[key, cb]]);
    const wr = function () { DRW.on = true; DRW.box = null; try { return orig.apply(this, arguments); } finally { DRW.on = false; const bx = DRW.box; if (bx) cbs.forEach((f, k) => { const t0 = PERF.on ? performance.now() : 0; try { f(bx); } catch (e) { /* */ } if (PERF.on) perfAdd('rysowanie postaci/potwora · ' + k, performance.now() - t0); }); } };
    wr.__giDW = true; wr.__cbs = cbs; try { o.draw = wr; return true; } catch (e) { return false; }
  }
  const HERO_SEEN = { b: null, t: 0, cbs: [] };
  function hookHero() { try { const hh = W.Engine && W.Engine.hero; if (hh && typeof hh.draw === 'function' && !hasHk(hh, 'hero')) hookDraw(hh, b => { HERO_SEEN.b = b; HERO_SEEN.t = performance.now(); if (HERO_SEEN.cbs) HERO_SEEN.cbs.forEach(f => { try { f(); } catch (e) { /* */ } }); }, 'hero'); } catch (e) { /* */ } }
  // Stabilny punkt odniesienia (stopy bohatera w jednostkach płótna gry): mediana z ostatnich klatek różnicy
  // (pozycja sprite'a − pozycja bohatera na mapie). Eliminuje drgania wynikające z różnej wielkości klatek animacji chodzenia.
  const HANC = { ax: [], ay: [], t: -1 };
  function heroAnchor(hb, rx, ry) {
    if (HANC.t !== HERO_SEEN.t) { HANC.t = HERO_SEEN.t; HANC.ax.push(hb.x); HANC.ay.push(hb.bot); if (HANC.ax.length > 7) { HANC.ax.shift(); HANC.ay.shift(); } }
    const med = a => { const c = a.slice().sort((p, q) => p - q); return c[c.length >> 1]; };
    return { x: med(HANC.ax), y: med(HANC.ay) };
  }
  // Śledzenie kamery po stałych obiektach: sprite'y kilku pobliskich NPC-ów są rysowane dokładnie tam, gdzie kamera jest w tej klatce.
  // Różnica (faktyczna pozycja − pozycja liczona z bohatera) po odjęciu wolnozmiennej średniej to drgania, które odejmujemy od markerów respawnów.
  // Dokładna kamera gry: Engine.map.offset = [px, py]; środek kafla (x,y) leży na ekranie w (x*32+16−off[0], (y+1)*32−off[1]) (u dołu kafla).
  function camOff() { try { const o = W.Engine.map.offset; if (o && isFinite(o[0]) && isFinite(o[1])) return o; } catch (e) { /* */ } return null; }
  const CAM = { refs: new Map(), t: 0, fT: -1, j: { dx: 0, dy: 0 } };
  function camJitter(an, rx, ry) {
    const now = performance.now();
    if (now - CAM.t > 500) {
      CAM.t = now; const raw = safe(() => W.Engine.npcs.check(), null) || {}, hd = safe(() => W.Engine.hero.d, null); if (!hd) return CAM.j;
      const arr = Object.values(raw).map(wo => ({ wo, n: wo && wo.d })).filter(q => q.n && typeof q.n.x === 'number' && q.wo && typeof q.wo.draw === 'function').sort((a, b) => Math.hypot(a.n.x - hd.x, a.n.y - hd.y) - Math.hypot(b.n.x - hd.x, b.n.y - hd.y)).slice(0, 4);
      const keep = new Set(); arr.forEach(q => { const id = String(q.n.id != null ? q.n.id : q.n.x + ',' + q.n.y); keep.add(id); let r = CAM.refs.get(id); if (!r) { r = { n: q.n, b: null, t: 0, cs: null }; CAM.refs.set(id, r); } r.n = q.n; if (!hasHk(q.wo, 'cam')) hookDraw(q.wo, b => { r.b = b; r.t = performance.now(); }, 'cam'); });
      CAM.refs.forEach((r, k) => { if (!keep.has(k) && now - r.t > 2000) CAM.refs.delete(k); });
    }
    if (CAM.fT === HERO_SEEN.t) return CAM.j; CAM.fT = HERO_SEEN.t;
    let sx = 0, sy = 0, c = 0;
    CAM.refs.forEach(r => {
      const b = r.b; if (!b || !b.img || now - r.t > 60) return;
      const ex = b.l + b.w / 2 - (an.x + (r.n.x - rx) * 32), ey = b.t + b.h - (an.y + (r.n.y - ry) * 32);
      if (!r.cs || Math.abs(ex - r.cs.x) > 40 || Math.abs(ey - r.cs.y) > 40) r.cs = { x: ex, y: ey };
      sx += ex - r.cs.x; sy += ey - r.cs.y; c++; r.cs.x = r.cs.x * 0.97 + ex * 0.03; r.cs.y = r.cs.y * 0.97 + ey * 0.03;
    });
    CAM.j = c ? { dx: sx / c, dy: sy / c } : { dx: 0, dy: 0 }; CAM.c = c; CAM.nr = CAM.refs.size; return CAM.j;
  }
  let _mut = 0;
  try { new MutationObserver(() => { _mut++; }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) { /* */ }
  const _gate = {};
  function mutGate(k, maxAge) {
    if (document.hidden) return false;
    const n = performance.now(), g = _gate[k] || (_gate[k] = { m: -1, t: 0 });
    if (g.m !== _mut || n - g.t > maxAge) { g.m = _mut; g.t = n; return true; }
    return false;
  }
  const _bt = { t: 0, v: false };
  function inBattle() {
    const n = performance.now(); if (n - _bt.t < 250) return _bt.v; _bt.t = n;
    let v = false;
    try {
      const b = W.Engine && W.Engine.battle; v = !!(b && (b.show === true || b.isBattle === true || b.active === true || b.battleStarted === true));
      if (!v) { const e = document.querySelector('.battle-controller,.battle-interface,.fight-window,[class*="battle-window" i],[class*="battle_window" i]'); v = !!(e && e.offsetParent !== null); }
    } catch (e) {  }
    return (_bt.v = v);
  }

  let rules = [];
  try { rules = JSON.parse(lsGet(RULES_KEY) || '[]'); if (!Array.isArray(rules)) rules = []; } catch (e) { rules = []; }
  let enabled = lsGet(ON_KEY) !== '0';
  const RESP_ON_KEY = 'gi_resp_on_v1';
  let respEnabled = (() => { try { return lsGet(RESP_ON_KEY) !== '0'; } catch (e) { return true; } })();
  let onCbRef = null;
  const saveRules = () => { try { lsSet(RULES_KEY, JSON.stringify(rules)); } catch (e) { setStatus('Nie udało się zapisać (pełna pamięć przeglądarki?).'); } };

  function cleanUrl(s) {
    s = String(s || '').trim();
    try { const u = new URL(s); if (u.protocol === 'https:' || u.protocol === 'http:') return u.href; } catch (e) {  }
    return /^data:image\/(png|gif|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(s) ? s : null;
  }

  const ID_RE = /(?:^|\s)item-id-(\d+)(?:\s|$)/;
  const itemNodeOf = t => { for (let n = t, g = 0; n && n.nodeType === 1 && g < 12; n = n.parentElement, g++) if (typeof n.className === 'string' && ID_RE.test(n.className)) return n; return null; };
  const idOf = node => { const c = typeof node.className === 'string' ? node.className : ''; const m = ID_RE.exec(c); return m ? m[1] : null; };

  function itemData(id) {
    const it = safe(() => W.Engine.items, null);
    if (!it) return null;
    let r = safe(() => it.getItemById && it.getItemById(id), null);
    if (!r) { const src = it.items || it.allItems || it.itemsData || it.fetchedItems; if (src) r = src[id]; }
    if (!r) {
      const all = safe(() => it.getAllItems && it.getAllItems(), null);
      if (all) r = (Array.isArray(all) ? all : Object.values(all)).find(x => String((x && x.d ? x.d : x).id) === String(id));
    }
    return r ? (r.d || r) : null;
  }

  const bgUrlOf = (node, pseudo) => {
    const bg = getComputedStyle(node, pseudo || null).backgroundImage;
    const m = /url\(["']?(.*?)["']?\)/.exec(bg || '');
    return m ? m[1] : '';
  };
  const isOurs = t => (t.id && t.id.startsWith('gi-')) || t.classList.contains('gi-overlay');
  const area = t => { const r = t.getBoundingClientRect(); return r.width * r.height; };

  const NOT_ICON = /highlight|notice|frame|overlay|border|amount|badge|stack/i;
  const clsOf = t => (typeof t.className === 'string' ? t.className : '');
  function findIcon(node) {
    const kids = [...node.querySelectorAll('*')].filter(t => !isOurs(t) && area(t) > 4);
    const byClass = kids.find(t => /(^|\s)(canvas-icon|icon)(\s|$)/.test(clsOf(t)));
    if (byClass) return byClass;
    const pool = kids.filter(t => !NOT_ICON.test(clsOf(t)) && (t.tagName === 'CANVAS' || t.tagName === 'IMG' || bgUrlOf(t)));
    pool.sort((a, b) => area(b) - area(a));
    return pool[0] || null;
  }

  function cleanOldInline() {
    if (!rules.length) return;
    const urls = rules.map(r => r.url);
    document.querySelectorAll('[class*="item-id-"] *').forEach(t => {
      const bg = t.style && t.style.backgroundImage;
      if (bg && urls.some(u => bg.includes(u))) {
        ['background-image', 'background-size', 'background-position', 'background-repeat'].forEach(p => t.style.removeProperty(p));
      }
    });
  }

  function iconKeyOf(node, icon) {
    icon = icon || findIcon(node);
    if (!icon) return bgUrlOf(node) || '';
    if (icon.tagName === 'IMG') return icon.getAttribute('src') || '';
    if (icon.tagName === 'CANVAS') return '';
    return bgUrlOf(icon);
  }

  const overlays = new Map();

  function placeOverlay(st, node, url) {
    const { img, icon } = st;
    if (img.getAttribute('src') !== url) img.setAttribute('src', url);
    if (icon) {
      if (img.previousSibling !== icon) icon.after(img);
      img.style.cssText =
        `position:absolute;left:${icon.offsetLeft}px;top:${icon.offsetTop}px;` +
        `width:${icon.offsetWidth}px;height:${icon.offsetHeight}px;` +
        'object-fit:contain;pointer-events:none;margin:0;padding:0;border:0;';
      if (!st.hid) { st.prevVis = icon.style.visibility; icon.style.setProperty('visibility', 'hidden', 'important'); st.hid = true; }
    } else {
      if (img.parentNode !== node) node.append(img);
      if (getComputedStyle(node).position === 'static' && !st.madeRelative) { node.style.position = 'relative'; st.madeRelative = true; }
      img.style.cssText = 'position:absolute;left:3px;top:3px;right:3px;bottom:3px;width:calc(100% - 6px);height:calc(100% - 6px);object-fit:contain;pointer-events:none;';
    }
  }

  function removeOverlay(node) {
    const st = overlays.get(node);
    if (!st) return;
    st.img.remove();
    if (st.icon && st.hid) { if (st.prevVis) st.icon.style.visibility = st.prevVis; else st.icon.style.removeProperty('visibility'); }
    if (st.madeRelative) node.style.position = '';
    overlays.delete(node);
  }

  function ruleFor(node, icon) {
    const id = idOf(node);
    const data = id ? itemData(id) : null;
    const key = (data && data.icon) || iconKeyOf(node, icon);
    // pierwszeństwo: reguła dla konkretnego egzemplarza > po nazwie > po grafice (niezależnie od kolejności dodawania)
    return rules.find(r => r.scope === 'id' && id && String(r.key) === String(id)) ||
      rules.find(r => r.scope === 'name' && data && data.name === r.key) ||
      rules.find(r => r.scope === 'icon' && key && (r.key === key || key.endsWith(r.key) || r.key.endsWith(key))) || null;
  }

  function sweep() {
    cleanOldInline();
    const live = new Set();
    if (enabled && rules.length) {
      document.querySelectorAll('[class*="item-id-"]').forEach(node => {
        if (isOurs(node)) return;
        let st = overlays.get(node);
        let icon = st && st.icon && node.contains(st.icon) ? st.icon : findIcon(node);
        const r = ruleFor(node, st && st.icon ? null : icon);
        if (!r) return;
        if (!st) { st = { img: el('img', { className: 'gi-overlay', draggable: false }), icon: null }; overlays.set(node, st); }
        if (st.icon !== icon) {
          if (st.icon && st.hid) st.icon.style.removeProperty('visibility');
          st.hid = false; st.icon = icon;
        }
        placeOverlay(st, node, r.url);
        live.add(node);
      });
    }
    [...overlays.keys()].forEach(node => { if (!live.has(node) || !node.isConnected) removeOverlay(node); });
  }

  function describeTree(node, depth, out) {
    const cs = getComputedStyle(node), r = node.getBoundingClientRect();
    const cls = typeof node.className === 'string' && node.className.trim() ? '.' + node.className.trim().split(/\s+/).join('.') : '';
    const bg = bgUrlOf(node);
    out.push('  '.repeat(depth) + node.tagName.toLowerCase() + cls + ` ${Math.round(r.width)}x${Math.round(r.height)}` +
      ` pos=${cs.position} z=${cs.zIndex}` + (bg ? ` bg=${bg.slice(0, 90)}` : '') +
      (node.tagName === 'IMG' ? ` src=${(node.getAttribute('src') || '').slice(0, 90)}` : ''));
    ['::before', '::after'].forEach(p => {
      const pbg = bgUrlOf(node, p);
      if (pbg) out.push('  '.repeat(depth + 1) + p + ` bg=${pbg.slice(0, 90)}`);
    });
    if (depth < 4) [...node.children].forEach(c => { if (!isOurs(c)) describeTree(c, depth + 1, out); });
    return out;
  }

  let picking = false, hl = null, sel = null, selNode = null;
  const clearHl = () => { if (hl) { hl.style.outline = ''; hl = null; } };

  function stopPick() {
    picking = false; clearHl();
    if (pickBtn) pickBtn.textContent = '🎯 Wybierz przedmiot';
  }

  ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchend'].forEach(ev => document.addEventListener(ev, e => {
    if (!picking) return;
    if (e.target.closest && e.target.closest('#gi-panel, #gi-btn')) return;
    e.preventDefault(); e.stopPropagation();
    if (ev !== 'click') return;
    const node = itemNodeOf(e.target);
    if (!node) { setStatus('To nie wygląda na przedmiot – spróbuj kliknąć wprost na ikonę.'); return; }
    selectItem(node);
    stopPick();
  }, true));

  document.addEventListener('mouseover', e => {
    if (!picking) return;
    clearHl();
    const node = itemNodeOf(e.target);
    if (node) { node.style.outline = '2px dashed #4fc3f7'; hl = node; }
  }, true);

  function selectItem(node) {
    const id = idOf(node);
    const data = id ? itemData(id) : null;
    selNode = node;
    sel = { id, name: data && data.name, icon: (data && data.icon) || iconKeyOf(node) };
    log('wybrano', sel, 'dane z gry:', data);
    selBox.textContent = `Wybrano: ${sel.name || '(nazwa nieznana)'}  [id ${sel.id || '?'}]\nIkona: ${sel.icon || '(nie wykryto)'}`;
    if (scopeSel) scopeSel.value = sel.id ? 'id' : (sel.name ? 'name' : 'icon');   // domyślnie tylko ten egzemplarz
    setStatus('Wklej link do obrazka i kliknij „Zastosuj”.');
  }

  const ML = 'https://margolab.pl';
  const CATS = [
    { v: '', t: 'Zwykły', path: '/monsters' },
    { v: 'elite-i', t: 'Elita I', path: '/monsters/elite-i' },
    { v: 'elite-ii', t: 'Elita II', path: '/monsters/elite-ii' },
    { v: 'elite-iii', t: 'Elita III', path: '/monsters/elite-iii' },
    { v: 'heroes', t: 'Heros', path: '/monsters/heroes' },
    { v: 'giants', t: 'Kolos', path: '/monsters/giants' },
    { v: 'titans', t: 'Tytan', path: '/monsters/titans' }
  ];
  const catByWt = wt => wt >= 100 ? 'titans' : wt >= 80 ? 'heroes' : wt >= 30 ? 'elite-iii' : wt >= 20 ? 'elite-ii' : wt >= 1 ? 'elite-i' : '';

  const DROP_KEY = 'gi_drop_v1', DROP_TTL = 7 * 24 * 3600 * 1000;
  let dropCache = {};
  try { dropCache = JSON.parse(lsGet(DROP_KEY) || '{}') || {}; } catch (e) { dropCache = {}; }
  const saveDropCache = () => { try { lsSet(DROP_KEY, JSON.stringify(dropCache)); } catch (e) { dropCache = {}; } };

  function httpGet(url) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest === 'function') {
        GM_xmlhttpRequest({
          method: 'GET', url, timeout: 15000,
          onload: r => (r.status >= 200 && r.status < 300) ? resolve(r.responseText) : reject(new Error('HTTP ' + r.status)),
          onerror: () => reject(new Error('błąd sieci albo brak zgody Tampermonkey na połączenie z tym serwisem')),
          ontimeout: () => reject(new Error('przekroczono czas oczekiwania'))
        });
      } else {
        fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(resolve, reject);
      }
    });
  }

  const normName = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

  const MW = 'https://www.margoworld.pl';
  let MW_LAST_ROW = '';

  async function mwSearch(name, lvl) {
    const url = `${MW}/npc?name=${encodeURIComponent(name)}&minLvl=${lvl || ''}&maxLvl=${lvl || ''}&wt=&type=1`;
    const doc = new DOMParser().parseFromString(await httpGet(url), 'text/html');
    const items = [], seen = new Set();
    doc.querySelectorAll('a[href*="/npc/view/"]').forEach(a => {
      const m = /\/npc\/view\/(\d+)\/?([^\/?#]*)/.exec(a.getAttribute('href') || '');
      const text = (a.textContent || '').replace(/\s+/g, ' ').trim();
      const lm = /^(.*?)\s*\((\d+)\s*lvl\)/i.exec(text);
      if (!m || !lm || seen.has(m[1])) return;
      seen.add(m[1]);
      const row = a.closest('tr');
      const rt = row ? String(row.textContent || '').toLowerCase() : '';
      const rk = row ? [/tytan/, /kolos/, /heros/, /elita iii/, /elita ii/, /elita/, /zwykł\w*/].map(r => r.exec(rt)).find(Boolean) : null;
      let img = ''; try { const im = (row || a).querySelector('img'); const sr = im && (im.getAttribute('data-src') || im.getAttribute('src') || ''); if (sr) img = new URL(sr, MW + '/').href; if (row) MW_LAST_ROW = row.innerHTML.replace(/\s+/g, ' ').slice(0, 500); } catch (e) { /* */ }
      items.push({ exact: normName(lm[1]) === normName(name) && (!lvl || Number(lm[2]) === lvl), id: m[1], name: lm[1].trim(), lvl: Number(lm[2]), rank: rk ? rk[0] : '', img, url: `${MW}/npc/view/${m[1]}/${m[2]}` });
    });
    const want = normName(name);
    let matches = items.filter(i => normName(i.name) === want && (!lvl || i.lvl === lvl));
    if (!matches.length) matches = items.filter(i => normName(i.name) === want);
    if (!matches.length) matches = items.filter(i => normName(i.name).includes(want) || want.includes(normName(i.name)));
    if (!matches.length && items.length === 1) matches = items;
    return { items, matches };
  }

  function parseMwNpc(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const body = ((doc.body && doc.body.textContent) || '').replace(/\s+/g, ' ');
    let rm = /Czas respawnu\s*:?\s*([\d\shmin:\-–]+?)\s*(?=[A-ZĄĆĘŁŃÓŚŹŻ])/.exec(body);
    if (!rm || !parseDur(rm[1])) rm = /(?:respawn\w*|odradza\w*|odrodz\w*)[^\d]{0,25}((?:\d+\s*(?:h|godz\w*|min\w*|m|sek\w*|s)\b\.?\s*){1,3}|\d{1,2}:\d{2}(?::\d{2})?)/i.exec(body);
    const groups = [], seen = new Set();
    let current = '';
    doc.querySelectorAll('h2,h3,h4,h5,h6,a[href*="/item/view/"]').forEach(n => {
      if (/^H[2-6]$/.test(n.tagName)) { current = (n.textContent || '').replace(/\s+/g, ' ').trim(); return; }
      const m = /\/item\/view\/(\d+)\/?([^\/?#]*)/.exec(n.getAttribute('href') || '');
      if (!m || seen.has(m[1])) return;
      const img = n.querySelector('img');
      let name = ((n.textContent || '').trim() || n.getAttribute('title') || (img && img.alt) || m[2].replace(/-/g, ' ')).replace(/\s+/g, ' ').trim();
      if (/^\/?item\/view\//i.test(name)) name = ((img && img.alt) || n.getAttribute('title') || m[2].replace(/-/g, ' ')).replace(/\s+/g, ' ').trim();
      let tipJ = null; try { const te = n.querySelector('[data-itemtip]') || (n.hasAttribute('data-itemtip') ? n : null); if (te) { const tj = JSON.parse(te.getAttribute('data-itemtip')); if (tj && typeof tj === 'object') { tipJ = { name: tj.name, icon: tj.icon, stat: tj.stat, pr: tj.pr, cl: tj.cl }; if (tj.name) name = String(tj.name); } } } catch (e) { /* */ }
      if (!name) return;
      let iu = ''; try {
        let sr = img && (img.getAttribute('data-src') || img.getAttribute('src') || '');
        if (!sr) { const bgn = [n, ...n.querySelectorAll('*')].find(x => /url\(/i.test(x.getAttribute('style') || '')); const bm = bgn && /url\(["']?([^"')]+)["']?\)/i.exec(bgn.getAttribute('style') || ''); if (bm) sr = bm[1]; }
        if (!sr) { const dx = [n, ...n.querySelectorAll('[data-src],[data-img],[data-icon]')].map(x => x.getAttribute('data-src') || x.getAttribute('data-img') || x.getAttribute('data-icon')).find(Boolean); if (dx) sr = dx; }
        if (!sr && tipJ && tipJ.icon) sr = 'https://micc.garmory-cdn.cloud/obrazki/itemy/' + tipJ.icon;
        if (sr) iu = new URL(sr, MW + '/').href;
      } catch (e) { /* */ }
      seen.add(m[1]);
      let g = groups.find(x => x.title === current);
      if (!g) { g = { title: current, items: [] }; groups.push(g); }
      g.items.push({ id: m[1], slug: m[2], name, img: iu, tip: tipJ });
    });
    const spots = [], hs = [...doc.querySelectorAll('h1,h2,h3,h4,h5,h6')].find(h => /podobne/i.test(h.textContent || ''));
    doc.querySelectorAll('a[href*="/world/view/"]').forEach(a => {
      if (hs && (hs.compareDocumentPosition(a) & 4)) return;
      let c = a;
      for (let i = 0; i < 3 && c; i++) {
        let nn = c.nextSibling, txt = '';
        while (nn && txt.length < 300) { if (nn.nodeType === 1 && nn.querySelector && (nn.matches('a[href*="/world/view/"]') || nn.querySelector('a[href*="/world/view/"]'))) break; txt += nn.textContent || ''; nn = nn.nextSibling; }
        if (/^\s*:?\s*\(\s*\d{1,3}\s*[,;]\s*\d{1,3}\s*\)/.test(txt)) { const re = /\(\s*(\d{1,3})\s*[,;]\s*(\d{1,3})\s*\)/g, nm = (a.textContent || '').replace(/\s+/g, ' ').trim(); let mm, lastEnd = -1; while ((mm = re.exec(txt))) { if (lastEnd >= 0 && /[^\s,;]/.test(txt.slice(lastEnd, mm.index))) break; spots.push({ map: nm, x: Number(mm[1]), y: Number(mm[2]) }); lastEnd = re.lastIndex; } break; }
        c = c.parentElement;
      }
    });
    const h1 = doc.querySelector('h1');
    const title = h1 ? (h1.textContent || '').replace(/\s*\(\d+\s*lvl\)\s*/i, ' ').replace(/\s+/g, ' ').trim() : '';
    return { title, respawn: rm ? rm[1].trim() : '', groups, spots, v: 3 };
  }

  async function mwNpc(m) {
    const key = 'mw' + m.id, c = dropCache[key];
    if (c && c.data && c.data.v === 3 && Date.now() - c.t < DROP_TTL) return c.data;
    const data = parseMwNpc(await httpGet(m.url));
    if (data.groups.some(g => g.items.length)) { dropCache[key] = { t: Date.now(), data }; saveDropCache(); }
    return data;
  }

  const RESP_KEY = 'gi_resp_v1', LEARN_KEY = 'gi_resp_learn_v1', RCFG_KEY = 'gi_resp_cfg_v1';
  const readLS = (k, d) => { try { const v = JSON.parse(lsGet(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const writeLS = (k, v) => { try { lsSet(k, JSON.stringify(v)); } catch (e) {  } };

  function parseDur(text) {
    const t = String(text || '').toLowerCase();
    let s = 0, hit = false, m;
    if ((m = /(\d+)\s*(?:h|godz)/.exec(t))) { s += Number(m[1]) * 3600; hit = true; }
    if ((m = /(\d+)\s*(?:min|m\b)/.exec(t))) { s += Number(m[1]) * 60; hit = true; }
    if ((m = /(\d+)\s*(?:sek|s\b)/.exec(t))) { s += Number(m[1]); hit = true; }
    if (hit) return s;
    if ((m = /(\d+):(\d{2})(?::(\d{2}))?/.exec(t))) return m[3] ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : Number(m[1]) * 3600 + Number(m[2]) * 60;
    return 0;
  }
  const pad2 = n => String(n).padStart(2, '0');
  const fmtClock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600); return (h ? h + ':' + pad2(Math.floor(s / 60) % 60) : pad2(Math.floor(s / 60))) + ':' + pad2(s % 60); };
  const fmtDur = s => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return (h ? h + ' h ' : '') + (m || !h ? m + ' min' : '').trim(); };
  const rankOf = wt => { const c = CATS.find(x => x.v === catByWt(wt)); return c ? c.t : 'Potwór'; };
  const RANK_COLORS = { titans: '#e74c3c', heroes: '#e67e22', 'elite-iii': '#9b59b6', 'elite-ii': '#3498db', 'elite-i': '#2ecc71' };
  const npcType = wt => ({ color: RANK_COLORS[catByWt(wt)] || '#bdc3c7' });
  const RANK_TAG_COLORS = { E: '#8bc34a', E2: '#ff9800', E3: '#ba68c8', H: '#c39bff', T: '#ef5350', K: '#4fc3f7', '☠': '#b0bec5' };
  const TAG_BY_CAT = { titans: 'T', heroes: 'H', 'elite-iii': 'E3', 'elite-ii': 'E2', 'elite-i': 'E' };
  function rankTag(e) {
    if (e.kind === 'death') return '☠';
    const r = String(e.rank || '').toLowerCase();
    if (/kolos/.test(r)) return 'K';
    if (/tytan/.test(r)) return 'T';
    if (/heros/.test(r)) return 'H';
    if (/elita iii/.test(r)) return 'E3';
    if (/elita ii/.test(r)) return 'E2';
    if (/elita/.test(r)) return 'E';
    return TAG_BY_CAT[catByWt(e.wt || 0)] || '';
  }
  const rankColor = tag => RANK_TAG_COLORS[tag] || '#cfd8dc';
  const tidyRank = s => { const t = String(s || '').trim(); return t.charAt(0).toUpperCase() + t.slice(1).replace(/\s(i{1,3})$/i, x => x.toUpperCase()); };

  let respAudio = null;
  function respBeep(freq, dur) {
    try {
      respAudio = respAudio || new (window.AudioContext || window.webkitAudioContext)();
      const o = respAudio.createOscillator(), g = respAudio.createGain();
      o.frequency.value = freq; g.gain.value = 0.08;
      o.connect(g); g.connect(respAudio.destination);
      o.start(); o.stop(respAudio.currentTime + dur);
    } catch (e) {  }
  }

  const FIRE_SOUNDS = [['none', 'Brak dźwięku'], ['ding', 'Ding (krótki)'], ['chime', 'Dzwoneczki (3 tony w górę)'], ['bell', 'Dzwon'], ['alarm', 'Alarm (dwutonowy)'], ['ping2', 'Podwójny ping'], ['fanfare', 'Fanfara'], ['crackle', 'Trzask palącego się drewna']];
  function playFireSound(kind, vol) {
    if (!kind || kind === 'none') return;
    try {
      respAudio = respAudio || new (window.AudioContext || window.webkitAudioContext)();
      const ctx = respAudio; if (ctx.state === 'suspended') ctx.resume();
      const master = ctx.createGain(); master.gain.value = Math.min(1, Math.max(0.02, Number(vol) || 0.5)) * 0.35; master.connect(ctx.destination);
      const tone = (f, t0, d, type, v) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + t0;
        o.type = type || 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 1, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02);
      };
      if (kind === 'ding') tone(988, 0, 0.45, 'sine');
      else if (kind === 'chime') [[659, 0], [784, 0.13], [988, 0.26]].forEach(([f, t]) => tone(f, t, 0.5, 'sine'));
      else if (kind === 'bell') { tone(523, 0, 1.3, 'sine'); tone(1046, 0, 0.9, 'sine', 0.5); tone(1568, 0, 0.6, 'sine', 0.25); }
      else if (kind === 'alarm') [0, 0.22, 0.44, 0.66].forEach((t, i) => tone(i % 2 ? 620 : 880, t, 0.2, 'square', 0.6));
      else if (kind === 'ping2') [0, 0.18].forEach(t => tone(1319, t, 0.16, 'triangle'));
      else if (kind === 'crackle') {
        const sr = ctx.sampleRate, len = Math.floor(sr * 1.3), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 14; }
        const rum = ctx.createBufferSource(); rum.buffer = buf;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
        const rg = ctx.createGain(); const t0 = ctx.currentTime;
        rg.gain.setValueAtTime(0.0001, t0); rg.gain.exponentialRampToValueAtTime(0.5, t0 + 0.12); rg.gain.setValueAtTime(0.5, t0 + 0.7); rg.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2);
        rum.connect(lp); lp.connect(rg); rg.connect(master); rum.start(t0);
        for (let i = 0; i < 16; i++) {
          const at = t0 + 0.03 + Math.random() * 1.0, dur = 0.004 + Math.random() * 0.02;
          const nb = ctx.createBuffer(1, Math.floor(sr * dur) + 1, sr), nd = nb.getChannelData(0);
          for (let j = 0; j < nd.length; j++) nd[j] = (Math.random() * 2 - 1) * (1 - j / nd.length);
          const src = ctx.createBufferSource(); src.buffer = nb;
          const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200 + Math.random() * 3800; bp.Q.value = 0.8;
          const g = ctx.createGain(); g.gain.value = 0.25 + Math.random() * 0.9;
          src.connect(bp); bp.connect(g); g.connect(master); src.start(at);
        }
      }
      else if (kind === 'fanfare') [[392, 0, 0.18], [523, 0.16, 0.18], [659, 0.32, 0.5]].forEach(([f, t, d]) => tone(f, t, d, 'triangle'));
    } catch (e) {  }
  }

  function outfitUrl(icon) {
    if (!icon || typeof icon !== 'string') return '';
    if (/^(https?:)?\/\//i.test(icon)) return cleanUrl(icon.startsWith('//') ? 'https:' + icon : icon) || '';
    const base = String(safe(() => W.CFG.a_opath || W.CFG.opath, '') || '');
    try {
      const full = base ? new URL(base.replace(/\/+$/, '') + '/' + icon.replace(/^\/+/, ''), location.origin).href : new URL(icon, location.origin).href;
      return cleanUrl(full) || '';
    } catch (e) { return ''; }
  }
  const resSeen = [];
  try {
    performance.setResourceTimingBufferSize(5000);
    const add = list => list.forEach(r => { if (/\.(png|gif|jpe?g|webp)(\?|$)/i.test(r.name)) resSeen.push(r.name); });
    add(performance.getEntriesByType('resource'));
    new PerformanceObserver(l => { add(l.getEntries()); if (resSeen.length > 6000) resSeen.splice(0, 2000); }).observe({ type: 'resource', buffered: false });
  } catch (e) {  }
  function perfUrl(icon) {
    if (!icon || typeof icon !== 'string') return '';
    const clean = icon.split('?')[0].replace(/^\/+/, '');
    const base = clean.split('/').pop();
    if (!base) return '';
    let hit = '';
    for (let i = resSeen.length - 1; i >= 0; i--) {
      const u = resSeen[i].split('?')[0];
      if (u.endsWith('/' + clean)) return resSeen[i];
      if (!hit && u.endsWith('/' + base)) hit = resSeen[i];
    }
    return hit;
  }
  function outfitUrls(icon) {
    if (!icon || typeof icon !== 'string') return [];
    const pf = perfUrl(icon);
    if (pf) return [pf].concat(outfitUrls0(icon));
    return outfitUrls0(icon);
  }
  function outfitUrls0(icon) {
    if (!icon || typeof icon !== 'string') return [];
    if (/^(https?:)?\/\//i.test(icon)) return [cleanUrl(icon.startsWith('//') ? 'https:' + icon : icon)].filter(Boolean);
    const bases = [safe(() => W.CFG.a_opath, ''), safe(() => W.CFG.opath, ''), '/obrazki/postacie/', ''].filter((x, i, ar) => x !== undefined && ar.indexOf(x) === i);
    const out = [];
    bases.forEach(base => {
      try { const u = cleanUrl(new URL((base ? String(base).replace(/\/+$/, '') + '/' : '') + icon.replace(/^\/+/, ''), location.origin).href); if (u && !out.includes(u)) out.push(u); } catch (e) {  }
    });
    return out;
  }
  function npcUrls(icon) {
    if (!icon || typeof icon !== 'string') return [];
    const pf = perfUrl(icon);
    return (pf ? [pf] : []).concat(npcUrls0(icon));
  }
  function npcUrls0(icon) {
    if (!icon || typeof icon !== 'string') return [];
    if (/^(https?:)?\/\//i.test(icon)) return [cleanUrl(icon.startsWith('//') ? 'https:' + icon : icon)].filter(Boolean);
    const bases = [safe(() => W.CFG.a_npath, ''), safe(() => W.CFG.npath, ''), safe(() => String(W.CFG.opath || '').replace(/\/(?:postacie|outfit\w*|hero\w*)\/?$/i, '/npc/'), ''), '/obrazki/npc/', ''].filter((x, i, ar) => x !== undefined && ar.indexOf(x) === i);
    const out = [];
    bases.forEach(base => {
      try { const u = cleanUrl(new URL((base ? String(base).replace(/\/+$/, '') + '/' : '') + icon.replace(/^\/+/, ''), location.origin).href); if (u && !out.includes(u)) out.push(u); } catch (e) {  }
    });
    return out;
  }
  function makeNpcPic(icon, tag, bw, bh, onOk) {
    const box = el('div');
    box.style.cssText = `width:${bw}px;height:${bh}px;flex:none;background:#000;border:1px solid #333;border-radius:3px;overflow:hidden;text-align:center;line-height:${bh - 2}px;color:#607d8b;font-size:${Math.round(bh / 2.5)}px;box-sizing:border-box`;
    box.textContent = tag || '?';
    const urls = [].concat(icon).reduce((acc, ic) => acc.concat(npcUrls(ic)), []);
    const tryNext = () => {
      const url = urls.shift();
      if (!url) return;
      const im = new Image();
      im.onload = () => {
        im.style.cssText = 'max-width:100%;max-height:100%;display:block;margin:auto;image-rendering:pixelated';
        box.textContent = ''; box.style.display = 'flex'; box.style.alignItems = 'center'; box.style.justifyContent = 'center'; box.append(im);
        if (onOk) onOk(url);
      };
      im.onerror = tryNext;
      im.src = url;
    };
    tryNext();
    return box;
  }
  function makeOutfit(icon, bw, bh, onOk) {
    bw = bw || 36; bh = bh || 48;
    const box = el('div');
    box.style.cssText = `width:${bw}px;height:${bh}px;flex:none;background:#000;border:1px solid #333;border-radius:3px;overflow:hidden;text-align:center;line-height:${bh - 2}px;color:#607d8b;font-size:${Math.round(bh / 3)}px;box-sizing:border-box`;
    const urls = [].concat(icon).reduce((acc, ic) => acc.concat(outfitUrls(ic)), []).filter((u, i, ar) => ar.indexOf(u) === i);
    if (!urls.length) { box.textContent = '?'; return box; }
    const tryNext = () => {
      const url = urls.shift();
      if (!url) { box.textContent = '?'; return; }
      const im = new Image();
      im.onload = () => {
        const cols = im.naturalWidth >= 96 ? 4 : 1, rows = im.naturalHeight >= 140 ? 4 : 1;
        const fw = im.naturalWidth / cols, fh = im.naturalHeight / rows;
        if (!fw || !fh) { tryNext(); return; }
        const s = Math.min((bw - 4) / fw, (bh - 4) / fh);
        const inner = el('div');
        inner.style.cssText = `width:${fw * s}px;height:${fh * s}px;margin:${(bh - 2 - fh * s) / 2}px auto 0;` +
          `background:url("${url.replace(/"/g, '%22')}") 0 0/${im.naturalWidth * s}px ${im.naturalHeight * s}px no-repeat;image-rendering:pixelated`;
        box.textContent = ''; box.style.lineHeight = 'normal'; box.append(inner);
        if (onOk) onOk(url);
      };
      im.onerror = tryNext;
      im.src = url;
    };
    tryNext();
    return box;
  }

  function flameUri(c) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 100" preserveAspectRatio="none"><defs><linearGradient id="a" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c[0]}"/><stop offset=".4" stop-color="${c[1]}"/><stop offset=".8" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[2]}" stop-opacity=".1"/></linearGradient><linearGradient id="b" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c[3]}"/><stop offset=".55" stop-color="${c[4]}"/><stop offset="1" stop-color="${c[4]}" stop-opacity=".2"/></linearGradient></defs><path fill="url(#a)" d="M30 2C34 22 56 34 54 64C53 86 42 98 30 98C18 98 7 86 6 64C5 50 14 44 18 30C21 38 25 40 27 30C28 20 29 12 30 2Z"/><path fill="url(#b)" d="M30 34C32 48 44 56 43 74C42 88 36 97 30 97C24 97 18 88 17 74C16 64 22 60 24 52C26 56 28 57 29 50C29.5 44 30 38 30 34Z"/></svg>`;
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }
  const FLAME_RED = flameUri(['#fff3b0', '#ff9800', '#e62117', '#ffffff', '#ffd54f']);
  const FLAME_BLUE = flameUri(['#e8fbff', '#4fc3f7', '#1565c0', '#ffffff', '#b3e5fc']);
  const FXROW = {
    ice: { n: 'Lód', ic: '❄', c: '#4fc3f7', bg: '#0a2a4a', bg2: '#050b14', g: '79,195,247', dot: '#e1f5fe', an: 'fall' },
    lightning: { n: 'Błyskawice', ic: '⚡', c: '#b388ff', bg: '#1d1050', bg2: '#0a0714', g: '179,136,255', dot: '#ffffff', an: 'flash' },
    toxic: { n: 'Toksyczny', ic: '☣', c: '#76ff03', bg: '#12300a', bg2: '#050d03', g: '118,255,3', dot: '#ccff90', an: 'rise' },
    gold: { n: 'Złoto', ic: '👑', c: '#ffd54f', bg: '#3a2c05', bg2: '#120d02', g: '255,213,79', dot: '#fff8e1', an: 'twinkle' },
    stars: { n: 'Gwiazdy', ic: '⭐', c: '#fff176', bg: '#101646', bg2: '#05061a', g: '255,241,118', dot: '#ffffff', an: 'twinkle' },
    magic: { n: 'Magia', ic: '🔮', c: '#e040fb', bg: '#2a0a3a', bg2: '#0d0314', g: '224,64,251', dot: '#f3e5f5', an: 'rise' },
    blood: { n: 'Krew', ic: '🩸', c: '#d50000', bg: '#3a0505', bg2: '#120202', g: '213,0,0', dot: '#ff5252', an: 'fall' },
    matrix: { n: 'Matrix', ic: '🟩', c: '#00e676', bg: '#021a0a', bg2: '#010a04', g: '0,230,118', dot: '#69f0ae', an: 'fall' },
    ocean: { n: 'Ocean', ic: '🌊', c: '#26c6da', bg: '#063a44', bg2: '#021418', g: '38,198,218', dot: '#b2ebf2', an: 'rise' },
    sakura: { n: 'Sakura', ic: '🌸', c: '#f48fb1', bg: '#3a1020', bg2: '#12040a', g: '244,143,177', dot: '#fce4ec', an: 'fall' },
    pulse: { n: 'Sama poświata', ic: '◉', c: '#ff3b30', bg: '#3a0f0a', bg2: '#120404', g: '255,59,48', dot: 'transparent', an: 'none' }
  };
  const FXROW_CSS = Object.keys(FXROW).map(k => { const f = FXROW[k], q = '.gi-rrow.gi-fire.gi-fx-' + k, fl = '.gi-fx-' + k + ' .gi-flames'; return `
      ${q}{--c:${f.c} !important;background:linear-gradient(0deg,${f.bg},${f.bg2} 70%);animation-name:gi-fp-${k}}
      ${fl} span{display:none}
      ${fl}::before{background:linear-gradient(0deg,rgba(${f.g},.45),rgba(${f.g},.1) 55%,transparent)}
      ${fl} i{background:${f.dot};box-shadow:0 0 5px 1px ${f.c};animation-name:gi-fxa-${f.an === 'none' ? 'rise' : f.an}${f.an === 'fall' ? ';bottom:auto;top:0' : ''}${f.an === 'none' ? ';display:none' : ''}}
      ${f.an === 'twinkle' ? fl + ' i:nth-of-type(odd){bottom:58%}' : ''}
      ${f.an === 'flash' ? fl + ' i{display:none} ' + fl + '::after{content:"";position:absolute;left:0;right:0;top:0;bottom:0;background:rgba(255,255,255,.6);opacity:0;animation:gi-fxflash 1.9s steps(1) infinite}' : ''}
      @keyframes gi-fp-${k}{from{box-shadow:0 0 4px ${f.c},inset 0 0 6px rgba(${f.g},.35)}to{box-shadow:0 0 14px ${f.c},inset 0 0 14px rgba(${f.g},.6)}}`; }).join('') + `
      @keyframes gi-fxa-fall{0%{transform:translate(0,-6px);opacity:0}15%{opacity:1}100%{transform:translate(3px,34px);opacity:0}}
      @keyframes gi-fxa-twinkle{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1.7)}}
      @keyframes gi-fxflash{0%,86%,100%{opacity:0}88%{opacity:.85}90%{opacity:0}93%{opacity:.6}96%{opacity:0}}`;
  const FLAME_VIOLET = flameUri(['#f1ebff', '#9575ff', '#4527d6', '#ffffff', '#d1c4e9']);
  function buildRespView() {
    let entries = readLS(RESP_KEY, []);
    if (!Array.isArray(entries)) entries = [];
    let learn = readLS(LEARN_KEY, {});
    if (!learn || typeof learn !== 'object') learn = {};
    const cfg = Object.assign({ sound: true, desktop: false, warn: 60, deathSec: 60, death: true, fire: true, fireSec: 15, fireSound: 'chime', fireVol: 0.5, fireBlueH: true, autoH: true, alwaysSelf: true, minimal: false, askRelog: false, askSec: 0, swOpener: '', tags: { E2: true, H: true, T: true } }, readLS(RCFG_KEY, {}));
    const STYLE_TAGS = [['E2', 'Elita II'], ['H', 'Heros'], ['T', 'Tytan'], ['E', 'Elita'], ['☠', 'Odrodzenie postaci']];
    const DEF_GLOW = { H: 8 };
    if (!cfg.styles || typeof cfg.styles !== 'object') cfg.styles = {};
    const styleOf = tag => { const x = cfg.styles[tag] || {}; return { c: x.c || RANK_TAG_COLORS[tag] || '#cfd8dc', g: x.g !== undefined ? x.g : (DEF_GLOW[tag] || 0) }; };
    const LINGER = 45;
    const tagOn = t => !!(cfg.tags && cfg.tags[t]);
    entries.forEach(e => { e.watched = false; if (!e.minAt) { e.mmN = 0; e.mmTry = 0; } if (e.minAt && !['H', 'T'].includes(rankTag(e))) { delete e.minAt; delete e.maxAt; e._gs = undefined; } });
    const saveE = () => writeLS(RESP_KEY, entries.slice(-80));
    entries = entries.filter(e => e.kind !== 'death' && (!rankTag(e) || tagOn(rankTag(e))));
    const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const st = { mapId: null, mapName: '', alive: new Map(), miss: new Map(), near: new Map(), settle: 0, dead: false, deathSyncAt: 0 };
    let lastKillDbg = null;
    const evLog = [];
    const ev = (what, n) => { evLog.push(new Date().toLocaleTimeString() + ' ' + what + ' ' + (n && (n.nick || n.name) || '')); if (evLog.length > 25) evLog.shift(); };

    const lkey = e => normName(e.name) + '|' + normName(e.map);
    const learned = e => { const a = learn[lkey(e)]; return (a && a.length) ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0; };
    const learnAdd = (e, sec) => { const k = lkey(e); learn[k] = (learn[k] || []).concat(sec).slice(-5); writeLS(LEARN_KEY, learn); };
    const remaining = (e, now) => e.respawnSec ? Math.ceil((e.killedAt + e.respawnSec * 1000 - now) / 1000) : Infinity;

    function alertEntry(e, text) {
      e.alerted = true; saveE();
      if (cfg.sound) respBeep(1000, 0.35);
      if (cfg.desktop && 'Notification' in window && Notification.permission === 'granted') { try { new Notification('Margonem – respawn', { body: text }); } catch (err) {  } }
      log('respawn:', text);
    }

    function elitesNow() {
      const raw = safe(() => W.Engine.npcs.check(), null);
      if (!raw) return null;
      const m = new Map();
      Object.values(raw).map(n => (n && n.d) ? n.d : n).forEach(n => {
        if (n && n.nick && typeof n.x === 'number' && n.wt >= 1) m.set(n.nick + '|' + (n.lvl || 0), n);
      });
      return m;
    }
    function playersNow() {
      const h = safe(() => W.Engine.hero.d, null);
      const raw = safe(() => W.Engine.others.check(), null) || safe(() => W.Engine.others.list, null) || {};
      const arr = Object.values(raw).map(o => (o && o.d) ? o.d : o)
        .filter(o => o && o.nick && typeof o.x === 'number')
        .map(o => ({ nick: o.nick, x: o.x, y: o.y, lvl: o.lvl, icon: o.icon || o.img || o.outfit || '', self: false }));
      if (h && h.nick && typeof h.x === 'number') arr.push({ nick: h.nick, x: h.x, y: h.y, lvl: h.lvl, icon: h.img || h.icon || h.outfit || '', self: true });
      return arr;
    }

    function pickKiller(key, now) {
      if (cfg.alwaysSelf) { const hh = safe(() => W.Engine.hero.d, null); if (hh && hh.nick) { lastKillDbg = { key, alwaysSelf: true, hero: hh.nick }; return { nick: hh.nick, dist: 0, t: now, icon: hh.img || hh.icon || '', self: true, fallback: true }; } }
      const hist = st.near.get(key);
      const arr = hist ? [...hist.entries()].filter(([, v]) => now - v.t <= 90000).map(([nick, v]) => Object.assign({ nick }, v)) : [];
      const recent = arr.filter(a => now - a.t <= 4500);
      const pool = (recent.length ? recent : arr).slice();
      arr.length = 0; arr.push(...pool);
      arr.sort((a, b) => a.dist - b.dist || b.t - a.t);
      if (!arr.length) { const hh = safe(() => W.Engine.hero.d, null); if (hh && hh.nick) arr.push({ nick: hh.nick, dist: 0, t: now, icon: hh.img || hh.icon || '', self: true, fallback: true }); }
      lastKillDbg = { key, candidates: arr.map(a => ({ nick: a.nick, dist: a.dist, ageSec: Math.round((now - a.t) / 1000), self: a.self, icon: a.icon, iconUrl: outfitUrl(a.icon) })) };
      return arr[0] || null;
    }

    async function enrich(e) {
      e.enrichAt = Date.now();
      try {
        const r = await mwSearch(e.name, e.lvl);
        const m = r.matches[0];
        if (!m) { e.mwNote = `MargoWorld: nie znaleziono „${e.name}” (${r.items.length} wyników)`; saveE(); render(); return; }
        if (m.rank) {
          e.rank = tidyRank(m.rank);
          const tg = /zwykł/i.test(m.rank) ? 'zwykły' : rankTag(e);
          if (m.exact && e.kind !== 'death' && e.wt && !tagOn(tg)) { ev('usunięty: ranga ' + tg + ' wyłączona', e); entries = entries.filter(x => x.id !== e.id); saveE(); render(); return; }
        }
        const d = await mwNpc(m);
        if (!d.respawn) e.mwNote = 'MargoWorld: strona potwora bez czasu respawnu';
        else if (!parseDur(d.respawn)) e.mwNote = 'MargoWorld: nie rozumiem czasu „' + d.respawn + '”';
        else e.mwNote = '';
        if (d.respawn) {
          e.respText = d.respawn;
          if (!e.respawnSec) { const s = parseDur(d.respawn); if (s) { e.respawnSec = s; e.respSrc = 'MargoWorld'; } }
        }
        saveE(); render();
      } catch (err) { e.mwNote = 'MargoWorld: ' + (err && err.message || err); saveE(); render(); log('respawny – MargoWorld:', err); }
    }

    function dropExpiredSame(name, now) {
      const before = entries.length;
      entries = entries.filter(x => x.kind === 'death' || normName(x.name) !== normName(name) || remaining(x, now) > 0);
      return entries.length !== before;
    }
    function onKill(n, key, now) {
      dropExpiredSame(n.nick, now);
      ev('zabity wt=' + n.wt, n);
      const k = pickKiller(key, now);
      const same = entries.find(e => e.kind !== 'death' && !e.hidden && normName(e.name) === normName(n.nick) && now - e.killedAt < 150000);
      if (same) {
        if (k && !(same.killer && same.killer.nick)) same.killer = { nick: k.nick, icon: k.icon || '', self: !!k.self, dist: k.dist };
        same.lvl = n.lvl || same.lvl; same.npcIcon = n.icon || n.img || same.npcIcon; same.map = same.map || st.mapName; same.watched = false;
        saveE(); render(); return;
      }
      const e = {
        id: uid(), name: n.nick, lvl: n.lvl || 0, wt: n.wt || 0, rank: rankOf(n.wt || 0), map: st.mapName,
        killedAt: now, npcIcon: n.icon || n.img || '', respawnSec: 0, respSrc: '', respText: '', watched: true, warned: false, alerted: false,
        killer: k ? { nick: k.nick, icon: k.icon || '', self: !!k.self, dist: k.dist } : null
      };
      const l = learned(e);
      if (l) { e.respawnSec = l; e.respSrc = 'zmierzony'; }
      entries.push(e); saveE(); render();
      enrich(e);
    }

    function onAppear(n, now) {
      let changed = false;
      entries = entries.filter(e => {
        if (e.kind === 'death' || normName(e.name) !== normName(n.nick)) return true;
        if (e.lvl && n.lvl && e.lvl !== n.lvl) return true;
        if (e.map && st.mapName && e.map !== st.mapName) return true;
        changed = true;
        const age = now - e.killedAt;
        if (age < 90000) { ev('wrócił <90 s – fałszywy alarm', n); return false; }
        if (e.watched) learnAdd(e, Math.round(age / 1000));
        if (!e.alerted) alertEntry(e, `${e.name} odrodził się (${e.map})!`);
        return false;
      });
      if (changed) { saveE(); render(); }
    }

    function readDeathState() {
      const E = safe(() => W.Engine, null) || {};
      const h = safe(() => E.hero.d, null) || {};
      let dead = false;
      if (E.dead === true || E.hero && E.hero.dead === true || h.dead === true) dead = true;
      const hp = [h.hp, safe(() => h.warrior_stats.hp, undefined)].find(v => typeof v === 'number');
      if (hp !== undefined && hp <= 0) dead = true;
      let sec = 0, gameRow = null;
      try {
        const hn = normName(h.nick || ''), rws = (hn && (dead || E.dead === true || (hp !== undefined && hp <= 1))) ? readGameTimerRows() : null;
        gameRow = rws && rws.find(r => normName(r.name) === hn && r.sec > 0) || null;
        if (gameRow) { sec = gameRow.sec; if (E.dead === true || (hp !== undefined && hp <= 1)) dead = true; }
      } catch (e0) { /* */ }
      const nodes = document.querySelectorAll('[class*="dead" i],[class*="death" i],[class*="revive" i],[class*="respawn" i],[class*="resurrect" i],[id*="dead" i],[id*="death" i],[id*="revive" i]');
      for (const n of nodes) {
        if (n.closest('#gi-resp-win,#gi-panel,.elite-timer-wnd,.elite-time')) continue;
        if (n.offsetParent === null && getComputedStyle(n).position !== 'fixed') continue;
        const mt = sec ? null : (n.innerText || '').match(/(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?!\d)/);
        if (mt) { sec = (Number(mt[1] || 0)) * 3600 + Number(mt[2]) * 60 + Number(mt[3]); dead = true; break; }
        if (n.offsetParent !== null && /martw|zgin|odrodz|wskrzes/i.test(n.innerText || '')) dead = true;
      }
      if (!sec) {
        const PH = /(zosta[łl]e[śs] pokonany|zgin[ąa][łl]e[śs]|jeste[śs] martw|do odrodzenia|odrodzisz si|wskrzeszeni|powr[óo]t do [żz]ycia|zosta[łl]a[śs] pokonana)/i;
        const cand = document.querySelectorAll('.alerts *, .alert, .window, .popup, [class*="popup" i], [class*="alert" i], [class*="message" i], [class*="dialog" i], [class*="modal" i], [class*="dead" i], [class*="death" i]');
        let k = 0;
        for (const n of cand) {
          if (++k > 150) break;
          if (n.closest('#gi-resp-win,#gi-panel,.gi-float,.elite-timer-wnd,.elite-time')) continue;
          if (n.offsetParent === null && getComputedStyle(n).position !== 'fixed') continue;
          const tx = (n.innerText || '').slice(0, 400); if (!tx || !PH.test(tx)) continue;
          dead = true;
          const m1 = tx.match(/(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?!\d)/), m2 = tx.match(/(\d{1,4})\s*(?:sek\w*|s)\b/i);
          if (m1) sec = (Number(m1[1] || 0)) * 3600 + Number(m1[2]) * 60 + Number(m1[3]); else if (m2) sec = Number(m2[1]);
          break;
        }
      }
      return { dead, sec, hp, domHits: nodes.length, gameRow: !!gameRow };
    }
    let deathDbg = null;
    function checkDeath() {
      if (cfg.death === false) return;
      const h = safe(() => W.Engine.hero.d, null);
      if (!h || !h.nick) return;
      const now = Date.now();
      const s = readDeathState();
      deathDbg = { at: new Date(now).toISOString(), state: s, heroKeys: Object.keys(h).slice(0, 60) };
      const cur = entries.find(e => e.kind === 'death' && !e.ended);
      if (cur && cur.manual && remaining(cur, now) < -3) { cur.ended = true; saveE(); render(); return; }
      if (s.dead && !cur) {
        const sec = s.sec || cfg.deathSec || 60;
        entries.push({
          id: uid(), kind: 'death', name: h.nick, lvl: h.lvl || 0, wt: 0, rank: '', map: st.mapName || safe(() => W.Engine.map.d.name, ''),
          killedAt: now, respawnSec: sec, respSrc: s.sec ? 'zegar gry' : 'domyślny', respText: '', watched: false, warned: true, alerted: true,
          killer: { nick: h.nick, icon: h.img || h.icon || h.outfit || '', self: true, dist: 0 }
        });
        st.dead = true; st.deathSyncAt = now; saveE(); render();
      } else if (s.dead && cur) {
        if (s.sec) {
          const want = Math.round((now - cur.killedAt) / 1000) + s.sec;
          if (Math.abs(want - cur.respawnSec) > 1) { cur.respawnSec = want; cur.respSrc = 'zegar gry'; saveE(); }
        }
      } else if (!s.dead && cur && !cur.manual) {
        cur.ended = true;
        const el0 = Math.round((now - cur.killedAt) / 1000);
        if (remaining(cur, now) > 0) cur.respawnSec = Math.max(1, el0);
        saveE(); render();
      }
      st.dead = s.dead;
    }

    const TIMER_SEL = '[class*="timer" i],[class*="respawn" i],[class*="countdown" i],[class*="cooldown" i],[class*="boss" i],[class*="spawn" i],[id*="timer" i],[id*="respawn" i],[id*="boss" i]';
    const TIME_RE = /(?:(\d{1,3}):)?(\d{1,2}):(\d{2})(?!\d)/;
    function bgUrl(n) {
      const m = /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(n).backgroundImage || '');
      return m ? m[1] : '';
    }
    const TAG_RANK = { E: 'Elita', E2: 'Elita II', E3: 'Elita III', H: 'Heros', T: 'Tytan', K: 'Kolos' };
    const TAG_WT = { E: 5, E2: 25, E3: 35, H: 85, T: 100, K: 120 };
    let _gtrC = { t: -1e9, v: null };
    function readGameTimerRows() {
      const nw = performance.now(); if (nw - _gtrC.t < 1200) return _gtrC.v;
      const v = readGameTimerRows0(); _gtrC = { t: performance.now(), v }; return v;
    }
    function readGameTimerRows0() {
      const wnd = document.querySelector('.elite-timer-wnd');
      if (!wnd) return null;
      const rowRe = /^(?:\[([A-Z0-9]{1,3})\]\s*)?(.+?)\s+(?:(\d{1,3}):)?(\d{1,2}):(\d{2})$/;
      const hits = [];
      wnd.querySelectorAll('*').forEach(n => {
        const t = (n.innerText || n.textContent || '').replace(/\s+/g, ' ').trim();
        if (!t || t.length > 90 || (t.match(/\d{1,2}:\d{2}/g) || []).length !== 1) return;
        const m = rowRe.exec(t);
        if (m) hits.push({ n, tag: m[1] || '', name: m[2].trim(), sec: Number(m[3] || 0) * 3600 + Number(m[4]) * 60 + Number(m[5]) });
      });
      const rows = hits.filter(h => !hits.some(o => o !== h && h.n.contains(o.n)));
      rows.forEach(r => {
        r.img = '';
        for (const c of [r.n, ...r.n.querySelectorAll('*'), r.n.parentElement]) {
          if (!c) continue;
          if (c.tagName === 'IMG' && c.src) { r.img = c.src; break; }
          const bg = bgUrl(c); if (bg && /\/npc\//i.test(bg)) { r.img = bg; break; }
        }
      });
      return rows;
    }
    const ICON_KEY = 'gi_npcicon_v1';
    let iconCache = readLS(ICON_KEY, {});
    if (!iconCache || typeof iconCache !== 'object') iconCache = {};
    let iconCacheDirty = false;
    function rememberIcons(list) {
      list.forEach(n => {
        const ic = n && (n.icon || n.img);
        if (n && n.nick && typeof ic === 'string' && ic && iconCache[normName(n.nick)] !== ic) { iconCache[normName(n.nick)] = ic; iconCacheDirty = true; }
      });
      if (iconCacheDirty) { const k = Object.keys(iconCache); if (k.length > 1500) k.slice(0, 300).forEach(x => delete iconCache[x]); writeLS(ICON_KEY, iconCache); iconCacheDirty = false; }
    }
    function searchEngineIcon(name) {
      const want = normName(name);
      const roots = ['npcTplManager', 'npcIconManager', 'npcs', 'fakeNpcs'].map(k => safe(() => W.Engine[k], null)).filter(Boolean);
      const seen = new Set(); let budget = 6000;
      const walk = (o, depth) => {
        if (!o || typeof o !== 'object' || seen.has(o) || budget-- <= 0 || depth > 4) return '';
        seen.add(o);
        const nm = o.nick || o.name;
        const ic = o.icon || o.img;
        if (typeof nm === 'string' && typeof ic === 'string' && ic && /\.(gif|png)$/i.test(ic) && normName(nm) === want) return ic;
        for (const k of Object.keys(o)) { let v; try { v = o[k]; } catch (e) { continue; } if (v && typeof v === 'object') { const r = walk(v, depth + 1); if (r) return r; } }
        return '';
      };
      for (const r of roots) { const x = walk(r, 0); if (x) return x; }
      return '';
    }
    function rememberFromNpcs() {
      const raw = safe(() => W.Engine.npcs.check(), null);
      if (raw) rememberIcons(Object.values(raw).map(x => (x && x.d) ? x.d : x).filter(Boolean));
    }
    function npcIconByName(name) {
      rememberFromNpcs();
      const c = iconCache[normName(name)];
      if (c) return c;
      const f = searchEngineIcon(name);
      if (f) { iconCache[normName(name)] = f; writeLS(ICON_KEY, iconCache); }
      return f;
    }
    let gameRowsDbg = null;
    let mmBusy = false, lastMM = null;
    const MM_RE = /(\d{1,2})\.(\d{1,2})\.(\d{4}),?\s+(\d{1,2}):(\d{2}):(\d{2})/;
    const mmTime = x => { const m = MM_RE.exec(x || ''); return m ? new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +m[6]).getTime() : 0; };
    function applyMM(e, t) {
      const mi = /Min:\s*([^M]*)/.exec(t), ma = /Max:\s*(.*)/.exec(t);
      const a = mi ? mmTime(mi[1]) : 0, b = ma ? mmTime(ma[1]) : 0;
      if (!(a && b && b >= a)) return false;
      e.minAt = a; e.maxAt = b; e.respawnSec = (a - e.killedAt) / 1000; e.respSrc = 'zegar gry'; e.alerted = false; e.warned = false; saveE(); render(); updateTimers();
      ev('odczytano min/max respawnu', { name: e.name, min: new Date(a).toLocaleTimeString(), max: new Date(b).toLocaleTimeString() });
      return true;
    }
    function tipTextOf(node) {
      const cands = [node, node.closest('[tip-id]'), ...node.querySelectorAll('[tip-id]'), node.parentElement && node.parentElement.closest('[tip-id]')].filter(Boolean);
      for (const c of cands) {
        const id = c.getAttribute && c.getAttribute('tip-id');
        if (!id) continue;
        let v = safe(() => W.TIPS.allTips[id], null);
        if (typeof v === 'function') v = safe(() => v(), null);
        if (v && typeof v === 'object' && v.textContent === undefined) v = JSON.stringify(v);
        if (v) { try { const d = new DOMParser().parseFromString('<div>' + (typeof v === 'string' ? v : v.outerHTML || '') + '</div>', 'text/html'); return { id, text: d.body.textContent || '' }; } catch (err) { return { id, text: String(v) }; } }
      }
      return { id: null, text: '' };
    }
    function allTipsEntries() { const T = safe(() => W.TIPS.allTips, null); return T && typeof T === 'object' ? Object.keys(T).map(k => [k, safe(() => T[k], null)]) : []; }
    function htmlText(v) { if (typeof v === 'function') v = safe(() => v(), null); if (!v) return ''; if (typeof v !== 'string') v = v.outerHTML || JSON.stringify(v); try { return new DOMParser().parseFromString('<div>' + v + '</div>', 'text/html').body.textContent || ''; } catch (err) { return String(v); } }
    function searchAllTips(name) {
      const want = normName(name); let best = null;
      for (const [k, v] of allTipsEntries()) { const t = htmlText(v); if (/Min:/.test(t) && MM_RE.test(t) && normName(t).includes(want)) best = { id: k, text: t, viaSearch: true }; }
      return best;
    }
    function readMinMax(e, node) {
      if (!node || !node.isConnected) return;
      let direct = tipTextOf(node);
      if (!MM_RE.test(direct.text)) {
        const found = searchAllTips(e.name);
        if (found) direct = found;
      }
      lastMM = { name: e.name, nodeCls: String(node.className).slice(0, 60), tipId: direct.id, directText: direct.text.replace(/\s+/g, ' ').slice(0, 200), tipsKeys: safe(() => Object.keys(W.TIPS.allTips).length, null) };
      if (direct.text && applyMM(e, direct.text)) { lastMM.ok = 'direct'; return; }
      if (mmBusy) return;
      mmBusy = true;
      const added = [];
      const mo = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) added.push(n); })));
      mo.observe(document.body, { childList: true, subtree: true });
      const r = node.getBoundingClientRect();
      const fire = (T, t) => node.dispatchEvent(new T(t, { bubbles: true, cancelable: true, clientX: r.left + 4, clientY: r.top + 4 }));
      ['pointerover', 'pointerenter'].forEach(t => fire(PointerEvent, t)); ['mouseover', 'mouseenter', 'mousemove'].forEach(t => fire(MouseEvent, t));
      try { const jq = W.jQuery || W.$; if (typeof jq === 'function') jq(node).trigger('mouseenter').trigger('mouseover').trigger('mousemove'); } catch (err) {  }
      setTimeout(() => {
        try {
          mo.disconnect();
          const re = /(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})/;
          const tm = x => { const m = re.exec(x); return m ? new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +m[6]).getTime() : 0; };
          const texts = [...added, ...document.querySelectorAll('[class*="tip" i]')].filter(n => !n.closest('.gi-float,#gi-panel')).map(n => n.textContent || '');
          const t = texts.find(x => /Min:/.test(x) && /Max:/.test(x) && normName(x).includes(normName(e.name)));
          lastMM.hoverFound = !!t; lastMM.addedCls = added.slice(0, 6).map(n => String(n.className).slice(0, 40));
          if (t && applyMM(e, t)) lastMM.ok = 'hover';
        } catch (err) {  }
        ['mouseout', 'mouseleave'].forEach(t => fire(MouseEvent, t)); ['pointerout', 'pointerleave'].forEach(t => fire(PointerEvent, t));
        mmBusy = false;
      }, 450);
    }
    let gameOpen = false;
    const DISM_KEY = 'gi_resp_dismissed_v1';
    const dismissed = new Map(Object.entries(readLS(DISM_KEY, {}) || {}).filter(([, v]) => v && Date.now() - v.at < 12 * 3600 * 1000));
    const saveDism = () => writeLS(DISM_KEY, Object.fromEntries(dismissed));
    function syncFromGame() {
      rememberFromNpcs();
      const rows = readGameTimerRows();
      gameOpen = !!rows;
      try { gameHint.style.display = gameOpen ? 'none' : ''; } catch (e) {  }
      gameRowsDbg = rows && rows.map(r => ({ tag: r.tag, name: r.name, sec: r.sec, img: r.img }));
      const now = Date.now();
      let ch = false;
      entries.forEach(e => { const ic = e.npcIcon; if (ic && e.name && iconCache[normName(e.name)] !== ic) { iconCache[normName(e.name)] = ic; iconCacheDirty = true; } });
      if (iconCacheDirty) { writeLS(ICON_KEY, iconCache); iconCacheDirty = false; }
      entries.forEach(e => { if (!e.hidden && e.kind !== 'death' && !e.npcIcon && now - (e.iconTry || 0) > 15000) { e.iconTry = now; const ic = npcIconByName(e.name); if (ic) { e.npcIcon = ic; ch = true; } } });
      if (!rows) { if (ch) { saveE(); render(); } return; }
      const seenNames = new Set(rows.map(r => normName(r.name)));
      if (rows.length) { let dch = false; dismissed.forEach((v, k) => { if (seenNames.has(k)) v.miss = 0; else { v.miss = (v.miss || 0) + 1; if (v.miss > 40) { dismissed.delete(k); dch = true; } } }); if (dch) saveDism(); }
      entries.forEach(e => {
        if (e.kind === 'death' || e.hidden || !e.respSrc || e.respSrc !== 'zegar gry') { e._gm = 0; return; }
        if (seenNames.has(normName(e.name))) { e._gm = 0; return; }
        e._gm = (e._gm || 0) + 1;
        if (e._gm > 15 && remaining(e, now) > 8 && now - e.killedAt > 4000) { entries = entries.filter(x => x.id !== e.id); ch = true; ev('usunięty: zniknął z okna gry', e); }
      });
      rows.forEach(r => {
        if (r.sec <= 0 || !r.tag || !tagOn(r.tag)) return;
        const dm = dismissed.get(normName(r.name));
        if (dm) { const ref = (dm.sec == null || dm.sec < 0) ? 1e9 : dm.sec; if (r.sec > ref + 3) { dismissed.delete(normName(r.name)); saveDism(); } else { if (dm.sec == null || dm.sec < 0 || r.sec < dm.sec) { dm.sec = r.sec; saveDism(); } return; } }
        const e = entries.find(x => x.kind !== 'death' && !x.hidden && normName(x.name) === normName(r.name) && (remaining(x, now) > 0 || (x.maxAt && now < x.maxAt)));
        if (e) {
          if (e.respSrc === 'ręczny') return;
          if ((r.tag === 'H' || r.tag === 'T') && !e.minAt && (e.mmN || 0) < 4 && now - (e.mmTry || 0) > 15000) { e.mmTry = now; e.mmN = (e.mmN || 0) + 1; readMinMax(e, r.n); }
          if (!e.minAt && e._gs !== r.sec) {
            const nrs = (now + r.sec * 1000 - e.killedAt) / 1000;
            const big = Math.abs(nrs - (e.respawnSec || 0)) > 2 || e.respSrc !== 'zegar gry';
            e.respawnSec = nrs; e._gs = r.sec; e.respSrc = 'zegar gry';
            if (big) { e.warned = false; e.alerted = false; ch = true; }
          }
          if (!e.npcImg && r.img) { e.npcImg = r.img; ch = true; }
          if (!e.npcIcon) { const ic = npcIconByName(e.name); if (ic) { e.npcIcon = ic; ch = true; } }
          if (e.respSrc === 'zegar gry' && !e.learnedFromGame) { e.learnedFromGame = true; }
          return;
        }
        dropExpiredSame(r.name, now);
        let kk = null;
        st.alive.forEach((nn, key) => { if (!kk && normName(nn.nick) === normName(r.name)) kk = pickKiller(key, now); });
        entries.push({
          id: uid(), name: r.name, lvl: 0, wt: TAG_WT[r.tag] || 0, rank: TAG_RANK[r.tag] || '', map: '',
          killedAt: now, respawnSec: r.sec, respSrc: 'zegar gry', respText: '', watched: false, warned: false, alerted: false,
          npcIcon: npcIconByName(r.name), npcImg: r.img, npcOk: (entries.find(x => normName(x.name) === normName(r.name) && x.npcOk) || {}).npcOk || '', fromGame: true, killer: kk ? { nick: kk.nick, icon: kk.icon || '', self: !!kk.self, dist: kk.dist } : null
        });
        ev('dodany z okna gry', r);
        ch = true;
      });
      if (ch) { saveE(); render(); }
    }

    function tick() {
      try { syncFromGame(); } catch (err) { log('zegar gry:', err); }
      try { checkDeath(); } catch (err) { log('śmierć:', err); }
      const m = safe(() => W.Engine.map.d, null), h = safe(() => W.Engine.hero.d, null);
      const skipWhy = !m ? 'brak mapy' : !h ? 'brak postaci' : typeof h.x !== 'number' ? 'postać bez pozycji (walka?)' : '';
      if (skipWhy) { if (st.skipWhy !== skipWhy) ev('pomijam odczyt: ' + skipWhy); st.skipWhy = skipWhy; return; }
      const cur = elitesNow();
      if (!cur) { if (st.skipWhy !== 'npcs') ev('Engine.npcs niedostępne (walka?)'); st.skipWhy = 'npcs'; return; }
      st.skipWhy = '';
      const now = Date.now();
      if (st.mapId !== m.id) {
        let changed = false;
        entries.forEach(e => { if (e.map === st.mapName && e.watched) { e.watched = false; changed = true; } });
        if (changed) saveE();
        st.mapId = m.id; st.mapName = m.name; st.alive = new Map(); st.miss = new Map(); st.near = new Map(); st.settle = now + 2000;
      }
      cur.forEach((n, key) => { if (!st.alive.has(key)) onAppear(n, now); st.miss.delete(key); st.alive.set(key, n); });
      st.alive.forEach((n, key) => {
        if (cur.has(key)) return;
        if (now < st.settle) { st.alive.delete(key); ev('zniknął w czasie ustawiania mapy (pominięty)', n); return; }
        const c = (st.miss.get(key) || 0) + 1;
        if (c >= 3) { st.alive.delete(key); st.miss.delete(key); onKill(n, key, now); } else st.miss.set(key, c);
      });
      const pl = playersNow();
      cur.forEach((n, key) => {
        let hist = st.near.get(key);
        pl.forEach(p => {
          const d = Math.max(Math.abs(p.x - n.x), Math.abs(p.y - n.y));
          if (d > 14) return;
          if (!hist) { hist = new Map(); st.near.set(key, hist); }
          hist.set(p.nick, { t: now, dist: d, icon: p.icon, self: p.self });
        });
        if (hist) hist.forEach((v, nick) => { if (now - v.t > 90000) hist.delete(nick); });
      });
    }

    const SND_KEY = 'gi_resp_snd_v1';
    const sndDone = (() => { const o = readLS(SND_KEY, {}) || {}, out = {}; Object.keys(o).forEach(k => { if (Date.now() - o[k] < 6 * 3600 * 1000) out[k] = o[k]; }); return out; })();
    const saveSnd = () => writeLS(SND_KEY, sndDone);
    function checkTimers() {
      const now = Date.now();
      const before = entries.length;
      let hid = false;
      entries = entries.filter(e => {
        const rem = remaining(e, now);
        if (rem === Infinity) return true;
        if (e.kind === 'death') return rem > -LINGER;
        if (e.maxAt && now < e.maxAt) return true;
        if (rem <= -1800) return false;
        if (rem <= -LINGER && !e.hidden) { e.hidden = true; hid = true; }
        return true;
      });
      if (hid || entries.length !== before) { saveE(); render(); }
      entries.forEach(e => { if (!e.respawnSec && !e.hidden && e.kind !== 'death' && now - (e.enrichAt || 0) > 120000) enrich(e); });
      entries.forEach(e => {
        const rem = remaining(e, now);
        if (rem === Infinity || e.hidden) return;
        if (cfg.fire && cfg.fireSound && cfg.fireSound !== 'none' && e.kind !== 'death') {
          if (rem <= (cfg.fireSec || 15) && rem > -3) {
            const target = now + rem * 1000, nk = normName(e.name);
            const prev = sndDone[nk];
            if (!e.fireSnd && !(prev && Math.abs(prev - target) < 150000)) { sndDone[nk] = target; saveSnd(); playFireSound(cfg.fireSound, cfg.fireVol); }
            e.fireSnd = true;
          }
        }
        if (cfg.askRelog && e.kind !== 'death' && rankTag(e) === 'E2' && rem <= (cfg.fireSec || 15) && rem > -300 && e.askFor !== e.killedAt) {
          const shown = showAsk(e);
          if (shown) { e.askFor = e.killedAt; saveE(); }
        }
        if (rem <= 0 && !e.alerted) alertEntry(e, `${e.name} (${e.map}) powinien się już odrodzić.`);
        else if (rem > 0 && cfg.warn > 0 && rem <= cfg.warn && !e.warned) {
          e.warned = true; saveE();
          if (cfg.sound) respBeep(700, 0.2);
        }
      });
    }

    const toastEl = el('div', { className: 'gi-rtoast' });
    let toastT = 0;
    const toast = msg => { toastEl.textContent = msg; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.textContent = ''; }, 6000); };
    function findCharNodes(nick) {
      const want = normName(nick), out = [];
      document.querySelectorAll('body *').forEach(n => {
        if (n.closest('#gi-resp-win,#gi-panel,.gi-float') || n.children.length > 3) return;
        const t = normName(n.textContent);
        const ti = normName(n.getAttribute && (n.getAttribute('title') || n.getAttribute('data-nick') || n.getAttribute('data-name')));
        if ((t === want || ti === want || (t.includes(want) && t.length <= want.length + 25)) && (n.offsetParent !== null || getComputedStyle(n).position === 'fixed')) out.push(n);
      });
      return out.filter(n => !out.some(o => o !== n && n.contains(o)));
    }
    function findByIcon(icon) {
      const base = String(icon || '').split('?')[0].split('/').pop();
      if (!base) return [];
      const out = [];
      document.querySelectorAll('img,canvas,div,span,li,a,button').forEach(n => {
        if (n.closest('#gi-resp-win,#gi-panel,.gi-float')) return;
        const r = n.getBoundingClientRect();
        if (r.width < 8 || r.height < 8 || r.width > 400 || r.height > 400) return;
        let hit = false;
        if (n.tagName === 'IMG') hit = (n.currentSrc || n.src || '').split('?')[0].endsWith('/' + base) || (n.getAttribute('src') || '').split('?')[0].endsWith(base);
        else { const bg = getComputedStyle(n).backgroundImage || ''; hit = bg !== 'none' && bg.includes(base); }
        if (hit) out.push(n);
      });
      return out.filter(n => !out.some(o => o !== n && n.contains(o)));
    }
    function findByText(re) {
      return [...document.querySelectorAll('button,a,div,span,li')].filter(n => !n.closest('#gi-resp-win,#gi-panel,.gi-float') && n.children.length <= 2 && re.test((n.textContent || '').trim()) && (n.textContent || '').trim().length < 40 && n.offsetParent !== null);
    }
    const clickTarget = n => n.closest('[class*="char" i],[class*="account" i],[class*="login" i],[class*="select" i],a,button') || n;
    const findChar = (nick, icon) => { const a = findCharNodes(nick); return a.length ? a : findByIcon(icon); };
    const askDbg = {};
    function showAsk(e, test) {
      let host = document.getElementById('gi-ask');
      if (!host) {
        host = el('div', { id: 'gi-ask', title: 'Przeciągnij, aby przesunąć' });
        document.body.append(host);
        const pos = readLS('gi_ask_pos_v1', null);
        const put = (x, y) => { x = Math.min(Math.max(0, x), window.innerWidth - 60); y = Math.min(Math.max(0, y), window.innerHeight - 40); host.style.left = x + 'px'; host.style.top = y + 'px'; host.style.transform = 'none'; return { x, y }; };
        if (pos && typeof pos.x === 'number') put(pos.x, pos.y);
        let dg = null;
        host.addEventListener('pointerdown', ev => { if (ev.button !== 0 || ev.target.closest('button')) return; const r = host.getBoundingClientRect(); dg = { dx: ev.clientX - r.left, dy: ev.clientY - r.top, id: ev.pointerId }; try { host.setPointerCapture(ev.pointerId); } catch (err) {  } ev.preventDefault(); });
        host.addEventListener('pointermove', ev => { if (!dg || ev.pointerId !== dg.id) return; dg.pos = put(ev.clientX - dg.dx, ev.clientY - dg.dy); });
        const endDg = () => { if (dg && dg.pos) writeLS('gi_ask_pos_v1', dg.pos); dg = null; };
        host.addEventListener('pointerup', endDg); host.addEventListener('pointercancel', endDg);
      }
      const me = safe(() => W.Engine.hero.d.nick, '');
      const k = e.killer && e.killer.self && e.killer.nick ? e.killer.nick : '';
      const canSw = !!k && normName(k) !== normName(me);
      askDbg[normName(e.name)] = { at: new Date().toLocaleTimeString(), killer: k || (e.killer ? e.killer.nick + ' (nie Twoja)' : 'brak'), hero: me, wynik: canSw ? 'pokazane' : (k ? 'ta sama postać – pomijam' : 'nieznany zabójca – pomijam') };
      if (!canSw && !test) return false;
      const tag = rankTag(e);
      const card = el('div', { className: 'gi-askc' });
      const close = () => { clearTimeout(tm); card.remove(); };
      const tm = setTimeout(close, 90000);
      const btns = el('div', { className: 'gi-askb' });
      if (canSw) {
        const go = el('button', { textContent: 'Przeloguj na ' + k });
        go.addEventListener('click', () => { close(); switchToCharacter(k, e.killer.icon); });
        btns.append(go);
      }
      const no = el('button', { textContent: canSw ? 'Nie' : 'OK' });
      no.addEventListener('click', close);
      btns.append(no);
      card.append(
        el('div', { className: 'gi-askt', textContent: `Respi ${tag ? '[' + tag + '] ' : ''}${e.name}${e.map ? ' (' + e.map + ')' : ''}` }),
        el('div', { className: 'gi-asks', textContent: canSw ? `Przelogować na ${k}?` : (k ? 'Jesteś już na właściwej postaci.' : 'Nie wiem, kto to zabił – przelogowanie niedostępne.') }),
        btns);
      host.append(card);
      return true;
    }
    async function switchToCharacter(nick, icon) {
      const cur = safe(() => W.Engine.hero.d.nick, '');
      const curImg = String(safe(() => W.Engine.hero.d.img, '') || '').split('?')[0].split('/').pop();
      if (normName(cur) === normName(nick) || (icon && curImg && String(icon).split('?')[0].split('/').pop() === curImg && normName(cur) === normName(nick))) { toast('To już ta postać (' + nick + ').'); return; }
      if (relogApi) { const r = await relogApi.switchByNickOrIcon(nick, icon); if (r === true) return; if (r === false) { toast('Nie można przełączyć (postać aktywna lub zablokowana).'); return; } }
      let nodes = findChar(nick, icon);
      if (!nodes.length && cfg.swOpener) {
        const op = safe(() => document.querySelector(cfg.swOpener), null);
        if (op) {
          toast('Otwieram okno przelogowania…');
          op.click();
          for (let i = 0; i < 10 && !nodes.length; i++) { await new Promise(r => setTimeout(r, 300)); nodes = findChar(nick, icon); }
        } else toast('Nie widzę zapisanego przycisku – wskaż go ponownie w ⚙.');
      }
      if (!nodes.length) {
        const openers = findByText(/zmie[ńn]\s+postać|wybór postaci|wybierz postać|lista postaci|przełącz postać/i);
        if (openers.length) {
          toast('Otwieram listę postaci…');
          clickTarget(openers[0]).click();
          for (let i = 0; i < 6 && !nodes.length; i++) { await new Promise(r => setTimeout(r, 400)); nodes = findChar(nick, icon); }
        }
      }
      if (!nodes.length) { toast('Nie znalazłem postaci „' + nick + '” (ani jej miniatury) w oknie gry. Otwórz w grze listę postaci i zrób dwuklik jeszcze raz (albo wyślij mi Diagnostykę z otwartą listą).'); return; }
      clickTarget(nodes[0]).click();
    }

    const listBox = el('div');
    let rowEls = new Map();
    const fmtHMS = s => { s = Math.max(0, Math.round(s)); return pad2(Math.floor(s / 3600)) + ':' + pad2(Math.floor(s / 60) % 60) + ':' + pad2(s % 60); };
    const killerText = e => e.killer ? (e.killer.self ? e.killer.nick + ' (Ty)' : e.killer.nick) : '';

    const TABS = [['all', 'All', ''], ['E2', 'E2', 'E2'], ['H', 'Heros', 'H'], ['T', 'Tytan', 'T']];
    if (!TABS.some(t => t[0] === cfg.tab)) cfg.tab = 'all';
    const tabOk = e => cfg.tab === 'all' || e.kind === 'death' || rankTag(e) === cfg.tab;
    const vis = () => entries.filter(e => !e.hidden && tabOk(e));
    const tabBtns = new Map();
    const tabsBox = el('div', { className: 'gi-rtabs' });
    TABS.forEach(([k, label, tag]) => {
      const b = el('div', { className: 'gi-rtab', textContent: label });
      if (tag) b.style.setProperty('--tc', styleOf(tag).c);
      b.addEventListener('click', () => { cfg.tab = k; writeLS(RCFG_KEY, cfg); paintTabs(); render(); updateTimers(); });
      tabBtns.set(k, b); tabsBox.append(b);
    });
    function paintTabs() {
      TABS.forEach(([k, label, tag]) => {
        const b = tabBtns.get(k);
        const n = entries.filter(e => !e.hidden && (k === 'all' || rankTag(e) === k)).length;
        b.textContent = label + ' (' + n + ')';
        b.classList.toggle('on', cfg.tab === k);
        if (tag) b.style.setProperty('--tc', styleOf(tag).c);
      });
    }
    const byRem = now => (a, b) => { const x = remaining(a, now), y = remaining(b, now); return x === y ? a.killedAt - b.killedAt : (x < y ? -1 : 1); };
    function render() {
      rowEls = new Map();
      paintTabs();
      if (!vis().length) {
        listBox.replaceChildren(el('div', { className: 'gi-rempty', textContent: cfg.tab === 'all' ? 'Brak liczników – pojawią się po zabiciu elity lub herosa na Twojej mapie. Możesz też dodać własny przyciskiem „+”.' : 'Brak liczników w tej zakładce.' }));
        return;
      }
      const now = Date.now();
      listBox.replaceChildren(...vis().sort(byRem(now)).map(e => {
        const tag = rankTag(e);
        const kt = killerText(e);
        const row = el('div', { className: 'gi-rrow' });
        const sty = styleOf(tag);
        row.style.setProperty('--c', sty.c);
        if (sty.g > 0) { row.classList.add('gi-glow'); row.style.setProperty('--g', sty.g + 'px'); }
        if (e.killer && e.killer.self && e.killer.nick) row.dataset.sw = '1';
        row.title = `${e.name}${e.lvl ? ' (' + e.lvl + ' lvl)' : ''}${e.rank ? ' · ' + e.rank : ''}${e.map ? ' · ' + e.map : ''}\n` +
          (e.respawnSec ? `Respawn: ${fmtDur(e.respawnSec)} (${e.respSrc || 'ręcznie'})` : 'Czas respawnu nieznany – prawy klik na czasie, aby ustawić' + (e.mwNote ? '\n' + e.mwNote : '')) + (e.killer && e.killer.self ? `\nDwuklik: przełącz na postać ${e.killer.nick}` : '') +
          (kt ? `\nUbił (przypuszczalnie): ${kt}` : '\nNie ustalono, kto zabił');

        const outfit = makeOutfit(e.killer ? [e.killer.iconUrl, e.killer.icon] : '', 24, 32, url => { if (e.killer && e.killer.iconUrl !== url) { e.killer.iconUrl = url; saveE(); } });
        const pic = makeNpcPic(e.kind === 'death' ? '' : [e.npcOk, e.npcIcon, e.npcImg], e.kind === 'death' ? '☠' : '', 32, 32, url => { if (e.npcOk !== url) { e.npcOk = url; saveE(); } });
        const info = el('div', { className: 'gi-rinfo' }, el('div', { className: 'gi-rname', textContent: e.kind === 'death' ? '[☠] Odrodzenie' : (tag ? `[${tag}] ` : '') + e.name }));
        if (kt) info.append(el('div', { className: 'gi-rnick', textContent: kt }));

        const timer = el('div', { className: 'gi-rtime', title: 'Prawy klik: ustaw czas respawnu (minuty)' }, el('div', { className: 'gi-rt1', textContent: '…' }), el('div', { className: 'gi-rt2' }));
        timer.addEventListener('contextmenu', ev => {
          ev.preventDefault();
          const v = window.prompt('Czas respawnu w minutach (np. 90):', e.respawnSec ? String(Math.round(e.respawnSec / 60)) : '');
          const min = Number(String(v || '').replace(',', '.'));
          if (!(min > 0)) return;
          e.respawnSec = Math.round(min * 60); e.respSrc = 'ręczny'; e.warned = false; e.alerted = false;
          saveE(); render(); updateTimers();
        });
        const del = el('div', { className: 'gi-rdel', textContent: '×', title: 'Usuń licznik' });
        del.addEventListener('click', () => { dismissed.set(normName(e.name), { sec: -1, at: Date.now() }); saveDism(); entries = entries.filter(x => x.id !== e.id); saveE(); render(); });

        outfit.title = 'Prawy klik: przypisz moją aktualną postać jako zabójcę';
        outfit.addEventListener('contextmenu', ev => {
          ev.preventDefault();
          const h = safe(() => W.Engine.hero.d, null);
          if (!h || !h.nick) return;
          e.killer = { nick: h.nick, icon: h.img || h.icon || '', self: true, dist: 0 };
          saveE(); render(); updateTimers();
          toast('Zabójca: ' + h.nick + ' (Ty).');
        });
        row.addEventListener('dblclick', ev => {
          if (ev.target.closest('.gi-rdel')) return;
          if (e.killer && e.killer.self && e.killer.nick) switchToCharacter(e.killer.nick, e.killer.icon);
          else toast(e.killer ? 'Dwuklik przełącza tylko na twoje postacie (oznaczone „(Ty)”).' : 'Nie wiem, kto to zabił. Zalogowany na właściwej postaci kliknij prawym na pustym outfitcie, aby ją przypisać.');
        });
        const fl = el('div', { className: 'gi-flames' });
        for (let i = 0; i < 8; i++) { const f = el('span'); f.style.left = (i * 12.5 - 5) + '%'; f.style.height = (62 + ((i * 37) % 30)) + '%'; f.style.animationDelay = (-(i * 0.23) % 1.1).toFixed(2) + 's'; f.style.animationDuration = (0.6 + (i % 3) * 0.19).toFixed(2) + 's'; fl.append(f); }
        for (let i = 0; i < 6; i++) { const m = el('i'); m.style.left = (8 + i * 16) + '%'; m.style.animationDelay = (-(i * 0.37)).toFixed(2) + 's'; m.style.animationDuration = (1.1 + (i % 3) * 0.4).toFixed(2) + 's'; fl.append(m); }
        row.append(fl, pic, info, timer, outfit, del);
        rowEls.set(e.id, { row, timer });
        return row;
      }));
    }

    function updateTimers() {
      const now = Date.now();
      rowEls.forEach(({ row, timer }, id) => {
        const e = entries.find(x => x.id === id);
        if (!e) return;
        const rem = remaining(e, now);
        const est = !gameOpen && rem !== Infinity && rem > 0 && e.respSrc !== 'zegar gry' && e.respSrc !== 'ręczny';
        const t1 = timer.firstChild, t2 = timer.lastChild;
        const hasMM = !!(e.minAt && e.maxAt && e.kind !== 'death' && ['H', 'T'].includes(rankTag(e)));
        const inWin = hasMM && rem <= 0 && now < e.maxAt;
        row.classList.toggle('gi-win', inWin);
        if (rem === Infinity) { t1.textContent = '--:--:--'; t2.textContent = ''; row.classList.remove('gi-exp'); }
        else if (hasMM && now < e.maxAt) {
          const toMax = fmtHMS(Math.ceil((e.maxAt - now) / 1000));
          timer.title = 'Min: ' + new Date(e.minAt).toLocaleString() + '\nMax: ' + new Date(e.maxAt).toLocaleString();
          if (now < e.minAt) { t1.textContent = 'min: ' + fmtHMS(Math.ceil((e.minAt - now) / 1000)); t2.textContent = 'max: ' + toMax; row.classList.toggle('gi-exp', false); }
          else { t1.textContent = 'max: ' + toMax; t2.textContent = ''; row.classList.remove('gi-exp'); }
        }
        else { t1.textContent = (est ? '~' : '') + fmtHMS(rem); t2.textContent = ''; timer.title = est ? 'Czas szacunkowy – otwórz Minutnik w grze, aby go poprawić' : 'Prawy klik: ustaw czas respawnu (minuty)'; row.classList.toggle('gi-exp', rem <= 0); }
        const onFire = !!cfg.fire && e.kind !== 'death' && rem !== Infinity && rem <= (cfg.fireSec || 15);
        row.classList.toggle('gi-fire', onFire);
        const fxk = FXROW[cfg.fx] ? cfg.fx : 'fire';
        row.classList.toggle('gi-fblue', (onFire || inWin) && fxk === 'fire' && cfg.fireBlueH !== false && rankTag(e) === 'H');
        if (inWin) row.classList.add('gi-fire');
        Object.keys(FXROW).forEach(k => row.classList.toggle('gi-fx-' + k, k === fxk && row.classList.contains('gi-fire')));
      });
      const want = vis().sort(byRem(now)).map(e => rowEls.get(e.id) && rowEls.get(e.id).row).filter(Boolean);
      const cur = [...listBox.children];
      if (want.length === cur.length && want.some((r, i) => r !== cur[i])) want.forEach(r => listBox.append(r));
    }

    const nameIn = isolate(el('input', { type: 'text', placeholder: 'Nazwa potwora' }));
    nameIn.style.cssText = 'width:120px';
    const lvlIn = isolate(el('input', { type: 'number', min: 1, placeholder: 'lvl' }));
    lvlIn.style.cssText = 'width:44px';
    const minIn = isolate(el('input', { type: 'number', min: 1, placeholder: 'min' }));
    minIn.style.cssText = 'width:52px';
    const note = el('div', { style: 'flex-basis:100%;color:#ffd54f;font-size:11px' });
    const addBtn = el('button', { textContent: 'OK' });
    addBtn.addEventListener('click', () => {
      const name = nameIn.value.trim();
      if (!name) { note.textContent = 'Wpisz nazwę potwora.'; return; }
      const min = Number(minIn.value) || 0;
      const e = {
        id: uid(), name, lvl: Number(lvlIn.value) || 0, wt: 0, rank: '', map: st.mapName || safe(() => W.Engine.map.d.name, ''),
        killedAt: Date.now(), respawnSec: min > 0 ? Math.round(min * 60) : 0, respSrc: min > 0 ? 'ręczny' : '', respText: '',
        watched: false, warned: false, alerted: false, killer: null
      };
      if (!e.respawnSec) { const l = learned(e); if (l) { e.respawnSec = l; e.respSrc = 'zmierzony'; } }
      entries.push(e); saveE(); render(); updateTimers();
      nameIn.value = ''; lvlIn.value = ''; minIn.value = ''; note.textContent = '';
      addForm.style.display = 'none';
      enrich(e);
    });
    const addForm = el('div', { className: 'gi-rform' }, nameIn, lvlIn, minIn, addBtn, note);
    addForm.style.display = 'none';
    const plusBtn = el('button', { className: 'gi-add', textContent: '+', title: 'Dodaj licznik ręcznie' });
    plusBtn.addEventListener('click', () => {
      const open = addForm.style.display === 'none';
      addForm.style.display = open ? 'flex' : 'none';
      if (open) nameIn.focus();
    });

    const chk = (key, label, onChange) => {
      const cb = el('input', { type: 'checkbox', checked: !!cfg[key] });
      cb.addEventListener('change', () => { cfg[key] = cb.checked; writeLS(RCFG_KEY, cfg); if (onChange) onChange(cb.checked); });
      return el('label', { style: 'display:block' }, cb, ' ' + label);
    };
    // Okno minutnika gry ma być otwarte (stąd czyta dokładne czasy), ale może być niewidoczne i nieklikalne – wtedy nie zasłania ekranu i nie da się go przypadkiem zamknąć
    const hideGameApply = () => { let st0 = document.getElementById('gi-hide-gtimer'); if (!cfg.hideGame) { if (st0) st0.remove(); return; } if (!st0) { st0 = document.createElement('style'); st0.id = 'gi-hide-gtimer'; document.head.append(st0); } st0.textContent = '.elite-timer-wnd{opacity:0 !important;pointer-events:none !important}'; };
    hideGameApply();
    const warnIn = isolate(el('input', { type: 'number', min: 0, value: cfg.warn }));
    warnIn.style.cssText = 'width:52px';
    warnIn.addEventListener('change', () => { cfg.warn = Math.max(0, Number(warnIn.value) || 0); writeLS(RCFG_KEY, cfg); });
    const deathIn = isolate(el('input', { type: 'number', min: 1, value: cfg.deathSec }));
    deathIn.style.cssText = 'width:52px';
    deathIn.addEventListener('change', () => { cfg.deathSec = Math.max(1, Number(deathIn.value) || 60); writeLS(RCFG_KEY, cfg); });
    const fireSel = isolate(el('select', {}));
    FIRE_SOUNDS.forEach(([v, l]) => fireSel.append(el('option', { value: v, textContent: l, selected: cfg.fireSound === v })));
    fireSel.addEventListener('change', () => { cfg.fireSound = fireSel.value; writeLS(RCFG_KEY, cfg); playFireSound(cfg.fireSound, cfg.fireVol); });
    const fireVol = isolate(el('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: cfg.fireVol }));
    fireVol.style.cssText = 'width:110px;vertical-align:middle';
    fireVol.addEventListener('change', () => { cfg.fireVol = Number(fireVol.value); writeLS(RCFG_KEY, cfg); playFireSound(cfg.fireSound, cfg.fireVol); });
    const fireTest = el('button', { textContent: '▶ Odtwórz' });
    fireTest.addEventListener('click', () => playFireSound(cfg.fireSound, cfg.fireVol));
    const mmBtn = el('button', { textContent: 'Odczytaj ponownie Min/Max respawnu', title: 'Wymusza ponowny odczyt Min/Max z okna Minutnika gry dla wszystkich widocznych wierszy (okno gry musi być otwarte)' });
    mmBtn.addEventListener('click', () => { entries.forEach(e => { e.mmN = 0; e.mmTry = 0; delete e.minAt; delete e.maxAt; }); saveE(); });
    const clearBtn = el('button', { textContent: 'Wyczyść liczniki' });
    clearBtn.addEventListener('click', () => { entries = []; saveE(); render(); });
    const forgetBtn = el('button', { textContent: 'Zapomnij zmierzone czasy' });
    forgetBtn.addEventListener('click', () => { learn = {}; writeLS(LEARN_KEY, learn); });
    const fillBtn = el('button', { textContent: 'Pobierz brakujące czasy (MargoWorld)' });
    fillBtn.addEventListener('click', () => { entries.filter(e => !e.respawnSec).forEach(enrich); });
    const deathDiagBox = el('div');
    const deathCb = el('input', { type: 'checkbox', checked: cfg.death !== false });
    deathCb.addEventListener('change', () => {
      cfg.death = deathCb.checked; writeLS(RCFG_KEY, cfg);
      if (!cfg.death) { entries = entries.filter(e => e.kind !== 'death'); saveE(); render(); }
    });
    const fireCb = el('input', { type: 'checkbox', checked: !!cfg.fire });
    fireCb.addEventListener('change', () => { cfg.fire = fireCb.checked; writeLS(RCFG_KEY, cfg); updateTimers(); });
    const askTest = el('button', { textContent: 'Pokaż przykład' });
    askTest.addEventListener('click', () => { const ex = entries.find(x => x.killer && x.killer.self && x.kind !== 'death') || entries[0] || { name: 'Przykładowy potwór', killer: null }; showAsk(ex, true); });
    const fxSel = isolate(el('select', {}));
    fxSel.append(el('option', { value: 'fire', textContent: 'Ogień', selected: !FXROW[cfg.fx] }));
    Object.keys(FXROW).forEach(k => fxSel.append(el('option', { value: k, textContent: FXROW[k].n, selected: cfg.fx === k })));
    const fxPrev = el('div', { className: 'gi-rrow gi-fire', style: 'position:relative;margin:4px 0;display:flex;align-items:center;gap:6px;padding:6px 8px;min-height:30px' });
    const mkFxFl = () => { const fl = el('div', { className: 'gi-flames' }); for (let i = 0; i < 8; i++) { const f = el('span'); f.style.left = (i * 12.5 - 5) + '%'; f.style.height = (62 + ((i * 37) % 30)) + '%'; f.style.animationDelay = (-(i * 0.23) % 1.1).toFixed(2) + 's'; f.style.animationDuration = (0.6 + (i % 3) * 0.19).toFixed(2) + 's'; fl.append(f); } for (let i = 0; i < 6; i++) { const m = el('i'); m.style.left = (8 + i * 16) + '%'; m.style.animationDelay = (-(i * 0.37)).toFixed(2) + 's'; m.style.animationDuration = (1.1 + (i % 3) * 0.4).toFixed(2) + 's'; fl.append(m); } return fl; };
    fxPrev.append(mkFxFl(), el('span', { textContent: 'Przykładowy E2', style: 'flex:1' }), el('span', { textContent: '00:00:12', style: 'font-variant-numeric:tabular-nums' }));
    const syncFxPrev = () => { const k = FXROW[cfg.fx] ? cfg.fx : 'fire'; Object.keys(FXROW).forEach(x => fxPrev.classList.toggle('gi-fx-' + x, x === k)); };
    fxSel.addEventListener('change', () => { cfg.fx = fxSel.value; writeLS(RCFG_KEY, cfg); syncFxPrev(); updateTimers(); });
    syncFxPrev();
    const fxTiles = tileify(fxSel, (v) => { const f = FXROW[v]; return f ? { css: `background:linear-gradient(0deg,${f.bg},${f.bg2});border:1px solid ${f.c};`, icon: f.ic } : { css: 'background:linear-gradient(0deg,#4a0f0a,#140505);border:1px solid #ff3b30;', icon: '🔥' }; }, 4);
    const fireIn = isolate(el('input', { type: 'number', min: 1, max: 600, value: cfg.fireSec || 15 }));
    fireIn.style.cssText = 'width:48px';
    fireIn.addEventListener('change', () => { cfg.fireSec = Math.max(1, Number(fireIn.value) || 15); writeLS(RCFG_KEY, cfg); updateTimers(); });
    const swInfo = el('div', { style: 'color:#9ccc65;font-size:10px;word-break:break-all' });
    const paintSw = () => { swInfo.textContent = cfg.swOpener ? 'Zapisany przycisk: ' + cfg.swOpener : 'Nie wskazano przycisku (próbuję znaleźć listę postaci sam).'; };
    paintSw();
    const cssPath = n => {
      const parts = [];
      for (let c = n; c && c.nodeType === 1 && c !== document.body && parts.length < 4; c = c.parentElement) {
        if (c.id && !/^\d/.test(c.id)) { parts.unshift('#' + CSS.escape(c.id)); break; }
        const cls = [...c.classList].filter(x => !/^\d|hover|active|selected|focus/i.test(x)).slice(0, 2).map(x => '.' + CSS.escape(x)).join('');
        let part = c.tagName.toLowerCase() + cls;
        const sib = c.parentElement ? [...c.parentElement.children].filter(x => x.tagName === c.tagName) : [];
        if (sib.length > 1) part += ':nth-of-type(' + (sib.indexOf(c) + 1) + ')';
        parts.unshift(part);
      }
      return parts.join(' > ');
    };
    const pickBtn = el('button', { textContent: 'Wskaż przycisk' });
    pickBtn.addEventListener('click', () => {
      toast('Kliknij teraz w grze przycisk, który otwiera okno przelogowania…');
      const h = ev => {
        if (ev.target.closest('.gi-float,#gi-panel')) return;
        document.removeEventListener('click', h, true);
        const t = ev.target.closest('button,a,[role=button]') || ev.target;
        cfg.swOpener = cssPath(t); writeLS(RCFG_KEY, cfg); paintSw();
        toast('Zapisano przycisk przelogowania.');
      };
      setTimeout(() => document.addEventListener('click', h, true), 50);
    });
    const clearSwBtn = el('button', { textContent: 'Wyczyść' });
    clearSwBtn.addEventListener('click', () => { cfg.swOpener = ''; writeLS(RCFG_KEY, cfg); paintSw(); });
    const resetPosBtn = el('button', { textContent: 'Resetuj pozycję okna' });
    resetPosBtn.addEventListener('click', () => { if (view.resetPos) view.resetPos(); });

    const prim = o => { const r = {}; Object.keys(o || {}).forEach(k => { const v = o[k]; if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) r[k] = typeof v === 'string' ? v.slice(0, 80) : v; }); return r; };
    const diagBox = isolate(el('textarea', { rows: 6, readOnly: true, placeholder: 'Kliknij „Diagnostyka respawnów”.' }));
    diagBox.style.fontSize = '10px';
    const diagBtn = el('button', { textContent: 'Diagnostyka respawnów' });
    diagBtn.addEventListener('click', () => {
      const raw = safe(() => W.Engine.others.check(), null) || safe(() => W.Engine.others.list, null) || {};
      const oth = Object.values(raw).slice(0, 2).map(o => prim((o && o.d) ? o.d : o));
      const cfgPaths = {};
      Object.keys(safe(() => W.CFG, {}) || {}).filter(k => /path|cdn|url/i.test(k)).forEach(k => { cfgPaths[k] = String(W.CFG[k]).slice(0, 100); });
      const out = {
        map: safe(() => ({ id: W.Engine.map.d.id, name: W.Engine.map.d.name }), null),
        hero: prim(safe(() => W.Engine.hero.d, {})),
        elitesNow: [...(elitesNow() || new Map()).values()].slice(0, 5).map(prim),
        othersApi: { hasOthers: !!safe(() => W.Engine.others, null), keys: safe(() => Object.keys(W.Engine.others), []) },
        othersSample: oth,
        cfgPaths,
        lastKill: lastKillDbg, askRelog: askDbg,
        events: evLog.slice(),
        charSwitch: { engineKeys: safe(() => Object.keys(W.Engine).filter(k => /char|login|acc|switch|relog|user/i.test(k)), []), nodes: [...document.querySelectorAll('[class*="char" i],[class*="account" i],[id*="char" i]')].filter(n => !n.closest('#gi-resp-win,#gi-panel')).slice(0, 12).map(n => ({ tag: n.tagName, cls: String(n.className || '').slice(0, 60), text: (n.innerText || '').replace(/\s+/g, ' ').slice(0, 80) })) },
        iconCacheSize: Object.keys(iconCache).length,
        npcTplSample: safe(() => { const t = W.Engine.npcTplManager; return { keys: Object.keys(t).slice(0, 25), sample: prim(Object.values(t).find(v => v && typeof v === 'object') || {}) }; }, null),
        npcIconManagerKeys: safe(() => Object.keys(W.Engine.npcIconManager).slice(0, 25), []),
        gameTimerRows: gameRowsDbg, minMaxRead: lastMM,
        mmProbe: (() => { const all = allTipsEntries(); return { allTipsCount: all.length, withMin: all.map(([k, v]) => [k, htmlText(v).replace(/\s+/g, ' ')]).filter(x => /Min:/.test(x[1])).slice(0, 4).map(x => x[0] + ': ' + x[1].slice(0, 160)), sample: all.slice(-3).map(([k, v]) => k + ': ' + htmlText(v).replace(/\s+/g, ' ').slice(0, 100)), rowNodes: [...document.querySelectorAll('.elite-timer-wnd [tip-id]')].slice(0, 4).map(n => n.getAttribute('tip-id') + ' ' + String(n.className).slice(0, 40)), rowTipAttrs: [...document.querySelectorAll('.elite-timer-wnd *')].filter(n => [...n.attributes].some(a => /tip/i.test(a.name))).slice(0, 4).map(n => n.tagName + ' ' + [...n.attributes].map(a => a.name + '=' + a.value.slice(0, 20)).join(' ')), htmlSample: (document.querySelector('.elite-timer-wnd') || { outerHTML: '' }).outerHTML.slice(0, 700) }; })(), entriesMM: entries.slice(-6).map(e => ({ name: e.name, minAt: e.minAt, maxAt: e.maxAt, tries: e.mmN })),
        engineDead: { type: typeof safe(() => W.Engine.dead, undefined), val: String(safe(() => W.Engine.dead, undefined)).slice(0, 60) },
        deadController: prim(safe(() => W.Engine.deadController, {})), deadControllerKeys: safe(() => Object.keys(W.Engine.deadController).slice(0, 40), []),
        heroesRespManagerKeys: safe(() => Object.keys(W.Engine.heroesRespManager).slice(0, 40), []),
        interfaceTimerManagerKeys: safe(() => Object.keys(W.Engine.interfaceTimerManager).slice(0, 40), []),
        death: (checkDeath(), deathDbg),
        heroPic: (() => { const hd = safe(() => W.Engine.hero.d, {}) || {}; const f = {}; ['img', 'icon', 'outfit', 'look', 'gender', 'prof'].forEach(k => { if (hd[k] !== undefined) f[k] = String(hd[k]).slice(0, 120); }); const ic = hd.img || hd.icon || hd.outfit || ''; return { fields: f, urls: outfitUrls(ic), perfHit: perfUrl(ic), opath: safe(() => W.CFG.opath, null), npath: safe(() => W.CFG.npath, null) }; })(),
        engineKeys: safe(() => Object.keys(W.Engine).filter(k => /tim|resp|dead|npc|hero|boss|clock/i.test(k)), []),
        gameTimerNodes: [...document.querySelectorAll(TIMER_SEL)].filter(n => !n.closest('#gi-resp-win,#gi-panel,.gi-float')).slice(0, 12).map(n => ({ tag: n.tagName, cls: String(n.className || '').slice(0, 70), id: n.id, text: (n.innerText || '').replace(/\s+/g, ' ').slice(0, 100) })),
        perfSample: resSeen.slice(-6), npcPicUrls: [...(elitesNow() || new Map()).values()].slice(0, 3).map(n => ({ nick: n.nick, icon: n.icon, tried: npcUrls(n.icon) })),
        entriesDbg: entries.slice(-6).map(e => ({ name: e.name, npcIcon: e.npcIcon, respawnSec: e.respawnSec, src: e.respSrc, mw: e.mwNote })),
        heroFull: prim(safe(() => W.Engine.hero.d, {})),
        learned: learn
      };
      diagBox.value = JSON.stringify(out, null, 1);
      diagBox.select();
      if (navigator.clipboard) navigator.clipboard.writeText(diagBox.value).catch(() => {});
    });

    const diagSec = el('details');
    diagSec.append(el('summary', { textContent: 'Diagnostyka' }), diagBtn, diagBox);
    const settingsBox = setTabs([
      ['Wizualne', [
        chk('minimal', 'Minimalistyczny minutnik: tylko napisy (bez grafik potworów i outfitów, bez ramek wierszy)', () => { if (view.onCfg) view.onCfg(); }),
        chk('fireBlueH', 'Herosi: niebieski ogień zamiast czerwonego przy zbliżaniu się do minimalnego respawnu', () => { render(); updateTimers(); }),
        el('div', { style: 'margin-top:4px' }, fireCb, ' Efekt i ramka, gdy do respawnu zostaje ≤ ', fireIn, ' s'),
        el('div', { style: 'margin-top:6px;font-weight:bold' }, 'Rodzaj efektu'), fxTiles, fxPrev,
      el('div', { style: 'margin-top:6px;font-weight:bold' }, 'Kolory i poświata'),
        ...STYLE_TAGS.map(([t, lb]) => {
          const cur = styleOf(t);
          const ci = el('input', { type: 'color', value: cur.c });
          const gi = isolate(el('input', { type: 'range', min: 0, max: 24, step: 1, value: cur.g }));
          gi.style.cssText = 'width:80px;vertical-align:middle';
          const gv = el('span', { textContent: cur.g, style: 'display:inline-block;width:18px;text-align:right' });
          const rb = el('button', { textContent: '↺', title: 'Przywróć domyślne', style: 'padding:0 5px' });
          const save = () => { cfg.styles[t] = { c: ci.value, g: Number(gi.value) }; writeLS(RCFG_KEY, cfg); render(); updateTimers(); };
          ci.addEventListener('input', save);
          gi.addEventListener('input', () => { gv.textContent = gi.value; save(); });
          rb.addEventListener('click', () => { delete cfg.styles[t]; writeLS(RCFG_KEY, cfg); const d = styleOf(t); ci.value = d.c; gi.value = d.g; gv.textContent = d.g; render(); updateTimers(); });
          const sw = el('span', { textContent: `[${t}] ${lb}`, style: `display:inline-block;min-width:104px;color:${RANK_TAG_COLORS[t] || '#ddd'}` });
          return el('div', { style: 'display:flex;align-items:center;gap:6px;margin:2px 0' }, sw, ci, el('span', { textContent: 'poświata', style: 'color:#888;font-size:10px' }), gi, gv, rb);
        })
      ]],
      ['Funkcje', [
        (() => {
          const out = isolate(el('textarea', { readOnly: true, rows: 8, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none;margin-top:4px' }));
          const btn = el('button', { textContent: '🔍 Diagnoza źródła minutnika (wklej mi wynik)', title: 'Szuka w grze danych minutnika, żeby dodatek nie potrzebował otwartego okna gry', style: 'margin-bottom:6px', onclick: () => {
            const E = W.Engine, res = {}, RE = /elite|timer|respawn|spawn|boss|minut|titan|heros/i;
            try {
              res.oknoGryJestWDOM = !!document.querySelector('.elite-timer-wnd');
              res.engineKlucze = Object.keys(E).filter(k => RE.test(k)).map(k => { let v; try { v = E[k]; } catch (e) { return k + ':?'; } return k + ':' + (Array.isArray(v) ? 'array' + v.length : typeof v) + (v && typeof v === 'object' ? ' {' + Object.keys(v).slice(0, 25).join(',') + '}' : ''); });
              const seen = new Set(), found = []; let budget = 6000;
              const walk = (o, path, dep) => { if (!o || typeof o !== 'object' || seen.has(o) || budget-- <= 0 || dep > 4 || found.length >= 25) return; seen.add(o);
                let ks; try { ks = Object.keys(o); } catch (e) { return; }
                for (const k of ks) { let v; try { v = o[k]; } catch (e) { continue; } const pp = path + '.' + k;
                  if (RE.test(k) && !(v && v.nodeType)) { let smp = ''; try { smp = JSON.stringify(v, (kk, x) => (typeof x === 'function' ? undefined : (x && x.nodeType ? undefined : x))).slice(0, 220); } catch (e) { smp = typeof v; } found.push(pp + ' = ' + smp); }
                  if (v && typeof v === 'object' && !v.nodeType && v !== W && v !== document) walk(v, pp, dep + 1); } };
              walk(E, 'Engine', 0); res.znalezioneWEngine = found;
              res.domElementy = [...document.querySelectorAll('*')].filter(n => !n.closest('[id^="gi-"],.gi-float') && RE.test(String(n.className && n.className.baseVal != null ? n.className.baseVal : n.className) + ' ' + n.id + ' ' + (n.getAttribute('title') || ''))).slice(0, 15).map(n => ({ tag: n.tagName.toLowerCase(), cls: String(n.className).slice(0, 70), id: n.id, vis: !!n.offsetParent, txt: (n.textContent || '').trim().slice(0, 60) }));
              res.globalne = Object.keys(W).filter(k => RE.test(k)).slice(0, 15);
            } catch (e) { res.blad = String(e); }
            out.value = JSON.stringify(res, null, 1); out.style.display = 'block'; out.select();
          } });
          return el('div', {}, btn, out);
        })(),
        chk('hideGame', 'Ukryj okno minutnika gry (zostaw je otwarte – jest niewidoczne i nieklikalne, a czasy nadal są odczytywane)', hideGameApply),
        el('div', { textContent: 'WYMAGA: włączonego i widocznego minutnika z gry. Schowaj go pod tym oknem, a czasy będą dokładne.', style: 'color:#ffd54f;margin-bottom:4px' }),
        el('div', { textContent: 'Licznik powstaje, gdy elita, heros lub tytan zniknie z Twojej mapy. Zabójca to przypuszczenie: gracz najbliżej potwora.', style: 'color:#888;margin-bottom:4px' }),
        chk('alwaysSelf', 'Zawsze zapisuj moją (aktualną) postać jako zabójcę – dwuklik przełącza na nią także przy biciu w grupie'),
      el('div', { style: 'margin-top:4px' }, 'Śledź rangi: ', ...[['E2', 'E2'], ['H', 'Heros'], ['T', 'Tytan'], ['E', 'Elita']].map(([t, lb]) => {
        const cb = el('input', { type: 'checkbox', checked: tagOn(t) });
        cb.addEventListener('change', () => {
          cfg.tags = Object.assign({}, cfg.tags, { [t]: cb.checked }); writeLS(RCFG_KEY, cfg);
          if (!cb.checked) { entries = entries.filter(e => e.kind === 'death' || rankTag(e) !== t); saveE(); }
          render();
        });
        return el('label', { style: 'margin-right:6px;white-space:nowrap' }, cb, ' ' + lb);
      })),
        el('div', {}, deathCb, ' Pokazuj odrodzenie mojej postaci'),
        el('div', { style: 'margin:4px 0' }, el('button', { textContent: '🔍 Diagnoza śmierci (kliknij, gdy postać jest martwa)', onclick: () => { const E = W.Engine || {}, h = safe(() => E.hero.d, {}) || {}; const flags = {}; Object.keys(E).forEach(k => { try { const v = E[k]; if (typeof v === 'boolean' || (typeof v === 'number' && /dead|death|die|alive|resp/i.test(k))) flags[k] = v; } catch (e2) { /* */ } }); const hv = {}; Object.keys(h).forEach(k => { const v = h[k]; if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length < 24)) hv[k] = v; }); const pops = [...document.querySelectorAll('[class*="alert" i],[class*="popup" i],[class*="dead" i],[class*="death" i],[class*="window" i],[class*="message" i]')].filter(n => n.offsetParent !== null && !n.closest('.gi-float,#gi-panel')).map(n => String(n.className).slice(0, 50) + ' => ' + (n.innerText || '').replace(/\s+/g, ' ').slice(0, 90)).filter(x => /zgin|pokon|martw|odrodz|wskrze|powr|zycia|życia/i.test(x)).slice(0, 8); const t = JSON.stringify({ state: readDeathState(), flags, hero: hv, okna: pops }, null, 1); const ta = el('textarea', { readOnly: true, rows: 8, style: 'width:100%;box-sizing:border-box;font-size:10px' }); ta.value = t; deathDiagBox.replaceChildren(ta); ta.select(); } }), deathDiagBox),
        el('div', { style: 'margin:4px 0' }, el('button', { textContent: '☠ Zacznij licznik odrodzenia teraz', title: 'Gdy gra nie zostanie wykryta jako „martwa”, możesz ręcznie uruchomić licznik odrodzenia (czas z pola niżej)', onclick: () => { const h = safe(() => W.Engine.hero.d, null) || {}; entries = entries.filter(e => !(e.kind === 'death' && !e.ended)); entries.push({ id: uid(), kind: 'death', name: h.nick || 'Moja postać', lvl: h.lvl || 0, wt: 0, rank: '', map: safe(() => W.Engine.map.d.name, ''), killedAt: Date.now(), respawnSec: cfg.deathSec || 60, respSrc: 'ręczny', respText: '', watched: false, warned: true, alerted: true, manual: true, killer: { nick: h.nick || '', icon: h.img || h.icon || h.outfit || '', self: true, dist: 0 } }); saveE(); render(); } })),
        el('div', {}, 'Odrodzenie postaci, gdy gra nie poda czasu: ', deathIn, ' s'),
        el('div', { style: 'margin:4px 0' }, 'Dźwięk przy zapaleniu się ognia (raz na respawn): ', fireSel, ' ', fireTest, el('div', {}, 'Głośność: ', fireVol)),
        chk('askRelog', 'Pokaż okienko „Respi … – przelogować?” tylko dla E2 (przelogowanie dopiero po kliknięciu)'),
        el('div', { style: 'color:#888;font-size:10px' }, 'Okienko pojawia się w tej samej chwili co ogień (ustawiasz to w Wizualne: „Ogień i czerwona ramka, gdy do respawnu zostaje ≤ … s”). ', askTest),
        chk('sound', 'Dźwięk'),
        chk('desktop', 'Powiadomienia systemowe', on => { if (on && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }),
        el('div', {}, 'Ostrzeż na ', warnIn, ' s przed respawnem (0 = wyłączone)'),
      el('div', { style: 'margin-top:6px;font-weight:bold;color:#ddd' }, 'Przelogowanie (dwuklik na wierszu)'),
      el('div', { style: 'color:#888;font-size:10px' }, 'Jeśli używasz okna przelogowania z innego dodatku: kliknij „Wskaż przycisk” i potem w grze kliknij przycisk, który to okno otwiera.'),
      el('div', {}, pickBtn, ' ', clearSwBtn), swInfo,
        el('div', {}, mmBtn), el('div', {}, clearBtn, ' ', forgetBtn), el('div', {}, fillBtn),
        diagSec
      ]],
      ['Okno', [
        chk('autoH', 'Wysokość okna dopasowuje się do liczby potworów (szerokość ustawiasz ręcznie)', () => { if (view.onCfg) view.onCfg(); }),
        el('div', {}, resetPosBtn)
      ]]
    ]);
    const gearBtn = el('button', { textContent: '⚙', title: 'Ustawienia (osobne okno)' });
    gearBtn.addEventListener('click', () => { if (view.openSettings) view.openSettings(); });

    const gameHint = el('div', { className: 'gi-ghint', textContent: 'Aby czasy były dokładne, otwórz minutnik z gry i zostaw go widocznego – najlepiej schowany pod tym oknem. Bez niego czasy są tylko szacowane (~).' });
    gameHint.style.cssText = 'display:none;margin:4px 0;padding:4px 6px;font-size:10px;color:#ffd54f;border:1px dashed #8a7430;border-radius:3px';
    const view = el('div', {}, tabsBox, gameHint, listBox, toastEl, plusBtn, addForm);
    view.settingsBox = settingsBox;
    view.cfg = cfg;
    view.gearBtn = gearBtn;

    render(); updateTimers();
    let lastTick = 0;
    setInterval(() => {
      if (!respEnabled) return;
      const t = Date.now();
      try {
        if (t - lastTick >= 950) { lastTick = t; tick(); checkTimers(); }
        else syncFromGame();
      } catch (err) { log('respawny – błąd', err); }
      if (view.offsetParent !== null) updateTimers();
    }, 100);
    return view;
  }

  const DROPS_ON_KEY = 'gi_drops_on_v1';
  let dropsEnabled = (() => { try { return lsGet(DROPS_ON_KEY) !== '0'; } catch (e) { return true; } })();
  const DR_COL = { her: '#4fc3f7', uni: '#ffd54f', leg: '#ff9800' };
  const DR_CFG_KEY = 'gi_drops_cfg_v1';

  function itemUrls(icon) {
    if (!icon || typeof icon !== 'string') return [];
    const pf = perfUrl(icon);
    const out = pf ? [pf] : [];
    if (/^(https?:)?\/\//i.test(icon)) { const u = cleanUrl(icon.startsWith('//') ? 'https:' + icon : icon); if (u) out.push(u); return out; }
    [safe(() => W.CFG.a_ipath, ''), safe(() => W.CFG.ipath, ''), '/obrazki/itemy/'].filter(Boolean).forEach(base => {
      try { const u = cleanUrl(new URL(String(base).replace(/\/+$/, '') + '/' + icon.replace(/^\/+/, ''), location.origin).href); if (u && !out.includes(u)) out.push(u); } catch (e) {  }
    });
    return out;
  }
  function allItemsList() {
    const it = safe(() => W.Engine.items, null);
    if (!it) return [];
    const unwrap = x => (x && x.d) ? x.d : x;
    const asList = src => { if (!src || typeof src !== 'object') return null; const a = Array.isArray(src) ? src : Object.values(src); const f = a.map(unwrap).filter(x => x && typeof x === 'object' && x.id != null); return f.length ? f : null; };
    for (const k of ['items', 'allItems', 'itemsData', 'fetchedItems']) { const r = safe(() => asList(it[k]), null); if (r) return r; }
    const g = safe(() => it.getAllItems && it.getAllItems(), null);
    const rg = asList(g); if (rg) return rg;
    for (const k of Object.keys(it)) { const r = safe(() => asList(it[k]), null); if (r && r.length > 2 && r.some(x => x.name || x.icon)) return r; }
    return [];
  }
  function rarityOfItem(d) {
    const txt = [d.stat, d.rarity, d.rar, d.quality].filter(v => v != null).join(' ').toLowerCase();
    if (/legendary|legend|legendarny/.test(txt)) return 'leg';
    if (/heroic|heroiczn/.test(txt)) return 'her';
    if (/unique|unikat/.test(txt)) return 'uni';
    const node = document.querySelector('[class*="item-id-' + d.id + '"]');
    const hl = node && node.querySelector('[class*="t-"]');
    const cls = hl ? clsOf(hl) : '';
    if (/\bt-leg\w*/.test(cls)) return 'leg';
    if (/\bt-her\w*/.test(cls)) return 'her';
    if (/\bt-uni\w*/.test(cls)) return 'uni';
    return '';
  }
  function buildDropsView() {
    let hid = 0, dst = null;
    const keyFor = id => 'gi_drops_v2_' + id;
    const loadFor = id => {
      const v = readLS(keyFor(id), null);
      if (!v || typeof v !== 'object') return { known: [], left: [], leg: [] };
      const left = Array.isArray(v.left) ? v.left : (v.her || []).map(x => Object.assign({ r: 'her' }, x));
      return { known: v.known || [], left, leg: v.leg || [] };
    };
    const saveD = () => { if (dst && hid) writeLS(keyFor(hid), { known: dst.known.slice(-800), left: dst.left, leg: dst.leg }); };
    const startAt = Date.now();
    let dcfg = Object.assign({ her: true, uni: false, n: 9, chests: false }, readLS(DR_CFG_KEY, {}));
    let lastFight = 0, wasFight = false;
    setInterval(() => { try { const b = inBattle(); if (b) lastFight = Date.now(); else if (wasFight) lastFight = Date.now(); wasFight = b; } catch (e) { /* */ } }, 400);
    const fromFight = () => Date.now() - lastFight < 25000;
    dcfg.n = Math.min(9, Math.max(3, Number(dcfg.n) || 9));

    const statusEl = el('div', { style: 'color:#78909c;font-size:10px;padding:0 4px 3px' });
    const view = el('div', { className: 'gi-drops' });
    const STAT_PL = { lvl: 'Wymagany poziom', dmg: 'Atak fizyczny', ac: 'Pancerz', hp: 'Życie', mana: 'Mana', resfire: 'Odp. na ogień', reslight: 'Odp. na błyskawice', resfrost: 'Odp. na zimno', resmanaburn: 'Odp. na spalenie many', absorb: 'Absorpcja fizyczna', absorbm: 'Absorpcja magiczna', crit: 'Cios krytyczny', critmval: 'Siła kryt. magicznego', critval: 'Siła ciosu kryt.', evade: 'Unik', blok: 'Blok', pierce: 'Przebicie', slow: 'Spowolnienie', sa: 'Szybkość ataku', heal: 'Leczenie', manabon: 'Mana', energybon: 'Energia', str: 'Siła', agi: 'Zwinność', int: 'Intelekt', acdmg: 'Pancerz/atak', rarity: 'Rzadkość', legbon: 'Bonus legendy', opis: 'Opis', reqp: 'Profesja' };
    let tipEl = null;
    function hideTip() { if (tipEl) { tipEl.remove(); tipEl = null; } }
    function moveTip(ev) { if (!tipEl) return; const bb = tipEl.getBoundingClientRect(); const w = Math.max(tipEl.offsetWidth, bb.width), h = Math.max(tipEl.offsetHeight, bb.height, tipEl.scrollHeight); let x = ev.clientX + 14, y = ev.clientY + 14; if (x + w > innerWidth - 4) x = ev.clientX - w - 14; if (y + h > innerHeight - 4) y = ev.clientY - h - 10 >= 4 ? ev.clientY - h - 10 : Math.max(4, innerHeight - h - 4); tipEl.style.left = Math.max(4, x) + 'px'; tipEl.style.top = y + 'px'; }
    const lazySeen = new Set();
    function showTip(rec, kind, ev) {
      hideTip();
      if (!rec.tip && !lazySeen.has(rec.id)) {
        lazySeen.add(rec.id);
        const node = [...document.querySelectorAll('.item-id-' + String(rec.id).replace(/[^\w-]/g, ''))].find(n => !n.closest('.gi-float,#gi-panel,.gi-dtip'));
        if (node) captureTip(node, rec.name, false).then(h => { if (h) { rec.tip = h; saveD(); renderD(); if (tipEl) showTip(rec, kind, ev); } });
      }
      const c = DR_COL[kind] || '#ddd';
      tipEl = el('div', { className: 'gi-dtip' });
      if (rec.tip) {
        tipEl.style.cssText = 'position:fixed;z-index:100001;pointer-events:none;max-width:340px;width:max-content;display:block';
        tipEl.innerHTML = rec.tip;
        [tipEl.firstElementChild].filter(Boolean).forEach(x => { x.style.setProperty('position', 'static', 'important'); x.style.setProperty('transform', 'none', 'important'); x.style.setProperty('margin', '0', 'important'); if (x.style) { const p = x.style.position; if (p === 'absolute' || p === 'fixed') x.style.position = 'static'; x.style.left = x.style.top = x.style.right = x.style.bottom = 'auto'; x.style.transform = 'none'; if (x.style.display === 'none') x.style.display = 'block'; x.style.visibility = 'visible'; x.style.opacity = '1'; } });
        document.body.append(tipEl);
        try {
          const src = rec._src || rec.snap || '';
          if (src) {
            const cvs = [...tipEl.querySelectorAll('canvas')];
            cvs.forEach(cv => { const im = new Image(); im.src = src; im.className = cv.className; im.style.cssText = 'width:' + (cv.clientWidth || 32) + 'px;height:' + (cv.clientHeight || 32) + 'px;object-fit:contain;image-rendering:pixelated'; cv.replaceWith(im); });
            if (!cvs.length) {
              const box = [...tipEl.querySelectorAll('div,span')].find(n => !n.children.length && !n.textContent.trim() && n.offsetWidth >= 24 && n.offsetWidth <= 80 && Math.abs(n.offsetWidth - n.offsetHeight) < 6);
              if (box) { box.style.setProperty('background', 'url("' + src + '") center/contain no-repeat', 'important'); box.style.imageRendering = 'pixelated'; }
            }
          }
        } catch (err) {  }
        moveTip(ev); return;
      }
      tipEl.style.cssText = 'position:fixed;z-index:100001;max-width:300px;pointer-events:none;background:rgba(8,8,8,.97);border:1px solid ' + c + ';box-shadow:0 0 8px ' + c + ';border-radius:4px;padding:6px 8px;color:#ddd;font:12px/1.4 Arial,sans-serif';
      tipEl.append(el('div', { textContent: rec.name, style: 'font-weight:bold;color:' + c }));
      const RN = { her: 'Heroiczny', uni: 'Unikatowy', leg: 'Legendarny' };
      tipEl.append(el('div', { textContent: RN[rec.r] || '', style: 'color:' + c + ';font-size:11px' }));
      const d = rec.d || {};
      const stat = String(d.stat || '');
      stat.split(';').filter(Boolean).forEach(kv => { const i = kv.indexOf('='); const k = i < 0 ? kv : kv.slice(0, i), v = i < 0 ? '' : kv.slice(i + 1); if (!STAT_PL[k] || k === 'rarity' || v === '') return; const PROF = { w: 'Wojownik', m: 'Mag', p: 'Paladyn', t: 'Tropiciel', h: 'Łowca', b: 'Tancerz ostrzy' }; tipEl.append(el('div', { textContent: STAT_PL[k] + ': ' + (k === 'reqp' ? v.split('').map(ch => PROF[ch] || ch).join(', ') : v) })); });
      if (d.pr) tipEl.append(el('div', { textContent: 'Wartość: ' + d.pr, style: 'color:#888;font-size:11px' }));
      tipEl.append(el('div', { textContent: 'Uproszczony opis – brak zapisu opisu z gry dla tego przedmiotu.', style: 'color:#a58a3a;font-size:10px;margin-top:3px' }));
      tipEl.append(el('div', { textContent: 'Wypadło: ' + new Date(rec.t).toLocaleString() + ' · prawy klik: usuń', style: 'color:#78909c;font-size:10px;margin-top:3px' }));
      document.body.append(tipEl); moveTip(ev);
    }
    function captureTip(node, name, probe) {
      return new Promise(resolve => {
        try {
          const added = [];
          const mo = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && !n.closest('.gi-float,#gi-panel,.gi-dtip')) added.push(n); })));
          mo.observe(document.body, { childList: true, subtree: true });
          const tipish = () => [...document.querySelectorAll('[class*="tip" i],[id*="tip" i]')].filter(n => !n.closest('.gi-float,#gi-panel,.gi-dtip,.gi-dslot'));
          const before = new Set(tipish());
          const fire = (type, T) => node.dispatchEvent(new T(type, { bubbles: true, cancelable: true, clientX: r.left + 4, clientY: r.top + 4 }));
          const r = node.getBoundingClientRect();
          ['pointerover', 'pointerenter'].forEach(t => fire(t, PointerEvent)); ['mouseover', 'mouseenter', 'mousemove'].forEach(t => fire(t, MouseEvent));
          try { const jq = W.jQuery || W.$; if (typeof jq === 'function') jq(node).trigger('mouseenter').trigger('mouseover').trigger('mousemove'); } catch (err) {  }
          setTimeout(() => {
            mo.disconnect();
            let html = '', info = null;
            try {
              const want = normName(name);
              const has = n => normName(n.textContent || '').includes(want);
              const pool = [...added.filter(has), ...tipish().filter(n => !before.has(n) && has(n)), ...tipish().filter(has)];
              const outer = pool.filter(n => !pool.some(o => o !== n && o.contains(n)));
              const pick = pool.find(n => n.matches && n.matches('.tip-wrapper')) || outer[0];
              if (probe) info = { added: added.slice(0, 8).map(n => ({ tag: n.tagName, cls: String(n.className).slice(0, 60), text: (n.textContent || '').replace(/\s+/g, ' ').slice(0, 60) })), tipish: tipish().filter(n => !before.has(n)).slice(0, 5).map(n => String(n.className).slice(0, 60)), picked: pick ? String(pick.className).slice(0, 60) : null, attrs: [...node.attributes].map(a => a.name + '=' + String(a.value).slice(0, 30)) };
              if (pick) {
                const doc = new DOMParser().parseFromString('<div>' + pick.outerHTML + '</div>', 'text/html');
                doc.querySelectorAll('script,iframe').forEach(x => x.remove());
                doc.querySelectorAll('*').forEach(x => [...x.attributes].forEach(a => { if (/^on/i.test(a.name)) x.removeAttribute(a.name); }));
                html = doc.body.firstChild.innerHTML;
              }
            } catch (err) {  }
            ['mouseout', 'mouseleave'].forEach(t => fire(t, MouseEvent)); ['pointerout', 'pointerleave'].forEach(t => fire(t, PointerEvent));
            html = html.length > 20 && html.length < 30000 ? html : '';
            resolve(probe ? { html, info } : html);
          }, probe ? 900 : 600);
        } catch (err) { resolve(probe ? { html: '', info: String(err) } : ''); }
      });
    }
    const compactD = d => { const o = {}; if (!d) return o; let n = 0; for (const k of Object.keys(d)) { const v = d[k]; if ((typeof v === 'string' && v.length < 900) || typeof v === 'number') { o[k] = v; if (++n > 40) break; } } return o; };
    const mkSlot = (rec, kind, list) => {
      const c = DR_COL[kind];
      const slot = el('div', { className: 'gi-dslot' });
      slot.style.borderColor = rec ? c : '#333';
      if (rec) {
        slot.style.boxShadow = `0 0 6px ${c}`;
        slot.addEventListener('mouseenter', ev => showTip(rec, kind, ev));
        slot.addEventListener('mousemove', ev => moveTip(ev));
        slot.addEventListener('mouseleave', hideTip);
        const urls = itemUrls(rec.icon);
        const next = () => { const u = urls.shift() || (rec.snap && !rec.snapTried ? (rec.snapTried = 1, rec.snap) : ''); if (!u) { slot.textContent = '?'; return; } const im = new Image(); im.onload = () => { rec._src = u; im.style.cssText = 'max-width:100%;max-height:100%;image-rendering:pixelated'; slot.textContent = ''; slot.append(im); }; im.onerror = next; im.src = u; };
        next();
        slot.addEventListener('contextmenu', ev => { ev.preventDefault(); hideTip(); if (kind === 'leg') dst.leg = dst.leg.filter(x => x !== rec); else dst.left = dst.left.filter(x => x !== rec); saveD(); renderD(); });
      }
      return slot;
    };
    function renderD() {
      const mk = (list, n, forced) => { const g = el('div', { className: 'gi-dgrp' }); for (let i = 0; i < n; i++) { const rec = list[i]; g.append(mkSlot(rec, rec ? (forced || rec.r) : (forced || 'her'), list)); } return g; };
      const left = ((dst && dst.left) || []).filter(x => dcfg[x.r]);
      view.replaceChildren(mk(left, dcfg.n), el('div', { className: 'gi-dsep' }), mk((dst && dst.leg) || [], 3, 'leg'));
    }
    const RAR_RE = /(?:^|\s)t-(leg|her|uni)\w*/;
    function domLoot() {
      const out = new Map();
      document.querySelectorAll('[class*="item-id-"]').forEach(node => {
        if (node.closest('#gi-panel,.gi-float,[class*="tip" i]')) return;
        const id = idOf(node);
        if (!id || out.has(id)) return;
        const d = itemData(id);
        const inLoot = !!node.closest('[class*="loot" i]');
        const loc = d && d.loc != null ? String(d.loc) : '';
        if (!inLoot && !(loc === 'l' || loc === 'loot')) return;
        if (loc === 'g') return;
        let r = '';
        for (const c of [node, ...node.querySelectorAll('*')]) { const m = RAR_RE.exec(clsOf(c) + ' ' + (c.getAttribute && c.getAttribute('data-item-type') || '')); if (m) { r = m[1]; break; } }
        if (!r) { const m = /rarity=(unique|heroic|legendary)/.exec(String((d && d.stat) || '')); if (m) r = { unique: 'uni', heroic: 'her', legendary: 'leg' }[m[1]]; }
        if (!r) { const t = node.getAttribute('data-item-type') || ''; if (/uni/i.test(t)) r = 'uni'; else if (/her/i.test(t)) r = 'her'; else if (/leg/i.test(t)) r = 'leg'; }
        out.set(id, { id, node, r, d, loc });
      });
      return [...out.values()];
    }
    function snapOf(node) {
      try { const cv = node.querySelector('canvas'); if (!cv) return ''; const u = cv.toDataURL('image/png'); return u.length < 12000 ? u : ''; } catch (e) { return ''; }
    }
    function scan() {
      if (!dropsEnabled) return;
      const id = safe(() => W.Engine.hero.d.id, 0);
      if (!id) return;
      if (id !== hid) { hid = id; dst = loadFor(id); renderD(); }
      const loot = domLoot();
      const cnt = { her: 0, uni: 0, leg: 0 }; loot.forEach(x => { if (x.r) cnt[x.r]++; });
      statusEl.textContent = loot.length ? `w oknie łupów: ${loot.length} przedm. · heroiki ${cnt.her}, unikaty ${cnt.uni}, legendy ${cnt.leg}` : 'Czekam na okno łupów (po zabiciu potwora).';
      const known = new Set(dst.known);
      let ch = false;
      loot.forEach(x => {
        if (known.has(String(x.id))) return;
        dst.known.push(String(x.id)); ch = true;
        if (!x.r) return;
        if (!dcfg.chests && !fromFight()) return;
        const rec = { id: String(x.id), r: x.r, name: String((x.d && x.d.name) || 'Przedmiot'), icon: String((x.d && x.d.icon) || ''), d: compactD(x.d), snap: snapOf(x.node), t: Date.now() };
        captureTip(x.node, rec.name, false).then(h => { if (h) { rec.tip = h; saveD(); renderD(); } });
        if (x.r === 'leg') { dst.leg.unshift(rec); dst.leg.length = Math.min(dst.leg.length, 3); }
        else { dst.left.unshift(rec); dst.left.length = Math.min(dst.left.length, 40); }
      });
      if (ch) { saveD(); renderD(); }
    }
    renderD();
    setInterval(() => { try { if (mutGate('drops', 4000)) scan(); } catch (err) { log('dropy – błąd', err); } }, 2000);

    const clearBtn = el('button', { textContent: 'Wyczyść sloty tej postaci' });
    clearBtn.addEventListener('click', () => { if (dst) { dst.left = []; dst.leg = []; saveD(); renderD(); } });
    const nSel = isolate(el('select', {}));
    for (let i = 3; i <= 9; i++) nSel.append(el('option', { value: String(i), textContent: String(i), selected: dcfg.n === i }));
    nSel.addEventListener('change', () => { dcfg.n = Number(nSel.value); writeLS(DR_CFG_KEY, dcfg); renderD(); if (root.clearSize) root.clearSize(); });
    const mkChk = (key, label) => {
      const cb = el('input', { type: 'checkbox', checked: !!dcfg[key] });
      cb.addEventListener('change', () => { dcfg[key] = cb.checked; writeLS(DR_CFG_KEY, dcfg); renderD(); });
      return el('label', { style: 'display:block' }, cb, ' ' + label);
    };
    const dbg = isolate(el('textarea', { rows: 6, readOnly: true, placeholder: 'Diagnostyka dropów' }));
    dbg.style.fontSize = '10px';
    const dbgBtn = el('button', { textContent: 'Diagnostyka dropów' });
    dbgBtn.addEventListener('click', async () => {
      const loot = domLoot();
      dbg.value = 'Zbieram dane…';
      const probe = loot[0] ? await captureTip(loot[0].node, String((loot[0].d && loot[0].d.name) || ''), true) : null;
      const tipKeys = { engine: safe(() => Object.keys(W.Engine).filter(k => /tip/i.test(k)), []), win: Object.keys(W).filter(k => /tip/i.test(k)).slice(0, 20), tipsObj: safe(() => { const T = W.TIPS; return T ? { type: typeof T, keys: Object.keys(T).slice(0, 20) } : null; }, null), jqTip: safe(() => String((W.$ || W.jQuery).fn.tip).slice(0, 700), null), itemAttrs: loot[0] ? [...loot[0].node.attributes].map(a => a.name + '=' + String(a.value).slice(0, 40)) : null };
      const scriptHits = [];
      for (const u of [...document.scripts].map(x => x.src).filter(x => /margonem\.pl\/js\//.test(x)).slice(0, 4)) { try { const t = await (await fetch(u, { credentials: 'omit' })).text(); for (const kw of ['fn.tip=', 'fn.tip =', 'getItemTip', 'createItemTip', 'setTipHeader=', 'function setTipHeader']) { const i = t.indexOf(kw); if (i >= 0) scriptHits.push({ kw, ctx: t.slice(Math.max(0, i - 200), i + 700) }); if (scriptHits.length > 5) break; } } catch (err) {  } }
      const chain = n => { const a = []; for (let c = n; c && c !== document.body && a.length < 8; c = c.parentElement) a.push(c.tagName.toLowerCase() + '.' + clsOf(c).split(/\s+/).slice(0, 3).join('.')); return a; };
      const out = {
        heroId: hid, lootItems: loot.length,
        lootSample: loot.slice(0, 6).map(x => ({ id: x.id, rarity: x.r, itemType: x.node.getAttribute('data-item-type'), statRarity: /rarity=(\w+)/.exec(String((x.d && x.d.stat) || '')) ? /rarity=(\w+)/.exec(String(x.d.stat))[1] : null, name: x.d && x.d.name, loc: x.loc, icon: x.d && x.d.icon, chain: chain(x.node) })),
        lootElements: [...document.querySelectorAll('[class*="loot" i]')].filter(n => !n.closest('#gi-panel,.gi-float')).slice(0, 10).map(n => ({ tag: n.tagName, cls: clsOf(n).slice(0, 80), items: n.querySelectorAll('[class*="item-id-"]').length, shown: n.offsetParent !== null })),
        rarityChains: [...document.querySelectorAll('[class*="item-id-"] [class*="t-"]')].slice(0, 4).map(n => chain(n.closest('[class*="item-id-"]') || n)),
        left: dst && dst.left.length, leg: dst && dst.leg.length, known: dst && dst.known.length,
        savedTips: dst ? dst.left.concat(dst.leg).filter(x => x.tip).length : 0,
        tipProbe: probe && probe.info, tipProbeGotHtml: !!(probe && probe.html), tipKeys, scriptHits
      };
      dbg.value = JSON.stringify(out, null, 1); dbg.select();
      if (navigator.clipboard) navigator.clipboard.writeText(dbg.value).catch(() => {});
    });
    const resetBtn = el('button', { textContent: 'Resetuj pozycję okna' });
    resetBtn.addEventListener('click', () => { if (root.resetPos) root.resetPos(); });
    const sets = setTabs([
      ['Wizualne', [mkChk('chests', 'Zapisuj też łupy ze skrzyń i innych źródeł (domyślnie tylko łupy z walki)'), mkChk('her', 'Pokazuj heroiki (niebieska ramka)'), mkChk('uni', 'Pokazuj unikaty (złota ramka; wymieszane z heroikami po lewej)'), el('div', { style: 'margin-top:4px' }, 'Liczba slotów heroików/unikatów (3–9): ', nSel)]],
      ['Funkcje', [el('div', { textContent: 'Lewa strona: 3–9 ostatnich heroików i (opcjonalnie) unikatów, najnowszy pierwszy, prawa: 3 ostatnie legendy – osobno dla każdej postaci. Prawy klik na slocie usuwa przedmiot.', style: 'color:#888;margin-bottom:4px' }), el('div', {}, clearBtn), el('details', {}, el('summary', { textContent: 'Diagnostyka' }), dbgBtn, dbg)]],
      ['Okno', [el('div', {}, resetBtn)]]
    ]);
    const gear = el('button', { textContent: '⚙', title: 'Ustawienia (osobne okno)' });
    gear.addEventListener('click', () => { if (root.openSettings) root.openSettings(); });
    const root = el('div', {}, view, statusEl);
    root.settingsBox = sets;
    root.gearBtn = gear;
    return root;
  }

  const RELOG_ON_KEY = 'gi_relog_on_v1', RELOG_CFG_KEY = 'gi_relog_cfg_v1';
  let relogEnabled = (() => { try { return lsGet(RELOG_ON_KEY) !== '0'; } catch (e) { return true; } })();
  let relogApi = null, relogApi_diag = null;
  const iconBase = u => String(u || '').split('?')[0].split('/').pop();

  function buildRelogView() {
    const cfg = Object.assign({ rows: 1, outfit: true, nick: true, lvl: true, prof: false, world: false, size: 44, nickRight: false, order: 'game', dbl: false, activeHl: true, bare: true, worldOnly: true, worldSel: '', worldTiles: [], orient: 'h', ultra: false }, readLS(RELOG_CFG_KEY, {}));
    const saveCfg = () => writeLS(RELOG_CFG_KEY, cfg);
    const heroNow = () => safe(() => W.Engine.hero.d, {}) || {};

    function listData() {
      const root = safe(() => W.Engine.characterList, null);
      if (!root) return [];
      const out = [], seen = new Set(); let budget = 4000;
      const walk = (o, depth) => {
        if (!o || typeof o !== 'object' || seen.has(o) || budget-- <= 0 || depth > 4) return;
        seen.add(o);
        const d = (o.d && typeof o.d === 'object') ? o.d : o;
        if (typeof d.nick === 'string' && d.nick && (d.id != null || d.lvl != null || d.icon || d.img)) { out.push(d); return; }
        Object.keys(o).forEach(k => { let v; try { v = o[k]; } catch (e) { return; } if (v && typeof v === 'object') walk(v, depth + 1); });
      };
      walk(root, 0);
      const uniq = new Map(); out.forEach(d => uniq.set(String(d.id != null ? d.id : d.nick), d));
      return [...uniq.values()];
    }
    function domAvatars() {
      return [...document.querySelectorAll('.relogger__one-character')].filter(n => !n.closest('.gi-float,#gi-panel')).map((n, i) => {
        let url = '';
        for (const c of [n, ...n.querySelectorAll('*')]) {
          if (c.tagName === 'IMG' && c.src) { url = c.src; break; }
          const m = /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(c).backgroundImage || ''); if (m) { url = m[1]; break; }
        }
        const nm = n.getAttribute('title') || n.getAttribute('data-nick') || n.getAttribute('data-name') || n.getAttribute('aria-label') || '';
        return { el: n, i, url, nm, disabled: n.classList.contains('disabled') };
      });
    }
    function worldList() {
      const groups = [...document.querySelectorAll('.relogger__char-group')].filter(g => !g.closest('.gi-float,#gi-panel'));
      if (groups.length) return groups.map((g, i) => {
        const t = g.querySelector('[class*="title" i],[class*="name" i],[class*="world" i],h1,h2,h3,h4,h5') || g.previousElementSibling;
        let label = (g.getAttribute('data-world') || g.getAttribute('title') || (t && !t.querySelector('.relogger__one-character') && t.textContent) || '').replace(/\s+/g, ' ').trim().slice(0, 24);
        if (!label) label = 'Świat ' + (i + 1);
        return { key: 'g' + i, label, active: g.classList.contains('active'), group: g };
      });
      const names = [...new Set(listData().map(d => d.world || d.server || d.w).filter(Boolean).map(String))];
      return names.map(n => ({ key: 'w:' + n, label: n, active: normName(n) === curWorld(), group: null }));
    }
    const curWorld = () => { const h = location.hostname.split('.')[0]; const m = /\/\/([a-z0-9-]+)\.margonem/i.exec(String(heroNow().mpath || '')); return normName(m ? m[1] : h); };
    function getChars(all) {
      const data = listData(), av = domAvatars();
      const h = heroNow();
      let chars;
      if (data.length) {
        const pairs = new Map(), claimed = new Set();
        const avOf = new Map(av.map(a => [a.el, a]));
        const lists = new Map();
        document.querySelectorAll('.relogger__char-group').forEach(g => { if (!g.closest('.gi-float,#gi-panel')) lists.set(String(g.getAttribute('data-world') || ''), [...g.querySelectorAll('.relogger__one-character')]); });
        data.slice().sort((a, b) => (a.lvl - b.lvl) || String(a.nick).localeCompare(String(b.nick))).forEach(d => {
          const lst = lists.get(String(d.world || '')) || (lists.size ? [] : av.map(a => a.el));
          const base = iconBase(d.icon || d.img);
          const free = lst.filter(x => !claimed.has(x));
          const byId = free.find(x => x.getAttribute('data-char-id') != null && String(x.getAttribute('data-char-id')) === String(d.id));
          const byIcon = free.find(x => base && avOf.get(x) && iconBase(avOf.get(x).url) === base);
          const el0 = byId || byIcon || free[0];
          if (el0) { claimed.add(el0); pairs.set(String(d.id), avOf.get(el0) || null); }
        });
        chars = data.map(d => {
          const icon = d.icon || d.img || d.outfit || d.look || '';
          const a = pairs.get(String(d.id)) || null;
          return { id: d.id, nick: d.nick, lvl: d.lvl || d.level || 0, prof: d.prof || '', world: d.world || d.server || d.w || '', icon, av: a };
        });
      } else {
        chars = av.map(a => ({ id: a.i, nick: a.nm, lvl: 0, prof: '', world: '', icon: a.url, av: a }));
      }
      chars.forEach(c => { c.active = (c.id != null && h.id != null && String(c.id) === String(h.id)) || (!data.length && c.nick && normName(c.nick) === normName(h.nick)) || (iconBase(c.icon) && iconBase(c.icon) === iconBase(h.img) && !data.length); });
      const ws = !all && (cfg.worldTiles || []).length && cfg.worldSel ? worldList().find(w => normName(w.label) === normName(cfg.worldSel)) : null;
      if (ws) {
        const f = chars.filter(c => c.world ? normName(c.world) === normName(ws.label) : (ws.group && c.av && ws.group.contains(c.av.el)));
        if (f.length) chars = f;
      } else if (!all && cfg.worldOnly) {
        let f = chars;
        const w = curWorld();
        if (f.some(c => c.world)) f = f.filter(c => normName(c.world) === w || !c.world);
        else if (document.querySelector('.relogger__char-group')) {
          const g = f.filter(c => { const gr = c.av && c.av.el.closest('.relogger__char-group'); return gr && gr.classList.contains('active'); });
          if (g.length) f = g;
        }
        if (f.length) chars = f;
      }
      if (cfg.order === 'lvl') chars.sort((a, b) => b.lvl - a.lvl);
      else if (cfg.order === 'nick') chars.sort((a, b) => String(a.nick).localeCompare(String(b.nick), 'pl'));
      return chars;
    }
    let lastSwitch = null, clickStartId = null;
    function clickEl(n) {
      const ev = (T, t) => n.dispatchEvent(new T(t, { bubbles: true, cancelable: true, button: 0, detail: 1 }));
      ev(PointerEvent, 'pointerdown'); ev(MouseEvent, 'mousedown'); ev(PointerEvent, 'pointerup'); ev(MouseEvent, 'mouseup'); ev(MouseEvent, 'click');
    }
    const toastEl = el('div', { className: 'gi-rtoast' });
    let toastT = 0;
    const toast = m => { toastEl.textContent = m; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.textContent = ''; }, 5000); };
    async function switchTo(c) {
      if (c.active) { toast('To już ta postać.'); return false; }
      if (c.av && c.av.disabled) { toast('Ta postać jest niedostępna (zablokowana w grze).'); return false; }
      let a = c.av;
      if (!a || !a.el.isConnected) { const fresh = getChars().find(x => (c.id != null && String(x.id) === String(c.id)) || (iconBase(c.icon) && iconBase(x.icon) === iconBase(c.icon))); a = fresh && fresh.av; }
      if (!a) { toast('Nie widzę tej postaci w liście gry. Otwórz raz wbudowane okno przelogowania (jest tworzone przy otwarciu) i spróbuj ponownie.'); return false; }
      const before = heroNow().id; clickStartId = before;
      lastSwitch = { nick: c.nick, id: c.id, cls: String(a.el.className).slice(0, 90), visible: a.el.offsetParent !== null, url: a.url, html: a.el.outerHTML.slice(0, 500), parent: a.el.parentElement && String(a.el.parentElement.className).slice(0, 90), listeners: (() => { try { const jq = W.jQuery || W.$; const ev = jq && jq._data && jq._data(a.el, 'events'); return ev ? Object.keys(ev) : null; } catch (err) { return 'err'; } })() };
      clickEl(a.el);
      setTimeout(() => { if (heroNow().id === before && document.body.contains(a.el)) { toast('Gra nie zareagowała na kliknięcie. Zbieram diagnostykę…'); if (relogApi_diag) relogApi_diag(); } }, 14000);
      return true;
    }

    let uTip = null;
    function hideUTip() { if (uTip) { uTip.remove(); uTip = null; } }
    function moveUTip(ev) { if (!uTip) return; const w = uTip.offsetWidth, h = uTip.offsetHeight; let x = ev.clientX + 14, y = ev.clientY + 16; if (x + w > innerWidth - 4) x = ev.clientX - w - 14; if (y + h > innerHeight - 4) y = ev.clientY - h - 12; uTip.style.left = Math.max(4, x) + 'px'; uTip.style.top = Math.max(4, y) + 'px'; }
    function showUTip(lines, ev) {
      hideUTip();
      uTip = el('div', { className: 'gi-utip' }, ...lines.map((l, i) => el('div', { textContent: l, style: i === 0 ? 'font-weight:bold;color:#fff;font-size:13px' : 'color:#b0b0b0;font-size:12px' })));
      document.body.append(uTip); moveUTip(ev);
    }
    const view = el('div', { className: 'gi-rl' });
    const worldBar = el('div', { className: 'gi-rworlds' });
    ['pointerdown', 'mousedown', 'dblclick'].forEach(t => worldBar.addEventListener(t, e => e.stopPropagation()));
    const worldSetBox = el('div', { className: 'gi-rwset' });
    function renderBar() {
      const ws = worldList();
      cfg.worldTiles = (cfg.worldTiles || []).map(x => normName(x));
      const shown = ws.filter(w => cfg.worldTiles.includes(normName(w.label)));
      const curW = (ws.find(w => w.active) || {}).label || curWorld();
      const sel = normName(cfg.worldSel || curW);
      worldBar.style.display = shown.length && !cfg.ultra ? '' : 'none';
      const sig = JSON.stringify([shown.map(w => w.label), sel, curW]);
      if (worldBar.dataset.sig !== sig) {
        worldBar.dataset.sig = sig;
        worldBar.replaceChildren(...shown.map(w => {
          const t = el('div', { className: 'gi-rwtile' + (normName(w.label) === sel ? ' on' : '') + (w.active ? ' cur' : ''), textContent: w.label, title: w.active ? 'Bieżący świat' : 'Pokaż postacie z tego świata' });
          t.addEventListener('click', () => { cfg.worldSel = w.label; saveCfg(); render(); });
          return t;
        }));
      }
      const ssig = JSON.stringify([ws.map(w => w.label), cfg.worldTiles]);
      if (worldSetBox.dataset.sig !== ssig) {
        worldSetBox.dataset.sig = ssig;
        worldSetBox.replaceChildren(el('div', { textContent: 'Światy jako kafelki nad postaciami (zaznacz, które pokazać):', style: 'color:#9ecbe0;margin-top:4px' }), ...(ws.length ? ws.map(w => {
          const cb = el('input', { type: 'checkbox', checked: cfg.worldTiles.includes(normName(w.label)) });
          cb.addEventListener('change', () => {
            const k = normName(w.label);
            cfg.worldTiles = cb.checked ? [...new Set([...cfg.worldTiles, k])] : cfg.worldTiles.filter(x => x !== k);
            if (!cfg.worldTiles.includes(normName(cfg.worldSel))) cfg.worldSel = '';
            saveCfg(); render();
          });
          return el('label', { style: 'display:inline-block;margin-right:10px' }, cb, ' ' + w.label + (w.active ? ' ●' : ''));
        }) : [el('span', { textContent: 'Brak danych o światach – otwórz raz okno przelogowania z gry.', style: 'color:#888' })]));
      }
    }
    let fitRO = null, rootEl = null;
    function fit() {
      const box = rootEl && rootEl.closest('.gi-float');
      if (!box) return;
      if (!fitRO && window.ResizeObserver) { fitRO = new ResizeObserver(() => fit()); fitRO.observe(box); }
      if (box.style.display === 'none') return;
      if (!box.style.width) { zoomBox.style.zoom = '1'; if (box.style.height) box.style.height = ''; return; }
      zoomBox.style.zoom = '1';
      const cs = getComputedStyle(box);
      const nw = zoomBox.offsetWidth || 1, nh = zoomBox.offsetHeight || 1;
      const aw = box.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      const padX = box.clientWidth - aw, padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) + (box.classList.contains('gi-bare') ? 0 : ((box.querySelector('.gi-fhead') || {}).offsetHeight || 0) + 8);
      const maxH = window.innerHeight * 0.9 - padY;
      let z = aw / nw;
      if (nh * z > maxH) { z = maxH / nh; box.style.width = Math.round(nw * z + padX) + 'px'; }
      if (box.style.height) box.style.height = '';
      zoomBox.style.zoom = String(Math.min(6, Math.max(0.3, isFinite(z) ? z : 1)));
    }
    function render() {
      const chars = getChars();
      view.style.setProperty('--rows', cfg.rows);
      view.classList.remove('gi-v');
      view.classList.toggle('gi-ultra', !!cfg.ultra);
      renderBar(); fit();
      view.style.fontSize = Math.max(10, Math.round(cfg.size * 0.27)) + 'px';
      view.style.setProperty('--tw', Math.max(76, Math.round(cfg.size * 1.7)) + 'px');
      if (!chars.length) { view.replaceChildren(el('div', { className: 'gi-rempty', textContent: 'Nie widzę listy postaci. Otwórz raz wbudowane okno przelogowania lub użyj ⚙ → Diagnostyka.' })); return; }
      view.replaceChildren(...chars.map(c => {
        const t = el('div', { className: 'gi-ch' + (c.active && cfg.activeHl ? ' gi-ch-on' : '') + (c.av && c.av.disabled ? ' gi-ch-off' : '') + (cfg.nickRight ? ' gi-ch-row' : '') });
        if (!cfg.ultra) t.title = `${c.nick || ''}${c.lvl ? ' · ' + c.lvl + ' lvl' : ''}${c.prof ? ' · ' + c.prof : ''}${c.world ? ' · ' + c.world : ''}\n` + (cfg.dbl ? 'Dwuklik: przełącz' : 'Klik: przełącz');
        if (cfg.outfit) t.append(makeOutfit([c.icon], Math.round(cfg.size * 0.75), cfg.size));
        const info = el('div', { className: 'gi-chi' });
        if (cfg.nick && c.nick) info.append(el('div', { className: 'gi-chn', textContent: c.nick }));
        const sub = [cfg.lvl && c.lvl ? c.lvl + ' lvl' : '', cfg.prof && c.prof ? c.prof : '', cfg.world && c.world ? c.world : ''].filter(Boolean).join(' · ');
        if (sub) info.append(el('div', { className: 'gi-chs', textContent: sub }));
        if (info.children.length && !cfg.ultra) t.append(info);
        if (cfg.ultra) {
          const tipText = () => [c.nick || '', 'Lvl: ' + (c.lvl || '?') + (c.prof || ''), cfg.world && c.world ? 'Świat: ' + c.world : ''].filter(Boolean);
          t.addEventListener('mouseenter', ev => showUTip(tipText(), ev)); t.addEventListener('mousemove', moveUTip); t.addEventListener('mouseleave', hideUTip);
        }
        t.addEventListener(cfg.dbl ? 'dblclick' : 'click', () => { switchTo(c); });
        return t;
      }));
    }
    render();
    let lastSig = '';
    setInterval(() => {
      if (!relogEnabled) return;
      const sig = JSON.stringify(getChars().map(c => [c.id, c.nick, c.lvl, c.active, c.icon, !!(c.av && c.av.disabled)]));
      if (sig !== lastSig) { lastSig = sig; render(); }
    }, 2000);

    const mk = (type, props) => isolate(el(type, props));
    const rowsSel = mk('select', {}); [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [String(n), String(n)]).forEach(([v, l]) => rowsSel.append(el('option', { value: v, textContent: l, selected: String(cfg.rows) === v })));
    rowsSel.addEventListener('change', () => { cfg.rows = Number(rowsSel.value); saveCfg(); render(); });
    const orSel = mk('select', {}); [['h', 'poziome (postacie obok siebie)'], ['v', 'pionowe (postacie jedna pod drugą)']].forEach(([v, l]) => orSel.append(el('option', { value: v, textContent: l, selected: cfg.orient === v })));
    orSel.addEventListener('change', () => { cfg.orient = orSel.value; saveCfg(); if (root.clearSize) root.clearSize(); render(); });
    const ordSel = mk('select', {}); [['game', 'kolejność z gry'], ['lvl', 'wg poziomu (malejąco)'], ['nick', 'wg nicku']].forEach(([v, l]) => ordSel.append(el('option', { value: v, textContent: l, selected: cfg.order === v })));
    ordSel.addEventListener('change', () => { cfg.order = ordSel.value; saveCfg(); render(); });
    const sizeIn = mk('input', { type: 'range', min: 24, max: 80, step: 2, value: cfg.size }); sizeIn.style.cssText = 'width:110px;vertical-align:middle';
    sizeIn.addEventListener('input', () => { cfg.size = Number(sizeIn.value); saveCfg(); if (root.clearSize) root.clearSize(); render(); });
    const chk = (key, label) => { const cb = el('input', { type: 'checkbox', checked: !!cfg[key] }); cb.addEventListener('change', () => { cfg[key] = cb.checked; saveCfg(); render(); if (root.onCfg) root.onCfg(); }); return el('label', { style: 'display:block' }, cb, ' ' + label); };
    const dbg = mk('textarea', { rows: 6, readOnly: true, placeholder: 'Diagnostyka przelogowania' }); dbg.style.fontSize = '10px';
    const dbgBtn = el('button', { textContent: 'Diagnostyka przelogowania' });
    async function collectDiag() {
      const cl = safe(() => W.Engine.characterList, null);
      const prim = o => { const r = {}; Object.keys(o || {}).forEach(k => { const v = o[k]; if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) r[k] = typeof v === 'string' ? v.slice(0, 60) : v; else r[k] = '[' + (Array.isArray(v) ? 'array ' + v.length : typeof v) + ']'; }); return r; };
      const fnSrc = o => { const r = {}; if (!o) return r; let n = 0; const seen = new Set(); for (let c = o; c && c !== Object.prototype && n < 30; c = Object.getPrototypeOf(c)) for (const k of Object.getOwnPropertyNames(c)) { if (seen.has(k)) continue; seen.add(k); let v; try { v = o[k]; } catch (e) { continue; } if (typeof v === 'function' && /char|switch|relog|login|change|select|world/i.test(k)) { r[k] = String(v).slice(0, 500); n++; } } return r; };
      const out = {
        characterListType: cl === null ? null : (Array.isArray(cl) ? 'array' : typeof cl),
        characterListKeys: cl ? Object.keys(cl).slice(0, 40) : null,
        characterListPrim: cl ? prim(cl) : null,
        characterListFns: fnSrc(cl),
        engineRelogKeys: safe(() => Object.keys(W.Engine).filter(k => /relog|switch|login|world|account/i.test(k)), []),
        parsed: listData().slice(0, 6).map(d => prim(d)),
        avatars: domAvatars().slice(0, 8).map(a => ({ cls: String(a.el.className).slice(0, 80), nm: a.nm, url: a.url, disabled: a.disabled, html: a.el.outerHTML.slice(0, 260) })),
        groups: [...document.querySelectorAll('.relogger__char-group,.relogger__characters')].slice(0, 6).map(g => ({ cls: String(g.className).slice(0, 80), kids: g.children.length, shown: g.offsetParent !== null, text: (g.textContent || '').replace(/\s+/g, ' ').slice(0, 60), html: g.outerHTML.slice(0, 300) })),
        worlds: worldList().map(w => ({ key: w.key, label: w.label, active: w.active })),
        relogOpeners: [...document.querySelectorAll('[class*="relog" i],[class*="char-info" i]')].filter(n => !n.closest('.gi-float,#gi-panel')).slice(0, 10).map(n => ({ tag: n.tagName, cls: String(n.className).slice(0, 70), shown: n.offsetParent !== null })),
        lastSwitch,
        curWorld: curWorld(),
        chars: getChars(true).map(c => ({ world: c.world, id: c.id, nick: c.nick, lvl: c.lvl, active: c.active, icon: c.icon, el: !!c.av })),
        scriptHits: []
      };
      const srcs = [...document.scripts].map(x => x.src).filter(Boolean).slice(0, 12);
      for (const u of srcs.filter(x => /margonem\.pl\/js\//.test(x))) {
        try {
          const t = await (await fetch(u, { credentials: 'omit' })).text();
          for (const [kw, pre, post] of [['changePlayer(t){', 0, 1400], ['changePlayerRequest(t){', 0, 1200], ['createCharacterAvatar(t,n={})', 0, 1500]]) { const i = t.indexOf(kw); if (i >= 0) out.scriptHits.push({ kw, ctx: t.slice(i - pre, i + post) }); }
        } catch (err) {  }
        if (out.scriptHits.length >= 3) break;
      }
      return out;
    }
    async function runDiag(copy) {
      dbg.value = 'Zbieram dane…';
      const out = await collectDiag();
      dbg.value = JSON.stringify(out, null, 1); dbg.select();
      if (copy && navigator.clipboard) navigator.clipboard.writeText(dbg.value).then(() => toast('Skopiowałem diagnostykę do schowka – wklej mi ją w czacie.')).catch(() => toast('Nie udało się skopiować. Otwórz ⚙ → Diagnostyka i skopiuj ręcznie.'));
    }
    relogApi_diag = () => runDiag(true);
    dbgBtn.addEventListener('click', () => runDiag(true));
    const resetBtn = el('button', { textContent: 'Resetuj pozycję okna' });
    resetBtn.addEventListener('click', () => { if (root.resetPos) root.resetPos(); });
    const sets = setTabs([
      ['Wizualne', [
        chk('bare', 'Minimalistyczny wygląd (bez ramek; pasek okna po najechaniu)'), chk('ultra', 'Ultra clear: same outfity obok siebie, informacje dopiero po najechaniu'),
        chk('outfit', 'Pokazuj outfit'), chk('nick', 'Pokazuj nick'), chk('lvl', 'Pokazuj poziom'), chk('prof', 'Pokazuj profesję'), chk('world', 'Pokazuj świat'),
        chk('nickRight', 'Nick obok outfitu (zamiast pod spodem)'), chk('activeHl', 'Wyróżnij aktualną postać')]],
      ['Funkcje', [
        el('div', { style: 'color:#888;margin-bottom:4px', textContent: 'Własny pasek postaci. Klik (albo dwuklik) na postaci przełącza ją – tak samo jak w wbudowanym oknie przelogowania.' }),
        worldSetBox, chk('worldOnly', 'Tylko postacie z tego świata'), el('div', {}, 'Kolejność: ', ordSel), chk('dbl', 'Przełączaj dwuklikiem (bezpieczniej)'),
        el('details', { style: 'margin-top:4px' }, el('summary', { textContent: 'Diagnostyka' }), dbgBtn, dbg)]],
      ['Okno', [el('div', {}, 'Ilość rzędów (1–9): ', rowsSel), el('div', {}, 'Rozmiar outfitu: ', sizeIn), el('div', {}, resetBtn)]]
    ]);
    const gear = el('button', { textContent: '⚙', title: 'Ustawienia (osobne okno)' });
    gear.addEventListener('click', () => { if (root.openSettings) root.openSettings(); });
    const zoomBox = el('div', { style: 'width:max-content' }, worldBar, view);
    const root = el('div', { style: 'position:relative' }, zoomBox, toastEl);
    rootEl = root;
    const initFit = setInterval(() => { try { fit(); } catch (err) {  } if (fitRO) clearInterval(initFit); }, 700);
    root.settingsBox = sets; root.gearBtn = gear; root.cfg = cfg;
    relogApi = {
      async switchByNickOrIcon(nick, icon) {
        const all0 = getChars(true), w0 = curWorld();
        const cs = all0.filter(x => !x.world || normName(x.world) === w0).concat(all0.filter(x => x.world && normName(x.world) !== w0));
        const c = cs.find(x => nick && normName(x.nick) === normName(nick)) || cs.find(x => iconBase(icon) && iconBase(x.icon) === iconBase(icon));
        if (!c) return null;
        return switchTo(c);
      }
    };
    return root;
  }

  function makeFloatWindow(opts) {
    let st = readLS(opts.key, {});
    if (!st || typeof st !== 'object') st = {};
    const save = () => writeLS(opts.key, st);
    const W0 = opts.width || 380;
    const minBtn = el('button', { textContent: '—', title: 'Zwiń / rozwiń' });
    const closeBtn = el('button', { textContent: '✕', title: 'Zamknij' });
    const head = opts.mini
      ? el('div', { className: 'gi-fhead', title: 'Przeciągnij, aby przesunąć okno. Dwuklik = zwiń / rozwiń.' },
          el('div', { className: 'gi-fl' }, ...(opts.headLeft || [])),
          el('span', { textContent: opts.title, className: 'gi-ft' }),
          el('div', { className: 'gi-fr' }, closeBtn))
      : el('div', { className: 'gi-fhead', title: 'Przeciągnij, aby przesunąć okno. Dwuklik = pozycja i rozmiar domyślne.' },
          el('span', { textContent: opts.title, style: 'flex:1;font-weight:bold;color:#81d4fa;white-space:nowrap' }), minBtn, closeBtn);
    const box = el('div', { id: opts.id, className: 'gi-float' + (opts.mini ? ' gi-mini' : '') }, head, el('div', { className: 'gi-fbody' }, opts.content));
    if (opts.center) box.classList.add('gi-setwin');
    if (opts.autoSize) box.classList.add('gi-fitwin');
    if (st.w || !opts.autoSize) box.style.width = (st.w || W0) + 'px';
    if (st.h && !opts.autoSize) box.style.height = st.h + 'px';
    if (st.min) box.classList.add('gi-min');

    function place(x, y) {
      const w = box.offsetWidth || W0;
      const nx = Math.min(Math.max(0, x), Math.max(0, window.innerWidth - Math.min(w, 120)));
      const ny = Math.min(Math.max(0, y), Math.max(0, window.innerHeight - 44));
      box.style.left = nx + 'px'; box.style.top = ny + 'px';
      return { x: nx, y: ny };
    }
    const defPos = () => ({ x: Math.max(0, window.innerWidth - (st.w || W0) - 16), y: opts.top || 90 });
    function setOpen(open, center) {
      box.style.display = open ? 'block' : 'none';
      st.open = open; save();
      if (open) {
        if (center) { const q = place(Math.round((window.innerWidth - (box.offsetWidth || W0)) / 2), Math.round((window.innerHeight - (box.offsetHeight || 300)) / 2)); st.x = q.x; st.y = q.y; save(); return; }
        const p = typeof st.x === 'number' ? { x: st.x, y: st.y } : defPos(); place(p.x, p.y);
      }
    }
    closeBtn.addEventListener('click', () => setOpen(false));
    minBtn.addEventListener('click', () => { st.min = box.classList.toggle('gi-min'); save(); });

    let drag = null;
    head.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button')) return;
      const r = box.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
      try { head.setPointerCapture(e.pointerId); } catch (err) {  }
      e.preventDefault();
    });
    head.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = place(e.clientX - drag.dx, e.clientY - drag.dy);
      st.x = p.x; st.y = p.y;
    });
    const endDrag = () => { if (!drag) return; drag = null; save(); };
    head.addEventListener('pointerup', endDrag);
    head.addEventListener('pointercancel', endDrag);
    function reset() {
      st = { open: st.open }; save();
      box.classList.remove('gi-min');
      box.style.width = W0 + 'px'; box.style.height = '';
      const p = defPos(); place(p.x, p.y);
    }
    head.addEventListener('dblclick', e => {
      if (e.target.closest('button')) return;
      if (opts.mini) { st.min = box.classList.toggle('gi-min'); save(); } else reset();
    });

    let bd = null, justDragged = false;
    box.addEventListener('pointerdown', e => {
      if (!opts.dragBody || !opts.dragBody() || e.button !== 0 || e.target.closest('button,select,input,.gi-fhead')) return;
      const r = box.getBoundingClientRect();
      if (r.right - e.clientX < 22 && r.bottom - e.clientY < 22) return;
      bd = { dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, moved: false };
    });
    document.addEventListener('pointermove', e => {
      if (!bd) return;
      if (!bd.moved && Math.hypot(e.clientX - bd.x, e.clientY - bd.y) < 6) return;
      bd.moved = true;
      const p = place(e.clientX - bd.dx, e.clientY - bd.dy); st.x = p.x; st.y = p.y;
    });
    const endBd = () => { if (bd && bd.moved) { save(); justDragged = true; setTimeout(() => { justDragged = false; }, 60); } bd = null; };
    document.addEventListener('pointerup', endBd, true);
    document.addEventListener('pointercancel', endBd, true);
    ['click', 'dblclick'].forEach(t => box.addEventListener(t, e => { if (justDragged) { e.stopPropagation(); e.preventDefault(); } }, true));

    let resizing = false;
    box.addEventListener('mousedown', e => {
      if (e.target !== box) return;
      const r = box.getBoundingClientRect();
      resizing = r.right - e.clientX < 26 && r.bottom - e.clientY < 26;
    });
    const endResize = () => {
      if (opts.autoSize && box.style.width) { if (st.w !== box.offsetWidth) { st.w = box.offsetWidth; save(); } return; }
      if (!resizing) return;
      resizing = false;
      st.w = box.offsetWidth; st.h = box.offsetHeight; save();
    };
    document.addEventListener('mouseup', endResize, true);
    document.addEventListener('pointerup', endResize, true);
    window.addEventListener('resize', () => {
      if (box.style.display === 'block' && typeof st.x === 'number') place(st.x, st.y);
    });

    return {
      el: box, setOpen, reset,
      clearSize: () => { st.w = st.h = undefined; box.style.width = box.style.height = ''; save(); },
      toggle: () => { const o = box.style.display !== 'block'; setOpen(o, o && !!opts.center); },
      restore: () => { if (st.open) setOpen(true); }
    };
  }

  const FLAME_ON_KEY = 'gi_flame_on_v1', FLAME_CFG_KEY = 'gi_flame_cfg_v1';
  let flameEnabled = (() => { try { return lsGet(FLAME_ON_KEY) !== '0'; } catch (e) { return true; } })();
  function buildFlameView() {
    const cfg = Object.assign({ her: true, uni: true, sec: 10, style: 'fire' }, readLS(FLAME_CFG_KEY, {}));
    const save = () => writeLS(FLAME_CFG_KEY, cfg);
    document.head.append(el('style', { textContent: `
      #gi-flame{position:fixed;left:0;top:0;right:0;bottom:0;z-index:99990;pointer-events:none;opacity:0;transition:opacity .5s}
      #gi-flame.on{opacity:1}
      #gi-flame canvas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
      #gi-flame .gi-fl-glow{position:absolute;inset:0;box-shadow:inset 0 0 70px 10px rgba(41,121,255,.38),inset 0 0 170px 30px rgba(79,195,247,.16);animation:gi-flglow 1.7s ease-in-out infinite alternate}
      @keyframes gi-flglow{0%{opacity:.55}30%{opacity:.9}55%{opacity:.62}100%{opacity:1}}
      #gi-flame.gi-fl-pulse .gi-fl-glow{box-shadow:inset 0 0 110px 30px rgba(41,121,255,.7),inset 0 0 260px 70px rgba(79,195,247,.35);animation:gi-flpulse 1.3s ease-in-out infinite}
      #gi-flame.gi-fl-pulse.gi-fl-y .gi-fl-glow{box-shadow:inset 0 0 110px 30px rgba(255,150,0,.72),inset 0 0 260px 70px rgba(255,200,70,.35)}
      @keyframes gi-flpulse{0%,100%{opacity:.35}50%{opacity:1}}
      #gi-flame.gi-fl-y .gi-fl-glow{box-shadow:inset 0 0 70px 10px rgba(255,140,0,.4),inset 0 0 170px 30px rgba(255,190,60,.16)}
    ` }));
    const ov = el('div', { id: 'gi-flame' }, el('div', { className: 'gi-fl-glow' }));
    const fcv = el('canvas'); ov.append(fcv);
    const fctx = fcv.getContext('2d');
    const RAMPS = {
      blue: [[0, [235, 248, 255]], [.14, [130, 205, 255]], [.4, [50, 130, 255]], [.7, [25, 60, 215]], [1, [8, 15, 100]]],
      yellow: [[0, [255, 244, 190]], [.14, [255, 205, 70]], [.4, [255, 130, 20]], [.7, [210, 45, 8]], [1, [70, 10, 4]]]
    };
    const SPR = {};
    const rampAt = (ramp, t) => { for (let i = 1; i < ramp.length; i++) if (t <= ramp[i][0]) { const [t0, c0] = ramp[i - 1], [t1, c1] = ramp[i], k = (t - t0) / (t1 - t0 || 1); return c0.map((v, j) => Math.round(v + (c1[j] - v) * k)); } return ramp[ramp.length - 1][1]; };
    function sprites(key) {
      if (SPR[key]) return SPR[key];
      const arr = [];
      for (let i = 0; i < 24; i++) {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const x = c.getContext('2d'), [r, g, b] = rampAt(RAMPS[key], i / 23), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(.35, `rgba(${r},${g},${b},.55)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
        x.fillStyle = gr; x.fillRect(0, 0, 64, 64); arr.push(c);
      }
      return (SPR[key] = arr);
    }
    let fP = [], fB = [], fRaf = 0, fEmit = false, fKey = 'blue', fLast = 0, fT = 0, fBoltT = 0;
    const FMAX = 2200;
    let fFwT = 0; const GLC = {};
    const glyphImg = (gl, key) => { const k = gl + key; if (GLC[k]) return GLC[k]; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = '48px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = key === 'yellow' ? '#fff2a8' : '#dff4ff'; x.fillText(gl, 32, 34); return (GLC[k] = c); };
    const fLeft = () => Math.min(FMAX, 420);
    const GLY = { snow: [['❄', '❅', '❆'], ['✦', '✧', '⭐']], coins: [['💎', '🔷', '💠'], ['🪙', '💰', '🟡']], hearts: [['💙', '🩵', '💎'], ['💛', '🧡', '⭐']], leaves: [['🍃', '🌿'], ['🍂', '🍁']], sakura: [['🌸', '❄'], ['🌸', '🌼']], stars: [['⭐', '✨', '💫'], ['⭐', '✨', '🌟']] };
    function mkLaser(W, H) { const per = 2 * (W + H), a = fEdge(Math.random() * per, W, H), b = fEdge(Math.random() * per, W, H); return { pts: [[a.x, a.y], [b.x, b.y]], forks: [], age: 0, life: .26 }; }
    const FCOL = { blue: { main: '#4fc3f7', hot: '#e8fbff', conf: ['#4fc3f7', '#1e6bff', '#e8fbff', '#9575ff', '#80d8ff', '#ffffff'] }, yellow: { main: '#ffb300', hot: '#fff6c8', conf: ['#ffd54f', '#ff9800', '#fff3b0', '#ffffff', '#ff7043', '#ffe082'] } };
    function fResize() { const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight); if (fcv.width !== w || fcv.height !== h) { fcv.width = w; fcv.height = h; } }
    function fEdge(u, W, H) {
      if (u < W) return { x: u, y: H, nx: 0, ny: -1 }; u -= W;
      if (u < H) return { x: W, y: H - u, nx: -1, ny: 0 }; u -= H;
      if (u < W) return { x: W - u, y: 0, nx: 0, ny: 1 };
      return { x: 0, y: u - W, nx: 1, ny: 0 };
    }
    function mkBolt(W, H) {
      const e = fEdge(Math.random() * 2 * (W + H), W, H), len = 140 + Math.random() * 220, pts = [[e.x, e.y]], forks = [];
      let x = e.x, y = e.y;
      for (let d = 0; d < len; d += 13) { x += e.nx * 13 + (-e.ny) * (Math.random() - .5) * 26; y += e.ny * 13 + e.nx * (Math.random() - .5) * 26; pts.push([x, y]); if (Math.random() < .16) { const f = [[x, y]]; let fx = x, fy = y; for (let k = 0; k < 4; k++) { fx += e.nx * 9 + (-e.ny) * (Math.random() - .35) * 22; fy += e.ny * 9 + e.nx * (Math.random() - .35) * 22; f.push([fx, fy]); } forks.push(f); } }
      return { pts, forks, age: 0, life: .16 + Math.random() * .12 };
    }
    function fSpawn(dt, st) {
      const W = fcv.width, H = fcv.height, per = 2 * (W + H);
      if (st === 'fire') {
        const flick = .8 + .2 * Math.sin(fT * 9.1) * Math.sin(fT * 3.7 + 1) + .12 * Math.sin(fT * 23);
        let n = per * 0.34 * dt * flick, tries = 0; n = Math.min(n, FMAX - fP.length);
        for (let i = 0; i < n && tries < n * 4; tries++) {
          const u = Math.random() * per, w = .5 + .5 * Math.sin(u * .048 + fT * 3.1) * Math.sin(u * .017 - fT * 1.7 + 2) + .25 * Math.sin(u * .11 + fT * 6.3);
          if (Math.random() > .25 + .75 * Math.max(0, w)) continue;
          i++; const e = fEdge(u, W, H), big = Math.random() < .3;
          fP.push({ t: 'f', x: e.x + (Math.random() - .5) * 10, y: e.y + (Math.random() - .5) * 10, nx: e.nx, ny: e.ny, sp: (50 + Math.random() * 60) * (.7 + .7 * Math.max(0, w)), life: (big ? .95 : .6) + Math.random() * .45, age: 0, sz: (big ? 16 : 9) + Math.random() * 9, ph: Math.random() * 6.28, fr: 4 + Math.random() * 6, ember: Math.random() < .03 });
        }
      } else if (st === 'sparks') {
        const n = Math.min(per * .045 * dt, FMAX - fP.length);
        for (let i = 0; i < n; i++) { const e = fEdge(Math.random() * per, W, H), a = (Math.random() - .5) * 1.1, c = Math.cos(a), sn = Math.sin(a), sp = 220 + Math.random() * 360; fP.push({ t: 's', x: e.x, y: e.y, vx: (e.nx * c - e.ny * sn) * sp, vy: (e.nx * sn + e.ny * c) * sp, life: .7 + Math.random() * .9, age: 0, w: 1.2 + Math.random() * 1.6 }); }
      } else if (st === 'confetti') {
        const cols = FCOL[fKey].conf, n = Math.min(W * .16 * dt, FMAX - fP.length);
        for (let i = 0; i < n; i++) fP.push({ t: 'c', x: Math.random() * W, y: -12, vx: (Math.random() - .5) * 60, vy: 70 + Math.random() * 120, life: 6, age: 0, w: 5 + Math.random() * 5, h: 3 + Math.random() * 4, r: Math.random() * 6.28, vr: (Math.random() - .5) * 9, ph: Math.random() * 6.28, col: cols[(Math.random() * cols.length) | 0] });
      } else if (st === 'dust') {
        const n = Math.min(per * .05 * dt, FMAX - fP.length);
        for (let i = 0; i < n; i++) { const e = fEdge(Math.random() * per, W, H); fP.push({ t: 'd', x: e.x, y: e.y, nx: e.nx, ny: e.ny, sp: 14 + Math.random() * 34, life: 2.2 + Math.random() * 1.8, age: 0, sz: 5 + Math.random() * 9, ph: Math.random() * 6.28, fr: 1.5 + Math.random() * 3 }); }
      } else if (GLY[st]) {
        const g = GLY[st][fKey === 'yellow' ? 1 : 0], rise = st === 'hearts', twk = st === 'stars';
        const n = Math.min(W * (twk ? .035 : .03) * dt + Math.random(), fLeft() - fP.length);
        for (let i = 0; i < n; i++) {
          const vy = (rise ? -1 : 1) * (60 + Math.random() * 110);
          fP.push(twk ? { t: 'e', x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, life: 1.4 + Math.random() * 1.4, age: 0, sz: 14 + Math.random() * 18, rot: 0, vr: 0, ph: Math.random() * 6.28, gl: g[(Math.random() * g.length) | 0], tw: 1 }
            : { t: 'e', x: Math.random() * W, y: rise ? H + 20 : -20, vx: (Math.random() - .5) * 40, vy, life: (H + 60) / Math.abs(vy), age: 0, sz: 14 + Math.random() * 16, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 3, ph: Math.random() * 6.28, gl: g[(Math.random() * g.length) | 0], spin: st === 'coins' ? 1 : 0 });
        }
      } else if (st === 'bubbles') {
        const n = Math.min(W * .02 * dt + Math.random() * .5, fLeft() - fP.length);
        for (let i = 0; i < n; i++) { const vy = -(40 + Math.random() * 90); fP.push({ t: 'b', x: Math.random() * W, y: H + 20, vx: 0, vy, life: (H + 40) / Math.abs(vy), age: 0, r: 6 + Math.random() * 18, ph: Math.random() * 6.28 }); }
      } else if (st === 'rain') {
        const n = Math.min(W * .16 * dt + Math.random(), fLeft() - fP.length);
        for (let i = 0; i < n; i++) { const vy = 700 + Math.random() * 400; fP.push({ t: 'r', x: Math.random() * (W + H * .25), y: -30, vx: -180, vy, life: (H + 60) / vy, age: 0 }); }
      } else if (st === 'meteors') {
        const n = Math.min(4.5 * dt + Math.random() * .08, FMAX - fP.length);
        for (let i = 0; i < n; i++) { const vy = 520 + Math.random() * 360; fP.push({ t: 'm', x: Math.random() * W * 1.2, y: -30, vx: -(360 + Math.random() * 320), vy, life: (H + 90) / vy, age: 0 }); }
      } else if (st === 'fireworks') {
        fFwT -= dt;
        if (fFwT <= 0) { fFwT = .22 + Math.random() * .5; const cx = W * (.1 + Math.random() * .8), cy = H * (.1 + Math.random() * .55), N = 44; for (let i = 0; i < N && fP.length < FMAX; i++) { const a = i / N * 6.283 + Math.random() * .2, sp = 110 + Math.random() * 230; fP.push({ t: 's', x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: .9 + Math.random() * .8, age: 0, w: 1.6 + Math.random() * 1.6 }); } }
      } else if (st === 'lasers') {
        fBoltT -= dt; if (fBoltT <= 0) { fBoltT = .1 + Math.random() * .3; fB.push(mkLaser(W, H)); if (Math.random() < .5) fB.push(mkLaser(W, H)); }
      } else if (st === 'lightning') {
        fBoltT -= dt; if (fBoltT <= 0) { fBoltT = .1 + Math.random() * .4; fB.push(mkBolt(W, H)); if (Math.random() < .4) fB.push(mkBolt(W, H)); }
      }
    }
    const fCol = (key, k, a) => { const [r, g, b] = rampAt(RAMPS[key], k); return `rgba(${r},${g},${b},${a})`; };
    function fStep(ts) {
      fRaf = 0; const dt = Math.min(.05, (ts - (fLast || ts)) / 1000); fLast = ts; fT += dt;
      const st = cfg.style || 'fire';
      fResize(); if (fEmit) fSpawn(dt, st);
      fctx.clearRect(0, 0, fcv.width, fcv.height);
      const spr = sprites(fKey), C = FCOL[fKey]; let alive = fB.length;
      fctx.globalCompositeOperation = 'lighter'; fctx.lineCap = 'round';
      for (let i = fP.length - 1; i >= 0; i--) {
        const p = fP[i]; p.age += dt; const k = p.age / p.life;
        if (k >= 1 || p.y > fcv.height + 30) { fP[i] = fP[fP.length - 1]; fP.pop(); continue; }
        alive++;
        if (p.t === 'f') {
          const ease = 1 - k * .5, tx = -p.ny, ty = p.nx, sway = Math.sin(p.age * p.fr + p.ph) * (2 + k * 9);
          p.x += (p.nx * p.sp * ease + tx * sway * 2) * dt; p.y += (p.ny * p.sp * ease + ty * sway * 2) * dt;
          if (p.ember) { fctx.globalAlpha = (1 - k) * .9; fctx.drawImage(spr[Math.min(23, Math.round(k * 12))], p.x - 2.5, p.y - 2.5, 5, 5); continue; }
          const sz = p.sz * (1 - k * .7), a = (k < .1 ? k / .1 : 1) * Math.pow(1 - k, 1.2) * .5, vert = p.nx === 0, wd = sz * 2, ln = sz * 5.2;
          fctx.globalAlpha = a; const im = spr[Math.min(23, Math.floor(k * 23))];
          if (vert) fctx.drawImage(im, p.x - wd / 2, p.y - (p.ny < 0 ? ln * .8 : ln * .2), wd, ln); else fctx.drawImage(im, p.x - (p.nx < 0 ? ln * .8 : ln * .2), p.y - wd / 2, ln, wd);
        } else if (p.t === 's') {
          p.vy += 90 * dt; p.vx *= (1 - .6 * dt); p.vy *= (1 - .6 * dt); const ox = p.x, oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
          fctx.strokeStyle = fCol(fKey, Math.min(1, k * 1.1), (1 - k) * .95); fctx.lineWidth = p.w * (1 - k * .5); fctx.beginPath(); fctx.moveTo(ox - p.vx * .025, oy - p.vy * .025); fctx.lineTo(p.x, p.y); fctx.stroke();
        } else if (p.t === 'c') {
          p.x += (p.vx + Math.sin(p.age * 2 + p.ph) * 40) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
          fctx.globalCompositeOperation = 'source-over'; fctx.globalAlpha = k > .85 ? (1 - k) / .15 : 1; fctx.fillStyle = p.col;
          fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.r); fctx.scale(1, Math.abs(Math.cos(p.age * 5 + p.ph)) * .8 + .2); fctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); fctx.restore(); fctx.globalCompositeOperation = 'lighter';
        } else if (p.t === 'e') {
          p.x += (p.vx + Math.sin(p.age * 1.7 + p.ph) * 30) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
          fctx.globalCompositeOperation = 'source-over'; fctx.globalAlpha = p.tw ? Math.sin(Math.PI * k) * (.6 + .4 * Math.sin(p.age * 9 + p.ph)) : (k < .08 ? k / .08 : k > .9 ? (1 - k) / .1 : 1);
          fctx.save(); fctx.translate(p.x, p.y); if (p.spin) fctx.scale(Math.cos(p.age * 6 + p.ph), 1); else fctx.rotate(p.rot); const gs = p.sz * 1.3 * (p.tw ? .6 + .6 * Math.sin(Math.PI * k) : 1); fctx.drawImage(glyphImg(p.gl, fKey), -gs / 2, -gs / 2, gs, gs); fctx.restore();
          fctx.globalCompositeOperation = 'lighter';
        } else if (p.t === 'b') {
          p.x += Math.sin(p.age * 2 + p.ph) * 22 * dt; p.y += p.vy * dt; fctx.globalAlpha = .8 * (k > .9 ? (1 - k) / .1 : 1);
          fctx.strokeStyle = fCol(fKey, .25, 1); fctx.lineWidth = 1.6; fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, 6.283); fctx.stroke();
          fctx.strokeStyle = fCol(fKey, 0, .9); fctx.beginPath(); fctx.arc(p.x, p.y, p.r * .65, 3.6, 4.6); fctx.stroke();
        } else if (p.t === 'r') {
          p.x += p.vx * dt; p.y += p.vy * dt; fctx.globalAlpha = .55; fctx.strokeStyle = fCol(fKey, .12, 1); fctx.lineWidth = 1.4;
          fctx.beginPath(); fctx.moveTo(p.x, p.y); fctx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); fctx.stroke();
        } else if (p.t === 'm') {
          p.x += p.vx * dt; p.y += p.vy * dt; const gr = fctx.createLinearGradient(p.x, p.y, p.x - p.vx * .2, p.y - p.vy * .2);
          gr.addColorStop(0, fCol(fKey, 0, 1)); gr.addColorStop(1, fCol(fKey, .7, 0)); fctx.globalAlpha = 1; fctx.strokeStyle = gr; fctx.lineWidth = 3; fctx.lineCap = 'round';
          fctx.beginPath(); fctx.moveTo(p.x, p.y); fctx.lineTo(p.x - p.vx * .2, p.y - p.vy * .2); fctx.stroke(); fctx.drawImage(spr[3], p.x - 11, p.y - 11, 22, 22);
        } else if (p.t === 'd') {
          const sway = Math.sin(p.age * p.fr + p.ph) * 14; p.x += (p.nx * p.sp + -p.ny * sway) * dt; p.y += (p.ny * p.sp + p.nx * sway) * dt;
          const tw = .55 + .45 * Math.sin(p.age * 7 + p.ph); fctx.globalAlpha = Math.sin(Math.PI * k) * tw * .9; const s2 = p.sz * (1.2 - k * .4);
          fctx.drawImage(spr[Math.min(23, Math.round(k * 8))], p.x - s2, p.y - s2, s2 * 2, s2 * 2);
        }
      }
      for (let i = fB.length - 1; i >= 0; i--) {
        const b = fB[i]; b.age += dt; if (b.age >= b.life) { fB.splice(i, 1); continue; }
        const a = (1 - b.age / b.life) * (.6 + .4 * Math.random()), path = pts => { fctx.beginPath(); pts.forEach((q, j) => j ? fctx.lineTo(q[0], q[1]) : fctx.moveTo(q[0], q[1])); fctx.stroke(); };
        [[10, .16, C.main], [4, .5, C.main], [1.6, 1, C.hot]].forEach(([w, al, col]) => { fctx.globalAlpha = a * al; fctx.strokeStyle = col; fctx.lineWidth = w; path(b.pts); b.forks.forEach(path); });
      }
      fctx.globalAlpha = 1; fctx.globalCompositeOperation = 'source-over';
      if (fEmit || alive) fRaf = giRaf(fStep); else { fLast = 0; fctx.clearRect(0, 0, fcv.width, fcv.height); }
    }
    let hideT = 0, remT = 0, lastColor = 'blue';
    function show(sec, color) {
      if (!ov.isConnected) document.body.append(ov);
      fP.length = 0; fB.length = 0; fFwT = 0; fBoltT = 0;
      fKey = color === 'yellow' ? 'yellow' : 'blue'; lastColor = color === 'yellow' ? 'yellow' : 'blue';
      ov.classList.toggle('gi-fl-pulse', (cfg.style || 'fire') === 'glow');
      ov.classList.toggle('gi-fl-y', color === 'yellow');
      clearTimeout(hideT); clearTimeout(remT);
      void ov.offsetWidth;
      ov.classList.add('on');
      fEmit = true; if (!fRaf) { fLast = 0; fRaf = giRaf(fStep); }
      hideT = setTimeout(() => { ov.classList.remove('on'); fEmit = false; }, Math.max(1, sec) * 1000);
    }
    const RAR = /(?:^|\s)t-(leg|her|uni)\w*/;
    const rarityOf = (node, d) => {
      const t = (clsOf(node) + ' ' + (node.getAttribute('data-item-type') || '') + ' ' + [...node.querySelectorAll('*')].map(clsOf).join(' '));
      let m = RAR.exec(t);
      if (m) return m[1];
      m = /rarity=(unique|heroic|legendary)/.exec(String((d && d.stat) || ''));
      return m ? { unique: 'uni', heroic: 'her', legendary: 'leg' }[m[1]] : '';
    };
    const known = new Set(); let first = true;
    function scan() {
      if (!flameEnabled) return;
      const fresh = [];
      document.querySelectorAll('[class*="item-id-"]').forEach(node => {
        if (node.closest('#gi-panel,.gi-float,[class*="tip" i]')) return;
        const id = idOf(node);
        if (!id || known.has(id)) return;
        const d = itemData(id);
        const loc = d && d.loc != null ? String(d.loc) : '';
        const inLoot = !!node.closest('[class*="loot" i]') || loc === 'l' || loc === 'loot';
        if (!inLoot || loc === 'g') return;
        known.add(id);
        const r = rarityOf(node, d);
        if (r === 'her' || r === 'uni') fresh.push(r);
      });
      if (known.size > 3000) known.clear();
      if (first) { first = false; return; }
      if (fresh.includes('her') && cfg.her) show(cfg.sec, 'blue');
      else if (fresh.includes('uni') && cfg.uni) show(cfg.sec, 'yellow');
    }
    setInterval(() => { try { if (mutGate('flame', 2000)) scan(); } catch (err) { log('ogień – błąd', err); } }, 500);

    const mkChk = (key, label) => { const cb = el('input', { type: 'checkbox', checked: !!cfg[key] }); cb.addEventListener('change', () => { cfg[key] = cb.checked; save(); }); return el('label', { style: 'display:block' }, cb, ' ' + label); };
    const secIn = el('input', { type: 'number', min: 1, max: 60, value: cfg.sec });
    secIn.style.cssText = 'width:52px';
    ['keydown', 'keyup', 'keypress'].forEach(ev => secIn.addEventListener(ev, e => e.stopPropagation()));
    secIn.addEventListener('change', () => { cfg.sec = Math.min(60, Math.max(1, Number(secIn.value) || 10)); save(); });
    const testBtn = el('button', { textContent: '▶ Test – heroik (niebieski)' });
    testBtn.style.cssText = 'padding:4px 14px;font-weight:bold;margin-right:6px';
    testBtn.addEventListener('click', () => show(cfg.sec, 'blue'));
    const testBtn2 = el('button', { textContent: '▶ Test – unikat (żółty)' });
    testBtn2.style.cssText = 'padding:4px 14px;font-weight:bold';
    testBtn2.addEventListener('click', () => show(cfg.sec, 'yellow'));
    const styleSel = isolate(el('select', {}));
    [['fire', '🔥 Ogień (realistyczny)'], ['sparks', '✨ Fontanna iskier'], ['lightning', '⚡ Błyskawice'], ['glow', '💡 Pulsująca poświata'], ['confetti', '🎉 Konfetti'], ['dust', '🌟 Magiczny pył'], ['snow', '❄ Śnieg / konfetti gwiazdek'], ['coins', '🪙 Deszcz monet / klejnotów'], ['hearts', '💙 Unoszące się serca'], ['leaves', '🍃 Spadające liście'], ['sakura', '🌸 Płatki kwiatów'], ['stars', '⭐ Migoczące gwiazdy'], ['bubbles', '🫧 Bąbelki'], ['rain', '🌧 Deszcz'], ['meteors', '☄ Meteory'], ['fireworks', '🎆 Fajerwerki'], ['lasers', '🔦 Lasery']].forEach(([v, l]) => styleSel.append(el('option', { value: v, textContent: l, selected: cfg.style === v })));
    styleSel.addEventListener('change', () => { cfg.style = styleSel.value; save(); show(Math.min(cfg.sec, 4), lastColor); });
    const root = el('div');
    root.settingsBox = setTabs([
      ['Wizualne', [el('div', { style: 'font-weight:bold;margin-bottom:2px' }, 'Styl efektu'), tileify(styleSel, v => ({ fire: 'background:linear-gradient(160deg,#7a1608,#ff6d00,#ffd54f)', sparks: 'background:radial-gradient(circle at 50% 100%,#ffd54f,#4a2a05 70%)', lightning: 'background:linear-gradient(160deg,#1a1040,#7a5cff 60%,#ffe94d)', glow: 'background:radial-gradient(circle,#7fe9ff,#0b2a3a 75%)', confetti: 'background:linear-gradient(135deg,#ff6fa8,#ffd54f,#69f0ae,#4fc3f7)', dust: 'background:radial-gradient(circle at 30% 30%,#d2a8ff,#2a1450 75%)', snow: 'background:linear-gradient(#0a2038,#7fb7e0)', coins: 'background:linear-gradient(160deg,#3a2c05,#ffd54f)', hearts: 'background:linear-gradient(160deg,#4a0f2a,#ff5c8a)', leaves: 'background:linear-gradient(160deg,#10300f,#8bc34a)', sakura: 'background:linear-gradient(160deg,#3a1020,#f8bbd0)', stars: 'background:linear-gradient(#050818,#2a3a8a)', bubbles: 'background:linear-gradient(#062a3a,#26c6da)', rain: 'background:linear-gradient(160deg,#101820,#4a6a8a)', meteors: 'background:linear-gradient(135deg,#0a0618,#ff7043)', fireworks: 'background:radial-gradient(circle,#ffeb3b,#1a0a40 70%)', lasers: 'background:linear-gradient(135deg,#1a0a30,#00e5ff 60%,#ff1744)' }[v] || 'background:#222'), 3), el('div', { style: 'margin:6px 0' }, testBtn, testBtn2), el('div', { textContent: 'Gdy w oknie łupów pojawi się przedmiot o wybranej rzadkości, dookoła ekranu uruchamia się wybrany efekt (niebieski dla heroików, żółty dla unikatów).', style: 'color:#888;margin-bottom:4px' }), el('div', {}, 'Czas trwania (s): ', secIn)]],
      ['Funkcje', [mkChk('her', 'Heroiki – niebieski efekt'), mkChk('uni', 'Unikaty – żółty efekt (gdy razem z unikatem wypadnie heroik, zawsze jest niebieski)')]]
    ]);
    root.test = () => show(Math.min(cfg.sec, 5), 'blue');
    root.stop = () => { ov.classList.remove('on'); fEmit = false; };
    return root;
  }

  const GT_ON_KEY = 'gi_gt_on_v1', GT_CFG_KEY = 'gi_gt_cfg_v1';
  let gtEnabled = (() => { try { return lsGet(GT_ON_KEY) === '1'; } catch (e) { return false; } })();
  const STATIC_FR = ['gold', 'silver', 'stone', 'neon', 'fantasy', 'custom'];
  const ANIM_FR = ['plasma', 'vortex', 'glitch', 'flicker', 'heartbeat', 'frost', 'prism', 'circuit', 'twin', 'ring', 'pulse', 'fire', 'chase', 'comet', 'rainbow', 'sweep', 'corners', 'energy', 'aurora', 'royal'];
  function buildGameThemeView() {
    const root = el('div');
    const box = el('div');
    const PRE = [['lod', 'Lodowy', 205, 55], ['szkarlat', 'Szkarłat', 2, 60], ['las', 'Leśny', 130, 45], ['fiolet', 'Fiolet', 272, 45], ['zloto', 'Złoty', 42, 70], ['roz', 'Różowy', 330, 50], ['mrok', 'Mroczny (szary)', 0, 0], ['morze', 'Morski', 190, 60], ['turkus', 'Turkusowy', 170, 55], ['limonka', 'Limonkowy', 80, 60], ['pomarancz', 'Pomarańczowy', 25, 75], ['bordo', 'Bordowy', 345, 55], ['lawenda', 'Lawendowy', 255, 35], ['mietowy', 'Miętowy', 150, 35], ['granat', 'Granatowy', 225, 60], ['purpura', 'Purpurowy', 290, 55], ['rdza', 'Rdzawy', 15, 45], ['piasek', 'Piaskowy', 38, 30], ['grafit', 'Grafitowy', 215, 10]];
    const cfg = Object.assign({ theme: 'lod', h: 205, s: 55, l: 1, frame: true, panels: true, btns: true, fst: 'none', fw: 8, fcol: 'theme', fT: { chat: true, right: true, grid: false, stats: false, game: true, top: false, bottom: false, map: false, addons: true, gwins: true, other: true }, fpal: 'theme', fc1: '#ffe9a8', fc2: '#ffb300', fc3: '#8a4b00', fspd: 1, fglow: 0.8, hideOrig: false, fsync: false, hideIn: false, hideBars: false, hideSel: [], fgrad: false, fgf: 34, keepTempo: false, keepColors: false, themeOther: true, lootState: false, addonTheme: true, hideThin: true, fclip: true, fstatic: false, fout: 0, gAvoid: true, gcut: 6, fgap: 5, sync: false, fpt: {}, fpd: 1, fUrl: '', fSlice: 30, bgChat: '', bgRight: '', bgTop: '' }, readLS(GT_CFG_KEY, {}));
    cfg.fT = Object.assign({ chat: true, right: true, grid: false, stats: false, game: true, top: false, bottom: false, map: false, addons: true, gwins: true, other: true }, cfg.fT);
    cfg.fT.top = false; // górna belka usunięta z motywu
    if (cfg.fst === 'ripple') cfg.fst = 'ring';
    if (cfg.fpal === 'win') { cfg.fsync = true; cfg.fpal = 'theme'; }
    if (cfg.gcut === 16) cfg.gcut = 6;
    if (STATIC_FR.includes(cfg.fst)) cfg.fst = 'ring';
    if (!cfg.mig87) { cfg.mig87 = true; cfg.lootState = false; cfg.fT.gwins = false; writeLS(GT_CFG_KEY, cfg); }
    cfg.hideSel = [];
    Object.assign(cfg, { gAvoid: true, gcut: 6, fgap: 2, fout: 0, fclip: true, frame: true, panels: true, btns: true, hideBars: false, bgChat: '', bgRight: '', bgTop: '' });
    const save = () => writeLS(GT_CFG_KEY, cfg);
    let styleEl = null;
    const SYNC = { game: [0, 0], fantasy: [130, 45], classic: [205, 55], crimson: [2, 60], violet: [272, 45], gold: [42, 70], mono: [0, 0] };
    const WINPAL = { game: ['#ffffff', '#d9b13a', '#8f8f8f'], fantasy: ['#f1e3a6', '#c9b25a', '#2f6a37'], classic: ['#e1f5fe', '#4fc3f7', '#1565c0'], crimson: ['#ff8a80', '#e0524a', '#6d2a2a'], violet: ['#cdb8ff', '#9575ff', '#4a3a85'], gold: ['#ffe082', '#d4af37', '#6e5a1e'], mono: ['#ffffff', '#9a9a9a', '#444444'] };
    const eff = () => { if (cfg.sync) { const m = SYNC[getTheme()] || [205, 55]; return { h: m[0], s: m[1] }; } return { h: cfg.h, s: cfg.s }; };
    function css() {
      const E = eff(), H = E.h, S = E.s, L = cfg.l;
      const c = (sf, l) => `hsl(${H} ${Math.round(S * sf)}% ${Math.max(2, Math.min(92, Math.round(l * L)))}%)`;
      const tint = `hsl(${H} ${Math.round(S)}% 50%)`;
      const fil = (S ? `grayscale(1) sepia(1) hue-rotate(${H - 38}deg) saturate(${(1 + S / 35).toFixed(2)})` : 'grayscale(1)') + ` brightness(${(0.55 + 0.45 * L).toFixed(2)})`;
      let o = '';
      const rc = cfg.theme !== 'none';
      if (cfg.hideOrig) o += `html .interface-layer.layer{border-image:none !important;border-color:transparent !important}\n`;
      if (cfg.hideIn) o += `html .left-column.main-column,html .scroll-wrapper.chat-message-wrapper,html .inventory-grid-bg.interface-element-grid-border,html .right-column.main-column,html .new-chat-window{border-color:transparent !important;box-shadow:none !important}
        html .equipment-outline{background-color:transparent !important}
        html .interface-element-active-card-background-stretch{border-image:none !important}\n`;
      if (cfg.lootState !== false) o += `
        html [data-gi-ls="yes"]{box-shadow:inset 0 0 0 2px #66bb6a,inset 0 0 14px rgba(102,187,106,.45) !important;background-color:rgba(46,125,50,.28) !important}
        html [data-gi-ls="very"]{box-shadow:inset 0 0 0 2px #ffca28,inset 0 0 16px rgba(255,202,40,.6) !important;background-color:rgba(255,160,0,.3) !important}
        html [data-gi-ls="no"]{opacity:.45 !important;filter:grayscale(1) brightness(.8) !important}
        html [data-gi-lw="yes"]{box-shadow:0 0 16px 4px rgba(102,187,106,.75) !important}
        html [data-gi-lw="very"]{box-shadow:0 0 18px 5px rgba(255,202,40,.9) !important}
        html [data-gi-lw="no"]{filter:grayscale(.85) brightness(.75) !important}\n`;
      if (rc && cfg.panels) o += `html [data-gi-gf]{filter:${fil} !important}\n`;
      if (rc && cfg.panels) o += `html [data-gi-gi]{background-color:hsl(${H} ${Math.round(S * .8)}% 34%) !important;background-blend-mode:luminosity !important}html [data-gi-gc]{background-color:hsl(${H} ${Math.round(S * .5)}% calc(var(--gi-l) * 1% * ${L})) !important}\n`;
      if (cfg.hideThin) o += `html [data-gi-thin]{visibility:hidden !important}html [data-gi-bd]{border-color:transparent !important;border-image:none !important;box-shadow:none !important;outline:none !important}\n`;
      if (cfg.hideBars) o += `html .positioner>.bg{background-image:none !important}\n`;
      if (cfg.hideIn) o += `html .left-column.main-column::before,html .left-column.main-column::after,html .right-column.main-column::before,html .right-column.main-column::after,html .game-layer::before,html .game-layer::after{background:none !important;border-color:transparent !important;box-shadow:none !important}html .game-layer{outline:none !important;box-shadow:none !important}\n`;
      (cfg.hideSel || []).forEach(h => { if (!h || !h.s || /[{},<>;]/.test(h.s)) return; o += h.f ? `html ${h.s}{visibility:hidden !important}\n` : `html ${h.s},html ${h.s}::before,html ${h.s}::after{background:none !important;border-color:transparent !important;box-shadow:none !important;outline:none !important;border-image:none !important}\n`; });
      o += `html [data-gi-pp] *{filter:none !important;mix-blend-mode:normal !important;background-blend-mode:normal !important;opacity:1 !important}\n`;
      o += `html [data-gi-rd] *{filter:none !important;mix-blend-mode:normal !important;background-blend-mode:normal !important;opacity:1 !important}\n`;
      o += `html .tip-layer.layer{z-index:100500 !important}\n`;
      if (rc && cfg.frame) o += `html .positioner>.bg,html .bottom-panel-graphic,html .hud-container{filter:${fil} !important}\n`;
      if (rc && cfg.panels) o += `
        html .left-column.main-column,html .new-chat-window,html .chat-input-wrapper{background-color:${c(.35, 12)} !important}
        html .left-column.main-column,html .scroll-wrapper.chat-message-wrapper{border-color:${c(.45, 40)} !important}
        html .right-column.main-column,html .interface-element-item-slot-grid-stretch,html .eq-slot.interface-element-one-item-slot-background-to-repeat{background-color:${tint} !important;background-blend-mode:luminosity !important}
        html .stats-wrapper.interface-element-background-color-3{background-color:${c(.3, 16)} !important}
        html .equipment-outline-1,html .equipment-outline-4{background-color:${c(.5, 6)} !important}
        html .equipment-outline-2{background-color:${c(.35, 40)} !important}
        html .equipment-outline-3{background-color:${c(.35, 50)} !important}
        html .inventory-grid-bg.interface-element-grid-border{border-color:${c(.4, 24)} !important}
        html .interface-element-one-black-tile.bag-slot-wrapper,html .chat-channel-card{background-image:linear-gradient(${c(.3, 17)},${c(.3, 12)}) !important}
        html .chat-channel-card.active{background-image:linear-gradient(${c(.35, 42)},${c(.35, 25)}) !important}\n`;
      if (rc && cfg.addonTheme !== false) o += `
        html .gi-float:not(.gi-bare),html #gi-panel{background:linear-gradient(${c(.45, 17)},${c(.45, 9)}) !important;border-color:${c(.5, 38)} !important}
        html .gi-float:not(.gi-bare) .gi-fhead,html #gi-head{background:linear-gradient(${c(.5, 24)},${c(.5, 13)}) !important;border-bottom-color:${c(.55, 42)} !important}
        html .gi-float:not(.gi-bare) .gi-ft,html .gi-float:not(.gi-bare) .gi-fhead>span,html .gi-mtitle,html .gi-float h4,html #gi-panel h4,html .gi-float summary{color:${c(.8, 82)} !important;border-color:${c(.5, 38)} !important}
        html .gi-float:not(.gi-bare) button,html .gi-float:not(.gi-bare) select,html #gi-panel button,html #gi-panel select{background:linear-gradient(${c(.5, 26)},${c(.5, 15)}) !important;border:1px solid ${c(.55, 44)} !important}
        html .gi-float select option,html .gi-float select optgroup,html #gi-panel select option,html #gi-panel select optgroup{background:${c(.45, 11)} !important;color:${c(.8, 90)} !important}
        html .gi-float select option:checked,html #gi-panel select option:checked{background:${c(.6, 34)} !important;color:#fff !important}
        html .gi-float:not(.gi-bare) .gi-fhead button,html #gi-head button,html .gi-themebtn{background:none !important;border:0 !important}
        html .gi-float input[type=text],html .gi-float input[type=number],html .gi-float textarea,html #gi-panel input[type=text],html #gi-panel textarea{background:${c(.45, 7)} !important;border:1px solid ${c(.5, 32)} !important}\n`;
      if (rc && (cfg.winOp < 100 || cfg.winGlow > 0 || cfg.winRad > 0)) o += `html .c-window.border-window:not(.gi-float){${cfg.winOp < 100 ? `opacity:${(cfg.winOp / 100).toFixed(2)} !important;` : ''}${cfg.winGlow > 0 ? `box-shadow:0 0 ${cfg.winGlow}px ${Math.round(cfg.winGlow / 3)}px hsl(${H} ${Math.round(Math.max(S, 20))}% 55% / .75) !important;` : ''}${cfg.winRad > 0 ? `border-radius:${cfg.winRad}px !important;` : ''}}\n`;
      if (rc && cfg.btns) o += `html .widget-button.green,html .button.green{background-image:linear-gradient(${c(1, 40)},${c(1, 13)}) !important}\n`;
      const bgu = u => { const x = cleanUrl(u || ''); return x ? x.replace(/["\\()\s]/g, encodeURIComponent) : ''; };
      const uc = bgu(cfg.bgChat), ur = bgu(cfg.bgRight), ut = bgu(cfg.bgTop);
      if (uc) o += `html .left-column.main-column,html .new-chat-window,html .chat-input-wrapper{background-image:url("${uc}") !important;background-size:cover !important;background-blend-mode:normal !important}\n`;
      if (ur) o += `html .right-column.main-column{background-image:url("${ur}") !important;background-size:cover !important;background-blend-mode:normal !important}\n`;
      if (ut) o += `html .top.positioner>.bg{background-image:url("${ut}") !important;background-size:100% 100% !important;filter:none !important}\n`;
      const T = { chat: '.left-column.main-column', right: '.right-column.main-column', grid: '.inventory-grid-bg.interface-element-grid-border', stats: '.stats-wrapper' };
      const sels = Object.keys(T).filter(k => cfg.fT[k]).map(k => 'html ' + T[k]);
      if (STATIC_FR.includes(cfg.fst) && sels.length) {
        const W = cfg.fw, fc = cfg.fcol === 'theme' ? c(1, 50) : '#d4af37', fcd = cfg.fcol === 'theme' ? c(1, 22) : '#6e5a1e';
        const base = 'content:"";position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:60;box-sizing:border-box;';
        let rule = '';
        if (cfg.fst === 'gold') rule = `border:${W}px double ${fc};box-shadow:inset 0 0 0 1px #000,inset 0 0 10px rgba(0,0,0,.7)`;
        else if (cfg.fst === 'silver') rule = `border:${W}px ridge #c8c8c8;box-shadow:inset 0 0 0 1px #000,0 0 6px rgba(0,0,0,.8)`;
        else if (cfg.fst === 'stone') rule = `border:${W}px groove ${c(.25, 38)};box-shadow:inset 0 0 14px rgba(0,0,0,.85)`;
        else if (cfg.fst === 'neon') rule = `border:${Math.max(2, Math.round(W / 3))}px solid ${fc};box-shadow:inset 0 0 12px ${fc},0 0 12px ${fc}`;
        else if (cfg.fst === 'fantasy') { const k = W / 12, f = n => (n * k).toFixed(1); rule = `border:0;background:${['tl left top', 'tr right top', 'bl left bottom', 'br right bottom'].map(x => { const [q, h, v] = x.split(' '); return `url(${ART[q]}) ${h} ${v}/${f(q[1] === 'l' ? 40 : 38)}px ${f(q[0] === 't' ? 68 : 66)}px no-repeat`; }).concat([`url(${ART.top}) left top/auto ${f(24)}px repeat-x`, `url(${ART.bot}) left bottom/auto ${f(23)}px repeat-x`, `url(${ART.left}) left top/${f(9)}px auto repeat-y`, `url(${ART.right}) right top/${f(9)}px auto repeat-y`]).join(',')}`; }
        else if (cfg.fst === 'custom') { const fu = bgu(cfg.fUrl); if (fu) rule = `border:${W}px solid transparent;border-image:url("${fu}") ${cfg.fSlice} / ${W}px stretch`; }
        if (rule) o += `${sels.map(x => x + '::after').join(',')}{${base}${rule}}\n`;
      }
      return o;
    }
    const posFix = [];
    const FRAME_SEL = ['.left-column.main-column', '.right-column.main-column', '.inventory-grid-bg.interface-element-grid-border', '.stats-wrapper'];
    function fixPos() {
      posFix.splice(0).forEach(n => { n.style.removeProperty('position'); });
      if (!styleEl || !STATIC_FR.includes(cfg.fst)) return;
      FRAME_SEL.forEach(q => document.querySelectorAll(q).forEach(n => { if (getComputedStyle(n).position === 'static') { n.style.position = 'relative'; posFix.push(n); } }));
    }
    let fixTimer = 0;
    function apply() {
      if (styleEl) { styleEl.remove(); styleEl = null; }
      clearInterval(fixTimer);
      if (gtEnabled) {
        styleEl = el('style', { id: 'gi-gt-css', textContent: css() });
        document.head.append(styleEl);
        fixPos();
        fixTimer = setInterval(() => { if (posFix.some(n => !n.isConnected) || !posFix.length) fixPos(); }, 3000);
      } else fixPos();
      frSync(true);
    }
    themeHooks.push(() => { if (cfg.sync || cfg.fsync) { apply(); if (typeof render === 'function') render(); } });

    const PAL = {
      fire: ['#fff3b0', '#ff9800', '#c62828'], ice: ['#e1f5fe', '#4fc3f7', '#1565c0'], storm: ['#ffffff', '#b39ddb', '#448aff'],
      magic: ['#f8bbd0', '#b388ff', '#7c4dff'], gold: ['#fff3b0', '#ffd54f', '#b8860b'], blood: ['#ff8a80', '#e53935', '#7f0000'], green: ['#ccff90', '#76ff03', '#1b5e20']
    };
    const barTopY = () => {
      const ex = document.querySelector('.exp-progress'), gp = document.querySelector('.bottom-panel-graphic');
      if (ex) { const r = ex.getBoundingClientRect(); if (r.height > 2) return r.top - 4; }
      if (gp) { const r = gp.getBoundingClientRect(); return r.top + r.height * 0.18; }
      return null;
    };
    const frTargets = {
      game: () => document.querySelector('.interface-layer.layer'),
      top: () => {
        const tp = document.querySelector('.top.positioner'), bg = document.querySelector('.top.positioner>.bg'); if (!tp && !bg) return null;
        let L = 1e9, T = 1e9, Rr = -1e9, B = -1e9;
        const add = r => { if (r.width < 8 || r.height < 8 || r.top > 220 || r.top < -5) return; L = Math.min(L, r.left); T = Math.min(T, r.top); Rr = Math.max(Rr, r.right); B = Math.max(B, r.bottom); };
        if (bg) add(bg.getBoundingClientRect());
        if (tp) { add(tp.getBoundingClientRect()); tp.querySelectorAll('*').forEach(n => { if (n.closest(OURS)) return; const r = n.getBoundingClientRect(); if (r.height <= 140) add(r); }); }
        if (L > Rr) return null;
        const gl = document.querySelector('.interface-layer.layer'); if (gl) { const g = gl.getBoundingClientRect(); L = Math.max(L, g.left); Rr = Math.min(Rr, g.right); }
        return { getBoundingClientRect: () => ({ left: L, right: Rr, top: T, bottom: B, width: Rr - L, height: B - T }) };
      },
      chat: () => document.querySelector('.left-column.main-column'),
      right: () => document.querySelector('.right-column.main-column'),
      map: () => document.querySelector('.game-layer'),
      grid: () => document.querySelector('.inventory-grid-bg.interface-element-grid-border'),
      stats: () => document.querySelector('.stats-wrapper'),
      bottom: () => { const g = document.querySelector('.interface-layer.layer'), b = document.querySelector('.bottom-panel-graphic'); if (!g || !b) return null; const gr = g.getBoundingClientRect(), bt = barTopY() ?? b.getBoundingClientRect().top; return { getBoundingClientRect: () => ({ left: gr.left, right: gr.right, top: bt, bottom: gr.bottom, width: gr.width, height: Math.max(0, gr.bottom - bt) }) }; }
    };
    const frs = {};
    let frTimer = 0, frSvg = null;
    let winHoles = [], tipHoles = [], tipSig = '', tipListen = false, tipRaf = 0;
    const OURS = '.gi-float,#gi-panel,#gi-btn,.gi-gtf,#gi-gtp,.gi-dtip,.gi-utip,.gi-upt,.gi-pcb,#gi-ask,#gi-eqaura,#gi-flame';
    function findTips() {
      const out = [];
      document.querySelectorAll('[class*="tip" i],[class*="tooltip" i],[id*="tooltip" i]').forEach(n => {
        if (n.closest(OURS)) return;
        const cs = getComputedStyle(n); if ((cs.position === 'static' && !/tip/i.test(String(n.className && n.className.baseVal === undefined ? n.className : '').replace(/multiple/gi, ''))) || !/(^|[^a-z])tip|tooltip/i.test(String(n.className && n.className.baseVal === undefined ? n.className : '') + ' ' + n.id) || cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return;
        const r = n.getBoundingClientRect(); if (r.width < 30 || r.height < 14 || r.width > 700 || r.height > 700) return;
        if (out.some(o => o.n.contains(n))) return;
        for (let i = out.length - 1; i >= 0; i--) if (n.contains(out[i].n)) out.splice(i, 1);
        out.push({ n, l: r.left - 3, t: r.top - 3, r: r.right + 3, b: r.bottom + 3 });
      });
      return out;
    }
    function updTips() {
      const nw = performance.now(); if (nw - winScanT > 120) { winScanT = nw; winHoles = scanWinHoles(); }
      const h = findTips(), sig = h.concat(winHoles).map(q => [q.l | 0, q.t | 0, q.r | 0, q.b | 0].join(',')).join('|');
      if (sig === tipSig) return; tipSig = sig; tipHoles = h;
      Object.keys(frs).forEach(k => holeNode(frs[k]));
    }
    let winScanT = 0;
    function scanWinHoles() {
      const out = [], seen = new Set(), gp = document.querySelector('.game-window-positioner');
      const ok = n => { if (seen.has(n) || n.nodeType !== 1 || n.closest(OURS) || n.matches('script,style,canvas,svg,link,iframe,.interface-layer,.game-layer,[id^="gi-"]')) return false; seen.add(n); const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.3 || !/fixed|absolute/.test(cs.position)) return false; const r = n.getBoundingClientRect(); if (r.width < 50 || r.height < 24 || r.width * r.height > innerWidth * innerHeight * 0.6) return false; if (!(n.textContent || '').trim() && !n.querySelector('img,canvas,svg')) return false; out.push({ l: r.left, t: r.top, r: r.right, b: r.bottom }); return true; };
      const walk = (n, d) => { if (n.nodeType !== 1 || n === gp || n.closest(OURS)) return; ok(n); if (d < 4) [...n.children].forEach(c => walk(c, d + 1)); };
      for (const c of document.body.children) { if (c === gp || (gp && c.contains(gp)) || /^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(c.tagName)) continue; walk(c, 0); }
      if (gp) [...gp.children].forEach(c => { if (!c.matches('.interface-layer,.game-layer') && !c.querySelector('.interface-layer.layer')) walk(c, 1); });
      document.querySelectorAll('.border-window').forEach(n => { if (!n.closest('.interface-layer') && !(n.parentElement && n.parentElement.closest('.border-window'))) ok(n); });
      return out;
    }
    function holeNode(o) {
      if (!o || !o.node || o.node.style.display === 'none') return;
      const x = parseFloat(o.node.style.left) || 0, y = parseFloat(o.node.style.top) || 0, w = parseFloat(o.node.style.width) || 0, hh = parseFloat(o.node.style.height) || 0;
      const fa = w * hh, hs = tipHoles.concat(winHoles.filter(q => { if (!(o.k && o.k[0] !== 'a' && /^[gx]_/.test(o.k))) return true; const ix = Math.max(0, Math.min(q.r, x + w) - Math.max(q.l, x)) * Math.max(0, Math.min(q.b, y + hh) - Math.max(q.t, y)); return ix < fa * 0.7; })).filter(q => q.r > x && q.l < x + w && q.b > y && q.t < y + hh);
      const v = hs.length ? 'path(evenodd, "M0 0H' + w + 'V' + hh + 'H0Z' + hs.map(q => { const a = Math.max(0, q.l - x), b = Math.max(0, q.t - y), c = Math.min(w, q.r - x), d = Math.min(hh, q.b - y); return ' M' + a + ' ' + b + 'H' + c + 'V' + d + 'H' + a + 'Z'; }).join('') + '")' : 'none';
      if (o.clip !== v) { o.clip = v; o.node.style.clipPath = v; }
    }
    const tipMove = () => { if (tipRaf) return; tipRaf = giRaf(() => { tipRaf = 0; updTips(); }); };
    const tipOn = on => { if (on && !tipListen) { document.addEventListener('mousemove', tipMove, { passive: true, capture: true }); tipListen = true; } else if (!on && tipListen) { document.removeEventListener('mousemove', tipMove, true); tipListen = false; tipHoles = []; tipSig = ''; } };
    const frColors = () => {
      if (cfg.fpal === 'custom') return [cfg.fc1, cfg.fc2, cfg.fc3];
      if (cfg.fsync) return WINPAL[getTheme()] || WINPAL.classic;
      if (PAL[cfg.fpal]) return PAL[cfg.fpal];
      const E = eff(), H = E.h, S = Math.max(25, E.s); return [`hsl(${H} ${S}% 82%)`, `hsl(${H} ${S}% 58%)`, `hsl(${H} ${S}% 32%)`];
    };
    (window.__giShared = window.__giShared || {}).frColors = () => frColors();
    function frEnsureSvg() {
      if (frSvg && frSvg.isConnected) return;
      const NS = 'http://www.w3.org/2000/svg';
      frSvg = document.createElementNS(NS, 'svg'); frSvg.setAttribute('width', '0'); frSvg.setAttribute('height', '0'); frSvg.style.cssText = 'position:absolute;left:-9px;top:-9px;pointer-events:none';
      frSvg.innerHTML = `<defs>
        <filter id="gi-gt-fire" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves="2" seed="4" result="n"><animate attributeName="baseFrequency" dur="3.2s" values="0.012 0.05;0.018 0.065;0.012 0.05" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="16"/></filter>
        <filter id="gi-gt-elec" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="1" result="n"><animate attributeName="seed" dur="0.5s" values="1;2;3;4;5;6" calcMode="discrete" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="9"/></filter></defs>`;
      document.body.append(frSvg);
    }
    const SVG_FR = ['chase', 'comet', 'twin'];
    function frBuild(o, key) {
      const NS = 'http://www.w3.org/2000/svg';
      o.node.textContent = '';
      if (SVG_FR.includes(cfg.fst)) {
        const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('style', 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible');
        const mk = () => { const r = document.createElementNS(NS, 'rect'); r.setAttribute('fill', 'none'); r.setAttribute('class', 'gi-fa-sv'); sv.append(r); return r; };
        o.rects = cfg.fst === 'chase' ? [mk()] : Array.from({ length: cfg.fst === 'twin' ? 12 : 6 }, mk);
        o.node.append(sv); o.sv = sv;
      } else { o.rects = null; o.node.innerHTML = '<i class="g"></i><i class="r"></i><i class="in"></i>'; }
      o.built = cfg.fst; o.geo = ''; o.W = 0;
    }
    function frGeo(o, w, h) {
      const g = w + 'x' + h + '|' + o.W + '|' + cfg.fst; if (!o.rects || o.geo === g) return; o.geo = g;
      const W = Math.min(14, Math.max(2, o.W || cfg.fw)), P = 2 * (w - W) + 2 * (h - W);
      o.node.style.setProperty('--P', String(Math.round(P)));
      o.rects.forEach(r => { r.setAttribute('x', W / 2); r.setAttribute('y', W / 2); r.setAttribute('width', Math.max(1, w - W)); r.setAttribute('height', Math.max(1, h - W)); r.setAttribute('stroke-width', W); });
      if (cfg.fst === 'chase') {
        const dash = Math.max(5, W * 2.2), n = Math.max(6, Math.round(P / (dash * 2.6))), gap = P / n - dash;
        o.rects[0].setAttribute('stroke-dasharray', dash.toFixed(2) + ' ' + gap.toFixed(2)); o.rects[0].style.setProperty('--s', '0');
      } else {
        const L = [0.05, 0.1, 0.16, 0.24, 0.33, 0.43].map(x => x * Math.min(P, 1800) / (P > 1800 ? P / 1800 : 1));
        const lens = [0.03, 0.07, 0.12, 0.18, 0.25, 0.33].map(x => x * Math.min(P, 2400));
        o.rects.forEach((r, i) => { r.style.animationDelay = (cfg.fst === 'twin' && i >= 6) ? 'calc(var(--P) / (110 * var(--spd)) * -0.5s)' : ''; const ii = i % 6; const l = lens[5 - ii]; r.setAttribute('stroke-dasharray', l.toFixed(1) + ' ' + (P - l + 4).toFixed(1)); r.style.setProperty('--s', l.toFixed(1)); r.style.opacity = String(0.2 + 0.16 * ii); });
        void L;
      }
    }
    const frRects = {};
    const globeCircle = () => {
      const n = document.querySelector('.hp-indicator-wrapper .glass') || document.querySelector('.hp-indicator-wrapper') || document.querySelector('.hp-indicator');
      if (!n || !cfg.gAvoid) return null;
      const r = n.getBoundingClientRect(); if (r.width < 20) return null;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.max(r.width, r.height) / 2 + cfg.gcut };
    };
    const otherCache = { t: 0, l: [] }, otherSeen = new WeakMap(), otherSize = new WeakMap(), otherHold = new Map();
    function otherWins(why) {
      const out = [], skip = (n, r) => { if (why) why.push({ sel: (n.tagName + '#' + n.id + '.' + String(n.className && n.className.baseVal === undefined ? n.className : '').slice(0, 50)), r, rect: Math.round(n.getBoundingClientRect().width) + 'x' + Math.round(n.getBoundingClientRect().height) }); return false; };
      const test = n => {
        if (n.nodeType !== 1 || n.closest(OURS) || n.matches('script,style,canvas,iframe,link,svg,#gi-gtp,.gi-gtf,.border-window')) return false;
        if (/tip|toast|cursor|loader|context|menu|popup|dropdown|bubble|party|team|group|riddle|quiz|captcha|battle|fight|zagad|dru[zż]yn|walk/i.test(n.id + ' ' + String(n.className && n.className.baseVal === undefined ? n.className : ''))) return skip(n, 'nazwa');
        if (n.querySelector('.interface-layer.layer') || n.matches('.interface-layer,.game-layer') || n.closest('.interface-layer')) return false;
        const cs = getComputedStyle(n), rr = n.getBoundingClientRect();
        if (!/fixed|absolute/.test(cs.position)) return false;
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < .3) return false;
        if (rr.width < 110 || rr.height < 50 || rr.width > innerWidth * .6 || rr.height > innerHeight * .9) return skip(n, 'rozmiar');
        if (rr.right < 0 || rr.bottom < 0 || rr.left > innerWidth || rr.top > innerHeight) return skip(n, 'poza ekranem');
        if (!(n.textContent || '').trim() && !n.querySelector('img,canvas,svg')) return skip(n, 'pusty');
        const gl = document.querySelector('.game-layer'); if (gl) { const g = gl.getBoundingClientRect(), cx = rr.left + rr.width / 2, cy = rr.top + rr.height / 2; if (cx > g.left && cx < g.right && cy > g.top && cy < g.bottom) return skip(n, 'nad mapą (menu/dymek gry)'); }
        { const nw = performance.now(), z = otherSize.get(n); if (!z || Math.abs(z.w - rr.width) > 2 || Math.abs(z.h - rr.height) > 2) { otherSize.set(n, { w: rr.width, h: rr.height, t: nw }); if (z) return skip(n, 'zmienia rozmiar'); } else if (nw - z.t < 1500) return skip(n, 'rozmiar niestabilny'); }
        if (!otherSeen.has(n)) otherSeen.set(n, performance.now());
        if (performance.now() - otherSeen.get(n) < 2000) return skip(n, 'zbyt świeże');
        return true;
      };
      const walk = (n, d) => {
        if (n.nodeType !== 1 || n.closest(OURS) || n.matches('script,style,canvas,svg,link,.interface-layer,.game-layer,.border-window,#gi-gtp,.gi-gtf')) return;
        if (test(n)) { out.push(n); return; }
        if (d < 4) [...n.children].forEach(c => walk(c, d + 1));
      };
      [...document.body.children].forEach(c => walk(c, 0));
      return out;
    }
    const frRank = k => /^[agx]_/.test(k) ? 0 : k === 'game' ? 1 : 2 + ['top', 'bottom', 'chat', 'right', 'map', 'grid', 'stats'].indexOf(k);
    let maskCv = null, maskTimer = 0;
    function frMasks() {
      maskTimer = 0;
      if (!cfg.fgrad) { for (const k of Object.keys(frs)) { const o = frs[k]; if (o.msig) { o.msig = ''; o.mk = null; o.node.style.webkitMaskImage = ''; o.node.style.maskImage = ''; o.node.style.maskSize = ''; } } return; }
      const F = Math.max(8, Number(cfg.fgf) || 34), keys = Object.keys(frs).filter(k => frRects[k] && frs[k].node.style.display !== 'none');
      const gc = frGlobe;
      for (const k of keys) {
        const o = frs[k], r = frRects[k], rk = frRank(k), holes = [];
        for (const a of keys) {
          if (a === k || frRank(a) >= rk || (a === 'game' && !/^[agx]_/.test(k))) continue;
          const A = frRects[a], wa = frs[a].W || 6;
          if (A.l - F < r.l + r.w && A.l + A.w + F > r.l && A.t - F < r.t + r.h && A.t + A.h + F > r.t) holes.push([Math.round(A.l - r.l), Math.round(A.t - r.t), Math.round(A.w), Math.round(A.h), wa]);
        }
        let globe = null;
        if (gc) { const dx = Math.max(r.l - gc.x, 0, gc.x - (r.l + r.w)), dy = Math.max(r.t - gc.y, 0, gc.y - (r.t + r.h)); if (dx * dx + dy * dy < (gc.r + 14) * (gc.r + 14)) globe = [Math.round(gc.x - r.l), Math.round(gc.y - r.t), Math.round(gc.r)]; }
        const sig = JSON.stringify([Math.round(r.w), Math.round(r.h), holes, globe, F, o.W]);
        if (o.msig === sig) continue; o.msig = sig; o.mk = '#grad';
        const st = o.node.style;
        if (!holes.length && !globe) { st.webkitMaskImage = 'none'; st.maskImage = 'none'; continue; }
        const w = Math.max(1, Math.round(r.w)), h = Math.max(1, Math.round(r.h)), sc = Math.min(1, 640 / Math.max(w, h));
        if (!maskCv) maskCv = document.createElement('canvas');
        maskCv.width = Math.max(1, Math.round(w * sc)); maskCv.height = Math.max(1, Math.round(h * sc));
        const c = maskCv.getContext('2d'); c.clearRect(0, 0, maskCv.width, maskCv.height);
        c.fillStyle = '#000'; c.fillRect(0, 0, maskCv.width, maskCv.height);
        c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000';
        c.filter = 'blur(' + (F * .3 * sc).toFixed(1) + 'px)';
        const rw = r.w, rh = r.h;
        holes.forEach(([x, y, aw, ah, wa]) => {
          const nested = (x <= 2 && y <= 2 && x + aw >= rw - 2 && y + ah >= rh - 2) || (x >= -2 && y >= -2 && x + aw <= rw + 2 && y + ah <= rh + 2);
          if (nested) { c.lineWidth = (wa + F * .3) * sc; c.strokeRect((x + wa / 2) * sc, (y + wa / 2) * sc, (aw - wa) * sc, (ah - wa) * sc); }
          else { const e = F * .5; c.fillRect((x - e) * sc, (y - e) * sc, (aw + 2 * e) * sc, (ah + 2 * e) * sc); }
        });
        c.filter = 'none';
        if (globe) { const [gx, gy, gr] = globe, g = c.createRadialGradient(gx * sc, gy * sc, gr * sc, gx * sc, gy * sc, (gr + 4) * sc); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(gx * sc, gy * sc, (gr + 4) * sc, 0, 6.283); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(gx * sc, gy * sc, gr * sc, 0, 6.283); c.fill(); }
        const url = 'url(' + maskCv.toDataURL('image/png') + ')';
        st.webkitMaskImage = url; st.maskImage = url; st.maskSize = '100% 100%'; st.webkitMaskSize = '100% 100%';
      }
    }
    { const stl = document.createElement('style'); stl.textContent = '.gi-inbattle .gi-gtf,.gi-inbattle .gi-gtf *{animation-play-state:paused!important}'; document.head.append(stl);
      let was = false; setInterval(() => { const b = inBattle(); if (b === was) return; was = b; document.documentElement.classList.toggle('gi-inbattle', b); try { if (frSvg && frSvg.pauseAnimations) { if (b || cfg.fstatic) frSvg.pauseAnimations(); else frSvg.unpauseAnimations(); } } catch (e) {  } }, 300); }
    const frMasksSoon = () => { if (!maskTimer && cfg.fgrad) maskTimer = setTimeout(frMasks, 90); };
    let followRaf = 0;
    function follow() {
      followRaf = 0;
      if (inBattle()) { followRaf = giRaf(follow); return; }
      let n = 0;
      for (const k of Object.keys(frs)) {
        const o = frs[k]; if (!/^[agx]_/.test(k) || !o.el) continue; n++;
        const e = o.el, hide = () => { if (o.node.style.display !== 'none') o.node.style.display = 'none'; delete frRects[k]; };
        if (!e.isConnected) { hide(); continue; }
        const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') { hide(); continue; }
        const r = e.getBoundingClientRect(); if (r.width < 60 || r.height < 30) { hide(); continue; }
        const L = Math.round(r.left), T = Math.round(r.top), W = Math.round(r.width), H = Math.round(r.height), st = o.node.style;
        const moved = o.fx !== L || o.fy !== T, sized = o.fw !== W || o.fh !== H;
        if (st.display === 'none') st.display = '';
        if (moved || sized) {
          o.fx = L; o.fy = T; o.fw = W; o.fh = H;
          st.left = L + 'px'; st.top = T + 'px'; st.width = W + 'px'; st.height = H + 'px';
          frRects[k] = { l: r.left, t: r.top, w: r.width, h: r.height };
          if (sized) frGeo(o, W, H);
          holeNode(o); frMasksSoon();
        }
      }
      if (n) followRaf = giRaf(follow);
    }
    function frSync(force) {
      const anim = gtEnabled && ANIM_FR.includes(cfg.fst);
      const parts = gtEnabled && Object.keys(cfg.fpt || {}).some(k => cfg.fpt[k]);
      const gc = globeCircle(), out = Number(cfg.fout) || 0, barTop = barTopY();
      const Wd = Math.min(14, Math.max(2, cfg.fw)), gap = Math.max(0, Number(cfg.fgap) || 0);
      const R = {};
      const tmap = Object.assign({}, frTargets);
      document.querySelectorAll('.gi-float').forEach((n, i) => { const rr = n.getBoundingClientRect(); if (n.offsetParent === null && getComputedStyle(n).position !== 'fixed') return; if (getComputedStyle(n).display === 'none' || rr.width < 60 || n.querySelector('.gi-ultra')) return; tmap['a_' + (n.id || i)] = () => n; });
      document.querySelectorAll('.border-window').forEach((n, i) => {
        if (n.closest(OURS) || (n.parentElement && n.parentElement.closest('.border-window'))) return;
        if (!/[łl]upy/i.test((n.textContent || '').slice(0, 60))) return;
        const cs = getComputedStyle(n), rr = n.getBoundingClientRect();
        if (cs.display === 'none' || cs.visibility === 'hidden' || rr.width < 90 || rr.height < 60 || rr.width * rr.height > innerWidth * innerHeight * 0.7 || !/absolute|fixed/.test(cs.position)) return;
        tmap['g_' + (n.id || i)] = () => n;
      });
      { const nw = performance.now(); if (!otherCache.t || nw - otherCache.t > 1200) { otherCache.t = nw; otherWins().forEach(n => otherHold.set(n, nw)); otherCache.l = [...otherHold.keys()].filter(n => n.isConnected && nw - otherHold.get(n) < 4000); [...otherHold.keys()].forEach(n => { if (!n.isConnected || nw - otherHold.get(n) > 30000) otherHold.delete(n); }); } }
      if (cfg.fT.other) otherCache.l.filter(n => n.isConnected).forEach((n, i) => { tmap['x_' + (n.id || i)] = () => n; });
      Object.keys(frs).forEach(k => { if (/^[agx]_/.test(k) && !tmap[k]) { frs[k].miss = (frs[k].miss || 0) + 1; if (frs[k].miss > (k[0] === 'g' ? 2 : 0)) { frs[k].node.remove(); delete frs[k]; delete frRects[k]; } } });
      for (const key of Object.keys(tmap)) {
        const want = (anim || parts) && cfg.fT[key.startsWith('a_') ? 'addons' : key.startsWith('g_') ? 'gwins' : key.startsWith('x_') ? 'other' : key] && !(key.startsWith('a_') && cfg.addonTheme === false) && !(key.startsWith('x_') && cfg.themeOther === false);
        if (!want) { if (frs[key]) { frs[key].node.remove(); delete frs[key]; } delete frRects[key]; continue; }
        const t = tmap[key](); let r0 = t && t.getBoundingClientRect();
        if (r0 && barTop != null && ['map', 'chat', 'right', 'grid', 'stats'].includes(key) && r0.bottom > barTop) r0 = { left: r0.left, right: r0.right, top: r0.top, bottom: barTop, width: r0.width, height: Math.max(0, barTop - r0.top) };
        if (!r0 || r0.width < 30 || r0.height < 14) { delete frRects[key]; if (frs[key]) frs[key].node.style.display = 'none'; continue; }
        const ex = key === 'game' ? out : (/^[agx]_/.test(key) || key === 'top' || key === 'bottom') ? 0 : -gap;
        R[key] = { l: r0.left - ex, t: r0.top - ex, r: r0.right + ex, b: r0.bottom + ex };
      }
      const ORDER = ['top', 'bottom', 'chat', 'right', 'map', 'grid', 'stats'];
      const inside = (x, y) => x.l >= y.l - 1 && x.r <= y.r + 1 && x.t >= y.t - 1 && x.b <= y.b + 1;
      const mg = Math.max(3, Math.round(Wd / 2));
      ORDER.forEach((kb, i) => {
        const B = R[kb]; if (!B) return;
        for (let j = 0; j < i; j++) {
          const A = R[ORDER[j]]; if (!A) continue;
          if (inside(B, A) || inside(A, B)) { const C = inside(B, A) ? B : A, D = C === B ? A : B; C.l = Math.max(C.l, D.l + mg); C.t = Math.max(C.t, D.t + mg); C.r = Math.min(C.r, D.r - mg); C.b = Math.min(C.b, D.b - mg); continue; }
          const ox = Math.min(A.r + mg, B.r) - Math.max(A.l - mg, B.l), oy = Math.min(A.b + mg, B.b) - Math.max(A.t - mg, B.t);
          if (ox > 0 && oy > 0) {
            if (oy <= ox) { if ((B.t + B.b) / 2 >= (A.t + A.b) / 2) B.t = A.b + mg; else B.b = A.t - mg; }
            else { if ((B.l + B.r) / 2 >= (A.l + A.r) / 2) B.l = A.r + mg; else B.r = A.l - mg; }
          }
        }
      });
      { const nw = performance.now(); if (!winScanT || nw - winScanT > 500) { winScanT = nw; winHoles = scanWinHoles(); } }
      for (const key of Object.keys(R)) {
        const q = R[key], r = { left: q.l, top: q.t, width: q.r - q.l, height: q.b - q.t };
        if (r.width < 30 || r.height < 14) { delete frRects[key]; if (frs[key]) frs[key].node.style.display = 'none'; continue; }
        frRects[key] = { l: r.left, t: r.top, w: r.width, h: r.height };
        let o = frs[key];
        if (!anim) { if (o) o.node.style.display = 'none'; continue; }
        if (!o) { o = frs[key] = { node: el('div', { className: 'gi-gtf' }) }; document.body.append(o.node); }
        if (o.built !== cfg.fst || force) { frEnsureSvg(); frBuild(o, key); const [c1, c2, c3] = frColors(); const st = o.node.style; st.setProperty('--c1', c1); st.setProperty('--c2', c2); st.setProperty('--c3', c3); st.setProperty('--w', Wd + 'px'); st.setProperty('--spd', String(cfg.fspd)); st.setProperty('--glow', String(cfg.fglow)); o.node.className = 'gi-gtf s-' + cfg.fst + (cfg.fclip !== false ? ' clip' : '') + (cfg.fstatic ? ' freeze' : ''); }
        o.miss = 0; o.k = key; if (/^[agx]_/.test(key)) { o.el = tmap[key](); o.fx = Math.round(r.left); o.fy = Math.round(r.top); o.fw = Math.round(r.width); o.fh = Math.round(r.height); }
        const st = o.node.style; st.display = ''; st.left = Math.round(r.left) + 'px'; st.top = Math.round(r.top) + 'px'; st.width = Math.round(r.width) + 'px'; st.height = Math.round(r.height) + 'px';
        let mk = 'none';
        if (gc) { const dx = Math.max(r.left - gc.x, 0, gc.x - (r.left + r.width)), dy = Math.max(r.top - gc.y, 0, gc.y - (r.top + r.height)); if (dx * dx + dy * dy < (gc.r + 14) * (gc.r + 14)) mk = `radial-gradient(circle at ${Math.round(gc.x - r.left)}px ${Math.round(gc.y - r.top)}px,transparent ${Math.round(gc.r)}px,#000 ${Math.round(gc.r + 4)}px)`; }
        if (!cfg.fgrad && o.mk !== mk) { o.mk = mk; st.webkitMaskImage = mk; st.maskImage = mk; st.maskSize = ''; }
        if (/^[agx]_/.test(key)) { const te = tmap[key](), zt = te && te.nodeType === 1 ? parseInt(getComputedStyle(te).zIndex, 10) : NaN; const zz = Math.max(key[0] === 'x' ? 100001 : 99000, (isNaN(zt) ? 0 : zt) + 1); if (o.z !== zz) { o.z = zz; o.node.style.zIndex = String(zz); } }
        const wk = (key === 'game' || /^[agx]_/.test(key)) ? Wd : Math.max(3, Math.round(Wd * 0.55));
        if (o.W !== wk) { o.W = wk; o.node.style.setProperty('--w', wk + 'px'); o.geo = ''; }
        frGeo(o, Math.round(r.width), Math.round(r.height));
        holeNode(o);
      }
      frGlobe = gc;
      frMasks();
      if (!followRaf && Object.keys(frs).some(k => /^[agx]_/.test(k))) followRaf = giRaf(follow);
      tipOn(anim || parts); if (anim || parts) updTips();
      try { if (frSvg && frSvg.pauseAnimations) { if (cfg.fstatic) frSvg.pauseAnimations(); else frSvg.unpauseAnimations(); } } catch (e) {  }
      if (!anim && !parts) { clearInterval(frTimer); frTimer = 0; pStop(); }
      else { if (!frTimer) frTimer = setInterval(() => { if (!inBattle()) frSync(false); }, 400); if (parts) pStart(); else pStop(); }
    }
    let frGlobe = null, pcv = null, pctx = null, pRaf = 0, pLast = 0, pArr = [], pBolts = [], pOrb = {}, pBoltT = 0;
    const PT = [['sparks', 'Iskry'], ['embers', 'Żar unoszący się'], ['snow', 'Śnieg / lodowy pył'], ['stars', 'Gwiazdki'], ['magic', 'Magiczny pył'], ['lightning', 'Błyskawice'], ['orbit', 'Świetliki okrążające'], ['fireflies', 'Świetliki (błądzące)'], ['bubbles', 'Bąbelki'], ['leaves', 'Opadające liście'], ['rain', 'Deszcz'], ['confetti', 'Konfetti'], ['runes', 'Runy'], ['smoke', 'Dym / mgła'], ['meteors', 'Spadające gwiazdy']];
    const perim = r => 2 * (r.w + r.h);
    const pAt = (r, u) => { u = ((u % perim(r)) + perim(r)) % perim(r); if (u < r.w) return { x: r.l + u, y: r.t, nx: 0, ny: -1, tx: 1, ty: 0 }; u -= r.w; if (u < r.h) return { x: r.l + r.w, y: r.t + u, nx: 1, ny: 0, tx: 0, ty: 1 }; u -= r.h; if (u < r.w) return { x: r.l + r.w - u, y: r.t + r.h, nx: 0, ny: 1, tx: -1, ty: 0 }; u -= r.w; return { x: r.l, y: r.t + r.h - u, nx: -1, ny: 0, tx: 0, ty: -1 }; };
    const inGlobe = (x, y) => frGlobe && (x - frGlobe.x) * (x - frGlobe.x) + (y - frGlobe.y) * (y - frGlobe.y) < frGlobe.r * frGlobe.r;
    function mkBolt(r, P) {
      const u0 = Math.random() * P, len = 90 + Math.random() * 260, pts = [];
      for (let d = 0; d <= len; d += 11) { const q = pAt(r, u0 + d), j = (Math.random() - .5) * 18; pts.push([q.x + q.nx * (j + 4), q.y + q.ny * (j + 4), q]); }
      const forks = [];
      for (let i = 3; i < pts.length - 2; i += 3 + Math.floor(Math.random() * 3)) { const q = pts[i][2], f = [[pts[i][0], pts[i][1]]]; let x = pts[i][0], y = pts[i][1]; for (let k = 0; k < 4; k++) { x += q.nx * (6 + Math.random() * 8) + (Math.random() - .5) * 10 * Math.abs(q.ty) + q.tx * (Math.random() - .3) * 8; y += q.ny * (6 + Math.random() * 8) + (Math.random() - .5) * 10 * Math.abs(q.tx) + q.ty * (Math.random() - .3) * 8; f.push([x, y]); } forks.push(f); }
      return { pts: pts.map(a => [a[0], a[1]]), forks, life: .2, age: 0 };
    }
    const PRATE = { sparks: [14, .85], embers: [9, 2.7], snow: [8, 3.5], stars: [6, 1.7], magic: [8, 2.3], fireflies: [3, 4.5], bubbles: [6, 3.5], leaves: [4, 4.2], rain: [28, .5], confetti: [9, 1.5], runes: [3, 2.8], smoke: [5, 3.4] };
    let pMode = '', pStaticSig = '', pTipSig = '';
    function pSnapshot() {
      pArr = []; pBolts = []; pOrb = {};
      const on = cfg.fpt || {}, dens = cfg.fpd;
      Object.keys(frRects).forEach(k => {
        const r = frRects[k], P = perim(r);
        Object.keys(PRATE).forEach(type => {
          if (!on[type]) return;
          const n = Math.min(160, Math.round(PRATE[type][0] * dens * P / 1000 * PRATE[type][1]));
          for (let i = 0; i < n; i++) {
            const q = pAt(r, Math.random() * P); if (inGlobe(q.x, q.y)) continue;
            const o = mkP(type, q), t = o.life * (0.1 + Math.random() * 0.6);
            o.age = t; if (type !== 'stars') { o.x += o.vx * t; o.y += o.vy * t + 0.5 * (o.g || 0) * t * t; }
            pArr.push(o);
          }
        });
        if (on.lightning) for (let i = 0; i < 2; i++) pBolts.push(mkBolt(r, P));
        if (on.meteors) for (let i = 0; i < 2; i++) pArr.push({ type: 'meteors', x: r.l + Math.random() * r.w, y: r.t + Math.random() * Math.min(r.h, 200), vx: 260, vy: 170, age: .3, life: 1, s: 1.6, g: 0, sw: 0, ph: 0, a: 1, hi: true });
        if (on.orbit) { const n = Math.max(1, Math.round(2 + dens * 2)); pOrb[k] = Array.from({ length: n }, (_, i) => { const u = (i + Math.random() * .5) * P / n, dir = i % 2 ? -1 : 1, trail = []; for (let j = 15; j >= 0; j--) { const q = pAt(r, u - dir * j * 9); trail.push([q.x, q.y]); } return { u, trail }; }); }
      });
    }
    function pStart() {
      const mode = cfg.fstatic ? 's' : 'd';
      if (pMode !== mode) { pStop(); pMode = mode; pStaticSig = ''; }
      if (mode === 's') {
        const sig = JSON.stringify([frRects, cfg.fpt, cfg.fpd, innerWidth, innerHeight]);
        if (!pcv) { pcv = el('canvas', { id: 'gi-gtp' }); pcv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:99001'; document.body.append(pcv); pctx = pcv.getContext('2d'); pStaticSig = ''; }
        if (sig !== pStaticSig) { pStaticSig = sig; pTipSig = tipSig; pSnapshot(); pStep(0); }
        else if (tipSig !== pTipSig) { pTipSig = tipSig; pStep(0); }
        return;
      }
      if (pRaf) return;
      if (!pcv) { pcv = el('canvas', { id: 'gi-gtp' }); pcv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:99001'; document.body.append(pcv); pctx = pcv.getContext('2d'); }
      pLast = performance.now();
      const loop = t => { pRaf = giRaf(loop); if (inBattle()) { pLast = t; return; } pStep(Math.min(0.05, (t - pLast) / 1000)); pLast = t; };
      pRaf = giRaf(loop);
    }
    function pStop() { if (pRaf) cancelAnimationFrame(pRaf); pRaf = 0; pStaticSig = ''; if (pcv) { pcv.remove(); pcv = null; pctx = null; } pArr = []; pBolts = []; pOrb = {}; }
    function pStep(dt) {
      if (!pctx) return;
      const dpr = 1, W = innerWidth, H = innerHeight;
      if (pcv.width !== Math.round(W * dpr) || pcv.height !== Math.round(H * dpr)) { pcv.width = Math.round(W * dpr); pcv.height = Math.round(H * dpr); }
      const c = pctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
      const [c1, c2, c3] = frColors(), on = cfg.fpt || {}, dens = cfg.fpd, spd = cfg.fspd, now = performance.now();
      const keys = Object.keys(frRects);
      keys.forEach(k => {
        const r = frRects[k], P = perim(r);
        const emit = (type, perSec) => { let n = perSec * dens * dt * (P / 1000); n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < n && pArr.length < 900; i++) { const q = pAt(r, Math.random() * P); if (inGlobe(q.x, q.y)) continue; pArr.push(mkP(type, q)); } };
        if (!cfg.fstatic) { if (on.sparks) emit('sparks', 14); if (on.embers) emit('embers', 9); if (on.snow) emit('snow', 8); if (on.stars) emit('stars', 6); if (on.magic) emit('magic', 8);
        if (on.fireflies) emit('fireflies', 3); if (on.bubbles) emit('bubbles', 6); if (on.leaves) emit('leaves', 4); if (on.rain) emit('rain', 28); if (on.confetti) emit('confetti', 9); if (on.runes) emit('runes', 3); if (on.smoke) emit('smoke', 5); }
        if (on.meteors && !cfg.fstatic && Math.random() < 0.9 * dens * dt) { const x = r.l + Math.random() * r.w, p0 = { type: 'meteors', x, y: r.t - 10, vx: 230 + Math.random() * 120, vy: 150 + Math.random() * 90, age: 0, life: .7 + Math.random() * .5, s: 1.6, g: 0, sw: 0, ph: 0, a: 1, hi: true }; if (!inGlobe(p0.x, p0.y)) pArr.push(p0); }
        if (on.lightning && !cfg.fstatic && now > pBoltT) { pBoltT = now + (500 + Math.random() * 900) / dens / spd; pBolts.push(mkBolt(r, P)); }
        if (on.orbit) { const n = Math.max(1, Math.round(2 + dens * 2)); let a = pOrb[k]; if (!a || a.length !== n) a = pOrb[k] = Array.from({ length: n }, (_, i) => ({ u: i * P / n, trail: [] })); a.forEach((o, i) => { o.u += (90 + 50 * Math.sin(now / 900 + i)) * spd * dt * (i % 2 ? -1 : 1); const q = pAt(r, o.u); if (!inGlobe(q.x, q.y)) { o.trail.push([q.x, q.y]); if (o.trail.length > 16) o.trail.shift(); } else o.trail.length = 0; o.trail.forEach((p, j) => { const f = (j + 1) / o.trail.length; c.globalAlpha = f * .7; c.fillStyle = i % 2 ? c2 : c1; c.beginPath(); c.arc(p[0], p[1], 1 + f * 3.2, 0, 6.283); c.fill(); }); }); }
      });
      Object.keys(pOrb).forEach(k => { if (!frRects[k] || !on.orbit) delete pOrb[k]; });
      for (let i = pArr.length - 1; i >= 0; i--) {
        const p = pArr[i]; p.age += dt; if (p.age >= p.life) { pArr.splice(i, 1); continue; }
        const f = p.age / p.life;
        if (p.type === 'fireflies') { p.vx += (Math.random() - .5) * 90 * dt; p.vy += (Math.random() - .5) * 90 * dt; p.vx *= 1 - dt; p.vy *= 1 - dt; }
        if (p.rs) p.rot += p.rs * dt;
        if (p.type === 'stars' || p.type === 'runes' || p.type === 'fireflies') { p.a = Math.sin(Math.PI * f); if (p.type !== 'stars') { p.x += p.vx * dt * spd; p.y += p.vy * dt * spd; } } else { p.x += p.vx * dt * spd; p.y += p.vy * dt * spd; if (p.g) p.vy += p.g * dt; if (p.sw) p.x += Math.sin(p.age * 3 + p.ph) * p.sw * dt; p.a = (1 - f); }
        if (inGlobe(p.x, p.y)) continue;
        c.globalAlpha = Math.max(0, Math.min(1, p.a));
        if (p.type === 'sparks') { c.strokeStyle = f < .4 ? c1 : c2; c.lineWidth = p.s; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); }
        else if (p.type === 'stars') { c.fillStyle = p.hi ? c1 : c2; const s = p.s * (0.4 + p.a); c.beginPath(); c.moveTo(p.x, p.y - s); c.lineTo(p.x + s * .22, p.y - s * .22); c.lineTo(p.x + s, p.y); c.lineTo(p.x + s * .22, p.y + s * .22); c.lineTo(p.x, p.y + s); c.lineTo(p.x - s * .22, p.y + s * .22); c.lineTo(p.x - s, p.y); c.lineTo(p.x - s * .22, p.y - s * .22); c.closePath(); c.fill(); }
        else if (p.type === 'fireflies') { const k = 0.55 + 0.45 * Math.sin(p.age * 5 + p.ph); c.fillStyle = c1; c.globalAlpha = p.a * k * .18; c.beginPath(); c.arc(p.x, p.y, p.s * 4, 0, 6.283); c.fill(); c.globalAlpha = p.a * k; c.fillStyle = c2; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 6.283); c.fill(); }
        else if (p.type === 'bubbles') { c.strokeStyle = c1; c.lineWidth = 1; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 6.283); c.stroke(); c.globalAlpha *= .15; c.fillStyle = c2; c.fill(); }
        else if (p.type === 'leaves' || p.type === 'confetti') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.type === 'confetti' ? `hsl(${(p.ph * 57 + p.age * 90) % 360} 90% 62%)` : (p.hi ? c2 : c3); c.beginPath(); if (p.type === 'leaves') c.ellipse(0, 0, p.s * 1.8, p.s * .8, 0, 0, 6.283); else c.rect(-p.s, -p.s * .5, p.s * 2, p.s); c.fill(); c.restore(); }
        else if (p.type === 'rain') { c.strokeStyle = c1; c.lineWidth = 1; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); }
        else if (p.type === 'runes') { c.fillStyle = p.hi ? c1 : c2; c.font = `${p.s}px serif`; c.textAlign = 'center'; c.fillText(p.ch, p.x, p.y); }
        else if (p.type === 'smoke') { c.globalAlpha = Math.max(0, p.a) * .1; c.fillStyle = c3; c.beginPath(); c.arc(p.x, p.y, p.s * (1 + f * 1.4), 0, 6.283); c.fill(); }
        else if (p.type === 'meteors') { const g = c.createLinearGradient(p.x, p.y, p.x - p.vx * .22, p.y - p.vy * .22); g.addColorStop(0, c1); g.addColorStop(1, 'rgba(0,0,0,0)'); c.strokeStyle = g; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .22, p.y - p.vy * .22); c.stroke(); }
        else { c.fillStyle = p.type === 'magic' ? `hsl(${(now / 12 + p.ph * 57) % 360} 90% 70%)` : p.type === 'snow' ? c1 : (f < .5 ? c2 : c3); c.beginPath(); c.arc(p.x, p.y, p.s * (p.type === 'embers' ? 1 - f * .5 : 1), 0, 6.283); c.fill(); }
      }
      for (let i = pBolts.length - 1; i >= 0; i--) {
        const b = pBolts[i]; b.age += dt; if (b.age > b.life) { pBolts.splice(i, 1); continue; }
        const al = 1 - b.age / b.life, path = (pts, w, col) => { c.beginPath(); pts.forEach((q, j) => j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
        c.lineJoin = 'round'; c.globalAlpha = al * .55; path(b.pts, 7, c2); b.forks.forEach(f => path(f, 4, c2)); c.globalAlpha = al; path(b.pts, 2, c1); b.forks.forEach(f => path(f, 1.2, c1));
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; tipHoles.forEach(q => c.fillRect(q.l, q.t, q.r - q.l, q.b - q.t)); c.globalCompositeOperation = 'source-over';
    }
    function mkP(type, q) {
      const R = Math.random, o = { type, x: q.x, y: q.y, vx: 0, vy: 0, age: 0, life: 1, s: 2, g: 0, sw: 0, ph: R() * 6.28, a: 1, hi: R() < .5 };
      if (type === 'sparks') { const v = 50 + R() * 130, t = (R() - .5) * 90; o.vx = q.nx * v + q.tx * t; o.vy = q.ny * v + q.ty * t; o.g = 90; o.life = .45 + R() * .8; o.s = 1.2 + R() * 1.6; }
      else if (type === 'embers') { o.vx = (R() - .5) * 18; o.vy = -(22 + R() * 48); o.sw = 14 + R() * 20; o.life = 1.6 + R() * 2.2; o.s = 1.2 + R() * 2.4; }
      else if (type === 'snow') { o.vx = (R() - .5) * 14; o.vy = 18 + R() * 34; o.sw = 12 + R() * 16; o.life = 2.2 + R() * 2.6; o.s = 1.2 + R() * 2.2; }
      else if (type === 'stars') { o.x += q.nx * R() * 16; o.y += q.ny * R() * 16; o.life = 1 + R() * 1.4; o.s = 3 + R() * 5; }
      else if (type === 'magic') { const v = 8 + R() * 22, t = (R() - .5) * 40; o.vx = q.nx * v + q.tx * t; o.vy = q.ny * v + q.ty * t - 8; o.sw = 10; o.life = 1.4 + R() * 1.8; o.s = 1 + R() * 2.2; }
      else if (type === 'fireflies') { o.x += q.nx * R() * 20; o.y += q.ny * R() * 20; o.vx = (R() - .5) * 20; o.vy = (R() - .5) * 20; o.life = 3 + R() * 3; o.s = 1.6 + R() * 1.6; }
      else if (type === 'bubbles') { o.vx = (R() - .5) * 8; o.vy = -(14 + R() * 26); o.sw = 10 + R() * 10; o.life = 2.5 + R() * 2; o.s = 2 + R() * 4.5; }
      else if (type === 'leaves') { o.vx = (R() - .5) * 20; o.vy = 18 + R() * 30; o.sw = 24 + R() * 22; o.life = 3 + R() * 2.5; o.s = 2.2 + R() * 2.4; o.rot = R() * 6.28; o.rs = (R() - .5) * 4; }
      else if (type === 'rain') { o.vx = -26; o.vy = 270 + R() * 120; o.life = .35 + R() * .35; o.s = 1; }
      else if (type === 'confetti') { const v = 40 + R() * 90, t = (R() - .5) * 60; o.vx = q.nx * v + q.tx * t; o.vy = q.ny * v + q.ty * t - 20; o.g = 130; o.life = 1 + R() * 1.1; o.s = 2.5 + R() * 2.5; o.rot = R() * 6.28; o.rs = (R() - .5) * 14; }
      else if (type === 'runes') { o.x += q.nx * R() * 14; o.y += q.ny * R() * 14; o.vy = -(8 + R() * 10); o.life = 2 + R() * 1.6; o.s = 10 + R() * 8; o.ch = RUNES[Math.floor(R() * RUNES.length)]; }
      else if (type === 'smoke') { o.vx = (R() - .5) * 10 + q.nx * 6; o.vy = -(10 + R() * 18); o.life = 2.4 + R() * 2; o.s = 6 + R() * 8; }
      return o;
    }
    const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
    window.addEventListener('resize', () => frSync(false));
    let thinTimer = 0;
    const THIN_SKIP = /scroll|bar|progress|slider|handle|track|thumb|cursor|resize|hp|exp|timer|cooldown|loader/i;
    const RIDDLE_RE = /zagadk|riddle|puzzle/i;
    // małe okna potwierdzeń/komunikatów (np. „Wylogowywanie”, „Anuluj”) zostawiamy w oryginalnym wyglądzie – przefarbowane wyglądały źle
    const POP_RE = /wylogowywani|przelogowan|czy na pewno|potwierd|anuluj|komunikat/i;
    const isPopupWin = w => { try { if (!w.offsetWidth || w.offsetWidth > 480) return false; const t = (w.textContent || '').replace(/\s+/g, ' ').trim(); return t.length < 260 && POP_RE.test(t); } catch (e) { return false; } };
    function thinScan() {
      const root = document.querySelector('.interface-layer.layer') || document.body, mark = new Set();
      const riddle = [...document.querySelectorAll('.border-window')].filter(w => RIDDLE_RE.test(((w.querySelector('.header-label,.header-label-positioner,.text') || {}).textContent || '') + ' ' + (w.className || '')));
      const pops = [...document.querySelectorAll('.border-window')].filter(isPopupWin);
      document.querySelectorAll('[data-gi-pp]').forEach(w => { if (!pops.includes(w)) w.removeAttribute('data-gi-pp'); }); pops.forEach(w => w.setAttribute('data-gi-pp', '1'));
      const inRiddle = n => riddle.some(w => w.contains(n)) || pops.some(w => w.contains(n));
      document.querySelectorAll('[data-gi-rd]').forEach(w => { if (!riddle.includes(w)) w.removeAttribute('data-gi-rd'); }); riddle.forEach(w => w.setAttribute('data-gi-rd', '1'));
      root.querySelectorAll('*').forEach(n => {
        if (n.closest(OURS + ',.new-chat-window') || (riddle.length && inRiddle(n))) return;
        const r = n.getBoundingClientRect(), tv = r.width > 0 && r.width <= 16 && r.height >= 60, th = r.height > 0 && r.height <= 16 && r.width >= 60;
        if (!tv && !th) return;
        if (n.children.length > 2 || (n.textContent || '').trim()) return;
        if (THIN_SKIP.test(String(n.className && n.className.baseVal === undefined ? n.className : '') + ' ' + n.id)) return;
        const cs = getComputedStyle(n); if (cs.display === 'none' || (cs.visibility === 'hidden' && !n.hasAttribute('data-gi-thin'))) return;
        if (cs.backgroundImage === 'none' && cs.backgroundColor === 'rgba(0, 0, 0, 0)' && cs.borderImageSource === 'none') return;
        mark.add(n);
      });
      const gwi = new Set(), gwc = new Set(), gwf = new Set();
      if (cfg.theme !== 'none' && cfg.panels) [...document.querySelectorAll('.border-window'), ...(cfg.themeOther ? otherCache.l.filter(n => n.isConnected) : [])].forEach(w => {
        if (w.closest(OURS) || riddle.includes(w) || pops.includes(w) || w.offsetParent === null && getComputedStyle(w).position !== 'fixed') return;
        [w, ...w.querySelectorAll('*')].forEach(n => {
          const r = n.getBoundingClientRect();
          if (/item-id|icon|npc|avatar|portrait|outfit|canvas|slot|button|btn|checkbox|close/i.test(String(n.className && n.className.baseVal === undefined ? n.className : ''))) return;
          if (r.width < 30 || r.height < 18) {
            // cienkie elementy ramki okna (paski, narożniki, ozdoby): barwione filtrem, który zachowuje przezroczystość grafiki
            if (r.width >= 3 && r.height >= 3 && Math.max(r.width, r.height) >= 12) { const cf = getComputedStyle(n); if (cf.display !== 'none' && (/url\(/.test(cf.backgroundImage) || (cf.borderImageSource !== 'none' && n.children.length <= 1))) gwf.add(n); }
            return;
          }
          { const cf = getComputedStyle(n); if (cf.borderImageSource !== 'none' && cf.backgroundImage === 'none' && n.children.length <= 1 && !n.matches('.border-window')) { gwf.add(n); return; } }
          if (n.hasAttribute('data-gi-gc') && n.style.getPropertyValue('--gi-l')) { gwc.add(n); return; }
          if (n.hasAttribute('data-gi-gi')) { gwi.add(n); return; }
          const cs = getComputedStyle(n); if (cs.display === 'none') return;
          if (/url\(/.test(cs.backgroundImage)) { gwi.add(n); return; }
          const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
          if (m) { const [rr, gg, bb, aa = 1] = m[1].split(',').map(parseFloat); if (aa > .35) { const mx = Math.max(rr, gg, bb) / 255, mn = Math.min(rr, gg, bb) / 255; n.style.setProperty('--gi-l', String(Math.round((mx + mn) / 2 * 100))); gwc.add(n); } }
        });
      });
      document.querySelectorAll('[data-gi-gi]').forEach(n => { if (!gwi.has(n)) n.removeAttribute('data-gi-gi'); });
      document.querySelectorAll('[data-gi-gc]').forEach(n => { if (!gwc.has(n)) { n.removeAttribute('data-gi-gc'); n.style.removeProperty('--gi-l'); } });
      document.querySelectorAll('[data-gi-gf]').forEach(n => { if (!gwf.has(n)) n.removeAttribute('data-gi-gf'); });
      gwf.forEach(n => n.setAttribute('data-gi-gf', '1'));
      gwi.forEach(n => n.setAttribute('data-gi-gi', '1')); gwc.forEach(n => n.setAttribute('data-gi-gc', '1'));
      const bd = new Set();
      root.querySelectorAll('*').forEach(n => {
        if (mark.has(n) || n.closest(OURS + ',.new-chat-window') || (riddle.length && inRiddle(n))) return;
        const r = n.getBoundingClientRect(); if (r.width < 150 && r.height < 150) return;
        if (r.width < 8 || r.height < 8) return;
        const cs = getComputedStyle(n); if (cs.display === 'none') return;
        const sides = ['Top', 'Right', 'Bottom', 'Left'].some(x => parseFloat(cs['border' + x + 'Width']) > 0 && cs['border' + x + 'Style'] !== 'none' && !/rgba?\(\s*0,\s*0,\s*0,\s*0\)|transparent/.test(cs['border' + x + 'Color']));
        if (sides || cs.borderImageSource !== 'none' || (cs.boxShadow !== 'none' && /inset/.test(cs.boxShadow)) || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0)) bd.add(n);
      });
      document.querySelectorAll('[data-gi-bd]').forEach(n => { if (!bd.has(n)) n.removeAttribute('data-gi-bd'); });
      bd.forEach(n => n.setAttribute('data-gi-bd', '1'));
      document.querySelectorAll('[data-gi-thin]').forEach(n => { if (!mark.has(n)) n.removeAttribute('data-gi-thin'); });
      mark.forEach(n => n.setAttribute('data-gi-thin', '1'));
    }
    function thinSync() {
      clearInterval(thinTimer); thinTimer = 0;
      if (gtEnabled && (cfg.hideThin || cfg.theme !== 'none')) { thinScan(); thinTimer = setInterval(() => { if (!document.hidden && !inBattle() && mutGate('thin', 8000)) thinScan(); }, 2500); }
      else document.querySelectorAll('[data-gi-thin],[data-gi-bd],[data-gi-gi],[data-gi-gc],[data-gi-gf]').forEach(n => { n.removeAttribute('data-gi-gf'); n.removeAttribute('data-gi-thin'); n.removeAttribute('data-gi-bd'); n.removeAttribute('data-gi-gw'); n.removeAttribute('data-gi-gi'); n.removeAttribute('data-gi-gc'); });
    }
    const chg = () => { save(); apply(); thinSync(); };

    document.head.append(el('style', { textContent: `
      @property --gi-fa{syntax:'<angle>';inherits:false;initial-value:0deg}
      @keyframes gi-fa-rot{to{--gi-fa:360deg}}
      @keyframes gi-fa-rotr{from{--gi-fa:360deg}to{--gi-fa:0deg}}
      @keyframes gi-fa-pulse{0%,100%{opacity:.45}50%{opacity:1}}
      @keyframes gi-fa-flick{0%{opacity:.85}20%{opacity:1}40%{opacity:.7}60%{opacity:.95}80%{opacity:.75}100%{opacity:.9}}
      @keyframes gi-fa-hue{to{filter:hue-rotate(360deg)}}
      @keyframes gi-fa-dash{from{stroke-dashoffset:calc(var(--s) * 1px)}to{stroke-dashoffset:calc((var(--s) - var(--P)) * 1px)}}
      .gi-gtf{position:fixed;z-index:99000;pointer-events:none;box-sizing:border-box;isolation:isolate;contain:layout style;--w:4px;--spd:1;--glow:.8;--c1:#fff;--c2:#4fc3f7;--c3:#1565c0}
      .gi-gtf.clip{overflow:hidden}
      .gi-gtf.freeze,.gi-gtf.freeze *{animation:none !important}
      .gi-gtf>i{position:absolute;display:block;inset:0;animation:gi-fa-rot calc(5s / var(--spd)) linear infinite}
      .gi-gtf .r{padding:var(--w);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
      .gi-gtf .g{inset:calc(var(--w) * -1);padding:calc(var(--w) * 2);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);filter:blur(calc(var(--w) * 1.6));opacity:var(--glow)}
      .gi-gtf .in{display:none}
      .gi-fa-sv{stroke:var(--c2);animation:gi-fa-dash calc(var(--P) / (110 * var(--spd)) * 1s) linear infinite}
      .gi-gtf.s-chase .gi-fa-sv{stroke:var(--c1);filter:drop-shadow(0 0 calc(var(--w) * 1.2) var(--c2))}
      .gi-gtf.s-chase .gi-fa-sv{animation-duration:calc(var(--P) / (60 * var(--spd)) * 1s)}
      .gi-gtf.s-comet .gi-fa-sv,.gi-gtf.s-twin .gi-fa-sv{stroke:var(--c1);stroke-linecap:round;filter:drop-shadow(0 0 calc(var(--w) * 1.5) var(--c2))}
      .gi-gtf.s-comet .gi-fa-sv:nth-child(1),.gi-gtf.s-comet .gi-fa-sv:nth-child(2),.gi-gtf.s-twin .gi-fa-sv:nth-child(6n+1),.gi-gtf.s-twin .gi-fa-sv:nth-child(6n+2){stroke:var(--c3)}.gi-gtf.s-comet .gi-fa-sv:nth-child(3),.gi-gtf.s-comet .gi-fa-sv:nth-child(4),.gi-gtf.s-twin .gi-fa-sv:nth-child(6n+3),.gi-gtf.s-twin .gi-fa-sv:nth-child(6n+4){stroke:var(--c2)}
      .gi-gtf.s-ring>i{background:conic-gradient(from var(--gi-fa),transparent 0,var(--c3) 12%,var(--c2) 24%,var(--c1) 30%,transparent 50%,var(--c3) 62%,var(--c2) 76%,var(--c1) 80%,transparent 100%)}
      .gi-gtf.s-pulse .r,.gi-gtf.s-pulse .g{background:var(--c2);animation:gi-fa-pulse calc(2.6s / var(--spd)) ease-in-out infinite}
      .gi-gtf.s-pulse .in{display:block;box-shadow:inset 0 0 calc(var(--w) * 7) var(--c2);opacity:.45;animation:gi-fa-pulse calc(2.6s / var(--spd)) ease-in-out infinite}
      .gi-gtf.s-fire .r,.gi-gtf.s-fire .g{background:conic-gradient(from var(--gi-fa),var(--c3),var(--c2) 14%,var(--c1) 24%,var(--c2) 36%,var(--c3) 50%,var(--c2) 64%,var(--c1) 76%,var(--c2) 88%,var(--c3));animation-duration:calc(3s / var(--spd))}
      .gi-gtf.s-fire .r{filter:url(#gi-gt-fire)}
      .gi-gtf.s-fire .g{filter:url(#gi-gt-fire) blur(calc(var(--w) * 1.8));animation:gi-fa-rot calc(3s / var(--spd)) linear infinite,gi-fa-flick .45s ease-in-out infinite}
      .gi-gtf.s-fire .in{display:block;box-shadow:inset 0 0 calc(var(--w) * 8) var(--c3);opacity:.7;animation:gi-fa-flick .5s ease-in-out infinite}
      .gi-gtf.s-rainbow>i{background:conic-gradient(from var(--gi-fa),#ff1744,#ffea00,#00e676,#00e5ff,#2979ff,#d500f9,#ff1744)}
      .gi-gtf.s-sweep .r,.gi-gtf.s-sweep .g{background:conic-gradient(from var(--gi-fa),transparent 0 78%,var(--c1) 93%,transparent 100%),linear-gradient(135deg,var(--c3),var(--c2) 50%,var(--c3))}
      .gi-gtf.s-sweep .g{animation:gi-fa-rot calc(5s / var(--spd)) linear infinite,gi-fa-pulse 3s ease-in-out infinite}
      .gi-gtf.s-corners .r,.gi-gtf.s-corners .g{padding:0;-webkit-mask:none;mask:none;animation:gi-fa-pulse calc(2.4s / var(--spd)) ease-in-out infinite;
        background:linear-gradient(var(--c1),var(--c1)) 0 0/min(46px,22%) var(--w) no-repeat,linear-gradient(var(--c1),var(--c1)) 0 0/var(--w) min(46px,22%) no-repeat,
        linear-gradient(var(--c1),var(--c1)) 100% 0/min(46px,22%) var(--w) no-repeat,linear-gradient(var(--c1),var(--c1)) 100% 0/var(--w) min(46px,22%) no-repeat,
        linear-gradient(var(--c1),var(--c1)) 0 100%/min(46px,22%) var(--w) no-repeat,linear-gradient(var(--c1),var(--c1)) 0 100%/var(--w) min(46px,22%) no-repeat,
        linear-gradient(var(--c1),var(--c1)) 100% 100%/min(46px,22%) var(--w) no-repeat,linear-gradient(var(--c1),var(--c1)) 100% 100%/var(--w) min(46px,22%) no-repeat}
      .gi-gtf.s-corners .g{inset:0;filter:blur(calc(var(--w) * 1.2))}
      .gi-gtf.s-corners .in{display:block;border:1px solid var(--c2);opacity:.55;animation:none}
      .gi-gtf.s-energy .r{filter:url(#gi-gt-elec);background:conic-gradient(from var(--gi-fa),transparent 0,var(--c1) 6%,transparent 14%,var(--c2) 30%,transparent 38%,var(--c1) 55%,transparent 63%,var(--c3) 80%,transparent 88%);animation:gi-fa-rot calc(2.2s / var(--spd)) linear infinite,gi-fa-flick .3s steps(2) infinite}
      .gi-gtf.s-energy .g{background:conic-gradient(from var(--gi-fa),transparent 0,var(--c2) 10%,transparent 22%,var(--c3) 45%,transparent 58%,var(--c2) 80%,transparent 92%);animation:gi-fa-rotr calc(3s / var(--spd)) linear infinite}
      .gi-gtf.s-aurora{animation:gi-fa-hue calc(14s / var(--spd)) linear infinite}
      .gi-gtf.s-aurora .r,.gi-gtf.s-aurora .g{background:conic-gradient(from var(--gi-fa),#00e5a0,#2979ff,#b388ff,#ff4081,#00e5a0);animation-duration:calc(9s / var(--spd))}
      .gi-gtf.s-aurora .in{display:block;box-shadow:inset 0 0 calc(var(--w) * 10) #2979ff;opacity:.35;animation:gi-fa-pulse 5s ease-in-out infinite}
      .gi-gtf.s-plasma{animation:gi-fa-hue calc(9s / var(--spd)) linear infinite}
      .gi-gtf.s-plasma .r{background:conic-gradient(from var(--gi-fa),var(--c1),var(--c3),var(--c2),var(--c3),var(--c1));animation-duration:calc(3s / var(--spd));filter:saturate(1.5)}
      .gi-gtf.s-plasma .g{background:conic-gradient(from var(--gi-fa),var(--c2),transparent 30%,var(--c1) 55%,transparent 80%,var(--c2));animation:gi-fa-rotr calc(4s / var(--spd)) linear infinite}
      .gi-gtf.s-plasma .in{display:block;box-shadow:inset 0 0 calc(var(--w) * 9) var(--c3);opacity:.6;animation:gi-fa-pulse 3s ease-in-out infinite}
      @property --gi-fb{syntax:'<angle>';inherits:false;initial-value:0deg}
      @keyframes gi-fb-rot{to{--gi-fb:360deg}}
      @keyframes gi-fa-beat{0%,100%{opacity:.5;transform:scale(1)}12%{opacity:1;transform:scale(1.012)}24%{opacity:.6;transform:scale(1)}36%{opacity:1;transform:scale(1.02)}55%{opacity:.5}}
      @keyframes gi-fa-glitch{0%,84%,100%{transform:translate(0,0)}86%{transform:translate(-4px,1px)}88%{transform:translate(4px,-1px)}90%{transform:translate(-2px,-3px)}93%{transform:translate(3px,2px)}96%{transform:translate(0,0)}}
      @keyframes gi-fa-neonoff{0%,19%,21%,23%,25%,54%,56%,100%{opacity:1}20%,24%,55%{opacity:.2}}
      .gi-gtf.s-vortex .r,.gi-gtf.s-vortex .g{background:conic-gradient(from var(--gi-fa),transparent 0,var(--c2) 15%,transparent 30%,transparent 50%,var(--c2) 65%,transparent 80%),conic-gradient(from var(--gi-fb),transparent 0,var(--c1) 10%,transparent 22%,transparent 55%,var(--c3) 70%,transparent 85%);animation:gi-fa-rot calc(5s / var(--spd)) linear infinite,gi-fb-rot calc(8s / var(--spd)) linear infinite reverse}
      .gi-gtf.s-glitch .r{background:var(--c1);animation:gi-fa-glitch calc(3s / var(--spd)) steps(1) infinite}
      .gi-gtf.s-glitch .g{background:var(--c2);animation:gi-fa-glitch calc(3s / var(--spd)) steps(1) infinite reverse}
      .gi-gtf.s-glitch .in{display:block;border:var(--w) solid var(--c3);opacity:.65;animation:gi-fa-glitch calc(3s / var(--spd)) steps(1) infinite;animation-delay:-.25s}
      .gi-gtf.s-flicker .r,.gi-gtf.s-flicker .g{background:var(--c2);animation:gi-fa-neonoff calc(4.5s / var(--spd)) linear infinite}
      .gi-gtf.s-flicker .in{display:block;box-shadow:inset 0 0 calc(var(--w) * 5) var(--c2);opacity:.4;animation:gi-fa-neonoff calc(4.5s / var(--spd)) linear infinite}
      .gi-gtf.s-heartbeat .r,.gi-gtf.s-heartbeat .g{background:var(--c2);animation:gi-fa-beat calc(1.6s / var(--spd)) ease-in-out infinite}
      .gi-gtf.s-heartbeat .in{display:block;box-shadow:inset 0 0 calc(var(--w) * 6) var(--c3);animation:gi-fa-beat calc(1.6s / var(--spd)) ease-in-out infinite}
      .gi-gtf.s-frost .r,.gi-gtf.s-frost .g{background:repeating-conic-gradient(from var(--gi-fb),rgba(255,255,255,.6) 0 2deg,transparent 2deg 9deg),conic-gradient(from var(--gi-fa),var(--c3),var(--c1) 8%,var(--c3) 16%,var(--c2) 30%,var(--c1) 40%,var(--c3) 52%,var(--c1) 66%,var(--c2) 80%,var(--c3) 92%,var(--c3));animation:gi-fa-rot calc(14s / var(--spd)) linear infinite,gi-fb-rot calc(6s / var(--spd)) linear infinite reverse}
      .gi-gtf.s-frost .in{display:block;box-shadow:inset 0 0 calc(var(--w) * 7) var(--c1);opacity:.28;animation:none}
      .gi-gtf.s-prism .r,.gi-gtf.s-prism .g{background:conic-gradient(from var(--gi-fb),transparent 0 84%,#fff 93%,transparent 100%),conic-gradient(from var(--gi-fa),#ff5252,#ffd740,#69f0ae,#40c4ff,#b388ff,#ff5252);animation:gi-fa-rot calc(9s / var(--spd)) linear infinite,gi-fb-rot calc(3s / var(--spd)) linear infinite}
      .gi-gtf.s-circuit .r{background:repeating-conic-gradient(from var(--gi-fa),var(--c1) 0 3deg,transparent 3deg 9deg);animation:gi-fa-rot calc(10s / var(--spd)) linear infinite}
      .gi-gtf.s-circuit .g{background:repeating-conic-gradient(from var(--gi-fb),var(--c2) 0 14deg,transparent 14deg 30deg);animation:gi-fb-rot calc(7s / var(--spd)) linear infinite reverse;filter:blur(calc(var(--w) * .6))}
      .gi-gtf.s-circuit .in{display:block;border:1px solid var(--c3);opacity:.8;animation:none}
      .gi-gtf.s-royal .r,.gi-gtf.s-royal .g{background:linear-gradient(135deg,var(--c1),var(--c2) 45%,var(--c3) 55%,var(--c2));animation:gi-fa-pulse calc(4s / var(--spd)) ease-in-out infinite}
      .gi-gtf.s-royal .r{animation:none}
      .gi-gtf.s-royal .in{display:block;inset:calc(var(--w) * 1.7);border:1px solid var(--c1);box-shadow:0 0 6px var(--c2),inset 0 0 6px var(--c2);animation:none}
    ` }));
    const TG = (...k) => { const o = { chat: false, right: false, grid: false, stats: false, game: false, top: false, bottom: false, map: false }; k.forEach(x => { o[x] = true; }); return o; };
    const PT0 = (...k) => { const o = {}; k.forEach(x => { o[x] = true; }); return o; };
    const PRESETS = [
      { n: 'Ognista forteca', d: 'Ogień, iskry i żar', theme: 'szkarlat', h: 2, s: 60, fst: 'fire', fpal: 'fire', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('sparks', 'embers', 'smoke'), fw: 6, fspd: 1.2, fglow: 0.9, fout: 6, fpd: 1 },
      { n: 'Lodowe królestwo', d: 'Szron, śnieg i gwiazdki', theme: 'lod', h: 205, s: 55, fst: 'frost', fpal: 'ice', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('snow', 'stars', 'orbit'), fw: 5, fspd: 0.9, fglow: 0.85, fout: 4, fpd: 1 },
      { n: 'Burza', d: 'Błyskawice i deszcz', theme: 'custom', h: 255, s: 35, fst: 'energy', fpal: 'storm', t: TG('game', 'map', 'bottom'), pt: PT0('lightning', 'rain'), fw: 4, fspd: 1.3, fglow: 0.9, fout: 8, fpd: 1.2 },
      { n: 'Magiczny las', d: 'Zorza, świetliki i liście', theme: 'las', h: 130, s: 45, fst: 'aurora', fpal: 'green', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('fireflies', 'leaves', 'magic'), fw: 5, fspd: 0.8, fglow: 0.9, fout: 4, fpd: 1 },
      { n: 'Królewski dwór', d: 'Złoto, runy i gwiazdki', theme: 'zloto', h: 42, s: 70, fst: 'sweep', fpal: 'gold', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('stars', 'runes'), fw: 5, fspd: 0.8, fglow: 0.7, fout: 2, fpd: 0.8 },
      { n: 'Neonowe miasto', d: 'Migający neon i spadające gwiazdy', theme: 'fiolet', h: 300, s: 60, fst: 'flicker', fpal: 'custom', fc1: '#ffb3f6', fc2: '#ff2bd6', fc3: '#5a00ff', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('meteors', 'stars'), fw: 4, fspd: 1, fglow: 1, fout: 4, fpd: 1 },
      { n: 'Smocza krew', d: 'Wir, żar i runy', theme: 'szkarlat', h: 355, s: 70, fst: 'vortex', fpal: 'blood', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('embers', 'sparks', 'runes'), fw: 5, fspd: 1, fglow: 0.9, fout: 5, fpd: 1 },
      { n: 'Toksyczny', d: 'Bicie serca, bąbelki i dym', theme: 'las', h: 105, s: 65, fst: 'heartbeat', fpal: 'green', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('bubbles', 'smoke'), fw: 5, fspd: 1, fglow: 1, fout: 4, fpd: 1 },
      { n: 'Tęczowa impreza', d: 'Pryzmat i konfetti', theme: 'roz', h: 330, s: 50, fst: 'prism', fpal: 'theme', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('confetti', 'stars'), fw: 5, fspd: 1.3, fglow: 0.9, fout: 5, fpd: 1 },
      { n: 'Cyber (obwody)', d: 'Obwody, glitch i iskry', theme: 'lod', h: 175, s: 70, fst: 'circuit', fpal: 'custom', fc1: '#b9fff0', fc2: '#00e5c0', fc3: '#006b5a', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('sparks', 'orbit'), fw: 4, fspd: 1.2, fglow: 0.8, fout: 3, fpd: 1 },
      { n: 'Pustynna burza', d: 'Piasek, żar i dym', theme: 'piasek', h: 38, s: 30, fst: 'sweep', fpal: 'gold', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('embers', 'smoke'), fw: 5, fspd: 0.9, fglow: 0.8, fout: 3, fpd: 1 },
      { n: 'Głębiny oceanu', d: 'Zorza i bąbelki', theme: 'morze', h: 190, s: 60, fst: 'aurora', fpal: 'ice', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('bubbles'), fw: 5, fspd: 0.8, fglow: 0.9, fout: 4, fpd: 1 },
      { n: 'Wampirzy zamek', d: 'Bicie serca, dym i runy', theme: 'bordo', h: 345, s: 55, fst: 'heartbeat', fpal: 'blood', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('smoke', 'runes'), fw: 5, fspd: 0.9, fglow: 0.9, fout: 4, fpd: 1 },
      { n: 'Złota godzina', d: 'Kometa i iskry', theme: 'pomarancz', h: 25, s: 75, fst: 'comet', fpal: 'gold', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('sparks'), fw: 5, fspd: 1, fglow: 0.9, fout: 4, fpd: 1 },
      { n: 'Zimowa noc', d: 'Śnieg i gwiazdy', theme: 'granat', h: 225, s: 60, fst: 'twin', fpal: 'ice', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('snow', 'stars'), fw: 4, fspd: 0.8, fglow: 0.85, fout: 3, fpd: 1 },
      { n: 'Mglisty cmentarz', d: 'Dym i deszcz, ciemny szary', theme: 'grafit', h: 215, s: 10, fst: 'pulse', fpal: 'storm', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('smoke', 'rain'), fw: 4, fspd: 0.7, fglow: 0.6, fout: 2, fpd: 1 },
      { n: 'Czarodziejska wieża', d: 'Narożniki, magia i orbity', theme: 'purpura', h: 290, s: 55, fst: 'corners', fpal: 'magic', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('magic', 'stars', 'orbit'), fw: 5, fspd: 1, fglow: 0.9, fout: 4, fpd: 1 },
      { n: 'Wiosenna łąka', d: 'Pościg światła, liście i świetliki', theme: 'limonka', h: 80, s: 60, fst: 'chase', fpal: 'green', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('leaves', 'fireflies'), fw: 5, fspd: 0.9, fglow: 0.8, fout: 3, fpd: 1 },
      { n: 'Piekielny rozbłysk', d: 'Ogień, żar i iskry', theme: 'pomarancz', h: 18, s: 80, fst: 'fire', fpal: 'fire', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('embers', 'sparks'), fw: 6, fspd: 1.3, fglow: 1, fout: 6, fpd: 1.1 },
      { n: 'Morska bryza', d: 'Fale światła i bąbelki', theme: 'turkus', h: 170, s: 55, fst: 'ring', fpal: 'ice', t: TG('game', 'bottom', 'chat', 'right'), pt: PT0('bubbles', 'orbit'), fw: 4, fspd: 0.9, fglow: 0.8, fout: 3, fpd: 1 },
      { n: 'Elegancki minimalizm', d: 'Jedna cienka ramka, bez cząsteczek', theme: 'mrok', h: 0, s: 0, fst: 'royal', fpal: 'theme', fsync: true, t: TG('game'), pt: {}, fw: 3, fspd: 0.8, fglow: 0.5, fout: 0, fpd: 1 },
      { n: 'Zgodny z motywem głównym', d: 'Ramka w kolorach motywu okien, bez zmian w grze', theme: 'none', fsync: true, fst: 'ring', fpal: 'theme', t: TG('game', 'bottom'), pt: {}, fw: 4, fspd: 1, fglow: 0.8, fout: 2, fpd: 1 },
      { n: 'Wyłącz wszystko', d: 'Oryginalny wygląd gry', theme: 'none', fst: 'none', t: TG(), pt: {} }
    ];
    function applyPreset(pr) {
      cfg.frame = true; cfg.panels = true; cfg.btns = true;
      if (!cfg.keepColors) {
        cfg.theme = pr.theme; if (pr.h !== undefined) { cfg.h = pr.h; cfg.s = pr.s; }
        cfg.fsync = !!pr.fsync; cfg.l = 1;
        cfg.fpal = pr.fpal || 'theme'; if (pr.fc1) { cfg.fc1 = pr.fc1; cfg.fc2 = pr.fc2; cfg.fc3 = pr.fc3; }
      }
      cfg.fst = pr.fst;
      cfg.fT = Object.assign({ addons: cfg.fT.addons, gwins: cfg.fT.gwins, other: cfg.fT.other }, pr.t); cfg.fpt = Object.assign({}, pr.pt);
      if (pr.fw && !cfg.keepTempo) { cfg.fw = pr.fw; cfg.fspd = pr.fspd; cfg.fglow = pr.fglow; cfg.fout = pr.fout; cfg.fpd = pr.fpd; }
      cfg.gAvoid = true; cfg.hideOrig = pr.fst !== 'none'; cfg.hideIn = pr.fst !== 'none'; cfg.hideThin = pr.fst !== 'none';
      chg(); render();
    }
    function render() {
      box.textContent = '';
      const pSel = isolate(el('select', {}));
      pSel.append(el('option', { value: '', textContent: '⭐ Gotowe zestawy – wybierz, aby zastosować…' }));
      PRESETS.forEach((pr, i) => pSel.append(el('option', { value: String(i), textContent: pr.n + ' – ' + pr.d })));
      pSel.addEventListener('change', () => { if (pSel.value !== '') applyPreset(PRESETS[Number(pSel.value)]); });
      const offNote = el('div', { style: 'color:#ffd54f;font-size:10px;margin:2px 0 6px;display:' + (gtEnabled ? 'none' : 'block') }, 'Dodatek jest wyłączony – włącz go przełącznikiem w menu, aby zobaczyć zmiany.');
    const info = el('div', { style: 'font-size:11px;color:#90a4ae;margin-bottom:6px' }, 'Przefarbowuje wygląd samej gry: ramki, tła czatu i ekwipunku, przyciski. Działa tylko u Ciebie. Włącz dodatek przełącznikiem w menu.');
    const sel = isolate(el('select', {}));
    sel.append(el('option', { value: 'none', textContent: 'Oryginalny wygląd gry (bez zmian)', selected: cfg.theme === 'none' }));
    PRE.forEach(([id, nm]) => sel.append(el('option', { value: id, textContent: nm, selected: cfg.theme === id })));
    sel.append(el('option', { value: 'custom', textContent: 'Własny kolor…', selected: cfg.theme === 'custom' }));
    const col = isolate(el('input', { type: 'color' })); col.style.cssText = 'width:44px;height:24px;padding:0;border:0;background:none;vertical-align:middle';
    const hex = (h, s) => { const a = s / 100 * .5; const f = n => { const k = (n + h / 30) % 12; const v = .5 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(v * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
    const hueOf = hx => { const r = parseInt(hx.slice(1, 3), 16) / 255, g = parseInt(hx.slice(3, 5), 16) / 255, b = parseInt(hx.slice(5, 7), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; } h = Math.round(h * 60); if (h < 0) h += 360; const l = (mx + mn) / 2, sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0; return [h, Math.round(sat * 100)]; };
    col.value = hex(cfg.h, cfg.s);
    const colRow = el('div', { style: 'margin:4px 0;display:none' }, 'Kolor: ', col);
    const slide = (label, min, max, step, key, fmt) => {
      const v = el('span', { style: 'float:right;color:#90a4ae' }, fmt(cfg[key]));
      const r = isolate(el('input', { type: 'range', min, max, step, value: cfg[key] })); r.style.width = '100%';
      r.addEventListener('input', () => { cfg[key] = Number(r.value); v.textContent = fmt(cfg[key]); chg(); });
      return { row: el('div', { style: 'margin:4px 0' }, el('div', {}, label, v), r), r, v };
    };
    const sS = slide('Siła koloru', 0, 90, 1, 's', x => x + '%');
    const sL = slide('Jasność', 0.6, 1.5, 0.05, 'l', x => Math.round(x * 100) + '%');
    if (cfg.winOp === undefined) cfg.winOp = 100; if (cfg.winGlow === undefined) cfg.winGlow = 0; if (cfg.winRad === undefined) cfg.winRad = 0;
    const sWO = slide('Przezroczystość okien gry (ekwipunek, minutnik, mapa…)', 40, 100, 5, 'winOp', x => x + '%');
    const sWG = slide('Poświata okien gry w kolorze motywu', 0, 24, 1, 'winGlow', x => x ? x + ' px' : 'brak');
    const sWR = slide('Zaokrąglenie rogów okien gry', 0, 16, 1, 'winRad', x => x ? x + ' px' : 'brak');
    const showCol = () => { colRow.style.display = cfg.theme === 'custom' ? '' : 'none'; };
    sel.addEventListener('change', () => {
      cfg.theme = sel.value;
      const pr = PRE.find(x => x[0] === cfg.theme);
      if (pr) { cfg.h = pr[2]; cfg.s = pr[3]; sS.r.value = cfg.s; sS.v.textContent = cfg.s + '%'; col.value = hex(cfg.h, cfg.s); }
      showCol(); chg();
    });
    col.addEventListener('input', () => { const [h, s2] = hueOf(col.value); cfg.h = h; cfg.s = Math.max(10, s2); sS.r.value = cfg.s; sS.v.textContent = cfg.s + '%'; chg(); });
    const chk = (label, key) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[key] })); c.addEventListener('change', () => { cfg[key] = c.checked; chg(); }); return el('label', { style: 'display:block;margin:2px 0;cursor:pointer' }, c, ' ' + label); };
    const addonChk = chk('Włącz motyw dla moich dodatków (tło, nagłówki, przyciski, ramki)', 'addonTheme');
    const otherChk = chk('Włącz motyw dla dodatków innych autorów (tło, ramki)', 'themeOther');
    const fsyncChk = chk('Kolory ramek i cząsteczek zgodne z motywem głównym (motyw okien dodatków)', 'fsync');
    showCol();
    const dinfo = el('div', { style: 'font-size:11px;color:#90a4ae;margin-bottom:6px' }, 'Zbiera nazwy paneli gry i ich tła (tylko odczyt). Przydatne, gdy jakiś panel nie zmienia koloru – wyślij wynik autorowi.');
    const out = isolate(el('textarea', { rows: 12, readOnly: true, placeholder: 'Wynik diagnostyki' })); out.style.fontSize = '10px';
    const btn = el('button', { textContent: 'Zbierz diagnostykę interfejsu' });
    const short = v => String(v || '').replace(/data:[^")]{0,40}[^")]*/g, m => m.slice(0, 40) + '…(' + m.length + ' zn.)').replace(/https?:\/\/[^/"]+/g, '').slice(0, 170);
    const sig = n => n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + String(n.className && n.className.baseVal === undefined ? n.className : '').split(/\s+/).filter(Boolean).slice(0, 4).map(c => '.' + c).join('');
    const btn2 = el('button', { textContent: 'Diagnostyka tooltipów i okien (5 s)', style: 'margin-left:6px' });
    btn2.addEventListener('click', () => {
      out.value = 'Najedź teraz na przedmiot (tooltip ma być widoczny) i trzymaj mysz. Wynik za 5 s…';
      setTimeout(() => {
        const chain = e => { const o = []; for (; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e), r = e.getBoundingClientRect(); o.push(sig(e) + ' ' + c.position + ' z' + c.zIndex + ' [' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ']'); } return o.join('\n  '); };
        const find = re => [...document.querySelectorAll('body *')].filter(e => !e.closest('.gi-float,#gi-panel,.gi-gtf') && e.children.length < 6 && re.test(e.textContent || '') && (e.textContent || '').length < 300).pop();
        const L = ['TOOLTIP (Wymagany poziom / Wartość / Typ):'];
        const t = find(/Wymagany poziom|Wartość:|Typ:/); L.push(t ? '  ' + chain(t) : '  brak – tooltip nie był widoczny');
        L.push('', 'MAPA (miniMapPlus):'); const m = find(/miniMapPlus/i); L.push(m ? '  ' + chain(m) : '  brak');
        L.push('', 'NASZE OKNA:'); document.querySelectorAll('.gi-float').forEach(n => { const c = getComputedStyle(n), r = n.getBoundingClientRect(); if (c.display !== 'none') L.push('  ' + sig(n) + ' z' + c.zIndex + ' [' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ']'); });
        L.push('', 'RAMKI:'); Object.keys(frs).forEach(k => { const o = frs[k]; if (o.node.style.display !== 'none') L.push('  ' + k + ' z' + (o.node.style.zIndex || '99000') + ' clip=' + String(o.clip || 'none').slice(0, 80)); });
        L.push('', 'DZIURY: tooltipy=' + tipHoles.length + ' okna=' + winHoles.length);
        out.value = L.join('\n');
      }, 5000);
    });
    btn.addEventListener('click', () => {
      const R = { when: new Date().toISOString(), viewport: [innerWidth, innerHeight] };
      const own = n => n.closest('.gi-float,#gi-panel,#gi-btn,#gi-ask,#gi-eqaura,#gi-flame');
      const all = [...document.querySelectorAll('body *')].filter(n => !own(n));
      const seen = new Map();
      all.forEach(n => {
        const r = n.getBoundingClientRect(); if (r.width < 24 || r.height < 14) return;
        const cs = getComputedStyle(n); if (cs.display === 'none' || (cs.visibility === 'hidden' && !n.hasAttribute('data-gi-thin'))) return;
        const bg = cs.backgroundImage, bi = cs.borderImageSource, hasBg = bg && bg !== 'none', hasBi = bi && bi !== 'none';
        const bcol = cs.backgroundColor !== 'rgba(0, 0, 0, 0)', bw = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none';
        if (!hasBg && !hasBi && !(bcol && r.width > 90 && r.height > 60) && !(bw && r.width > 90 && r.height > 60)) return;
        const key = sig(n) + '|' + short(bg) + '|' + short(bi);
        const rec = seen.get(key) || { sel: sig(n), parent: n.parentElement ? sig(n.parentElement) : '', count: 0, w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top), bgImage: hasBg ? short(bg) : null, bgSize: hasBg ? cs.backgroundSize : null, bgRepeat: hasBg ? cs.backgroundRepeat : null, bgColor: cs.backgroundColor, borderImage: hasBi ? short(bi) + ' slice=' + cs.borderImageSlice + ' width=' + cs.borderImageWidth : null, border: bw ? cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor : null, radius: cs.borderRadius, shadow: cs.boxShadow !== 'none' ? cs.boxShadow.slice(0, 80) : null };
        rec.count++; seen.set(key, rec);
      });
      R.thin = all.filter(n => { const r = n.getBoundingClientRect(); return (r.width > 0 && r.width <= 14 && r.height >= 80) || (r.height > 0 && r.height <= 14 && r.width >= 80); }).slice(0, 80).map(n => { const r = n.getBoundingClientRect(), cs = getComputedStyle(n); return { sel: sig(n), parent: n.parentElement ? sig(n.parentElement) : '', w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top), bgImage: cs.backgroundImage !== 'none' ? short(cs.backgroundImage) : null, bgColor: cs.backgroundColor, borderImage: cs.borderImageSource !== 'none' ? short(cs.borderImageSource) : null, vis: cs.visibility + '/' + cs.display }; });
      R.gameWindows = [...document.querySelectorAll('.border-window')].filter(w => w.offsetParent !== null).slice(0, 6).map(w => ({ sel: sig(w), z: getComputedStyle(w).zIndex, tree: [w, ...w.querySelectorAll('*')].slice(0, 60).map(n => { const r = n.getBoundingClientRect(), cs = getComputedStyle(n); return { sel: sig(n), w: Math.round(r.width), h: Math.round(r.height), bg: cs.backgroundImage !== 'none' ? short(cs.backgroundImage) : null, bgc: cs.backgroundColor, bi: cs.borderImageSource !== 'none' ? short(cs.borderImageSource) : null }; }) }));
      { const why = []; const found = otherWins(why); R.otherWindows = { found: found.map(n => n.tagName + '#' + n.id + '.' + String(n.className).slice(0, 60)), rejected: why.slice(0, 25), bodyChildren: [...document.body.children].slice(0, 40).map(n => { const cs = getComputedStyle(n), r = n.getBoundingClientRect(); return n.tagName + '#' + n.id + '.' + String(n.className && n.className.baseVal === undefined ? n.className : '').slice(0, 40) + ' ' + cs.position + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' @' + Math.round(r.left) + ',' + Math.round(r.top); }) }; }
      R.pseudo = ['.game-layer', '.left-column', '.right-column', '.interface-layer', '.main-column'].map(q => { const n = document.querySelector(q); if (!n) return { q, n: 0 }; return { q, ps: ['::before', '::after'].map(ps => { const cs = getComputedStyle(n, ps); return cs.content !== 'none' ? { ps, w: cs.width, h: cs.height, pos: cs.position, bg: short(cs.backgroundImage) + ' ' + cs.backgroundColor, border: cs.borderLeftWidth + ' ' + cs.borderLeftStyle + ' ' + cs.borderLeftColor } : null; }), border: getComputedStyle(n).borderRightWidth + ' ' + getComputedStyle(n).borderRightStyle + ' ' + getComputedStyle(n).borderRightColor + ' | L ' + getComputedStyle(n).borderLeftWidth + ' ' + getComputedStyle(n).borderLeftColor, shadow: getComputedStyle(n).boxShadow.slice(0, 80), outline: getComputedStyle(n).outlineStyle }; });
      R.elements = [...seen.values()].sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 120);
      R.topLevel = [...document.body.children].filter(n => !own(n)).slice(0, 25).map(n => ({ sel: sig(n), kids: n.children.length, w: Math.round(n.getBoundingClientRect().width), h: Math.round(n.getBoundingClientRect().height) }));
      R.known = ['.eq-slot', '.bags-navigation', '.tip-wrapper', '.elite-timer-wnd', '.relogger__char-group', '[class*="chat" i]', '[class*="inventory" i]', '[class*="panel" i]', '[class*="window" i]', '[class*="border" i]', '[class*="frame" i]'].map(q => { const l = [...document.querySelectorAll(q)].filter(n => !own(n)); return { q, n: l.length, sample: l.slice(0, 4).map(sig) }; });
      R.cssVars = (() => { const o = {}; try { const cs = getComputedStyle(document.documentElement); for (const k of cs) if (k.indexOf('--') === 0 && Object.keys(o).length < 30) o[k] = cs.getPropertyValue(k).slice(0, 60); } catch (e) {  } return o; })();
      out.value = JSON.stringify(R, null, 1);
      if (navigator.clipboard) navigator.clipboard.writeText(out.value).catch(() => {});
      btn.textContent = 'Gotowe – skopiowane do schowka (kliknij, aby powtórzyć)';
    });
    const fSel = isolate(el('select', {}));
    const og = (lab, arr) => { const g = el('optgroup', { label: lab }); arr.forEach(([v, l]) => g.append(el('option', { value: v, textContent: l, selected: cfg.fst === v }))); return g; };
    fSel.append(el('option', { value: 'none', textContent: 'Bez ramki (oryginał)', selected: cfg.fst === 'none' }),
      og('Animowane', [['plasma', 'Plazma (zmieniające się barwy)'], ['vortex', 'Wir (dwa obracające się promienie)'], ['glitch', 'Glitch (zakłócenia)'], ['flicker', 'Neon z migotaniem'], ['heartbeat', 'Bicie serca'], ['frost', 'Szron (kryształki lodu)'], ['prism', 'Pryzmat (tęcza z błyskiem)'], ['circuit', 'Obwody (kreskowane pierścienie)'], ['twin', 'Dwie komety'], ['ring', 'Obracający się promień'], ['pulse', 'Neon pulsujący'], ['fire', 'Ogień (falujący)'], ['energy', 'Energia (iskrzenie)'], ['chase', 'Biegnące światełka'], ['comet', 'Kometa dookoła'], ['sweep', 'Złoto z błyskiem'], ['royal', 'Królewska podwójna'], ['corners', 'Świecące rogi'], ['rainbow', 'Tęcza'], ['aurora', 'Zorza polarna']]),
      );
    fSel.addEventListener('change', () => { cfg.fst = fSel.value; chg(); });
    const fW = slide('Grubość ramki', 2, 20, 1, 'fw', x => x + ' px');
    const fSp = slide('Prędkość animacji', 0.3, 3, 0.1, 'fspd', x => x.toFixed(1) + '×');
    const fGl = slide('Blask', 0, 1, 0.05, 'fglow', x => Math.round(x * 100) + '%');
    const fOut = slide('Wysunięcie ramki całego okna poza grę', -20, 60, 1, 'fout', x => (x > 0 ? '+' : '') + x + ' px');
    const fGp = slide('Odstęp między ramkami paneli', 0, 14, 1, 'fgap', x => x + ' px');
    const fGf = slide('Zasięg wygaszania', 10, 90, 2, 'fgf', x => x + ' px');
    const gradChk = chk('Włącz gradient ramek (ramka łagodnie wygasa przy styku z inną ramką)', 'fgrad');
    const gCut = slide('Zapas wokół okrągłego paska życia', 0, 60, 1, 'gcut', x => x + ' px');
    const fPd = slide('Gęstość cząsteczek', 0.2, 3, 0.1, 'fpd', x => x.toFixed(1) + '×');
    const ptBox = checkTiles(PT.map(([k, l]) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg.fpt[k] })); c.addEventListener('change', () => { cfg.fpt[k] = c.checked; chg(); }); return [c, l, k]; }), fxTile, 3);
    const fCol = isolate(el('select', {}));
    [['theme', 'Z koloru interfejsu gry (zakładka Kolory)'], ['fire', 'Ogień'], ['ice', 'Lód'], ['storm', 'Burza'], ['magic', 'Magia'], ['gold', 'Złoto'], ['blood', 'Krew'], ['green', 'Toksyczna zieleń'], ['custom', 'Własne (3 kolory)…']].forEach(([v, l]) => fCol.append(el('option', { value: v, textContent: l, selected: cfg.fpal === v })));
    const cc = k => { const i = isolate(el('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(cfg[k]) ? cfg[k] : '#ffffff' })); i.style.cssText = 'width:40px;height:22px;padding:0;border:0;background:none;vertical-align:middle;margin-right:6px'; i.addEventListener('input', () => { cfg[k] = i.value; chg(); }); return i; };
    const ccRow = el('div', { style: 'margin:4px 0;display:none' }, 'Jasny ', cc('fc1'), 'główny ', cc('fc2'), 'ciemny ', cc('fc3'));
    const showCC = () => { ccRow.style.display = cfg.fpal === 'custom' ? '' : 'none'; }; showCC();
    fCol.addEventListener('change', () => { cfg.fpal = fCol.value; showCC(); chg(); });
    const palLock = () => { fCol.disabled = !!cfg.fsync; fCol.style.opacity = cfg.fsync ? .5 : 1; ccRow.style.opacity = cfg.fsync ? .4 : 1; ccRow.style.pointerEvents = cfg.fsync ? 'none' : ''; }; palLock();
    fsyncChk.querySelector('input').addEventListener('change', palLock);
    const tgt = (label, k) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg.fT[k] })); c.addEventListener('change', () => { cfg.fT[k] = c.checked; chg(); }); return el('label', { style: 'display:inline-block;margin:2px 10px 2px 0;cursor:pointer;white-space:nowrap' }, c, ' ' + label); };
    const urlIn2 = (key, ph) => { const i = isolate(el('input', { type: 'text', placeholder: ph, value: cfg[key] || '' })); i.style.cssText = 'width:100%;box-sizing:border-box;margin:2px 0'; i.addEventListener('change', () => { cfg[key] = i.value.trim(); chg(); }); return i; };
    const fSl = slide('Własna ramka: obszar rogów (slice)', 5, 120, 1, 'fSlice', x => x + ' px');
    const grid2 = 'display:grid;grid-template-columns:1fr 1fr;gap:0 8px;margin:4px 0';
    const note = t => el('div', { style: 'font-size:11px;color:#90a4ae;margin:4px 0' }, t);
    const tgtBox = el('div', { style: grid2 }, tgt('Cały ekran gry', 'game'), tgt('Mapa', 'map'), tgt('Dolny pasek', 'bottom'), tgt('Czat', 'chat'), tgt('Prawa kolumna', 'right'), tgt('Siatka torby', 'grid'), tgt('Statystyki', 'stats'), tgt('Okna dodatków (minutnik, dropy…)', 'addons'), tgt('Okno łupów', 'gwins'), tgt('Okna innych dodatków (Lootlog…)', 'other'));
    const setAllT = v => { Object.keys(cfg.fT).forEach(k => { cfg.fT[k] = v; }); tgtBox.querySelectorAll('input').forEach(i => { i.checked = v; }); chg(); updWarn(); };
    const mkBtn = (t, f) => { const b = el('button', { textContent: t }); b.style.cssText = 'margin:2px 4px 2px 0;padding:1px 8px;font-size:11px'; b.addEventListener('click', f); return b; };
    const hidList = el('div', { style: 'margin:4px 0' });
    const pickInfo = el('div', { style: 'font-size:11px;color:#90a4ae;margin:4px 0' });
    const pickIn = isolate(el('input', { type: 'text', placeholder: 'wybrany element (selektor CSS)' })); pickIn.style.cssText = 'width:100%;box-sizing:border-box;margin:2px 0;display:none';
    const pickFull = isolate(el('input', { type: 'checkbox' }));
    const pickFullL = el('label', { style: 'display:none;cursor:pointer;font-size:11px' }, pickFull, ' ukryj całkiem (razem z zawartością)');
    let picking = false, hl = null, pickNode = null, pickStack = [], pickIdx = 0;
    const selOf = n => {
      const part = x => (x.id && !/\d{3,}/.test(x.id) ? x.tagName.toLowerCase() + '#' + CSS.escape(x.id) : x.tagName.toLowerCase() + [...x.classList].filter(c => !/\d{3,}|^ui-|^gi-|hover|active|selected|focus|^is-/.test(c)).slice(0, 3).map(c => '.' + CSS.escape(c)).join(''));
      let cur = n, sel = part(n), parts = [sel];
      for (let d = 0; d < 3; d++) { let cnt = 0; try { cnt = document.querySelectorAll(sel).length; } catch (e) { break; } if (cnt <= 1 || !cur.parentElement || cur.parentElement === document.body) break; cur = cur.parentElement; parts.unshift(part(cur)); sel = parts.join(' > '); }
      return sel;
    };
    const showPick = () => {
      drawHl(pickNode);
      if (!pickNode) { pickIn.style.display = 'none'; pickFullL.style.display = 'none'; pickRow.style.display = 'none'; return; }
      pickIn.value = selOf(pickNode); pickIn.style.display = ''; pickFullL.style.display = 'block'; pickRow.style.display = '';
      let cnt = 0; try { cnt = document.querySelectorAll(pickIn.value).length; } catch (e) {  }
      const rr = pickNode.getBoundingClientRect(), big = rr.width * rr.height > innerWidth * innerHeight * 0.25;
      pickInfo.textContent = 'Warstwa ' + (pickIdx + 1) + ' z ' + pickStack.length + ' (▼ głębiej = element pod spodem). ' + (big ? '⚠ To duży element – ukrycie zdejmie całe jego tło. ' : '') + 'Pasuje do elementów: ' + cnt + (cnt > 8 ? ' (dużo – spróbuj „▼ Głębiej” lub „▲ Wyżej”)' : '') + '. „Ukryj” usuwa jego tło, obwódki i cienie.';
    };
    const drawHl = n => { if (!hl) { hl = el('div', { style: 'position:fixed;pointer-events:none;z-index:100005;outline:2px solid #ff4081;background:rgba(255,64,129,.18)' }); document.body.append(hl); } if (!n) { hl.style.display = 'none'; return; } const r = n.getBoundingClientRect(); hl.style.cssText += `;display:block;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; };
    const pickMove = e => { const n = document.elementFromPoint(e.clientX, e.clientY); drawHl(n && !n.closest('.gi-float,#gi-panel,#gi-btn,#gi-gtp,.gi-gtf') ? n : null); };
    const pickStop = keep => { picking = false; document.removeEventListener('mousemove', pickMove, true); document.removeEventListener('click', pickClick, true); document.removeEventListener('keydown', pickKey, true); if (hl && !keep) { hl.remove(); hl = null; } pickBtn.textContent = '🎯 Wskaż ramkę do ukrycia'; };
    function pickClick(e) { const st = document.elementsFromPoint(e.clientX, e.clientY).filter(n => !n.closest('.gi-float,#gi-panel,#gi-btn,#gi-gtp,.gi-gtf') && n !== document.documentElement && n !== document.body); if (!st.length) return; e.preventDefault(); e.stopPropagation(); pickStack = st; pickIdx = 0; pickNode = st[0]; pickStop(true); showPick(); }
    function pickKey(e) { if (e.key === 'Escape') { e.stopPropagation(); pickStop(); } }
    const pickBtn = mkBtn('🎯 Wskaż ramkę do ukrycia', () => { if (picking) { pickStop(); return; } picking = true; pickNode = null; showPick(); pickBtn.textContent = '🎯 Kliknij ramkę w grze… (Esc = anuluj)'; document.addEventListener('mousemove', pickMove, true); document.addEventListener('click', pickClick, true); document.addEventListener('keydown', pickKey, true); });
    const pickRow = el('div', { style: 'display:none' }, mkBtn('Ukryj', () => { const v = pickIn.value.trim(); if (!v || /[{},<>;]/.test(v)) return; cfg.hideSel = (cfg.hideSel || []).concat([{ s: v, f: pickFull.checked ? 1 : 0 }]).slice(-30); pickNode = null; showPick(); chg(); renderHid(); }), mkBtn('▼ Głębiej', () => { if (pickIdx < pickStack.length - 1) { pickIdx++; pickNode = pickStack[pickIdx]; showPick(); } }), mkBtn('▲ Wyżej', () => { if (pickIdx > 0) { pickIdx--; pickNode = pickStack[pickIdx]; showPick(); } }), mkBtn('Anuluj', () => { pickNode = null; showPick(); }));
    function renderHid() {
      hidList.textContent = '';
      (cfg.hideSel || []).forEach((h, i) => { const row = el('div', { style: 'display:flex;gap:4px;align-items:center;font-size:10px;margin:1px 0' }, el('span', { style: 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', title: h.s, textContent: (h.f ? '[całkiem] ' : '') + h.s })); const x = mkBtn('✕', () => { cfg.hideSel.splice(i, 1); chg(); renderHid(); }); x.style.padding = '0 6px'; row.append(x); hidList.append(row); });
      if ((cfg.hideSel || []).length) hidList.append(mkBtn('Przywróć wszystkie', () => { cfg.hideSel = []; chg(); renderHid(); }));
    }
    renderHid();
    const clearPt = () => { cfg.fpt = {}; ptBox.querySelectorAll('input').forEach(i => { i.checked = false; }); chg(); updWarn(); };
    const warn = el('div', { style: 'color:#ffd54f;font-size:11px;margin:4px 0;display:none' }, '⚠ Nic nie jest zaznaczone w „Gdzie rysować” – zaznacz miejsca poniżej, inaczej ramka i cząsteczki się nie pokażą.');
    function updWarn() {
      const used = (cfg.fst !== 'none' && (ANIM_FR.includes(cfg.fst) || STATIC_FR.includes(cfg.fst))) || Object.keys(cfg.fpt || {}).some(k => cfg.fpt[k]);
      warn.style.display = used && !Object.keys(cfg.fT).some(k => cfg.fT[k]) ? '' : 'none';
    }
    fSel.addEventListener('change', updWarn); tgtBox.addEventListener('change', updWarn); ptBox.addEventListener('change', updWarn);
    updWarn();
    const imgBox = el('div', {}, el('div', { style: 'font-size:11px;color:#90a4ae;margin:2px 0' }, 'Wklej linki do własnych obrazków (puste = oryginał). Muszą być dostępne publicznie.'),
      el('div', {}, 'Tło czatu'), urlIn2('bgChat', 'https://…/tlo-czatu.jpg'), el('div', {}, 'Tło prawej kolumny'), urlIn2('bgRight', 'https://…/tlo-prawej.jpg'));
    const h5 = t => el('div', { style: 'font-weight:bold;margin:8px 0 2px' }, t);
    const syncNote = cfg.sync ? [el('div', { style: 'color:#ffd54f;font-size:11px;margin:2px 0' }, 'Kolor interfejsu gry podąża teraz za motywem okien dodatków (ustawienie w menu głównym panelu).')] : [];
    const hideAllChk = (() => { const c = isolate(el('input', { type: 'checkbox', checked: !!(cfg.hideOrig && cfg.hideIn && cfg.hideThin) })); c.addEventListener('change', () => { cfg.hideOrig = c.checked; cfg.hideIn = c.checked; cfg.hideThin = c.checked; chg(); }); return el('label', { style: 'display:block;margin:2px 0;cursor:pointer' }, c, ' Ukryj oryginalne ramki gry (zewnętrzną, wewnętrzne i cienkie linie)'); })();
    const tabs = setTabs([
      ['Zestawy', [el('div', { style: 'font-size:11px;color:#90a4ae;margin:2px 0 4px' }, 'Jeden klik ustawia kolory, ramkę i efekty. Potem możesz poprawić szczegóły w pozostałych zakładkach.'), tileify(pSel, v => { if (v === '') return null; const pr = PRESETS[Number(v)]; const c = pr && PAL[pr.fpal]; return c ? `background:linear-gradient(135deg,${c[2]},${c[1]},${c[0]})` : 'background:#222'; }, 3), offNote, el('div', { style: 'font-weight:bold;margin-top:10px' }, 'Co ma zmieniać zestaw'), chk('Zachowaj moje tempo (prędkość, jasność, gęstość, grubość ramki) przy zmianie zestawu', 'keepTempo'), chk('Zestaw zmienia tylko efekty – zostaw kolory motywu bez zmian', 'keepColors')]],
      ['Kolory', [h5('Interfejs gry'), ...syncNote, tileify(sel, v => { if (v === 'none') return 'background:repeating-linear-gradient(45deg,#2a2a2a 0 6px,#1d1d1d 6px 12px)'; if (v === 'custom') return 'background:' + CONIC; const q = PRE.find(x => x[0] === v); return q ? `background:linear-gradient(135deg,hsl(${q[2]} ${Math.max(q[3], 8)}% 22%),hsl(${q[2]} ${Math.max(q[3], 8)}% 52%))` : null; }, 4), colRow, sS.row, sL.row, h5('Okna gry'), sWO.row, sWG.row, sWR.row, h5('Okna dodatków'), addonChk, otherChk]],
      ['Ramki', [warn, tileify(fSel, v => { const c = frColors()[1] || '#fff', an = ['plasma', 'rainbow', 'prism', 'aurora'].includes(v) ? ';animation:gitHue 6s linear infinite' : ['pulse', 'heartbeat', 'flicker', 'glitch', 'energy'].includes(v) ? ';animation:gitpulse 1.1s ease-in-out infinite alternate' : ''; return v === 'none' ? 'background:#15151c' : `background:#15151c;box-shadow:inset 0 0 0 2px ${c},0 0 7px ${c}${an}`; }, 3),
        el('div', { style: 'font-weight:bold;margin-top:6px' }, 'Gdzie rysować (dotyczy też efektów):'), tgtBox, el('div', {}, mkBtn('Zaznacz wszystko', () => setAllT(true)), mkBtn('Odznacz wszystko', () => setAllT(false))),
        el('div', { style: 'font-weight:bold;margin-top:6px' }, 'Kolor ramek i cząsteczek:'), tileify(fCol, v => PAL[v] ? `background:linear-gradient(135deg,${PAL[v][0]},${PAL[v][1]},${PAL[v][2]})` : (v === 'custom' ? 'background:' + CONIC : 'background:linear-gradient(135deg,#2a2a35,#6a6a80)'), 3), ccRow,
        el('div', { style: 'font-weight:bold;margin-top:6px' }, 'Gradient ramek'), gradChk, fGf.row,
        el('div', { style: 'font-weight:bold;margin-top:6px' }, 'Oryginalne ramki gry:'), hideAllChk,
        ]],
      ['Efekty', [ptBox, el('div', {}, mkBtn('Wyłącz wszystkie', clearPt))]],
      ['Tempo', [chk('Zatrzymaj animacje (efekty zostają, tylko się nie ruszają)', 'fstatic'), fSp.row, fGl.row, fPd.row, note('Prędkość dotyczy ramek i cząsteczek razem.')]],
      ['Więcej', [h5('Okno łupów'), chk('Wyróżniaj kolorem wybór „Chcę / Bardzo chcę / Nie chcę” w oknie łupów', 'lootState'), el('details', {}, el('summary', { textContent: 'Diagnostyka interfejsu (dla autora)' }), dinfo, btn, btn2, out)]]
    ]);
    box.append(tabs);
    }
    render();
    let lootTimer = 0;
    function lootScan() {
      const marked = new Set();
      if (cfg.lootState !== false) document.querySelectorAll('.border-window').forEach(w => {
        if (w.closest(OURS) || w.offsetParent === null) return;
        const labs = [...w.querySelectorAll('*')].filter(n => n.children.length === 0 && /^(nie |bardzo )?chc[eę]\.?$/i.test((n.textContent || '').trim()));
        if (!labs.length) return;
        let any = false, vy = false;
        labs.forEach(l => {
          const t = l.textContent.trim().toLowerCase(), st = /^nie/.test(t) ? 'no' : /^bardzo/.test(t) ? 'very' : 'yes';
          if (st !== 'no') any = true; if (st === 'very') vy = true;
          let col = l; for (let i = 0; i < 4 && col.parentElement && col.parentElement !== w; i++) { const par = col.parentElement; if (labs.filter(x => par.contains(x)).length > 1) break; if (par.getBoundingClientRect().width > w.getBoundingClientRect().width * 0.55) break; col = par; }
          col.setAttribute('data-gi-ls', st); marked.add(col);
        });
        w.setAttribute('data-gi-lw', vy ? 'very' : any ? 'yes' : 'no'); marked.add(w);
      });
      document.querySelectorAll('[data-gi-ls],[data-gi-lw]').forEach(n => { if (!marked.has(n)) { n.removeAttribute('data-gi-ls'); n.removeAttribute('data-gi-lw'); } });
    }
    lootTimer = setInterval(() => { if (!inBattle() && mutGate('loot', 1500)) lootScan(); }, 500);
    thinSync();
    root.settingsBox = box;
    root.getSync = () => !!cfg.sync;
    root.setSync = v => { cfg.sync = !!v; if (cfg.sync && cfg.theme === 'none') cfg.theme = 'custom'; chg(); render(); };
    root.apply = () => { apply(); thinSync(); };
    root.stop = apply;
    apply();
    return root;
  }

  const AURA_ON_KEY = 'gi_aura_on_v1', AURA_CFG_KEY = 'gi_aura_cfg_v1';
  let auraEnabled = (() => { try { return lsGet(AURA_ON_KEY) === '1'; } catch (e) { return false; } })();
  const AURA_COLORS = {
    fire: ['Ogień', '#ff6d00', '#ffb300', '#fff3b0'],
    blue: ['Niebieski ogień', '#1e6bff', '#4fc3f7', '#e8fbff'],
    green: ['Zielony', '#2e9d3a', '#7be06f', '#eaffd9'],
    violet: ['Fioletowy', '#7a35ff', '#c9a0ff', '#f5eaff'],
    gold: ['Złoty', '#c79100', '#ffd54f', '#fffbe0'],
    ice: ['Lód', '#0097a7', '#4dd0e1', '#e0f7fa'],
    blood: ['Krew', '#7f0000', '#e53935', '#ffcdd2'],
    rainbow: ['Tęcza (zmienia kolory)', '#ff3d00', '#ffd600', '#fffde7'],
    pink: ['Różowy', '#d81b60', '#ff80ab', '#fff0f5'],
    silver: ['Srebrny', '#78909c', '#cfd8dc', '#ffffff'],
    shadow: ['Cień', '#1a0033', '#6a1b9a', '#ce93d8'],
    lime: ['Toksyczna limonka', '#64dd17', '#c6ff00', '#f4ffcf'],
    sunset: ['Zachód słońca', '#d500f9', '#ff6d00', '#ffe082'],
    ocean: ['Ocean', '#01579b', '#00bcd4', '#e0ffff'],
    ember: ['Żar', '#3e0a00', '#bf360c', '#ff9e40']
  };
  const AURA_FX = [
    ['fire', 'Płomienie dookoła'], ['ring', 'Obracająca się ramka energii'], ['glow', 'Pulsująca poświata'],
    ['sparks', 'Iskry unoszące się'], ['lightning', 'Błyskawice'], ['chaser', 'Biegnące światełka'], ['stars', 'Migające gwiazdki'], ['mist', 'Mgiełka / dym']
  ];
  const AURA_PRESETS = {
    'Ogień': { fx: { fire: true, sparks: true, glow: true }, color: 'fire' },
    'Lód': { fx: { ring: true, stars: true, mist: true }, color: 'ice' },
    'Burza': { fx: { lightning: true, glow: true, mist: true }, color: 'violet' },
    'Magia': { fx: { chaser: true, stars: true, ring: true }, color: 'rainbow' },
    'Smocza krew': { fx: { fire: true, lightning: true, sparks: true }, color: 'blood' },
    'Mroźna zamieć': { fx: { ring: true, mist: true, stars: true, sparks: true }, color: 'silver' },
    'Cień': { fx: { mist: true, ring: true, chaser: true }, color: 'shadow' },
    'Piekielny żar': { fx: { fire: true, sparks: true, mist: true }, color: 'ember' },
    'Toksyna': { fx: { mist: true, sparks: true, glow: true, chaser: true }, color: 'lime' },
    'Gwiezdny pył': { fx: { stars: true, glow: true, chaser: true }, color: 'gold' },
    'Różowa magia': { fx: { stars: true, ring: true, glow: true, sparks: true }, color: 'pink' },
    'Zachód słońca': { fx: { glow: true, fire: true, stars: true }, color: 'sunset' },
    'Głębia': { fx: { ring: true, mist: true, glow: true }, color: 'ocean' },
    'Elektryczny': { fx: { lightning: true, chaser: true, ring: true, sparks: true }, color: 'blue' },
    'Święta poświata': { fx: { glow: true, stars: true, ring: true }, color: 'gold' },
    'Tęczowy szał': { fx: { ring: true, chaser: true, sparks: true, stars: true, glow: true }, color: 'rainbow' },
    'Subtelny blask': { fx: { glow: true }, color: 'silver' }
  };
  function buildAuraView() {
    const cfg = Object.assign({ fx: null, style: 'fire', color: 'fire', custom: '#ff3d71', int: 1, spd: 1, op: 1, pad: 10, sync: false }, readLS(AURA_CFG_KEY, {}));
    if (!cfg.fx || typeof cfg.fx !== 'object') cfg.fx = { [cfg.style || 'fire']: true };
    const save = () => { writeLS(AURA_CFG_KEY, cfg); built = ''; scan(); };
    document.head.append(el('style', { textContent: `
      @property --gi-a{syntax:'<angle>';inherits:false;initial-value:0deg}
      #gi-eqaura{position:fixed;z-index:99985;pointer-events:none;display:none}
      #gi-eqaura.gi-rb{animation:gi-eahue calc(var(--t)*12) linear infinite}
      @keyframes gi-eahue{to{filter:hue-rotate(360deg)}}
      #gi-eqaura canvas{position:absolute;pointer-events:none}
      #gi-eqaura .gi-ea-edge{position:absolute;left:0;top:0;transform-origin:0 0}
      #gi-eqaura .gi-ea-edge span{position:absolute;bottom:-4px;border-radius:50% 50% 30% 30% / 80% 80% 20% 20%;transform-origin:50% 100%;filter:blur(1px);
        background:radial-gradient(ellipse at 50% 100%,var(--c3) 0%,var(--c2) 28%,var(--c1) 58%,transparent 76%);animation:gi-eaflick var(--t) ease-in-out infinite alternate}
      @keyframes gi-eaflick{0%{transform:scale(.8,.55) skewX(-7deg);opacity:.65}45%{transform:scale(1.05,1) skewX(6deg);opacity:.95}100%{transform:scale(1.08,1.15) skewX(-4deg);opacity:1}}
      #gi-eqaura .gi-ea-ring{position:absolute;inset:0;border-radius:10px;padding:calc(3px*var(--sz));
        background:conic-gradient(from var(--gi-a),transparent,var(--c2) 22%,var(--c3) 30%,transparent 50%,var(--c1) 72%,var(--c2) 80%,transparent);
        -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;
        animation:gi-earot calc(var(--t)*5) linear infinite;filter:drop-shadow(0 0 calc(5px*var(--sz)) var(--c2))}
      @keyframes gi-earot{to{--gi-a:360deg}}
      #gi-eqaura .gi-ea-glow{position:absolute;inset:0;border-radius:10px;animation:gi-eapulse calc(var(--t)*3) ease-in-out infinite alternate}
      @keyframes gi-eapulse{from{box-shadow:0 0 calc(6px*var(--sz)) 1px var(--c1),inset 0 0 calc(8px*var(--sz)) 0 var(--c1);opacity:.65}to{box-shadow:0 0 calc(22px*var(--sz)) calc(5px*var(--sz)) var(--c2),inset 0 0 calc(16px*var(--sz)) 2px var(--c1);opacity:1}}
    ` }));
    const ov = el('div', { id: 'gi-eqaura' });
    const cv = el('canvas');
    const ctx = cv.getContext('2d');
    const rgbHex = h => /^#[0-9a-f]{6}$/i.test(h) ? h : '#ff6d00';
    const mix = (h, k) => { const n = parseInt(rgbHex(h).slice(1), 16); const f = c => Math.round(c + (255 - c) * k); return '#' + [f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); };
    const hslHex = (h, sat, l) => { sat /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = sat * Math.min(l, 1 - l), f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))); return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join(''); };
    const toHex = c => { c = String(c).trim(); if (/^#[0-9a-f]{6}$/i.test(c)) return c; const m = c.match(/hsl\(\s*([\d.]+)\s*,?\s*([\d.]+)%\s*,?\s*([\d.]+)%/i); return m ? hslHex(+m[1], +m[2], +m[3]) : '#ff6d00'; };
    const syncPal = () => {
      let on = false; try { on = lsGet(GT_ON_KEY) === '1'; } catch (e) {  }
      const sh = window.__giShared;
      if (on && sh && sh.frColors) { try { const [a, b, c] = sh.frColors().map(toHex); return [b, mix(b, .3), a]; } catch (e) {  } }
      const P = PALETTES[getTheme()] || { acc: '#c9b25a', h: '#f1e3a6', btnbd: '#d9c36a' };
      return [rgbHex(P.acc), mix(P.acc, .35), mix(P.h || P.acc, .85)];
    };
    const palette = () => cfg.sync ? syncPal() : cfg.color === 'custom' ? [rgbHex(cfg.custom), mix(cfg.custom, .35), mix(cfg.custom, .85)] : (AURA_COLORS[cfg.color] || AURA_COLORS.fire).slice(1);
    const M = 90;
    let built = '', W2 = 0, H2 = 0, pal = ['#ff6d00', '#ffb300', '#fff3b0'];
    let parts = [], bolts = [], stars = [], blobs = [], nextBolt = 0, last = 0, raf = 0;
    const rnd = (a, b) => a + Math.random() * (b - a);
    function per(t) {
      const L = 2 * (W2 + H2); let d = ((t % 1) + 1) % 1 * L;
      if (d < W2) return { x: M + d, y: M, nx: 0, ny: -1 };
      d -= W2; if (d < H2) return { x: M + W2, y: M + d, nx: 1, ny: 0 };
      d -= H2; if (d < W2) return { x: M + W2 - d, y: M + H2, nx: 0, ny: 1 };
      d -= W2; return { x: M, y: M + H2 - d, nx: -1, ny: 0 };
    }
    function hexA(h, a) { const n = parseInt(rgbHex(h).slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
    function frame(ts) {
      raf = 0;
      if (ov.style.display === 'none') return;
      raf = giRaf(frame);
      const dt = Math.min(0.06, (ts - last) / 1000 || 0.016); last = ts;
      const sp = cfg.spd, sz = cfg.int, fx = cfg.fx, L = 2 * (W2 + H2);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.globalCompositeOperation = 'lighter';
      if (fx.mist) {
        blobs.forEach(b => {
          b.t += dt * sp * 0.012 * b.v; const p = per(b.t); const r = 34 * sz * b.s;
          const g = ctx.createRadialGradient(p.x + p.nx * 8, p.y + p.ny * 8, 0, p.x + p.nx * 8, p.y + p.ny * 8, r);
          g.addColorStop(0, hexA(pal[0], .22)); g.addColorStop(1, hexA(pal[0], 0));
          ctx.fillStyle = g; ctx.fillRect(p.x - r - 10, p.y - r - 10, 2 * r + 20, 2 * r + 20);
        });
      }
      if (fx.sparks) {
        const n = (L / 26) * sz * sp * dt; let k = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
        while (k-- > 0 && parts.length < 400) { const p = per(Math.random()); const v = rnd(18, 55) * sp; parts.push({ x: p.x, y: p.y, vx: p.nx * v + rnd(-14, 14), vy: p.ny * v - rnd(5, 30), life: 0, max: rnd(.6, 1.5), r: rnd(1, 2.4) * sz, c: Math.random() < .5 ? pal[1] : pal[2] }); }
        parts = parts.filter(q => (q.life += dt) < q.max);
        parts.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= 14 * dt; const a = 1 - q.life / q.max; ctx.fillStyle = hexA(q.c, a); ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (0.6 + a * .6), 0, 6.283); ctx.fill(); });
      }
      if (fx.lightning) {
        nextBolt -= dt;
        if (nextBolt <= 0) {
          nextBolt = rnd(.25, .9) / sp;
          const t0 = Math.random(), len = rnd(.05, .2); const pts = []; const steps = Math.max(6, Math.round(len * L / 9));
          for (let i = 0; i <= steps; i++) { const p = per(t0 + len * i / steps); const j = (i === 0 || i === steps) ? 0 : rnd(-1, 1) * 9 * sz; pts.push([p.x + p.nx * (6 + j + 5 * sz), p.y + p.ny * (6 + j + 5 * sz)]); }
          bolts.push({ pts, life: 0, max: .22 });
          if (Math.random() < .5) { const p = per(Math.random()), br = []; let x = p.x, y = p.y; for (let i = 0; i < 6; i++) { br.push([x, y]); x += p.nx * rnd(6, 12) * sz + rnd(-8, 8); y += p.ny * rnd(6, 12) * sz + rnd(-8, 8); } bolts.push({ pts: br, life: 0, max: .18 }); }
        }
        bolts = bolts.filter(bt => (bt.life += dt) < bt.max);
        bolts.forEach(bt => {
          const a = 1 - bt.life / bt.max; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          [[6 * sz, pal[0], .35], [3 * sz, pal[1], .7], [1.3, pal[2], 1]].forEach(([wd, c, al]) => { ctx.strokeStyle = hexA(c, al * a); ctx.lineWidth = wd; ctx.beginPath(); bt.pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); });
        });
      }
      if (fx.chaser) {
        const cnt = Math.max(3, Math.round(L / 110)), head = (ts / 1000) * sp * 0.06;
        for (let i = 0; i < cnt; i++) {
          for (let s = 0; s < 14; s++) {
            const p = per(head + i / cnt - s * (7 / L)); const a = 1 - s / 14;
            ctx.fillStyle = hexA(s ? pal[1] : pal[2], a * .9); ctx.beginPath(); ctx.arc(p.x + p.nx * 4, p.y + p.ny * 4, (s ? 2.2 : 3.4) * sz * (.5 + a * .5), 0, 6.283); ctx.fill();
          }
        }
      }
      if (fx.stars) {
        stars.forEach(st => {
          st.ph += dt * sp * st.v; const a = Math.max(0, Math.sin(st.ph));
          if (st.ph > Math.PI) { st.ph = 0; const p = per(Math.random()), d = rnd(8, 60); st.x = p.x + p.nx * d; st.y = p.y + p.ny * d; st.s = rnd(3, 7) * sz; }
          const r = st.s * a; if (r < .5) return;
          ctx.fillStyle = hexA(pal[2], a); ctx.beginPath();
          ctx.moveTo(st.x, st.y - r); ctx.quadraticCurveTo(st.x, st.y, st.x + r, st.y); ctx.quadraticCurveTo(st.x, st.y, st.x, st.y + r); ctx.quadraticCurveTo(st.x, st.y, st.x - r, st.y); ctx.quadraticCurveTo(st.x, st.y, st.x, st.y - r); ctx.fill();
        });
      }
    }
    function build(w, h) {
      pal = palette(); const [c1, c2, c3] = pal; const fx = cfg.fx;
      const H = Math.round(18 * cfg.int + 8);
      const t = (0.8 / cfg.spd).toFixed(2);
      ov.style.cssText = `--c1:${c1};--c2:${c2};--c3:${c3};--t:${t}s;--sz:${cfg.int};opacity:${cfg.op};display:block`;
      ov.classList.toggle('gi-rb', cfg.color === 'rainbow' && !cfg.sync);
      ov.replaceChildren();
      W2 = w; H2 = h;
      if (fx.glow || (fx.ring && !fx.glow)) ov.append(el('div', { className: 'gi-ea-glow', style: fx.glow ? '' : 'opacity:.45' }));
      if (fx.ring) ov.append(el('div', { className: 'gi-ea-ring' }));
      if (fx.fire) {
        const edge = (len, tf) => {
          const e = el('div', { className: 'gi-ea-edge' });
          e.style.cssText = `width:${len}px;height:${H}px;transform:${tf}`;
          const n = Math.max(4, Math.round(len / 13));
          for (let i = 0; i < n; i++) {
            const sp = el('span'); const wd = 14 + Math.random() * 20;
            sp.style.cssText = `left:${(i / n) * 100 - 1 + Math.random() * 2}%;width:${wd}px;height:${H * (0.55 + Math.random() * 0.6)}px;animation-delay:${(-Math.random() * 0.9).toFixed(2)}s;animation-duration:${((0.5 + Math.random() * 0.5) / cfg.spd).toFixed(2)}s`;
            e.append(sp);
          }
          return e;
        };
        ov.append(edge(w, `translate(0,${-H}px)`), edge(w, `translate(0,${h + H}px) scaleY(-1)`), edge(h, `translate(${-H}px,${h}px) rotate(-90deg)`), edge(h, `translate(${w + H}px,0) rotate(90deg)`));
      }
      const need = fx.sparks || fx.lightning || fx.chaser || fx.stars || fx.mist;
      if (need) {
        cv.width = w + 2 * M; cv.height = h + 2 * M; cv.style.cssText = `left:${-M}px;top:${-M}px;width:${cv.width}px;height:${cv.height}px`;
        ov.append(cv);
        parts = []; bolts = [];
        stars = Array.from({ length: Math.round(10 + (w + h) / 40) }, () => ({ x: 0, y: 0, s: 0, ph: rnd(0, 6.28), v: rnd(1.2, 3) }));
        blobs = Array.from({ length: Math.max(5, Math.round((w + h) / 60)) }, () => ({ t: Math.random(), v: rnd(.6, 1.6), s: rnd(.7, 1.4) }));
      }
    }
    const isEquipped = (node, d) => {
      if (node.closest('.eq-slot')) return true;
      return !!(d && String(d.loc) === 's');
    };
    function equippedRects() {
      const vis = r => r.width >= 20 && r.width <= 90 && r.height >= 20 && r.height <= 90;
      let rs = [...document.querySelectorAll('.eq-slot')].filter(n => !n.closest('#gi-panel,.gi-float')).map(n => n.getBoundingClientRect()).filter(vis);
      if (!rs.length) {
        document.querySelectorAll('[class*="item-id-"]').forEach(node => {
          if (node.closest('#gi-panel,.gi-float,[class*="tip" i],[class*="loot" i]')) return;
          const id = idOf(node); if (!id || !isEquipped(node, itemData(id))) return;
          const r = node.getBoundingClientRect(); if (vis(r)) rs.push(r);
        });
      }
      const near = (a, b) => a.left <= b.right + 30 && b.left <= a.right + 30 && a.top <= b.bottom + 30 && b.top <= a.bottom + 30;
      const seen = new Array(rs.length).fill(false); let best = [];
      for (let i = 0; i < rs.length; i++) {
        if (seen[i]) continue;
        const grp = [], q = [i]; seen[i] = true;
        while (q.length) { const k = q.pop(); grp.push(rs[k]); for (let j = 0; j < rs.length; j++) if (!seen[j] && near(rs[k], rs[j])) { seen[j] = true; q.push(j); } }
        if (grp.length > best.length) best = grp;
      }
      return best;
    }
    function scan() {
      if (!auraEnabled) { ov.style.display = 'none'; return; }
      const rs = equippedRects();
      if (!rs.length) { ov.style.display = 'none'; return; }
      const pad = Math.max(0, Number(cfg.pad) || 0);
      const L = Math.min(...rs.map(r => r.left)) - pad, T = Math.min(...rs.map(r => r.top)) - pad;
      const R = Math.max(...rs.map(r => r.right)) + pad, B = Math.max(...rs.map(r => r.bottom)) + pad;
      const w = Math.round(R - L), h = Math.round(B - T);
      if (!ov.isConnected) document.body.append(ov);
      const key = [JSON.stringify(cfg.fx), cfg.color, cfg.custom, cfg.sync ? palette().join() : '', cfg.int, cfg.spd, Math.round(w / 8), Math.round(h / 8)].join('|');
      if (key !== built) { built = key; build(w, h); }
      ov.style.display = 'block'; ov.style.opacity = cfg.op;
      ov.style.left = Math.round(L) + 'px'; ov.style.top = Math.round(T) + 'px'; ov.style.width = w + 'px'; ov.style.height = h + 'px';
      {
        const hs = findGameTips().filter(q => q.r > L - 200 && q.l < R + 200 && q.b > T - 200 && q.t < B + 200);
        const B0 = 3000, v = hs.length ? 'path(evenodd, "M' + (-B0) + ' ' + (-B0) + 'H' + (w + B0) + 'V' + (h + B0) + 'H' + (-B0) + 'Z' + hs.map(q => { const a = q.l - L, b = q.t - T, c = q.r - L, d = q.b - T; return ' M' + a + ' ' + b + 'H' + c + 'V' + d + 'H' + a + 'Z'; }).join('') + '")' : 'none';
        if (ov.dataset.clip !== v) { ov.dataset.clip = v; ov.style.clipPath = v; }
      }
      if (!raf && ov.contains(cv)) raf = giRaf(frame);
    }
    setInterval(() => { try { if (!inBattle() && mutGate('aura', 1200)) scan(); } catch (err) { log('aura – błąd', err); } }, 250);
    const floatHoles = () => {
      const tips = findGameTips();
      document.querySelectorAll('.gi-float').forEach(f => {
        if (f.style.display === 'none') { if (f.style.clipPath) f.style.clipPath = ''; return; }
        const r = f.getBoundingClientRect(), hs = tips.filter(q => q.r > r.left && q.l < r.right && q.b > r.top && q.t < r.bottom);
        const B0 = 2000, v = hs.length ? 'path(evenodd, "M' + (-B0) + ' ' + (-B0) + 'H' + (r.width + B0) + 'V' + (r.height + B0) + 'H' + (-B0) + 'Z' + hs.map(q => { const a = q.l - r.left, b = q.t - r.top, c = q.r - r.left, d = q.b - r.top; return ' M' + a + ' ' + b + 'H' + c + 'V' + d + 'H' + a + 'Z'; }).join('') + '")' : '';
        if (f.dataset.hole !== v) { f.dataset.hole = v; f.style.clipPath = v; }
      });
    };
    setInterval(() => { try { if (!inBattle()) floatHoles(); } catch (e) {  } }, 400);
    let fhRaf = 0, fhT = 0; document.addEventListener('mousemove', () => { if (fhRaf || performance.now() - fhT < 90) return; fhRaf = giRaf(() => { fhRaf = 0; fhT = performance.now(); try { floatHoles(); } catch (e) {  } }); }, { passive: true, capture: true });
    let auraTipRaf = 0, auraTipT = 0; document.addEventListener('mousemove', () => { if (auraTipRaf || ov.style.display === 'none' || performance.now() - auraTipT < 120) return; auraTipRaf = giRaf(() => { auraTipRaf = 0; auraTipT = performance.now(); try { scan(); } catch (err) {  } }); }, { passive: true, capture: true });

    const fxBoxes = {};
    const mkFx = (k, label) => { const cb = el('input', { type: 'checkbox', checked: !!cfg.fx[k] }); fxBoxes[k] = cb; cb.addEventListener('change', () => { cfg.fx[k] = cb.checked; save(); }); return el('label', { style: 'display:block' }, cb, ' ' + label); };
    const colorSel = el('select');
    Object.keys(AURA_COLORS).forEach(k => colorSel.append(el('option', { value: k, textContent: AURA_COLORS[k][0], selected: cfg.color === k })));
    colorSel.append(el('option', { value: 'custom', textContent: 'Własny…', selected: cfg.color === 'custom' }));
    const customIn = el('input', { type: 'color', value: rgbHex(cfg.custom) });
    customIn.style.cssText = 'width:34px;height:20px;padding:0;vertical-align:middle';
    customIn.addEventListener('input', () => { cfg.custom = customIn.value; save(); });
    const syncCb = el('input', { type: 'checkbox', checked: !!cfg.sync });
    const syncRow = el('label', { style: 'display:block;margin:2px 0 6px;cursor:pointer' }, syncCb, ' Synchronizuj aurę z motywem (te same kolory co wybrane ramki motywu gry)');
    const syncLock = () => { colorSel.disabled = !!cfg.sync; colorSel.style.opacity = cfg.sync ? .5 : 1; };
    syncCb.addEventListener('change', () => { cfg.sync = syncCb.checked; syncLock(); save(); });
    const customRow = el('div', { style: 'margin:2px 0;display:' + (cfg.color === 'custom' ? '' : 'none') }, 'Własny kolor: ', customIn);
    colorSel.addEventListener('change', () => { cfg.color = colorSel.value; customRow.style.display = cfg.color === 'custom' ? '' : 'none'; save(); });
    const mkRange = (key, label, min, max, step, fmt) => {
      const val = el('span', { style: 'display:inline-block;min-width:38px;text-align:right;color:#aaa' });
      const r = el('input', { type: 'range', min, max, step, value: cfg[key] }); r.style.cssText = 'flex:1;min-width:90px;vertical-align:middle';
      const show = () => { val.textContent = fmt ? fmt(Number(r.value)) : r.value; };
      r.addEventListener('input', () => { cfg[key] = Number(r.value); show(); save(); });
      show();
      return el('div', { style: 'display:flex;align-items:center;gap:6px;margin:3px 0' }, el('span', { textContent: label, style: 'min-width:80px' }), r, val);
    };
    const presetBox = el('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;margin:4px 0' });
    Object.keys(AURA_PRESETS).forEach(name => {
      const b = el('button', { textContent: name });
      b.addEventListener('click', () => {
        const pr = AURA_PRESETS[name]; cfg.fx = Object.assign({}, pr.fx); cfg.color = pr.color; colorSel.value = pr.color; customRow.style.display = 'none';
        Object.keys(fxBoxes).forEach(k => { fxBoxes[k].checked = !!cfg.fx[k]; }); save();
      });
      presetBox.append(b);
    });
    const dbg = isolate(el('textarea', { rows: 6, readOnly: true, placeholder: 'Diagnostyka aury' })); dbg.style.fontSize = '10px';
    const dbgBtn = el('button', { textContent: 'Pokaż znalezione przedmioty' });
    dbgBtn.addEventListener('click', () => {
      const all = [...document.querySelectorAll('[class*="item-id-"]')].filter(n => !n.closest('#gi-panel,.gi-float')).slice(0, 80).map(n => { const id = idOf(n), d = itemData(id) || {}, r = n.getBoundingClientRect(); return { id, loc: d.loc, st: d.st, eq: isEquipped(n, d), w: Math.round(r.width), h: Math.round(r.height), cls: clsOf(n).slice(0, 50), parent: clsOf(n.parentElement || document.body).slice(0, 40) }; });
      const rs = equippedRects(); dbg.value = JSON.stringify({ polaEqSlot: document.querySelectorAll('.eq-slot').length, polaWGrupie: rs.length, obszar: rs.length ? [Math.round(Math.min(...rs.map(r => r.left))), Math.round(Math.min(...rs.map(r => r.top))), Math.round(Math.max(...rs.map(r => r.right))), Math.round(Math.max(...rs.map(r => r.bottom)))] : null, znalezionoZalozonych: all.filter(x => x.eq).length, przedmioty: all.slice(0, 30) }, null, 1); dbg.select();
      if (navigator.clipboard) navigator.clipboard.writeText(dbg.value).catch(() => {});
    });
    const root = el('div');
    root.settingsBox = setTabs([
      ['Efekty', [
        el('div', { textContent: 'Aura otacza cały obszar z założonymi przedmiotami (widoczna, gdy okno ekwipunku jest otwarte). Efekty można łączyć.', style: 'color:#888;margin-bottom:4px' }),
        el('div', { style: 'font-weight:bold' }, 'Gotowe zestawy'), presetBox,
        el('div', { style: 'font-weight:bold;margin-top:4px' }, 'Efekty'),
        checkTiles(AURA_FX.map(([k, l]) => [mkFx(k, l).querySelector('input'), l, k]), fxTile, 3)
      ]],
      ['Wygląd', [
        syncRow, el('div', {}, 'Kolor:'), tileify(colorSel, auraTile, 3), customRow,
        mkRange('int', 'Rozmiar', 0.3, 3.5, 0.1, v => '×' + v.toFixed(1)),
        mkRange('spd', 'Prędkość', 0.2, 4, 0.1, v => '×' + v.toFixed(1)),
        mkRange('op', 'Przezroczystość', 0.2, 1, 0.05, v => Math.round(v * 100) + '%'),
        mkRange('pad', 'Odstęp', 0, 60, 1, v => v + ' px')
      ]],
      ['Diagnostyka', [el('details', { open: true }, el('summary', { textContent: 'Znalezione pola i przedmioty' }), dbgBtn, dbg)]]
    ]);
    syncLock();
    root.test = () => { built = ''; scan(); };
    root.stop = () => { ov.style.display = 'none'; };
    return root;
  }

  const HA_ON_KEY = 'gi_haura_on_v1', HA_CFG_KEY = 'gi_haura_cfg_v1';
  let haEnabled = (() => { try { return lsGet(HA_ON_KEY) === '1'; } catch (e) { return false; } })();
  const HA_FX = [['glow', 'Poświata przy stopach'], ['ring', 'Pulsujący pierścień'], ['runes', 'Krąg runiczny (obracający się)'], ['waves', 'Fale rozchodzące się'], ['scan', 'Radar (obracający się promień)'], ['orbit', 'Orbity światełek'], ['flames', 'Płomienie dookoła'], ['sparks', 'Iskry'], ['frost', 'Lodowe kryształki'], ['lightning', 'Łuki błyskawic'], ['smoke', 'Dym / mgła'], ['bubbles', 'Bąbelki'], ['leaves', 'Wirujące liście'], ['stars', 'Unoszące się gwiazdki'], ['pillar', 'Słup światła'], ['spiral', 'Spirala energii']];
  const HA_PRESETS = {
    'Ognisty krąg': { fx: { flames: true, sparks: true, ring: true, glow: true }, color: 'fire' },
    'Lodowy': { fx: { frost: true, stars: true, ring: true, waves: true }, color: 'ice' },
    'Burza': { fx: { lightning: true, ring: true, glow: true, smoke: true }, color: 'violet' },
    'Magia': { fx: { runes: true, orbit: true, stars: true, glow: true }, color: 'rainbow' },
    'Natura': { fx: { leaves: true, orbit: true, glow: true }, color: 'green' },
    'Toksyczny': { fx: { bubbles: true, smoke: true, glow: true, ring: true }, color: 'green' },
    'Święty': { fx: { pillar: true, spiral: true, stars: true, glow: true }, color: 'gold' },
    'Technologia': { fx: { scan: true, ring: true, waves: true, orbit: true }, color: 'blue' },
    'Smocza krew': { fx: { flames: true, lightning: true, sparks: true, runes: true }, color: 'blood' },
    'Cień': { fx: { smoke: true, ring: true, orbit: true, waves: true }, color: 'shadow' },
    'Piekielny': { fx: { flames: true, smoke: true, sparks: true, runes: true, glow: true }, color: 'ember' },
    'Zamieć': { fx: { frost: true, smoke: true, stars: true, waves: true }, color: 'silver' },
    'Gwiezdny': { fx: { stars: true, orbit: true, spiral: true, glow: true }, color: 'gold' },
    'Różowy sen': { fx: { stars: true, bubbles: true, ring: true, glow: true }, color: 'pink' },
    'Zachód słońca': { fx: { glow: true, waves: true, flames: true, sparks: true }, color: 'sunset' },
    'Ocean': { fx: { waves: true, bubbles: true, ring: true, glow: true }, color: 'ocean' },
    'Trujący opar': { fx: { smoke: true, bubbles: true, sparks: true, ring: true }, color: 'lime' },
    'Błyskawica': { fx: { lightning: true, ring: true, scan: true, glow: true }, color: 'blue' },
    'Anielski': { fx: { pillar: true, spiral: true, orbit: true, stars: true }, color: 'silver' },
    'Wir energii': { fx: { spiral: true, orbit: true, runes: true, ring: true }, color: 'violet' },
    'Tęczowy portal': { fx: { runes: true, spiral: true, waves: true, orbit: true, stars: true }, color: 'rainbow' },
    'Leśny duch': { fx: { leaves: true, smoke: true, orbit: true, glow: true }, color: 'lime' },
    'Radar': { fx: { scan: true, waves: true }, color: 'green' },
    'Subtelny': { fx: { glow: true }, color: 'silver' }
  };
  const haHex = h => { h = String(h).trim(); return /^#[0-9a-f]{6}$/i.test(h) ? h : '#ff6d00'; };
  const haRgb = h => { const n = parseInt(haHex(h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const haMix = (h, k) => { const [r, g, b] = haRgb(h); const f = c => Math.round(c + (255 - c) * k); return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join(''); };
  const haHsl = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))); return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join(''); };
  const haToHex = c => { c = String(c).trim(); if (/^#[0-9a-f]{6}$/i.test(c)) return c; const m = c.match(/hsl\(\s*([\d.]+)\s*,?\s*([\d.]+)%\s*,?\s*([\d.]+)%/i); return m ? haHsl(+m[1], +m[2], +m[3]) : '#ff6d00'; };
  function buildHeroAuraView() {
    const cfg = Object.assign({ fx: { glow: true, ring: true, flames: true, sparks: true }, color: 'fire', custom: '#ff3d71', sync: false, size: 1, spd: 1, op: 1, dens: 1, ox: 0, oy: 0, pos: 'auto', hide: true }, readLS(HA_CFG_KEY, {}));
    const save = () => writeLS(HA_CFG_KEY, cfg);
    const cv = document.createElement('canvas'); cv.id = 'gi-haura'; cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:40;display:none';
    const ctx = cv.getContext('2d');
    const palette = hue => {
      if (cfg.sync) {
        let on = false; try { on = lsGet(GT_ON_KEY) === '1'; } catch (e) {  }
        const sh = window.__giShared;
        if (on && sh && sh.frColors) { try { const [a, b] = sh.frColors().map(haToHex); return [b, haMix(b, .35), a]; } catch (e) {  } }
      }
      if (cfg.color === 'custom') return [haHex(cfg.custom), haMix(cfg.custom, .4), haMix(cfg.custom, .85)];
      if (cfg.color === 'rainbow') return [haHsl(hue, 90, 55), haHsl(hue, 90, 72), haHsl(hue, 80, 92)];
      return (AURA_COLORS[cfg.color] || AURA_COLORS.fire).slice(1);
    };
    const spriteCache = {};
    const sprite = (c, a) => {
      const key = c + '|' + a; if (spriteCache[key]) return spriteCache[key];
      const s = document.createElement('canvas'); s.width = s.height = 48; const x = s.getContext('2d'), [r, g, b] = haRgb(c), gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
      gr.addColorStop(0, `rgba(${r},${g},${b},${a})`); gr.addColorStop(.4, `rgba(${r},${g},${b},${a * .5})`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
      x.fillStyle = gr; x.fillRect(0, 0, 48, 48); return (spriteCache[key] = s);
    };
    const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
    let P = [], bolts = [], raf = 0, last = 0, T = 0, boltT = 0, hue = 0, info = '';
    const PW = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
    let smooth = null, coverT = 0, covered = false;
    let capOn = false, capBox = null, cap = null, capT = 0, hookedHero = null, lastR = null;
    try {
      const CP = PW.CanvasRenderingContext2D && PW.CanvasRenderingContext2D.prototype;
      if (CP && !CP.drawImage.__giHA) {
        const od = CP.drawImage;
        const nd = function () {
          if (capOn && !capBox) {
            try {
              const a = arguments, n = a.length; let dx, dy, dw, dh;
              if (n >= 9) { dx = a[5]; dy = a[6]; dw = a[7]; dh = a[8]; } else if (n >= 5) { dx = a[1]; dy = a[2]; dw = a[3]; dh = a[4]; } else { dx = a[1]; dy = a[2]; dw = a[0].width || a[0].videoWidth || 0; dh = a[0].height || a[0].videoHeight || 0; }
              if (dh >= 16 && dw >= 8) { const t = this.getTransform ? this.getTransform() : { a: 1, c: 0, e: 0, b: 0, d: 1, f: 0 }; capBox = { x: t.a * (dx + dw / 2) + t.c * (dy + dh) + t.e, y: t.b * (dx + dw / 2) + t.d * (dy + dh) + t.f, cw: this.canvas ? this.canvas.width : 0 }; }
            } catch (e) {  }
          }
          return od.apply(this, arguments);
        };
        nd.__giHA = true; CP.drawImage = nd;
      }
    } catch (e) {  }
    function quickPos() {
      try {
        if (!haEnabled || cfg.pos !== 'auto' || !lastR || !cap || !(cap.cw > 0) || cv.style.display !== 'block' || !cv.width) return;
        const sc = lastR.width / cap.cw, x = lastR.left + cap.x * sc + cfg.ox, y = lastR.top + (cap.y - 4) * sc + cfg.oy;
        cv.style.left = Math.round(x - cv.width / 2) + 'px'; cv.style.top = Math.round(y - cv.height * .72) + 'px';
      } catch (e) {  }
    }
    function hookHero(h) {
      if (!h || hookedHero === h || typeof h.draw !== 'function' || h.draw.__giHA) return;
      const orig = h.draw;
      const wr = function () { capOn = true; capBox = null; try { return orig.apply(this, arguments); } finally { capOn = false; if (capBox) { cap = capBox; capT = performance.now(); quickPos(); } } };
      wr.__giHA = true; try { h.draw = wr; hookedHero = h; } catch (e) {  }
    }
    (window.__giShared = window.__giShared || {}).heroScreen = () => {
      if (!cap) return null; const g = document.querySelector('#GAME_CANVAS') || document.querySelector('.game-layer'); if (!g) return null;
      const r = g.getBoundingClientRect(), sc = r.width / (cap.cw || r.width); return { x: r.left + cap.x * sc, y: r.top + (cap.y - 34) * sc };
    };
    setInterval(() => { try { if (haEnabled || dmEnabled) hookHero(PW.Engine && PW.Engine.hero); } catch (e) {  } }, 700);
    function heroPos(dt) {
      const lay = document.querySelector('.game-layer'), gc = document.querySelector('#GAME_CANVAS') || (lay && lay.querySelector('canvas'));
      const box = (gc || lay); if (!box) return null;
      const r = box.getBoundingClientRect(); if (r.width < 50 || r.height < 50) return null;
      let x = r.left + r.width / 2, y = r.top + r.height / 2 + 6, how = 'środek';
      const E = PW.Engine, h = E && E.hero, m = E && E.map;
      if (cfg.pos === 'auto') hookHero(h);
      if (cfg.pos === 'auto' && cap && performance.now() - capT < 700 && cap.cw > 0) {
        const sc = r.width / (cap.cw || r.width);
        x = r.left + cap.x * sc; y = r.top + (cap.y - 4) * sc; how = 'rysowanie';
      } else if (cfg.pos === 'auto' && h && m) {
        const d = h.d || {}, md = m.d || {}, TS = 32;
        const gw = (gc && gc.width) || r.width, gh = (gc && gc.height) || r.height, sc = r.width / gw;
        const mx = Number(md.x || (m.size && m.size.x) || m.width), my = Number(md.y || (m.size && m.size.y) || m.height);
        let tx = Number(h.rx), ty = Number(h.ry);
        if (!(isFinite(tx) && isFinite(ty) && tx > 0 && ty > 0)) { tx = Number(d.x); ty = Number(d.y); }
        if (isFinite(tx) && isFinite(ty) && isFinite(mx) && isFinite(my) && mx >= 5 && my >= 5 && tx <= mx + 1 && ty <= my + 1) {
          const hx = tx * TS + TS / 2, hy = ty * TS + TS - 4, mw = mx * TS, mh = my * TS;
          const sx = mw <= gw ? (gw - mw) / 2 + hx : hx - Math.min(Math.max(hx - gw / 2, 0), mw - gw);
          const sy = mh <= gh ? (gh - mh) / 2 + hy : hy - Math.min(Math.max(hy - gh / 2, 0), mh - gh);
          x = r.left + sx * sc; y = r.top + sy * sc; how = 'mapa ' + mx + 'x' + my + ', postać ' + tx + ',' + ty;
        }
      }
      info = how + ' @' + Math.round(x) + ',' + Math.round(y);
      x += cfg.ox; y += cfg.oy;
      lastR = r;
      if (how === 'rysowanie' || !smooth || Math.abs(smooth.x - x) > 260 || Math.abs(smooth.y - y) > 260) smooth = { x, y }; else { const k = 1 - Math.exp(-14 * (dt || .016)); smooth.x += (x - smooth.x) * k; smooth.y += (y - smooth.y) * k; }
      return { x: smooth.x, y: smooth.y, r };
    }
    const E1 = (a, b, k) => a + (b - a) * k;
    function frame(ts) {
      raf = 0;
      if (!haEnabled) { cv.style.display = 'none'; return; }
      const dt = Math.min(.05, (ts - (last || ts)) / 1000) * cfg.spd; last = ts; T += dt; hue = (hue + dt * 60) % 360;
      const hp = heroPos(dt / Math.max(.05, cfg.spd));
      if (hp && ts - coverT > 150) {
        coverT = ts; const E = PW.Engine, bt = E && E.battle;
        let cov = !!(bt && (bt.show === true || bt.isBattle === true || bt.active === true || bt.battleStarted === true));
        if (!cov && cfg.hide !== false) { const t = document.elementFromPoint(hp.x, hp.y);
          if (t && t !== document.body && t !== document.documentElement && t.tagName !== 'CANVAS' && !t.closest('#GAME_CANVAS,.game-layer')) {
            let n = t;
            for (let i = 0; n && n !== document.body && i < 12; i++, n = n.parentElement) {
              const nm = n.id + ' ' + String(n.className && n.className.baseVal === undefined ? n.className : '');
              if (/tip|toast|cursor|context|menu|bubble|nick|label|hover|target|tooltip/i.test(nm)) break;
              if (n.matches('.border-window,.interface-element-window,.gi-float')) { cov = true; break; }
              const cs = getComputedStyle(n), rr = n.getBoundingClientRect();
              if (/fixed|absolute/.test(cs.position) && rr.width >= 150 && rr.height >= 90 && !n.querySelector('.game-layer')) { cov = true; break; }
            }
          }
        }
        covered = cov;
      }
      if (covered) { if (cv.style.display !== 'none') cv.style.display = 'none'; raf = giRaf(frame); return; }
      if (!hp || document.hidden || (cfg.hide && !document.querySelector('.game-layer'))) { cv.style.display = 'none'; raf = giRaf(frame); return; }
      const S = cfg.size, R = 44 * S, W = Math.ceil(R * 3.4), H = Math.ceil(R * 3.6);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const cx = W / 2, cy = H * .72;
      cv.style.left = Math.round(hp.x - cx) + 'px'; cv.style.top = Math.round(hp.y - cy) + 'px'; cv.style.display = 'block'; cv.style.opacity = cfg.op;
      if (cv.parentElement !== document.body) document.body.append(cv);
      const [c1, c2, c3] = palette(hue), fx = cfg.fx, RY = R * .4;
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      const rate = cfg.dens;
      const spawn = (type, perSec, mk) => { let n = perSec * rate * dt / cfg.spd; while (n > 0) { if (n >= 1 || Math.random() < n) { if (P.length < 900) P.push(Object.assign({ type, age: 0 }, mk())); } n -= 1; } };
      const onRing = (k = 1) => { const a = Math.random() * 6.283; return { x: cx + Math.cos(a) * R * k, y: cy + Math.sin(a) * RY * k }; };
      if (fx.flames) spawn('flame', 70, () => Object.assign(onRing(.9), { vy: -(40 + Math.random() * 50) * S, vx: 0, life: .7 + Math.random() * .5, sz: (6 + Math.random() * 7) * S, ph: Math.random() * 6.28 }));
      if (fx.sparks) spawn('spark', 18, () => Object.assign(onRing(.9), { vy: -(60 + Math.random() * 110) * S, vx: (Math.random() - .5) * 40 * S, life: .8 + Math.random() * .9, sz: 1.4 }));
      if (fx.frost) spawn('frost', 9, () => Object.assign(onRing(1), { vy: -(14 + Math.random() * 22) * S, vx: 0, life: 1.8 + Math.random() * 1.5, sz: (3 + Math.random() * 4) * S, ph: Math.random() * 6.28, rot: Math.random() * 6.28 }));
      if (fx.smoke) spawn('smoke', 8, () => Object.assign(onRing(.8), { vy: -(14 + Math.random() * 14) * S, vx: (Math.random() - .5) * 10, life: 2 + Math.random() * 1.4, sz: (14 + Math.random() * 12) * S, ph: Math.random() * 6.28 }));
      if (fx.bubbles) spawn('bubble', 7, () => Object.assign(onRing(.95), { vy: -(24 + Math.random() * 30) * S, vx: 0, life: 1.8 + Math.random() * 1.4, sz: (2.5 + Math.random() * 4) * S, ph: Math.random() * 6.28 }));
      if (fx.stars) spawn('star', 7, () => Object.assign(onRing(.9), { vy: -(20 + Math.random() * 30) * S, vx: 0, life: 1.6 + Math.random() * 1.4, sz: (3 + Math.random() * 4) * S, ph: Math.random() * 6.28 }));
      if (fx.leaves) spawn('leaf', 6, () => ({ x: cx + (Math.random() - .5) * R * 2.2, y: cy - R * 1.6 - Math.random() * R * .6, vy: (14 + Math.random() * 22) * S, vx: 0, life: 4 + Math.random() * 2, sz: (3.5 + Math.random() * 3) * S, ph: Math.random() * 6.28, rot: Math.random() * 6.28 }));
      if (fx.lightning) { boltT -= dt; if (boltT <= 0) { boltT = (.12 + Math.random() * .45) / Math.max(.4, rate); const a = Math.random() * 6.283, x0 = cx + Math.cos(a) * R * .9, y0 = cy + Math.sin(a) * RY * .9, pts = [[x0, y0]]; let x = x0, y = y0; const len = (60 + Math.random() * 90) * S; for (let d = 0; d < len; d += 9 * S) { x += (Math.random() - .5) * 15 * S; y -= 9 * S; pts.push([x, y]); } bolts.push({ pts, age: 0, life: .14 + Math.random() * .1 }); } }
      const mask = () => { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(cx - 15 * S, cy - 48 * S, 30 * S, 52 * S); ctx.clip('evenodd'); };
      const ground = f => { mask(); ctx.translate(cx, cy); ctx.scale(1, .4); f(); ctx.restore(); };
      if (fx.glow) { mask(); ctx.translate(cx, cy); ctx.scale(1, .4); const k = .75 + .25 * Math.sin(T * 2.4), gr = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.35 * k); const [r, g, b] = haRgb(c1); gr.addColorStop(0, `rgba(${r},${g},${b},.6)`); gr.addColorStop(.6, `rgba(${r},${g},${b},.25)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, R * 1.35, 0, 6.283); ctx.fill(); ctx.restore(); }
      if (fx.ring) ground(() => { const k = 1 + .05 * Math.sin(T * 3); ctx.shadowColor = c1; ctx.shadowBlur = 12 * S; ctx.strokeStyle = c2; ctx.globalAlpha = .9; ctx.lineWidth = 3 * S; ctx.beginPath(); ctx.arc(0, 0, R * k, 0, 6.283); ctx.stroke(); ctx.strokeStyle = c3; ctx.lineWidth = 1.2 * S; ctx.beginPath(); ctx.arc(0, 0, R * k * .93, 0, 6.283); ctx.stroke(); });
      if (fx.waves) ground(() => { for (let i = 0; i < 3; i++) { const k = ((T * .55 + i / 3) % 1); ctx.strokeStyle = c2; ctx.globalAlpha = (1 - k) * .8; ctx.lineWidth = (3 - k * 2) * S; ctx.beginPath(); ctx.arc(0, 0, R * (.25 + k * 1.1), 0, 6.283); ctx.stroke(); } });
      if (fx.runes) ground(() => {
        ctx.strokeStyle = c2; ctx.fillStyle = c3; ctx.shadowColor = c1; ctx.shadowBlur = 8 * S; ctx.globalAlpha = .85;
        ctx.lineWidth = 2 * S; ctx.beginPath(); ctx.arc(0, 0, R * 1.05, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1.1 * S; ctx.beginPath(); ctx.arc(0, 0, R * .78, 0, 6.283); ctx.stroke();
        ctx.save(); ctx.rotate(T * .45); ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 2 * Math.PI * 2 / 5 - Math.PI / 2; const px = Math.cos(a) * R * .78, py = Math.sin(a) * R * .78; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); ctx.stroke(); ctx.restore();
        ctx.font = (13 * S) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let i = 0; i < 12; i++) { const a = T * -.35 + i * Math.PI / 6; ctx.save(); ctx.translate(Math.cos(a) * R * .92, Math.sin(a) * R * .92); ctx.rotate(a + Math.PI / 2); ctx.fillText(RUNES[i % RUNES.length], 0, 0); ctx.restore(); }
      });
      if (fx.scan) ground(() => { const a = T * 1.8; if (ctx.createConicGradient) { const gr = ctx.createConicGradient(a, 0, 0), [r, g, b] = haRgb(c2); gr.addColorStop(0, `rgba(${r},${g},${b},.0)`); gr.addColorStop(.72, `rgba(${r},${g},${b},0)`); gr.addColorStop(1, `rgba(${r},${g},${b},.75)`); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, R * 1.05, 0, 6.283); ctx.fill(); } ctx.strokeStyle = c3; ctx.globalAlpha = .8; ctx.lineWidth = 1.5 * S; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 1.05, 0, 6.283); ctx.stroke(); for (let i = 0; i < 24; i++) { const t = i * Math.PI / 12; ctx.beginPath(); ctx.moveTo(Math.cos(t) * R * 1.05, Math.sin(t) * R * 1.05); ctx.lineTo(Math.cos(t) * R * 1.15, Math.sin(t) * R * 1.15); ctx.stroke(); } });
      if (fx.pillar) { const k = .55 + .45 * Math.sin(T * 2); ctx.globalAlpha = .5 * k; ctx.drawImage(sprite(c2, 1), cx - R * .7, cy - R * 2.7, R * 1.4, R * 2.9); ctx.globalAlpha = .55 * k; ctx.drawImage(sprite(c3, 1), cx - R * .28, cy - R * 2.5, R * .56, R * 2.6); }
      if (fx.orbit) for (let i = 0; i < 5; i++) { const a = T * 1.6 + i * 1.2566, ex = cx + Math.cos(a) * R * 1.1, ey = cy - 10 * S - 20 * S * (1 + Math.sin(T * 1.3 + i)) + Math.sin(a) * RY * 1.1, sz = (3.2 + 1.6 * Math.sin(a)) * S, sp = sprite(i % 2 ? c1 : c2, 1); ctx.globalAlpha = .6 + .4 * Math.sin(a); ctx.drawImage(sp, ex - sz * 2, ey - sz * 2, sz * 4, sz * 4); for (let t = 1; t < 5; t++) { const a2 = a - t * .12; ctx.globalAlpha = (.5 - t * .1) * (.6 + .4 * Math.sin(a2)); ctx.drawImage(sp, cx + Math.cos(a2) * R * 1.1 - sz, cy - 10 * S - 20 * S * (1 + Math.sin(T * 1.3 + i)) + Math.sin(a2) * RY * 1.1 - sz, sz * 2, sz * 2); } }
      if (fx.spiral) for (let i = 0; i < 28; i++) { const t = i / 28, h = ((T * .35 + t) % 1), a = T * 3 + t * 12, rr = R * .7 * (1 - h * .5), sz = (5 - 3 * h) * S; ctx.globalAlpha = Math.sin(Math.PI * h); ctx.drawImage(sprite(i % 2 ? c2 : c3, 1), cx + Math.cos(a) * rr - sz * 1.5, cy - h * R * 2.4 + Math.sin(a) * rr * .4 - sz * 1.5, sz * 3, sz * 3); }
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.age += dt; const k = p.age / p.life;
        if (k >= 1) { P[i] = P[P.length - 1]; P.pop(); continue; }
        p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
        if (p.type === 'flame') { p.x += Math.sin(p.age * 7 + p.ph) * 14 * dt; const sz = p.sz * (1 - k * .65), col = k < .3 ? c3 : k < .65 ? c2 : c1; ctx.globalAlpha = Math.pow(1 - k, 1.1) * .55; ctx.drawImage(sprite(col, 1), p.x - sz, p.y - sz * 1.9, sz * 2, sz * 3.4); }
        else if (p.type === 'spark') { p.vy += 90 * dt; ctx.globalAlpha = 1 - k; ctx.strokeStyle = k < .4 ? c3 : c2; ctx.lineWidth = p.sz * S; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); ctx.stroke(); }
        else if (p.type === 'frost') { p.x += Math.sin(p.age * 2 + p.ph) * 10 * dt; const a = Math.sin(Math.PI * k) * (.6 + .4 * Math.sin(p.age * 8 + p.ph)); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.age); ctx.globalAlpha = a; ctx.fillStyle = c3; ctx.strokeStyle = c2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -p.sz * 1.4); ctx.lineTo(p.sz * .8, 0); ctx.lineTo(0, p.sz * 1.4); ctx.lineTo(-p.sz * .8, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
        else if (p.type === 'smoke') { const sz = p.sz * (.6 + k * 1.2); ctx.globalAlpha = Math.sin(Math.PI * k) * .22; ctx.drawImage(sprite(c1, 1), p.x - sz, p.y - sz, sz * 2, sz * 2); }
        else if (p.type === 'bubble') { p.x += Math.sin(p.age * 3 + p.ph) * 10 * dt; ctx.globalAlpha = Math.sin(Math.PI * k) * .8; ctx.strokeStyle = c2; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p.x, p.y, p.sz, 0, 6.283); ctx.stroke(); ctx.fillStyle = c3; ctx.globalAlpha *= .8; ctx.beginPath(); ctx.arc(p.x - p.sz * .3, p.y - p.sz * .3, p.sz * .25, 0, 6.283); ctx.fill(); }
        else if (p.type === 'star') { const a = Math.sin(Math.PI * k) * (.5 + .5 * Math.sin(p.age * 9 + p.ph)); ctx.globalAlpha = a; ctx.strokeStyle = c3; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(p.x - p.sz, p.y); ctx.lineTo(p.x + p.sz, p.y); ctx.moveTo(p.x, p.y - p.sz); ctx.lineTo(p.x, p.y + p.sz); ctx.stroke(); ctx.drawImage(sprite(c2, 1), p.x - p.sz, p.y - p.sz, p.sz * 2, p.sz * 2); }
        else if (p.type === 'leaf') { p.x += Math.sin(p.age * 1.7 + p.ph) * 26 * dt; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.age * 2); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.sin(Math.PI * k) * .9; ctx.fillStyle = i % 2 ? c1 : c2; ctx.beginPath(); ctx.ellipse(0, 0, p.sz * 1.6, p.sz * .8, 0, 0, 6.283); ctx.fill(); ctx.restore(); ctx.globalCompositeOperation = 'lighter'; }
      }
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i]; b.age += dt; if (b.age >= b.life) { bolts.splice(i, 1); continue; }
        const a = (1 - b.age / b.life) * (.6 + .4 * Math.random());
        [[7, .18, c1], [3, .55, c2], [1.3, 1, c3]].forEach(([w, al, col]) => { ctx.globalAlpha = a * al; ctx.strokeStyle = col; ctx.lineWidth = w * S; ctx.beginPath(); b.pts.forEach((q, j) => j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); });
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.globalCompositeOperation = 'source-over';
      raf = giRaf(frame);
    }
    const start = () => { if (!raf) { last = 0; raf = giRaf(frame); } };
    setInterval(() => { try { if (haEnabled) start(); else if (cv.style.display !== 'none') cv.style.display = 'none'; } catch (e) { log('aura postaci – błąd', e); } }, 500);
    const fxBoxes = {};
    const mkFx = (k, label) => { const cb = isolate(el('input', { type: 'checkbox', checked: !!cfg.fx[k] })); fxBoxes[k] = cb; cb.addEventListener('change', () => { cfg.fx[k] = cb.checked; save(); }); return el('label', { style: 'display:block;cursor:pointer' }, cb, ' ' + label); };
    const colorSel = isolate(el('select', {}));
    Object.keys(AURA_COLORS).forEach(k => colorSel.append(el('option', { value: k, textContent: AURA_COLORS[k][0], selected: cfg.color === k })));
    colorSel.append(el('option', { value: 'custom', textContent: 'Własny…', selected: cfg.color === 'custom' }));
    const customIn = isolate(el('input', { type: 'color', value: haHex(cfg.custom) })); customIn.addEventListener('input', () => { cfg.custom = customIn.value; save(); });
    const customRow = el('div', { style: 'margin:3px 0;display:' + (cfg.color === 'custom' ? '' : 'none') }, 'Własny kolor: ', customIn);
    colorSel.addEventListener('change', () => { cfg.color = colorSel.value; customRow.style.display = cfg.color === 'custom' ? '' : 'none'; save(); });
    const syncCb = isolate(el('input', { type: 'checkbox', checked: !!cfg.sync }));
    const syncLock = () => { colorSel.disabled = !!cfg.sync; colorSel.style.opacity = cfg.sync ? .5 : 1; };
    syncCb.addEventListener('change', () => { cfg.sync = syncCb.checked; syncLock(); save(); }); syncLock();
    const mkRange = (key, label, min, max, step, fmt) => {
      const val = el('span', { style: 'display:inline-block;min-width:44px;text-align:right;color:#aaa' });
      const r = isolate(el('input', { type: 'range', min, max, step, value: cfg[key] })); r.style.cssText = 'flex:1;min-width:90px';
      const show = () => { val.textContent = fmt ? fmt(Number(r.value)) : r.value; };
      r.addEventListener('input', () => { cfg[key] = Number(r.value); show(); save(); }); show();
      return el('div', { style: 'display:flex;align-items:center;gap:6px;margin:3px 0' }, el('span', { textContent: label, style: 'min-width:92px' }), r, val);
    };
    const presetBox = el('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;margin:4px 0' });
    Object.keys(HA_PRESETS).forEach(name => {
      const b = el('button', { textContent: name });
      b.addEventListener('click', () => { const pr = HA_PRESETS[name]; cfg.fx = Object.assign({}, pr.fx); if (!cfg.sync) { cfg.color = pr.color; colorSel.value = pr.color; customRow.style.display = 'none'; } Object.keys(fxBoxes).forEach(k => { fxBoxes[k].checked = !!cfg.fx[k]; }); save(); });
      presetBox.append(b);
    });
    const posSel = isolate(el('select', {}));
    [['auto', 'Automatycznie (podąża za postacią)'], ['center', 'Środek mapy']].forEach(([v, l]) => posSel.append(el('option', { value: v, textContent: l, selected: cfg.pos === v })));
    posSel.addEventListener('change', () => { cfg.pos = posSel.value; save(); });
    const dbg = isolate(el('textarea', { rows: 6, readOnly: true })); dbg.style.cssText = 'width:100%;box-sizing:border-box;font-size:10px';
    const dbgBtn = el('button', { textContent: 'Pokaż dane o pozycji postaci' });
    dbgBtn.addEventListener('click', () => { const E = PW.Engine, h = E && E.hero, m = E && E.map, gc = document.querySelector('#GAME_CANVAS'); dbg.value = JSON.stringify({ pozycja: info, rysowanie: cap ? { x: Math.round(cap.x), y: Math.round(cap.y), wiek: Math.round(performance.now() - capT) } : null, hookNaPostaci: !!hookedHero, mapD: m && m.d ? { x: m.d.x, y: m.d.y, keys: Object.keys(m.d).slice(0, 25) } : null, heroKeys: h ? Object.keys(h).filter(k => /^(x|y|rx|ry|px|py|offset|d)$/i.test(k)) : null, rx: h && h.rx, ry: h && h.ry, dx: h && h.d && h.d.x, dy: h && h.d && h.d.y, offset: m && (m.offset || m.cameraOffset), mapKeys: m ? Object.keys(m).filter(k => /off|size|scale|zoom/i.test(k)) : null, canvas: gc ? [gc.width, gc.height, Math.round(gc.getBoundingClientRect().width)] : null }, null, 1); });
    const root = el('div');
    root.settingsBox = setTabs([
      ['Efekty', [el('div', { style: 'font-weight:bold' }, 'Gotowe zestawy'), presetBox, el('div', { style: 'font-weight:bold;margin-top:6px' }, 'Warstwy (łącz dowolnie)'), checkTiles(HA_FX.map(([k, l]) => [mkFx(k, l).querySelector('input'), l, k]), fxTile, 3)]],
      ['Wygląd', [
        el('label', { style: 'display:block;cursor:pointer;margin:2px 0 6px' }, syncCb, ' Synchronizuj z motywem (te same kolory co ramki motywu gry)'),
        el('div', {}, 'Kolor:'), tileify(colorSel, auraTile, 3), customRow,
        mkRange('size', 'Rozmiar', .4, 3, .05, v => '×' + v.toFixed(2)), mkRange('spd', 'Prędkość', .2, 3, .05, v => '×' + v.toFixed(2)), mkRange('dens', 'Ilość cząsteczek', .2, 3, .1, v => '×' + v.toFixed(1)), mkRange('op', 'Przezroczystość', .2, 1, .05, v => Math.round(v * 100) + '%')
      ]],
      ['Pozycja', [el('div', {}, 'Pozycja aury: ', posSel), mkRange('ox', 'Przesuń w prawo', -80, 80, 1, v => v + ' px'), mkRange('oy', 'Przesuń w dół', -80, 80, 1, v => v + ' px'), el('div', { style: 'color:#90a4ae;font-size:11px;margin:6px 0' }, 'Jeśli aura nie trafia w postać, ustaw suwakami albo wybierz „Środek mapy” (postać zwykle jest w środku ekranu). Przy diagnostyce wyślij mi dane z przycisku poniżej.'), dbgBtn, dbg]]
    ]);
    root.test = () => start();
    root.stop = () => { cv.style.display = 'none'; };
    return root;
  }

  const BG_ON_KEY = 'gi_bg_on_v1', BG_CFG_KEY = 'gi_bg_cfg_v1', BG_IMG_KEY = 'gi_bg_img_v1';
  try { lsDel(BG_IMG_KEY); } catch (e) {  }
  let bgEnabled = (() => { try { return lsGet(BG_ON_KEY) === '1'; } catch (e) { return false; } })();

  // --- sceny tła: warstwy SVG (sylwetki) + gradienty ---
  const bgSvg = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'>${body}</svg>`)}")`;
  const bgRidge = (ys, fill, extra) => { const w = 800, h = 200, st = w / (ys.length - 1); return bgSvg(w, h, `<path d='M0,${h} ` + ys.map((y, i) => `L${Math.round(i * st)},${y}`).join(' ') + ` L${w},${h} Z' fill='${fill}'/>` + (extra || '')); };
  const bgPines = (fill, n) => { let d = ''; for (let i = 0; i < n; i++) { const x = i * (800 / n) + ((i * 37) % 17), hh = 70 + (i * 53) % 90, wd = 26 + (i * 29) % 22; d += `<path d='M${x},200 L${x + wd / 2},${200 - hh} L${x + wd},200 Z M${x + 3},${200 - hh * .45} L${x + wd / 2},${200 - hh * 1.1} L${x + wd - 3},${200 - hh * .45} Z' fill='${fill}'/>`; } return bgSvg(800, 200, d); };
  const bgCity = (fill, win, n) => { let d = ''; for (let i = 0; i < n; i++) { const x = i * (800 / n), wd = 800 / n - 3, hh = 50 + (i * 71) % 120; d += `<rect x='${x}' y='${200 - hh}' width='${wd}' height='${hh}' fill='${fill}'/>`; if (win) for (let r = 0; r < hh / 14 - 1; r++) for (let c = 0; c < Math.floor(wd / 9); c++) if ((i * 7 + r * 13 + c * 5) % 5 < 2) d += `<rect x='${x + 3 + c * 9}' y='${200 - hh + 6 + r * 14}' width='4' height='6' fill='${win}'/>`; } return bgSvg(800, 200, d); };
  const bgCastle = fill => bgSvg(800, 200, `<path fill='${fill}' d='M0,200 L0,170 L120,170 L120,130 L135,130 L135,110 L150,110 L150,130 L165,130 L165,170 L300,170 L300,100 L310,100 L310,80 L320,60 L330,80 L330,100 L340,100 L340,170 L380,170 L380,120 L395,120 L395,90 L410,50 L425,90 L425,120 L440,120 L440,170 L560,170 L560,140 L575,140 L575,115 L590,115 L590,140 L605,140 L605,170 L800,170 L800,200 Z'/>`);
  const bgGrid = c => bgSvg(800, 300, `<g stroke='${c}' stroke-width='2' fill='none'>` + [-1200, -800, -500, -250, -100, 0, 100, 250, 500, 800, 1200].map(x => `<line x1='${400 + x * 0.08}' y1='0' x2='${400 + x}' y2='300'/>`).join('') + [8, 24, 50, 90, 150, 235, 300].map(y => `<line x1='0' y1='${y}' x2='800' y2='${y}'/>`).join('') + `</g>`);
  const bgCrystals = (a, b) => bgSvg(800, 200, [[40, 90], [120, 140], [210, 70], [330, 120], [450, 80], [560, 150], [680, 100], [760, 130]].map(([x, hh], i) => `<path d='M${x},200 L${x + 14},${200 - hh} L${x + 30},200 Z' fill='${i % 2 ? a : b}' opacity='.85'/>`).join(''));
  const bgCracks = c => bgSvg(800, 400, `<g stroke='${c}' stroke-width='3' fill='none' stroke-linecap='round'><path d='M0,60 L90,110 L150,90 L260,170 L330,150 L470,250 L560,230 L700,330 L800,320'/><path d='M150,90 L180,10'/><path d='M260,170 L240,260 L300,360'/><path d='M470,250 L430,340'/><path d='M560,230 L620,120 L760,80'/><path d='M700,330 L740,400'/></g>`);
  const bgWaves = (c1, c2) => bgSvg(800, 200, `<path d='M0,80 Q100,40 200,80 T400,80 T600,80 T800,80 V200 H0Z' fill='${c1}' opacity='.55'/><path d='M0,110 Q100,70 200,110 T400,110 T600,110 T800,110 V200 H0Z' fill='${c2}' opacity='.8'/>`);
  const bgSc = (name, layers, base, ex) => {
    const L = layers.slice(); L.push({ img: base, size: '100% 100%', pos: '0 0', rep: 'repeat' });
    return [name, L.map(l => l.img).join(','), L.map(l => l.size || '100% 40%').join(','), Object.assign({ pos: L.map(l => l.pos || 'left bottom').join(','), rep: L.map(l => l.rep || 'no-repeat').join(',') }, ex || {})];
  };
  const bgStyle = pr => `background:${pr[1]};` + (pr[2] ? `background-size:${pr[2]};` : '') + (pr[3] && pr[3].pos ? `background-position:${pr[3].pos};` : '') + (pr[3] && pr[3].rep ? `background-repeat:${pr[3].rep};` : '');
  const moon = (x, y, r) => `radial-gradient(circle at ${x}% ${y}%,#fffbe8 0,#fffbe8 ${r}%,#fffbe855 ${r + 0.8}%,#fffbe811 ${r + 5}%,transparent ${r + 14}%)`;
  const BG_PRESETS = [
    ['Noc', 'linear-gradient(160deg,#0b1026,#1b2a5a 55%,#3b1d5a)'],
    ['Północ', 'linear-gradient(180deg,#020410,#0a1a3a)'],
    ['Las', 'linear-gradient(160deg,#071a10,#14452a 60%,#2d5a1d)'],
    ['Mech', 'linear-gradient(135deg,#0f2b14,#3a5a1e)'],
    ['Ogień', 'radial-gradient(circle at 50% 100%,#ff6a1a,#7a1608 45%,#1a0505)'],
    ['Żar', 'linear-gradient(180deg,#1a0505,#7a1608 70%,#ff6a1a)'],
    ['Lód', 'linear-gradient(170deg,#0a2540,#2a7ab0 55%,#cfeeff)'],
    ['Głębia', 'linear-gradient(180deg,#012a4a,#013a63 50%,#001d33)'],
    ['Fiolet', 'radial-gradient(circle at 30% 20%,#5b2a9a,#1a0a33 65%,#05020d)'],
    ['Zachód', 'linear-gradient(180deg,#1a0f3a,#7a2a6a 45%,#ff8a3a)'],
    ['Świt', 'linear-gradient(180deg,#2b1055,#7597de 70%,#ffd9a0)'],
    ['Wiśnia', 'linear-gradient(135deg,#2a0a1a,#8a1c4a)'],
    ['Złoto', 'linear-gradient(135deg,#1a1405,#6b5210 60%,#d4a72c)'],
    ['Miedź', 'linear-gradient(160deg,#1c0e08,#7a3b1c 60%,#c8793a)'],
    ['Pustynia', 'linear-gradient(180deg,#3a2410,#b9803a 60%,#f0d08a)'],
    ['Bagno', 'linear-gradient(160deg,#10200f,#2c3a1a 55%,#4a4020)'],
    ['Mgła', 'linear-gradient(180deg,#202830,#586470)'],
    ['Burza', 'linear-gradient(180deg,#0e1218,#2a3442 60%,#46566a)'],
    ['Krew', 'radial-gradient(circle at 50% 0%,#6b0a0a,#1a0303 70%)'],
    ['Smok', 'linear-gradient(135deg,#150505,#4a0f0f 40%,#2a1a05)'],
    ['Morze', 'linear-gradient(180deg,#0b3a4a,#128099 60%,#7fd8e6)'],
    ['Neon', 'linear-gradient(135deg,#12002b,#5a0a8a 50%,#00c8ff)'],
    ['Cukierek', 'linear-gradient(135deg,#ff9ac8,#9a8cff 60%,#6fd8ff)'],
    ['Węgiel', 'linear-gradient(180deg,#16161a,#050507)'],
    ['Gwiazdy', 'radial-gradient(1.5px 1.5px at 20px 30px,#fff,transparent 60%),radial-gradient(1px 1px at 90px 70px,#cde,transparent 60%),radial-gradient(1.5px 1.5px at 150px 120px,#fff,transparent 60%),linear-gradient(#05050f,#0d1030)', '180px 160px,180px 160px,180px 160px,100% 100%'],
    ['Kratka', 'linear-gradient(#ffffff10 1px,transparent 1px),linear-gradient(90deg,#ffffff10 1px,transparent 1px),linear-gradient(#0c1220,#0c1220)', '32px 32px,32px 32px,100% 100%'],
    ['Paski', 'repeating-linear-gradient(45deg,#14101c 0 18px,#1c1628 18px 36px)'],
    ['Kropki', 'radial-gradient(#ffffff18 1.5px,transparent 2px),linear-gradient(#10141c,#10141c)', '22px 22px,100% 100%'],
    bgSc('Góry o zmierzchu', [{ img: bgRidge([90, 60, 100, 40, 90, 50, 110, 70, 100], '#3a2a5a'), size: '100% 45%' }, { img: bgRidge([120, 90, 130, 80, 140, 100, 150, 110, 130], '#1b1030'), size: '100% 32%' }], 'linear-gradient(180deg,#1a1040,#8a3f78 55%,#ffb27a)'),
    bgSc('Zimowe góry', [{ img: bgRidge([70, 30, 80, 20, 70, 35, 90, 45, 75], '#dcebf8'), size: '100% 50%' }, { img: bgRidge([110, 80, 120, 90, 125, 95, 130, 100, 115], '#8fb0cf'), size: '100% 34%' }], 'linear-gradient(180deg,#0b1a33,#2d5585 70%,#7fa9d6)', { fx: 'snow', fxC: '#ffffff' }),
    bgSc('Las nocą', [{ img: bgPines('#02080a', 30), size: '100% 38%' }], 'linear-gradient(180deg,#02060c,#0b2a3a 80%,#14423f)', { fx: 'fireflies', fxC: '#d4ff6a' }),
    bgSc('Księżycowy las', [{ img: bgPines('#04100c', 22), size: '100% 42%' }, { img: moon(78, 22, 4), size: '100% 100%', pos: '0 0', rep: 'no-repeat' }], 'linear-gradient(180deg,#050b1d,#0f2447 75%,#1f4a5a)', { fx: 'stars', fxC: '#ffffff' }),
    bgSc('Miasto nocą', [{ img: bgCity('#0a0a18', '#ffd86a', 28), size: '100% 45%' }], 'linear-gradient(180deg,#0a0626,#2a1a60 70%,#7a3a8a)', { fx: 'stars', fxC: '#ffffff' }),
    bgSc('Deszczowe miasto', [{ img: bgCity('#0a0d12', '#7fb8ff', 22), size: '100% 50%' }], 'linear-gradient(180deg,#0c1015,#1e2832 80%,#2f3d4c)', { fx: 'rain', fxC: '#9cc7ff' }),
    bgSc('Zamek w nocy', [{ img: bgCastle('#05060d'), size: '100% 38%' }, { img: moon(20, 24, 3.5), size: '100% 100%', pos: '0 0', rep: 'no-repeat' }], 'linear-gradient(180deg,#04051a,#141a4a 80%,#3a2a6a)', { fx: 'stars', fxC: '#ffffff' }),
    bgSc('Wydmy', [{ img: bgRidge([80, 60, 90, 70, 100, 80, 95, 85, 90], '#c98a3d'), size: '100% 36%' }, { img: bgRidge([130, 110, 140, 120, 135, 115, 140, 125, 135], '#8f5a22'), size: '100% 26%' }], 'linear-gradient(180deg,#e0864a,#f2b266 55%,#ffe3a8)'),
    bgSc('Wulkan', [{ img: bgRidge([180, 150, 110, 60, 30, 20, 40, 90, 140, 170, 190], '#120505'), size: '100% 70%' }, { img: 'radial-gradient(ellipse 22% 14% at 50% 66%,#ffb347aa,#ff5a1a55 50%,transparent)', size: '100% 100%', pos: '0 0' }], 'linear-gradient(180deg,#120303,#5a1008 60%,#d4501a)', { fx: 'embers', fxC: '#ff8a3a' }),
    bgSc('Lawa', [{ img: bgCracks('#ff7a1a'), size: '100% 100%', pos: '0 0' }, { img: bgCracks('#ffd27a'), size: '100% 100%', pos: '0 0' }], 'radial-gradient(circle at 50% 50%,#2a0a05,#0a0201 80%)', { fx: 'embers', fxC: '#ff7a1a' }),
    bgSc('Podwodne światło', [{ img: bgWaves('#04334f', '#021f33'), size: '100% 30%' }, { img: 'repeating-conic-gradient(from 168deg at 50% -12%,#ffffff00 0 4deg,#aef0ff1c 4deg 6deg,#ffffff00 6deg 11deg)', size: '100% 100%', pos: '0 0' }], 'linear-gradient(180deg,#0a6a9a,#033a60 55%,#011a30)', { fx: 'bubbles', fxC: '#bfe8ff' }),
    bgSc('Zorza nad śniegiem', [{ img: bgRidge([120, 100, 130, 110, 125, 105, 130, 115, 120], '#e8f2ff'), size: '100% 22%' }, { img: bgPines('#02101a', 18), size: '100% 26%' }], 'linear-gradient(180deg,#02060f,#0a2a3a 70%,#14485a)', { fx: 'aurora', fxC: '' }),
    bgSc('Mgławica', [{ img: 'radial-gradient(ellipse 40% 35% at 25% 30%,#ff2a9a66,transparent 70%),radial-gradient(ellipse 45% 40% at 75% 65%,#00c8ff55,transparent 70%),radial-gradient(ellipse 35% 30% at 55% 20%,#8a5cff66,transparent 70%)', size: '100% 100%', pos: '0 0' }], '#05010f', { fx: 'stars', fxC: '#ffffff' }),
    bgSc('Galaktyka', [{ img: 'radial-gradient(ellipse 70% 12% at 50% 50%,#ffffff55,#a98bff44 35%,transparent 75%),radial-gradient(ellipse 28% 6% at 50% 50%,#fff3c8aa,transparent 80%)', size: '100% 100%', pos: '0 0' }], 'radial-gradient(circle at 50% 50%,#10082a,#02010a 85%)', { fx: 'stars', fxC: '#cfd8ff' }),
    bgSc('Czerwona planeta', [{ img: 'radial-gradient(circle at 78% 30%,#ff9a5a 0,#c0401a 5%,#5a1408 7%,#5a140855 8%,transparent 13%)', size: '100% 100%', pos: '0 0' }], 'linear-gradient(160deg,#04010a,#150826 70%,#2a0a1a)', { fx: 'stars', fxC: '#ffffff' }),
    bgSc('Synthwave', [{ img: bgGrid('#ff2a9a'), size: '100% 42%' }, { img: 'radial-gradient(circle at 50% 60%,#ffe14a 0,#ff6a3a 9%,#ff2a9a 13%,transparent 14%)', size: '100% 100%', pos: '0 0' }], 'linear-gradient(180deg,#0e0028,#3a0a6a 45%,#ff2a9a 59%,#12002b 59.2%)'),
    ['Hex tech', `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='56' height='97'><g fill='none' stroke='#2ab8ff' stroke-opacity='.28' stroke-width='1.5'><path d='M28,2 L54,17 L54,47 L28,62 L2,47 L2,17 Z'/><path d='M28,62 L28,95 M2,47 L-4,50 M54,47 L60,50'/></g></svg>")}"),linear-gradient(#050d1a,#0a2036)`, '56px 97px,100% 100%', { pos: '0 0,0 0', rep: 'repeat,no-repeat' }],
    ['Szachownica', 'repeating-conic-gradient(#14141c 0 25%,#20202c 0 50%)', '56px 56px'],
    ['Romby', `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='40' height='64'><path d='M20,0 L40,32 L20,64 L0,32 Z' fill='#ffffff08' stroke='#ffffff14'/></svg>")}"),linear-gradient(160deg,#2a0a3a,#0a1a4a)`, '40px 64px,100% 100%', { pos: '0 0,0 0', rep: 'repeat,no-repeat' }],
    ['Łuski smoka', `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='48' height='32'><g fill='none' stroke='#6aff9a' stroke-opacity='.22' stroke-width='1.5'><path d='M0,16 A24,16 0 0 0 48,16 M-24,0 A24,16 0 0 0 24,0 M24,0 A24,16 0 0 0 72,0'/></g></svg>")}"),linear-gradient(180deg,#04170f,#0d3a24)`, '48px 32px,100% 100%', { pos: '0 0,0 0', rep: 'repeat,no-repeat' }],
    ['Cegły (loch)', `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='96' height='48'><g fill='none' stroke='#00000066' stroke-width='3'><path d='M0,0 H96 M0,24 H96 M0,48 H96 M48,0 V24 M0,24 V48 M96,24 V48'/></g></svg>")}"),linear-gradient(160deg,#3a3a44,#24242c)`, '96px 48px,100% 100%', { pos: '0 0,0 0', rep: 'repeat,no-repeat' }],
    ['Deski', 'repeating-linear-gradient(90deg,#3b2616 0 46px,#1c1008 46px 48px),linear-gradient(#2e1c10,#2e1c10)', '100% 100%,100% 100%'],
    ['Pergamin', 'radial-gradient(ellipse at center,#efe0b4,#c9a766 75%,#8a6a34)'],
    bgSc('Jesień', [{ img: bgPines('#3a1a05', 16), size: '100% 34%' }], 'linear-gradient(180deg,#3a1f0a,#b8601c 65%,#f0a64a)', { fx: 'embers', fxC: '#ffb347' }),
    bgSc('Łąka', [{ img: bgRidge([100, 70, 110, 80, 105, 75, 115, 85, 100], '#4aa83a'), size: '100% 32%' }, { img: bgRidge([140, 120, 150, 125, 145, 125, 150, 130, 140], '#2f7d2a'), size: '100% 22%' }], 'linear-gradient(180deg,#5db4ff,#bfe8ff 70%,#eaffd9)'),
    bgSc('Jaskinia kryształów', [{ img: bgCrystals('#4dd0e1', '#b388ff'), size: '100% 34%' }], 'radial-gradient(ellipse at 50% 100%,#0a4a5a,#061a24 60%,#02080c)', { fx: 'fireflies', fxC: '#7fe9ff' }),
    ['Pastelowy', 'linear-gradient(120deg,#ffd1dc,#c1e1ff 50%,#d5ffd1)'],
    ['Aksamit', 'radial-gradient(circle at 50% 30%,#6a0a2a,#2a0212 70%,#0e0106)'],
    ['Szmaragd', 'conic-gradient(from 210deg at 50% 120%,#021a10,#0a5a3a,#021a10 40%,#04281a)'],
    ['Zmrok', 'linear-gradient(180deg,#0a0a1a,#1f2a5a 40%,#8a5a7a 80%,#e8a87c)'],
    ['Czarna dziura', 'radial-gradient(circle at 50% 50%,#000 0,#000 6%,#ffb34766 7%,#ff4a1a22 14%,transparent 30%),linear-gradient(#020208,#020208)']
  ];
  const BG_FX = [['none', 'Brak'], ['stars', 'Migające gwiazdy'], ['snow', 'Śnieg'], ['rain', 'Deszcz'], ['embers', 'Unoszący się żar'], ['fireflies', 'Świetliki'], ['bubbles', 'Bąbelki'], ['meteors', 'Spadające gwiazdy'], ['aurora', 'Zorza polarna'], ['flow', 'Płynący gradient'], ['shift', 'Zmiana barw']];
  const BG_FXC = { stars: '#ffffff', snow: '#ffffff', rain: '#9cc7ff', embers: '#ff8a3a', fireflies: '#d4ff6a', bubbles: '#bfe8ff', meteors: '#ffffff' };
  const BG_FXN = { stars: 170, snow: 120, rain: 150, embers: 70, fireflies: 40, bubbles: 35, meteors: 1 };
  function buildBgView() {
    const cfg = Object.assign({ mode: 'preset', preset: 0, color: '#101020', g1: '#0b1026', g2: '#3b1d5a', ang: 160, dim: 0, vig: 0, fx: 'none', fxN: 50, fxS: 50, fxC: '' }, readLS(BG_CFG_KEY, {}));
    const save = () => { writeLS(BG_CFG_KEY, cfg); apply(); };
    let root = null, lay = null, au = null, cv = null, ovl = null, ctx = null, W = 0, H = 0, raf = 0, parts = [], meteors = [], lastT = 0, fxBuilt = '';
    const styleEl = document.createElement('style'); styleEl.id = 'gi-bg-css'; document.head.append(styleEl);
    const ensure = () => {
      if (root && root.isConnected) return;
      root = document.createElement('div'); root.id = 'gi-bgfx'; root.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:-1;pointer-events:none;overflow:hidden';
      lay = document.createElement('div'); au = document.createElement('div'); cv = document.createElement('canvas'); ovl = document.createElement('div');
      [au, cv, ovl].forEach(n => { n.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%'; });
      root.append(lay, au, cv, ovl); document.body.prepend(root); ctx = cv.getContext('2d'); fxBuilt = '';
    };
    const baseCss = () => {
      if (cfg.fx === 'flow') return `background:linear-gradient(135deg,${cfg.g1},${cfg.g2},${cfg.g1},${cfg.g2});background-size:400% 400%`;
      if (cfg.mode === 'color') return `background:${cfg.color}`;
      if (cfg.mode === 'gradient') return `background:linear-gradient(${Number(cfg.ang) || 0}deg,${cfg.g1},${cfg.g2})`;
      const p = BG_PRESETS[cfg.preset] || BG_PRESETS[0]; return bgStyle(p);
    };
    const sp = () => Math.max(0.1, (Number(cfg.fxS) || 50) / 50);
    const fxColor = () => cfg.fxC || BG_FXC[cfg.fx] || '#ffffff';
    const rnd = (a, b) => a + Math.random() * (b - a);
    function resize() { if (!cv) return; W = cv.width = Math.max(1, innerWidth); H = cv.height = Math.max(1, innerHeight); fxBuilt = ''; }
    function build() {
      const n = Math.round((BG_FXN[cfg.fx] || 0) * (Number(cfg.fxN) || 50) / 50);
      parts = []; meteors = [];
      for (let i = 0; i < n && cfg.fx !== 'meteors'; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(0.6, 1.9), ph: rnd(0, 6.28), v: rnd(0.6, 1.4) });
      fxBuilt = cfg.fx + '|' + cfg.fxN + '|' + W + 'x' + H;
    }
    function frame(ts) {
      raf = 0; if (!bgEnabled || !root || !BG_FXN[cfg.fx]) return;
      raf = giRaf(frame);
      if (document.hidden || ts - lastT < 33) return;
      const dt = Math.min(0.1, (ts - lastT) / 1000 || 0.033); lastT = ts;
      if (W !== innerWidth || H !== innerHeight) resize();
      if (fxBuilt !== cfg.fx + '|' + cfg.fxN + '|' + W + 'x' + H) build();
      const c = ctx, t = ts / 1000, s = sp(), col = fxColor(), fx = cfg.fx;
      c.clearRect(0, 0, W, H); c.fillStyle = col; c.strokeStyle = col;
      if (fx === 'stars') { parts.forEach(p => { c.globalAlpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s * p.v * 2 + p.ph)); c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.fill(); }); }
      else if (fx === 'snow') { parts.forEach(p => { p.y += (18 + p.r * 16) * s * dt; p.x += Math.sin(t * s + p.ph) * 14 * dt; if (p.y > H + 4) { p.y = -4; p.x = rnd(0, W); } c.globalAlpha = 0.5 + p.r / 5; c.beginPath(); c.arc(p.x, p.y, p.r * 1.4, 0, 6.283); c.fill(); }); }
      else if (fx === 'rain') { c.lineWidth = 1; parts.forEach(p => { p.y += 560 * p.v * s * dt; p.x -= 70 * s * dt; if (p.y > H + 20) { p.y = -20; p.x = rnd(0, W + 80); } c.globalAlpha = 0.18 + p.r / 8; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + 3.5, p.y - 16 * p.v); c.stroke(); }); }
      else if (fx === 'embers') { parts.forEach(p => { p.y -= (18 + p.r * 22) * s * dt; p.x += Math.sin(t * s * 1.3 + p.ph) * 22 * dt; if (p.y < -6) { p.y = H + 6; p.x = rnd(0, W); } const k = Math.max(0, Math.min(1, p.y / H)); c.globalAlpha = 0.15 + 0.7 * (1 - k * 0.6) * (0.6 + 0.4 * Math.sin(t * 3 + p.ph)); c.beginPath(); c.arc(p.x, p.y, p.r * 1.3, 0, 6.283); c.fill(); }); }
      else if (fx === 'fireflies') { parts.forEach(p => { p.x += Math.cos(p.ph + t * 0.4 * s) * 22 * s * dt * p.v; p.y += Math.sin(p.ph * 1.7 + t * 0.5 * s) * 18 * s * dt * p.v; if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10; if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10; const a = 0.5 + 0.5 * Math.sin(t * 1.6 * s * p.v + p.ph); const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 7 + p.r * 3); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); c.globalAlpha = 0.15 + 0.75 * a; c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 7 + p.r * 3, 0, 6.283); c.fill(); }); c.fillStyle = col; }
      else if (fx === 'bubbles') { c.lineWidth = 1.2; parts.forEach(p => { p.y -= (10 + p.r * 9) * s * dt; p.x += Math.sin(t * s + p.ph) * 12 * dt; if (p.y < -30) { p.y = H + 30; p.x = rnd(0, W); } c.globalAlpha = 0.35; c.beginPath(); c.arc(p.x, p.y, 3 + p.r * 5, 0, 6.283); c.stroke(); c.globalAlpha = 0.18; c.beginPath(); c.arc(p.x - p.r, p.y - p.r, 1 + p.r, 0, 6.283); c.fill(); }); }
      else if (fx === 'meteors') {
        if (Math.random() < dt * 0.5 * s * (Number(cfg.fxN) || 50) / 50) meteors.push({ x: rnd(W * 0.2, W * 1.1), y: rnd(-20, H * 0.3), l: rnd(90, 220), v: rnd(500, 800), a: 1 });
        c.lineWidth = 1.6; meteors = meteors.filter(m => { m.x -= m.v * 0.8 * dt * s; m.y += m.v * 0.55 * dt * s; m.a -= dt * 0.55; if (m.a <= 0 || m.y > H + 50) return false; const g = c.createLinearGradient(m.x, m.y, m.x + m.l * 0.8, m.y - m.l * 0.55); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); c.globalAlpha = m.a; c.strokeStyle = g; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x + m.l * 0.8, m.y - m.l * 0.55); c.stroke(); return true; });
      }
      c.globalAlpha = 1;
    }
    const apply = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (!bgEnabled) { styleEl.textContent = ''; if (root) root.remove(); root = null; return; }
      ensure();
      const d = Math.max(6, 40 / sp());
      styleEl.textContent = `html .game-window-positioner{background:transparent !important}` +
        `@keyframes gibgflow{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}@keyframes gibgshift{from{filter:hue-rotate(0deg)}to{filter:hue-rotate(70deg)}}` +
        `@keyframes gibgaur{0%{transform:translate(-6%,2%) scale(1.05)}50%{transform:translate(5%,-3%) scale(1.2)}100%{transform:translate(-2%,3%) scale(1.1)}}`;
      lay.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;' + baseCss() + ';' + (cfg.fx === 'flow' ? `animation:gibgflow ${d}s ease-in-out infinite` : cfg.fx === 'shift' ? `animation:gibgshift ${d}s ease-in-out infinite alternate` : '');
      au.style.cssText = 'position:absolute;left:-10%;top:-10%;width:120%;height:120%;' + (cfg.fx === 'aurora' ? `background:radial-gradient(ellipse 45% 30% at 20% 85%,rgba(80,255,170,.5),transparent),radial-gradient(ellipse 40% 28% at 70% 75%,rgba(130,90,255,.45),transparent),radial-gradient(ellipse 50% 25% at 50% 95%,rgba(60,200,255,.4),transparent),radial-gradient(ellipse 35% 22% at 85% 30%,rgba(80,255,200,.3),transparent);filter:blur(28px);mix-blend-mode:screen;animation:gibgaur ${Math.max(8, 26 / sp())}s ease-in-out infinite alternate` : 'display:none');
      const dim = Math.max(0, Math.min(0.9, (Number(cfg.dim) || 0) / 100)), vig = Math.max(0, Math.min(1, (Number(cfg.vig) || 0) / 100));
      ovl.style.cssText = `position:absolute;left:0;top:0;width:100%;height:100%;background:${vig ? `radial-gradient(ellipse at center,rgba(0,0,0,0) ${Math.round(55 - vig * 25)}%,rgba(0,0,0,${(0.35 + vig * 0.6).toFixed(2)}) 100%),` : ''}rgba(0,0,0,${dim})`;
      resize(); if (cv) cv.style.display = BG_FXN[cfg.fx] ? '' : 'none';
      if (BG_FXN[cfg.fx]) { lastT = 0; raf = giRaf(frame); } else if (ctx) ctx.clearRect(0, 0, W, H);
    };
    addEventListener('resize', () => { if (bgEnabled && root) resize(); });
    const mkR = (key, label, min, max, step, fmt) => {
      const val = el('span', { style: 'display:inline-block;min-width:44px;text-align:right;color:#aaa' });
      const r = isolate(el('input', { type: 'range', min, max, step, value: cfg[key] })); r.style.cssText = 'flex:1;min-width:90px';
      const show = () => { val.textContent = fmt(Number(r.value)); };
      r.addEventListener('input', () => { cfg[key] = Number(r.value); show(); save(); }); show();
      return el('div', { style: 'display:flex;align-items:center;gap:6px;margin:3px 0' }, el('span', { textContent: label, style: 'min-width:92px' }), r, val);
    };
    const grid = el('div', { style: 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:4px 0;max-height:300px;overflow-y:auto;padding:2px' });
    const marks = [];
    const paintMarks = () => marks.forEach((m, i) => { m.style.outline = cfg.mode === 'preset' && cfg.preset === i ? '2px solid #ffd54a' : '1px solid #fff4'; });
    BG_PRESETS.forEach((p, i) => {
      const b = el('div', { title: p[0], style: `height:38px;border-radius:4px;cursor:pointer;position:relative;${bgStyle(p)}` }, el('span', { textContent: p[0], style: 'position:absolute;left:0;right:0;bottom:1px;text-align:center;font-size:10px;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000' }));
      b.addEventListener('click', () => { cfg.mode = 'preset'; cfg.preset = i; const x = p[3]; if (x && x.fx) { cfg.fxC = x.fxC || ''; cfg.fx = x.fx; try { fxSel.value = x.fx; fxSel.dispatchEvent(new Event('change')); } catch (e) { /* */ } } paintMarks(); save(); });
      marks.push(b); grid.append(b);
    });
    paintMarks();
    const col = (key, mode) => { const c = isolate(el('input', { type: 'color', value: cfg[key] })); c.addEventListener('input', () => { cfg[key] = c.value; cfg.mode = mode; paintMarks(); save(); }); return c; };
    const angR = mkR('ang', 'Kąt', 0, 360, 5, v => v + '°'); angR.querySelector('input').addEventListener('input', () => { cfg.mode = 'gradient'; paintMarks(); save(); });
    const fxSel = isolate(el('select', {})); BG_FX.forEach(([v, t]) => fxSel.append(el('option', { value: v, textContent: t }))); fxSel.value = cfg.fx; fxSel.addEventListener('change', () => { cfg.fx = fxSel.value; save(); });
    const fxSelT = tileify(fxSel, v => fxTile(v), 3);
    const fxC = isolate(el('input', { type: 'color', value: cfg.fxC || BG_FXC[cfg.fx] || '#ffffff' })); fxC.addEventListener('input', () => { cfg.fxC = fxC.value; save(); });
    const fxRes = el('button', { textContent: 'Kolor domyślny' }); fxRes.addEventListener('click', () => { cfg.fxC = ''; fxC.value = BG_FXC[cfg.fx] || '#ffffff'; save(); });
    fxSel.addEventListener('change', () => { if (!cfg.fxC) fxC.value = BG_FXC[cfg.fx] || '#ffffff'; });
    const root0 = el('div');
    root0.settingsBox = setTabs([
      ['Tło', [el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:2px' }, 'Kliknij gotowe tło:'), grid, el('hr'), el('div', {}, 'Własny gradient: ', col('g1', 'gradient'), ' → ', col('g2', 'gradient')), angR, el('div', { style: 'margin-top:4px' }, 'Jeden kolor: ', col('color', 'color')), el('div', { style: 'color:#90a4ae;font-size:11px;margin-top:6px' }, 'Tło widać tylko poza oknem gry (po bokach i nad nią na szerokim monitorze).')]],
      ['Efekty', [el('div', {}, 'Efekt:'), fxSelT, mkR('fxN', 'Ilość / siła', 5, 150, 5, v => v + '%'), mkR('fxS', 'Szybkość', 10, 200, 5, v => v + '%'), el('div', { style: 'margin:4px 0' }, 'Kolor efektu: ', fxC, ' ', fxRes), el('hr'), mkR('dim', 'Przyciemnienie', 0, 90, 1, v => v + '%'), mkR('vig', 'Winieta', 0, 100, 1, v => v + '%'), el('div', { style: 'color:#90a4ae;font-size:11px;margin-top:6px' }, '„Płynący gradient” używa kolorów własnego gradientu z zakładki Tło.')]]
    ]);
    root0.test = () => apply(); root0.apply = apply; root0.stop = () => apply();
    apply();
    return root0;
  }

  const IF_ON_KEY = 'gi_if_on_v1', IF_CFG_KEY = 'gi_if_cfg_v1';
  let ifEnabled = (() => { try { return lsGet(IF_ON_KEY) === '1'; } catch (e) { return false; } })();
  const IF_RAR = [['normal', 'Zwykłe', '#9e9e9e'], ['upgraded', 'Ulepszone', '#26c6da'], ['uni', 'Unikaty', '#ffd54f'], ['her', 'Heroiki', '#4fc3f7'], ['leg', 'Legendy', '#ff7a1a']];
  const IF_FRAMES = [['none', 'Brak'], ['thin', 'Cienka'], ['thick', 'Gruba'], ['double', 'Podwójna'], ['inner', 'Wewnętrzna poświata'], ['glow', 'Poświata'], ['soft', 'Miękki cień'], ['bevel', 'Fazowana'], ['corners', 'Narożniki'], ['gem', 'Klejnoty w rogach'], ['dashed', 'Kreskowana'], ['dotted', 'Kropkowana'],
    ['pulse', 'Pulsująca'], ['breath', 'Oddychająca'], ['neon', 'Neon (migotanie)'], ['spin', 'Obracający się promień'], ['chase', 'Dwa biegnące światła'], ['rainbow', 'Tęcza'], ['sweep', 'Błysk po przekątnej'], ['march', 'Maszerujące kreski'], ['sparkle', 'Iskierki'], ['flame', 'Płomień u dołu'],
    ['ring3', 'Potrójna cienka'], ['brackets', 'Długie narożniki'], ['ticks', 'Znaczniki na bokach'], ['diamonds', 'Romby w rogach'], ['stripe', 'Ukośne paski'], ['duo', 'Dwukolorowa'], ['frost', 'Szron'], ['ripple', 'Rozchodząca się fala'], ['heart', 'Bicie serca'], ['scan', 'Skaner'], ['ember', 'Żar unoszący się'], ['lightning', 'Błyskawica'], ['spin2', 'Dwukolorowy obrót'], ['hue', 'Zmiana barw'],
    ['groove', 'Wklęsła 3D'], ['ridge', 'Wypukła 3D'], ['tri', 'Trójkąty w rogach'], ['dglow', 'Podwójna poświata'], ['candy', 'Cukierek'], ['gold', 'Złota ramka'], ['plasma', 'Plazma'], ['bubble', 'Bąbelki'], ['snow', 'Padający śnieg'], ['pulse2', 'Podwójny puls'], ['glitch', 'Glitch'], ['wave', 'Falująca'], ['shadow3d', 'Cień 3D'], ['scanlines', 'Linie skanujące']];
  const IF_ANIM = ['ripple', 'heart', 'scan', 'ember', 'lightning', 'spin2', 'hue', 'pulse', 'breath', 'neon', 'spin', 'chase', 'rainbow', 'sweep', 'march', 'sparkle', 'flame'];
  const IF_EQFX = [['none', 'Brak'], ['shine', 'Błysk co kilka sekund'], ['glow', 'Pulsująca poświata'], ['orbit', 'Orbitujące światło'], ['sparks', 'Unoszące się iskry'], ['shimmer', 'Mieniący się połysk'], ['electric', 'Iskrzenie'], ['stars', 'Migające gwiazdki']];
  const IF_BADGES = [['plain', 'Sam tekst'], ['pill', 'Plakietka'], ['star', 'Gwiazdka'], ['shield', 'Okrąg'], ['ribbon', 'Wstęga na dole'], ['glow', 'Świecący tekst'], ['stars', 'Rząd gwiazdek'], ['dots', 'Rząd kropek'], ['bar', 'Pasek 5 segmentów'], ['hex', 'Sześciokąt'], ['tag', 'Chorągiewka'], ['solid', 'Pełne koło']];
  const IF_CSS = `
@property --giang{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes gi-rf-ang{to{--giang:360deg}}
@keyframes gi-rf-pulse{from{box-shadow:inset 0 0 0 1px var(--c),inset 0 0 2px 0 var(--c)}to{box-shadow:inset 0 0 0 1px var(--c),inset 0 0 9px 3px var(--c)}}
@keyframes gi-rf-sweep{from{background-position:130% 0}to{background-position:-30% 0}}
@keyframes gi-rf-flick{0%,19%,22%,62%,64%,100%{opacity:1}20%,21%,63%{opacity:.3}}
@keyframes gi-rf-breath{from{opacity:.3}to{opacity:1}}
@keyframes gi-rf-march{to{background-position:8px 0,-8px 100%,0 -8px,100% 8px}}
@keyframes gi-rf-twk{0%,100%{opacity:.1}50%{opacity:1}}
@keyframes gi-rf-flame{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.65)}}
@keyframes gi-rf-rise{from{transform:translateY(8px);opacity:0}30%{opacity:1}to{transform:translateY(-22px);opacity:0}}
 @keyframes gi-rf-heart{0%,100%{transform:scale(1)}15%{transform:scale(.93)}30%{transform:scale(1)}45%{transform:scale(.95)}}
@keyframes gi-rf-ripple{from{transform:scale(.8);opacity:.9}to{transform:scale(1.35);opacity:0}}
@keyframes gi-rf-fall{from{transform:translateY(-12px);opacity:0}30%{opacity:1}to{transform:translateY(26px);opacity:0}}
@keyframes gi-rf-p2{0%,100%{box-shadow:inset 0 0 0 1px var(--c)}50%{box-shadow:inset 0 0 0 3px var(--c),inset 0 0 8px var(--c)}}
@keyframes gi-rf-glitch{0%,88%,100%{box-shadow:inset 0 0 0 1px var(--c)}90%{box-shadow:-2px 0 0 #f0f,2px 0 0 #0ff,inset 0 0 0 1px var(--c)}94%{box-shadow:2px 0 0 #f0f,-2px 0 0 #0ff,inset 0 0 0 1px var(--c)}}
@keyframes gi-rf-wave{from{border-radius:2px;box-shadow:inset 0 0 0 var(--w) var(--c)}to{border-radius:42%;box-shadow:inset 0 0 0 var(--w) var(--c),inset 0 0 8px var(--c)}}
.gi-rar[data-fs="groove"]{box-shadow:inset 1px 1px 0 1px rgba(0,0,0,.7),inset -1px -1px 0 1px var(--c)}
.gi-rar[data-fs="ridge"]{box-shadow:inset 1px 1px 0 1px var(--c),inset -1px -1px 0 1px rgba(0,0,0,.7)}
.gi-rar[data-fs="tri"]{background:linear-gradient(135deg,var(--c) 0 50%,transparent 50%) 0 0/9px 9px no-repeat,linear-gradient(225deg,var(--c) 0 50%,transparent 50%) 100% 0/9px 9px no-repeat,linear-gradient(45deg,var(--c) 0 50%,transparent 50%) 0 100%/9px 9px no-repeat,linear-gradient(315deg,var(--c) 0 50%,transparent 50%) 100% 100%/9px 9px no-repeat;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 45%,transparent)}
.gi-rar[data-fs="dglow"]{box-shadow:inset 0 0 0 1px var(--c),inset 0 0 6px 1px var(--c),0 0 6px 1px var(--c)}
.gi-rar[data-fs="candy"]{padding:var(--w);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask-composite:exclude;background:repeating-linear-gradient(45deg,var(--c) 0 4px,#fff 4px 8px)}
.gi-rar[data-fs="gold"]{padding:var(--w);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask-composite:exclude;background:linear-gradient(135deg,#ffe58a,#b8860b 35%,#fff7c2 55%,#b8860b 80%,#ffe58a)}
.gi-rar[data-fs="plasma"]{padding:var(--w);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask-composite:exclude;background:conic-gradient(from var(--giang),var(--c),#fff,var(--c),#000,var(--c));animation:gi-rf-ang calc(var(--d)*1.4) linear infinite}
.gi-rar[data-fs="bubble"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 55%,transparent);overflow:hidden}
.gi-rar[data-fs="bubble"]::before,.gi-rar[data-fs="bubble"]::after{content:'';position:absolute;left:16%;bottom:0;width:4px;height:4px;border-radius:50%;background:color-mix(in srgb,var(--c) 60%,transparent);box-shadow:11px -5px 0 -1px var(--c),20px 2px 0 1px color-mix(in srgb,var(--c) 50%,#fff);animation:gi-rf-rise var(--d) linear infinite}
.gi-rar[data-fs="bubble"]::after{left:46%;animation-delay:calc(var(--d)/-2)}
.gi-rar[data-fs="snow"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c),#fff 40%);overflow:hidden}
.gi-rar[data-fs="snow"]::before,.gi-rar[data-fs="snow"]::after{content:'';position:absolute;left:14%;top:0;width:2px;height:2px;border-radius:50%;background:#fff;box-shadow:9px 5px 0 #fff,18px -2px 0 #cfeaff,27px 7px 0 #fff;animation:gi-rf-fall var(--d) linear infinite}
.gi-rar[data-fs="snow"]::after{left:40%;animation-delay:calc(var(--d)/-2)}
.gi-rar[data-fs="pulse2"]{animation:gi-rf-p2 var(--d) ease-in-out infinite}
.gi-rar[data-fs="glitch"]{animation:gi-rf-glitch calc(var(--d)*1.6) steps(1) infinite}
.gi-rar[data-fs="wave"]{box-shadow:inset 0 0 0 var(--w) var(--c);animation:gi-rf-wave var(--d) ease-in-out infinite alternate}
.gi-rar[data-fs="shadow3d"]{box-shadow:inset 0 0 0 1px var(--c),2px 2px 0 rgba(0,0,0,.8),3px 3px 0 var(--c)}
.gi-rar[data-fs="scanlines"]{box-shadow:inset 0 0 0 1px var(--c);background:repeating-linear-gradient(0deg,color-mix(in srgb,var(--c) 38%,transparent) 0 1px,transparent 1px 4px)}

@keyframes gi-rf-scan{from{top:0}to{top:calc(100% - 2px)}}
@keyframes gi-rf-hue{to{filter:hue-rotate(360deg)}}
@keyframes gi-fe-shine{0%{background-position:150% 0}45%,100%{background-position:-50% 0}}
@keyframes gi-fe-glow{from{opacity:.25}to{opacity:1}}
@keyframes gi-fe-shim{from{background-position:130% 0}to{background-position:-130% 0}}
@keyframes gi-up-glow{from{text-shadow:0 0 2px #000,0 0 3px var(--c)}to{text-shadow:0 0 2px #000,0 0 9px var(--c),0 0 4px #fff}}
.gi-rar,.gi-eqfx{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;box-sizing:border-box;border-radius:2px;--c:#fff;--w:2px;--d:2s}
.gi-rar{z-index:4}.gi-eqfx{z-index:5}
.gi-rar[data-fs="thin"]{box-shadow:inset 0 0 0 1px var(--c)}
.gi-rar[data-fs="thick"]{box-shadow:inset 0 0 0 var(--w) var(--c)}
.gi-rar[data-fs="double"]{box-shadow:inset 0 0 0 1px var(--c),inset 0 0 0 3px rgba(0,0,0,.55),inset 0 0 0 4px var(--c)}
.gi-rar[data-fs="inner"]{box-shadow:inset 0 0 7px 2px var(--c)}
.gi-rar[data-fs="glow"]{box-shadow:inset 0 0 0 1px var(--c),0 0 6px 1px var(--c),inset 0 0 4px var(--c)}
.gi-rar[data-fs="soft"]{box-shadow:inset 0 0 11px 4px var(--c);opacity:.75}
.gi-rar[data-fs="bevel"]{border:2px solid;border-color:color-mix(in srgb,var(--c),#fff 45%) color-mix(in srgb,var(--c),#000 45%) color-mix(in srgb,var(--c),#000 45%) color-mix(in srgb,var(--c),#fff 45%)}
.gi-rar[data-fs="dashed"]{border:var(--w) dashed var(--c)}
.gi-rar[data-fs="dotted"]{border:var(--w) dotted var(--c)}
.gi-rar[data-fs="corners"]{background:linear-gradient(var(--c),var(--c)) 0 0/7px 2px,linear-gradient(var(--c),var(--c)) 0 0/2px 7px,linear-gradient(var(--c),var(--c)) 100% 0/7px 2px,linear-gradient(var(--c),var(--c)) 100% 0/2px 7px,linear-gradient(var(--c),var(--c)) 0 100%/7px 2px,linear-gradient(var(--c),var(--c)) 0 100%/2px 7px,linear-gradient(var(--c),var(--c)) 100% 100%/7px 2px,linear-gradient(var(--c),var(--c)) 100% 100%/2px 7px;background-repeat:no-repeat}
.gi-rar[data-fs="gem"]{background:radial-gradient(circle at 3px 3px,var(--c) 2.2px,transparent 3.2px),radial-gradient(circle at calc(100% - 3px) 3px,var(--c) 2.2px,transparent 3.2px),radial-gradient(circle at 3px calc(100% - 3px),var(--c) 2.2px,transparent 3.2px),radial-gradient(circle at calc(100% - 3px) calc(100% - 3px),var(--c) 2.2px,transparent 3.2px);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 55%,transparent)}
.gi-rar[data-fs="pulse"]{animation:gi-rf-pulse var(--d) ease-in-out infinite alternate}
.gi-rar[data-fs="breath"]{box-shadow:inset 0 0 0 var(--w) var(--c);animation:gi-rf-breath var(--d) ease-in-out infinite alternate}
.gi-rar[data-fs="neon"]{box-shadow:inset 0 0 0 1px var(--c),0 0 5px var(--c),inset 0 0 5px var(--c);animation:gi-rf-flick calc(var(--d)*2.2) steps(1) infinite}
.gi-rar[data-fs="spin"],.gi-rar[data-fs="chase"],.gi-rar[data-fs="rainbow"],.gi-eqfx[data-fe="orbit"]{padding:var(--w);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask-composite:exclude;animation:gi-rf-ang var(--d) linear infinite}
.gi-rar[data-fs="spin"],.gi-eqfx[data-fe="orbit"]{background:conic-gradient(from var(--giang),color-mix(in srgb,var(--c) 22%,transparent) 0 50%,var(--c) 88%,#fff 100%)}
.gi-rar[data-fs="chase"]{background:conic-gradient(from var(--giang),color-mix(in srgb,var(--c) 20%,transparent) 0 20%,var(--c) 38%,color-mix(in srgb,var(--c) 20%,transparent) 45% 70%,var(--c) 88%,color-mix(in srgb,var(--c) 20%,transparent))}
.gi-rar[data-fs="rainbow"]{background:conic-gradient(from var(--giang),#f44,#fd4,#4f4,#4df,#44f,#f4f,#f44)}
.gi-rar[data-fs="ring3"]{box-shadow:inset 0 0 0 1px var(--c),inset 0 0 0 3px rgba(0,0,0,.5),inset 0 0 0 4px var(--c),inset 0 0 0 6px rgba(0,0,0,.5),inset 0 0 0 7px var(--c)}
.gi-rar[data-fs="brackets"]{background:linear-gradient(var(--c),var(--c)) 0 0/12px 2px,linear-gradient(var(--c),var(--c)) 0 0/2px 12px,linear-gradient(var(--c),var(--c)) 100% 0/12px 2px,linear-gradient(var(--c),var(--c)) 100% 0/2px 12px,linear-gradient(var(--c),var(--c)) 0 100%/12px 2px,linear-gradient(var(--c),var(--c)) 0 100%/2px 12px,linear-gradient(var(--c),var(--c)) 100% 100%/12px 2px,linear-gradient(var(--c),var(--c)) 100% 100%/2px 12px;background-repeat:no-repeat;filter:drop-shadow(0 0 2px var(--c))}
.gi-rar[data-fs="ticks"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 45%,transparent);background:linear-gradient(var(--c),var(--c)) 50% 0/2px 6px,linear-gradient(var(--c),var(--c)) 50% 100%/2px 6px,linear-gradient(var(--c),var(--c)) 0 50%/6px 2px,linear-gradient(var(--c),var(--c)) 100% 50%/6px 2px;background-repeat:no-repeat}
.gi-rar[data-fs="diamonds"]{background:conic-gradient(from 45deg at 3px 3px,var(--c) 0 25%,transparent 25%) 0 0/8px 8px no-repeat,conic-gradient(from 135deg at calc(100% - 3px) 3px,var(--c) 0 25%,transparent 25%) 100% 0/8px 8px no-repeat,conic-gradient(from -45deg at 3px calc(100% - 3px),var(--c) 0 25%,transparent 25%) 0 100%/8px 8px no-repeat,conic-gradient(from 225deg at calc(100% - 3px) calc(100% - 3px),var(--c) 0 25%,transparent 25%) 100% 100%/8px 8px no-repeat;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 55%,transparent)}
.gi-rar[data-fs="stripe"]{padding:var(--w);background:repeating-linear-gradient(45deg,var(--c) 0 3px,rgba(0,0,0,.55) 3px 6px);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask-composite:exclude}
.gi-rar[data-fs="duo"]{border:var(--w) solid;border-color:var(--c) #fff var(--c) #fff}
.gi-rar[data-fs="frost"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c),#fff 60%),inset 0 0 8px 2px color-mix(in srgb,var(--c) 70%,transparent);animation:gi-rf-breath var(--d) ease-in-out infinite alternate}
.gi-rar[data-fs="ripple"]{box-shadow:inset 0 0 0 1px var(--c)}
.gi-rar[data-fs="ripple"]::after{content:'';position:absolute;left:0;top:0;right:0;bottom:0;border:1px solid var(--c);border-radius:3px;animation:gi-rf-ripple var(--d) ease-out infinite}
.gi-rar[data-fs="heart"]{box-shadow:inset 0 0 0 var(--w) var(--c),0 0 4px var(--c);animation:gi-rf-heart calc(var(--d)*.5) ease-in-out infinite}
.gi-rar[data-fs="scan"]{box-shadow:inset 0 0 0 1px var(--c);overflow:hidden}
.gi-rar[data-fs="scan"]::after{content:'';position:absolute;left:0;right:0;top:0;height:2px;background:var(--c);box-shadow:0 0 5px 1px var(--c);animation:gi-rf-scan var(--d) linear infinite alternate}
.gi-rar[data-fs="ember"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 55%,transparent);overflow:hidden}
.gi-rar[data-fs="ember"]::before,.gi-rar[data-fs="ember"]::after{content:'';position:absolute;left:18%;bottom:0;width:2px;height:2px;border-radius:50%;background:var(--c);box-shadow:9px -4px 0 var(--c),17px 3px 0 #fff,-2px -9px 0 var(--c);animation:gi-rf-rise var(--d) linear infinite}
.gi-rar[data-fs="ember"]::after{left:52%;animation-delay:calc(var(--d)/-2)}
.gi-rar[data-fs="lightning"]{box-shadow:inset 0 0 0 1px var(--c),0 0 6px var(--c),inset 0 0 6px var(--c);animation:gi-rf-flick calc(var(--d)*.45) steps(1) infinite}
.gi-rar[data-fs="spin2"]{padding:var(--w);background:conic-gradient(from var(--giang),var(--c),color-mix(in srgb,var(--c),#fff 70%) 25%,var(--c) 50%,color-mix(in srgb,var(--c) 30%,#000) 75%,var(--c));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask-composite:exclude;animation:gi-rf-ang var(--d) linear infinite}
.gi-rar[data-fs="hue"]{box-shadow:inset 0 0 0 var(--w) var(--c),0 0 4px var(--c);animation:gi-rf-hue calc(var(--d)*2) linear infinite}
.gi-rar[data-fs="sweep"]{box-shadow:inset 0 0 0 1px var(--c);overflow:hidden}
.gi-rar[data-fs="sweep"]::after{content:'';position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.85) 50%,transparent 65%) 130% 0/250% 100%;animation:gi-rf-sweep var(--d) linear infinite}
.gi-rar[data-fs="march"]{background:repeating-linear-gradient(90deg,var(--c) 0 4px,transparent 4px 8px) 0 0/100% 2px no-repeat,repeating-linear-gradient(90deg,var(--c) 0 4px,transparent 4px 8px) 0 100%/100% 2px no-repeat,repeating-linear-gradient(0deg,var(--c) 0 4px,transparent 4px 8px) 0 0/2px 100% no-repeat,repeating-linear-gradient(0deg,var(--c) 0 4px,transparent 4px 8px) 100% 0/2px 100% no-repeat;animation:gi-rf-march var(--d) linear infinite}
.gi-rar[data-fs="sparkle"],.gi-eqfx[data-fe="stars"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 50%,transparent)}
.gi-rar[data-fs="sparkle"]::before,.gi-rar[data-fs="sparkle"]::after,.gi-eqfx[data-fe="stars"]::before,.gi-eqfx[data-fe="stars"]::after{content:'';position:absolute;left:0;top:0;right:0;bottom:0;animation:gi-rf-twk var(--d) ease-in-out infinite;background:radial-gradient(circle at 18% 14%,var(--c) 1.3px,transparent 2.2px),radial-gradient(circle at 82% 28%,#fff 1px,transparent 2px),radial-gradient(circle at 36% 86%,var(--c) 1.3px,transparent 2.2px),radial-gradient(circle at 90% 80%,#fff 1px,transparent 2px)}
.gi-rar[data-fs="sparkle"]::after,.gi-eqfx[data-fe="stars"]::after{animation-delay:calc(var(--d)/-2);background:radial-gradient(circle at 60% 12%,#fff 1px,transparent 2px),radial-gradient(circle at 12% 55%,var(--c) 1.3px,transparent 2.2px),radial-gradient(circle at 70% 70%,var(--c) 1.3px,transparent 2.2px),radial-gradient(circle at 48% 45%,#fff 1px,transparent 2px)}
.gi-rar[data-fs="flame"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 60%,transparent);overflow:hidden}
.gi-rar[data-fs="flame"]::after{content:'';position:absolute;left:0;right:0;bottom:0;height:48%;background:linear-gradient(to top,var(--c),transparent);transform-origin:bottom;animation:gi-rf-flame calc(var(--d)*.5) ease-in-out infinite;mix-blend-mode:screen;opacity:.85}
.gi-eqfx[data-fe="shine"]{overflow:hidden}
.gi-eqfx[data-fe="shine"]::after{content:'';position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.8) 50%,transparent 62%) 150% 0/250% 100%;animation:gi-fe-shine calc(var(--d)*2.2) ease-in-out infinite}
.gi-eqfx[data-fe="glow"]{box-shadow:inset 0 0 7px 2px var(--c),0 0 9px 2px var(--c);animation:gi-fe-glow var(--d) ease-in-out infinite alternate}
.gi-eqfx[data-fe="sparks"]{overflow:hidden}
.gi-eqfx[data-fe="sparks"]::before,.gi-eqfx[data-fe="sparks"]::after{content:'';position:absolute;left:18%;bottom:0;width:2px;height:2px;border-radius:50%;background:var(--c);box-shadow:9px -4px 0 var(--c),17px 3px 0 #fff,-2px -9px 0 var(--c);animation:gi-rf-rise var(--d) linear infinite}
.gi-eqfx[data-fe="sparks"]::after{left:52%;animation-delay:calc(var(--d)/-2)}
.gi-eqfx[data-fe="shimmer"]{overflow:hidden;mix-blend-mode:screen;background:linear-gradient(135deg,transparent 28%,color-mix(in srgb,var(--c) 55%,transparent) 50%,transparent 72%) 130% 0/300% 100%;animation:gi-fe-shim calc(var(--d)*1.6) linear infinite}
.gi-eqfx[data-fe="electric"]{box-shadow:inset 0 0 0 1px var(--c),0 0 4px var(--c),inset 0 0 4px var(--c);animation:gi-rf-flick calc(var(--d)*.7) steps(1) infinite}
.gi-up{position:absolute;z-index:6;pointer-events:none;font:bold var(--fs,10px)/1.1 Arial,sans-serif;color:var(--c);white-space:nowrap}
.gi-up[data-pos="tl"]{left:1px;top:1px}.gi-up[data-pos="tr"]{right:1px;top:1px}.gi-up[data-pos="bl"]{left:1px;bottom:1px}.gi-up[data-pos="br"]{right:1px;bottom:1px}
.gi-up[data-bs="plain"],.gi-up[data-bs="star"],.gi-up[data-bs="glow"]{text-shadow:0 0 2px #000,0 0 2px #000,1px 1px 0 #000}
.gi-up[data-bs="glow"]{animation:gi-up-glow 1.2s ease-in-out infinite alternate}
.gi-up[data-bs="pill"]{background:var(--c);color:#111;border-radius:8px;padding:0 3px;box-shadow:0 0 2px #000}
.gi-up[data-bs="shield"]{background:rgba(10,10,14,.85);border:1px solid var(--c);border-radius:50%;min-width:13px;height:13px;line-height:11px;text-align:center;box-sizing:border-box;padding:0 1px}
.gi-up[data-pos="tc"]{left:50%;top:1px;transform:translateX(-50%)}.gi-up[data-pos="bc"]{left:50%;bottom:1px;transform:translateX(-50%)}
.gi-up[data-bs="stars"],.gi-up[data-bs="dots"]{text-shadow:0 0 2px #000,0 0 2px #000,1px 1px 0 #000;letter-spacing:-1px}
.gi-up[data-bs="bar"]{display:flex;gap:1px;padding:1px;background:rgba(0,0,0,.7);border-radius:2px}
.gi-seg{width:4px;height:4px;background:#3a3a44}.gi-seg.on{background:var(--c);box-shadow:0 0 2px var(--c)}
.gi-up[data-bs="hex"]{background:var(--c);color:#111;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);padding:1px 4px;min-width:14px;text-align:center}
.gi-up[data-bs="tag"]{background:var(--c);color:#111;clip-path:polygon(0 0,100% 0,100% 100%,50% 75%,0 100%);padding:0 3px 4px;text-align:center;min-width:12px}
.gi-up[data-bs="solid"]{background:var(--c);color:#111;border-radius:50%;min-width:13px;height:13px;line-height:13px;text-align:center;box-sizing:border-box;box-shadow:0 0 2px #000}
.gi-up[data-bs="ribbon"]{left:0 !important;right:0 !important;top:auto !important;bottom:0 !important;text-align:center;background:linear-gradient(transparent,rgba(0,0,0,.75));text-shadow:0 0 2px #000}
`;
  const LG_ON_KEY = 'gi_lg_on_v1', LG_CFG_KEY = 'gi_lg_cfg_v1';
  let lgEnabled = (() => { try { return lsGet(LG_ON_KEY) !== '0'; } catch (e) { return true; } })();
  const LG_EFFECTS = [['fireworks', 'Fajerwerki'], ['sparks', 'Złote iskry spadające z góry'], ['confetti', 'Konfetti'], ['coins', 'Deszcz monet'], ['stars', 'Gwiazdki unoszące się w górę'], ['rays', 'Obracające się promienie światła'], ['shock', 'Fale uderzeniowe od banera'], ['flash', 'Błysk ekranu'], ['embers', 'Żar unoszący się z dołu'], ['snow', 'Śnieg / kryształki lodu'], ['lightning', 'Błyskawice'], ['knights', 'Rycerze z mieczami i tarczami'], ['lasers', 'Lasery (pokaz świetlny)'], ['explosions', 'Wybuchy'], ['casino', 'Kasyno – jednoręki bandyta 777'], ['fountain', 'Fontanna monet'], ['suits', 'Karty ♠ ♥ ♦ ♣'], ['meteors', 'Spadające gwiazdy (meteory)'], ['vortex', 'Portal – wir energii'], ['aurora', 'Zorza polarna'], ['matrix', 'Deszcz kodu (Matrix)'], ['chest', 'Skrzynia skarbów, która się otwiera'], ['slash', 'Cięcia mieczem przez ekran'], ['balloons', 'Balony'], ['fireflies', 'Świetliki'], ['frame', 'Pulsująca poświata brzegów ekranu'], ['crown', 'Spadająca korona'], ['banner', 'Baner „LEGENDA!” z nazwą przedmiotu']];
  const LG_PALS = {
    gold: { n: 'Złoty', ic: '🏆', g: 'linear-gradient(135deg,#3a2605,#ffc107)', cols: ['#ffd54f', '#ffb300', '#fff59d', '#ff7043', '#ffffff', '#ffe082'], ray: '255,214,90', fl: ['255,236,150', '255,170,0'], star: '#fff3a0', b: '#ffc107', gl: '255,193,7', h: ['#fff8c4', '#ffc107', '#ff8f00'], bg: ['60,38,4', '20,12,2'], tx: '#ffe9a8' },
    fire: { n: 'Ognisty', ic: '🔥', g: 'linear-gradient(135deg,#5a0a05,#ff6d00)', cols: ['#ff3d00', '#ff9100', '#ffd740', '#ff5252', '#fff3e0'], ray: '255,110,40', fl: ['255,170,90', '255,60,0'], star: '#ffcc80', b: '#ff5722', gl: '255,87,34', h: ['#fff3e0', '#ff9100', '#d50000'], bg: ['70,14,4', '24,5,2'], tx: '#ffccbc' },
    ice: { n: 'Lodowy', ic: '❄', g: 'linear-gradient(135deg,#06243a,#4fc3f7)', cols: ['#e1f5fe', '#81d4fa', '#29b6f6', '#b3e5fc', '#ffffff'], ray: '120,205,255', fl: ['200,240,255', '30,140,255'], star: '#e1f5fe', b: '#4fc3f7', gl: '79,195,247', h: ['#ffffff', '#81d4fa', '#0288d1'], bg: ['8,36,60', '3,12,24'], tx: '#b3e5fc' },
    nature: { n: 'Leśny', ic: '🌿', g: 'linear-gradient(135deg,#0a2a10,#66bb6a)', cols: ['#b9f6ca', '#69f0ae', '#00e676', '#ccff90', '#ffffff'], ray: '120,230,140', fl: ['190,255,200', '40,200,90'], star: '#ccff90', b: '#66bb6a', gl: '102,187,106', h: ['#f1ffe0', '#69f0ae', '#2e7d32'], bg: ['10,44,18', '3,16,6'], tx: '#c8f7cf' },
    magic: { n: 'Magiczny', ic: '🔮', g: 'linear-gradient(135deg,#2a0a4a,#b388ff)', cols: ['#e1bee7', '#b388ff', '#7c4dff', '#ea80fc', '#ffffff'], ray: '190,140,255', fl: ['225,190,255', '110,60,230'], star: '#f3e5ff', b: '#b388ff', gl: '179,136,255', h: ['#ffffff', '#ce93d8', '#651fff'], bg: ['44,16,80', '14,5,28'], tx: '#e1c8ff' },
    rainbow: { n: 'Tęczowy', ic: '🌈', g: 'linear-gradient(135deg,#ff5252,#ffd740,#69f0ae,#40c4ff,#e040fb)', cols: ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ff9100'], ray: '255,255,255', fl: ['255,255,255', '255,120,200'], star: '#ffffff', b: '#e040fb', gl: '224,64,251', h: ['#ff5252', '#ffd740', '#40c4ff'], bg: ['34,22,58', '12,8,24'], tx: '#fff', conf: ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ffffff', '#ff9100'] },
    neon: { n: 'Neonowy', ic: '💠', g: 'linear-gradient(135deg,#00202a,#00e5ff,#ff00e5)', cols: ['#00e5ff', '#ff00e5', '#76ff03', '#ffffff', '#18ffff'], ray: '0,229,255', fl: ['120,255,255', '255,0,229'], star: '#b9ffff', b: '#00e5ff', gl: '0,229,255', h: ['#ffffff', '#00e5ff', '#d500f9'], bg: ['2,24,34', '1,8,14'], tx: '#b9fbff' },
    rose: { n: 'Różowy', ic: '🌸', g: 'linear-gradient(135deg,#4a0a2a,#ff80ab)', cols: ['#ffd1dc', '#ff80ab', '#f48fb1', '#ffffff', '#ff4081'], ray: '255,150,190', fl: ['255,210,225', '255,64,129'], star: '#ffe4ec', b: '#ff80ab', gl: '255,128,171', h: ['#ffffff', '#ff80ab', '#c2185b'], bg: ['70,12,40', '26,4,14'], tx: '#ffd1e0' }
  };
  const LG_PRESETS = [
    ['mini', 'Skromny', '✨', 'linear-gradient(160deg,#3a2a05,#c79a1a)', { fx: ['banner', 'flash'], dur: 4, snd: 'chime', sound: true }],
    ['def', 'Domyślny', '🎆', 'linear-gradient(160deg,#1a1040,#ffb300)', { fx: ['fireworks', 'sparks', 'rays', 'shock', 'flash', 'banner'], dur: 5, snd: 'fanfare', sound: true }],
    ['party', 'Impreza', '🎉', 'linear-gradient(135deg,#ff6fa8,#ffd54f,#69f0ae,#4fc3f7)', { fx: ['fireworks', 'confetti', 'coins', 'stars', 'rays', 'shock', 'flash', 'banner'], dur: 7, snd: 'fanfare', sound: true }],
    ['fw', 'Fajerwerki', '🎇', 'radial-gradient(circle at 50% 40%,#ff7043,#0a0a2a 75%)', { fx: ['fireworks', 'banner'], dur: 6, snd: 'fanfare', sound: true }],
    ['gold', 'Złoty deszcz', '🪙', 'linear-gradient(#3a2605,#f9a825)', { fx: ['sparks', 'coins', 'banner'], dur: 6, snd: 'bell', sound: true }],
    ['conf', 'Konfetti', '🎊', 'linear-gradient(135deg,#e040fb,#40c4ff,#ffd740)', { fx: ['confetti', 'banner'], dur: 5, snd: 'ping2', sound: true }],
    ['light', 'Światło', '☀', 'radial-gradient(circle,#fff3b0,#b87a00 75%)', { fx: ['rays', 'shock', 'flash', 'banner'], dur: 5, snd: 'chime', sound: true }],
    ['night', 'Gwiezdna noc', '🌠', 'linear-gradient(#050818,#2a3a8a)', { fx: ['stars', 'sparks', 'banner'], dur: 6, snd: 'chime', sound: true }],
    ['king', 'Królewski', '👑', 'linear-gradient(160deg,#3a0a5a,#ffc107)', { fx: ['rays', 'coins', 'fireworks', 'banner'], dur: 7, snd: 'fanfare', sound: true }],
    ['epic', 'Epicki', '⚡', 'linear-gradient(160deg,#0a0a1a,#ff3d00,#ffd54f)', { fx: ['fireworks', 'confetti', 'coins', 'stars', 'sparks', 'rays', 'shock', 'flash', 'banner'], dur: 10, snd: 'fanfare', sound: true, vol: 0.7 }],
    ['quiet', 'Cichy', '🔇', 'linear-gradient(#1a2530,#556a7a)', { fx: ['sparks', 'stars', 'banner'], dur: 4, snd: 'none', sound: false }],
    ['rand', 'Losowy', '🎲', 'linear-gradient(135deg,#d33,#dd3,#3d3,#33d)', { fx: ['banner'], random: true, randPal: true, dur: 6, snd: 'fanfare', sound: true }],
    ['casino', 'Kasyno 777', '🎰', 'linear-gradient(160deg,#2a0505,#d50000,#ffc107)', { fx: ['casino', 'fountain', 'flash', 'banner'], pal: 'gold', dur: 8, snd: 'fanfare', sound: true }],
    ['knights', 'Rycerze', '⚔', 'linear-gradient(160deg,#1c2430,#78909c,#ffc107)', { fx: ['knights', 'rays', 'sparks', 'banner'], pal: 'gold', dur: 7, snd: 'fanfare', sound: true }],
    ['lasers', 'Laserowa dyskoteka', '🔦', 'linear-gradient(135deg,#050014,#00e5ff,#ff00e5)', { fx: ['lasers', 'stars', 'shock', 'banner'], pal: 'neon', dur: 7, snd: 'ping2', sound: true }],
    ['boom', 'Wybuchy', '💥', 'linear-gradient(160deg,#1a0500,#ff3d00,#ffd740)', { fx: ['explosions', 'shock', 'flash', 'embers', 'banner'], pal: 'fire', dur: 6, snd: 'alarm', sound: true }],
    ['cosmos', 'Kosmos', '☄', 'linear-gradient(160deg,#05001a,#4527a0,#ea80fc)', { fx: ['meteors', 'stars', 'rays', 'banner'], pal: 'magic', dur: 7, snd: 'chime', sound: true }],
    ['jackpot', 'Jackpot', '💰', 'linear-gradient(160deg,#3a2605,#ffc107,#fff59d)', { fx: ['fountain', 'coins', 'sparks', 'flash', 'banner'], pal: 'gold', dur: 7, snd: 'ding', sound: true }],
    ['vegas', 'Las Vegas', '🃏', 'linear-gradient(135deg,#2a0030,#e040fb,#00e5ff)', { fx: ['casino', 'suits', 'lasers', 'banner'], pal: 'neon', dur: 8, snd: 'fanfare', sound: true }],
    ['siege', 'Oblężenie', '🏰', 'linear-gradient(160deg,#1c1410,#ff6d00,#78909c)', { fx: ['knights', 'explosions', 'embers', 'banner'], pal: 'fire', dur: 7, snd: 'alarm', sound: true }],
    ['portal', 'Portal', '🌀', 'linear-gradient(135deg,#12002a,#7c4dff,#00e5ff)', { fx: ['vortex', 'frame', 'banner'], pal: 'magic', dur: 7, snd: 'chime', sound: true }],
    ['aurora', 'Zorza polarna', '🌌', 'linear-gradient(160deg,#021a2a,#00e676,#7c4dff)', { fx: ['aurora', 'stars', 'fireflies', 'banner'], pal: 'ice', dur: 8, snd: 'chime', sound: true }],
    ['matrix', 'Matrix', '🟩', 'linear-gradient(160deg,#000,#003b12,#00e676)', { fx: ['matrix', 'frame', 'banner'], pal: 'nature', dur: 7, snd: 'ping2', sound: true }],
    ['chest', 'Skarbiec', '🧰', 'linear-gradient(160deg,#2a1406,#8d5524,#ffc107)', { fx: ['chest', 'sparks', 'flash', 'banner'], pal: 'gold', dur: 7, snd: 'fanfare', sound: true }],
    ['samurai', 'Samuraj', '🗡', 'linear-gradient(135deg,#1a0000,#d50000,#fff)', { fx: ['slash', 'shock', 'flash', 'banner'], pal: 'fire', dur: 6, snd: 'alarm', sound: true }],
    ['party2', 'Urodziny', '🎈', 'linear-gradient(135deg,#ff5252,#ffd740,#40c4ff)', { fx: ['balloons', 'confetti', 'banner'], pal: 'rainbow', dur: 8, snd: 'ping2', sound: true }],
    ['fairy', 'Wróżki', '🧚', 'linear-gradient(160deg,#06200c,#66bb6a,#fff59d)', { fx: ['fireflies', 'sparks', 'stars', 'banner'], pal: 'nature', dur: 8, snd: 'bell', sound: true }],
    ['crown', 'Koronacja', '👑', 'linear-gradient(160deg,#3a2605,#ffc107,#fff8c4)', { fx: ['crown', 'rays', 'sparks', 'banner'], pal: 'gold', dur: 7, snd: 'fanfare', sound: true }],
    ['red', 'Czerwony alarm', '🚨', 'linear-gradient(135deg,#200,#f00)', { fx: ['frame', 'lasers', 'lightning', 'banner'], pal: 'fire', dur: 6, snd: 'alarm', sound: true }],
    ['inferno', 'Piekielny żar', '🌋', 'linear-gradient(160deg,#2a0500,#ff3d00,#ffab00)', { fx: ['embers', 'fireworks', 'shock', 'flash', 'banner'], pal: 'fire', dur: 7, snd: 'alarm', sound: true }],
    ['blizz', 'Zamieć', '🌨', 'linear-gradient(#06243a,#b3e5fc)', { fx: ['snow', 'stars', 'rays', 'banner'], pal: 'ice', dur: 7, snd: 'chime', sound: true }],
    ['storm', 'Burza', '⛈', 'linear-gradient(160deg,#0a0a1a,#3949ab,#00e5ff)', { fx: ['lightning', 'shock', 'flash', 'banner'], pal: 'neon', dur: 6, snd: 'alarm', sound: true }],
    ['forest', 'Leśny szept', '🍀', 'linear-gradient(160deg,#04180a,#43a047)', { fx: ['sparks', 'stars', 'embers', 'banner'], pal: 'nature', dur: 6, snd: 'bell', sound: true }],
    ['arcane', 'Arkana', '🪄', 'linear-gradient(160deg,#12002a,#7c4dff,#ea80fc)', { fx: ['stars', 'fireworks', 'rays', 'shock', 'banner'], pal: 'magic', dur: 7, snd: 'chime', sound: true }],
    ['rb', 'Tęczowa gala', '🌈', 'linear-gradient(135deg,#ff5252,#ffd740,#69f0ae,#40c4ff,#e040fb)', { fx: ['fireworks', 'confetti', 'shock', 'flash', 'banner'], pal: 'rainbow', dur: 7, snd: 'ping2', sound: true }],
    ['cyber', 'Cyber neon', '🕹', 'linear-gradient(135deg,#00202a,#00e5ff,#ff00e5)', { fx: ['lightning', 'fireworks', 'rays', 'banner'], pal: 'neon', dur: 6, snd: 'fanfare', sound: true }],
    ['sakura', 'Sakura', '🌸', 'linear-gradient(160deg,#4a0a2a,#ff80ab,#ffd1dc)', { fx: ['confetti', 'stars', 'sparks', 'banner'], pal: 'rose', dur: 6, snd: 'chime', sound: true }]
  ];
  const KS_ON_KEY = 'gi_ks_on_v1', KS_CFG_KEY = 'gi_ks_cfg_v1', KS_RANK_KEY = 'gi_ks_rank_v1', KS_IMG_KEY = 'gi_ks_img_v1';
  let ksEnabled = (() => { try { return lsGet(KS_ON_KEY) === '1'; } catch (e) { return false; } })();
  // Statystyki ubić: kopiuje dane z okna gry „Świat → Twoje statystyki” i pokazuje je w ładniejszej formie z grafikami potworów, rangami i filtrami
  function buildKillStatsView() {
    let lastSig = '';
    const cfg = Object.assign({ mw: true, sort: 'lvl', rank: 'all', onlyDrop: false, shown: 60 }, readLS(KS_CFG_KEY, {}));
    const saveCfg = () => writeLS(KS_CFG_KEY, cfg);
    const RK = { n: ['Zwykły', '#b0bec5'], E: ['Elita', '#8bc34a'], E2: ['E2', '#ff9800'], E3: ['E3', '#ba68c8'], H: ['Heros', '#c39bff'], T: ['Tytan', '#ef5350'], K: ['Kolos', '#4fc3f7'], x: ['?', '#78909c'] };
    const PROF = { w: 'Wojownik', m: 'Mag', p: 'Paladyn', t: 'Tropiciel', h: 'Łowca', b: 'Tancerz ostrzy' };
    const ICON_KEY = 'gi_npcicon_v1';
    let hid = 0, D = { t: 0, rows: {} }, ranks = readLS(KS_RANK_KEY, {}), mwImgs = readLS(KS_IMG_KEY, {}), icons = readLS(ICON_KEY, {}), diag = '';
    const keyFor = id => 'gi_ks_v1_' + id;
    const saveD = () => { if (hid) writeLS(keyFor(hid), D); };
    const pair = x => { const m = /^(\d+)\s*\((\d+)\)$/.exec(x); return m ? [Number(m[1]), Number(m[2])] : null; };
    const isRow = r => {
      const ch = r.children; if (ch.length < 6 || ch.length > 9) return null;
      const t = [...ch].map(c => (c.textContent || '').replace(/\s+/g, ' ').trim());
      if (!t[0] || !/^\d{1,3}[a-z]?$/i.test(t[1])) return null;
      const u = pair(t[3]), h = pair(t[4]), l = pair(t[5]); if (!u || !h || !l) return null;
      return { name: t[0], lvl: parseInt(t[1], 10), prof: /[a-z]$/i.test(t[1]) ? t[1].slice(-1).toLowerCase() : '', wins: /^\d+$/.test(t[2].replace(/\s/g, '')) ? parseInt(t[2].replace(/\s/g, ''), 10) : null, uni: u, her: h, leg: l };
    };
    let lastHdr = null, harvesting = false, harvMsg = '';
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    async function harvest() {
      if (harvesting) return; harvesting = true;
      try {
        D.rows = {}; if (!scrape() || !lastHdr) { harvMsg = 'Otwórz w grze Świat → Twoje statystyki i spróbuj ponownie.'; return; }
        const rowEl = [...lastHdr.querySelectorAll('*')].find(x => isRow(x)); let sc = rowEl && rowEl.parentElement;
        while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight + 4)) sc = sc.parentElement;
        if (!sc) { harvMsg = 'Nie znalazłem przewijanej listy – wszystkie wiersze są już widoczne.'; return; }
        const orig = sc.scrollTop; sc.scrollTop = 0; await sleep(350); scrape();
        for (let i = 0; i < 500; i++) {
          const prev = sc.scrollTop; sc.scrollTop = prev + Math.max(40, sc.clientHeight * .8); await sleep(300); scrape(); harvMsg = 'Pobieram… ' + Object.keys(D.rows).length + ' wierszy';
          if (sc.scrollTop === prev || sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) { await sleep(300); scrape(); break; }
        }
        sc.scrollTop = orig; harvMsg = 'Gotowe: ' + Object.keys(D.rows).length + ' wierszy.'; D.full = Date.now(); saveD();
      } catch (e) { harvMsg = 'błąd: ' + e.message; } finally { harvesting = false; lastSig = ''; }
    }
    function scrape() {
      let hdr = null; try { hdr = document.evaluate("//*[normalize-space(text())='Nazwa potwora']", document, null, 9, null).singleNodeValue; } catch (e) { /* */ }
      if (!hdr || hdr.closest('.gi-float,#gi-panel') || hdr.offsetParent === null) { diag = 'okno „Twoje statystyki” niewidoczne (otwórz Świat → Twoje statystyki)'; return false; }
      let rows = [], a = hdr;
      for (let i = 0; i < 9 && a.parentElement; i++) { a = a.parentElement; rows = [...a.querySelectorAll('*')].map(isRow).filter(Boolean); if (rows.length) break; }
      diag = 'nagłówek znaleziony, wierszy w oknie: ' + rows.length; if (!rows.length) return false;
      lastHdr = a;
      let ch = 0;
      rows.forEach(r => { const k = normName(r.name) + '|' + r.lvl + '|' + r.prof + '|' + r.uni[1] + '|' + r.her[1] + '|' + r.leg[1], old = D.rows[k]; const nr = Object.assign({}, old || {}, r, { wins: r.wins != null ? r.wins : (old ? old.wins : 0) }); if (!old || JSON.stringify([old.wins, old.uni, old.her, old.leg]) !== JSON.stringify([nr.wins, nr.uni, nr.her, nr.leg])) ch++; D.rows[k] = nr; });
      D.t = Date.now(); if (ch) saveD(); if (cfg.auto !== false && !harvesting && (!D.full || Date.now() - D.full > 20 * 60000)) { D.full = Date.now(); setTimeout(harvest, 600); } return true;
    }
    const walkIcon = name => {
      const want = normName(name), roots = ['npcTplManager', 'npcIconManager', 'npcs', 'fakeNpcs'].map(k => safe(() => W.Engine[k], null)).filter(Boolean), seen = new Set(); let budget = 5000;
      const walk = (o, d) => { if (!o || typeof o !== 'object' || seen.has(o) || budget-- <= 0 || d > 4) return ''; seen.add(o); const nm = o.nick || o.name, ic = o.icon || o.img; if (typeof nm === 'string' && typeof ic === 'string' && ic && /\.(gif|png)$/i.test(ic) && normName(nm) === want) return ic; for (const k of Object.keys(o)) { let v; try { v = o[k]; } catch (e) { continue; } if (v && typeof v === 'object') { const r = walk(v, d + 1); if (r) return r; } } return ''; };
      for (const r of roots) { const f = walk(r, 0); if (f) return f; } return '';
    };
    const learnIcons = () => { const raw = safe(() => W.Engine.npcs.check(), null); if (!raw) return; let ch = false; Object.values(raw).forEach(n => { const d = (n && n.d) ? n.d : n; if (d && d.nick && d.icon && !icons[normName(d.nick)]) { icons[normName(d.nick)] = d.icon; ch = true; } }); if (ch) writeLS(ICON_KEY, icons); };
    const iconOf = name => { const k = normName(name); if (icons[k]) return icons[k]; const f = walkIcon(name); if (f) { icons[k] = f; writeLS(ICON_KEY, icons); } return f; };
    const RMAP = [[/tytan/, 'T'], [/kolos/, 'K'], [/heros/, 'H'], [/elita iii/, 'E3'], [/elita ii/, 'E2'], [/elita/, 'E'], [/zwykł/, 'n']];
    let rqBusy = false;
    async function rankStep() {
      if (rqBusy || !cfg.mw || !ksEnabled) return;
      const r = Object.values(D.rows).filter(x => !ranks[normName(x.name) + '|' + x.lvl]).sort((a, b) => b.lvl - a.lvl)[0]; if (!r) return;
      rqBusy = true; const k = normName(r.name) + '|' + r.lvl;
      try { const res = await mwSearch(r.name, r.lvl); const m = res.matches[0]; const rk = m && m.rank ? (RMAP.find(([re]) => re.test(m.rank)) || [0, 'x'])[1] : 'x'; ranks[k] = rk; writeLS(KS_RANK_KEY, ranks); if (m && m.img) { mwImgs[normName(r.name)] = m.img; writeLS(KS_IMG_KEY, mwImgs); } }
      catch (e) { ranks[k] = ranks[k] || null; if (!ranks[k]) delete ranks[k]; diag = 'MargoWorld: ' + (e && e.message || e); }
      rqBusy = false;
    }
    setInterval(() => { try { if (ksEnabled) rankStep(); } catch (e) { /* */ } }, 1700);
    setInterval(() => {
      try {
        if (!ksEnabled) return;
        const id = safe(() => W.Engine.hero.d.id, 0); if (!id) return;
        if (id !== hid) { hid = id; const v = readLS(keyFor(id), null); D = v && v.rows ? v : { t: 0, rows: {} }; }
        learnIcons(); scrape();
      } catch (e) { diag = 'błąd: ' + e.message; }
    }, 1500);

    if (!document.getElementById('gi-ks-css')) { const st = document.createElement('style'); st.id = 'gi-ks-css'; st.textContent = `
.gi-ks{font:12px/1.35 Arial,sans-serif;color:#dfe9ef;padding:8px;min-width:520px;max-width:760px}
.gi-ks .ks-sum{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.gi-ks .ks-t{border:1px solid #2b6c8a;border-radius:7px;background:linear-gradient(160deg,#10293a,#0a1822);padding:5px 3px;text-align:center}
.gi-ks .ks-t b{display:block;font-size:17px;color:var(--c,#fff);font-variant-numeric:tabular-nums}.gi-ks .ks-t span{font-size:10px;color:#9fc3d6}
.gi-ks .ks-bar{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:8px 0 4px}
.gi-ks .ks-chip{border:1px solid var(--c,#546e7a);color:var(--c,#cfd8dc);border-radius:11px;padding:1px 8px;cursor:pointer;font-size:11px;background:#0b1620;user-select:none}
.gi-ks .ks-chip.on{background:var(--c,#546e7a);color:#101820;font-weight:bold}
.gi-ks .ks-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:6px;margin-top:6px}
.gi-ks .ks-c{display:flex;gap:7px;border:1px solid var(--c);border-radius:7px;background:linear-gradient(160deg,color-mix(in srgb,var(--c) 18%,#0b141c),#0b141c);padding:6px;min-width:0}
.gi-ks .ks-c .nm{font-weight:bold;color:var(--c);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gi-ks .ks-c .sb{font-size:10px;color:#9fb4c0}
.gi-ks .ks-d{display:flex;gap:4px;margin-top:3px}.gi-ks .ks-d span{flex:1;text-align:center;border-radius:4px;padding:1px 0;font-size:11px;font-variant-numeric:tabular-nums;background:#0a1117;border:1px solid var(--q);color:var(--q)}
.gi-ks .ks-d span.z{opacity:.35}
.gi-ks .ks-st{color:#78909c;font-size:10px;margin:2px 0}
`; document.head.append(st); }
    const root = el('div', { className: 'gi-ks' });
    const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    function render() {
      if (!ksEnabled) return;
      const all = Object.values(D.rows); const q = normName(search.value);
      const tagOf = r => ranks[normName(r.name) + '|' + r.lvl] || 'x';
      let list = all.filter(r => (!q || normName(r.name).includes(q)) && (cfg.rank === 'all' || tagOf(r) === cfg.rank) && (!cfg.onlyDrop || r.uni[0] + r.her[0] + r.leg[0] > 0));
      const sorters = { lvl: (a, b) => b.lvl - a.lvl, wins: (a, b) => b.wins - a.wins, uni: (a, b) => b.uni[0] - a.uni[0], her: (a, b) => b.her[0] - a.her[0], leg: (a, b) => b.leg[0] - a.leg[0], name: (a, b) => a.name.localeCompare(b.name, 'pl') };
      list.sort(sorters[cfg.sort] || sorters.lvl);
      const sum = f => all.reduce((s, r) => s + f(r), 0);
      const tile = (v, l, c) => el('div', { className: 'ks-t', style: c ? '--c:' + c : '' }, el('b', { textContent: num(v) }), el('span', { textContent: l }));
      const top = el('div', { className: 'ks-sum' }, tile(all.length, 'Potwory'), tile(sum(r => r.wins), 'Zwycięstwa'), tile(sum(r => r.uni[0]), 'Unikatowe', '#ffd54f'), tile(sum(r => r.her[0]), 'Heroiczne', '#4fc3f7'), tile(sum(r => r.leg[0]), 'Legendarne', '#ff7a1a'));
      const chip = (k, l, c) => { const e = el('span', { className: 'ks-chip' + (cfg.rank === k ? ' on' : ''), textContent: l, style: c ? '--c:' + c : '' }); e.addEventListener('click', () => { cfg.rank = k; saveCfg(); render(); }); return e; };
      const bar = el('div', { className: 'ks-bar' }, chip('all', 'Wszystkie'), ...['n', 'E', 'E2', 'E3', 'H', 'T', 'K', 'x'].map(k => chip(k, RK[k][0], RK[k][1])));
      const sortSel = isolate(el('select', {})); [['lvl', 'Poziom'], ['wins', 'Zwycięstwa'], ['uni', 'Unikaty'], ['her', 'Heroiki'], ['leg', 'Legendy'], ['name', 'Nazwa']].forEach(([v, l]) => sortSel.append(el('option', { value: v, textContent: 'Sortuj: ' + l, selected: cfg.sort === v }))); sortSel.addEventListener('change', () => { cfg.sort = sortSel.value; saveCfg(); render(); });
      const od = isolate(el('input', { type: 'checkbox', checked: !!cfg.onlyDrop })); od.addEventListener('change', () => { cfg.onlyDrop = od.checked; saveCfg(); render(); });
      const ctl = el('div', { className: 'ks-bar' }, search, sortSel, el('label', {}, od, ' tylko z dropem'));
      const unk = Object.values(D.rows).filter(r => !ranks[normName(r.name) + '|' + r.lvl]).length;
      const hv = el('div', { className: 'ks-bar' }, el('button', { textContent: harvesting ? '⏳ Pobieram…' : '⟳ Pobierz całą tabelę z gry', title: 'Przewija listę w oknie gry (Świat → Twoje statystyki), żeby odczytać wszystkie wiersze', onclick: () => { harvest(); } }), el('span', { className: 'ks-st', textContent: harvMsg }));
      const st = el('div', { className: 'ks-st', textContent: D.t ? 'Dane z gry: ' + new Date(D.t).toLocaleString() + ' · pokazuję ' + Math.min(list.length, cfg.shown) + ' z ' + list.length + (unk && cfg.mw ? ' · ustalam rangi (' + unk + ' pozostało)…' : '') : 'Brak danych – otwórz w grze okno Świat → Twoje statystyki, a dodatek skopiuje tabelę.' });
      const cards = list.slice(0, cfg.shown).map(r => {
        const tg = tagOf(r), c = RK[tg][1], ic = iconOf(r.name);
        const pic = makeNpcPic([ic, mwImgs[normName(r.name)]].filter(Boolean), (PROF[r.prof] || '?')[0], 48, 48);
        const q2 = (v, col, l) => el('span', { className: v[0] ? '' : 'z', style: '--q:' + col, title: l + ': ' + v[0] + ' (łącznie ' + v[1] + ')', textContent: v[0] + ' (' + v[1] + ')' });
        return el('div', { className: 'ks-c', style: '--c:' + c }, pic, el('div', { style: 'flex:1;min-width:0' }, el('div', { className: 'nm', textContent: r.name, title: r.name }), el('div', { className: 'sb', textContent: r.lvl + (r.prof ? ' ' + r.prof : '') + ' · ' + RK[tg][0] + ' · zwycięstw: ' + num(r.wins || 0) }), el('div', { className: 'ks-d' }, q2(r.uni, '#ffd54f', 'Unikatowe'), q2(r.her, '#4fc3f7', 'Heroiczne'), q2(r.leg, '#ff7a1a', 'Legendarne'))));
      });
      const parts = [top, bar, ctl, hv, st, el('div', { className: 'ks-grid' }, ...cards)];
      if (list.length > cfg.shown) parts.push(el('div', { style: 'text-align:center;margin-top:6px' }, el('button', { textContent: 'Pokaż więcej', onclick: () => { cfg.shown += 60; saveCfg(); render(); } })));
      const focus = document.activeElement === search; const pos = search.selectionStart;
      root.replaceChildren(...parts); if (focus) { search.focus(); try { search.setSelectionRange(pos, pos); } catch (e) { /* */ } }
    }
    const search = isolate(el('input', { type: 'text', placeholder: 'Szukaj potwora…', style: 'flex:1;min-width:120px' })); search.addEventListener('input', () => { cfg.shown = 60; render(); });
    setInterval(() => { try { if (!ksEnabled || !root.isConnected) return; const sig = harvMsg + '|' + D.t + '|' + Object.keys(ranks).length + '|' + Object.keys(D.rows).length; if (sig !== lastSig) { lastSig = sig; render(); } } catch (e) { /* */ } }, 1200);
    const autoCb = isolate(el('input', { type: 'checkbox', checked: cfg.auto !== false })); autoCb.addEventListener('change', () => { cfg.auto = autoCb.checked; saveCfg(); });
    const mw = isolate(el('input', { type: 'checkbox', checked: !!cfg.mw })); mw.addEventListener('change', () => { cfg.mw = mw.checked; saveCfg(); });
    const out = isolate(el('textarea', { readOnly: true, rows: 3, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none' }));
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' },
      el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Kopiuje tabelę z gry (Świat → Twoje statystyki) i pokazuje ją z grafikami potworów, rangami i filtrami. Dane są pamiętane osobno dla każdej postaci; aby je odświeżyć, otwórz okno statystyk w grze.'),
      el('label', { style: 'display:block;margin:3px 0' }, autoCb, ' Pobieraj całą tabelę automatycznie po otwarciu okna statystyk w grze (co 20 min)'),
      el('label', { style: 'display:block;margin:3px 0' }, mw, ' Ustalaj rangi potworów (E, E2, heros, tytan…) z MargoWorld'),
      el('button', { textContent: '↺ Zapomnij rangi', style: 'margin-top:6px', onclick: () => { ranks = {}; writeLS(KS_RANK_KEY, ranks); render(); } }),
      el('button', { textContent: '🔍 Diagnoza', style: 'margin:6px 0 0 6px', onclick: () => { out.value = diag + '\nwierszy zapisanych: ' + Object.keys(D.rows).length + ', ikon w pamięci: ' + Object.keys(icons).length + ', rang: ' + Object.keys(ranks).length + ', grafik z MargoWorld: ' + Object.keys(mwImgs).length + '\nwiersz MargoWorld: ' + MW_LAST_ROW; out.style.display = 'block'; out.select(); } }), out);
    root.apply = () => { if (ksEnabled) render(); };
    render();
    return root;
  }
  const KC_ON_KEY = 'gi_kc_on_v1', KC_CFG_KEY = 'gi_kc_cfg_v1';
  let kcEnabled = (() => { try { return lsGet(KC_ON_KEY) === '1'; } catch (e) { return false; } })();
  // Licznik zabić i lootu: zlicza pokonanych przeciwników, łupy według rzadkości, złoto i doświadczenie (sesja, tempo na godzinę, top potworów, wykres)
  const RD_ON_KEY = 'gi_rd_on_v1', RD_CFG_KEY = 'gi_rd_cfg_v1';
  let rdEnabled = (() => { try { return lsGet(RD_ON_KEY) === '1'; } catch (e) { return false; } })();
  // Radar bossów: lista elit, herosów i tytanów na bieżącej mapie z odległością i kierunkiem (dane z Engine.npcs, tylko odczyt)
  function buildRadarView() {
    const cfg = Object.assign({ E: true, E2: true, E3: true, H: true, T: true, K: true, max: 6, sort: 'dist', bare: true, arrows: true, arrowMax: 3, arrowR: 80, pic: 44 }, readLS(RD_CFG_KEY, {}));
    const save = () => writeLS(RD_CFG_KEY, cfg);
    const TC = { E: '#8bc34a', E2: '#ff9800', E3: '#ba68c8', H: '#c39bff', T: '#ef5350', K: '#ff5252' };
    const ARR = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
    const TCOL = { game: ['#ffffff', '#d9b13a'], fantasy: ['#f1e3a6', '#c9b25a'], classic: ['#e1f5fe', '#4fc3f7'], crimson: ['#ff8a80', '#e0524a'], violet: ['#cdb8ff', '#9575ff'], gold: ['#ffe082', '#d4af37'], mono: ['#ffffff', '#9a9a9a'] };
    let colSig = '';
    function applyCols() {
      let [txt, acc] = TCOL[getTheme()] || TCOL.game;
      const g = readLS(GT_CFG_KEY, null);
      if (gtEnabled && g && g.theme !== 'none' && !g.sync && typeof g.h === 'number') { const sat = Math.max(30, Number(g.s) || 50); acc = `hsl(${g.h} ${sat}% 58%)`; txt = `hsl(${g.h} ${Math.round(sat * .45)}% 90%)`; }
      const sg = txt + acc; if (sg === colSig) return; colSig = sg;
      [document.getElementById('gi-rd-win'), document.getElementById('gi-rd-arrows')].forEach(n => { if (n) { n.style.setProperty('--rd-txt', txt); n.style.setProperty('--rd-acc', acc); } });
    }
    if (!document.getElementById('gi-rd-css')) {
      const st = document.createElement('style'); st.id = 'gi-rd-css';
      st.textContent = '#gi-rd-win.gi-rd-bare{background:none !important;border:0 !important;box-shadow:none !important;padding:0 !important;resize:none !important}#gi-rd-win.gi-rd-bare .gi-fhead{opacity:0;transition:opacity .2s;background:rgba(0,0,0,.6) !important}#gi-rd-win.gi-rd-bare:hover .gi-fhead{opacity:1}#gi-rd-win.gi-rd-bare .gi-fbody{background:none !important}.gi-rd-t{color:var(--rd-txt,#fff);text-shadow:0 0 2px #000,0 0 4px #000,1px 1px 1px #000}.gi-rd-p{border:2px solid var(--rd-acc,#d9b13a) !important;box-shadow:0 0 5px #000 !important;border-radius:6px !important;background:rgba(0,0,0,.35) !important}.gi-rd-w{will-change:transform}';
      document.head.append(st);
    }
    const head = el('div', { className: 'gi-rd-t', style: 'font-size:11px;opacity:.85;padding:2px 4px' });
    const list = el('div', { style: 'min-width:150px' });
    const root = el('div', { style: 'padding:2px;font-size:12px' }, head, list);
    let sig = '', refs = [], dbg = {}, last = null;
    function scan() {
      const raw = safe(() => W.Engine.npcs.check(), null), h = safe(() => W.Engine.hero.d, null);
      if (!raw || !h || typeof h.x !== 'number') return null;
      const out = []; dbg = { npc: 0, zWt: 0, wtPrzyklad: [] };
      Object.values(raw).forEach(wo => {
        const n = (wo && wo.d) ? wo.d : wo;
        if (n && n.nick) { dbg.npc++; if (n.wt >= 1) dbg.zWt++; if (dbg.wtPrzyklad.length < 4) dbg.wtPrzyklad.push(n.nick + ':' + n.wt); }
        if (!n || !n.nick || typeof n.x !== 'number' || !(n.wt >= 1)) return;
        const tag = TAG_BY_CAT[catByWt(n.wt)] || (n.wt >= 120 ? 'K' : ''); if (!tag || cfg[tag] === false) return;
        out.push({ k: n.nick + '|' + (n.id != null ? n.id : n.x + ',' + n.y), nick: n.nick, lvl: n.lvl || 0, tag, x: n.x, y: n.y, live: n, w: (wo && typeof wo.draw === 'function') ? wo : null, icon: n.icon || n.img || '', wt: n.wt });
      });
      return { h, out };
    }
    function tick() {
      const w = document.getElementById('gi-rd-win'); if (w) w.classList.toggle('gi-rd-bare', !!cfg.bare); applyCols();
      if (!rdEnabled || document.hidden) return;
      const r = scan(); if (!r) { head.textContent = 'Brak danych mapy (walka?)'; last = null; return; }
      const { h, out } = r, map = safe(() => W.Engine.map.d.name, '');
      out.forEach(o => { const dx = o.x - h.x, dy = o.y - h.y; o.d = Math.hypot(dx, dy); o.a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)); });
      const rk = { K: 6, T: 5, H: 4, E3: 3, E2: 2, E: 1 };
      out.sort((a, b) => cfg.sort === 'rank' ? (rk[b.tag] - rk[a.tag]) || a.d - b.d : a.d - b.d);
      last = out;
      const shown = out.slice(0, cfg.max);
      head.textContent = out.length ? (map ? map + ' · ' : '') + out.length + ' na mapie' : (map ? map + ' · ' : '') + 'brak elit i herosów (npc: ' + dbg.npc + ', z rangą: ' + dbg.zWt + (dbg.npc && !dbg.zWt ? '; wt: ' + dbg.wtPrzyklad.join(', ') : '') + ')';
      const ns = shown.map(o => o.k).join(',') + '|' + cfg.pic;
      if (ns !== sig) {
        sig = ns; refs = []; list.replaceChildren();
        shown.forEach(o => {
          const pic = makeNpcPic(o.icon, o.tag, cfg.pic, cfg.pic), dist = el('b', { className: 'gi-rd-t', style: 'min-width:46px;text-align:right;color:var(--rd-acc,#d9b13a)' }), arr = el('span', { className: 'gi-rd-t', style: 'font-size:20px;width:22px;text-align:center;color:var(--rd-acc,#d9b13a)' });
          pic.classList.add('gi-rd-p');
          const row = el('div', { style: 'display:flex;align-items:center;gap:6px;padding:2px 2px' + (cfg.bare ? '' : ';border-bottom:1px solid #fff1') }, pic,
            el('div', { style: 'flex:1;min-width:0' }, el('div', { className: 'gi-rd-t', style: 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:bold' }, el('span', { style: 'color:' + (TC[o.tag] || '#fff') }, '[' + o.tag + '] '), o.nick), el('div', { className: 'gi-rd-t', style: 'font-size:10px;opacity:.8' }, o.lvl ? o.lvl + ' lvl' : '')), arr, dist);
          list.append(row); refs.push({ dist, arr });
        });
      }
      shown.forEach((o, i) => { const f = refs[i]; if (!f) return; f.dist.textContent = o.d < 1 ? 'tu' : Math.round(o.d) + ' kr.'; f.arr.textContent = o.d < 1 ? '●' : ARR[((o.a % 8) + 8) % 8]; });
      if (!shown.length && !list.firstChild) list.append(el('div', { className: 'gi-rd-t', style: 'padding:4px;color:#b0bec5' }, 'Spokojnie – nic groźnego w pobliżu.'));
    }
    setInterval(() => { try { tick(); } catch (e) { /* */ } }, 500);
    // strzałki przy postaci, prowadzące do najbliższych bossów
    const lay = el('div', { id: 'gi-rd-arrows', style: 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;display:none' });
    const pool = new Map();
    const place = () => {
      const g = document.querySelector('.game-layer');
      if (!g || !g.parentElement) { if (lay.parentElement !== document.body) document.body.append(lay); lay.style.zIndex = '40'; return; }
      const z = parseInt(getComputedStyle(g).zIndex, 10), zs = isNaN(z) ? 'auto' : String(z);
      if (lay.previousElementSibling !== g || lay.dataset.z !== zs) { g.after(lay); lay.dataset.z = zs; lay.style.zIndex = zs; }
    };
    // Płynność: pozycje strzałek są liczone w momencie, gdy gra rysuje Twoją postać (ta sama klatka, zero opóźnienia),
    // a kierunek bierze się z faktycznych pozycji na ekranie (postać i potwór), nie z kafelków – dzięki temu bez skoków.
    const NPCB = new Map(); let dom = { t: 0, gc: null, box: null }, rc = null, wantL = [], setT = 0, plT = 0;
    function setup() {
      const nowT = performance.now();
      if (!rdEnabled || !cfg.arrows || !last || inBattle() || document.hidden) { lay.style.display = 'none'; wantL = []; return; }
      if (nowT - dom.t > 500 || !dom.box || !dom.box.isConnected) { const ly = document.querySelector('.game-layer'), gc = document.querySelector('#GAME_CANVAS') || (ly && ly.querySelector('canvas')); dom = { t: nowT, gc, box: gc || ly }; }
      const h = safe(() => W.Engine.hero.d, null); hookHero();
      if (!dom.box || !h) { lay.style.display = 'none'; wantL = []; return; }
      rc = dom.box.getBoundingClientRect(); if (rc.width < 50) { lay.style.display = 'none'; wantL = []; return; }
      if (nowT - plT > 800) { plT = nowT; place(); applyCols(); }
      lay.style.display = '';
      wantL = last.filter(o => { o.dd = Math.hypot(o.live.x - h.x, o.live.y - h.y); o.tang = Math.atan2(o.live.y - h.y, o.live.x - h.x); return o.dd >= 2; }).slice(0, cfg.arrowMax);
      const keep = new Set();
      wantL.forEach((o, ix) => {
        keep.add(o.k); o.ix = ix;
        if (o.w && !hasHk(o.w, 'lt0')) hookDraw(o.w, b => { NPCB.set(o.k, { b, t: performance.now() }); }, 'lt0');
        let f = pool.get(o.k);
        if (!f) {
          const arrow = el('div', { className: 'gi-rd-t', textContent: '➤', style: 'position:absolute;left:0;top:0;font-size:28px;line-height:28px;color:var(--rd-acc,#d9b13a)' });
          const pic = makeNpcPic(o.icon, o.tag, 34, 34); pic.classList.add('gi-rd-p'); pic.style.borderRadius = '50%';
          const lab = el('div', { className: 'gi-rd-t', style: 'position:absolute;left:0;top:0;font:bold 11px Arial,sans-serif;white-space:nowrap' });
          const pw = el('div', { style: 'position:absolute;left:0;top:0' }, pic);
          const wrap = el('div', { className: 'gi-rd-w', style: 'position:absolute;left:0;top:0' }, arrow, pw, lab); lay.append(wrap);
          f = { wrap, arrow, pw, lab, ang: o.tang }; pool.set(o.k, f);
        }
        f.o = o;
      });
      pool.forEach((f, k) => { if (!keep.has(k)) { f.wrap.remove(); pool.delete(k); NPCB.delete(k); } });
    }
    function paint() {
      if (!wantL.length || !rc) return;
      const nowT = performance.now(), hb = (HERO_SEEN.b && nowT - HERO_SEEN.t < 600) ? HERO_SEEN.b : null;
      const sc = rc.width / ((hb && hb.cw) || (dom.gc && dom.gc.width) || rc.width), hx = hb ? rc.left + hb.x * sc : rc.left + rc.width / 2, hy = hb ? rc.top + (hb.top + hb.bot) / 2 * sc : rc.top + rc.height / 2, R0 = cfg.arrowR;
      wantL.forEach(o => {
        const f = pool.get(o.k); if (!f) return;
        const nb = NPCB.get(o.k); let ang = o.tang, dist = o.dd;
        if (nb && nowT - nb.t < 200) { const nx = rc.left + nb.b.x * sc, ny = rc.top + (nb.b.top + nb.b.bot) / 2 * sc, ddx = nx - hx, ddy = ny - hy; if (Math.hypot(ddx, ddy) > 8) { ang = Math.atan2(ddy, ddx); } }
        const R = R0 + o.ix * 24, c = Math.cos(ang), s2 = Math.sin(ang);
        f.wrap.style.transform = `translate(${hx.toFixed(1)}px,${hy.toFixed(1)}px)`;
        f.arrow.style.transform = `translate(${(c * R * .6 - 14).toFixed(1)}px,${(s2 * R * .6 - 14).toFixed(1)}px) rotate(${ang.toFixed(3)}rad)`;
        f.pw.style.transform = `translate(${(c * R - 17).toFixed(1)}px,${(s2 * R - 17).toFixed(1)}px)`;
        const t = Math.round(dist) + ' kr.'; if (f.lt !== t) { f.lt = t; f.lab.textContent = t; }
        f.lab.style.transform = `translate(${(c * R - 16).toFixed(1)}px,${(s2 * R + 20).toFixed(1)}px)`;
      });
    }
    HERO_SEEN.cbs.push(paint);
    setInterval(() => { try { setup(); } catch (e) { /* */ } }, 120);
    (function fb(ts) { giRaf(fb); if (performance.now() - HERO_SEEN.t > 120) { try { paint(); } catch (e) { /* */ } } })();
    const mk = (k, label) => { const c = isolate(el('input', { type: 'checkbox', checked: cfg[k] !== false })); c.addEventListener('change', () => { cfg[k] = c.checked; save(); sig = ''; }); return el('label', { style: 'display:inline-block;margin:2px 8px 2px 0' }, c, ' ' + label); };
    const mkB = (k, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[k] })); c.addEventListener('change', () => { cfg[k] = c.checked; save(); sig = ''; }); return el('label', { style: 'display:block;margin:3px 0' }, c, ' ' + label); };
    const num = (k, min, max, step, label) => { const v = el('span', { textContent: String(cfg[k]), style: 'color:#90a4ae;margin-left:6px' }), i = isolate(el('input', { type: 'range', min, max, step, value: cfg[k] })); i.addEventListener('input', () => { cfg[k] = Number(i.value); v.textContent = i.value; save(); sig = ''; }); return el('div', { style: 'margin:4px 0' }, el('div', {}, label, v), i); };
    const sortSel = isolate(el('select', {}, el('option', { value: 'dist', textContent: 'od najbliższych' }), el('option', { value: 'rank', textContent: 'od najgroźniejszych' }))); sortSel.value = cfg.sort; sortSel.addEventListener('change', () => { cfg.sort = sortSel.value; save(); sig = ''; });
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Pokazuje elity, herosy i tytanów z obecnej mapy: obrazki potworów w oknie bez tła oraz strzałki przy Twojej postaci, które wskazują drogę do najbliższych. Tylko odczyt – nic nie klika za Ciebie. Okno przeciągniesz, łapiąc je za górną krawędź (pojawia się po najechaniu).'),
      el('div', {}, mk('E', 'E'), mk('E2', 'E2'), mk('E3', 'E3'), mk('H', 'Herosi'), mk('T', 'Tytani'), mk('K', 'Kolosy')),
      mkB('bare', 'Okno bez tła i ramki'), mkB('arrows', 'Strzałki przy mojej postaci'), num('arrowMax', 1, 6, 1, 'Ile strzałek naraz'), num('arrowR', 40, 160, 5, 'Odległość strzałek od postaci (px)'), num('pic', 28, 72, 2, 'Rozmiar obrazków potworów'), num('max', 3, 20, 1, 'Maks. potworów w oknie'), el('div', {}, 'Kolejność: ', sortSel));
    return root;
  }
  const QT_ON_KEY = 'gi_qt_on_v1', QT_CFG_KEY = 'gi_qt_cfg_v1';
  let qtEnabled = (() => { try { return lsGet(QT_ON_KEY) === '1'; } catch (e) { return false; } })();
  // Podgląd questów: lista questów do wyboru i pasek postępu (np. 50/100 = 50%). Dane z Engine / okna gry (tylko odczyt).
  function buildQuestView() {
    const cfg = Object.assign({ sel: '', all: false, onlyOpen: true, scale: 0.75 }, readLS(QT_CFG_KEY, {}));
    const save = () => writeLS(QT_CFG_KEY, cfg);
    const CUR = ['cur', 'current', 'count', 'have', 'progress', 'done', 'val', 'value', 'now', 'killed', 'collected', 'c'];
    const MAX = ['max', 'need', 'needed', 'required', 'goal', 'total', 'target', 'all', 'amount', 'limit', 'm'];
    const num = v => (typeof v === 'number' && isFinite(v)) ? v : (typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : null);
    const strip = t => String(t == null ? '' : t).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const pairIn = t => { const m = /(\d+)\s*\/\s*(\d+)/.exec(String(t || '')); return m ? [Number(m[1]), Number(m[2])] : null; };
    function objOf(o) {
      if (o == null) return null;
      if (typeof o === 'string') { const pr = pairIn(o); return { text: strip(o).replace(/\(?\s*\d+\s*\/\s*\d+\s*\)?/, '').trim(), cur: pr ? pr[0] : null, max: pr ? pr[1] : null }; }
      if (typeof o !== 'object') return null;
      let cur = null, max = null; for (const k of CUR) { const v = num(o[k]); if (v != null) { cur = v; break; } } for (const k of MAX) { const v = num(o[k]); if (v != null) { max = v; break; } }
      const text = strip(o.text || o.desc || o.description || o.name || o.title || o.label || '');
      if (cur == null || max == null) { const pr = pairIn(text); if (pr) { cur = pr[0]; max = pr[1]; } }
      const done = o.done === true || o.completed === true || o.finished === true;
      return { text: text.replace(/\(?\s*\d+\s*\/\s*\d+\s*\)?/, '').trim(), cur, max, done };
    }
    function fromQuest(q, idx) {
      if (!q || typeof q !== 'object') return null;
      const nm0 = [q.name, q.title, q.n, q.label].find(v => typeof v === 'string' && v);
      const name = strip(nm0 || '');
      if (!name || /function\s*\(|=>/.test(name)) return null;
      let list = null; for (const k of ['tasks', 'goals', 'objectives', 'steps', 'needs', 'targets', 'conditions', 'stages', 'parts']) { const v = q[k]; if (Array.isArray(v)) { list = v; break; } if (v && typeof v === 'object') { list = Object.values(v); break; } }
      let objs = (list || []).map(objOf).filter(Boolean);
      if (!objs.length) { const o = objOf(q); const txt = strip(q.desc || q.description || q.text || q.content || ''); if (o && o.max) objs = [{ text: txt.slice(0, 80), cur: o.cur, max: o.max, done: o.done }]; else { const pr = pairIn(txt); if (pr) objs = [{ text: txt.replace(/\(?\s*\d+\s*\/\s*\d+\s*\)?/, '').trim().slice(0, 80), cur: pr[0], max: pr[1] }]; } }
      const tracked = !!(q.tracked || q.track || q.watched || q.watch || q.selected || q.active || q.followed);
      const finished = q.finished === true || q.completed === true || q.done === true || q.end === true;
      return { id: String(q.id != null ? q.id : (q._id != null ? q._id : name + idx)), name, objs, tracked, finished };
    }
    function engineQuests() {
      const E = W.Engine; if (!E) return [];
      const out = [], seenN = new Set();
      const take = v => { if (!v) return; const arr = Array.isArray(v) ? v : (typeof v === 'object' ? Object.values(v) : []); arr.forEach((q, i) => { const qq = (q && q.d && typeof q.d === 'object' && !q.name) ? q.d : q; const r = fromQuest(qq, i); if (r && !seenN.has(r.id)) { seenN.add(r.id); out.push(r); } }); };
      Object.keys(E).filter(k => /quest|task|zadan/i.test(k)).forEach(k => {
        let v; try { v = E[k]; } catch (e) { return; }
        if (!v) return;
        take(v); if (typeof v === 'object') { ['quests', 'list', 'questList', 'data', 'items', 'tracked', 'log', 'active', 'all'].forEach(sub => { try { take(v[sub]); } catch (e) { /* */ } }); ['getQuests', 'getAll', 'getList', 'getTracked', 'getActive'].forEach(fn => { try { if (typeof v[fn] === 'function') take(v[fn]()); } catch (e) { /* */ } }); }
      });
      return out.filter(q => q.name);
    }
    function domQuests() {
      const out = [], seenN = new Set();
      document.querySelectorAll('[class*="quest" i]').forEach(n => {
        if (n.closest('.gi-float,#gi-panel') || n.offsetParent === null) return;
        const t = strip(n.innerText || n.textContent || ''); if (!t || t.length > 400 || !/\d+\s*\/\s*\d+|\d+\s*%/.test(t)) return;
        if ([...n.querySelectorAll('[class*="quest" i]')].some(c => c !== n && c.offsetParent !== null && /\d+\s*\/\s*\d+/.test(c.textContent || ''))) return;
        const lines = (n.innerText || '').split('\n').map(strip).filter(Boolean); const name = lines[0] || ''; if (!name || seenN.has(name)) return; seenN.add(name);
        const objs = lines.slice(1).map(objOf).filter(o => o && (o.max || o.text)); const pm = /(\d+)\s*%/.exec(t);
        out.push({ id: 'dom:' + name, name, objs: objs.length ? objs : (pm ? [{ text: '', cur: Number(pm[1]), max: 100 }] : []), tracked: false, finished: false });
      });
      return out;
    }
    // Dziennik Zadań gry: bloki .one-new-quests (nazwa, poziom, lokacja, opis, cele z licznikiem typu „Zabij: Leśne driady (0/250)”)
    let lastWin = [], lastWinAt = 0;
    function journalQuests() {
      const root = document.querySelector('.quest-window'); if (!root) return null;
      let nodes = [...root.querySelectorAll('.active-quests-tab .one-new-quests')];
      if (!nodes.length) nodes = [...root.querySelectorAll('.one-new-quests')].filter(n => !n.closest('.available-quests-tab,.finished-quests-tab,.all-quests-tab'));
      if (!nodes.length) return null;
      const out = [], seenId = new Set();
      nodes.forEach((n, i) => {
        const idm = /quest-id-(\d+)/.exec(n.className || ''), id = idm ? idm[1] : 'j' + i; if (seenId.has(id)) return; seenId.add(id);
        const nm = strip((n.querySelector('.quest-name') || {}).textContent), lv = strip((n.querySelector('.quest-level') || {}).textContent).replace(/[()]/g, '');
        if (!nm) return;
        const texts = [], all = [...n.querySelectorAll('*')].filter(x => pairIn(x.textContent) && ![...x.children].some(c => pairIn(c.textContent)));
        all.forEach(x => { const t = strip(x.textContent); if (t && !texts.includes(t)) texts.push(t); });
        const objs = texts.map(objOf).filter(o => o && o.max);
        out.push({ id: 'j' + id, name: nm + (lv ? '  [' + lv + ']' : ''), objs, tracked: false, finished: !!n.closest('.finished-quests-tab') });
      });
      return out;
    }
    const readAll = () => {
      let q = null; try { q = journalQuests(); } catch (e) { /* */ }
      if (q && q.length) { lastWin = q; lastWinAt = Date.now(); return q; }
      if (lastWin.length) return lastWin;
      try { q = engineQuests(); } catch (e) { q = []; }
      if (!q.length) { try { q = domQuests(); } catch (e) { /* */ } }
      return q;
    };
    const pctOf = q => {
      const w = q.objs.filter(o => o.max); if (!w.length) return q.finished ? 100 : (q.objs.length && q.objs.every(o => o.done) ? 100 : null);
      const c = w.reduce((a, o) => a + Math.min(o.cur || 0, o.max), 0), m = w.reduce((a, o) => a + o.max, 0); return m ? Math.round(c / m * 100) : null;
    };
    const selEl = isolate(el('select', { style: 'width:100%;font-size:12px !important;padding:2px 4px !important;height:24px;box-sizing:border-box' }));
    const body = el('div', { style: 'margin-top:6px' });
    const root = el('div', { style: 'padding:4px;font-size:12px;min-width:200px;zoom:' + cfg.scale }, selEl, body);
    let sigL = '', cache = [];
    const bar = (pct, label, big) => {
      const fill = el('div', { style: 'height:100%;border-radius:inherit;width:' + (pct == null ? 0 : Math.max(0, Math.min(100, pct))) + '%;background:linear-gradient(90deg,var(--qt-a,#2e7d32),var(--qt-b,#9be15d))' });
      return el('div', { style: 'position:relative;height:' + (big ? 20 : 13) + 'px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.25);border-radius:6px;overflow:hidden;margin:3px 0' }, fill, el('div', { style: 'position:absolute;inset:0;text-align:center;font:bold ' + (big ? 12 : 10) + 'px/' + (big ? 20 : 13) + 'px Arial,sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000' }, label));
    };
    function refresh() {
      if (!qtEnabled || document.hidden) return;
      const w = document.getElementById('gi-qt-win'); if (w && w.style.display === 'none') return;
      cache = readAll().filter(q => !(cfg.onlyOpen && q.finished));
      const ls = cache.map(q => q.id + q.name).join('|') + '|' + cfg.sel;
      if (ls !== sigL) {
        sigL = ls; selEl.replaceChildren(el('option', { value: '', textContent: cache.length ? '— wybierz questa —' : '— brak questów: otwórz w grze Dziennik Zadań —' }), el('option', { value: '*', textContent: '★ Wszystkie widoczne' }), ...cache.map(q => el('option', { value: q.id, textContent: q.name + (pctOf(q) != null ? '  (' + pctOf(q) + '%)' : '') })));
        selEl.value = cfg.all ? '*' : (cache.some(q => q.id === cfg.sel) ? cfg.sel : '');
      }
      const show = cfg.all ? cache.filter(q => pctOf(q) != null || q.objs.length) : cache.filter(q => q.id === cfg.sel);
      body.replaceChildren();
      if (!show.length) { body.append(el('div', { style: 'color:#90a4ae;padding:4px' }, cache.length ? 'Wybierz questa z listy, aby śledzić jego postęp.' : 'Dodatek nie widzi questów – otwórz raz w grze Dziennik Zadań (lista zostanie zapamiętana).')); return; }
      show.forEach(q => {
        const p = pctOf(q), box = el('div', { style: 'margin:6px 0' }, el('div', { style: 'font-weight:bold' }, q.name), bar(p, p == null ? 'brak licznika' : p + '%', true));
        const multi = q.objs.filter(o => o.max).length > 1;   // pasek przy celu tylko gdy jest ich kilka – przy jednym wystarczy ogólny pasek questa (bez dublowania %)
        q.objs.forEach(o => { const op = (multi && o.max) ? Math.round(Math.min(o.cur || 0, o.max) / o.max * 100) : (multi && o.done ? 100 : null); box.append(el('div', { style: 'font-size:11px;opacity:.9' }, String(o.text || '').replace(/\s*[\(\[]?\s*\d+\s*%\s*[\)\]]?\s*$/, '') + (o.max ? '  ' + (o.cur || 0) + '/' + o.max : (o.done ? '  ✔' : '')), op == null ? '' : bar(op, op + '%', false))); });
        body.append(box);
      });
    }
    selEl.addEventListener('change', () => { cfg.all = selEl.value === '*'; if (!cfg.all) cfg.sel = selEl.value; save(); sigL = ''; refresh(); });
    setInterval(() => { try { refresh(); } catch (e) { /* */ } }, 800);
    const out = isolate(el('textarea', { readOnly: true, rows: 9, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none' }));
    const diag = el('button', { textContent: '🔍 Diagnoza questów (skopiuj i wklej mi)', onclick: () => {
      const E = W.Engine || {}, info = { engineKlucze: Object.keys(E).filter(k => /quest|task|zadan/i.test(k)), zrodla: {} };
      info.engineKlucze.forEach(k => { try { const v = E[k]; const o = { typ: Array.isArray(v) ? 'array' : typeof v, klucze: v && typeof v === 'object' ? Object.keys(v).slice(0, 30) : undefined }; if (v && typeof v === 'object') { const first = Array.isArray(v) ? v[0] : v[Object.keys(v)[0]]; try { o.przyklad = JSON.stringify(first && first.d ? first.d : first).slice(0, 700); } catch (e) { o.przyklad = '(cykl)'; } } info.zrodla[k] = o; } catch (e) { info.zrodla[k] = String(e); } });
      info.rozpoznane = cache.slice(0, 6).map(q => ({ nazwa: q.name, proc: pctOf(q), cele: q.objs.slice(0, 4) }));
      info.dom = [...document.querySelectorAll('[class*="quest" i]')].filter(n => !n.closest('.gi-float,#gi-panel') && n.offsetParent !== null).slice(0, 12).map(n => String(n.className).slice(0, 60) + ' => ' + strip(n.innerText).slice(0, 140));
      const wins = [...document.querySelectorAll('.border-window,[class*="window" i]')].filter(n => !n.closest('.gi-float,#gi-panel') && n.offsetParent !== null && /dziennik|zada[ńn]|quest|śledź|sledz/i.test((n.innerText || '').slice(0, 200)));
      info.oknaDziennika = wins.slice(0, 3).map(n => ({ klasy: String(n.className).slice(0, 80), tekst: strip(n.innerText).slice(0, 500), html: n.outerHTML.replace(/\s+/g, ' ').slice(0, 2500) }));
      info.globalne = Object.keys(W).filter(k => /quest|zadan|journal/i.test(k)).slice(0, 15);
      out.value = JSON.stringify(info, null, 1); out.style.display = 'block'; out.select(); try { navigator.clipboard.writeText(out.value); } catch (e) { /* */ }
    } });
    const mkB = (k, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[k] })); c.addEventListener('change', () => { cfg[k] = c.checked; save(); sigL = ''; }); return el('label', { style: 'display:block;margin:3px 0' }, c, ' ' + label); };
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Pokazuje postęp wybranego questa w procentach i liczbach (np. 50/100 zabitych = 50%). Dane czyta z gry (tylko odczyt). Jeśli lista jest pusta albo postęp się nie zgadza, użyj diagnostyki i wklej wynik.'), mkB('onlyOpen', 'Ukryj ukończone questy'), (() => { const v = el('span', { textContent: Math.round(cfg.scale * 100) + '%', style: 'color:#90a4ae;margin-left:6px' }), i = isolate(el('input', { type: 'range', min: 0.5, max: 1.4, step: 0.05, value: cfg.scale, style: 'width:100%' })); i.addEventListener('input', () => { cfg.scale = Number(i.value); v.textContent = Math.round(cfg.scale * 100) + '%'; root.style.zoom = String(cfg.scale); save(); }); return el('div', { style: 'margin:6px 0' }, el('div', {}, 'Rozmiar okna', v), i); })(), el('div', { style: 'margin-top:8px' }, diag), out);
    root.settingsBox.append(questArrowDiag());
    // 🧭 przycisk: jedno kliknięcie = jedno natywne polecenie gry „idź” (autoGoTo) do najbliższego potwora z wpisanego przedziału poziomów (puste pola = cel śledzonego questa)
    const goSt = el('div', { style: 'font-size:10px;color:#90a4ae;margin-top:3px;line-height:1.3;max-width:300px' });
    const rng = readLS('gi_qt_rng_v1', { a: '', b: '' });
    const mkN = (k, ph) => { const i = isolate(el('input', { type: 'number', min: 1, max: 999, placeholder: ph, value: rng[k], style: 'width:56px;padding:2px 4px;background:#14110a;color:#ffd54f;border:1px solid #6b5a22;border-radius:4px' })); i.addEventListener('input', () => { rng[k] = i.value; writeLS('gi_qt_rng_v1', rng); }); return i; };
    const goBtn = el('button', { textContent: '🧭 Idź do najbliższego celu', title: 'Jedno kliknięcie = jedno polecenie marszu (natywne autoGoTo gry) do najbliższego potwora z przedziału poziomów. Nie atakuje i nie powtarza.', style: 'padding:4px 10px;cursor:pointer;border:1px solid #d9b13a;border-radius:5px;background:#2a2412;color:#ffd54f;font-weight:bold', onclick: () => goQuestTarget(goSt, rng) });
    root.append(el('div', { style: 'margin-top:8px' }, el('div', { style: 'font-size:11px;color:#c9b873;margin-bottom:3px' }, 'Poziom potworów: od ', mkN('a', '230'), ' do ', mkN('b', '240')), goBtn, goSt));
    return root;
  }
  // Skrót do natywnej nawigacji gry: najbliższy cel śledzonego questa → Engine.hero.autoGoTo (jedno polecenie na kliknięcie)
  async function goQuestTarget(st, rng) {
    const E = W.Engine, say = t => { st.textContent = t; };
    try {
      const qt = E.questTracking, hero = E.hero; if (!hero || typeof hero.autoGoTo !== 'function') { say('Ta wersja gry nie ma wbudowanej nawigacji (autoGoTo).'); return; }
      const lo = rng && rng.a !== '' ? Number(rng.a) : null, hi = rng && rng.b !== '' ? Number(rng.b) : null, useRange = lo != null || hi != null;
      let t = null;
      if (useRange) {
        const L = lo != null ? lo : 0, H = hi != null ? hi : 9999, raw = safe(() => E.npcs.check(), null), h = safe(() => hero.d, null);
        if (!raw || !h) { say('Brak danych o potworach (walka lub ładowanie mapy).'); return; }
        let best = null, n = 0;
        Object.values(raw).forEach(wo => { const d = (wo && wo.d) ? wo.d : wo; if (!d || !d.nick || typeof d.x !== 'number' || !(d.type === 2 || d.type === 3 || Number(d.wt) >= 1 || d.grp)) return; const lv = Number(d.lvl) || 0; if (lv < L || lv > H) return; n++; const dist = Math.max(Math.abs(d.x - h.x), Math.abs(d.y - h.y)); if (!best || dist < best.dist) best = { x: d.x, y: d.y, nick: d.nick + ' (' + lv + ' lvl)', dist }; });
        if (!best) { say('Brak potworów o poziomie ' + (lo != null ? lo : '…') + '–' + (hi != null ? hi : '…') + ' na tej mapie (które gra już załadowała).'); return; }
        t = best; say('Najbliższy z ' + n + ': ' + best.nick + ', ' + best.dist + ' pól.');
      } else {
        if (!qt) { say('Wpisz przedział poziomów albo włącz śledzenie questa w grze.'); return; }
        let near = null; try { near = qt.getNearTrackingNpc(); } catch (e) { near = null; }
        if (Array.isArray(near)) near = near[0];
        const pos = o => { if (!o || typeof o !== 'object') return null; for (const c of [o, o.d, o.npc, o.npc && o.npc.d]) { if (c && isFinite(c.x) && isFinite(c.y)) return { x: Number(c.x), y: Number(c.y), nick: c.nick || c.name || '' }; } return null; };
        t = pos(near); if (!t) { say('Wpisz przedział poziomów potworów albo włącz w grze śledzenie questa (cel musi być na tej mapie).'); return; }
      }
      const hasRoad = () => { const ap = hero.autoPath || {}; return !!((ap.road && ap.road.length) || (ap.roadNodes && ap.roadNodes.length)); };
      const hd = hero.d || {}; if (Math.abs(t.x - hd.x) + Math.abs(t.y - hd.y) <= 1) { say('Jesteś już przy celu' + (t.nick ? ' (' + t.nick + ')' : '') + '.'); return; }
      let ok = false, err = '';
      try { hero.autoGoTo({ x: t.x, y: t.y }); } catch (e) { err = String(e && e.message || e); }
      await new Promise(r => setTimeout(r, 350)); ok = hasRoad();
      if (!ok) { try { hero.autoGoTo(t.x, t.y); } catch (e) { err = String(e && e.message || e); } await new Promise(r => setTimeout(r, 350)); ok = hasRoad(); }
      say(ok ? 'Idę do celu' + (t.nick ? ': ' + t.nick : '') + ' (' + t.x + ', ' + t.y + ').' : 'Gra nie przyjęła polecenia (autoGoTo)' + (err ? ': ' + err : '') + '. Cel: (' + t.x + ', ' + t.y + ').');
    } catch (e) { say('Błąd: ' + String(e && e.message || e)); }
  }
  // Diagnoza strzałki prowadzącej do celu questa (wbudowanej w grę): jakie elementy i funkcje gra ma do nawigacji
  function questArrowDiag() {
    const out = isolate(el('textarea', { readOnly: true, rows: 8, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none;margin-top:6px' }));
    const btn = el('button', { textContent: '🧭 Diagnoza strzałki questów (wklej mi wynik)', style: 'margin-top:8px', onclick: () => {
      const E = W.Engine, res = {}, fns = o => { const r = new Set(); let p0 = o, n = 0; while (p0 && n++ < 4) { Object.getOwnPropertyNames(p0).forEach(k => { try { if (typeof o[k] === 'function' && k !== 'constructor') r.add(k); } catch (e) { /* */ } }); p0 = Object.getPrototypeOf(p0); if (p0 === Object.prototype) break; } return [...r]; };
      const re = /quest|track|path|nav|arrow|goto|go[A-Z_]|mark|auto|road|walk|follow|compass|target/i;
      try {
        res.engineKlucze = Object.keys(E).filter(k => re.test(k));
        res.engineObiekty = {}; res.engineKlucze.slice(0, 14).forEach(k => { try { const v = E[k]; res.engineObiekty[k] = typeof v === 'object' && v ? { klucze: Object.keys(v).slice(0, 30), funkcje: fns(v).filter(f => re.test(f) || /click|set|start|stop|get/i.test(f)).slice(0, 40) } : typeof v; } catch (e) { /* */ } });
        res.hero = { funkcje: fns(E.hero).filter(f => re.test(f)), autoPath: (() => { try { return JSON.stringify(E.hero.autoPath).slice(0, 120); } catch (e) { return '?'; } })(), roadDisplay: typeof E.hero.roadDisplay };
        res.map = { funkcje: fns(E.map).filter(f => re.test(f)), goMark: (() => { try { return JSON.stringify(E.map.goMark).slice(0, 120); } catch (e) { return '?'; } })() };
        const els = []; document.querySelectorAll('*').forEach(n => { if (els.length >= 60 || n.closest('[id^="gi-"]')) return; const c = typeof n.className === 'string' ? n.className : '', id = n.id || '', t = n.getAttribute('title') || '', dd = Object.keys(n.dataset || {}).join(','); if (/arrow|strza|quest.{0,12}(track|nav|go|marker)|track.{0,12}quest|navigate|compass|goto|follow/i.test(c + ' ' + id + ' ' + t + ' ' + dd)) { const r = n.getBoundingClientRect(); els.push({ tag: n.tagName.toLowerCase(), id, cls: c.slice(0, 80), title: t.slice(0, 40), txt: (n.textContent || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), vis: r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden', par: ((n.parentElement && n.parentElement.className) || '').toString().slice(0, 50) }); } });
        res.elementyDOM = els;
      } catch (e) { res.blad = String(e); }
      out.value = JSON.stringify(res, null, 1); out.style.display = 'block'; out.select();
    } });
    return el('div', {}, btn, out);
  }
  // Uproszczony opis przedmiotu z danych strony MargoWorld (pole data-itemtip: name, icon, stat, pr, cl)
  const MW_STAT = { lvl: 'Wymagany poziom', dmg: 'Atak fizyczny', ac: 'Pancerz', hp: 'Życie', mana: 'Mana', resfire: 'Odp. na ogień', reslight: 'Odp. na błyskawice', resfrost: 'Odp. na zimno', resmanaburn: 'Odp. na spalenie many', absorb: 'Absorpcja fizyczna', absorbm: 'Absorpcja magiczna', crit: 'Cios krytyczny', critmval: 'Siła kryt. magicznego', critval: 'Siła ciosu kryt.', evade: 'Unik', blok: 'Blok', pierce: 'Przebicie', slow: 'Spowolnienie', sa: 'Szybkość ataku', heal: 'Leczenie', manabon: 'Mana', energybon: 'Energia', str: 'Siła', agi: 'Zwinność', int: 'Intelekt', acdmg: 'Pancerz/atak', legbon: 'Bonus legendy', reqp: 'Profesja' };
  const MW_PROF = { w: 'Wojownik', m: 'Mag', p: 'Paladyn', t: 'Tropiciel', h: 'Łowca', b: 'Tancerz ostrzy' };
  const MW_CL = { 1: 'Broń jednoręczna', 2: 'Broń dwuręczna', 3: 'Broń półtoraręczna', 4: 'Broń dystansowa', 5: 'Broń pomocnicza', 6: 'Różdżka', 7: 'Laska', 8: 'Zbroja', 9: 'Hełm', 10: 'Buty', 11: 'Rękawice', 12: 'Pierścień', 13: 'Naszyjnik', 14: 'Tarcza' };
  const MW_RAR = { common: ['Zwykły', '#bdbdbd', 'normal'], unique: ['Unikatowy', '#ffd54f', 'uni'], heroic: ['Heroiczny', '#4fc3f7', 'her'], legendary: ['Legendarny', '#ff7a1a', 'leg'], upgraded: ['Ulepszony', '#26c6da', 'upgraded'] };
  const mwStat = st => { const o = {}; let last = ''; String(st || '').split(';').filter(Boolean).forEach(kv => { if (last === 'opis' && !/^[a-z_0-9]+=/i.test(kv)) { o.opis += ';' + kv; return; } const i = kv.indexOf('='); last = i < 0 ? kv : kv.slice(0, i); o[last] = i < 0 ? true : kv.slice(i + 1); }); return o; };
  const mwRar = tip => MW_RAR[mwStat(tip && tip.stat).rarity] || MW_RAR.common;
  // ===== wspólne: tooltip przedmiotu w stylu gry (dane z MargoWorld) =====
    let gtip = null;
    const mwFmtN = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    function buildGameTip(it) {
      const tp = it.tip, rr = mwRar(tp), S = mwStat(tp.stat), rk = rr[2];
      const tcls = { leg: 't-leg', her: 't-her', uni: 't-uni' }[rk] || '', ncls = { leg: 'legendary', her: 'heroic', uni: 'unique', upgraded: 'upgraded' }[rk] || '';
      const D = (txt, cls) => el('div', cls ? { className: cls } : {}, txt);
      const row = (key, pre, val, post) => { const d = el('div', { className: 'tip-item-stat-' + key }); d.append(pre); d.append(el('span', { className: 'damage', textContent: val })); if (post) d.append(post); return d; };
      const pc = v => '+' + v + '%';
      const defs = { ac: ['Pancerz ', v => mwFmtN(v)], dmg: ['Obrażenia fizyczne ', v => v], resfire: ['Odporność na ogień ', pc], reslight: ['Odporność na błyskawice ', pc], resfrost: ['Odporność na zimno ', pc], resmanaburn: ['Odporność na spalanie many ', pc],
        absorb: ['Absorbuje do ', v => mwFmtN(v), ' obrażeń fizycznych'], absorbm: ['Absorbuje do ', v => mwFmtN(v), ' obrażeń magicznych'],
        crit: ['Cios krytyczny ', pc], critval: ['Moc ciosu krytycznego fizycznego ', pc], critmval: ['Moc ciosu krytycznego magicznego ', pc], critm: ['Cios krytyczny magiczny ', pc],
        ad: ['Wszystkie cechy ', v => '+' + v], ds: ['Siła ', v => '+' + v], da: ['Zręczność ', v => '+' + v], di: ['Intelekt ', v => '+' + v], str: ['Siła ', v => '+' + v], agi: ['Zręczność ', v => '+' + v], int: ['Intelekt ', v => '+' + v],
        heal: ['Przywraca ', v => mwFmtN(v), ' punktów życia podczas walki'], hp: ['Życie ', v => '+' + mwFmtN(v)], manabon: ['Mana ', v => '+' + v], mana: ['Mana ', v => '+' + v], energybon: ['Energia ', v => '+' + v],
        sa: ['Szybkość ataku ', v => '+' + (Number(v) / 100).toFixed(2)], evade: ['Unik ', v => '+' + v], blok: ['Blok ', v => '+' + v], pierce: ['Przebicie ', pc], slow: ['Obniżenie szybkości ataku przeciwnika o ', v => (Number(v) / 100).toFixed(2)] };
      const mk = k => { const df = defs[k]; if (!df || S[k] === undefined || S[k] === true || S[k] === '') return null; return row(k, df[0], df[1](S[k]), df[2]); };
      const sec = (n, kids, nb) => { kids = kids.filter(Boolean); return kids.length ? el('div', { className: 'item-tip-section s-' + n + (nb ? ' no-border' : '') }, ...kids) : null; };
      const head = el('div', { className: 'item-head' });
      const icon = el('div', { className: 'item item-tpl-0', 'data-item-type': tcls }, el('div', { className: 'highlight ' + tcls + ' h-exist' }));
      if (it.img) icon.append(el('img', { className: 'icon canvas-icon', src: it.img, style: 'width:32px;height:32px;image-rendering:pixelated' }));
      head.append(icon, el('div', { className: ncls }, el('div', { className: 'tip-item-stat-item-name item-name', textContent: it.name })));
      if (MW_CL[tp.cl]) head.append(el('div', { className: 'tip-item-stat-item-type item-type', textContent: 'Typ: ' + MW_CL[tp.cl] }));
      head.append(el('div', { className: 'head-icons' }));
      const main = ['ac', 'dmg', 'resfire', 'reslight', 'resfrost', 'resmanaburn'];
      const s1 = sec(1, [el('div', { className: 'tip-item-stat-rarity item-rarity ' + ncls, textContent: rr[0] })].concat(main.map(mk)), true);
      const s3 = sec(3, Object.keys(defs).filter(k => !main.includes(k)).sort().map(mk));
      let s5 = null; if (S.legbon && S.legbon !== true) { const [ln, lv] = String(S.legbon).split(','); const learned = readLS('gi_legtxt_v1', {})[S.legbon], LB = { cleanse: 'Płomienne oczyszczenie', holytouch: 'Dotyk anioła', facade: 'Fasada opieki', critred: 'Krytyczna osłona', lastheal: 'Ostatni ratunek', curse: 'Klątwa', blind: 'Oślepienie', bloodtorment: 'Krwawa udręka', pierceeff: 'Przeszywająca skuteczność', crit: 'Cios bardzo krytyczny' }; s5 = sec(5, [el('div', { className: 'tip-item-stat-legbon text-light-green', textContent: learned || ('Bonus legendarny: ' + (LB[ln] || ln) + (lv ? ' (' + lv + ')' : '')) })]); }
      const s7 = S.opis && S.opis !== true ? sec(7, [D(String(S.opis).replace(/\s+/g, ' ').replace(/\\n/g, ' '), 'tip-item-stat-opis')]) : null;
      const s8 = S.soulbound ? sec(8, [D('Związany z właścicielem', 'tip-item-stat-soulbound')]) : S.binds ? sec(8, [D('Wiąże po założeniu', 'tip-item-stat-binds')]) : null;
      const rq = S.reqp && S.reqp !== true ? String(S.reqp).split('').sort((x, y) => 'wmpthb'.indexOf(x) - 'wmpthb'.indexOf(y)).map(ch => MW_PROF[ch] || ch).join(', ') : '';
      const pv = Number(tp.pr), vs = pv >= 1e6 ? (pv / 1e6).toFixed(1) + 'm' : pv >= 1e3 ? (pv / 1e3).toFixed(1) + 'k' : String(pv || '');
      const s9 = sec(9, [rq ? el('div', { className: 'tip-item-stat-reqp prof-icons-holder' }, el('span', { textContent: 'Wymagana profesja: ' + rq })) : null, S.lvl ? el('div', { className: 'tip-item-stat-lvl level-required' }, el('span', { textContent: 'Wymagany poziom: ' + S.lvl })) : null,
        vs ? el('div', { className: 'tip-item-stat-item_value value-item' }, 'Wartość: ', el('span', { className: 'val', textContent: vs }), el('i', { className: 'prc-icon', style: "background:url('/img/currency/goldIcon16.gif') center/contain" })) : null]);
      const w = el('div', { className: 'tip-wrapper normal-tip', 'data-type': 't_item', 'data-item-type': tcls, style: 'position:fixed;z-index:100010;pointer-events:none;left:0;top:0' }, el('div', { className: 'content' }, ...[head, s1, s3, s5, s7, s8, s9].filter(Boolean)));
      return w;
    }
    function applyTipFallback(w) {
      // twarde style bazowe (gra stosuje swoje tylko wewnątrz własnych warstw) – układ jak w oryginale
      const col = { 't-leg': '#ff8400', 't-her': '#00bfff', 't-uni': '#ffd54f' }[w.dataset.itemType] || '#59595a';
      w.style.cssText += ';position:fixed;width:max-content;min-width:270px;max-width:380px;box-sizing:border-box;font:11px/14px Arimo,Arial,sans-serif;text-align:left;color:#fff;text-shadow:1px 1px 0 rgba(0,0,0,.5);box-shadow:0 0 0 1px #353131,0 0 0 2px #191311,0 0 0 3px #2b2727,0 0 0 4px #59595a,0 0 0 5px ' + col + ',0 0 0 6px #191311;background:none;border:0;padding:0;margin:0;transform:none';
      const c = w.firstElementChild; c.style.cssText += ';background:#0b0a0a;padding:6px 8px;text-align:left;display:block';
      const q = (sel, fn) => w.querySelectorAll(sel).forEach(fn);
      q('.item-head', n => { n.style.cssText += ';position:relative;min-height:36px;padding-left:40px;display:block'; });
      q('.item-head .item', n => { n.style.cssText += ';position:absolute;left:0;top:2px;width:32px;height:32px;float:none'; });
      q('.item-head .item .highlight', n => { n.style.cssText += ';position:absolute;inset:0'; });
      q('.item-head .item img', n => { n.style.cssText += ';position:absolute;left:0;top:0'; });
      q('.damage', n => { n.style.color = '#ffa500'; });
      q('.legendary', n => { n.style.color = '#ff8400'; }); q('.heroic', n => { n.style.color = '#00bfff'; }); q('.unique', n => { n.style.color = '#ffd54f'; }); q('.upgraded', n => { n.style.color = '#26c6da'; });
      q('.item-name', n => { n.style.cssText += ';font-size:13px;line-height:16px;text-align:left'; });
      q('.item-type,.item-builds', n => { n.style.cssText += ';color:#999;font-size:11px;line-height:13px;text-align:left'; });
      q('.text-light-green', n => { n.style.color = '#87f187'; });
      q('.item-tip-section', n => { n.style.cssText += ';padding:3px 0;text-align:left;font-size:11px;line-height:14px'; });
      q('.item-rarity', n => { n.style.fontSize = '12px'; });
      q('[class^="tip-item-stat-"]', n => { if (!n.matches('.tip-item-stat-opis,.tip-item-stat-item-name,.tip-item-stat-legbon')) n.style.whiteSpace = 'nowrap'; });
      q('.tip-item-stat-opis', n => { n.style.cssText += ';color:#c3b78e;text-align:center;width:0;min-width:100%;white-space:normal'; });
      q('.tip-item-stat-item-name', n => { n.style.maxWidth = '260px'; });
      q('.value-item .prc-icon', n => { n.style.cssText += ';display:inline-block;width:16px;height:16px;vertical-align:middle;margin-left:3px'; });
    }

    function mwTipShow(it, ev) { if (!(it && it.tip && it.tip.stat !== undefined)) return; mwTipHide(); gtip = buildGameTip(it); const ly = el('div', { className: 'tip-layer layer', style: 'position:fixed;left:0;top:0;width:0;height:0;overflow:visible;transform:none;zoom:1;z-index:100010;pointer-events:none;background:none;border:0;padding:0;margin:0' }); ly.append(gtip); document.body.append(ly); applyTipFallback(gtip); mwTipMove(ev); }
    function mwTipMove(ev) { if (!gtip || !gtip.isConnected) return; const w = gtip.offsetWidth, h = gtip.offsetHeight; let x = ev.clientX + 14, y = ev.clientY + 14; if (x + w > innerWidth - 4) x = ev.clientX - w - 14; if (y + h > innerHeight - 4) y = innerHeight - h - 4; gtip.style.left = Math.max(4, x) + 'px'; gtip.style.top = Math.max(4, y) + 'px'; }
    function mwTipHide() { if (gtip) { (gtip.parentNode || gtip).remove(); gtip = null; } }
    function mwItemTile(it) {
      const a = el('a', { href: MW + '/item/view/' + it.id + '/' + (it.slug || ''), target: '_blank', rel: 'noopener', title: it.img ? '' : it.name, style: 'position:relative;display:flex;align-items:center;justify-content:center;width:40px;height:40px;box-sizing:border-box;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.3);border-radius:4px;color:inherit;text-decoration:none;overflow:hidden;font-size:9px;text-align:center;line-height:1' });
      if (it.img) a.append(el('img', { src: it.img, style: 'max-width:32px;max-height:32px;object-fit:contain;image-rendering:pixelated' })); else a.append(el('span', { textContent: it.name.slice(0, 22) }));
      const rr = mwRar(it.tip), ifc = readLS(IF_CFG_KEY, {}) || {}, rc = (ifc.rar && ifc.rar[rr[2]]) || null; let ifOn = false; try { ifOn = lsGet(IF_ON_KEY) === '1'; } catch (e) { /* */ }
      if (ifOn && rc && rc.on && rc.fs && rc.fs !== 'none') { const f = el('div', { className: 'gi-rar' }); f.dataset.fs = rc.fs; f.style.setProperty('--c', rc.c || rr[1]); f.style.setProperty('--w', (ifc.w || 2) + 'px'); f.style.setProperty('--d', (3.6 / Math.max(0.2, (Number(ifc.spd) || 50) / 50)).toFixed(2) + 's'); a.append(f); }
      else if (rr[2] !== 'normal') a.style.borderColor = rr[1];
      a.addEventListener('mouseenter', ev => mwTipShow(it, ev)); a.addEventListener('mousemove', mwTipMove); a.addEventListener('mouseleave', mwTipHide);
      return a;
    }
    // grupowanie łupów wg rzadkości (wspólne dla okna łupów i wyszukiwarki)
    function mwDropSections(d, into) {
      const gr = ((d && d.groups) || []).filter(g => g.items.length), seenIds = new Set(), all = [];
      gr.forEach(g => g.items.forEach(it => { if (!seenIds.has(it.id)) { seenIds.add(it.id); all.push(it); } }));
      if (!all.length) { into.append(el('div', { style: 'color:#90a4ae' }, 'Brak listy łupów na stronie potwora.')); return; }
      [['leg', 'Legendarne', 'legendary'], ['her', 'Heroiczne', 'heroic'], ['uni', 'Unikatowe', 'unique'], ['upgraded', 'Ulepszone', 'upgraded'], ['normal', 'Pozostałe', 'common']].forEach(([rk, lab, mk]) => {
        const arr = all.filter(it => mwRar(it.tip)[2] === rk); if (!arr.length) return;
        into.append(el('div', { style: 'margin:6px 0 2px;font-size:11px;font-weight:bold;color:' + MW_RAR[mk][1] }, lab + ' (' + arr.length + ')'));
        const row = el('div', { style: 'display:flex;flex-wrap:wrap;gap:4px' }); arr.forEach(it => row.append(mwItemTile(it))); into.append(row);
      });
    }
  const LT_ON_KEY = 'gi_lt_on_v1', LT_CFG_KEY = 'gi_lt_cfg_v1';
  let ltEnabled = (() => { try { return lsGet(LT_ON_KEY) === '1'; } catch (e) { return false; } })();
  // Łupy bossów na mapie: ikonka nad E2/E3/herosem/tytanem/kolosem; po kliknięciu lista zdobyczy z MargoWorld.
  // Dla bossów z Minutnika, których nie ma na mapie, przygaszona ikonka stoi w miejscu respawnu z MargoWorld.
  function buildLootView() {
    const LT_SEEN_KEY = 'gi_lt_seen_v1'; let seenStore = readLS(LT_SEEN_KEY, {}); if (!seenStore || typeof seenStore !== 'object') seenStore = {}; let lastSaveSeen = 0;
    const cfg = Object.assign({ E: false, E2: true, E3: true, H: true, T: true, K: true, ghosts: true, echo: true, size: 24, echoA: 0.8, echoB: 140, mkA: 0.95 }, readLS(LT_CFG_KEY, {}));
    const save = () => writeLS(LT_CFG_KEY, cfg);
    const TC = { E: '#8bc34a', E2: '#ff9800', E3: '#ba68c8', H: '#c39bff', T: '#ef5350', K: '#ff5252' };
    const info = new Map(); // klucz nick|lvl -> { st, data, m }
    const queue = []; let busy = false;
    const getInfo = (nick, lvl) => { const k = normName(nick) + '|' + (lvl || 0); let f = info.get(k); if (!f) { f = { st: 'idle', data: null, m: null, k, nick, lvl }; info.set(k, f); } return f; };
    async function pump() {
      if (busy) return; busy = true;
      while (queue.length) {
        const f = queue.shift(); f.st = 'loading';
        try { const r = await mwSearch(f.nick, f.lvl); const m = (r.matches || [])[0]; if (!m) { f.st = 'none'; } else { f.m = m; f.data = await mwNpc(m); f.st = 'ok'; } }
        catch (e) { f.st = 'err'; f.err = String(e && e.message || e); }
        await new Promise(r => setTimeout(r, 1500));
      }
      busy = false;
    }
    const need = f => { if (f.st === 'idle' || (f.st === 'err' && Date.now() - (f.errAt || 0) > 60000)) { if (f.st === 'err') f.errAt = Date.now(); f.st = 'queued'; queue.push(f); pump(); } return f; };
    // dane o bossach z mapy (żywych) i z Minutnika (duchy)
    let live = [], ghosts = [], mapName = '';
    const wraps = new Map(); const NPCB = new Map();
    // indeks herosów z MargoWorld (lista /npc/heros + strony herosów z miejscami respawnu) – znaczniki Drop na każdym respie herosa na bieżącej mapie
    const heroData = new Map(); let heroSt = '';
    async function heroPump() {
      try {
        let idx = readLS('gi_lt_heroes_v2', null);
        if (!idx || !idx.list || Date.now() - idx.t > DROP_TTL) {
          const doc = new DOMParser().parseFromString(await httpGet(MW + '/npc/heros'), 'text/html'), list = [], seen = new Set();
          doc.querySelectorAll('a[href*="/npc/view/"]').forEach(a => {
            const m = /\/npc\/view\/(\d+)\/?([^\/?#]*)/.exec(a.getAttribute('href') || ''), t = (a.textContent || '').replace(/\s+/g, ' ').trim(), lm = /^(.*?)\s*\((\d+)\s*lvl\)/i.exec(t);
            if (!m || !lm || seen.has(m[1])) return; seen.add(m[1]); let im = ''; try { const rw = a.closest('tr') || a.parentElement, ie = rw && rw.querySelector('img'), sr = ie && (ie.getAttribute('data-src') || ie.getAttribute('src') || ''); if (sr) im = new URL(sr, MW + '/').href; } catch (e) { /* */ } list.push({ id: m[1], name: lm[1].trim(), lvl: Number(lm[2]), url: MW + '/npc/view/' + m[1] + '/' + m[2], img: im });
          });
          if (list.length) { idx = { t: Date.now(), list }; writeLS('gi_lt_heroes_v2', idx); }
        }
        if (idx && idx.list) for (const h of idx.list) {
          const c = dropCache['mw' + h.id], cached = !!(c && c.data && c.data.v === 3 && Date.now() - c.t < DROP_TTL);
          try { const d = await mwNpc(h); heroData.set(h.id, { h, d }); } catch (e) { /* */ }
          if (!cached) await new Promise(r => setTimeout(r, 1200));
        }
      } catch (e) { /* */ }
      heroSt = 'done';
    }
    const ghImg = (icon, f) => icon ? { u: /^https?:/.test(icon) ? icon : 'https://micc.garmory-cdn.cloud/obrazki/npc/' + icon.replace(/^\/+/, ''), mw: false } : { u: (f && f.m && f.m.img) || '', mw: true };
    function scan() {
      const E = W.Engine, raw = safe(() => E.npcs.check(), null), h = safe(() => E.hero.d, null);
      mapName = safe(() => E.map.d.name, '') || '';
      if (!raw || !h) { live = []; ghosts = []; return; }
      const lv = [];
      Object.values(raw).forEach(wo => {
        const n = (wo && wo.d) ? wo.d : wo; if (!n || !n.nick || typeof n.x !== 'number' || !(n.wt >= 1)) return;
        const tag = TAG_BY_CAT[catByWt(n.wt)] || (n.wt >= 120 ? 'K' : ''); if (!tag || cfg[tag] === false) return;
        lv.push({ k: 'L' + n.nick + '|' + (n.id != null ? n.id : n.x + ',' + n.y), nick: n.nick, lvl: n.lvl || 0, tag, icon: typeof n.icon === 'string' ? n.icon : '', x: n.x, y: n.y, w: (wo && typeof wo.draw === 'function') ? wo : null });
      });
      live = lv;
      const gh = [];
      // pamięć bossów widzianych na tej mapie: po zabiciu zostaje przygaszona ikonka w miejscu respawnu
      let SS = seenStore; const mk0 = normName(mapName);
      if (mk0) {
        const sm = SS[mk0] || (SS[mk0] = {}); let chg = false;
        lv.forEach(o => { const key = normName(o.nick) + '|' + o.lvl, p0 = sm[key]; if (!p0 || p0.x !== o.x || p0.y !== o.y || (o.icon && p0.icon !== o.icon)) { sm[key] = { nick: o.nick, lvl: o.lvl, tag: o.tag, icon: o.icon || (p0 && p0.icon) || '', x: o.x, y: o.y }; chg = true; } });
        if (chg) { const ks = Object.keys(sm); if (ks.length > 40) delete sm[ks[0]]; const mk = Object.keys(SS); if (mk.length > 60) delete SS[mk[0]]; if (performance.now() - lastSaveSeen > 4000) { lastSaveSeen = performance.now(); writeLS(LT_SEEN_KEY, SS); } }
        if (cfg.ghosts) Object.keys(sm).forEach(key => {
          const q = sm[key]; if (cfg[q.tag] === false || lv.some(o => normName(o.nick) + '|' + o.lvl === key)) return;
          const f = need(getInfo(q.nick, q.lvl)), sp = (f.st === 'ok' && f.data && f.data.spots) ? f.data.spots.filter(z => normName(z.map) === mk0) : [];
          const im = ghImg(q.icon, f);
          if (sp.length) sp.forEach((z, i) => gh.push({ k: 'G' + f.k + i, nick: q.nick, lvl: q.lvl, tag: q.tag, x: z.x, y: z.y, ghost: true, img: im.u, mw: im.mw }));
          else gh.push({ k: 'G' + f.k + 's', nick: q.nick, lvl: q.lvl, tag: q.tag, x: q.x, y: q.y, ghost: true, img: im.u, mw: im.mw });
        });
      }
      if (cfg.ghosts) {
        const ent = readLS(RESP_KEY, []) || [];
        ent.forEach(e => {
          if (!e || e.kind === 'death' || e.hidden || !e.name || normName(e.map) !== normName(mapName)) return;
          const tag = TAG_BY_CAT[catByWt(e.wt || 0)] || ''; if (!tag || cfg[tag] === false) return;
          if (live.some(o => normName(o.nick) === normName(e.name)) || gh.some(g => normName(g.nick) === normName(e.name))) return;
          const f = need(getInfo(e.name, e.lvl));
          if (f.st === 'ok' && f.data && f.data.spots) f.data.spots.filter(sp => normName(sp.map) === normName(mapName)).forEach((sp, i) => { const im = ghImg(e.icon, f); gh.push({ k: 'G' + f.k + i, nick: e.name, lvl: e.lvl, tag, x: sp.x, y: sp.y, ghost: true, img: im.u, mw: im.mw }); });
        });
      }
      if (cfg.ghosts && cfg.H !== false) {
        if (!heroSt) { heroSt = 'run'; heroPump(); }
        const mn = normName(mapName);
        heroData.forEach(({ h: hh, d }) => {
          const sp = (d && d.spots ? d.spots : []).filter(z => normName(z.map) === mn); if (!sp.length) return;
          if (live.some(o => normName(o.nick) === normName(hh.name)) || gh.some(g => normName(g.nick) === normName(hh.name))) return;
          const f = getInfo(hh.name, hh.lvl); if (f.st === 'idle') { f.m = { id: hh.id, url: hh.url, name: hh.name, lvl: hh.lvl }; f.data = d; f.st = 'ok'; }
          sp.forEach((z, i) => gh.push({ k: 'G' + f.k + i, nick: hh.name, lvl: hh.lvl, tag: 'H', x: z.x, y: z.y, ghost: true, img: hh.img || '', mw: true }));
        });
      }
      ghosts = gh;
    }
    // warstwa i znaczniki
    const lay = el('div', { id: 'gi-lt-layer', style: 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;display:none' });
    const placeLay = () => { const g = document.querySelector('.game-layer'); if (!g || !g.parentElement) { if (lay.parentElement !== document.body) document.body.append(lay); lay.style.zIndex = '41'; return; } const z = parseInt(getComputedStyle(g).zIndex, 10), zs = isNaN(z) ? 'auto' : String(z); if (lay.previousElementSibling !== g || lay.dataset.z !== zs) { g.after(lay); lay.dataset.z = zs; lay.style.zIndex = zs; } };
    let dom = { t: 0, gc: null, box: null }, rc = null, plT = 0, pop = null, popKey = '';
    const popup = () => { if (!pop) { pop = el('div', { id: 'gi-lt-pop', style: 'position:fixed;z-index:99990;display:none;max-width:340px;max-height:calc(100vh - 16px);overflow:auto;background:rgba(10,10,14,.96);border:2px solid var(--lt-acc,#d9b13a);border-radius:8px;padding:8px;color:var(--lt-txt,#f1e3a6);font:12px Arial,sans-serif;box-shadow:0 4px 18px #000' }); document.body.append(pop); pop.addEventListener('mousedown', e => e.stopPropagation()); } return pop; };
    const closePop = () => { if (pop) pop.style.display = 'none'; popKey = ''; };
    function fillPop(o, f) {
      const p = popup(); p.replaceChildren();
      const head = el('div', { style: 'display:flex;justify-content:space-between;gap:8px;margin-bottom:6px' }, el('b', { style: 'color:' + (TC[o.tag] || '#fff') }, '[' + o.tag + '] ' + o.nick + (o.lvl ? ' (' + o.lvl + ' lvl)' : '')), el('span', { textContent: '✕', style: 'cursor:pointer', onclick: closePop }));
      p.append(head);
      if (f.st === 'loading' || f.st === 'queued' || f.st === 'idle') { p.append(el('div', { style: 'color:#90a4ae' }, 'Wczytuję łupy z MargoWorld…')); return; }
      if (f.st === 'none') { p.append(el('div', { style: 'color:#ef9a9a' }, 'Nie znaleziono tego potwora na MargoWorld.')); return; }
      if (f.st === 'err') { p.append(el('div', { style: 'color:#ef9a9a' }, 'Błąd pobierania: ' + (f.err || ''))); return; }
      const d = f.data, gr = (d.groups || []).filter(g => g.items.length);
      if (!gr.length) p.append(el('div', { style: 'color:#90a4ae' }, 'Brak listy łupów na stronie potwora.'));
      { const seenIds = new Set(), all = []; gr.forEach(g => g.items.forEach(it => { if (!seenIds.has(it.id)) { seenIds.add(it.id); all.push(it); } }));
        [['leg', 'Legendarne'], ['her', 'Heroiczne'], ['uni', 'Unikatowe'], ['upgraded', 'Ulepszone'], ['normal', 'Pozostałe']].forEach(([rk, lab]) => {
          const arr = all.filter(it => mwRar(it.tip)[2] === rk); if (!arr.length) return;
          p.append(el('div', { style: 'margin:6px 0 2px;font-size:11px;font-weight:bold;color:' + (MW_RAR[{ leg: 'legendary', her: 'heroic', uni: 'unique', upgraded: 'upgraded', normal: 'common' }[rk]] || [])[1] }, lab + ' (' + arr.length + ')'));
          const row = el('div', { style: 'display:flex;flex-wrap:wrap;gap:4px' });
        arr.forEach(it => {
          const a = el('a', { href: MW + '/item/view/' + it.id + '/' + (it.slug || ''), target: '_blank', rel: 'noopener', title: it.img ? '' : it.name, style: 'display:flex;align-items:center;justify-content:center;width:40px;height:40px;box-sizing:border-box;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.3);border-radius:4px;color:inherit;text-decoration:none;overflow:hidden;font-size:9px;text-align:center;line-height:10px' });
          if (it.img) a.append(el('img', { src: it.img, style: 'max-width:32px;max-height:32px;object-fit:contain;image-rendering:pixelated' })); else a.append(el('span', { textContent: it.name.slice(0, 22) }));
          a.style.position = 'relative'; { const rr = mwRar(it.tip), ifc = readLS(IF_CFG_KEY, {}) || {}, rc = (ifc.rar && ifc.rar[rr[2]]) || null; let ifOn = false; try { ifOn = lsGet(IF_ON_KEY) === '1'; } catch (e) { /* */ }
            if (ifOn && rc && rc.on && rc.fs && rc.fs !== 'none') { const f = el('div', { className: 'gi-rar' }); f.dataset.fs = rc.fs; f.style.setProperty('--c', rc.c || rr[1]); f.style.setProperty('--w', (ifc.w || 2) + 'px'); f.style.setProperty('--d', (3.6 / Math.max(0.2, (Number(ifc.spd) || 50) / 50)).toFixed(2) + 's'); a.append(f); }
            else if (rr[2] !== 'normal') a.style.borderColor = rr[1]; }
          a.addEventListener('mouseenter', ev => showItemTip(it, ev)); a.addEventListener('mousemove', moveItemTip); a.addEventListener('mouseleave', hideItemTip);
          row.append(a);
        });
          p.append(row);
        });
      }
      const sp = (d.spots || []).filter(x => normName(x.map) === normName(mapName));
      if (sp.length) p.append(el('div', { style: 'margin-top:6px;color:#90a4ae;font-size:11px' }, 'Respawn tutaj: ' + sp.map(x => '(' + x.x + ', ' + x.y + ')').join(', ')));
      if (f.m && f.m.url) p.append(el('div', { style: 'margin-top:6px' }, el('a', { href: f.m.url, target: '_blank', rel: 'noopener', textContent: 'Strona na MargoWorld ↗', style: 'color:var(--lt-acc,#d9b13a)' })));
    }
    // podgląd przedmiotu po najechaniu: strona przedmiotu z MargoWorld (cache w pamięci)
    const itemCache = new Map(); let itip = null, itipFor = '';
    const tipEl = () => { if (!itip) { itip = el('div', { style: 'position:fixed;z-index:99995;display:none;max-width:300px;background:rgba(8,8,12,.97);border:1px solid var(--lt-acc,#d9b13a);border-radius:6px;padding:7px 9px;color:#e8e8e8;font:12px/1.35 Arial,sans-serif;pointer-events:none;box-shadow:0 3px 14px #000' }); document.body.append(itip); } return itip; };
    function itemLines(html) {
      const doc = new DOMParser().parseFromString(html, 'text/html'); doc.querySelectorAll('script,style,nav,header,footer,form,button,select').forEach(n => n.remove());
      const h1 = doc.querySelector('h1'), title = h1 ? (h1.textContent || '').replace(/\s+/g, ' ').trim() : '';
      const box = doc.querySelector('[class*="item-stat" i],[class*="stats" i],[class*="item-tip" i],[class*="tooltip" i],[class*="item-info" i],[class*="item-content" i]');
      let lines = []; if (box) { const wk = n => { n.childNodes.forEach(c => { if (c.nodeType === 3) { const t = c.textContent.replace(/\s+/g, ' ').trim(); if (t) lines.push(t); } else if (c.nodeType === 1 && !/^(SCRIPT|STYLE)$/.test(c.tagName)) { if (!c.children.length) { const t = (c.textContent || '').replace(/\s+/g, ' ').trim(); if (t) lines.push(t); } else wk(c); } }); }; wk(box); }
      lines = lines.map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x && x.length < 140);
      return { title, lines: lines.slice(0, 24), has: !!box };
    }
    async function loadItem(it) {
      let c = itemCache.get(it.id); if (c) return c; c = { st: 'loading' }; itemCache.set(it.id, c);
      try { const r = itemLines(await httpGet(MW + '/item/view/' + it.id + '/' + (it.slug || ''))); Object.assign(c, r, { st: 'ok' }); } catch (e) { c.st = 'err'; c.err = String(e && e.message || e); }
      return c;
    }
    function drawItemTip(it, c) {
      const t = tipEl(); t.replaceChildren(el('div', { style: 'font-weight:bold;color:var(--lt-txt,#f1e3a6);margin-bottom:3px' }, it.name));
      if (!c || c.st === 'loading') t.append(el('div', { style: 'color:#90a4ae' }, 'Wczytuję statystyki…'));
      else if (c.st === 'err') t.append(el('div', { style: 'color:#ef9a9a' }, 'Nie udało się pobrać: ' + (c.err || '')));
      else if (!c.lines.length) t.append(el('div', { style: 'color:#90a4ae' }, 'Brak statystyk na stronie przedmiotu (kliknij, aby ją otworzyć).'));
      else c.lines.forEach(l => t.append(el('div', {}, l)));
    }
    function showItemTip(it, ev) { if (it.tip && it.tip.stat !== undefined) { itipFor = it.id; if (itip) itip.style.display = 'none'; if (gtip) { (gtip.parentNode || gtip).remove(); } gtip = buildGameTip(it); { const ly = el('div', { className: 'tip-layer layer', style: 'position:fixed;left:0;top:0;width:0;height:0;overflow:visible;transform:none;zoom:1;z-index:99996;pointer-events:none;background:none;border:0;padding:0;margin:0' }); ly.append(gtip); document.body.append(ly); } applyTipFallback(gtip); moveItemTip(ev); return; } itipFor = it.id; const c = itemCache.get(it.id); drawItemTip(it, c); const t = tipEl(); t.style.display = 'block'; moveItemTip(ev); if (!c) loadItem(it).then(cc => { if (itipFor === it.id) { drawItemTip(it, cc); moveItemTip(ev); } }); }
    function moveItemTip(ev) { const t = gtip && gtip.isConnected ? gtip : tipEl(); const w = t.offsetWidth, h = t.offsetHeight; let x = ev.clientX + 14, y = ev.clientY + 14; if (x + w > innerWidth - 4) x = ev.clientX - w - 14; if (y + h > innerHeight - 4) y = innerHeight - h - 4; t.style.left = Math.max(4, x) + 'px'; t.style.top = Math.max(4, y) + 'px'; }
    function hideItemTip() { itipFor = ''; if (itip) itip.style.display = 'none'; if (gtip) { (gtip.parentNode || gtip).remove(); gtip = null; } }
    // uczenie opisów bonusów legendarnych z prawdziwych tooltipów gry (nazwa,wartość -> tekst)
    setInterval(() => {
      if (!ltEnabled || document.hidden) return;
      try {
        document.querySelectorAll('.tip-wrapper').forEach(w => {
          if (w.closest('.tip-layer') && w.parentNode && w.parentNode.style.zIndex === '99996') return;
          const lb = w.querySelector('.tip-item-stat-legbon'); if (!lb || w.dataset.giLeg) return;
          const itn = w.querySelector('[class*="item-id-"]'), id = itn && idOf(itn), d = id && itemData(id), st = d ? mwStat(d.stat) : null;
          if (!st || !st.legbon || st.legbon === true) return;
          w.dataset.giLeg = '1'; const txt = (lb.textContent || '').replace(/\s+/g, ' ').trim(); if (!txt) return;
          const m = readLS('gi_legtxt_v1', {}); if (m[st.legbon] !== txt) { m[st.legbon] = txt; writeLS('gi_legtxt_v1', m); }
        });
      } catch (e) { /* */ }
    }, 700);
    function clampPop() { if (!pop || pop.style.display === 'none') return; const h = pop.offsetHeight, w = pop.offsetWidth; let t = parseFloat(pop.style.top) || 0, l = parseFloat(pop.style.left) || 0; if (t + h > innerHeight - 6) t = innerHeight - h - 6; if (l + w > innerWidth - 6) l = innerWidth - w - 6; pop.style.top = Math.max(4, t) + 'px'; pop.style.left = Math.max(4, l) + 'px'; }
    function openPop(o, mk) {
      const f = need(getInfo(o.nick, o.lvl)); popKey = o.k; const p = popup(); fillPop(o, f); p.style.display = 'block';
      const r = mk.getBoundingClientRect(); p.style.left = Math.max(4, Math.min(innerWidth - 350, r.left)) + 'px'; p.style.top = Math.max(4, Math.min(innerHeight - 120, r.bottom + 6)) + 'px'; clampPop();
      const iv = setInterval(() => { if (popKey !== o.k || !pop || pop.style.display === 'none') { clearInterval(iv); return; } if (f.st === 'ok' || f.st === 'none' || f.st === 'err') { fillPop(o, f); clampPop(); clearInterval(iv); } }, 400);
    }
    document.addEventListener('mousedown', e => { if (pop && pop.style.display !== 'none' && !pop.contains(e.target) && !(e.target.closest && e.target.closest('.gi-lt-mk'))) closePop(); }, true);
    function ensureMk(o) {
      let f = wraps.get(o.k); if (f) { f.o = o; return f; }
      const b = el('div', { className: 'gi-lt-mk', title: (o.ghost ? 'Miejsce respawnu: ' : 'Łupy: ') + o.nick, textContent: 'Drop', style: 'position:absolute;left:0;top:0;pointer-events:auto;cursor:pointer;text-align:center;border-radius:3px;font-weight:bold;font-family:Arial,sans-serif;color:#fff;box-sizing:border-box;background:' + (o.ghost ? 'rgba(30,30,36,.5)' : 'rgba(0,0,0,.75)') + ';border:2px solid ' + (TC[o.tag] || '#d9b13a') + ';box-shadow:0 0 5px #000;user-select:none' + (o.ghost ? ';border-style:dashed' : '') });
      b.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); if (popKey === f.o.k) closePop(); else openPop(f.o, b); });
      b.addEventListener('mousedown', e => e.stopPropagation()); b.addEventListener('contextmenu', e => e.stopPropagation());
      lay.append(b); f = { b, o }; wraps.set(o.k, f); return f;
    }
    function setup() {
      if (!ltEnabled || inBattle() || document.hidden) { lay.style.display = 'none'; return; }
      const nowT = performance.now();
      if (nowT - dom.t > 500 || !dom.box || !dom.box.isConnected) { const ly = document.querySelector('.game-layer'), gc = document.querySelector('#GAME_CANVAS') || (ly && ly.querySelector('canvas')); dom = { t: nowT, gc, box: gc || ly }; }
      hookHero(); if (!dom.box) { lay.style.display = 'none'; return; }
      rc = dom.box.getBoundingClientRect(); if (rc.width < 50) { lay.style.display = 'none'; return; }
      if (nowT - plT > 800) { plT = nowT; placeLay(); }
      lay.style.display = ''; scan();
      const all = live.concat(ghosts), keep = new Set();
      live.forEach(o => { if (o.w && !hasHk(o.w, 'lt')) hookDraw(o.w, b => { NPCB.set(o.k, { b, t: performance.now() }); }, 'lt'); });
      all.forEach(o => { keep.add(o.k); const f = ensureMk(o); const sz = cfg.size; const S = Math.round(sz * 1.35); f.b.style.width = S + 'px'; f.b.style.height = S + 'px'; f.b.style.fontSize = Math.max(8, Math.round(S * .3)) + 'px'; f.b.style.lineHeight = (S - 4) + 'px'; });
      wraps.forEach((f, k) => { if (!keep.has(k)) { f.b.remove(); if (f.s) f.s.remove(); wraps.delete(k); NPCB.delete(k); if (popKey === k) closePop(); } });
    }
    function paint() {
      if (!ltEnabled || !rc || !wraps.size) return;
      const nowT = performance.now(), hb = (HERO_SEEN.b && nowT - HERO_SEEN.t < 600) ? HERO_SEEN.b : null, hero = safe(() => W.Engine.hero, null), hd = hero && hero.d;
      if (!hd) return;
      const sc = rc.width / ((hb && hb.cw) || (dom.gc && dom.gc.width) || rc.width);
      let rx = Number(hero.rx), ry = Number(hero.ry); if (!(rx > 0 && ry > 0) || Math.abs(rx - hd.x) > 2) { if (rx > 0 && Math.abs(rx / 32 - hd.x) <= 2) { rx /= 32; ry /= 32; } else { rx = hd.x; ry = hd.y; } }
      const an = hb ? heroAnchor(hb, rx, ry) : null; const hx = an ? rc.left + an.x * sc : rc.left + rc.width / 2, hfy = an ? rc.top + an.y * sc : rc.top + rc.height / 2 + 24 * sc;
      const co = camOff(), half = Math.round(cfg.size * 1.35) / 2, jt = (an && !co) ? camJitter(an, rx, ry) : { dx: 0, dy: 0 };
      CAM.dbg = { jx: Math.round(jt.dx * 10) / 10, jy: Math.round(jt.dy * 10) / 10, fresh: CAM.c, refs: CAM.nr, ax: an && an.x, ay: an && an.y };
      wraps.forEach(f => {
        const o = f.o; let x, y, vis = true;
        if (o.ghost && co) { x = rc.left + Math.round(o.x * 32 + 16 - co[0]) * sc; y = rc.top + (Math.round((o.y + 1) * 32 - co[1]) - 16) * sc - 10; }
        else if (o.ghost) { const gu = (an ? an.x : (hx - rc.left) / sc) + jt.dx, gv = (an ? an.y : (hfy - rc.top) / sc) + jt.dy; x = rc.left + Math.round(gu + (o.x - rx) * 32) * sc; y = rc.top + Math.round(gv + (o.y - ry - 0.5) * 32) * sc - 10; }
        else { const nb = NPCB.get(o.k); if (!nb || nowT - nb.t > 300) { if (co) { x = rc.left + Math.round(o.x * 32 + 16 - co[0]) * sc; y = rc.top + (Math.round((o.y + 1) * 32 - co[1]) - 16) * sc - 28 * sc; } else { x = hx + (o.x - rx) * 32 * sc; y = hfy + (o.y - ry - 0.5) * 32 * sc - 28 * sc; } } else { x = rc.left + nb.b.x * sc; y = rc.top + nb.b.top * sc - 8; } }
        if (vis && (x < rc.left || x > rc.right || y < rc.top || y > rc.bottom)) vis = false;
        if (!vis) { if (f.hid !== 1) { f.hid = 1; f.b.style.display = 'none'; if (f.s) f.s.style.display = 'none'; } return; }
        if (f.hid) { f.hid = 0; f.b.style.display = ''; }
        if (o.ghost && cfg.echo !== false && o.img) {
          if (!f.s || f.si !== o.img) { if (f.s) f.s.remove(); f.si = o.img; f.sok = 0; f.s = el('img', { className: 'gi-lt-echo', src: o.img, style: 'position:absolute;left:0;top:0;pointer-events:none;display:none;max-width:none' }); f.s.onload = () => { f.sok = 1; }; f.s.onerror = () => { f.sok = -1; }; lay.insertBefore(f.s, f.b); }
          if (f.sok === 1) {
            const sk = cfg.echoA + '|' + cfg.echoB; if (f.ss !== sk) { f.ss = sk; f.s.style.opacity = cfg.echoA; f.s.style.filter = 'grayscale(1) brightness(' + cfg.echoB / 100 + ')'; }
            let w = f.s.naturalWidth * sc, h = f.s.naturalHeight * sc;
            if (o.mw) { const m = 56 * sc / Math.max(w, h); w *= m; h *= m; }
            const bot = co ? rc.top + Math.round((o.y + 1) * 32 - co[1]) * sc + 4 * sc : rc.top + Math.round(((an ? an.y : (hfy - rc.top) / sc) + jt.dy + (o.y - ry) * 32)) * sc + 4 * sc;
            f.s.style.width = w.toFixed(1) + 'px'; f.s.style.height = h.toFixed(1) + 'px'; f.s.style.display = ''; f.s.style.transform = 'translate(' + (x - w / 2).toFixed(1) + 'px,' + (bot - h).toFixed(1) + 'px)';
            y = Math.min(y, bot - h - half - 1);
          } else if (f.s) f.s.style.display = 'none';
        } else if (f.s && f.s.style.display !== 'none') f.s.style.display = 'none';
        if (o.ghost && f.ma !== cfg.mkA) { f.ma = cfg.mkA; f.b.style.opacity = cfg.mkA; }
        f.b.style.transform = 'translate(' + (x - half).toFixed(1) + 'px,' + (y - half).toFixed(1) + 'px)';
      });
    }
    let lpend = false; HERO_SEEN.cbs.push(() => { if (lpend) return; lpend = true; queueMicrotask(() => { lpend = false; try { paint(); } catch (e) { /* */ } }); });
    setInterval(() => { try { setup(); } catch (e) { /* */ } }, 500);
    (function fb() { giRaf(fb); if (ltEnabled && performance.now() - HERO_SEEN.t > 120) { try { paint(); } catch (e) { /* */ } } })();
    const mk = (k, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[k] })); c.addEventListener('change', () => { cfg[k] = c.checked; save(); }); return el('label', { style: 'display:inline-block;margin:2px 8px 2px 0' }, c, ' ' + label); };
    const sz = isolate(el('input', { type: 'range', min: 16, max: 40, step: 2, value: cfg.size, style: 'width:100%' })); sz.addEventListener('input', () => { cfg.size = Number(sz.value); save(); });
    const root = el('div');
    root.apply = () => { if (!ltEnabled) { lay.style.display = 'none'; closePop(); } };
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Kwadracik „Drop” nad elitą II/III, herosem, tytanem i kolosem na mapie; kliknij ją, aby zobaczyć łupy tego potwora (dane z MargoWorld, zapamiętywane na tydzień). Przygaszona ikonka z przerywaną ramką to miejsce respawnu potwora z Minutnika, którego nie ma teraz na mapie (współrzędne z MargoWorld).'),
      el('div', {}, mk('E', 'E'), mk('E2', 'E2'), mk('E3', 'E3'), mk('H', 'Herosi'), mk('T', 'Tytani'), mk('K', 'Kolosy')), mk('ghosts', 'Pokazuj miejsca respawnu (przygaszone)'), mk('echo', 'Szara grafika potwora w miejscu respawnu (Force Echo)'), el('div', { style: 'margin:6px 0' }, 'Rozmiar ikonki', sz), uiRng(cfg, 'echoB', 'Jasność szarej grafiki', 80, 220, 5, save, null, '%'), uiRng(cfg, 'echoA', 'Widoczność szarej grafiki', 0.3, 1, 0.05, save), uiRng(cfg, 'mkA', 'Widoczność kwadracika respawnu', 0.3, 1, 0.05, save), el('div', { style: 'margin-top:8px' }, el('button', { textContent: '🎥 Diagnoza drgań (kliknij i idź przez 3 s)', onclick: () => {
        const holder = root.settingsBox; holder.querySelectorAll('textarea.gi-jd').forEach(x => x.remove());
        const out = el('textarea', { className: 'gi-jd', readOnly: true, rows: 9, style: 'width:100%;box-sizing:border-box;font-size:10px;margin-top:6px' }); holder.append(out); out.value = 'Nagrywam 3 s – idź teraz postacią…';
        const E = W.Engine, rows = [], t0 = performance.now(), num = o => { const r = {}; try { Object.keys(o || {}).forEach(k => { const v = o[k]; if (typeof v === 'number') r[k] = v; }); } catch (e) { /* */ } return r; };
        const cb = () => { const hb = HERO_SEEN.b, h = E.hero, m = E.map; rows.push({ t: Math.round(performance.now() - t0), hb: hb ? [Math.round(hb.x * 10) / 10, Math.round(hb.bot * 10) / 10, hb.cw] : null, rx: h && h.rx, ry: h && h.ry, dx: h && h.d && h.d.x, dy: h && h.d && h.d.y, mo: m && m.offset, mn: m && num(m), cam: CAM.dbg }); };
        HERO_SEEN.cbs.push(cb);
        setTimeout(() => {
          const i = HERO_SEEN.cbs.indexOf(cb); if (i >= 0) HERO_SEEN.cbs.splice(i, 1);
          const keys = o => { try { return Object.keys(o || {}).filter(k => typeof o[k] !== 'function').slice(0, 60); } catch (e) { return []; } };
          out.value = JSON.stringify({ n: rows.length, heroKeys: keys(E.hero), mapKeys: keys(E.map), camKeys: keys(E.camera || E.cam || null), first: rows.slice(0, 6), mid: rows.slice(Math.floor(rows.length / 2), Math.floor(rows.length / 2) + 10), last: rows.slice(-4), mapNums: rows.length ? rows[0].mn : null });
          out.select();
        }, 3000);
      } }), el('div', { style: 'height:6px' }), el('button', { textContent: '📋 Skopiuj wygląd tooltipa z gry (kliknij i najedź na przedmiot)', onclick: () => {
        const holder = root.settingsBox; holder.querySelectorAll('textarea').forEach(x => x.remove());
        const out = el('textarea', { readOnly: true, rows: 9, style: 'width:100%;box-sizing:border-box;font-size:10px;margin-top:6px' }); holder.append(out); out.value = 'Najedź teraz myszką na dowolny przedmiot w ekwipunku gry (np. legendarny)…';
        const t0 = Date.now(); let done = false;
        const cs = n => { const c = getComputedStyle(n), o = {}; ['position', 'width', 'background', 'backgroundColor', 'backgroundImage', 'border', 'borderImage', 'boxShadow', 'padding', 'color', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'textAlign', 'textShadow'].forEach(k => { o[k] = String(c[k]).slice(0, 200); }); return o; };
        const iv = setInterval(() => {
          if (done) return; if (Date.now() - t0 > 60000) { clearInterval(iv); out.value = 'Nie wykryłem tooltipa – spróbuj jeszcze raz.'; return; }
          const tw = [...document.querySelectorAll('.tip-wrapper,[class*="item-tip" i],[class*="tooltip" i]')].filter(n => !n.closest('.gi-float,#gi-panel,.gi-dtip,#gi-lt-pop,#gi-lt-tip') && n.offsetWidth > 60 && n.textContent.trim().length > 15).sort((a, b) => b.textContent.length - a.textContent.length)[0];
          if (!tw) return; done = true; clearInterval(iv);
          const kids = [...tw.querySelectorAll('*')].slice(0, 40).map(n => ({ cls: String(n.className).slice(0, 70), txt: (n.children.length ? '' : n.textContent.trim().slice(0, 40)), st: { color: getComputedStyle(n).color, fs: getComputedStyle(n).fontSize, fw: getComputedStyle(n).fontWeight, ta: getComputedStyle(n).textAlign } }));
          out.value = JSON.stringify({ html: tw.outerHTML.replace(/\s+/g, ' ').slice(0, 6000), css: cs(tw), parentCls: tw.parentElement ? String(tw.parentElement.className) : '', kids }, null, 1); out.select(); try { navigator.clipboard.writeText(out.value); } catch (e) { /* */ }
        }, 150);
      } }, )));
    root.settingsBox.append(el('div', { style: 'margin-top:8px' }, el('button', { textContent: '🔍 Diagnoza respów herosów (skopiuj i wklej mi)', onclick: () => {
      const holder = root.settingsBox; holder.querySelectorAll('textarea.gi-hd').forEach(x => x.remove());
      const out = el('textarea', { className: 'gi-hd', readOnly: true, rows: 9, style: 'width:100%;box-sizing:border-box;font-size:10px;margin-top:6px' }); holder.append(out);
      try {
        const E = W.Engine, res = { mapa: safe(() => E.map.d.name, ''), trafienia: [], npcTypy: {}, npcPodejrzane: [], klucze: {} }, seen = new Set(); let cnt = 0;
        const RE = /spawn|respawn|potenc|heroresp|hspawn|odrodz/i;
        const walk = (o, path, d) => { if (!o || typeof o !== 'object' || seen.has(o) || d > 4 || cnt > 6000) return; seen.add(o); cnt++; let ks; try { ks = Object.keys(o); } catch (e) { return; } ks.forEach(k => { let v; try { v = o[k]; } catch (e) { return; } if (RE.test(k) && res.trafienia.length < 25) { let sm = ''; try { sm = JSON.stringify(v, (kk, vv) => typeof vv === 'function' ? 'fn' : vv); } catch (e) { sm = String(v); } res.trafienia.push({ path: path + '.' + k, typ: Array.isArray(v) ? 'array(' + v.length + ')' : typeof v, probka: String(sm).slice(0, 300) }); } if (v && typeof v === 'object' && !(v instanceof Node) && k !== 'canvas' && k !== 'ctx') walk(v, path + '.' + k, d + 1); }); };
        walk(E, 'Engine', 0);
        const raw = safe(() => E.npcs.check(), null) || {};
        Object.values(raw).forEach(wo => { const n = (wo && wo.d) ? wo.d : wo; if (!n) return; const key = 'type=' + n.type + ',wt=' + n.wt; res.npcTypy[key] = (res.npcTypy[key] || 0) + 1; let js = ''; try { js = JSON.stringify(n); } catch (e) { /* */ } if (/potenc|odrodz|spawn/i.test(js) || /demonis|nico/i.test(js) || (n.wt >= 80 && res.npcPodejrzane.length < 6)) { if (res.npcPodejrzane.length < 6) res.npcPodejrzane.push(js.slice(0, 400)); } });
        res.klucze.map = safe(() => Object.keys(E.map || {}).slice(0, 40), []); res.klucze.mapd = safe(() => Object.keys(E.map.d || {}).slice(0, 60), []); res.klucze.npcs = safe(() => Object.keys(E.npcs || {}).slice(0, 40), []);
        out.value = JSON.stringify(res, null, 1);
      } catch (e) { out.value = 'Błąd: ' + String(e && e.message || e); }
      out.select(); try { navigator.clipboard.writeText(out.value); } catch (e) { /* */ }
    } })));
    return root;
  }

  // ===== Wyszukiwarka MargoWorld (potwory i przedmioty) =====
  const SR_ON_KEY = 'gi_sr_on_v1';
  let srEnabled = (() => { try { return lsGet(SR_ON_KEY) === '1'; } catch (e) { return false; } })();
  // ===== Możliwość bicia potworów (ustawienie per postać: przesunięcie poziomu −50…+50) =====
  const HIT_KEY = 'gi_hit_off_v1';
  const hitCharKey = () => { const hd = safe(() => W.Engine.hero.d, null); return location.host + '|' + (hd ? (hd.id || hd.nick) : ''); };
  const hitGet = () => { const m = readLS(HIT_KEY, {}), v = m[hitCharKey()]; return typeof v === 'number' ? v : null; };
  const hitSet = v => { const m = readLS(HIT_KEY, {}); if (v == null) delete m[hitCharKey()]; else m[hitCharKey()] = v; writeLS(HIT_KEY, m); };
  const hitMin = () => { const o = hitGet(), l = Number(safe(() => W.Engine.hero.d.lvl, 0)); return (o == null || !l) ? null : Math.max(1, l + o); };
  function hitControl(onChange) {
    const on = isolate(el('input', { type: 'checkbox' })), r = isolate(el('input', { type: 'range', min: -50, max: 50, step: 1, style: 'width:170px;vertical-align:middle' })), num = el('b', { style: 'display:inline-block;min-width:34px;text-align:right' }), info = el('div', { style: 'color:#90a4ae;margin-top:3px' });
    const box = el('div', { style: 'margin:6px 0' }, el('label', {}, on, ' Możliwość bicia potworów (ustawienie tej postaci)'), el('div', { style: 'margin-top:4px' }, 'Poziom względem mojego: ', r, ' ', num), info);
    function paint() { const v = hitGet(); on.checked = v != null; r.disabled = v == null; r.value = v == null ? -27 : v; num.textContent = (v == null ? '–' : (v > 0 ? '+' + v : String(v))); const l = safe(() => W.Engine.hero.d.lvl, 0), m = hitMin(); info.textContent = m ? ('Twój poziom: ' + l + ' → bijesz potwory od ' + m + ' lvl w górę.') : 'Wyłączone – zaznacz i ustaw, ile poziomów poniżej siebie możesz bić (np. −27).'; }
    on.addEventListener('change', () => { if (on.checked) hitSet(Number(r.value) || -27); else hitSet(null); paint(); if (onChange) onChange(); });
    r.addEventListener('input', () => { hitSet(Number(r.value)); paint(); if (onChange) onChange(); });
    paint(); box.refresh = paint; return box;
  }
  async function mwHeroIndex() {
    let idx = readLS('gi_lt_heroes_v2', null);
    if (idx && idx.list && Date.now() - idx.t < DROP_TTL) return idx.list;
    const doc = new DOMParser().parseFromString(await httpGet(MW + '/npc/heros'), 'text/html'), list = [], seen = new Set();
    doc.querySelectorAll('a[href*="/npc/view/"]').forEach(a => {
      const m = /\/npc\/view\/(\d+)\/?([^\/?#]*)/.exec(a.getAttribute('href') || ''), t = (a.textContent || '').replace(/\s+/g, ' ').trim(), lm = /^(.*?)\s*\((\d+)\s*lvl\)/i.exec(t);
      if (!m || !lm || seen.has(m[1])) return; seen.add(m[1]); let im = ''; try { const rw = a.closest('tr') || a.parentElement, ie = rw && rw.querySelector('img'), sr = ie && (ie.getAttribute('data-src') || ie.getAttribute('src') || ''); if (sr) im = new URL(sr, MW + '/').href; } catch (e) { /* */ }
      list.push({ id: m[1], name: lm[1].trim(), lvl: Number(lm[2]), url: MW + '/npc/view/' + m[1] + '/' + m[2], img: im });
    });
    if (list.length) writeLS('gi_lt_heroes_v2', { t: Date.now(), list });
    return list;
  }

  // ===== Poszukiwacz herosów: lista respawnów wybranego herosa z odznaczaniem sprawdzonych =====
  const HH_ON_KEY = 'gi_hh_on_v1', HH_ST_KEY = 'gi_hh_state_v1', HH_CFG_KEY = 'gi_hh_cfg_v1';
  let hhEnabled = (() => { try { return lsGet(HH_ON_KEY) === '1'; } catch (e) { return false; } })();
  function buildHeroHuntView() {
    const cfg = Object.assign({ margin: 2, radius: 10, onlyHit: false, onlyMap: false }, readLS(HH_CFG_KEY, {})), saveC = () => writeLS(HH_CFG_KEY, cfg);
    let st = readLS(HH_ST_KEY, null); if (!st || typeof st !== 'object') st = { hero: '', checked: {} }; if (!st.checked) st.checked = {};
    const saveS = () => writeLS(HH_ST_KEY, st);
    let heroes = [], spots = null, spotsFor = '', loading = '', found = false;
    const sk = z => normName(z.map) + '|' + z.x + '|' + z.y;
    const flt = isolate(el('input', { type: 'text', placeholder: 'Szukaj herosa…', style: 'width:100%;box-sizing:border-box;padding:4px 6px;border-radius:4px;border:1px solid #555;background:#111;color:#eee;font-size:12px' }));
    const sel = isolate(el('select', { style: 'width:100%;margin-top:4px;padding:3px;background:#111;color:#eee;border:1px solid #555;border-radius:4px;font-size:12px' }));
    const info = el('div', { style: 'margin:6px 0 4px;color:#90a4ae;font-size:11px;min-height:14px' }), listBox = el('div', { style: 'max-height:42vh;overflow:auto' });
    const bar = el('div', { style: 'display:flex;gap:6px;margin-top:6px;flex-wrap:wrap' });
    const root = el('div', { style: 'padding:8px;min-width:250px;font-size:12px;color:#e8e8e8' }, flt, sel, info, listBox, bar);
    const curHero = () => heroes.find(h => h.id === st.hero) || null;
    function fillSel() {
      const q = normName(flt.value), hm = cfg.onlyHit ? hitMin() : null;
      const arr = heroes.filter(h => (!q || normName(h.name).includes(q)) && (!hm || h.lvl >= hm)).sort((a, b) => a.lvl - b.lvl);
      sel.replaceChildren(el('option', { value: '', textContent: arr.length ? '— wybierz herosa —' : 'Brak herosów' }), ...arr.map(h => el('option', { value: h.id, textContent: h.name + ' (' + h.lvl + ')', selected: h.id === st.hero })));
    }
    async function loadSpots() {
      const h = curHero(); if (!h) { spots = null; spotsFor = ''; return; }
      if (spotsFor === h.id && spots) return; loading = h.id; spots = null; render();
      try { const d = await mwNpc(h); if (loading !== h.id) return; spots = (d.spots || []).filter(z => z.map); spotsFor = h.id; } catch (e) { spots = []; spotsFor = h.id; info.textContent = 'Błąd pobierania respawnów: ' + String(e && e.message || e); }
      loading = ''; render();
    }
    sel.addEventListener('change', () => { st.hero = sel.value; saveS(); found = false; spots = null; spotsFor = ''; loadSpots(); render(); });
    flt.addEventListener('input', fillSel);
    const chk = () => (st.checked[st.hero] = st.checked[st.hero] || {});
    let mapSig = '', mapSince = 0;
    function tick() {
      if (!hhEnabled || !root.isConnected || !spots || !spots.length || inBattle()) return;
      const md = safe(() => W.Engine.map.d, null), hd = safe(() => W.Engine.hero.d, null), h = curHero(); if (!md || !hd || !h) return;
      // po zmianie mapy kamera i pozycja bohatera przez chwilę są jeszcze z poprzedniej mapy – nic nie odznaczamy, dopóki się nie ustabilizują
      const sig = (md.id != null ? md.id : '') + '|' + md.name + '|' + md.x + 'x' + md.y, nowT = performance.now();
      if (sig !== mapSig) { mapSig = sig; mapSince = nowT; render(); return; }
      if (nowT - mapSince < 2500) return;
      const mine = spots.filter(z => normName(z.map) === normName(md.name)); if (!mine.length) { found = false; return; }
      const npcs = safe(() => W.Engine.npcs.check(), null) || {}; found = Object.values(npcs).some(wo => { const n = wo && wo.d; return n && normName(n.nick || '') === normName(h.name); });
      if (found) return;
      const co = camOff(), gc = document.querySelector('#GAME_CANVAS'), cw = gc ? gc.width : 0, ch = gc ? gc.height : 0, m = Number(cfg.margin) || 0; let ch0 = false; const c = chk();
      if (co && cw) { const hx = hd.x * 32 + 16 - co[0], hy = (hd.y + 1) * 32 - co[1]; if (hx < -64 || hx > cw + 64 || hy < -64 || hy > ch + 64) return; }   // kamera nie pasuje do pozycji bohatera – dane jeszcze nieaktualne
      mine.forEach(z => {
        let vis; if (co && cw) { const sx = z.x * 32 + 16 - co[0], sy = (z.y + 1) * 32 - co[1]; vis = sx >= m * 32 && sx <= cw - m * 32 && sy >= m * 32 && sy <= ch - m * 32; } else { vis = Math.abs(z.x - hd.x) <= 10 - m && Math.abs(z.y - hd.y) <= 7 - m; }
        if (vis && Math.max(Math.abs(z.x - hd.x), Math.abs(z.y - hd.y)) > (Number(cfg.radius) || 10)) vis = false;   // przy oddalonej kamerze ekran obejmuje ponad 40 kafli – odznaczamy tylko w pobliżu postaci
        if (vis && !c[sk(z)]) { c[sk(z)] = Date.now(); ch0 = true; }
      });
      if (ch0) { saveS(); render(); }
    }
    function render() {
      const h = curHero(); listBox.replaceChildren(); bar.replaceChildren();
      if (!h) { info.textContent = heroes.length ? 'Wybierz herosa z listy.' : 'Wczytuję listę herosów…'; return; }
      if (!spots) { info.textContent = 'Wczytuję respawny…'; return; }
      if (!spots.length) { info.textContent = 'MargoWorld nie podaje miejsc respawnu tego herosa.'; return; }
      const c = chk(), md = safe(() => W.Engine.map.d, null), hd = safe(() => W.Engine.hero.d, null), done = spots.filter(z => c[sk(z)]).length;
      info.textContent = h.name + ' (' + h.lvl + ') – sprawdzone ' + done + '/' + spots.length + (found ? ' · 🟢 HEROS JEST NA TEJ MAPIE!' : '');
      const byMap = new Map(); spots.forEach(z => { if (!byMap.has(z.map)) byMap.set(z.map, []); byMap.get(z.map).push(z); });
      const curN = md ? normName(md.name) : '', maps = [...byMap.keys()].sort((a, b) => (normName(b) === curN) - (normName(a) === curN));
      let nearest = null; if (md && hd) { let bd = 1e9; (byMap.get(maps.find(m => normName(m) === curN)) || []).forEach(z => { if (c[sk(z)]) return; const d = Math.hypot(z.x - hd.x, z.y - hd.y); if (d < bd) { bd = d; nearest = z; } }); }
      maps.forEach(mn => {
        const arr = byMap.get(mn), isCur = normName(mn) === curN; if (cfg.onlyMap && !isCur) return;
        const n = arr.filter(z => c[sk(z)]).length;
        listBox.append(el('div', { style: 'margin:6px 0 2px;font-weight:bold;color:' + (isCur ? '#ffd54f' : n === arr.length ? '#66bb6a' : '#cfd8dc') }, (isCur ? '📍 ' : '') + mn + ' (' + n + '/' + arr.length + ')'));
        arr.forEach(z => {
          const ok = !!c[sk(z)], dist = isCur && hd ? Math.round(Math.hypot(z.x - hd.x, z.y - hd.y)) : null, isN = z === nearest;
          const row = el('div', { style: 'display:flex;gap:6px;align-items:center;padding:2px 6px;cursor:pointer;border-radius:3px;' + (isN ? 'background:rgba(255,213,79,.15);' : '') + (ok ? 'color:#66bb6a;text-decoration:line-through;opacity:.8' : '') },
            el('span', { style: 'width:14px' }, ok ? '✔' : '○'), el('span', { style: 'flex:1' }, '(' + z.x + ', ' + z.y + ')' + (isN ? '  ← najbliższy' : '')), dist != null ? el('span', { style: 'color:#90a4ae;font-size:11px' }, dist + ' kr.') : '');
          row.title = 'Kliknij, aby ręcznie odznaczyć / zaznaczyć'; row.addEventListener('click', () => { if (c[sk(z)]) delete c[sk(z)]; else c[sk(z)] = Date.now(); saveS(); render(); });
          listBox.append(row);
        });
      });
      bar.append(el('button', { textContent: 'Wyczyść postęp', onclick: () => { st.checked[st.hero] = {}; saveS(); render(); } }), el('button', { textContent: cfg.onlyMap ? 'Pokaż wszystkie mapy' : 'Tylko bieżąca mapa', onclick: () => { cfg.onlyMap = !cfg.onlyMap; saveC(); render(); } }));
    }
    setInterval(() => { try { tick(); } catch (e) { /* */ } }, 400);
    setInterval(() => { try { if (hhEnabled && root.isConnected && spots) render(); } catch (e) { /* */ } }, 1500);
    mwHeroIndex().then(l => { heroes = l || []; fillSel(); loadSpots(); render(); }).catch(() => { info.textContent = 'Nie udało się pobrać listy herosów z MargoWorld.'; });
    root.refreshList = () => { fillSel(); };
    const hc = hitControl(() => { fillSel(); });
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Wybierz herosa, a okno pokaże jego respawny z MargoWorld. Gdy podczas chodzenia respawn znajdzie się na twoim ekranie, a herosa tam nie ma, zostanie odznaczony. Postęp jest zapamiętywany.'),
      uiRng(cfg, 'radius', 'Promień sprawdzania wokół postaci (kafle)', 3, 30, 1, saveC), uiRng(cfg, 'margin', 'Margines od krawędzi ekranu (kafle)', 0, 8, 1, saveC), uiChk(cfg, 'onlyHit', 'Pokaż tylko herosów, których mogę bić', saveC, fillSel), hc);
    return root;
  }

  // typy potworów wprost z formularza MargoWorld (select „wt”) – etykiety i wartości zawsze zgodne z serwisem
  let MW_WT_P = null;
  function mwWtOptions() {
    if (MW_WT_P) return MW_WT_P;
    MW_WT_P = (async () => {
      const c = readLS('gi_mw_wt_v1', null); if (c && c.list && c.list.length && Date.now() - c.t < 7 * 86400000) return c.list;
      try {
        const doc = new DOMParser().parseFromString(await httpGet(MW + '/npc'), 'text/html'), sel = doc.querySelector('select[name="wt"]'), list = [];
        if (sel) sel.querySelectorAll('option').forEach(o => { const v = o.getAttribute('value'), t = (o.textContent || '').replace(/\s+/g, ' ').trim(); if (v && t) list.push({ v, t }); });
        if (list.length) writeLS('gi_mw_wt_v1', { t: Date.now(), list }); else MW_WT_P = null;
        return list;
      } catch (e) { MW_WT_P = null; return []; }
    })();
    return MW_WT_P;
  }
  async function mwQuery(name, wt, min, max) {
    const url = `${MW}/npc?name=${encodeURIComponent(name || '')}&minLvl=${min || ''}&maxLvl=${max || ''}&wt=${encodeURIComponent(wt || '')}&type=1`;
    const doc = new DOMParser().parseFromString(await httpGet(url), 'text/html'), items = [], seen = new Set();
    doc.querySelectorAll('a[href*="/npc/view/"]').forEach(a => {
      const m = /\/npc\/view\/(\d+)\/?([^\/?#]*)/.exec(a.getAttribute('href') || ''), text = (a.textContent || '').replace(/\s+/g, ' ').trim(), lm = /^(.*?)\s*\((\d+)\s*lvl\)/i.exec(text);
      if (!m || !lm || seen.has(m[1])) return; seen.add(m[1]);
      const row = a.closest('tr'), rt = row ? String(row.textContent || '').toLowerCase() : '', rk = row ? [/tytan/, /kolos/, /heros/, /elita iii/, /elita ii/, /elita/, /zwykł\w*/].map(r => r.exec(rt)).find(Boolean) : null;
      let img = ''; try { const im = (row || a).querySelector('img'), sr = im && (im.getAttribute('data-src') || im.getAttribute('src') || ''); if (sr) img = new URL(sr, MW + '/').href; } catch (e) { /* */ }
      items.push({ kind: 'npc', id: m[1], name: lm[1].trim(), lvl: Number(lm[2]), rank: rk ? rk[0] : '', img, url: `${MW}/npc/view/${m[1]}/${m[2]}` });
    });
    return items;
  }
  function buildSearchView() {
    const RK = [['', 'Wszystko', '#cfd8dc'], ['elita', 'Elity', '#8bc34a'], ['heros', 'Herosi', '#c39bff'], ['tytan', 'Tytani', '#ef5350'], ['kolos', 'Kolosy', '#ff5252']];
    const rankOf = r => /tytan/.test(r) ? 'tytan' : /kolos/.test(r) ? 'kolos' : /heros/.test(r) ? 'heros' : /elit/.test(r) ? 'elita' : '';
    const effMin = () => { const h = hitOnly ? hitMin() : null; return String(Math.max(Number(lvMin) || 0, h || 0) || ''); };
    const filtersOn = () => tab === 'npc' && !!(wtOpts && wtOpts.length && rank || effMin() || lvMax);
    const rankCol = r => (RK.find(x => x[0] === rankOf(r)) || [])[2] || '#cfd8dc';
    let tab = 'npc', rank = '', wtOpts = null, lvMin = '', lvMax = '', hitOnly = !!readLS('gi_sr_hit_v1', false), seq = 0, timer = 0, serverTok = '', serverList = [], serverFull = false, shown = [];
    const sCache = new Map();
    const inp = el('input', { type: 'text', placeholder: 'Szukaj: nazwa lub fraza (np. „pan nico”, „205”)…', style: 'width:100%;box-sizing:border-box;padding:6px 8px;border-radius:5px;border:1px solid #555;background:#111;color:#eee;font-size:13px', autocomplete: 'off', spellcheck: 'false' });
    isolate(inp);
    const tabBtn = (k, t) => { const b = el('button', { textContent: t, style: 'flex:1;padding:4px;cursor:pointer;border:1px solid #555;background:#1b1b1b;color:#ddd;border-radius:4px;font-size:12px' }); b.addEventListener('click', () => { tab = k; rank = ''; paintTabs(); run(true); }); b.dataset.k = k; return b; };
    const tabs = el('div', { style: 'display:flex;gap:4px;margin:6px 0' }, tabBtn('npc', 'Potwory'), tabBtn('item', 'Przedmioty'));
    const chips = el('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px' });
    const mkLv = (ph, set) => { const i = isolate(el('input', { type: 'number', min: 1, max: 600, placeholder: ph, style: 'width:64px;padding:3px 5px;border-radius:4px;border:1px solid #555;background:#111;color:#eee;font-size:12px' })); let tm = 0; i.addEventListener('input', () => { set(i.value.replace(/\D/g, '')); clearTimeout(tm); tm = setTimeout(() => run(true), 350); }); return i; };
    const lvRow = el('div', { style: 'display:flex;align-items:center;gap:6px;margin-bottom:6px;color:#90a4ae;font-size:11px' }, 'Poziom od', mkLv('min', v => { lvMin = v; }), 'do', mkLv('max', v => { lvMax = v; }));
    const hitChk = isolate(el('input', { type: 'checkbox', checked: hitOnly })), hitLbl = el('span');
    const hitRow = el('label', { style: 'display:block;margin-bottom:6px;font-size:11px;color:#b0bec5' }, hitChk, ' ', hitLbl);
    const paintHit = () => { const m = hitMin(); hitLbl.textContent = m ? 'Tylko potwory, które mogę bić (od ' + m + ' lvl)' : 'Tylko potwory, które mogę bić (ustaw w ustawieniach okna)'; hitRow.style.display = tab === 'npc' ? '' : 'none'; };
    hitChk.addEventListener('change', () => { hitOnly = hitChk.checked; writeLS('gi_sr_hit_v1', hitOnly); run(true); });
    const status = el('div', { style: 'color:#90a4ae;font-size:11px;min-height:14px;margin-bottom:4px' });
    const list = el('div', { style: 'max-height:46vh;overflow:auto' });
    const root = el('div', { style: 'padding:8px;min-width:300px;font-size:12px;color:#e8e8e8' }, inp, tabs, chips, lvRow, hitRow, status, list);
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Ustaw, ile poziomów poniżej siebie możesz bić na swoim świecie. Potem w oknie wyszukiwarki zaznacz „Tylko potwory, które mogę bić”.'), hitControl(() => { paintHit(); if (hitOnly) run(true); }));
    function paintTabs() {
      tabs.querySelectorAll('button').forEach(b => { const on = b.dataset.k === tab; b.style.background = on ? '#3a3a1a' : '#1b1b1b'; b.style.borderColor = on ? '#d9b13a' : '#555'; });
      paintHit(); lvRow.style.display = tab === 'npc' ? 'flex' : 'none'; chips.replaceChildren(); if (tab !== 'npc') return;
      const CH = (wtOpts && wtOpts.length) ? [['', 'Wszystko', '#cfd8dc']].concat(wtOpts.map(o => [o.v, o.t, (RK.find(x => x[0] === rankOf(o.t.toLowerCase())) || [])[2] || '#cfd8dc'])) : RK;
      CH.forEach(([k, t, c]) => { const b = el('button', { textContent: t, style: 'padding:2px 8px;cursor:pointer;border-radius:10px;font-size:11px;border:1px solid ' + c + ';background:' + (rank === k ? c : 'transparent') + ';color:' + (rank === k ? '#111' : c) }); b.addEventListener('click', () => { rank = k; paintTabs(); if (wtOpts && wtOpts.length) run(true); else render(); }); chips.append(b); });
    }
    const toks = q => normName(q).split(/\s+/).filter(Boolean);
    const longest = t => t.slice().sort((a, b) => b.length - a.length)[0] || '';
    function matches(r, t) {
      const nm = normName(r.name) + ' ' + (r.lvl || '');
      return t.every(x => /^\d+$/.test(x) ? (String(r.lvl || '') === x || nm.includes(x)) : nm.includes(x));
    }
    async function fetchServer(tok, kind) {
      const key = kind + '|' + tok; if (sCache.has(key)) return sCache.get(key);
      let res;
      if (kind === 'npcf') { const [nm, wt, mn, mx] = tok.split('\u0001'); const items = await mwQuery(nm, wt, mn, mx); res = { list: items, full: items.length >= 25 }; }
      else if (kind === 'npc') { const r = await mwSearch(tok, 0); res = { list: r.items.map(i => ({ kind: 'npc', id: i.id, name: i.name, lvl: i.lvl, rank: i.rank, img: i.img, url: i.url })), full: r.items.length >= 25 }; }
      else {
        const doc = new DOMParser().parseFromString(await httpGet(MW + '/item?name=' + encodeURIComponent(tok)), 'text/html'), out = [], seen = new Set();
        doc.querySelectorAll('a[href*="/item/view/"]').forEach(a => { const m = /\/item\/view\/(\d+)\/?([^\/?#]*)/.exec(a.getAttribute('href') || ''), nm = (a.textContent || '').replace(/\s+/g, ' ').trim(); if (!m || !nm || seen.has(m[1])) return; seen.add(m[1]); let img = ''; try { const row = a.closest('tr') || a.parentElement, im = row && row.querySelector('img'), sr = im && (im.getAttribute('data-src') || im.getAttribute('src') || ''); if (sr) img = new URL(sr, MW + '/').href; } catch (e) { /* */ } out.push({ kind: 'item', id: m[1], slug: m[2], name: nm, img, url: MW + '/item/view/' + m[1] + '/' + m[2] }); });
        res = { list: out, full: out.length >= 200 };
      }
      sCache.set(key, res); if (sCache.size > 60) sCache.delete(sCache.keys().next().value); return res;
    }
    function render() {
      const t = toks(inp.value); list.replaceChildren();
      if (!t.length && !filtersOn()) { status.textContent = 'Wpisz fragment nazwy albo wybierz typ / przedział poziomów.'; return; }
      let arr = serverList.filter(r => matches(r, t)); if (tab === 'npc' && effMin()) arr = arr.filter(r => (r.lvl || 0) >= Number(effMin())); if (tab === 'npc' && rank && !(wtOpts && wtOpts.length)) arr = arr.filter(r => rankOf(r.rank) === rank);
      arr.sort((a, b) => { const an = normName(a.name), bn = normName(b.name), q = t.join(' '); return (an.startsWith(q) ? 0 : 1) - (bn.startsWith(q) ? 0 : 1) || (b.lvl || 0) - (a.lvl || 0); });
      shown = arr.slice(0, 80);
      status.textContent = arr.length ? ('Wyniki: ' + arr.length + (serverFull ? ' (lista z serwisu jest ucięta – doprecyzuj frazę)' : '')) : (serverTok === '…' ? 'Szukam…' : 'Brak wyników.');
      const fr = document.createDocumentFragment(); shown.forEach(r => fr.append(row(r))); list.append(fr);
    }
    function row(r) {
      const head = el('div', { style: 'display:flex;align-items:center;gap:6px;padding:3px 4px;cursor:pointer;border-radius:4px' },
        r.img ? el('img', { src: r.img, style: 'width:28px;height:28px;object-fit:contain;image-rendering:pixelated;flex:none' }) : el('span', { style: 'width:28px;flex:none' }),
        el('span', { style: 'flex:1;color:' + (r.kind === 'npc' ? rankCol(r.rank) : '#e8e8e8') }, r.name + (r.kind === 'npc' ? ' (' + r.lvl + ')' : '')),
        r.kind === 'npc' && r.rank ? el('span', { style: 'font-size:10px;color:#90a4ae' }, r.rank) : '');
      head.onmouseenter = () => { head.style.background = 'rgba(255,255,255,.07)'; }; head.onmouseleave = () => { head.style.background = ''; };
      const box = el('div'), wrap = el('div', {}, head, box); let open = false;
      head.addEventListener('click', () => { open = !open; box.replaceChildren(); if (open) fillDetail(r, box); });
      return wrap;
    }
    async function fillDetail(r, box) {
      box.append(el('div', { style: 'padding:4px 6px;color:#90a4ae' }, 'Wczytuję…'));
      try {
        if (r.kind === 'npc') {
          const d = await mwNpc({ id: r.id, url: r.url }); box.replaceChildren();
          const wrap = el('div', { style: 'padding:4px 6px 8px;border-left:2px solid ' + rankCol(r.rank) + ';margin:2px 0 4px 8px' });
          if (d.respawn) wrap.append(el('div', { style: 'color:#90a4ae;font-size:11px' }, 'Czas respawnu: ' + d.respawn));
          mwDropSections(d, wrap);
          const byMap = new Map(); (d.spots || []).forEach(z => { if (!byMap.has(z.map)) byMap.set(z.map, []); byMap.get(z.map).push('(' + z.x + ',' + z.y + ')'); });
          if (byMap.size) { wrap.append(el('div', { style: 'margin:8px 0 2px;font-size:11px;font-weight:bold;color:#90a4ae' }, 'Miejsca respawnu')); byMap.forEach((v, k) => wrap.append(el('div', { style: 'font-size:11px' }, k + ': ' + v.join(' ')))); }
          wrap.append(el('div', { style: 'margin-top:6px' }, el('a', { href: r.url, target: '_blank', rel: 'noopener', textContent: 'Strona na MargoWorld ↗', style: 'color:#d9b13a' })));
          box.append(wrap);
        } else {
          const doc = new DOMParser().parseFromString(await httpGet(r.url), 'text/html'), npcs = [], seen = new Set();
          doc.querySelectorAll('a[href*="/npc/view/"]').forEach(a => { const m = /\/npc\/view\/(\d+)\/?([^\/?#]*)/.exec(a.getAttribute('href') || ''), tx = (a.textContent || '').replace(/\s+/g, ' ').trim(), lm = /^(.*?)\s*\((\d+)\s*lvl\)/i.exec(tx); if (!m || !lm || seen.has(m[1])) return; seen.add(m[1]); npcs.push({ kind: 'npc', id: m[1], name: lm[1].trim(), lvl: Number(lm[2]), rank: '', img: '', url: MW + '/npc/view/' + m[1] + '/' + m[2] }); });
          box.replaceChildren(); const wrap = el('div', { style: 'padding:4px 6px 8px;margin:2px 0 4px 8px;border-left:2px solid #d9b13a' });
          wrap.append(el('div', { style: 'font-size:11px;color:#90a4ae;margin-bottom:3px' }, npcs.length ? 'Można zdobyć z (kliknij potwora):' : 'Brak informacji o źródłach na stronie przedmiotu.'));
          npcs.slice(0, 40).forEach(n => wrap.append(row(n)));
          wrap.append(el('div', { style: 'margin-top:6px' }, el('a', { href: r.url, target: '_blank', rel: 'noopener', textContent: 'Strona przedmiotu ↗', style: 'color:#d9b13a' })));
          box.append(wrap);
        }
      } catch (e) { box.replaceChildren(el('div', { style: 'color:#ef9a9a;padding:4px 6px' }, 'Błąd: ' + String(e && e.message || e))); }
    }
    async function run(force) {
      const t = toks(inp.value); const my = ++seq;
      if (filtersOn()) {
        const tk = t.length ? longest(t) : '', fk = 'npcf|' + [tk, wtOpts && wtOpts.length ? rank : '', effMin(), lvMax].join('\u0001'), cc = sCache.get(fk);
        if (!force && fk === serverTok) { render(); return; }
        if (cc) { serverTok = fk; serverList = cc.list; serverFull = cc.full; render(); return; }
        status.textContent = 'Szukam…';
        try { const r = await fetchServer([tk, wtOpts && wtOpts.length ? rank : '', effMin(), lvMax].join('\u0001'), 'npcf'); if (my !== seq) return; sCache.set(fk, r); serverTok = fk; serverList = r.list; serverFull = r.full; render(); }
        catch (e) { if (my !== seq) return; status.textContent = 'Błąd wyszukiwania: ' + String(e && e.message || e); }
        return;
      }
      if (!t.length) { serverTok = ''; serverList = []; render(); return; }
      const tok = longest(t), key = tab + '|' + tok;
      if (!force && key === serverTok) { render(); return; }               // ta sama fraza serwerowa – filtrowanie lokalne, bez sieci
      if (tok.length < 2) { status.textContent = 'Wpisz co najmniej 2 znaki.'; return; }
      const cached = sCache.get(key);
      if (cached) { serverTok = key; serverList = cached.list; serverFull = cached.full; render(); return; }
      status.textContent = 'Szukam…';
      try { const r = await fetchServer(tok, tab); if (my !== seq) return; serverTok = key; serverList = r.list; serverFull = r.full; render(); }
      catch (e) { if (my !== seq) return; status.textContent = 'Błąd wyszukiwania: ' + String(e && e.message || e); }
    }
    inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(false), 220); render(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(timer); run(false); } });
    paintTabs(); status.textContent = 'Wpisz fragment nazwy albo wybierz typ / przedział poziomów.';
    mwWtOptions().then(l => { if (l && l.length) { wtOpts = l; paintTabs(); } }).catch(() => { /* */ });
    root.focusInput = () => { try { inp.focus(); } catch (e) { /* */ } };
    return root;
  }

  // ===== Kto jest na mapie (lista graczy) =====
  const WA_ON_KEY = 'gi_wa_on_v1', WA_CFG_KEY = 'gi_wa_cfg_v1';
  let waEnabled = (() => { try { return lsGet(WA_ON_KEY) === '1'; } catch (e) { return false; } })();
  function buildWhoView() {
    const cfg = Object.assign({ sort: 'rel', clan: true, group: true, ally: true, friend: true, neutral: true, enemy: true }, readLS(WA_CFG_KEY, {}));
    const save = () => writeLS(WA_CFG_KEY, cfg);
    const PF = { w: 'Wojownik', m: 'Mag', p: 'Paladyn', t: 'Tropiciel', h: 'Łowca', b: 'Tancerz ostrzy' };
    const RL = { enemy: ['Wróg', '#ff5252', 0], group: ['Grupa', '#b554ff', 1], clan: ['Klan', '#69f0ae', 2], ally: ['Sojusznik', '#26c6da', 3], friend: ['Przyjaciel', '#ffd740', 4], neutral: ['Gracz', '#e0e0e0', 5] };
    const relOf = playerRel;
    const list = el('div', { style: 'max-height:50vh;overflow:auto' }), head = el('div', { style: 'font-size:11px;color:#90a4ae;margin-bottom:4px' });
    const root = el('div', { style: 'padding:8px;min-width:240px;font-size:12px;color:#e8e8e8' }, head, list);
    let sig = '';
    function tick() {
      if (!waEnabled || !root.isConnected || !root.offsetParent) return;
      const E = W.Engine, hd = safe(() => E.hero.d, null); if (!hd) return;
      const raw = safe(() => E.others.check(), null) || safe(() => E.others.list, null) || {}, seen = new Set(), arr = [];
      Object.values(raw).forEach(o => {
        const d = (o && o.d) ? o.d : o; if (!d || !d.nick || d.nick === hd.nick) return; const key = String(d.id != null ? d.id : d.nick); if (seen.has(key)) return; seen.add(key);
        const rl = relOf(o || {}, d, hd); if (cfg[rl] === false) return;
        arr.push({ id: d.id, relN: d.relation, nick: d.nick, fight: playerFight(o, d), lvl: d.lvl || 0, prof: String(d.prof || '').toLowerCase(), rl, dist: Math.max(Math.abs((d.x || 0) - hd.x), Math.abs((d.y || 0) - hd.y)), x: d.x, y: d.y });
      });
      arr.sort((a, b) => cfg.sort === 'lvl' ? (b.lvl - a.lvl) : cfg.sort === 'nick' ? a.nick.localeCompare(b.nick, 'pl') : ((RL[a.rl][2] - RL[b.rl][2]) || a.nick.localeCompare(b.nick, 'pl')));
      const sg = safe(() => E.map.d.name, '') + '|' + arr.map(a => a.nick + a.lvl + a.rl + (a.fight ? 'F' : '')).join(',');
      if (sg === sig) return; sig = sg;
      const cnt = {}; arr.forEach(a => { cnt[a.rl] = (cnt[a.rl] || 0) + 1; });
      head.textContent = (safe(() => E.map.d.name, '') || 'Mapa') + ' – graczy: ' + arr.length + Object.keys(RL).filter(k => cnt[k] && k !== 'neutral').map(k => ' · ' + RL[k][0].toLowerCase() + ': ' + cnt[k]).join('');
      list.replaceChildren();
      const fr = document.createDocumentFragment();
      arr.forEach(a => fr.append(el('div', { style: 'display:flex;align-items:center;gap:6px;padding:2px 2px;border-bottom:1px solid rgba(255,255,255,.06)', title: (PF[a.prof] || '') + ' · pozycja (' + a.x + ',' + a.y + ') · relacja ' + (a.relN != null ? a.relN : '–') + '\nPrawy przycisk: menu (zaproszenie do grupy)', oncontextmenu: e => { e.preventDefault(); e.stopPropagation(); whoMenu(e, a); } },
        el('span', { style: 'width:8px;height:8px;border-radius:50%;flex:none;background:' + RL[a.rl][1] }),
        el('span', { style: 'flex:1;color:' + RL[a.rl][1] + ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, a.fight ? el('span', { style: 'color:#ff2d2d;font-size:16px;line-height:12px;font-weight:bold;text-shadow:0 0 2px #000,0 0 2px #000;margin-right:3px', textContent: '⚔' }) : '', a.nick),
        el('span', { style: 'color:#ffd54f;flex:none' }, String(a.lvl || '')),
        el('span', { style: 'color:#90a4ae;flex:none;width:22px;text-align:center' }, (a.prof || '').toUpperCase())))); 
      if (!arr.length) fr.append(el('div', { style: 'color:#90a4ae;padding:6px 0' }, 'Nikogo więcej na tej mapie.'));
      list.append(fr);
    }
    let menu = null;
    const closeMenu = () => { if (menu) { menu.remove(); menu = null; } };
    document.addEventListener('mousedown', e => { if (menu && !menu.contains(e.target)) closeMenu(); }, true);
    const flash = t => { const old = head.textContent; head.textContent = t; head.style.color = '#ffd54f'; setTimeout(() => { head.style.color = ''; sig = ''; }, 2200); };
    function whoMenu(e, a) {
      closeMenu();
      const item = (t, fn) => el('div', { textContent: t, style: 'padding:5px 12px;cursor:pointer;white-space:nowrap', onmouseenter: ev => { ev.target.style.background = 'rgba(255,255,255,.12)'; }, onmouseleave: ev => { ev.target.style.background = ''; }, onclick: () => { closeMenu(); fn(); } });
      menu = el('div', { style: 'position:fixed;z-index:100030;background:#16201a;border:1px solid #d9b13a;border-radius:5px;color:#eee;font-size:12px;box-shadow:0 4px 14px #000;padding:3px 0;left:' + Math.min(e.clientX, innerWidth - 190) + 'px;top:' + Math.min(e.clientY, innerHeight - 100) + 'px' },
        el('div', { style: 'padding:3px 12px;color:#ffd54f;font-weight:bold;border-bottom:1px solid #444' }, a.nick),
        el('div', { style: 'padding:3px 12px;color:#90a4ae;font-size:11px;border-top:1px solid #444;margin-top:2px' }, 'Kod relacji gry: ' + (a.relN != null ? a.relN : '–') + (REL_USER[a.relN] ? ' (ustawiony: ' + RL[REL_USER[a.relN]][0] + ')' : '')),
        ...(a.relN != null ? [['enemy', '⚔ Ten kod = Wróg'], ['ally', '🤝 Ten kod = Sojusznik'], ['friend', '★ Ten kod = Przyjaciel'], ['clan', '🛡 Ten kod = Klan'], ['neutral', '○ Ten kod = Gracz (neutralny)']].map(([k, t]) => item(t, () => { relUserSet(a.relN, k); sig = ''; flash('Kod relacji ' + a.relN + ' → ' + RL[k][0]); })) : []),
        ...(a.relN != null && REL_USER[a.relN] ? [item('↺ Przywróć domyślne dla kodu ' + a.relN, () => { relUserSet(a.relN, null); sig = ''; flash('Przywrócono domyślne'); })] : []),
        item('➕ Zaproś do grupy', () => { flash(invitePlayer(a.id) ? 'Wysłano zaproszenie do grupy: ' + a.nick : 'Nie udało się wysłać zaproszenia (brak funkcji gry).'); }),
        item('📋 Kopiuj nick', () => { try { navigator.clipboard.writeText(a.nick); flash('Skopiowano: ' + a.nick); } catch (er) { /* */ } }));
      document.body.append(menu);
    }
    setInterval(() => { try { tick(); } catch (e) { /* */ } }, 700);
    const cb = (k, t) => { const c = isolate(el('input', { type: 'checkbox', checked: cfg[k] !== false })); c.addEventListener('change', () => { cfg[k] = c.checked; sig = ''; save(); }); return el('label', { style: 'display:inline-block;margin:2px 8px 2px 0' }, c, ' ' + t); };
    const sel = isolate(el('select', {}, ...[['rel', 'wg relacji, potem alfabetycznie'], ['lvl', 'wg poziomu'], ['nick', 'alfabetycznie']].map(([v, t]) => el('option', { value: v, textContent: t, selected: cfg.sort === v }))));
    sel.addEventListener('change', () => { cfg.sort = sel.value; sig = ''; save(); });
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Lista graczy na twojej mapie z kolorem relacji, poziomem i profesją. Tylko odczyt – to, co gra i tak pokazuje.'),
      el('div', {}, cb('enemy', 'Wrogowie'), cb('group', 'Grupa'), cb('clan', 'Klan'), cb('ally', 'Sojusznicy'), cb('friend', 'Przyjaciele'), cb('neutral', 'Pozostali')), el('div', { style: 'margin-top:6px' }, 'Sortowanie: ', sel), playerDiagButton(), fightDiagButton());
    return root;
  }

  // ===== wspólne pomocniki interfejsu ustawień (nowe dodatki) =====
  const uiChk = (cfg, k, t, save, cb) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[k] })); c.addEventListener('change', () => { cfg[k] = c.checked; save(); if (cb) cb(); }); return el('label', { style: 'display:block;margin:3px 0' }, c, ' ' + t); };
  const uiRng = (cfg, k, t, min, max, step, save, cb, unit) => { const v = el('span', { textContent: cfg[k] + (unit || '') }), r = isolate(el('input', { type: 'range', min, max, step, value: cfg[k], style: 'width:150px;vertical-align:middle' })); r.addEventListener('input', () => { cfg[k] = Number(r.value); v.textContent = cfg[k] + (unit || ''); save(); if (cb) cb(); }); return el('div', { style: 'margin:4px 0' }, t + ': ', r, ' ', v); };
  const uiSel = (cfg, k, t, opts, save, cb) => { const s = isolate(el('select', {}, ...opts.map(([v, l]) => el('option', { value: v, textContent: l, selected: String(cfg[k]) === v })))); s.addEventListener('change', () => { cfg[k] = s.value; save(); if (cb) cb(); }); return el('div', { style: 'margin:4px 0' }, t + ': ', s); };
  const uiCol = (cfg, k, t, save, cb) => { const i = isolate(el('input', { type: 'color', value: cfg[k] })); i.addEventListener('input', () => { cfg[k] = i.value; save(); if (cb) cb(); }); return el('div', { style: 'margin:4px 0' }, t + ': ', i); };
  const MO_TCOL = { game: '#d9b13a', fantasy: '#c9b25a', classic: '#4fc3f7', crimson: '#e0524a', violet: '#9575ff', gold: '#d4af37', mono: '#9a9a9a' };
  function moThemeAcc() {
    let acc = MO_TCOL[getTheme()] || MO_TCOL.game; const g = readLS(GT_CFG_KEY, null);
    if (gtEnabled && g && g.theme !== 'none' && !g.sync && typeof g.h === 'number') acc = 'hsl(' + g.h + ' ' + Math.max(30, Number(g.s) || 50) + '% 58%)';
    return acc;
  }
  const moHue = c => { let m = /^hsl\(\s*(\d+)/.exec(c); if (m) return Number(m[1]); m = /^#([0-9a-f]{6})$/i.exec(c); if (!m) return 45; const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 45; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = Math.round(h * 60); return h < 0 ? h + 360 : h; };

  // ===== wspólna nakładka na potwory (E2 Border, Podświetlenie grup) – rysowana w klatce rysowania bohatera, bez opóźnienia =====
  const MO = (() => {
    const rels = new Map(), painters = new Map(), hookPreds = new Map(); let cv = null, ctx = null, list = [], listT = 0, dom = { t: 0, gc: null, box: null }; const boxes = new Map();
    const ensure = () => {
      if (!cv) { cv = document.createElement('canvas'); cv.id = 'gi-mo-canvas'; ctx = cv.getContext('2d'); }
      const lay = document.querySelector('.game-layer');
      const base = 'position:fixed;pointer-events:none;';
      if (!lay || !lay.parentElement) { if (cv.parentElement !== document.body) document.body.append(cv); cv.style.zIndex = '40'; cv.style.cssText += base; return; }
      const z = parseInt(getComputedStyle(lay).zIndex, 10), zs = isNaN(z) ? 'auto' : String(z);
      if (cv.previousElementSibling !== lay || cv.dataset.z !== zs) { lay.after(cv); cv.dataset.z = zs; cv.style.zIndex = zs; }
      cv.style.position = 'fixed'; cv.style.pointerEvents = 'none';
    };
    function refresh(now) {
      if (now - listT < 150) return; listT = now;
      const raw = safe(() => W.Engine.npcs.check(), null) || {}, out = [];
      Object.values(raw).forEach(wo => { const n = (wo && wo.d) ? wo.d : wo; if (!n || typeof n.x !== 'number' || typeof n.y !== 'number') return; out.push({ id: n.id != null ? n.id : n.x + ',' + n.y, nick: n.nick || '', x: n.x, y: n.y, wt: n.wt || 0, grp: Number(n.grp) || 0, lvl: n.lvl || 0, w: (wo && typeof wo.draw === 'function') ? wo : null }); });
      list = out;
      out.forEach(o => { if (o.w && !hasHk(o.w, 'mo')) { let need = false; hookPreds.forEach(fn => { if (!need && fn(o)) need = true; }); if (need) hookDraw(o.w, b => { const h = safe(() => W.Engine.hero, null); let rx = Number(h && h.rx), ry = Number(h && h.ry); const hd = h && h.d; if (hd && (!(rx > 0 && ry > 0) || Math.abs(rx - hd.x) > 2)) { if (rx > 0 && Math.abs(rx / 32 - hd.x) <= 2) { rx /= 32; ry /= 32; } else { rx = hd.x; ry = hd.y; } } boxes.set(String(o.id), { b, t: performance.now(), rx, ry }); sched(); }, 'mo'); } });
      boxes.forEach((v, k) => { if (now - v.t > 5000) { boxes.delete(k); rels.delete(k); } });
    }
    function paint() {
      if (!painters.size) { if (cv) cv.style.display = 'none'; return; }
      const now = performance.now();
      if (document.hidden || inBattle()) { if (cv) cv.style.display = 'none'; return; }
      hookHero();
      if (!dom.t || now - dom.t > 500 || !dom.box || !dom.box.isConnected) { const ly = document.querySelector('.game-layer'), gc = document.querySelector('#GAME_CANVAS') || (ly && ly.querySelector('canvas')); dom = { t: now, gc, box: gc || ly }; }
      if (!dom.box) return; const rc = dom.box.getBoundingClientRect(); if (rc.width < 50) { if (cv) cv.style.display = 'none'; return; }
      ensure(); const wpx = Math.round(rc.width), hpx = Math.round(rc.height);
      if (cv.width !== wpx || cv.height !== hpx) { cv.width = wpx; cv.height = hpx; }
      cv.style.left = rc.left + 'px'; cv.style.top = rc.top + 'px'; cv.style.width = wpx + 'px'; cv.style.height = hpx + 'px'; cv.style.display = '';
      const hero = safe(() => W.Engine.hero, null), hd = hero && hero.d; if (!hd) return;
      refresh(now);
      const hb = (HERO_SEEN.b && now - HERO_SEEN.t < 600) ? HERO_SEEN.b : null, sc = rc.width / ((hb && hb.cw) || (dom.gc && dom.gc.width) || rc.width);
      let rx = Number(hero.rx), ry = Number(hero.ry); if (!(rx > 0 && ry > 0) || Math.abs(rx - hd.x) > 2) { if (rx > 0 && Math.abs(rx / 32 - hd.x) <= 2) { rx /= 32; ry /= 32; } else { rx = hd.x; ry = hd.y; } }
      const an = hb ? heroAnchor(hb, rx, ry) : null, hx = an ? an.x * sc : rc.width / 2, hfy = an ? an.y * sc : rc.height / 2 + 24 * sc;
      const tile = 32 * sc, ux = an ? an.x : rc.width / 2 / sc, uy = an ? an.y : (rc.height / 2 + 24 * sc) / sc;
      const co = camOff(), tx = n => co ? Math.round(n.x * 32 + 16 - co[0]) * sc : Math.round(ux + (n.x - rx) * 32) * sc, tb = n => co ? Math.round((n.y + 1) * 32 - co[1]) * sc : Math.round(uy + (n.y - ry) * 32) * sc;
      const g = { sc, tile, now, w: wpx, h: hpx,
        tileRect: n => { const bx = boxes.get(String(n.id)); if (bx && bx.b.img && now - bx.t < 90) { const b = bx.b; return { x: Math.round(b.l) * sc + b.w * sc / 2 - tile / 2, y: Math.round(b.t) * sc + b.h * sc - tile + 4 * sc, w: tile, h: tile }; } return { x: tx(n) - tile / 2, y: tb(n) - tile, w: tile, h: tile }; },
        rectOf: n => { const bx = boxes.get(String(n.id)); if (bx && bx.b.img && now - bx.t < 90) return { x: Math.round(bx.b.l) * sc, y: Math.round(bx.b.t) * sc, w: bx.b.w * sc, h: bx.b.h * sc }; if (bx && now - bx.t < 600) { const h = Math.max(tile, (bx.b.bot - bx.b.top) * sc), w = Math.max(tile, h * 0.7), bot = tb(n) + 4 * sc; return { x: tx(n) - w / 2, y: bot - h, w, h }; } return { x: tx(n) - tile / 2, y: tb(n) - tile, w: tile, h: tile }; } };
      g.sprite = n => {
        const bx = boxes.get(String(n.id)); if (!bx || !bx.b.img || now - bx.t > 90) return null; const b = bx.b;
        return { img: b.img, sx: b.sx, sy: b.sy, sw: b.sw, sh: b.sh, fl: b.fl, x: Math.round(b.l) * sc, y: Math.round(b.t) * sc, w: Math.max(1, Math.round(b.w * sc)), h: Math.max(1, Math.round(b.h * sc)) };
      };
      ctx.clearRect(0, 0, wpx, hpx);
      painters.forEach((fn, pid) => { const t0 = PERF.on ? performance.now() : 0; try { fn(ctx, g, list); } catch (e) { /* */ } if (PERF.on) perfAdd('nakładka · ' + pid, performance.now() - t0); });
    }
    let pend = false; const sched = () => { if (pend) return; pend = true; queueMicrotask(() => { pend = false; try { paint(); } catch (e) { /* */ } }); };
    HERO_SEEN.cbs.push(sched);
    (function fb() { giRaf(fb); if (painters.size && performance.now() - HERO_SEEN.t > 120) { try { paint(); } catch (e) { /* */ } } })();
    return { register: (id, fn, hp) => { painters.set(id, fn); if (hp) hookPreds.set(id, hp); else hookPreds.delete(id); }, unregister: id => { painters.delete(id); hookPreds.delete(id); if (!painters.size && cv) cv.style.display = 'none'; } };
  })();
  const MO_ANIMS = [['none', 'brak'], ['pulse', 'pulsowanie'], ['breathe', 'oddychanie (grubość + poświata)'], ['march', 'maszerujące kreski'], ['chase', 'biegnące światło po ramce'], ['rainbow', 'tęcza'], ['neon', 'neon (migotanie)']];
  const moAnimCol = (col, anim, T, q) => { if (anim !== 'rainbow') return col; const h = (T / 8) % 360; return 'hsl(' + (q ? Math.floor(h / 30) * 30 : Math.round(h)) + ' 90% 60%)'; };
  function moFrame(ctx, r, o) {
    const p = o.pad || 0, x = r.x - p, y = r.y - p, w = r.w + 2 * p, h = r.h + 2 * p, T = o.now || performance.now(), an = o.anim || 'none';
    let alpha = o.alpha, lw = o.width, col = moAnimCol(o.color, an, T, false), blur = 0;
    if (an === 'pulse') alpha *= 0.62 + 0.38 * Math.sin(T / 260);
    else if (an === 'breathe') { const k = 0.5 + 0.5 * Math.sin(T / 420); lw *= 0.8 + 0.5 * k; blur = 4 + 14 * k; }
    else if (an === 'neon') alpha *= (Math.sin(T / 57) + Math.sin(T / 23) > 1.75) ? 0.3 : 1;
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const path = () => {
      ctx.beginPath();
      if (o.shape === 'ellipse') { ctx.ellipse(x + w / 2, y + h - 2, w * 0.62, Math.max(6, w * 0.2), 0, 0, Math.PI * 2); }
      else if (o.shape === 'round') { const rr = Math.min(10, w / 3, h / 3); ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr); ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath(); }
      else if (o.shape === 'corners') { const L = Math.max(6, Math.min(w, h) * 0.3); [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([cx, cy, sx, sy]) => { ctx.moveTo(cx + sx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * L); }); }
      else ctx.rect(x, y, w, h);
    };
    const per = o.shape === 'ellipse' ? 2 * Math.PI * Math.sqrt((Math.pow(w * 0.62, 2) + Math.pow(Math.max(6, w * 0.2), 2)) / 2) : 2 * (w + h);
    if (o.fill) { path(); ctx.globalAlpha = alpha * o.fill; ctx.fill(); }
    if (lw > 0) {
      ctx.lineWidth = lw;
      if (o.outline) { path(); ctx.globalAlpha = Math.min(1, alpha * 0.75); ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.lineWidth = lw + 2.6; ctx.setLineDash([]); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = lw; }
      const gl = o.line === 'glow' || blur; if (gl) { ctx.shadowColor = col; ctx.shadowBlur = blur || (8 + lw * 3); }
      if (an === 'chase') {
        path(); ctx.globalAlpha = alpha * 0.4; ctx.setLineDash([]); ctx.stroke();
        const seg = Math.max(18, per * 0.2); path(); ctx.globalAlpha = alpha; ctx.setLineDash([seg, Math.max(1, per - seg)]); ctx.lineDashOffset = -(T / 14) % per; ctx.lineWidth = lw + 1; ctx.shadowColor = col; ctx.shadowBlur = 10 + lw * 2; ctx.stroke();
      } else {
        if (an === 'march') { ctx.setLineDash([Math.max(5, lw * 3), Math.max(4, lw * 2)]); ctx.lineDashOffset = -T / 35; }
        else if (o.line === 'dash') ctx.setLineDash([Math.max(4, lw * 3), Math.max(3, lw * 2)]);
        path(); ctx.globalAlpha = alpha; ctx.stroke();
      }
    }
    ctx.restore();
    if (o.dbl && !o.inner) moFrame(ctx, r, Object.assign({}, o, { pad: p + lw + 3, alpha: o.alpha * 0.55, width: Math.max(1, lw * 0.6), fill: 0, dbl: false, inner: true }));
  }
  // znaczek nad sylwetką: skacząca strzałka i/lub etykieta
  function moBadge(ctx, r, col, text, arrow, T) {
    const cx = r.x + r.w / 2; let y = r.y - 4;
    ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    if (text) { ctx.font = 'bold 12px Arial'; const tw = ctx.measureText(text).width + 10; ctx.globalAlpha = 0.92; ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.strokeStyle = col; ctx.lineWidth = 1.5; const bx = cx - tw / 2, by = y - 16; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, tw, 16, 5) : ctx.rect(bx, by, tw, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.fillText(text, cx, y - 4); y -= 20; }
    if (arrow) { const b = Math.abs(Math.sin(T / 300)) * 6; ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 7, y - 12 - b); ctx.lineTo(cx + 7, y - 12 - b); ctx.lineTo(cx, y - b); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    ctx.restore();
  }

  // obrys sylwetki: kolorowy kontur dookoła faktycznego kształtu sprite'a (kopie sylwetki przesunięte po okręgu, minus wnętrze)
  const MOC = { cache: new Map(), ids: new WeakMap(), n: 0 };
  function moContour(ctx, sp, col, width, alpha, glow) {
    const pw = Math.max(1, Math.ceil(width)); let id = MOC.ids.get(sp.img); if (!id) { id = ++MOC.n; MOC.ids.set(sp.img, id); }
    const key = [id, sp.sx, sp.sy, sp.sw, sp.sh, sp.fl ? 1 : 0, sp.w, sp.h, col, pw].join('|'); let ring = MOC.cache.get(key);
    if (!ring) {
      if (MOC.cache.size > 300) MOC.cache.clear();
      const W2 = sp.w + 2 * pw, H2 = sp.h + 2 * pw, mk = () => { const c = document.createElement('canvas'); c.width = W2; c.height = H2; return c; };
      const put = x => { x.save(); if (sp.fl) { x.translate(W2, 0); x.scale(-1, 1); } x.drawImage(sp.img, sp.sx, sp.sy, sp.sw, sp.sh, pw, pw, sp.w, sp.h); x.restore(); };
      const sil = mk(), sx = sil.getContext('2d'); put(sx); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = col; sx.fillRect(0, 0, W2, H2);
      ring = mk(); const rx = ring.getContext('2d'), N = Math.max(10, pw * 8);
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; rx.drawImage(sil, Math.cos(a) * pw, Math.sin(a) * pw); }
      rx.globalCompositeOperation = 'destination-out'; put(rx); MOC.cache.set(key, ring);
    }
    ctx.save(); ctx.globalAlpha = alpha; if (glow) { ctx.shadowColor = col; ctx.shadowBlur = 6 + pw * 2; } ctx.drawImage(ring, sp.x - pw, sp.y - pw); ctx.restore();
  }

  // ===== E2 Border: obramówka wokół elity II i potworów z jego grupy =====
  const E2_ON_KEY = 'gi_e2b_on_v1', E2_CFG_KEY = 'gi_e2b_cfg_v1';
  let e2Enabled = (() => { try { return lsGet(E2_ON_KEY) === '1'; } catch (e) { return false; } })();
  function buildE2BorderView() {
    const cfg = Object.assign({ shape: 'round', line: 'glow', colMode: 'e2', color: '#ff9800', width: 3, pad: 3, alpha: 0.95, pulse: true, group: true, gAlpha: 0.6, gShape: 'rect', gFill: 0.12, e3: false, anim: 'chase', outline: true, dbl: false, arrow: true, tag: true, gAnim: 'march' }, (() => { const v = readLS(E2_CFG_KEY, {}); if (v && v.anim === undefined && v.pulse !== undefined) v.anim = v.pulse ? 'pulse' : 'none'; return v; })());
    const save = () => writeLS(E2_CFG_KEY, cfg);
    const colorOf = () => cfg.colMode === 'theme' ? moThemeAcc() : cfg.colMode === 'custom' ? cfg.color : '#ff9800';
    function painter(ctx, g, list) {
      const bosses = list.filter(n => (n.wt >= 20 && n.wt < 30) || (cfg.e3 && n.wt >= 30 && n.wt < 80)); if (!bosses.length) return;
      const col = colorOf(), pulse = 1;
      bosses.forEach(b => {
        if (cfg.group && b.grp) list.forEach(m => { if (m !== b && m.grp === b.grp && !bosses.includes(m)) moFrame(ctx, g.tileRect(m), { shape: cfg.gShape, line: cfg.line === 'glow' ? 'solid' : cfg.line, color: col, width: Math.max(1, cfg.width - 1), pad: 1, alpha: cfg.gAlpha, fill: cfg.gFill, anim: cfg.gAnim, outline: cfg.outline, now: g.now }); });
        const rb = g.rectOf(b);
        moFrame(ctx, rb, { shape: cfg.shape, line: cfg.line, color: col, width: cfg.width, pad: cfg.pad, alpha: cfg.alpha, anim: cfg.anim, outline: cfg.outline, dbl: cfg.dbl, now: g.now });
        if (cfg.arrow || cfg.tag) moBadge(ctx, { x: rb.x, y: rb.y - cfg.pad - cfg.width, w: rb.w, h: rb.h }, moAnimCol(col, cfg.anim, g.now, false), cfg.tag ? (b.wt >= 30 ? 'E3' : 'E2') : '', cfg.arrow, g.now);
      });
    }
    const root = el('div');
    root.apply = () => { if (e2Enabled) MO.register('e2', painter, n => n.wt >= 20 && n.wt < 30); else MO.unregister('e2'); };
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Konfigurowalna obramówka wokół elity II oraz potworów z jego grupy – rysowana na własnej nakładce, bez wpływu na grę.'),
      uiSel(cfg, 'shape', 'Kształt ramki', [['round', 'zaokrąglona'], ['rect', 'prostokąt'], ['corners', 'same narożniki'], ['ellipse', 'elipsa pod stopami']], save),
      uiSel(cfg, 'line', 'Linia', [['glow', 'z poświatą'], ['solid', 'ciągła'], ['dash', 'przerywana']], save),
      uiSel(cfg, 'colMode', 'Kolor', [['e2', 'pomarańczowy (E2)'], ['theme', 'z motywu'], ['custom', 'własny']], save),
      uiCol(cfg, 'color', 'Własny kolor', save),
      uiRng(cfg, 'width', 'Grubość', 1, 8, 1, save, null, ' px'), uiRng(cfg, 'pad', 'Odstęp od sylwetki', 0, 14, 1, save, null, ' px'), uiRng(cfg, 'alpha', 'Przezroczystość', 0.2, 1, 0.05, save),
      uiSel(cfg, 'anim', 'Animacja ramki', MO_ANIMS, save), uiChk(cfg, 'outline', 'Ciemny obrys pod linią (lepsza czytelność)', save), uiChk(cfg, 'dbl', 'Podwójna ramka', save),
      uiChk(cfg, 'arrow', 'Skacząca strzałka nad elitą', save), uiChk(cfg, 'tag', 'Etykieta „E2” nad elitą', save), uiChk(cfg, 'e3', 'Ramka także dla elit III', save),
      uiChk(cfg, 'group', 'Pokaż też grupę E2', save),
      uiSel(cfg, 'gShape', 'Kształt ramki grupy', [['rect', 'prostokąt'], ['round', 'zaokrąglona'], ['corners', 'same narożniki'], ['ellipse', 'elipsa pod stopami']], save),
      uiSel(cfg, 'gAnim', 'Animacja ramek grupy', MO_ANIMS, save), uiRng(cfg, 'gAlpha', 'Widoczność grupy', 0.1, 1, 0.05, save), uiRng(cfg, 'gFill', 'Wypełnienie grupy', 0, 0.5, 0.02, save));
    return root;
  }

  // ===== Podświetlenie grup potworów =====
  const GH_ON_KEY = 'gi_gh_on_v1', GH_CFG_KEY = 'gi_gh_cfg_v1';
  let ghEnabled = (() => { try { return lsGet(GH_ON_KEY) === '1'; } catch (e) { return false; } })();
  function buildGroupHlView() {
    const cfg = Object.assign({ pal: 'neon', color: '#ff5252', box: true, fill: true, ring: false, link: false, label: true, shape: 'round', width: 2, alpha: 0.9, fillA: 0.16, min: 2, bosses: false, glow: false, contour: true, cw: 2, anim: 'march', outline: true, hull: false, hullAnim: 'chase', badge: true }, readLS(GH_CFG_KEY, {}));
    const save = () => writeLS(GH_CFG_KEY, cfg);
    const PAL = { neon: ['#ff4d6d', '#4dd2ff', '#7dff4d', '#ffd24d', '#c04dff', '#ff8a4d', '#4dffb8', '#ff4dd2'], soft: ['#f28b82', '#fbbc04', '#fff475', '#ccff90', '#a7ffeb', '#aecbfa', '#d7aefb', '#fdcfe8'], warm: ['#ff5252', '#ff7043', '#ffa726', '#ffca28', '#ec407a', '#d4e157'], cool: ['#40c4ff', '#18ffff', '#69f0ae', '#7c4dff', '#448aff', '#64ffda'] };
    function colorFor(grp, idx) {
      if (cfg.pal === 'single') return cfg.color;
      if (cfg.pal === 'theme') { const h = moHue(moThemeAcc()); return 'hsl(' + ((h + idx * 47) % 360) + ' 75% 60%)'; }
      const p = PAL[cfg.pal] || PAL.neon; return p[Math.abs(grp) % p.length];
    }
    function painter(ctx, g, list) {
      const groups = new Map(); list.forEach(n => { if (n.grp > 0 && (cfg.bosses || !(n.wt >= 20))) { if (!groups.has(n.grp)) groups.set(n.grp, []); groups.get(n.grp).push(n); } });
      let idx = 0;
      groups.forEach((m, grp) => {
        if (m.length < cfg.min) return; const col = colorFor(grp, idx++);
        const rs = m.map(n => g.tileRect(n));
        if (cfg.link && m.length > 1) { ctx.save(); ctx.globalAlpha = cfg.alpha * 0.7; ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, cfg.width - 0.5); ctx.setLineDash([4, 4]); ctx.beginPath(); rs.forEach((r, i) => { const cx = r.x + r.w / 2, cy = r.y + r.h / 2; if (i) ctx.lineTo(cx, cy); else ctx.moveTo(cx, cy); }); ctx.stroke(); ctx.restore(); }
        if (cfg.contour) m.forEach(n => { const sp = g.sprite(n); if (sp) { try { moContour(ctx, sp, moAnimCol(col, cfg.anim, g.now, true), cfg.cw, cfg.alpha * (cfg.anim === 'pulse' ? 0.65 + 0.35 * Math.sin(g.now / 260) : cfg.anim === 'neon' && Math.sin(g.now / 57) + Math.sin(g.now / 23) > 1.75 ? 0.35 : 1), cfg.glow || cfg.anim === 'breathe'); } catch (e) { /* */ } } });
        rs.forEach(r => {
          if (cfg.ring) moFrame(ctx, r, { shape: 'ellipse', line: cfg.glow ? 'glow' : 'solid', color: col, width: cfg.width, pad: 0, alpha: cfg.alpha, anim: cfg.anim, outline: cfg.outline, now: g.now });
          if (cfg.box || cfg.fill) moFrame(ctx, r, { shape: cfg.shape, line: cfg.glow ? 'glow' : 'solid', color: col, width: cfg.box ? cfg.width : 0, pad: 0, alpha: cfg.alpha, fill: cfg.fill ? cfg.fillA / Math.max(0.01, cfg.alpha) : 0, anim: cfg.anim, outline: cfg.outline, now: g.now });
        });
        if (cfg.hull && m.length > 1) { const x0 = Math.min(...rs.map(r => r.x)), y0 = Math.min(...rs.map(r => r.y)), x1 = Math.max(...rs.map(r => r.x + r.w)), y1 = Math.max(...rs.map(r => r.y + r.h)); moFrame(ctx, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, { shape: 'round', line: 'solid', color: col, width: 2, pad: 8, alpha: Math.min(1, cfg.alpha), anim: cfg.hullAnim, outline: cfg.outline, now: g.now });
        }
        if (cfg.label) { const r0 = m.map(n => { const sp = g.sprite(n); const t = g.tileRect(n); return sp ? { x: sp.x + sp.w / 2 - t.w / 2, y: sp.y, w: t.w, h: t.h } : t; }).sort((a, b) => a.y - b.y)[0], r = r0; ctx.save(); ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'; ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 3; const t = '×' + m.length; ctx.strokeText(t, r.x + r.w / 2, r.y - 3); ctx.fillText(t, r.x + r.w / 2, r.y - 3); ctx.restore(); }
      });
    }
    const root = el('div');
    root.apply = () => { if (ghEnabled) MO.register('gh', painter, n => n.grp > 0); else MO.unregister('gh'); };
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Podświetla potwory należące do tej samej grupy (każda grupa w innym kolorze). Rysowane na własnej nakładce.'),
      uiSel(cfg, 'pal', 'Kolory', [['neon', 'neonowe'], ['soft', 'pastelowe'], ['warm', 'ciepłe'], ['cool', 'chłodne'], ['theme', 'z motywu'], ['single', 'jeden kolor']], save),
      uiCol(cfg, 'color', 'Kolor (tryb „jeden kolor”)', save),
      uiChk(cfg, 'contour', 'Obrys sylwetki potwora (dookoła kształtu)', save), uiRng(cfg, 'cw', 'Grubość obrysu sylwetki', 1, 5, 1, save, null, ' px'), uiChk(cfg, 'box', 'Obrys kafla (ramka kwadratowa)', save), uiChk(cfg, 'fill', 'Wypełnienie', save), uiChk(cfg, 'ring', 'Elipsa pod stopami', save), uiChk(cfg, 'link', 'Linie łączące grupę', save), uiChk(cfg, 'label', 'Licznik grupy (×N)', save), uiChk(cfg, 'glow', 'Poświata', save),
      uiSel(cfg, 'anim', 'Animacja ramek', MO_ANIMS, save), uiChk(cfg, 'outline', 'Ciemny obrys pod linią (lepsza czytelność)', save), uiChk(cfg, 'hull', 'Wspólna ramka dookoła całej grupy', save), uiSel(cfg, 'hullAnim', 'Animacja wspólnej ramki', MO_ANIMS, save),
      uiSel(cfg, 'shape', 'Kształt obrysu', [['round', 'zaokrąglony'], ['rect', 'prostokąt'], ['corners', 'same narożniki']], save),
      uiRng(cfg, 'width', 'Grubość', 1, 6, 1, save, null, ' px'), uiRng(cfg, 'alpha', 'Przezroczystość', 0.2, 1, 0.05, save), uiRng(cfg, 'fillA', 'Siła wypełnienia', 0.04, 0.5, 0.02, save),
      uiRng(cfg, 'min', 'Minimalna liczebność grupy', 2, 8, 1, save), uiChk(cfg, 'bosses', 'Uwzględnij też grupy z elitami (E2+)', save));
    return root;
  }

  // ===== Jasność mapy =====
  const MB_ON_KEY = 'gi_mb_on_v1', MB_CFG_KEY = 'gi_mb_cfg_v1';
  let mbEnabled = (() => { try { return lsGet(MB_ON_KEY) === '1'; } catch (e) { return false; } })();
  function buildMapBrightView() {
    const cfg = Object.assign({ br: 70, ct: 100, sat: 100, perMap: false, maps: {} }, readLS(MB_CFG_KEY, {}));
    const save = () => writeLS(MB_CFG_KEY, cfg);
    let style = null, sig = '';
    const cur = () => { const m = cfg.perMap ? cfg.maps[safe(() => W.Engine.map.d.name, '')] : null; return m || cfg; };
    function apply() {
      if (!style) { style = document.createElement('style'); style.id = 'gi-mb-css'; document.head.append(style); }
      if (!mbEnabled) { if (style.textContent) style.textContent = ''; sig = ''; return; }
      const c = cur(), s = c.br + '|' + c.ct + '|' + c.sat; if (s === sig) return; sig = s;
      style.textContent = (c.br === 100 && c.ct === 100 && c.sat === 100) ? '' : '#GAME_CANVAS{filter:brightness(' + c.br / 100 + ') contrast(' + c.ct / 100 + ') saturate(' + c.sat / 100 + ') !important}';
    }
    setInterval(() => { try { apply(); } catch (e) { /* */ } }, 600);
    const mapLbl = el('span', { style: 'color:#90a4ae' });
    const sliders = el('div');
    const setK = (k, v) => { if (cfg.perMap) { const mn = safe(() => W.Engine.map.d.name, ''); if (mn) { cfg.maps[mn] = Object.assign({ br: cfg.br, ct: cfg.ct, sat: cfg.sat }, cfg.maps[mn], { [k]: v }); } } else cfg[k] = v; save(); sig = ''; apply(); };
    const mkS = (k, t, min, max) => { const c0 = cur(); const v = el('span', { textContent: c0[k] + '%' }), r = isolate(el('input', { type: 'range', min, max, step: 1, value: c0[k], style: 'width:150px;vertical-align:middle' })); r.addEventListener('input', () => { setK(k, Number(r.value)); v.textContent = r.value + '%'; }); r.dataset.k = k; return el('div', { style: 'margin:4px 0' }, t + ': ', r, ' ', v); };
    function build() { sliders.replaceChildren(mkS('br', 'Jasność', 20, 130), mkS('ct', 'Kontrast', 50, 150), mkS('sat', 'Nasycenie', 0, 160)); mapLbl.textContent = cfg.perMap ? 'Ustawienia zapisują się dla mapy: ' + (safe(() => W.Engine.map.d.name, '') || '–') : ''; }
    build();
    const root = el('div');
    root.apply = () => { sig = ''; apply(); };
    const pm = uiChk(cfg, 'perMap', 'Osobno dla każdej mapy (zapamiętaj)', save, () => { sig = ''; build(); apply(); });
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Przyciemnia (lub rozjaśnia) obraz mapy gry. Okna, czat, nicki i nasze nakładki zostają bez zmian.'), sliders, pm, mapLbl,
      el('button', { textContent: 'Przywróć 100%', style: 'margin-top:6px', onclick: () => { ['br', 'ct', 'sat'].forEach(k => setK(k, 100)); build(); } }));
    return root;
  }

  // ===== Margo Booster: limit FPS gry, wyłączanie animacji interfejsu, licznik FPS =====
  const BO_ON_KEY = 'gi_bo_on_v1', BO_CFG_KEY = 'gi_bo_cfg_v1';
  let boEnabled = (() => { try { return lsGet(BO_ON_KEY) === '1'; } catch (e) { return false; } })();
  function perfPanel() {
    const out = el('div', { style: 'font-size:11px;line-height:1.35;margin-top:4px' }), box = isolate(el('textarea', { readOnly: true, rows: 6, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none;margin-top:4px' }));
    const btn = el('button', { textContent: '⏱ Zmierz, co zwalnia grę (10 s)', style: 'margin-top:8px;display:block', onclick: () => {
      if (PERF.on) return; PERF.m.clear(); PERF.long = 0; PERF.frames = 0; PERF.on = true; PERF.t0 = performance.now(); btn.disabled = true; out.textContent = 'Mierzę… porusz się po mapie i najeżdżaj na potwory/przedmioty (10 s).';
      let po = null; try { po = new PerformanceObserver(l => { PERF.long += l.getEntries().length; }); po.observe({ entryTypes: ['longtask'] }); } catch (e) { /* */ }
      const fr = () => { PERF.frames++; if (PERF.on) RAF0(fr); }; RAF0(fr);
      setTimeout(() => {
        PERF.on = false; btn.disabled = false; try { po && po.disconnect(); } catch (e) { /* */ }
        const sec = (performance.now() - PERF.t0) / 1000, rows = [...PERF.m.entries()].map(([k, v]) => ({ k, perSec: v.ms / sec, n: v.n / sec, max: v.max })).sort((a, b) => b.perSec - a.perSec), tot = rows.reduce((a, r) => a + r.perSec, 0);
        const fps = PERF.frames / sec, lines = ['FPS gry: ' + fps.toFixed(0) + ' · długie zadania (>50 ms): ' + PERF.long + ' · nasze dodatki łącznie: ' + tot.toFixed(1) + ' ms/s (' + (tot / 10).toFixed(1) + '% czasu)', ...rows.slice(0, 14).map(r => r.perSec.toFixed(2) + ' ms/s · ' + r.n.toFixed(0) + '/s · max ' + r.max.toFixed(1) + ' ms · ' + r.k)];
        out.replaceChildren(el('div', { style: 'color:#ffd54f' }, lines[0]), ...rows.slice(0, 8).map(r => el('div', { style: 'display:flex;gap:6px;color:' + (r.perSec > 8 ? '#ff8a80' : r.perSec > 3 ? '#ffd54f' : '#a5d6a7') }, el('b', { style: 'flex:none;width:62px' }, r.perSec.toFixed(1) + ' ms/s'), el('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, r.k))));
        box.value = lines.join('\n'); box.style.display = 'block';
      }, 10000);
    } });
    return el('div', {}, btn, out, box);
  }
  function fpsTestPanel(getCfg, isOn) {
    const out = el('div', { style: 'font-size:11px;line-height:1.4;margin-top:4px;white-space:pre-wrap' });
    const btn = el('button', { textContent: '📏 Test klatek: przeglądarka vs gra (3 s)', style: 'margin-top:8px;display:block', onclick: () => {
      const hero = safe(() => W.Engine.hero, null); if (btn.disabled) return; btn.disabled = true; out.textContent = 'Mierzę 3 s…';
      let nb = 0, ng = 0, run = true; const orig = hero && hero.draw, wrapped = typeof orig === 'function' ? function () { ng++; return orig.apply(this, arguments); } : null;
      if (wrapped) { try { hero.draw = wrapped; } catch (e) { /* */ } }
      const t0 = performance.now(), fr = () => { nb++; if (run) RAF0(fr); }; RAF0(fr);
      setTimeout(() => {
        run = false; const sec = (performance.now() - t0) / 1000; try { if (wrapped && hero.draw === wrapped) hero.draw = orig; } catch (e) { /* */ }
        btn.disabled = false; const br = nb / sec, gm = ng / sec, c = getCfg(), lim = isOn() && Number(c.fps) > 0 ? Number(c.fps) : 0;
        let v;
        if (!wrapped) v = 'Nie udało się zmierzyć rysowania gry (brak Engine.hero.draw).';
        else if (lim && gm < br * 0.85) v = 'Margo Booster ma włączony limit ' + lim + ' FPS – to on ogranicza grę. Ustaw „Limit FPS gry: bez limitu” i profil „Jakość”, i powtórz test.';
        else if (br < 100) v = 'Przeglądarka daje tylko ~' + br.toFixed(0) + ' klatek/s, więc ogranicza ją system lub przeglądarka, a nie gra. Sprawdź: ustawienia Windows → Ekran → Zaawansowane → częstotliwość odświeżania 144 Hz; tryb oszczędzania energii/baterii wyłączony; w Chrome włączona akceleracja sprzętowa.';
        else if (gm < br * 0.7) v = 'Przeglądarka potrafi ~' + br.toFixed(0) + ' klatek/s, a gra rysuje ~' + gm.toFixed(0) + '. Gra ma własny limit lub nie nadąża – tego dodatek nie obejdzie bezpiecznie.';
        else v = 'Gra rysuje tyle klatek, ile daje przeglądarka – nic jej nie ogranicza.';
        out.textContent = 'Przeglądarka (odświeżanie): ~' + br.toFixed(0) + ' kl./s\nGra (rysowanie postaci): ~' + gm.toFixed(0) + ' kl./s\n' + v;
      }, 3000);
    } });
    return el('div', {}, btn, out);
  }
  function buildBoosterView() {
    const cfg = Object.assign({ fps: 0, noAnim: false, meter: true, hidden: 1 }, readLS(BO_CFG_KEY, {}));
    const save = () => writeLS(BO_CFG_KEY, cfg);
    let orig = null, wrapped = null, lastRun = 0, curTs = -1, curRun = true, frames = 0, shown = 0, calls = 0;
    const chip = el('div', { style: 'position:fixed;right:6px;top:6px;z-index:100020;padding:2px 6px;border-radius:4px;background:rgba(0,0,0,.65);color:#9be15d;font:bold 11px Arial,sans-serif;pointer-events:none;display:none' });
    document.body.append(chip);
    function install() {
      if (wrapped) return; orig = W.requestAnimationFrame; if (typeof orig !== 'function') return;
      wrapped = function (cb) {
        return orig.call(W, function wr(ts) {
          calls++;
          if (ts !== curTs) { curTs = ts; const iv = cfg.fps > 0 ? 1000 / cfg.fps : 0; curRun = !iv || ts - lastRun >= iv - 2; if (curRun) { lastRun = ts; frames++; } }
          if (curRun) cb(ts); else orig.call(W, wr);
        });
      };
      try { W.requestAnimationFrame = wrapped; } catch (e) { wrapped = null; }
    }
    function uninstall() { if (wrapped && W.requestAnimationFrame === wrapped) { try { W.requestAnimationFrame = orig; } catch (e) { /* */ } } wrapped = null; }
    let animCss = null;
    function applyCss() {
      if (!animCss) { animCss = document.createElement('style'); animCss.id = 'gi-bo-css'; document.head.append(animCss); }
      animCss.textContent = (boEnabled && cfg.noAnim) ? 'body *:not([id^="gi-"]):not([class*="gi-"]):not(.gi-float *){animation:none !important;transition:none !important}' : '';
    }
    setInterval(() => {
      const meterOn = boEnabled && cfg.meter; shown = frames; frames = 0;
      chip.style.display = meterOn ? '' : 'none'; if (meterOn) chip.textContent = shown + ' FPS' + (cfg.fps ? ' (limit ' + cfg.fps + ')' : '');
      status.textContent = !boEnabled ? 'Wyłączony.' : (calls ? 'Aktywny – gra rysuje ' + shown + ' klatek/s.' : 'Włączony, ale gra nie korzysta z przechwyconej pętli – limit FPS może nie działać.');
      calls = 0;
    }, 1000);
    const status = el('div', { style: 'margin:6px 0;color:#9be15d' });
    function sync() { if (boEnabled) install(); else uninstall(); applyCss(); }
    const PROF = { q: [0, false, 'Jakość (bez limitu)'], b: [60, false, 'Zbalansowany (60 FPS)'], p: [30, true, 'Wydajność (30 FPS, bez animacji UI)'], u: [20, true, 'Ultra oszczędny (20 FPS)'] };
    const root = el('div');
    root.apply = sync;
    const profBtns = el('div', { style: 'margin:6px 0' }, ...Object.keys(PROF).map(k => el('button', { textContent: PROF[k][2], style: 'display:block;width:100%;margin:2px 0;text-align:left', onclick: () => { cfg.fps = PROF[k][0]; cfg.noAnim = PROF[k][1]; save(); root.settingsBox.replaceWith(root.settingsBox = build()); applyCss(); } })));
    function build() {
      return el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Odciąża procesor i kartę graficzną: ogranicza liczbę klatek rysowanych przez grę i opcjonalnie wyłącza animacje interfejsu. Przydatne przy lagach i na słabszym sprzęcie. Nasze nakładki rysują się niezależnie.'),
        status, el('div', { style: 'font-weight:bold;margin-top:6px' }, 'Profile'), profBtns,
        uiSel(cfg, 'fps', 'Limit FPS gry', [['0', 'bez limitu'], ['60', '60'], ['45', '45'], ['30', '30'], ['20', '20']], save, () => { cfg.fps = Number(cfg.fps); save(); }),
        uiChk(cfg, 'noAnim', 'Wyłącz animacje i przejścia interfejsu gry', save, applyCss), uiChk(cfg, 'meter', 'Pokaż licznik FPS w rogu ekranu', save), fpsTestPanel(() => cfg, () => boEnabled), perfPanel());
    }
    root.settingsBox = build();
    sync();
    return root;
  }

  // ===== Podręczna mapa: cała mapa w małym oknie =====
  const PM_ON_KEY = 'gi_pm_on_v1', PM_CFG_KEY = 'gi_pm_cfg_v1';
  let pmEnabled = (() => { try { return lsGet(PM_ON_KEY) === '1'; } catch (e) { return false; } })();
  function buildPocketMapView() {
    const cfg = Object.assign({ w: 260, zoom: 1, walls: true, gates: true, mobs: true, bosses: true, players: true, view: true, bg: 0.8 }, readLS(PM_CFG_KEY, {}));
    const save = () => writeLS(PM_CFG_KEY, cfg);
    const cv = el('canvas', { style: 'display:block;border-radius:4px;cursor:default' }), info = el('div', { style: 'font-size:11px;color:#90a4ae;min-height:14px;margin-top:3px' });
    const root = el('div', { style: 'padding:4px' }, cv, info); const ctx = cv.getContext('2d');
    let wallsCv = null, wallsKey = '', ents = [], scl = 1, ox = 0, oy = 0;
    const RELC = { enemy: '#ff5252', group: '#b554ff', clan: '#69f0ae', ally: '#26c6da', friend: '#ffd740', neutral: '#e0e0e0' };
    const relOf = playerRel;
    function buildWalls(md) {
      const key = md.name + '|' + md.x + 'x' + md.y + '|' + (typeof md.col === 'string' ? md.col.length : 0); if (key === wallsKey) return; wallsKey = key; wallsCv = null;
      const col = md.col; if (typeof col !== 'string' || col.length < md.x * md.y) return;
      let wall = 0; for (let i = 0; i < md.x * md.y; i++) if (col[i] !== '0') wall++;
      if (wall > md.x * md.y * 0.85) return;
      const c = document.createElement('canvas'); c.width = md.x; c.height = md.y; const x = c.getContext('2d'), im = x.createImageData(md.x, md.y);
      for (let i = 0; i < md.x * md.y; i++) { const w = col[i] !== '0'; im.data[i * 4] = w ? 20 : 70; im.data[i * 4 + 1] = w ? 20 : 78; im.data[i * 4 + 2] = w ? 26 : 70; im.data[i * 4 + 3] = 255; }
      x.putImageData(im, 0, 0); wallsCv = c;
    }
    function draw() {
      if (!pmEnabled || !root.isConnected || !root.offsetParent) return;
      const E = W.Engine, md = safe(() => E.map.d, null), hd = safe(() => E.hero.d, null); if (!md || !hd || !md.x || !md.y) return;
      const W0 = cfg.w, zoom = cfg.zoom, vw = md.x / zoom, vh = md.y / zoom, s = W0 / vw, H0 = Math.round(vh * s);
      if (cv.width !== W0 || cv.height !== H0) { cv.width = W0; cv.height = H0; }
      const ox0 = Math.min(Math.max(hd.x - vw / 2, 0), md.x - vw), oy0 = Math.min(Math.max(hd.y - vh / 2, 0), md.y - vh); scl = s; ox = ox0; oy = oy0;
      ctx.clearRect(0, 0, W0, H0); ctx.fillStyle = 'rgba(8,10,12,' + cfg.bg + ')'; ctx.fillRect(0, 0, W0, H0);
      if (cfg.walls) { buildWalls(md); if (wallsCv) { ctx.save(); ctx.globalAlpha = cfg.bg; ctx.imageSmoothingEnabled = false; ctx.drawImage(wallsCv, ox0, oy0, vw, vh, 0, 0, W0, H0); ctx.restore(); } }
      const px = x => (x - ox0 + 0.5) * s, py = y => (y - oy0 + 0.5) * s; ents = [];
      if (cfg.gates) { const gws = safe(() => E.map.gateways.getList && E.map.gateways.getList(), null) || safe(() => Object.values(E.map.gateways.list || E.map.gateways), null) || []; (Array.isArray(gws) ? gws : []).forEach(q => { const d = (q && q.d) ? q.d : q; if (!d || typeof d.x !== 'number') return; ctx.fillStyle = '#26c6da'; ctx.fillRect(px(d.x) - 3, py(d.y) - 3, 6, 6); ents.push({ x: px(d.x), y: py(d.y), t: 'Przejście' }); }); }
      const raw = safe(() => E.npcs.check(), null) || {};
      Object.values(raw).forEach(wo => { const n = (wo && wo.d) ? wo.d : wo; if (!n || typeof n.x !== 'number') return; const wt = n.wt || 0; if (wt >= 1) { if (!cfg.bosses) return; const c = wt >= 100 ? '#ef5350' : wt >= 80 ? '#c39bff' : wt >= 30 ? '#ba68c8' : wt >= 20 ? '#ff9800' : '#8bc34a', r = wt >= 20 ? 4.5 : 3.5; ctx.fillStyle = c; ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px(n.x), py(n.y), r, 0, 7); ctx.fill(); ctx.stroke(); ents.push({ x: px(n.x), y: py(n.y), t: (n.nick || '?') + ' (' + (n.lvl || '?') + ')' }); } else if (cfg.mobs) { ctx.fillStyle = 'rgba(200,120,120,.85)'; ctx.fillRect(px(n.x) - 1.5, py(n.y) - 1.5, 3, 3); } });
      if (cfg.players) { const oth = safe(() => E.others.check(), null) || safe(() => E.others.list, null) || {}; Object.values(oth).forEach(o => { const d = (o && o.d) ? o.d : o; if (!d || !d.nick || typeof d.x !== 'number' || d.nick === hd.nick) return; const rl = relOf(o || {}, d, hd); ctx.fillStyle = RELC[rl]; ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px(d.x), py(d.y), 3.5, 0, 7); ctx.fill(); ctx.stroke(); ents.push({ x: px(d.x), y: py(d.y), t: d.nick + ' (' + (d.lvl || '?') + ')' }); }); }
      if (cfg.view) { const gw = (safe(() => document.querySelector('#GAME_CANVAS').width, 0) || 640) / 32, gh = (safe(() => document.querySelector('#GAME_CANVAS').height, 0) || 480) / 32; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.strokeRect(px(hd.x) - gw / 2 * s, py(hd.y) - gh / 2 * s, gw * s, gh * s); }
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px(hd.x), py(hd.y), 4, 0, 7); ctx.fill(); ctx.stroke();
      if (!cv.dataset.t) info.textContent = md.name + ' (' + md.x + '×' + md.y + ')';
    }
    cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; let best = null, bd = 64; ents.forEach(q => { const d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y); if (d < bd) { bd = d; best = q; } }); cv.dataset.t = best ? '1' : ''; if (best) info.textContent = best.t; else info.textContent = safe(() => W.Engine.map.d.name, ''); });
    cv.addEventListener('mouseleave', () => { cv.dataset.t = ''; });
    setInterval(() => { try { draw(); } catch (e) { /* */ } }, 200);
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Cała mapa w małym oknie: ty, gracze (kolor relacji), potwory i bossy, przejścia oraz ramka widoku gry. Najedź na punkt, aby zobaczyć nazwę.'),
      uiRng(cfg, 'w', 'Szerokość', 160, 520, 10, save, null, ' px'), uiRng(cfg, 'zoom', 'Przybliżenie (podąża za tobą)', 1, 4, 0.5, save, null, '×'), uiRng(cfg, 'bg', 'Nieprzezroczystość tła', 0.2, 1, 0.05, save),
      uiChk(cfg, 'walls', 'Pokaż przeszkody (jeśli gra podaje dane)', save), uiChk(cfg, 'gates', 'Przejścia', save), uiChk(cfg, 'bosses', 'Elity, herosi, tytani', save), uiChk(cfg, 'mobs', 'Zwykłe potwory', save), uiChk(cfg, 'players', 'Gracze', save), uiChk(cfg, 'view', 'Ramka widoku gry', save));
    return root;
  }
  // ===== Tempo expienia: exp/h z ruchomego okna, postęp poziomu, szacowany czas do następnego poziomu =====
  const XP_ON_KEY = 'gi_xp_on_v1', XP_CFG_KEY = 'gi_xp_cfg_v1';
  let xpEnabled = (() => { try { return lsGet(XP_ON_KEY) === '1'; } catch (e) { return false; } })();
  function buildExpPaceView() {
    const cfg = Object.assign({ win: 15, showPct: true, showEta: true, showTotal: true, showLvls: true }, readLS(XP_CFG_KEY, {}));
    const save = () => writeLS(XP_CFG_KEY, cfg);
    const fmt = n => { n = Math.round(n); const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(2) + ' mld' : a >= 1e6 ? (n / 1e6).toFixed(2) + ' mln' : a >= 1e4 ? (n / 1e3).toFixed(1) + ' tys.' : String(n); };
    const fmtD = ms => { if (!isFinite(ms) || ms < 0) return '–'; const m = Math.round(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24); return d >= 1 ? d + ' d ' + (h % 24) + ' h' : h >= 1 ? h + ' h ' + (m % 60) + ' min' : Math.max(1, m) + ' min'; };
    // pasek expa w interfejsie gry: odczyt procentu (kilka prób, bo struktura może się różnić)
    function barPct() {
      const e = document.querySelector('.exp-progress'); if (!e) return null;
      const cands = [e, ...e.querySelectorAll('*')];
      for (const n of cands) { const w = n.style && n.style.width; if (w && /%$/.test(w)) { const v = parseFloat(w); if (v >= 0 && v <= 100) return v; } }
      const pr = e.getBoundingClientRect(); if (pr.width > 20) for (const n of e.querySelectorAll('*')) { const r = n.getBoundingClientRect(); if (r.height > 0 && r.width > 0 && r.width < pr.width - 0.5 && r.left <= pr.left + 2) return Math.min(100, r.width / pr.width * 100); }
      return null;
    }
    let S = readLS('gi_xp_state_v1', null); const fresh = () => ({ t0: Date.now(), gain: 0, lvl0: null, lvls: 0, samples: [] });
    if (!S || !Array.isArray(S.samples)) S = fresh();
    let last = null, lastSave = 0;
    function tick() {
      if (!xpEnabled) return; const hd = safe(() => W.Engine.hero.d, null); if (!hd || typeof hd.exp !== 'number') return;
      const now = Date.now(), pct = barPct(); if (S.lvl0 == null) S.lvl0 = hd.lvl;
      if (last && last.lvl === hd.lvl && hd.exp > last.exp) S.gain += hd.exp - last.exp;
      if (last && hd.lvl > last.lvl) S.lvls += hd.lvl - last.lvl;
      const prog = pct == null ? null : hd.lvl * 100 + pct;
      S.samples.push({ t: now, e: S.gain, p: prog, l: hd.lvl }); const cut = now - 60 * 60000; while (S.samples.length && S.samples[0].t < cut) S.samples.shift();
      last = { exp: hd.exp, lvl: hd.lvl, pct };
      if (now - lastSave > 10000) { lastSave = now; writeLS('gi_xp_state_v1', S); }
    }
    const box = el('div', { style: 'padding:6px 8px;font-size:12px;min-width:210px;line-height:1.5' });
    function render() {
      if (!xpEnabled || !box.isConnected) return; tick();
      const now = Date.now(), wMs = cfg.win * 60000, from = Math.max(now - wMs, S.t0 || 0), sm = S.samples.filter(x => x.t >= from);
      const a = sm[0], b = sm[sm.length - 1], dt = a && b ? b.t - a.t : 0, ok = dt > 20000;
      const perH = ok ? (b.e - a.e) / dt * 3600000 : null;
      const hd = safe(() => W.Engine.hero.d, null) || {}, pct = last && last.pct;
      const pa = sm.find(x => x.p != null), pb = [...sm].reverse().find(x => x.p != null), pdt = pa && pb ? pb.t - pa.t : 0;
      const pph = pdt > 20000 ? (pb.p - pa.p) / pdt * 3600000 : null; // punkty procentowe poziomu na godzinę
      const eta = (pph && pph > 0.01 && pct != null) ? (100 - pct) / pph * 3600000 : null;
      const row = (k, v) => el('div', { style: 'display:flex;justify-content:space-between;gap:12px' }, el('span', { style: 'color:#90a4ae' }, k), el('b', {}, v));
      const rows = [row('Tempo (' + cfg.win + ' min)', perH == null ? 'zbieram dane…' : fmt(perH) + ' exp/h')];
      if (cfg.showPct && pct != null) rows.push(row('Poziom ' + (hd.lvl || ''), pct.toFixed(1) + '%'), el('div', { style: 'height:5px;background:rgba(255,255,255,.12);border-radius:3px;margin:2px 0 4px' }, el('div', { style: 'height:100%;width:' + pct + '%;background:' + moThemeAcc() + ';border-radius:3px' })));
      if (cfg.showPct && pph != null) rows.push(row('Postęp poziomu', (pph >= 0 ? '+' : '') + pph.toFixed(1) + ' pp/h'));
      if (cfg.showEta) rows.push(row('Do następnego poziomu', eta == null ? (perH === 0 || pph === 0 ? 'brak przyrostu' : '–') : fmtD(eta)));
      if (cfg.showTotal) rows.push(row('Zdobyte w sesji', fmt(S.gain) + ' exp (' + fmtD(now - S.t0) + ')'));
      if (cfg.showLvls) rows.push(row('Poziomów w sesji', '+' + S.lvls));
      box.replaceChildren(...rows, el('button', { textContent: 'Zeruj sesję', style: 'margin-top:6px', onclick: () => { S = fresh(); last = null; writeLS('gi_xp_state_v1', S); render(); } }));
    }
    setInterval(() => { try { render(); } catch (e) { /* */ } }, 1000);
    const root = el('div', {}, box);
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Tempo zdobywania doświadczenia liczone z ruchomego okna czasu. Czas do następnego poziomu wynika z postępu paska expa. Tylko odczyt, nic nie klika.'),
      uiSel(cfg, 'win', 'Okno pomiaru', [['5', '5 minut'], ['15', '15 minut'], ['30', '30 minut'], ['60', '60 minut']], save, () => { cfg.win = Number(cfg.win); save(); }),
      uiChk(cfg, 'showPct', 'Pasek i tempo postępu poziomu', save), uiChk(cfg, 'showEta', 'Czas do następnego poziomu', save), uiChk(cfg, 'showTotal', 'Zdobyte w sesji', save), uiChk(cfg, 'showLvls', 'Zdobyte poziomy', save));
    return root;
  }

  // ===== Szybka grupa: kafelki 1–9, klik zaprasza tylu losowych graczy z mapy (klan / sojusz / przyjaciele) =====
  // ===== Punkty ulepszenia z dropu =====
  const UF_ON_KEY = 'gi_uf_on_v1', UF_CFG_KEY = 'gi_uf_cfg_v1', UF_S_KEY = 'gi_uf_s_v1';
  let ufEnabled = (() => { try { return lsGet(UF_ON_KEY) === '1'; } catch (e) { return false; } })();
  // Liczy przedmioty, które po walce trafiają do torby, i przelicza je na punkty ulepszenia wybranego przedmiotu (wzory jak w „Ulepszaniu”: składnik daje 10% bazy; kroki +1…+5 to baza × 1; 1,1; 1,3; 1,6; 2).
  function buildUpFarmView() {
    const cfg = Object.assign({ fightOnly: true, minLvl: 20 }, readLS(UF_CFG_KEY, {})), saveCfg = () => writeLS(UF_CFG_KEY, cfg);
    const MULT = [1, 1.1, 1.3, 1.6, 2], FACT = { normal: 1, uni: 10, her: 100, leg: 1000 };
    const RN = { normal: 'zwykłe', uni: 'unikaty', her: 'heroiki', upgraded: 'ulepszone', leg: 'legendy' }, RC = { normal: '#bdbdbd', uni: '#ffd54f', her: '#4fc3f7', upgraded: '#aed581', leg: '#ff8a65' };
    const fmt = n => Math.round(n).toLocaleString('pl-PL'), ce = n => Math.ceil(n - 1e-6);
    const fmtT = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + ' h ' + String(m).padStart(2, '0') + ' min' : m + ' min'; };
    const parse = d => { const st = String((d && d.stat) || ''), g = k => { const m = new RegExp('(?:^|;)' + k + '=([^;]*)').exec(st); return m ? m[1] : null; };
      const rar = ({ unique: 'uni', heroic: 'her', legendary: 'leg', upgraded: 'upgraded' })[g('rarity')] || 'normal';
      let prog = null; st.split(';').forEach(kv => { const m = /^(enhancement_[a-z_]*(?:points|progress|exp)[a-z_]*)=(\d+)/.exec(kv); if (m && prog == null) prog = Number(m[2]); });
      return { lvl: Number(g('lvl')) || 0, cl: Number(d && d.cl), up: Number(g('enhancement_upgrade_lvl')) || 0, rar, prog, name: String((d && d.name) || '') }; };
    const baseOf = p => p.rar === 'upgraded' ? 150 * p.lvl + 27000 : (180 + p.lvl) * FACT[p.rar];
    const ingPts = p => Math.floor(.1 * baseOf(p));
    const eligible = p => p.cl >= 1 && p.cl <= 14 && p.lvl >= (Number(cfg.minLvl) || 20) && p.up === 0;
    const allItems = () => { const it = safe(() => W.Engine.items, null); if (!it) return []; const src = it.items || it.allItems || it.itemsData || it.fetchedItems || safe(() => it.getAllItems && it.getAllItems(), null); if (!src) return []; return (Array.isArray(src) ? src : Object.values(src)).map(x => (x && x.d) ? x.d : x).filter(Boolean); };
    const domItems = () => { const m = {}; document.querySelectorAll('[class*="item-id-"]').forEach(n => { if (n.closest('.gi-float,#gi-panel,.tip-layer,[class*="loot" i],[class*="trade" i],[class*="shop" i]')) return; const id = idOf(n); if (!id || m[id]) return; const d = itemData(id); if (d && String(d.loc) !== 'l' && String(d.loc) !== 's') m[id] = d; }); return m; };
    const bagItems = () => { const m = domItems(); allItems().forEach(d => { if (d && String(d.loc) === 'g' && !m[d.id]) m[d.id] = d; }); return Object.values(m); };
    const blank = () => ({ target: null, t0: Date.now(), pausedMs: 0, pauseAt: 0, pts: 0, n: 0, drops: 0, by: {}, cnt: {}, used: 0 });
    const miss = {}; let hid = 0, S = blank(), known = new Set(), baseline = false, lastFight = 0, lastSave = 0, picking = false, hlN = null, status = '';
    const keyFor = id => UF_S_KEY + '_' + id, load = id => { const v = readLS(keyFor(id), null); return v && typeof v === 'object' ? Object.assign(blank(), v) : blank(); }, save = () => { if (hid) writeLS(keyFor(hid), S); };
    const activeSec = () => ((S.pauseAt || Date.now()) - S.t0 - (S.pausedMs || 0)) / 1000;
    let wasB = false; setInterval(() => { try { const b = inBattle(); if (b || wasB) lastFight = Date.now(); wasB = b; } catch (e) { /* */ } }, 400);
    function scan() {
      const id = safe(() => W.Engine.hero.d.id, 0); if (!id) return;
      if (id !== hid) { if (hid) save(); hid = id; S = load(id); known = new Set(); baseline = false; }
      const bag = bagItems().filter(d => !S.target || String(d.id) !== String(S.target.id)), now = Date.now(), fresh = [];
      bag.forEach(d => { const k = String(d.id); if (!known.has(k)) { known.add(k); if (baseline) fresh.push(d); } });
      if (known.size > 4000) known = new Set(bag.map(d => String(d.id)));
      if (!baseline) { baseline = bag.length > 0 || now - S.t0 > 8000; return; }
      if (baseline && bag.length) {
        const have = new Set(bag.map(d => String(d.id)));
        bag.forEach(d => { const p = parse(d); if (eligible(p)) S.cnt[String(d.id)] = ingPts(p); });
        Object.keys(S.cnt).forEach(k => { if (have.has(k)) { miss[k] = 0; return; } miss[k] = (miss[k] || 0) + 1; if (miss[k] >= 2) { if (!S.pauseAt) S.used += S.cnt[k]; delete S.cnt[k]; delete miss[k]; } });
      }
      if (S.pauseAt || !fresh.length) return;
      if (cfg.fightOnly && now - lastFight > 25000) return;
      fresh.forEach(d => { const p = parse(d); if (p.cl < 1 || p.cl > 14) return; S.drops++; if (!eligible(p)) return; S.n++; S.pts += ingPts(p); S.by[p.rar] = (S.by[p.rar] || 0) + 1; });
      if (now - lastSave > 4000) { lastSave = now; save(); }
    }
    setInterval(() => { try { if (ufEnabled) scan(); } catch (e) { status = 'błąd: ' + e.message; } }, 1000);
    // wskazanie przedmiotu do ulepszania kliknięciem
    const stopPick = () => { picking = false; if (hlN) { hlN.style.outline = ''; hlN = null; } pickBtn.textContent = '🎯 Wybierz przedmiot do ulepszania'; };
    ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'].forEach(ev => document.addEventListener(ev, e => {
      if (!picking) return; if (e.target.closest && e.target.closest('.gi-float,#gi-panel,#gi-btn')) return;
      e.preventDefault(); e.stopPropagation(); if (ev !== 'click') return;
      const node = itemNodeOf(e.target); if (!node) { status = 'To nie wygląda na przedmiot – kliknij wprost na ikonę.'; return; }
      const id = idOf(node), d = id ? itemData(id) : null; if (!d) { status = 'Nie mam danych tego przedmiotu.'; return; }
      const p = parse(d); if (!(p.cl >= 1 && p.cl <= 14)) { status = 'Tego przedmiotu nie da się ulepszyć (to nie ekwipunek).'; stopPick(); return; }
      S.target = { id: String(id), name: p.name }; S.used = 0; S.cnt = S.cnt || {}; status = ''; save(); stopPick(); render();
    }, true));
    document.addEventListener('mouseover', e => { if (!picking) return; if (hlN) { hlN.style.outline = ''; hlN = null; } const n = itemNodeOf(e.target); if (n && !(n.closest && n.closest('.gi-float,#gi-panel'))) { n.style.outline = '2px dashed #ffa726'; hlN = n; } }, true);
    const pickBtn = el('button', { textContent: '🎯 Wybierz przedmiot do ulepszania', style: 'width:100%;margin:2px 0', onclick: () => { if (picking) { stopPick(); return; } picking = true; pickBtn.textContent = '🎯 Kliknij przedmiot w grze… (anuluj)'; } });
    const root = el('div', { style: 'padding:8px;font:12px/1.4 Arial,sans-serif;color:#e6e6e6;min-width:250px' });
    const row = (a, b, c) => el('div', { style: 'display:flex;justify-content:space-between;gap:8px;margin:2px 0' }, el('span', { style: 'color:#aaa' }, a), el('b', { style: 'color:' + (c || '#fff') }, b));
    function render() {
      if (!ufEnabled) return;
      const parts = [pickBtn];
      const td = S.target ? itemData(S.target.id) : null;
      if (!S.target) parts.push(el('div', { style: 'color:#78909c;margin:6px 0' }, 'Kliknij przycisk, a potem przedmiot, który ulepszasz (z ekwipunku lub torby).'));
      else if (!td) parts.push(el('div', { style: 'color:#ef9a9a;margin:6px 0' }, 'Nie widzę przedmiotu „' + S.target.name + '” (zniknął? wybierz ponownie).'));
      else {
        const tp = parse(td), base = baseOf(tp), st = i => base * MULT[i - 1], cumTo = k => { let c = 0; for (let i = 1; i <= k; i++) c += st(i); return c; };
        const bagPts = bagItems().filter(d => String(d.id) !== String(S.target.id)).map(parse).filter(eligible).reduce((a, p) => a + ingPts(p), 0);
        const sec = Math.max(1, activeSec()), ph = S.pts / (sec / 3600), pips = [0, 1, 2, 3, 4].map(i => el('span', { style: 'display:inline-block;width:10px;height:10px;margin-left:3px;border-radius:50%;border:1px solid #999;background:' + (i < tp.up ? '#ffa726' : '#222') }));
        parts.push(el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin:6px 0 4px;color:#ffa726;font-weight:bold' }, el('span', { textContent: tp.name + ' (' + tp.lvl + ')' }), el('span', {}, ...pips)));
        if (tp.up >= 5) parts.push(el('div', { style: 'color:#81c784' }, 'Ten przedmiot ma już maksymalne ulepszenie (+5).'));
        else {
          const need1 = ce(st(tp.up + 1)), need5 = ce(cumTo(5) - cumTo(tp.up)), have = (tp.prog != null ? tp.prog : 0) + (S.used || 0);
          if (S.used) parts.push(row('Wrzucone do ulepszenia', fmt(S.used) + ' pkt', '#ffa726'));
          parts.push(row('Do +' + (tp.up + 1), fmt(Math.max(0, need1 - have)) + ' pkt'), row('Do +5', fmt(Math.max(0, need5 - have)) + ' pkt'));
          const bar = (v, mx, c) => el('div', { style: 'height:8px;background:#1a1a1a;border-radius:4px;overflow:hidden;margin:2px 0 4px' }, el('i', { style: 'display:block;height:100%;width:' + Math.min(100, Math.round(v / Math.max(1, mx) * 100)) + '%;background:' + c }));
          parts.push(el('div', { style: 'color:#aaa;font-size:11px;margin-top:4px' }, 'Torba (składniki w torbie: ' + fmt(bagPts) + ' pkt)'), bar(bagPts + have, need1, '#66bb6a'), el('div', { style: 'color:#78909c;font-size:10px' }, (bagPts + have >= need1 ? 'Wystarczy na +' + (tp.up + 1) + (bagPts + have >= need5 ? ' i na +5' : '') : 'Brakuje ' + fmt(need1 - bagPts - have) + ' pkt do +' + (tp.up + 1))));
          if (ph > 0 && S.n >= 3) { const eta = x => fmtT(Math.max(0, x - bagPts - have) / ph * 3600); parts.push(row('Czas do +' + (tp.up + 1), bagPts + have >= need1 ? 'gotowe' : '≈ ' + eta(need1), '#ffd54f'), row('Czas do +5', bagPts + have >= need5 ? 'gotowe' : '≈ ' + eta(need5), '#ffd54f')); }
          else parts.push(el('div', { style: 'color:#78909c;font-size:10px;margin-top:4px' }, 'Czas do celu pojawi się po 3 dropach, które wpadną do torby.'));
          if (tp.prog == null) parts.push(el('div', { style: 'color:#78909c;font-size:10px;margin-top:2px' }, 'Wrzucone składniki liczę po tym, jak znikną z torby (sprzedaż też się policzy). Punkty włożone przed uruchomieniem dodatku nie są znane.'));
        }
        parts.push(el('div', { style: 'margin-top:6px;border-top:1px solid #333;padding-top:4px' }, row('Dropy w sesji', S.n + ' szt. (' + fmt(S.pts) + ' pkt)'), row('Tempo', fmt(ph) + ' pkt / h', '#81d4fa'), row('Sesja', fmtT(sec))));
        const bk = Object.keys(S.by).filter(k => S.by[k]); if (bk.length) parts.push(el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:3px;font-size:11px' }, ...bk.map(k => el('span', { style: 'color:' + RC[k] }, S.by[k] + ' ' + (RN[k] || k)))));
      }
      if (status) parts.push(el('div', { style: 'color:#ffcc80;margin-top:4px' }, status));
      parts.push(el('div', { style: 'display:flex;gap:6px;margin-top:8px' }, el('button', { textContent: S.pauseAt ? '▶ Wznów' : '⏸ Pauza', onclick: () => { if (S.pauseAt) { S.pausedMs += Date.now() - S.pauseAt; S.pauseAt = 0; } else S.pauseAt = Date.now(); save(); render(); } }), el('button', { textContent: '↺ Reset sesji', onclick: () => { const t = S.target; S = blank(); S.target = t; known = new Set(); save(); render(); } })));
      root.replaceChildren(...parts);
    }
    setInterval(() => { try { if (ufEnabled && root.isConnected && !picking) render(); } catch (e) { /* */ } }, 1000);
    const out = isolate(el('textarea', { readOnly: true, rows: 6, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none' }));
    const mkC = (key, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[key] })); c.addEventListener('change', () => { cfg[key] = c.checked; saveCfg(); }); return el('label', { style: 'display:block;margin:3px 0' }, c, ' ' + label); };
    const mnIn = isolate(el('input', { type: 'number', min: 1, max: 500, value: cfg.minLvl, style: 'width:60px' })); mnIn.addEventListener('change', () => { cfg.minLvl = Math.max(1, Number(mnIn.value) || 20); saveCfg(); });
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' },
      el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Liczy przedmioty do ubrania (broń, zbroje, biżuteria…), które wpadają do torby po walkach, i przelicza je na punkty ulepszenia wybranego przedmiotu. Dane osobno dla każdej postaci.'),
      mkC('fightOnly', 'Licz tylko przedmioty, które pojawiły się w ciągu 25 s od walki'),
      el('div', { style: 'margin-top:4px' }, 'Najniższy poziom składnika: ', mnIn),
      el('button', { textContent: '🔍 Diagnoza (wklej mi wynik)', style: 'margin-top:8px', onclick: () => { const bag = bagItems(), dom = Object.keys(domItems()).length, t = S.target ? itemData(S.target.id) : null, locs = {}; allItems().forEach(d => { locs[d.loc] = (locs[d.loc] || 0) + 1; }); out.value = JSON.stringify({ przedmiotyWgLoc: locs, wTorbie: bag.length, zDOM: dom, zEngine: allItems().length, enginePola: safe(() => Object.keys(W.Engine.items).slice(0, 30), null), przykladTorby: bag.slice(0, 3).map(d => ({ name: d.name, cl: d.cl, stat: String(d.stat || '').slice(0, 200) })), okna: [...document.querySelectorAll('.border-window,.c-window')].filter(w => /ulepsz|enhanc/i.test(w.innerText || '')).slice(0, 2).map(w => w.innerText.slice(0, 400) + ' || ' + w.className), cel: t ? { name: t.name, cl: t.cl, stat: String(t.stat || '') } : null, sesja: S }, null, 1); out.style.display = 'block'; out.select(); } }), out);
    root.apply = () => { if (ufEnabled) render(); };
    root.render = render; render();
    return root;
  }
  const QP_ON_KEY = 'gi_qp_on_v1', QP_CFG_KEY = 'gi_qp_cfg_v1';
  let qpEnabled = (() => { try { return localStorage.getItem(QP_ON_KEY) === '1'; } catch (e) { return false; } })();
  function buildQuickPartyView() {
    const cfg = Object.assign({ clan: true, ally: true, friend: true, delay: 600, max: 10, size: 28, cols: '3', chat: true, bare: true, prio: true, ttl: 10 }, readLS(QP_CFG_KEY, {})), save = () => writeLS(QP_CFG_KEY, cfg);
    let busy = false, last = [];
    // Zgłoszenia z czatu: gracze, którzy napisali „2x”, „3x”, „x4”, „10 x”… (ile bić) – czysto odczyt tekstu czatu; zaproszenia nadal wysyła tylko kliknięcie kafelka
    const hits = new Map(), doneRows = new WeakSet(), chatDbg = [];
    const HIT_RE = /(?:^|[^\p{L}\d])(\d{1,2})\s*[x×](?![\p{L}\d])|(?:^|[^\p{L}\d])[x×]\s*(\d{1,2})(?![\d])/giu;
    const nickRe = nk => new RegExp('(^|[^\\p{L}\\d])' + nk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}\\d])', 'iu');
    function parseRow(row) {
      if (!cfg.chat || doneRows.has(row)) return; const raw = String(row.innerText || row.textContent || '').replace(/\s+/g, ' ').trim(); if (!raw) return;
      const key = raw; if (row.__giQ === key) return; row.__giQ = key; doneRows.add(row);
      if (chatDbg.push(raw.slice(0, 120)) > 12) chatDbg.shift();
      const E = W.Engine, me = safe(() => E.hero.d.nick, ''), oth = Object.values(safe(() => E.others.check(), null) || {}).map(o => ((o && o.d) || o || {}).nick).filter(Boolean).filter(n => n !== me).sort((a, b) => b.length - a.length);
      const head = raw.slice(0, 80); let nick = oth.find(n => { const m = nickRe(n).exec(head); return m; }); if (!nick) return;
      const after = raw.slice(raw.toLowerCase().indexOf(nick.toLowerCase()) + nick.length); let best = 0, m; HIT_RE.lastIndex = 0;
      while ((m = HIT_RE.exec(after))) { const v = Number(m[1] || m[2]); if (v >= 1 && v <= 99) best = Math.max(best, v); }
      if (!best && cfg.bare) { const mb = /^[^\p{L}\d]*\+?\s*(\d{1,2})\s*[.!]*\s*$/u.exec(after); if (mb && Number(mb[1]) >= 1 && Number(mb[1]) <= 20) best = Number(mb[1]); }   // sama liczba po nicku (np. „Nick: 2”)
      if (best) { hits.set(normName(nick), { nick, n: best, t: Date.now() }); paintHits(); }
    }
    const hitsNow = () => { const lim = Math.max(1, Number(cfg.ttl) || 10) * 60000, now = Date.now(); hits.forEach((v, k) => { if (now - v.t > lim) hits.delete(k); }); return [...hits.values()].sort((a, b) => b.n - a.n || b.t - a.t); };
    const hitsBox = el('div', { style: 'margin-top:4px;font-size:11px;line-height:1.35' });
    function paintHits() {
      const L = candidates().list, ok = new Set(L.map(x => normName(x.nick))), arr = hitsNow().filter(h => ok.has(normName(h.nick))).slice(0, 8);
      hitsBox.replaceChildren(); if (!arr.length) return;
      hitsBox.append(el('div', { style: 'color:#90a4ae;font-size:10px' }, 'Z czatu (ile bić):'), ...arr.map(h => el('div', { style: 'display:flex;justify-content:space-between;gap:8px;padding:1px 3px;border-bottom:1px solid rgba(255,255,255,.07)' }, el('span', { style: 'color:#e8e8e8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, h.nick), el('b', { style: 'color:#ffd54f' }, '×' + h.n))));
    }
    let chatMo = null, chatRoot = null;
    setInterval(() => { try {
      if (!qpEnabled || !cfg.chat) return; const r = document.querySelector('.chat-message-wrapper');
      if (r && r !== chatRoot) { chatRoot = r; if (chatMo) chatMo.disconnect(); r.querySelectorAll('.new-chat-message,.chat-message').forEach(n => doneRows.add(n)); chatMo = new MutationObserver(ms => { try { ms.forEach(m => m.addedNodes.forEach(n => { const e = n.nodeType === 1 ? n : n.parentElement; if (!e) return; const row = e.closest('.new-chat-message,.chat-message') || (e.matches && e.matches('.new-chat-message,.chat-message') ? e : null) || e; parseRow(row); })); } catch (e) { /* */ } }); chatMo.observe(r, { childList: true, subtree: true, characterData: false }); }
      paintHits();
    } catch (e) { /* */ } }, 1500);
    const status = el('div', { style: 'font-size:10px;color:#90a4ae;max-width:190px;margin-top:3px;line-height:1.3' });
    function candidates() {
      const E = W.Engine, hd = safe(() => E.hero.d, null); if (!hd) return { list: [], inParty: 0 };
      const pm = safe(() => E.party.getMembers(), null) || {}, inParty = Object.keys(pm).length;
      const raw = safe(() => E.others.check(), null) || {}, seen = new Set(), list = [];
      Object.values(raw).forEach(o => {
        const d = (o && o.d) ? o.d : o; if (!d || !d.nick || d.id == null || d.nick === hd.nick || seen.has(String(d.id))) return; seen.add(String(d.id));
        const rl = playerRel(o || {}, d, hd); if (rl === 'group' || pm[d.id] || pm[String(d.id)]) return;
        if (cfg[rl] === true) list.push({ id: d.id, nick: d.nick, rl });
      });
      return { list, inParty };
    }
    async function go(n) {
      if (busy) return; const { list, inParty } = candidates();
      const room = Math.max(0, (Number(cfg.max) || 10) - Math.max(1, inParty)), want = Math.min(n, room);
      if (!list.length) { status.textContent = 'Brak odpowiednich graczy na tej mapie (klan / sojusz / przyjaciele, jeszcze nie w grupie).'; return; }
      if (!want) { status.textContent = 'Grupa jest już pełna (limit ' + cfg.max + ').'; return; }
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      if (cfg.prio) { const hn = new Map(hitsNow().map(h => [normName(h.nick), h.n])); list.sort((a, b) => (hn.get(normName(b.nick)) || 0) - (hn.get(normName(a.nick)) || 0)); }
      const pick = list.slice(0, want); busy = true; last = [];
      status.textContent = 'Zapraszam… (0/' + pick.length + ')';
      for (let i = 0; i < pick.length; i++) {
        const ok = invitePlayer(pick[i].id); if (ok) { last.push(pick[i].nick); hits.delete(normName(pick[i].nick)); paintHits(); }
        status.textContent = 'Zapraszam… (' + (i + 1) + '/' + pick.length + '): ' + last.join(', ');
        if (i < pick.length - 1) await new Promise(r => setTimeout(r, Math.max(250, Number(cfg.delay) || 600)));
      }
      busy = false;
      status.textContent = (last.length ? 'Zaproszono ' + last.length + ': ' + last.join(', ') : 'Nie udało się wysłać zaproszeń (brak funkcji gry).') + (pick.length < n ? ' (dostępnych było tylko ' + pick.length + ')' : '');
    }
    const grid = el('div', {});
    const paintGrid = () => {
      const sz = Math.max(18, Number(cfg.size) || 28), cols = cfg.cols === '9' ? 9 : cfg.cols === '5' ? 5 : 3;
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(' + cols + ',' + sz + 'px);gap:3px;justify-content:center';
      grid.replaceChildren(); for (let n = 1; n <= 9; n++) grid.append(el('button', { textContent: String(n), title: 'Zaproś ' + n + ' losowych graczy', style: 'width:' + sz + 'px;height:' + sz + 'px;padding:0;font-size:' + Math.round(sz * 0.55) + 'px;font-weight:bold;line-height:1;cursor:pointer;border-radius:4px;border:1px solid #d9b13a;background:#2a2412;color:#ffd54f', onclick: () => go(n) }));
    };
    paintGrid();
    const cnt = el('div', { style: 'font-size:10px;color:#b0bec5;text-align:center;margin-bottom:3px;white-space:nowrap' });
    const root = el('div', { style: 'padding:4px 6px;font-size:11px;color:#e8e8e8' }, cnt, grid, status, hitsBox);
    setInterval(() => { try { if (!qpEnabled || !root.isConnected || !root.offsetParent) return; const c = candidates(); cnt.textContent = 'na mapie: ' + c.list.length + ' · w grupie: ' + c.inParty; } catch (e) { /* */ } }, 1000);
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Kliknięcie kafelka wysyła zaproszenia do grupy losowym graczom z twojej mapy (tym samym poleceniem, co menu gry), jedno po drugim. Zaprasza tylko osoby z wybranych relacji, które nie są jeszcze w grupie.'),
      uiChk(cfg, 'clan', 'Klanowicze', save), uiChk(cfg, 'ally', 'Sojusznicy', save), uiChk(cfg, 'friend', 'Przyjaciele', save),
      uiChk(cfg, 'chat', 'Czytaj czat: „2x”, „3x”, „x4”… (kto ile razy bije)', save), uiChk(cfg, 'bare', 'Sama liczba też się liczy (np. „2”, „+3”; 1–20)', save), uiChk(cfg, 'prio', 'Najpierw zapraszaj tych z największą liczbą', save), uiRng(cfg, 'ttl', 'Zgłoszenie ważne', 1, 60, 1, save, null, ' min'),
      el('button', { textContent: '💬 Diagnoza czatu (wklej mi wynik)', style: 'margin:6px 0', onclick: () => { const r = document.querySelector('.chat-message-wrapper'), rows = r ? [...r.querySelectorAll('.new-chat-message,.chat-message')].slice(-3) : []; const o = isolate(el('textarea', { readOnly: true, rows: 7, style: 'width:100%;box-sizing:border-box;font-size:10px' })); o.value = JSON.stringify({ czatZnaleziony: !!r, ostatnieOdczytane: chatDbg, zgloszenia: hitsNow().map(h => h.nick + ' ' + h.n + 'x'), htmlOstatnichWierszy: rows.map(n => n.outerHTML.replace(/\s+/g, ' ').slice(0, 500)) }, null, 1); root.settingsBox.append(o); o.select(); } }),
      uiRng(cfg, 'size', 'Rozmiar kafelków', 18, 60, 2, save, paintGrid, ' px'), uiSel(cfg, 'cols', 'Układ kafelków', [['3', '3 × 3'], ['5', '5 + 4'], ['9', 'jeden rząd']], save, paintGrid),
      uiRng(cfg, 'delay', 'Odstęp między zaproszeniami', 300, 2000, 100, save, null, ' ms'), uiRng(cfg, 'max', 'Maksymalna wielkość grupy', 2, 10, 1, save));
    return root;
  }

  function buildKillCounterView() {
    const cfg = Object.assign({ gold: true, exp: true, drops: true, mobs: true, chart: true, farm: true, radius: 7 }, readLS(KC_CFG_KEY, {}));
    const saveCfg = () => writeLS(KC_CFG_KEY, cfg);
    const fmtN = n => { n = Math.round(Number(n) || 0); return n >= 1e9 ? (n / 1e9).toFixed(2) + ' mld' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
    const fmtT = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); };
    const RK = [['n', 'Zwykli', '#b0bec5'], ['E', 'E', '#8bc34a'], ['E2', 'E2', '#ff9800'], ['E3', 'E3', '#ba68c8'], ['H', 'Herosi', '#c39bff'], ['T', 'Tytani', '#ef5350']];
    const LR = [['n', 'Zwykłe', '#9e9e9e'], ['upg', 'Ulepszone', '#26c6da'], ['uni', 'Unikaty', '#ffd54f'], ['her', 'Heroiki', '#4fc3f7'], ['leg', 'Legendy', '#ff7a1a']];
    const blank = () => ({ t0: Date.now(), pausedMs: 0, pauseAt: 0, kills: 0, by: {}, loot: {}, gold: 0, exp: 0, mobs: {}, drops: [], hist: {}, seen: [], day: { d: '', kills: 0, gold: 0, exp: 0 } });
    let hid = 0, S = blank(), lastSave = 0;
    const keyFor = id => 'gi_kc_s_v1_' + id;
    const load = id => { const v = readLS(keyFor(id), null); return v && typeof v === 'object' ? Object.assign(blank(), v) : blank(); };
    const save = () => { if (hid) writeLS(keyFor(hid), Object.assign({}, S, { seen: S.seen.slice(-300), drops: S.drops.slice(-30) })); };
    const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
    const activeSec = () => ((S.pauseAt || Date.now()) - S.t0 - (S.pausedMs || 0)) / 1000;
    const dayRoll = () => { if (S.day.d !== today()) S.day = { d: today(), kills: 0, gold: 0, exp: 0 }; };
    let prevNpcs = new Map(), fightSeen = false, lastFight = 0, mapId = null, lastPos = null, lastGold = null, lastExp = null, lastLvl = null, diagInfo = '';
    const tagOf = d => { const wt = Number(d.wt) || 0; if (wt <= 0) return 'n'; const c = catByWt(wt); return TAG_BY_CAT[c] || 'n'; };
    const isMob = d => d && d.nick && (d.type === 2 || d.type === 3 || Number(d.wt) >= 1 || d.grp);
    const npcsNow = () => { const raw = safe(() => W.Engine.npcs.check(), null); if (!raw) return null; const m = new Map(); Object.entries(raw).forEach(([k, n]) => { const d = (n && n.d) ? n.d : n; if (isMob(d) && typeof d.x === 'number') m.set(k, { nick: d.nick, lvl: d.lvl || 0, wt: d.wt || 0, x: d.x, y: d.y, tag: tagOf(d) }); }); return m; };
    let killBatch = { t: 0, names: [] }; const pendEq = [];
    const EQ_CL = d => { const c = Number(d && d.cl); return c >= 1 && c <= 14; };   // klasy 1–14: bronie, zbroje, hełmy, buty, rękawice, pierścienie, naszyjniki, tarcze
    const addKill = (n, now) => {
      if (S.pauseAt) return; S.kills++; S.day.kills++; S.by[n.tag] = (S.by[n.tag] || 0) + 1;
      const mk = n.nick; const r = S.mobs[mk] || (S.mobs[mk] = { k: 0, lvl: n.lvl, tag: n.tag }); r.k++; r.lvl = n.lvl || r.lvl;
      // czas farmienia tego potwora: przerwy do 90 s między kolejnymi zabiciami liczą się jako aktywne farmienie
      if (r.lt && now - r.lt <= 90000) r.sec = (r.sec || 0) + (now - r.lt) / 1000; r.lt = now;
      if (now - killBatch.t > 1500) killBatch = { t: now, names: [] }; killBatch.t = now; killBatch.names.push(mk);
      const b = Math.floor(now / 60000); S.hist[b] = (S.hist[b] || 0) + 1; Object.keys(S.hist).forEach(k => { if (Number(k) < b - 70) delete S.hist[k]; });
    };
    const RARC = /(?:^|\s)t-(leg|her|uni)\w*/;
    function lootNow() {
      const out = [];
      document.querySelectorAll('[class*="item-id-"]').forEach(node => {
        if (node.closest('#gi-panel,.gi-float,[class*="tip" i]')) return;
        const inLoot = !!node.closest('[class*="loot" i]'); if (!inLoot) return;
        const id = idOf(node); if (!id) return; const d = itemData(id);
        let r = '';
        for (const c of [node, ...node.querySelectorAll('*')]) { const m = RARC.exec(String(c.className && c.className.baseVal != null ? c.className.baseVal : c.className || '') + ' ' + (c.getAttribute && c.getAttribute('data-item-type') || '')); if (m) { r = m[1]; break; } }
        if (!r) { const m = /rarity=(unique|heroic|legendary|upgraded)/.exec(String((d && d.stat) || '')); if (m) r = { unique: 'uni', heroic: 'her', legendary: 'leg', upgraded: 'upg' }[m[1]]; }
        out.push({ id: String(id), r: r || 'n', name: String((d && d.name) || 'Przedmiot'), eq: EQ_CL(d) });
      });
      return out;
    }
    function tick() {
      if (!kcEnabled) return;
      const id = safe(() => W.Engine.hero.d.id, 0); if (!id) return;
      if (id !== hid) { if (hid) save(); hid = id; S = load(id); prevNpcs = new Map(); lastGold = lastExp = lastLvl = null; }
      dayRoll();
      const now = Date.now(), h = safe(() => W.Engine.hero.d, null) || {};
      const b = inBattle(); if (b) { fightSeen = true; lastFight = now; }
      if (typeof h.x === 'number') lastPos = { x: h.x, y: h.y };
      const mid = safe(() => W.Engine.map.d.id, null); if (mid !== mapId) { mapId = mid; prevNpcs = new Map(); fightSeen = false; }
      if (!b) {
        const cur = npcsNow();
        if (cur) {
          if (fightSeen && prevNpcs.size) {
            const R = Math.max(2, Number(cfg.radius) || 7);
            prevNpcs.forEach((n, k) => { if (cur.has(k)) return; if (lastPos && Math.max(Math.abs(n.x - lastPos.x), Math.abs(n.y - lastPos.y)) > R) return; addKill(n, now); });
            fightSeen = false;
          }
          prevNpcs = cur;
        }
        if (typeof h.gold === 'number') { if (lastGold != null && h.gold > lastGold && now - lastFight < 25000 && cfg.gold && !S.pauseAt) { S.gold += h.gold - lastGold; S.day.gold += h.gold - lastGold; } lastGold = h.gold; }
        if (typeof h.exp === 'number') { if (lastExp != null && lastLvl === h.lvl && h.exp > lastExp && now - lastFight < 25000 && cfg.exp && !S.pauseAt) { S.exp += h.exp - lastExp; S.day.exp += h.exp - lastExp; } lastExp = h.exp; lastLvl = h.lvl; }
      }
      const seen = new Set(S.seen); let nl = 0;
      lootNow().forEach(x => { if (seen.has(x.id)) return; seen.add(x.id); S.seen.push(x.id); if (S.pauseAt) return; S.loot[x.r] = (S.loot[x.r] || 0) + 1; nl++; if (x.eq) { S.eq = (S.eq || 0) + 1; pendEq.push(now); } if (x.r !== 'n') S.drops.push({ n: x.name, r: x.r, t: now }); });
      // przypisanie ubieralnych przedmiotów do zabitych potworów (po równo, jeśli w walce było kilka rodzajów)
      while (pendEq.length && now - pendEq[0] > 60000) pendEq.shift();
      if (killBatch.names.length && now - killBatch.t < 45000 && pendEq.length) {
        const mine = pendEq.filter(t => t >= killBatch.t - 20000);
        if (mine.length) { const sh = mine.length / killBatch.names.length; killBatch.names.forEach(nm => { const r = S.mobs[nm]; if (r) r.eq = (r.eq || 0) + sh; }); for (let i = pendEq.length - 1; i >= 0; i--) if (pendEq[i] >= killBatch.t - 20000) pendEq.splice(i, 1); }
      }
      diagInfo = 'bohater ' + id + ', potwory na mapie: ' + prevNpcs.size + ', walka: ' + b + ', łupy: ' + nl;
      if (now - lastSave > 5000) { lastSave = now; save(); }
    }
    setInterval(() => { try { tick(); } catch (e) { diagInfo = 'błąd: ' + e.message; } }, 600);

    if (!document.getElementById('gi-kc-css')) { const st = document.createElement('style'); st.id = 'gi-kc-css'; st.textContent = `
.gi-kc{font:12px/1.35 Arial,sans-serif;color:#dfe9ef;padding:8px;min-width:380px}
.gi-kc .kc-g{display:grid;gap:6px}.gi-kc .kc-g4{grid-template-columns:repeat(4,1fr)}.gi-kc .kc-g3{grid-template-columns:repeat(3,1fr)}.gi-kc .kc-g5{grid-template-columns:repeat(5,1fr)}.gi-kc .kc-g6{grid-template-columns:repeat(6,1fr)}
.gi-kc .kc-t{border:1px solid #2b6c8a;border-radius:7px;background:linear-gradient(160deg,#10293a,#0a1822);padding:6px 4px;text-align:center;min-width:0}
.gi-kc .kc-t b{display:block;font-size:19px;line-height:1.15;font-variant-numeric:tabular-nums}.gi-kc .kc-t small{display:block;color:#8fb2c4;font-size:10px}.gi-kc .kc-t .l{font-size:10px;color:#9fc3d6}
.gi-kc .kc-c{border:1px solid var(--c);border-radius:6px;background:linear-gradient(0deg,color-mix(in srgb,var(--c) 22%,#0a1118),#0a1118);padding:4px 2px;text-align:center}
.gi-kc .kc-c b{display:block;font-size:15px;color:var(--c);font-variant-numeric:tabular-nums}.gi-kc .kc-c span{font-size:10px;color:#cfd8dc}
.gi-kc h4{margin:8px 0 3px;font-size:11px;color:#8fb2c4;text-transform:uppercase;letter-spacing:.06em}
.gi-kc .kc-d{display:flex;justify-content:space-between;gap:6px;padding:1px 4px;border-left:3px solid var(--c);margin:2px 0;background:#0d1a24}
.gi-kc .kc-d span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--c)}.gi-kc .kc-d span:last-child{color:#78909c;font-size:10px;flex:none}
.gi-kc .kc-m{position:relative;margin:2px 0;padding:1px 6px;background:#0d1a24;border-radius:3px;overflow:hidden}
.gi-kc .kc-m i{position:absolute;left:0;top:0;bottom:0;background:color-mix(in srgb,var(--c) 38%,transparent);z-index:0}
.gi-kc .kc-m span{position:relative;z-index:1;display:flex;justify-content:space-between}
.gi-kc .kc-ch{display:flex;align-items:flex-end;gap:1px;height:34px;margin-top:2px}.gi-kc .kc-ch i{flex:1;background:linear-gradient(0deg,#1e88e5,#4fc3f7);min-height:1px;border-radius:1px 1px 0 0}
.gi-kc .kc-b{display:flex;gap:6px;margin-top:8px}.gi-kc button{cursor:pointer}
`; document.head.append(st); }
    const root = el('div', { className: 'gi-kc' });
    function render() {
      if (!kcEnabled) return;
      const sec = Math.max(1, activeSec()), hr = sec / 3600, nowM = Math.floor(Date.now() / 60000);
      const tile = (ic, lab, val, sub) => el('div', { className: 'kc-t' }, el('div', { className: 'l', textContent: ic + ' ' + lab }), el('b', { textContent: val }), el('small', { textContent: sub || ' ' }));
      const top = el('div', { className: 'kc-g kc-g4' }, tile('⚔', 'Zabici', fmtN(S.kills), fmtN(S.kills / hr) + ' / h'), tile('💰', 'Złoto', fmtN(S.gold), cfg.gold ? fmtN(S.gold / hr) + ' / h' : 'wyłączone'), tile('✨', 'Exp', fmtN(S.exp), cfg.exp ? fmtN(S.exp / hr) + ' / h' : 'wyłączone'), tile(S.pauseAt ? '⏸' : '⏱', 'Czas', fmtT(sec), 'od ' + new Date(S.t0).toTimeString().slice(0, 5)));
      const ranks = el('div', { className: 'kc-g kc-g6' }, ...RK.map(([k, l, c]) => el('div', { className: 'kc-c', style: '--c:' + c }, el('b', { textContent: String(S.by[k] || 0) }), el('span', { textContent: l }))));
      const loot = el('div', { className: 'kc-g kc-g5' }, ...LR.map(([k, l, c]) => el('div', { className: 'kc-c', style: '--c:' + c }, el('b', { textContent: String(S.loot[k] || 0) }), el('span', { textContent: l }))));
      const parts = [top, el('h4', { textContent: 'Przeciwnicy' }), ranks, el('h4', { textContent: 'Łupy' }), loot];
      if (cfg.drops) { parts.push(el('h4', { textContent: 'Ostatnie wartościowe dropy' })); const dr = S.drops.slice(-6).reverse(); parts.push(...(dr.length ? dr.map(d => el('div', { className: 'kc-d', style: '--c:' + ((LR.find(x => x[0] === d.r) || [])[2] || '#ddd') }, el('span', { textContent: d.n }), el('span', { textContent: fmtT((Date.now() - d.t) / 1000) + ' temu' }))) : [el('div', { style: 'color:#78909c;font-size:11px', textContent: 'Brak – unikaty, heroiki i legendy pojawią się tutaj.' })])); }
      if (cfg.mobs) { parts.push(el('h4', { textContent: 'Najczęściej zabijani' })); const tm = Object.entries(S.mobs).sort((a, b) => b[1].k - a[1].k).slice(0, 5), mx = tm.length ? tm[0][1].k : 1; parts.push(...(tm.length ? tm.map(([nm, r]) => el('div', { className: 'kc-m', style: '--c:' + ((RK.find(x => x[0] === r.tag) || [])[2] || '#90a4ae') }, el('i', { style: 'width:' + Math.round(r.k / mx * 100) + '%' }), el('span', {}, el('span', { textContent: nm + (r.lvl ? ' (' + r.lvl + ')' : '') }), el('span', { textContent: String(r.k) })))) : [el('div', { style: 'color:#78909c;font-size:11px', textContent: 'Brak danych.' })])); }
      if (cfg.chart) { parts.push(el('h4', { textContent: 'Zabici na minutę (ostatnie 30 min)' })); let mxh = 1; const vals = []; for (let i = 29; i >= 0; i--) { const v = S.hist[nowM - i] || 0; vals.push(v); mxh = Math.max(mxh, v); } parts.push(el('div', { className: 'kc-ch' }, ...vals.map(v => { const i = el('i'); i.style.height = Math.round(v / mxh * 100) + '%'; i.title = v + ''; return i; }))); }
      if (cfg.farm) {
        parts.push(el('h4', { textContent: 'Gdzie najszybciej farmić ulepszenia (ubieralne / h)' }));
        const rows = Object.entries(S.mobs).filter(([, r]) => r.k >= 8 && (r.sec || 0) >= 120).map(([nm, r]) => ({ nm, r, h: (r.sec || 0) / 3600, eqh: (r.eq || 0) / ((r.sec || 1) / 3600), per: (r.eq || 0) / r.k, kh: r.k / ((r.sec || 1) / 3600) })).sort((a, b) => b.eqh - a.eqh).slice(0, 7);
        if (!rows.length) parts.push(el('div', { style: 'color:#78909c;font-size:10px', textContent: 'Za mało danych – farm co najmniej 8 zabić i 2 min przy jednym rodzaju potwora. Liczą się ubieralne przedmioty z okna łupów.' }));
        else { const mx = rows[0].eqh || 1; parts.push(...rows.map(x => el('div', { className: 'kc-m', style: '--c:#66bb6a', title: 'zabitych: ' + x.r.k + ' · ubieralnych: ' + Math.round(x.r.eq || 0) + ' · czas farmienia: ' + fmtT((x.r.sec || 0)) }, el('i', { style: 'width:' + Math.max(4, Math.round(x.eqh / mx * 100)) + '%' }), el('span', {}, el('span', { textContent: x.nm + (x.r.lvl ? ' (' + x.r.lvl + ')' : '') }), el('span', { textContent: x.eqh.toFixed(1) + ' / h · ' + x.per.toFixed(2) + ' / zab. · ' + Math.round(x.kh) + ' zab./h' }))))); }
      }
      const dy = S.day || {}; parts.push(el('div', { style: 'margin-top:6px;color:#78909c;font-size:10px', textContent: 'Dziś łącznie: ' + fmtN(dy.kills) + ' zabitych · ' + fmtN(dy.gold) + ' zł · ' + fmtN(dy.exp) + ' exp' }));
      parts.push(el('div', { className: 'kc-b' },
        el('button', { textContent: S.pauseAt ? '▶ Wznów' : '⏸ Pauza', onclick: () => { if (S.pauseAt) { S.pausedMs += Date.now() - S.pauseAt; S.pauseAt = 0; } else S.pauseAt = Date.now(); save(); render(); } }),
        el('button', { textContent: '↺ Reset sesji', onclick: () => { if (!confirm('Wyzerować licznik tej sesji?')) return; const dd = S.day; S = blank(); S.day = dd; save(); render(); } }),
        el('button', { textContent: '📋 Kopiuj', onclick: () => { const tx = `Sesja ${fmtT(sec)}: ${S.kills} zabitych (${fmtN(S.kills / hr)}/h), złoto ${fmtN(S.gold)} (${fmtN(S.gold / hr)}/h), exp ${fmtN(S.exp)} (${fmtN(S.exp / hr)}/h); unikaty ${S.loot.uni || 0}, heroiki ${S.loot.her || 0}, legendy ${S.loot.leg || 0}`; try { navigator.clipboard.writeText(tx); } catch (e) { /* */ } } })));
      root.replaceChildren(...parts);
    }
    setInterval(() => { try { if (kcEnabled && root.isConnected) render(); } catch (e) { /* */ } }, 1000);
    const mkC = (key, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[key] })); c.addEventListener('change', () => { cfg[key] = c.checked; saveCfg(); render(); }); return el('label', { style: 'display:block;margin:3px 0' }, c, ' ' + label); };
    const rad = isolate(el('input', { type: 'number', min: 2, max: 20, value: cfg.radius, style: 'width:50px' })); rad.addEventListener('change', () => { cfg.radius = Math.max(2, Math.min(20, Number(rad.value) || 7)); saveCfg(); });
    const out = isolate(el('textarea', { readOnly: true, rows: 3, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none' }));
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' },
      el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Zlicza przeciwników znikających z mapy po walce, przedmioty z okna łupów oraz przyrost złota i doświadczenia. Dane osobno dla każdej postaci.'),
      mkC('gold', 'Licz złoto z walk'), mkC('exp', 'Licz doświadczenie z walk'), mkC('drops', 'Pokazuj ostatnie dropy'), mkC('mobs', 'Pokazuj najczęściej zabijanych'), mkC('chart', 'Pokazuj wykres zabić'), mkC('farm', 'Pokazuj ranking farmienia ulepszeń (ubieralne na godzinę wg potwora)'),
      el('div', { style: 'margin-top:6px' }, 'Zasięg zabić od postaci (pól): ', rad),
      el('button', { textContent: '🔍 Diagnoza', style: 'margin-top:8px', onclick: () => { out.value = diagInfo; out.style.display = 'block'; out.select(); } }), out);
    root.apply = () => { if (kcEnabled) render(); };
    root.render = render; render();
    return root;
  }
  const NK_ON_KEY = 'gi_nk_on_v1', NK_CFG_KEY = 'gi_nk_cfg_v1';
  let nkEnabled = (() => { try { return lsGet(NK_ON_KEY) === '1'; } catch (e) { return false; } })();
  // Nicki nad głowami: etykiety z nickiem (i poziomem) nad innymi graczami na mapie – czysto informacyjne, rysowane na własnej nakładce
  // Relacja gracza wobec bohatera. Dane z gry: d.relation (liczba), d.clan = {id,name}, Engine.party.getMembers(). Liczbowe kody relacji: 2 potwierdzone (klan), pozostałe to założenie.
  const REL_NUM = { 1: 'ally', 2: 'clan', 3: 'friend', 4: 'enemy', 5: 'ally', 6: 'enemy' };   // potwierdzone: 2 = własny klan, 1 i 5 = klany sojusznicze; 3 i 4 to założenie
  let REL_USER = readLS('gi_relmap_v1', {}) || {};   // własne przypisania kodów relacji (ustawiane w menu PPM w „Kto jest na mapie”)
  const relUserSet = (code, cls) => { if (cls) REL_USER[code] = cls; else delete REL_USER[code]; writeLS('gi_relmap_v1', REL_USER); };
  function playerRel(o, d, hd) {
    const id = String(d.id != null ? d.id : (o && o.id != null ? o.id : ''));
    const pm = safe(() => W.Engine.party.getMembers(), null) || safe(() => W.Engine.party.members, null);
    if ((pm && (pm[id] || pm[d.id])) || d.party || d.inParty) return 'group';
    { const m = /^#([0-9a-f]{6})$/i.exec(String(d.whoIsHere || (o && o.whoIsHere) || '')); if (m) { const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; if (b > 200 && r > 140 && r < 220 && g < 120) return 'group'; } }   // fiolet (#b554ff) = kolor grupy w grze
    const hc = hd && hd.clan, dc = d.clan;
    if (dc && hc) { const a = typeof dc === 'object' ? dc.id : dc, b = typeof hc === 'object' ? hc.id : hc; if (a != null && b != null && String(a) === String(b)) return 'clan'; }
    const raw = d.relation != null ? d.relation : (d.rel != null ? d.rel : (o && o.relation));
    if (raw != null && raw !== '' && !isNaN(Number(raw))) {
      const nr = Number(raw); if (REL_USER[nr]) return REL_USER[nr];
      // kolor z gry (whoIsHere – ten sam, którym gra podświetla graczy): czerwony = wróg, zielony = swój; ma pierwszeństwo przed zgadywanym kodem
      const wh = String(d.whoIsHere || '').toLowerCase(), m = /^#([0-9a-f]{6})$/.exec(wh);
      if (m) { const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; if (r > 200 && g < 110 && b < 110) return 'enemy'; if (g > 200 && r < 130 && b < 130) return REL_NUM[nr] && REL_NUM[nr] !== 'enemy' ? REL_NUM[nr] : 'clan'; }
      return REL_NUM[nr] || 'neutral';
    }
    const rel = String(raw || '').toLowerCase();
    if (/(^|-)en($|-)|enemy|wrog/.test(rel)) return 'enemy';
    if (rel === 'cl' || /^cl(?!-)/.test(rel)) return 'clan';
    if (/ally|sojusz|cl-fr/.test(rel)) return 'ally';
    if (/fr/.test(rel)) return 'friend';
    return 'neutral';
  }
  // Czy gracz jest teraz w walce. Gra nie ma (znanego mi) jednego pola, więc sprawdzam kilka możliwych: flagi walki w danych/obiekcie gracza oraz emotkę walki
  const FIGHT_RE = /^(fight|fighting|infight|in_fight|inbattle|in_battle|battle|isfight|isfighting|isinbattle|walka)$/i;
  // Emotki z menedżera gry (Engine.emotions): szukam wpisu powiązanego z danym graczem, którego typ/nazwa wskazuje na walkę
  let EMO_T = 0, EMO_SET = new Set();
  function emoEntries() {
    const em = safe(() => W.Engine.emotions, null), out = []; if (!em || typeof em !== 'object') return out;
    Object.keys(em).forEach(k => { let v; try { v = em[k]; } catch (e) { return; } if (!v || typeof v !== 'object' || typeof v === 'function') return; const arr = Array.isArray(v) ? v : Object.values(v); arr.slice(0, 400).forEach(it => { if (it && typeof it === 'object') out.push(it); }); });
    return out;
  }
  const idsOf = it => { const r = []; ['sourceId', 'source_id', 'id', 'idSource', 'targetId', 'ownerId'].forEach(k => { if (it[k] != null && typeof it[k] !== 'object') r.push(String(it[k])); }); const so = it.source || it.sourceObject || it.obj; if (so && typeof so === 'object') { if (so.id != null) r.push(String(so.id)); if (so.d && so.d.id != null) r.push(String(so.d.id)); } return r; };
  const isFightEmo = it => { for (const k of Object.keys(it)) { const v = it[k]; if (typeof v === 'string' && /battle|fight|walk/i.test(v) && v.length < 40) return true; } return false; };
  const EMO_TYPES = ['other', 'others', 'player', 'OTHER', 'PLAYER', 'character', 'hero', 'npc'];
  const emoStr = v => { const seen = new Set(); try { return JSON.stringify(v, (k, x) => { if (typeof x === 'function') return undefined; if (x && typeof x === 'object') { if (seen.has(x) || x === window || (x.nodeType && x.nodeType > 0)) return undefined; seen.add(x); } return x; }) || ''; } catch (e) { return String(v); } };
  const FIGHT_EMO_RE = /battle|fight|walk|sword|miecz|attack/i;
  function emoGetter(id) {   // pytam menedżer emotek gry o emotki danego gracza (kilka znanych getterów, różne typy źródła)
    const em = safe(() => W.Engine.emotions, null); if (!em) return false;
    const calls = [() => em.getEmoByIdSource(id), ...EMO_TYPES.map(t => () => em.getEmoBySourceIdAndSourceType(id, t))];
    for (const c of calls) { try { const r = c(); if (r && (!Array.isArray(r) || r.length)) { const st = emoStr(r); if (FIGHT_EMO_RE.test(st)) return true; } } catch (e) { /* */ } }
    return false;
  }
  function emoFight(id) {
    if (id == null) return false; const t = performance.now(), key = String(id), c = EMO_C.get(key);
    if (c && t - c.t < 400) return c.v;   // wynik trzymany 0,4 s – gettery gry i JSON są drogie, a nicki rysują się co klatkę
    const v = emoFightCalc(id, t); EMO_C.set(key, { t, v }); if (EMO_C.size > 300) EMO_C.clear(); return v;
  }
  const EMO_C = new Map();
  function emoFightCalc(id, t) {
    if (emoGetter(id)) return true;
    if (t - EMO_T > 300) { EMO_T = t; EMO_SET = new Set(); try { emoEntries().forEach(it => { if (isFightEmo(it)) idsOf(it).forEach(x => EMO_SET.add(x)); }); } catch (e) { /* */ } }
    return EMO_SET.has(String(id));
  }
  const FIGHT_T = new Map();   // id → ostatni moment wykrycia walki (emotka potrafi mrugać, więc znacznik trzyma się 4 s)
  function playerFight(o, d) {
    const raw = playerFightRaw(o, d), k = String(d && d.id != null ? d.id : (d && d.nick) || ''), t = performance.now();
    if (raw) { FIGHT_T.set(k, t); return true; }
    const l = FIGHT_T.get(k); return !!(l && t - l < 4000);
  }
  function playerFightRaw(o, d) {
    try {
      for (const c of [d, o]) { if (!c || typeof c !== 'object') continue; for (const k of Object.keys(c)) { if (FIGHT_RE.test(k)) { const v = c[k]; if (v && v !== '0' && v !== 'false' && typeof v !== 'function') return true; } } }
      if (emoFight(d && d.id)) return true;   // emotka walki (z diagnozy: -8 mają gracze walczący na mapie)
      const emo = d && (d.emo || d.emotion) || o && (o.emo || o.emotion), es = emo && typeof emo === 'object' ? (emo.name || emo.type || emo.emo || '') : emo;
      if (es && /battle|fight|walk|sword/i.test(String(es))) return true;
      if (d && /fight|battle/i.test(String(d.action || ''))) return true;
    } catch (e) { /* */ }
    return false;
  }
  // Diagnoza walki innych graczy: wypisuje pola, które mogą oznaczać walkę (uruchom, gdy ktoś obok walczy)
  function fightDiagButton() {
    const out = isolate(el('textarea', { readOnly: true, rows: 8, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none;margin-top:6px' }));
    const btn = el('button', { textContent: '⚔ Diagnoza walki graczy (wklej mi wynik, gdy ktoś walczy)', style: 'margin-top:8px', onclick: () => {
      const E = W.Engine, res = { gracze: [] }, sv = v => { try { return typeof v === 'object' ? JSON.stringify(v).slice(0, 100) : String(v).slice(0, 50); } catch (e) { return '?'; } };
      try {
        Object.values(safe(() => E.others.check(), null) || {}).slice(0, 40).forEach(o => { const d = (o && o.d) || o, r = { nick: d.nick, rozpoznanyJakoWalka: playerFight(o, d), pola: {} };
          Object.keys(d).forEach(k => { if (!/^(wanted|account|icon|clan|x|y|dir|rights|lvl|oplvl|prof|id|nick|whoIsHere|hasMoved|stasis_incoming_seconds|relation|vip|is_blessed)$/.test(k)) r.pola[k] = sv(d[k]); });
          Object.keys(o || {}).forEach(k => { if (k !== 'd' && typeof o[k] !== 'function' && !/^(\$|frame|frames|collider|canvasObjectType|overMouse|inMove|isPlayer)$/.test(k)) r.pola['obj.' + k] = sv(o[k]); });
          res.gracze.push(r); });
        res.emocje = (() => { const r = {}, em = E.emotions; if (!em) return 'brak Engine.emotions'; Object.keys(em).forEach(k => { try { const v = em[k]; if (v && typeof v === 'object') { const arr = Array.isArray(v) ? v : Object.values(v); r[k] = { n: arr.length, przyklady: arr.slice(0, 4).map(x => { try { return JSON.stringify(x, (kk, vv) => (typeof vv === 'object' && vv && kk && !Array.isArray(vv) && Object.keys(vv).length > 12) ? '{…}' : vv).slice(0, 260); } catch (e) { return '(cykl)'; } }) }; } } catch (e) { /* */ } }); return r; })();
        res.emoSondy = (() => { const em = E.emotions, r = []; if (!em) return 'brak'; r.push('własne pola: ' + Object.getOwnPropertyNames(em).map(k => { try { return k + ':' + (Array.isArray(em[k]) ? 'array' + em[k].length : typeof em[k]); } catch (e) { return k; } }).join(',')); try { const ed = em.emotionsDefinitions; r.push('definicje: ' + (ed ? Object.keys(ed).slice(0, 40).join(',') : '?')); } catch (e) { /* */ }
          Object.values(safe(() => E.others.check(), null) || {}).slice(0, 14).forEach(o => { const d = (o && o.d) || o; const row = [d.nick + '#' + d.id]; try { const x = em.getEmoByIdSource(d.id); row.push('byId=' + (x == null ? x : emoStr(x).slice(0, 160))); } catch (e) { row.push('byId!' + String(e.message).slice(0, 40)); } EMO_TYPES.forEach(t => { try { const x = em.getEmoBySourceIdAndSourceType(d.id, t); if (x != null && !(Array.isArray(x) && !x.length) && x !== false) row.push(t + '=' + emoStr(x).slice(0, 160)); } catch (e) { /* */ } }); r.push(row.join(' | ')); }); return r; })();
        res.engineEmo = Object.keys(E).filter(k => /emo|battle|fight/i.test(k)).map(k => k + ':' + (E[k] && typeof E[k] === 'object' ? Object.keys(E[k]).slice(0, 25).join(',') : typeof E[k]));
      } catch (e) { res.blad = String(e); }
      out.value = JSON.stringify(res, null, 1); out.style.display = 'block'; out.select();
    } });
    return el('div', {}, btn, out);
  }
  // zaproszenie do grupy – to samo polecenie, które wysyła menu gry; wywoływane wyłącznie kliknięciem gracza
  function invitePlayer(id) { try { if (typeof W._g === 'function' && id) { W._g('party&a=inv&id=' + id); return true; } } catch (e) { /* */ } return false; }
  // Diagnoza relacji graczy: pokazuje, jakie pola gra podaje o innych graczach, grupie i klanie (do dopasowania kolorów relacji)
  function playerDiagButton(label) {
    const out = isolate(el('textarea', { readOnly: true, rows: 8, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none;margin-top:6px' }));
    const sv = v => { try { if (v == null) return String(v); if (typeof v === 'object') return JSON.stringify(v).slice(0, 110); return String(v).slice(0, 60); } catch (e) { return '?'; } };
    const btn = el('button', { textContent: label || '🔍 Diagnoza relacji graczy', style: 'margin-top:8px', onclick: () => {
      const E = W.Engine, res = {};
      try {
        const oth = Object.values(safe(() => E.others.check(), null) || {}).slice(0, 5); res.gracze = oth.map(o => { const d = (o && o.d) || o, r = { _klucze: Object.keys(d || {}).join(',') }; Object.keys(d || {}).forEach(k => { r[k] = sv(d[k]); }); r._wrapperKlucze = Object.keys(o || {}).filter(k => k !== 'd').slice(0, 25).join(','); return r; });
        const hd = E.hero.d || {}; res.bohater = {}; Object.keys(hd).filter(k => /clan|party|group|rel|friend|enemy|guild|rights|id|nick/i.test(k)).forEach(k => { res.bohater[k] = sv(hd[k]); });
        res.engineKlucze = Object.keys(E).filter(k => /party|group|friend|enemy|clan|relation|chat|contextmenu|menu/i.test(k));
        const fns = o => { const out2 = new Set(); let p0 = o, n = 0; while (p0 && n++ < 4) { Object.getOwnPropertyNames(p0).forEach(k => { try { if (typeof o[k] === 'function' && k !== 'constructor') out2.add(k); } catch (e) { /* */ } }); p0 = Object.getPrototypeOf(p0); if (p0 === Object.prototype) break; } return [...out2].slice(0, 60); };
        res.party = E.party ? { klucze: Object.keys(E.party).slice(0, 40), funkcje: fns(E.party), members: sv(safe(() => E.party.getMembers && E.party.getMembers(), null)) } : null;
        res.others = { funkcje: fns(E.others) };
        res.globalne = Object.keys(W).filter(k => /^_g$|party|invite|friend/i.test(k)).slice(0, 20);
        res.friends = ['friends', 'enemies'].map(k => k + ':' + sv(safe(() => E[k] && (E[k].list || E[k].d || Object.keys(E[k])), null)));
      } catch (e) { res.blad = String(e); }
      out.value = JSON.stringify(res, null, 1); out.style.display = 'block'; out.select();
    } });
    return el('div', {}, btn, out);
  }
  const NK_PROF = { w: ['Woj', 'Wojownik', '#ff8a65'], m: ['Mag', 'Mag', '#82b1ff'], p: ['Pal', 'Paladyn', '#fff176'], t: ['Tro', 'Tropiciel', '#a5d6a7'], h: ['Łow', 'Łowca', '#80deea'], b: ['Tan', 'Tancerz ostrzy', '#ce93d8'] };
  function buildNicksView() {
    const cfg = Object.assign({ prof: true, profStyle: 'short', profCol: true, size: 13, lvl: true, own: false, offY: 0, col: '#ffffff', lvlCol: '#ffd54f', bg: true, top: false, cClan: '#69f0ae', cEnemy: '#ff5252', cGroup: '#b554ff', cFriend: '#ffd740', cAlly: '#26c6da', cOwn: '#80d8ff', fight: true }, readLS(NK_CFG_KEY, {}));
    if (cfg.cGroup === '#40c4ff') cfg.cGroup = '#b554ff';   // migracja: grupa ma być fioletowa jak w grze
    const save = () => writeLS(NK_CFG_KEY, cfg);
    let cv = null, ctx = null, raf = 0, last = 0, info = '', relSeen = {}, sample = null; const dom = {};
    const relOf = playerRel;
    // Warstwa nicków: domyślnie tuż nad warstwą gry (pod oknami, minimapą i innymi dodatkami); opcja „na wierzchu” – nad wszystkim
    const ensure = () => {
      if (!cv || !ctx) { cv = document.createElement('canvas'); cv.id = 'gi-nicks'; ctx = cv.getContext('2d'); }
      const base = 'position:fixed;left:0;top:0;pointer-events:none;';
      const lay = document.querySelector('.game-layer');
      if (cfg.top || !lay || !lay.parentElement) { const want = base + 'z-index:40;'; if (cv.parentElement !== document.body) document.body.append(cv); if (cv.dataset.m !== 't') { cv.dataset.m = 't'; cv.style.cssText = want; } return; }
      const z = parseInt(getComputedStyle(lay).zIndex, 10), zs = isNaN(z) ? 'auto' : String(z);
      if (cv.previousElementSibling !== lay || cv.dataset.m !== 'l' + zs) { lay.after(cv); cv.dataset.m = 'l' + zs; cv.style.cssText = base + 'z-index:' + zs + ';'; const r1 = cv.getBoundingClientRect(); if (r1.width && (Math.abs(r1.left) > 1 || Math.abs(r1.top) > 1)) { cfg.top = true; save(); } }
    };
    const seen = new Map(); let hooked = 0;
    const hookAll = (list, E) => {
      list.forEach(o => { try { const id = String((o.d && o.d.id) != null ? o.d.id : o.id); if (!o || typeof o.draw !== 'function' || hasHk(o, 'nk')) return; if (hookDraw(o, b => { seen.set(id, { b, t: performance.now() }); }, 'nk')) hooked++; } catch (e) { /* */ } });
      if (cfg.own) hookHero();
    };
    setInterval(() => { try { if (!nkEnabled) return; const E = W.Engine; hookAll(Object.values(safe(() => E.others.check(), null) || safe(() => E.others.list, null) || {}), E); const nw = performance.now(); seen.forEach((v, k) => { if (nw - v.t > 5000) seen.delete(k); }); } catch (e) { /* */ } }, 500);
    const camOf = (hx, mw, gw) => mw <= gw ? 0 : Math.min(Math.max(hx - gw / 2, 0), mw - gw);
    function frame(ts) {
      raf = giRaf(frame);
      if (!nkEnabled) { if (cv) cv.style.display = 'none'; return; }
      last = ts;
      try { draw(); } catch (e) { info = 'błąd: ' + e.message; }
    }
    const RELC = new Map(), LBL = new Map(), COVC = new Map();
    const isCovered = (x, y) => { try { if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const l = document.elementsFromPoint(x, y); for (const n of l) { if (n === cv || n.id === 'gi-nk' || n.closest('#gi-btn')) continue; const t = n.tagName; if (t === 'HTML' || t === 'BODY' || t === 'CANVAS') return false; if (n.classList && (n.classList.contains('game-layer') || n.classList.contains('layer'))) { const q = n.getBoundingClientRect(); if (q.width * q.height > innerWidth * innerHeight * 0.4) return false; } if (n.closest && n.closest('.game-layer')) return false; const q = n.getBoundingClientRect(); if (q.width * q.height > innerWidth * innerHeight * 0.6) return false; return true; } } catch (e) { /* */ } return false; };
    function draw() {
      const nowT = performance.now(); if (!dom.t || nowT - dom.t > 400 || !dom.box || !dom.box.isConnected) { const lay = document.querySelector('.game-layer'), gc0 = document.querySelector('#GAME_CANVAS') || (lay && lay.querySelector('canvas')); dom.t = nowT; dom.gc = gc0; dom.box = gc0 || lay; dom.party = null; }
      const gc = dom.gc, box = dom.box; ensure();
      const E = W.Engine, h = E && E.hero, m = E && E.map;
      if (!box || !h || !m || inBattle()) { cv.style.display = 'none'; return; }
      const r = box.getBoundingClientRect(); if (r.width < 50 || r.height < 50) { cv.style.display = 'none'; return; }
      const md = m.d || {}, TS = 32, gw = (gc && gc.width) || r.width, gh = (gc && gc.height) || r.height, sc = r.width / gw;
      const mx = Number(md.x || (m.size && m.size.x) || m.width), my = Number(md.y || (m.size && m.size.y) || m.height);
      if (!(mx >= 5 && my >= 5)) { cv.style.display = 'none'; return; }
      const hd = h.d || {}; let htx = Number(h.rx), hty = Number(h.ry); if (!(htx > 0 && hty > 0)) { htx = Number(hd.x); hty = Number(hd.y); }
      if (!(isFinite(htx) && isFinite(hty))) { cv.style.display = 'none'; return; }
      if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
      cv.style.display = 'block'; ctx.clearRect(0, 0, cv.width, cv.height);
      const list = Object.values(safe(() => E.others.check(), null) || safe(() => E.others.list, null) || {});
      hookAll(list, E);
      if (cfg.own) list.push({ d: hd, own: true, id: 'hero' });
      ctx.save(); ctx.beginPath(); ctx.rect(r.left, r.top, r.width, r.height); ctx.clip();
      const fs = Math.max(8, Number(cfg.size) || 13); ctx.font = 'bold ' + fs + 'px Arial,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      let n = 0; relSeen = {}; if (!sample && list[0]) sample = list[0];
      list.forEach(o => {
        const d = (o && o.d) || o; if (!d || !d.nick) return;
        const sn = o.own ? (HERO_SEEN.b ? { b: HERO_SEEN.b, t: HERO_SEEN.t } : null) : seen.get(String(d.id != null ? d.id : o.id)); if (!sn || performance.now() - sn.t > 450) return;
        const bx = sn.b, scb = r.width / (bx.cw || gw), px = r.left + bx.x * scb, py = r.top + bx.top * scb + 50 * sc;
        if (px < r.left - 40 || px > r.right + 40 || py < r.top - 10 || py > r.bottom + 60) return;
        const fi = cfg.fight && !o.own && playerFight(o, d), name = String(d.nick), lv = cfg.lvl && d.lvl ? ' ' + d.lvl + 'lv' : '', pk = String(d.prof || '').toLowerCase(), pn = NK_PROF[pk], pt = (cfg.prof && pn) ? ' ' + (cfg.profStyle === 'letter' ? '[' + pk.toUpperCase() + ']' : cfg.profStyle === 'full' ? '[' + pn[1] + ']' : '[' + pn[0] + ']') : '';
        const y = py - 50 * sc - 4 + (Number(cfg.offY) || 0);
        const ck = o.own ? 'own' : String(d.id != null ? d.id : o.id), cr = RELC.get(ck); let rl; if (cr && nowT - cr.t < 400) rl = cr.v; else { rl = o.own ? 'own' : relOf(o, d, hd); RELC.set(ck, { t: nowT, v: rl }); if (RELC.size > 400) RELC.clear(); }
        relSeen[rl] = (relSeen[rl] || 0) + 1;
        const fill = rl === 'own' ? cfg.cOwn : rl === 'enemy' ? cfg.cEnemy : rl === 'clan' ? cfg.cClan : rl === 'group' ? cfg.cGroup : rl === 'ally' ? cfg.cAlly : rl === 'friend' ? cfg.cFriend : cfg.col;
        // gotowy obrazek etykiety z pamięci podręcznej (strokeText/measureText co klatkę były najdroższe)
        const lk = [fs, name, pt, lv, fi ? 1 : 0, fill, cfg.bg ? 1 : 0, cfg.profCol && pn ? pn[2] : cfg.lvlCol, cfg.lvlCol].join('|');
        let lb = LBL.get(lk);
        if (!lb) {
          const sf = Math.round(fs * 1.5), big = fi ? Math.max(fs, sf) : fs; ctx.font = 'bold ' + fs + 'px Arial,sans-serif';
          const w1 = ctx.measureText(name).width, wp = pt ? ctx.measureText(pt).width : 0, w2 = lv ? ctx.measureText(lv).width : 0, iw = fi ? sf + 4 : 0, tw = iw + w1 + wp + w2, PAD = 8;
          const c = document.createElement('canvas'); c.width = Math.ceil(tw) + PAD * 2 + 8; c.height = Math.ceil(big) + PAD * 2 + 6; const g = c.getContext('2d'), ox = PAD + 4, oy = PAD + Math.ceil(big);
          g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
          if (cfg.bg) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(ox - 4, oy - fs, tw + 8, fs + 4); }
          if (fi) { g.font = 'bold ' + sf + 'px Arial,"Segoe UI Symbol",sans-serif'; g.textAlign = 'left'; g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText('⚔', ox, oy + 2); g.fillStyle = '#ff2d2d'; g.fillText('⚔', ox, oy + 2); }
          g.font = 'bold ' + fs + 'px Arial,sans-serif'; g.textAlign = 'left'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.85)';
          const x0 = ox + iw; g.strokeText(name, x0, oy); g.fillStyle = fill; g.fillText(name, x0, oy);
          if (pt) { g.strokeText(pt, x0 + w1, oy); g.fillStyle = cfg.profCol && pn ? pn[2] : cfg.lvlCol; g.fillText(pt, x0 + w1, oy); }
          if (lv) { g.strokeText(lv, x0 + w1 + wp, oy); g.fillStyle = cfg.lvlCol; g.fillText(lv, x0 + w1 + wp, oy); }
          lb = { c, ox: ox + tw / 2, oy }; if (LBL.size > 500) LBL.clear(); LBL.set(lk, lb);
        }
        // jeśli w miejscu etykiety jest jakiś element interfejsu (menu, okno, dymek), nicka nie rysuję – sprawdzam trafieniem myszy, co leży na wierzchu (co 0,25 s na gracza)
        let cov = COVC.get(ck); if (!cov || nowT - cov.t > 250) { const hw = (lb.c.width - 16) / 2, yy = y - fs / 2; cov = { t: nowT, v: [px, px - hw + 4, px + hw - 4].some(xx => isCovered(xx, yy)) }; COVC.set(ck, cov); if (COVC.size > 400) COVC.clear(); }
        if (cov.v) return;
        ctx.drawImage(lb.c, Math.round(px - lb.ox), Math.round(y - lb.oy));
        n++;
      });
      // nicki leżą na własnej warstwie, więc okna gry (zestawy, ekwipunek…) je nie zasłaniają – wycinam z nakładki obszary widocznych okien gry
      if (!dom.wt || nowT - dom.wt > 400) { dom.wt = nowT; dom.wr = []; document.querySelectorAll('.border-window').forEach(w => { try { if (w.closest('.gi-float,#gi-panel') || (w.parentElement && w.parentElement.closest('.border-window'))) return; const cs = getComputedStyle(w); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.2) return; const q = w.getBoundingClientRect(); if (q.width > 30 && q.height > 30) dom.wr.push(q); } catch (e) { /* */ } });
        // okna cudzych dodatków (np. „Ekwipunek”) – elementy na poziomie body / okna gry, które nie są oknami .border-window
        try { const gp = document.querySelector('.game-window-positioner'), cand = [...document.body.children]; if (gp) cand.push(...gp.children);
          cand.forEach(c => { try { if (c === gp || (gp && c.contains(gp)) || /^(SCRIPT|STYLE|IFRAME|LINK|NOSCRIPT|CANVAS|SVG)$/i.test(c.tagName) || c.matches('[id^="gi-"],[class*="gi-"],.gi-float,#gi-panel,.game-layer,.interface-layer,.tip-layer,.layer,.border-window') || !c.childElementCount) return;
            const cs = getComputedStyle(c); if (!/fixed|absolute/.test(cs.position) || cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.2 || cs.pointerEvents === 'none') return;
            const q = c.getBoundingClientRect(); if (q.width > 40 && q.height > 40 && q.width * q.height < innerWidth * innerHeight * 0.6) dom.wr.push(q); } catch (e) { /* */ } }); } catch (e) { /* */ } }
      (dom.wr || []).forEach(q => ctx.clearRect(q.left, q.top, q.width, q.height));
      ctx.restore(); info = 'graczy: ' + n + ', podpięte rysowanie: ' + hooked + ', widziane: ' + seen.size + ', relacje ' + JSON.stringify(relSeen) + ', mapa ' + mx + 'x' + my + ', bohater ' + htx + ',' + hty;
    }
    raf = giRaf(frame);
    const mkC = (key, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[key] })); c.addEventListener('change', () => { cfg[key] = c.checked; save(); }); return el('label', { style: 'display:block;margin:3px 0' }, c, ' ' + label); };
    const sz = isolate(el('input', { type: 'range', min: 9, max: 22, step: 1, value: cfg.size })); sz.addEventListener('input', () => { cfg.size = Number(sz.value); save(); });
    const oy = isolate(el('input', { type: 'range', min: -40, max: 40, step: 1, value: cfg.offY })); oy.addEventListener('input', () => { cfg.offY = Number(oy.value); save(); });
    const colRow = (label, key) => { const c = isolate(el('input', { type: 'color', value: cfg[key] })); c.addEventListener('input', () => { cfg[key] = c.value; save(); }); return el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin:3px 0' }, el('span', { textContent: label }), c); };
    const out = isolate(el('textarea', { readOnly: true, rows: 3, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none' }));
    const root = el('div');
    root.apply = () => { if (!nkEnabled && cv) cv.style.display = 'none'; };
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' },
      el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Pokazuje nicki innych graczy nad ich postaciami na mapie. Czysto informacyjne – nic nie klika ani nie wysyła.'),
      mkC('lvl', 'Pokazuj poziom'), mkC('prof', 'Pokazuj skrót profesji'), mkC('profCol', 'Koloruj profesję'), uiSel(cfg, 'profStyle', 'Zapis profesji', [['short', 'trzy litery (Woj, Mag…)'], ['letter', 'jedna litera (W, M…)'], ['full', 'pełna nazwa']], save), mkC('top', 'Rysuj nad wszystkim (jeśli nicków nie widać)'), mkC('own', 'Pokazuj też mój nick'), mkC('fight', 'Znacznik ⚔ przy graczach w walce'), mkC('bg', 'Ciemne tło pod napisem'),
      el('div', { style: 'margin-top:6px' }, 'Rozmiar: ', sz), el('div', { style: 'margin-top:6px' }, 'Wysokość (przesunięcie): ', oy), el('div', { style: 'margin-top:8px;font-weight:bold' }, 'Kolory nicków'), colRow('Neutralny', 'col'), colRow('Klanowicz', 'cClan'), colRow('Wrogi (klan/gracz)', 'cEnemy'), colRow('Grupa', 'cGroup'), colRow('Sojusznik (klanów)', 'cAlly'), colRow('Znajomy', 'cFriend'), colRow('Mój nick', 'cOwn'),
      playerDiagButton('🔍 Diagnoza relacji graczy (wklej mi wynik)'), fightDiagButton(),
      el('button', { textContent: '🔍 Diagnoza', style: 'margin-top:8px', onclick: () => { out.value = 'Nicki: ' + (nkEnabled ? 'włączone' : 'wyłączone') + '\n' + info + (sample ? '\npola gracza: ' + Object.keys(sample.d || sample).join(',') + '\nrelation=' + String((sample.d || sample).relation) + ' clan=' + String((sample.d || sample).clan) : ''); out.style.display = 'block'; out.select(); } }), out);
    return root;
  }
  const PC_ON_KEY = 'gi_pc_on_v1', PC_CFG_KEY = 'gi_pc_cfg_v1';
  let pcEnabled = (() => { try { return lsGet(PC_ON_KEY) === '1'; } catch (e) { return false; } })();
  // Postacie gracza: po najechaniu na gracza dopisuje do dymka listę jego postaci z tego świata (dane ze strony profilu konta)
  function buildPlayerCharsView() {
    const cfg = Object.assign({ sameWorld: true, max: 10, ttl: 15, prefetch: true }, readLS(PC_CFG_KEY, {}));
    const save = () => writeLS(PC_CFG_KEY, cfg);
    const world = (location.hostname.split('.')[0] || '').toLowerCase();
    const base = /\.com$/.test(location.hostname) ? 'https://www.margonem.com' : 'https://www.margonem.pl';
    const cache = new Map(); let lastQ = 0, dbg = { note: 'jeszcze nic nie pobrano' }; const dbgAcc = {}; let tipDbg = { note: 'dymek jeszcze nie sprawdzany' };
    const othersNow = () => Object.values(safe(() => W.Engine.others.check(), null) || safe(() => W.Engine.others.list, null) || {}).map(o => (o && o.d) ? o.d : o).filter(o => o && o.nick);
    const accOf = d => {
      for (const k of ['account', 'accountId', 'account_id', 'acc', 'aid', 'uid', 'userId', 'user_id', 'user']) { const v = d[k]; if (v != null && /^\d{3,}$/.test(String(v))) return String(v); }
      for (const k of Object.keys(d)) if (/acc|user/i.test(k) && /^\d{3,}$/.test(String(d[k]))) return String(d[k]);
      return null;
    };
    let samples = [], strat = '-';
    const parseChars = html => {
      const doc = new DOMParser().parseFromString(html, 'text/html'), out = [], seen = new Set(); samples = []; strat = '-';
      const PROFN = { w: 'Wojownik', m: 'Mag', p: 'Paladyn', h: 'Łowca', t: 'Tropiciel', b: 'Tancerz ostrzy' };
      const profOf = r => {
        if (!r || !r.getAttribute) return '';
        let v = r.getAttribute('data-prof') || (r.querySelector('[data-prof]') || { getAttribute: () => '' }).getAttribute('data-prof') || ((r.querySelector('input[name="prof"]') || {}).value) || '';
        v = String(v).trim().toLowerCase(); if (PROFN[v]) return v;
        const tx = (r.textContent || '') + ' ' + (r.getAttribute('title') || '') + ' ' + [...r.querySelectorAll('[title],[alt]')].map(x => (x.getAttribute('title') || '') + ' ' + (x.getAttribute('alt') || '')).join(' ');
        const names = [['Wojownik', 'w'], ['Mag', 'm'], ['Paladyn', 'p'], ['Łowca', 'h'], ['Lowca', 'h'], ['Tropiciel', 't'], ['Tancerz', 'b']];
        for (const [n, k] of names) if (new RegExp('(^|[^A-Za-zĄ-ž])' + n, 'i').test(tx)) return k;
        const im = /\/postacie\/[^'")]*?\/([a-z]*?)([wmphtb])([mk])\.gif/i.exec(r.innerHTML) || /\/noob\/([wmphtb])([mk])\.gif/i.exec(r.innerHTML);
        if (im) return String(im[im.length - 2]).toLowerCase();
        return '';
      };
      const add = (nick, lvl, w, pr) => { nick = String(nick || '').replace(/\s+/g, ' ').trim(); w = String(w || '').trim().toLowerCase().replace(/^#/, ''); if (!nick || nick.length > 40) return; const k = nick.toLowerCase() + '|' + w; if (seen.has(k)) return; seen.add(k); out.push({ nick, lvl: Number(lvl) || 0, world: w, prof: pr || '' }); };
      const lvlOf = r => { const dl = r.getAttribute && (r.getAttribute('data-lvl') || (r.querySelector('[data-lvl]') || { getAttribute: () => '' }).getAttribute('data-lvl')); if (dl && /^\d{1,3}$/.test(dl)) return dl; const e = r.querySelector('[class*="lvl" i],[class*="level" i]'); let m = e && /\d{1,3}/.exec(e.textContent); if (m) return m[0]; m = /(\d{1,3})\s*(?:lvl|lv|poz|p\.)/i.exec(r.textContent); return m ? m[1] : 0; };
      const nickOf = r => { const dn = r.getAttribute('data-nick') || (r.querySelector('[data-nick]') || { getAttribute: () => '' }).getAttribute('data-nick'); if (dn) return dn; const hi = r.querySelector('input[name="nick"]'); if (hi && hi.value) return hi.value; const e = r.querySelector('[class*="nick" i],[class*="name" i],b,strong'); return r.getAttribute('data-nick') || (e && e.textContent) || (r.textContent || '').trim().split('\n')[0]; };
      const A = doc.querySelectorAll('[data-world],[id^="char_"],[data-nick],[data-char-nick]');
      // profil zawiera też listę postaci zalogowanego użytkownika (bez „#” w nazwie świata) – postacie właściciela profilu mają świat z „#”
      const Ah = [...A].filter(n => /^#/.test(n.getAttribute('data-world') || '')), AL = Ah.length ? Ah : [...A];
      AL.forEach(n => { const w = n.getAttribute('data-world') || ((/char_\d+,(\w+)/.exec(n.id || '') || [])[1]); add(nickOf(n), lvlOf(n), w, profOf(n)); if (samples.length < 3) samples.push(n.outerHTML.slice(0, 900)); });
      if (out.length) strat = 'A';
      if (!out.length) { doc.querySelectorAll('a[href*="char_"]').forEach(n => { const m = /char_\d+,(\w+)/.exec(n.getAttribute('href') || ''); const par = n.closest('li,tr,div') || n; add(n.textContent, lvlOf(par), m && m[1], profOf(par)); if (samples.length < 3) samples.push(par.outerHTML.slice(0, 450)); }); if (out.length) strat = 'B'; }
      if (!out.length) { doc.querySelectorAll('.inside_char_stats').forEach(n => { const bs = n.querySelectorAll('b'); if (bs.length) add(bs[0].textContent, lvlOf(n), bs[bs.length - 1].textContent, profOf(n)); if (samples.length < 3) samples.push(n.outerHTML.slice(0, 450)); }); if (out.length) strat = 'C(panel – możliwe, że to Twoje postacie)'; }
      return out;
    };
    const queue = []; let busy = false;
    const pump = async () => {
      if (busy) return; busy = true;
      while (queue.length) {
        const acc = queue.shift(); const wait = 1500 - (Date.now() - lastQ); if (wait > 0) await new Promise(r => setTimeout(r, wait)); lastQ = Date.now();
        try { const url = base + '/profile/view,' + acc, html = await httpGet(url); const chars = parseChars(html); const i = html.search(/inside_char_stats|data-nick|id="char_|href="[^"]*#char_|class="[^"]*char[^"]*"/i); const eqProbe = (() => { try { const d2 = new DOMParser().parseFromString(html, 'text/html'); const pick = (sel, n, len) => [...d2.querySelectorAll(sel)].slice(0, n).map(x => x.outerHTML.replace(/\s+/g, ' ').slice(0, len)); const sc = [...d2.querySelectorAll('script')].map(x => (x.src || '') + ' ' + (x.textContent || '').replace(/\s+/g, ' ').slice(0, 200)).filter(x => /item|equip|ekwip|eq\b|char/i.test(x)).slice(0, 8); const urls = [...new Set((html.match(/["'(](?:https?:)?\/[^"'\s)]*(?:ajax|api|equip|eq|item|char)[^"'\s)]*/gi) || []).map(x => x.slice(1, 160)))].slice(0, 20); return { elementy: pick('[class*="eq" i],[class*="equip" i],[class*="slot" i],[class*="item" i],[data-item],[data-tip]', 8, 380), skrypty: sc, adresy: urls, pasekPostaci: pick('.charc', 1, 40).length ? ((d2.querySelector('.charc').parentElement || {}).outerHTML || '').replace(/\s+/g, ' ').slice(0, 1500) : '' }; } catch (e2) { return String(e2); } })();
        dbg = dbgAcc[acc] = { eqProbe, url, htmlLen: html.length, parsed: chars.length, strategia: strat, probkiHtml: samples, swiaty: [...new Set(chars.map(x => x.world))].join(','), probki: chars.slice(0, 6), excerpt: i < 0 ? 'brak znaczników postaci w HTML' : html.slice(Math.max(0, i - 300), i + 1500) }; cache.set(acc, { t: Date.now(), chars, err: chars.length ? null : 'nie rozpoznano listy postaci na stronie profilu' }); }
        catch (e) { dbg = dbgAcc[acc] = { url: base + '/profile/view,' + acc, error: String(e && e.message || e) }; cache.set(acc, { t: Date.now(), chars: [], err: String(e && e.message || e) }); }
      }
      busy = false;
    };
    const need = acc => { const c = cache.get(acc); if (c && Date.now() - c.t < cfg.ttl * 60000) return c; if (!c || Date.now() - c.t >= cfg.ttl * 60000) { if (!queue.includes(acc) && !(c && c.loading)) { cache.set(acc, Object.assign({ t: 0, chars: [], loading: true }, c && c.chars ? { chars: c.chars } : {})); queue.push(acc); pump(); } } return cache.get(acc); };
    const PROFN2 = { w: 'Wojownik', m: 'Mag', p: 'Paladyn', h: 'Łowca', t: 'Tropiciel', b: 'Tancerz ostrzy' };
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const render = (p, acc) => {
      if (!acc) return '<div class="uh"><span>Postacie gracza</span></div><div class="nt">Gra nie podaje ID konta tego gracza – użyj diagnostyki w ustawieniach dodatku.</div>';
      const c = need(acc); let h = '<div class="uh"><span>Postacie gracza' + (cfg.sameWorld ? ' · ' + esc(world) : '') + '</span></div>';
      if (c.loading && !c.chars.length) return h + '<div class="nt">Wczytuję profil…</div>';
      if (c.err) return h + '<div class="nt">Nie udało się: ' + esc(c.err) + '</div>';
      const hacc = accOf(safe(() => W.Engine.hero.d, {}) || {});
      let list = c.chars.slice();
      if (hacc && hacc !== acc) { const o = need(hacc); if (o.loading && !o.chars.length) return h + '<div class="nt">Wczytuję profil…</div>'; const mine = new Set(o.chars.map(x => x.nick.toLowerCase() + '|' + x.world)); list = list.filter(x => !mine.has(x.nick.toLowerCase() + '|' + x.world)); }
      if (cfg.sameWorld) list = list.filter(x => !x.world || x.world === world);
      list.sort((a, b) => b.lvl - a.lvl); if (!list.length) return h + '<div class="nt">Brak innych postaci na tym świecie.</div>';
      list.slice(0, cfg.max).forEach(x => { h += '<div class="ln"><span' + (x.nick.toLowerCase() === String(p.nick).toLowerCase() ? ' style="color:#ffb74d"' : '') + '>' + esc(x.nick) + (!cfg.sameWorld && x.world ? ' <i style="color:#777">(' + esc(x.world) + ')</i>' : '') + '</span><b>' + (x.prof && PROFN2[x.prof] ? '<i style="color:#9ad;font-weight:normal">' + PROFN2[x.prof] + '</i> ' : '') + (x.lvl ? x.lvl + ' lvl' : '') + '</b></div>'; });
      if (list.length > cfg.max) h += '<div class="nt">…i ' + (list.length - cfg.max) + ' więcej</div>';
      return h;
    };
    let warned = false;
    function tick() {
      if (!pcEnabled || document.hidden) return;
      const pl = othersNow().filter(o => !(safe(() => W.Engine.hero.d.nick, '') === o.nick));
      // pobieranie z wyprzedzeniem: profile graczy na mapie ładują się w tle, więc lista jest gotowa, zanim najedziesz
      if (cfg.prefetch !== false && queue.length < 12) { const ha = accOf(safe(() => W.Engine.hero.d, {}) || {}); if (ha) need(ha); let k = 0; for (const o of pl) { const a = accOf(o); if (a && !cache.has(a) && ++k <= 4) need(a); } }
      const tips = findGameTips();
      if (!tips.length || !pl.length) { tipDbg = { dymki: tips.length, gracze: pl.length, nicki: pl.slice(0, 5).map(o => o.nick) }; return; }
      tips.forEach(t => {
        const n = t.n; if (n.querySelector('[class*="item-id-"]')) return;
        const txt = (n.innerText || '').trim(); const first = txt.split('\n')[0].trim(); if (!first) return;
        // dymek gracza ma nagłówek „Nick, 330h (300h)”; opisy przedmiotów/potworów (np. „Typ: …”, „Wymagany poziom”) pomijam, żeby nie dopisywać do nich ramki
        if (/(^|\n)\s*Typ:|Wymagany poziom|Wartość:|Związany z właścicielem/i.test(txt)) return;
        const nel = n.querySelector('.nick'), hdr = String((nel && nel.textContent) || first).trim(), hm = /^(.+?),\s*\d+\s*[a-z]\b/i.exec(hdr), hn = hm ? hm[1].trim().toLowerCase() : '';
        let best = null; if (hn) pl.forEach(o => { if (String(o.nick).trim().toLowerCase() === hn) best = o; });
        tipDbg = { dymki: tips.length, gracze: pl.length, nicki: pl.slice(0, 5).map(o => o.nick), pierwszaLinia: first.slice(0, 80), dopasowano: best ? best.nick : null, konto: best ? accOf(best) : null };
        if (!best) return;
        const acc = accOf(best); if (!acc && !warned) { warned = true; log('Postacie gracza: brak ID konta w danych gracza, klucze:', Object.keys(best).join(',')); }
        const hacc = accOf(safe(() => W.Engine.hero.d, {}) || {}), st = a => { const c = a && cache.get(a); return c ? (c.loading ? 'l' : c.t) : '0'; };
        const sig = best.nick + '|' + (acc || '-') + '|' + st(acc) + '|' + st(hacc) + '|' + cfg.sameWorld + cfg.max;
        let box = n.querySelector('.gi-pcb'); if (box && box.dataset.s === sig) return;
        const fresh = !box; if (!box) { box = el('div', { className: 'gi-pcb gi-upi' }); box.style.fontSize = '13px'; let c = n, g = 0; while (c.children.length === 1 && g++ < 8) c = c.firstElementChild; (c.children.length >= 2 ? c : n).append(box); }
        box.innerHTML = render(best, acc); box.dataset.s = sig;
        if (fresh) giRaf(() => { const r = n.getBoundingClientRect(), over = r.bottom - (innerHeight - 4); if (over > 0) n.style.marginTop = ((parseFloat(getComputedStyle(n).marginTop) || 0) - over) + 'px'; });
      });
    }
    setInterval(() => { try { tick(); } catch (e) { /* */ } }, 250);
    // gra potrafi odbudować dymek gracza – wtedy ramka znikała do kolejnego cyklu (migotanie); obserwator dokłada ją w tej samej klatce
    let pcObs = null, pcRaf = 0;
    const pcSched = () => { try { _tipsC.t = 0; } catch (e) { /* */ } if (pcRaf) return; pcRaf = giRaf(() => { pcRaf = 0; try { tick(); } catch (e) { /* */ } }); };
    setInterval(() => { if (!pcEnabled || (pcObs && pcObs.root.isConnected)) return; const lay = document.querySelector('.tip-layer'); if (!lay) return; if (pcObs) pcObs.o.disconnect(); pcObs = { root: lay, o: new MutationObserver(pcSched) }; pcObs.o.observe(lay, { childList: true, subtree: true, characterData: true }); }, 1000);
    const mkC = (key, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[key] })); c.addEventListener('change', () => { cfg[key] = c.checked; save(); document.querySelectorAll('.gi-pcb').forEach(x => x.remove()); }); return el('label', { style: 'display:block;margin:3px 0' }, c, ' ' + label); };
    const maxIn = isolate(el('input', { type: 'number', min: 3, max: 30, value: cfg.max, style: 'width:60px' })); maxIn.addEventListener('change', () => { cfg.max = Math.max(3, Math.min(30, Number(maxIn.value) || 10)); save(); document.querySelectorAll('.gi-pcb').forEach(x => x.remove()); });
    const out = isolate(el('textarea', { readOnly: true, rows: 7, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none' }));
    const diag = el('button', { textContent: 'Diagnostyka (do skopiowania)', onclick: () => {
      const pl = othersNow(); const p = pl[0]; const hero = safe(() => W.Engine.hero.d, {}) || {};
      const info = { wersja: '2.144', swiat: world, kluczeHero: Object.keys(hero).join(','), kontoHero: accOf(hero), graczeNaMapie: pl.length, przykladGracza: p ? Object.fromEntries(Object.entries(p).filter(([k, v]) => typeof v !== 'object' && k !== 'nick').slice(0, 40)) : null, ostatniProfil: dbg, profilGracza: p ? dbgAcc[accOf(p)] : null, dymek: tipDbg, wszystkieProfile: Object.keys(dbgAcc).map(k => k + ': ' + (dbgAcc[k].parsed != null ? dbgAcc[k].parsed + ' postaci' : dbgAcc[k].error)) };
      out.value = JSON.stringify(info, null, 1); out.style.display = 'block'; out.select(); try { navigator.clipboard.writeText(out.value); } catch (e) { /* */ }
    } });
    const probe = el('button', { textContent: 'Sonda ekwipunku (skrypty profilu)', style: 'margin-left:6px', onclick: async () => {
      out.style.display = 'block'; out.value = 'Szukam…';
      try {
        const hero = safe(() => W.Engine.hero.d, {}) || {}, acc = Object.keys(dbgAcc).find(k => k !== accOf(hero)) || Object.keys(dbgAcc)[0];
        if (!acc) { out.value = 'Najpierw najedź na gracza na mapie – dodatek musi pobrać jego profil.'; return; }
        const html = await httpGet(base + '/profile/view,' + acc), d = new DOMParser().parseFromString(html, 'text/html');
        const srcs = [...d.querySelectorAll('script[src]')].map(x => x.getAttribute('src')).filter(Boolean), res = { srcs, pliki: [] };
        let n = 0;
        for (const u of srcs) {
          let a; try { a = new URL(u, base + '/').href; } catch (e) { continue; }
          if (!/\/\/(www\.)?margonem\.(pl|com)\//.test(a) || n >= 8) continue; n++;
          try {
            const js = await httpGet(a), f = { url: a, len: js.length, adresy: [...new Set((js.match(/["'`](?:\/|https?:\/\/)[^"'`\s]*(?:ajax|api|equip|item|char)[^"'`\s]*["'`]/gi) || []).map(x => x.slice(0, 140)))].slice(0, 25) };
            const i = js.search(/char-row|charc/); if (i >= 0) f.kontekst = js.slice(Math.max(0, i - 200), i + 800);
            res.pliki.push(f);
          } catch (e) { res.pliki.push({ url: a, blad: String(e && e.message || e) }); }
        }
        res.inline = [...d.querySelectorAll('script:not([src])')].map(x => x.textContent.replace(/\s+/g, ' ')).filter(t => /char|item|equip/i.test(t)).map(t => t.slice(0, 500)).slice(0, 5);
        out.value = JSON.stringify(res, null, 1); out.select(); try { navigator.clipboard.writeText(out.value); } catch (e) { /* */ }
      } catch (e) { out.value = 'Błąd: ' + String(e && e.message || e); }
    } });
    const root = el('div');
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' },
      el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Najedź na gracza na mapie – w dymku pojawi się lista jego postaci z tego świata (nick i poziom), pobrana ze strony profilu konta (to samo, co „Pokaż profil”). Pobiera tylko publiczne dane z profilu; wyniki są pamiętane kilka minut.'),
      mkC('sameWorld', 'Tylko postacie z tego świata'), mkC('prefetch', 'Ładuj z wyprzedzeniem profile graczy na mapie (lista jest od razu, nawet gdy gracz biegnie)'), el('div', { style: 'margin:6px 0' }, 'Maks. liczba postaci: ', maxIn),
      el('div', { style: 'margin-top:8px' }, diag, probe), out);
    return root;
  }
  const UP_ON_KEY = 'gi_up_on_v1', UP_CFG_KEY = 'gi_up_cfg_v1';
  let upEnabled = (() => { try { return lsGet(UP_ON_KEY) !== '0'; } catch (e) { return true; } })();
  // Podgląd ulepszania: wzory z dokumentacji i forum Margonem (system rzemiosła)
  function buildUpgradeView() {
    const cfg = Object.assign({ table: true, fee: true, ing: true, pos: 'tip', size: 12, shift: false }, readLS(UP_CFG_KEY, {}));
    const save = () => writeLS(UP_CFG_KEY, cfg);
    const MULT = [1, 1.1, 1.3, 1.6, 2];
    const FACT = { normal: 1, uni: 10, her: 100, leg: 1000 }, GOLDN = { normal: 1, uni: 10, her: 30, upgraded: 40, leg: 60 };
    const RARN = { normal: 'zwykły', uni: 'unikatowy', her: 'heroiczny', upgraded: 'ulepszony', leg: 'legendarny' };
    const CURN = { normal: 'okruchów przeciętności', uni: 'ekstraktu unikalności', her: 'pryzmatu heroicznej magii', upgraded: 'płomienia lepszej mocy', leg: 'esencji sakryfikacji' };
    const RARC = { normal: '#bdbdbd', uni: '#ffd54f', her: '#4fc3f7', upgraded: '#aed581', leg: '#ff8a65' };
    const fmt = n => Math.round(n).toLocaleString('pl-PL');
    const ce = n => Math.ceil(n - 1e-6);
    const big = n => fmt(n) + (n >= 1e6 ? ' <span style="color:#888">(' + (n / 1e6).toFixed(2).replace('.', ',') + ' mln)</span>' : '');
    const dec = n => (Math.round(n * 10) / 10).toLocaleString('pl-PL');
    const parse = d => {
      const s2 = String((d && d.stat) || ''), g = k => { const m = new RegExp('(?:^|;)' + k + '=([^;]*)').exec(s2); return m ? m[1] : null; };
      const lvl = Number(g('lvl')), cl = Number(d && d.cl), up = Number(g('enhancement_upgrade_lvl')) || 0;
      const rar = ({ unique: 'uni', heroic: 'her', legendary: 'leg', upgraded: 'upgraded' })[g('rarity')] || 'normal';
      return { lvl, cl, up, rar, name: String((d && d.name) || '') };
    };
    const upgradable = p => p.lvl >= 20 && p.cl >= 1 && p.cl <= 14;
    const GEM = { normal: '#bdbdbd', uni: '#ffd54f', her: '#4fc3f7', upgraded: '#aed581', leg: '#ff8a65' };
    const ESSRE = { normal: /okruchy? przeciętności/i, uni: /ekstrakt unikalności/i, her: /pryzmat heroicznej magii/i, upgraded: /płomień lepszej mocy/i, leg: /esencja sakryfikacji/i };
    const ICONS = readLS('gi_up_icons_v1', {});
    let lastLearn = 0;
    const learn = () => {
      if (Date.now() - lastLearn < 4000) return; lastLearn = Date.now();
      try {
        const it = W.Engine && W.Engine.items; if (!it) return; const src = it.items || it.allItems || it.itemsData || it.fetchedItems || safe(() => it.getAllItems && it.getAllItems(), null); if (!src) return;
        let ch = false; (Array.isArray(src) ? src : Object.values(src)).forEach(x => { const d = (x && x.d) ? x.d : x; if (!d || !d.name || !d.icon) return; const nm = String(d.name), cl = Number(d.cl); if (cl >= 1 && cl <= 14) return;
          Object.keys(ESSRE).forEach(r => { if (!ICONS[r] && ESSRE[r].test(nm)) { const u = itemUrls(String(d.icon))[0]; if (u) { ICONS[r] = { n: nm, u }; ch = true; } } }); });
        if (ch) writeLS('gi_up_icons_v1', ICONS);
      } catch (e) { /* */ }
    };
    const esc2 = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const DEF_ICO = { normal: 'ese_zwycz', uni: 'ese_unikat', her: 'ese_hero', upgraded: 'ese_ulep', leg: 'pyl-sakryfikacji' };
    const icoUrl = r => (cfg.iconUrls && cfg.iconUrls[r]) || (DEF_ICO[r] ? 'https://micc.garmory-cdn.cloud/obrazki/itemy/neu/' + DEF_ICO[r] + '.gif' : '');
    const essIco = r => icoUrl(r) ? '<img class="ei" alt="" title="' + esc2(CURN[r]) + '" src="' + esc2(icoUrl(r)) + '">' : ICONS[r] ? '<img class="ei" alt="" title="' + esc2(ICONS[r].n) + '" src="' + esc2(ICONS[r].u) + '">' : '<i class="eg" style="--c:' + GEM[r] + '"></i>';
    const essTxt = r => (ICONS[r] || (cfg.iconUrls && cfg.iconUrls[r])) ? ' <span class="nm">' + CURN[r] + '</span>' : ' <span class="nm">' + CURN[r] + '</span>';
    const COIN = '<i class="gc"></i>';
    function html(p, gold) {
      const L = p.lvl, base = p.rar === 'upgraded' ? 150 * L + 27000 : (180 + L) * FACT[p.rar];
      let cum = 0; const rows = MULT.map((m, i) => { const st = base * m; cum += st; return { k: i + 1, st: ce(st), cum: ce(cum) }; });
      const pips = [0, 1, 2, 3, 4].map(i => '<span class="' + (i < p.up ? 'on' : '') + '"></span>').join('');
      const gi = gold || COIN;
      let h = '<div class="uh"><span>Ulepszanie</span><span class="pp">' + pips + '<b>+' + p.up + '/5</b></span></div>';
      if (cfg.table) {
        h += '<table><tr class="th"><td>Poziom</td><td>Punkty ulepszenia</td><td>Razem</td></tr>';
        rows.forEach(r => { const done = r.k <= p.up; h += '<tr class="' + (done ? 'dn' : r.k === p.up + 1 ? 'nx' : '') + '"><td>' + (done ? '✓ ' : '') + '+' + r.k + '</td><td>' + fmt(r.st) + '</td><td>' + fmt(r.cum) + '</td></tr>'; });
        h += '</table>';
        if (p.up > 0 && p.up < 5) h += '<div class="nt">Do +5 brakuje ok. <b>' + fmt(ce(cum) - rows[p.up - 1].cum) + '</b> pkt</div>';
      }
      if (cfg.fee && p.up < 5) h += '<div class="sc">Koszt wejścia na +5</div><div class="ln"><span>Złoto</span><b class="gd">' + gi + big(ce((10 * L + 1300) * L * GOLDN[p.rar])) + '</b></div><div class="ln"><span>Esencja</span><b>' + essIco(p.rar) + fmt(ce((L / 10 + 10) * 3)) + essTxt(p.rar) + '</b></div>';
      if (cfg.ing) {
        h += '<div class="sc">Wartość przedmiotu</div>';
        if (p.up === 0) h += '<div class="ln"><span>Jako składnik</span><b class="bl">' + fmt(Math.floor(.1 * base)) + ' pkt</b></div><div class="ln"><span>Po rozbiciu</span><b>' + essIco(p.rar) + dec(L / 10 + 10) + essTxt(p.rar) + '</b></div>';
        else h += '<div class="nt">Ulepszony przedmiot nie daje bonusów dopasowania; punkty i esencję odzyskasz tylko częściowo (z +5).</div>';
      }
      return h;
    }
    const CSS = '.gi-upi,.gi-upt{box-sizing:border-box;text-align:left;font-weight:normal;line-height:1.6;color:#e6e6e6}'
      + '.gi-upi{margin:8px 0;padding:8px 4px 6px;border-top:1px solid rgba(255,255,255,.16);border-bottom:1px solid rgba(255,255,255,.16)}'
      + '.gi-upt{position:fixed;z-index:100002;pointer-events:none;background:rgba(8,8,8,.96);border:1px solid #8a6d1f;border-radius:4px;padding:8px 10px;font-family:Arial,sans-serif;box-shadow:0 2px 10px #000;width:320px}'
      + '.gi-upi .uh,.gi-upt .uh{display:flex;justify-content:space-between;align-items:center;color:#ffa726;font-weight:bold;font-size:1.1em;margin-bottom:4px}'
      + '.gi-upi .uh .pp,.gi-upt .uh .pp{display:flex;align-items:center;gap:3px;color:#fff}.gi-upi .uh .pp span,.gi-upt .uh .pp span{width:10px;height:10px;border-radius:50%;border:1px solid #999;background:#222}.gi-upi .uh .pp span.on,.gi-upt .uh .pp span.on{background:#ffa726;border-color:#ffd180}.gi-upi .uh .pp b,.gi-upt .uh .pp b{margin-left:5px}'
      + '.gi-upi table,.gi-upt table{color:#e6e6e6;width:100%;border-collapse:collapse;font-size:1em;margin:2px 0}.gi-upi td,.gi-upt td{padding:2px 5px;text-align:right;white-space:nowrap;color:inherit;font:inherit}.gi-upi td:first-child,.gi-upt td:first-child{text-align:left}'
      + '.gi-upi tr.th td,.gi-upt tr.th td{color:#999;font-size:.88em;border-bottom:1px solid rgba(255,255,255,.14)}.gi-upi tr.dn,.gi-upt tr.dn{color:#7bd88f}.gi-upi tr.nx,.gi-upt tr.nx{background:rgba(255,167,38,.18);color:#fff;font-weight:bold}'
      + '.gi-upi .sc,.gi-upt .sc{color:#ffa726;font-weight:bold;margin-top:6px}'
      + '.gi-upi .ln,.gi-upt .ln{display:flex;justify-content:space-between;align-items:center;gap:10px}.gi-upi .ln span,.gi-upt .ln span{color:#bbb}.gi-upi .ln b,.gi-upt .ln b{color:#fff;display:inline-flex;align-items:center;gap:4px}.gi-upi b.gd,.gi-upt b.gd{color:#ffd54f}.gi-upi b.bl,.gi-upt b.bl{color:#81d4fa}'
      + '.gi-upi .nt,.gi-upt .nt{color:#aaa;font-size:.9em;line-height:1.4}.gi-upi .nt b,.gi-upt .nt b{color:#fff}.gi-upi .nm{color:#999;font-weight:normal;font-size:.85em}'
      + '.gi-upi .ei,.gi-upt .ei{width:18px;height:18px;object-fit:contain;image-rendering:pixelated}.gi-upi .eg,.gi-upt .eg{display:inline-block;width:11px;height:11px;margin:0 3px;transform:rotate(45deg);background:linear-gradient(135deg,#fff,var(--c));border:1px solid var(--c)}'
      + '.gi-upi .gc,.gi-upt .gc{display:inline-block;width:13px;height:13px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff3a0,#f9a825);border:1px solid #b77a0a}.gi-upi .gci,.gi-upt .gci{display:inline-block;width:16px;height:16px;background:center/contain no-repeat}';
    document.head.append(el('style', { id: 'gi-upt-css', textContent: CSS }));
    if (!cfg.v4) { cfg.v4 = true; cfg.pos = 'in'; cfg.size = 15; save(); }
    let tip = null, cur = null, curP = null, timer = 0, iv = 0, mx = 0, my = 0, since = 0, lastT = null;
    const strip = () => document.querySelectorAll('.gi-upi:not(.gi-pcb)').forEach(n => n.remove());
    let mo = null, moN = null, curBox = null; const touched = new Map();
    const restore = () => { touched.forEach((v, n) => { try { n.style.pointerEvents = v.pe; n.style.marginTop = v.mt; } catch (e) { /* */ } }); touched.clear(); };
    const hide = () => { clearTimeout(timer); cancelAnimationFrame(iv); iv = 0; cur = null; curP = null; curBox = null; if (mo) { mo.disconnect(); mo = null; moN = null; } if (tip) { tip.remove(); tip = null; } strip(); restore(); };
    const nearTip = () => { let best = null, bd = 1e9; const nm = curP && curP.name ? curP.name.toLowerCase() : ''; findGameTips().forEach(q => { const dx = Math.max(q.l - mx, 0, mx - q.r), dy = Math.max(q.t - my, 0, my - q.b); let d = dx + dy; if (d > 160 || !nm || !(q.n.textContent || '').toLowerCase().includes(nm)) return; if (d < bd) { bd = d; best = q; } }); return best; };
    const fit = n => giRaf(() => { const r = n.getBoundingClientRect(), over = r.bottom - (innerHeight - 4); if (over > 0) { const mt = parseFloat(getComputedStyle(n).marginTop) || 0; n.style.marginTop = (mt - over) + 'px'; } });
    const contentRoot = n => { let c = n, g = 0; while (c.children.length === 1 && g++ < 8) c = c.firstElementChild; return c.children.length >= 2 ? c : n; };
    const goldOf = n => {
      try {
        const leaf = [...n.querySelectorAll('*')].find(x => !x.closest('.gi-upi') && !x.children.length && /Wartość/i.test(x.textContent));
        const sec = leaf && (leaf.closest('div,p,li') || leaf.parentElement); if (!sec) return '';
        const c = sec.querySelector('img,[class*="gold" i],[class*="coin" i],[class*="money" i],[class*="price" i]') || (sec.parentElement && sec.parentElement.querySelector('img[src*="gold" i],[class*="gold" i]'));
        if (!c) return '';
        const u = c.tagName === 'IMG' ? c.src : (bgUrlOf(c) || bgUrlOf(c, '::before') || bgUrlOf(c, '::after')); return u ? '<i class="gci" style="background-image:url(&quot;' + esc2(u) + '&quot;)"></i>' : '';
      } catch (e) { return ''; }
    };
    const placeBox = (n, box) => {
      const root = contentRoot(n); let ref = null;
      for (const ch of root.children) { if (ch.classList.contains('gi-upi')) continue; const t = ch.textContent || ''; if (/Wartość/i.test(t) && t.length < 160) { ref = ch; break; } }
      if (ref) root.insertBefore(box, ref); else root.append(box);
    };
    const inject = () => {
      const g = nearTip(); if (!g) return false; const n = g.n, sig = idOf(cur) + '|' + curP.up + '|' + curP.lvl + '|' + cfg.size + '|' + Object.keys(ICONS).length;
      let box = n.querySelector('.gi-upi:not(.gi-pcb)'); if (box && box.dataset.s === sig) { curBox = box; return true; } if (box) box.remove();
      document.querySelectorAll('.gi-upi:not(.gi-pcb)').forEach(x => { if (!n.contains(x)) x.remove(); });
      box = el('div', { className: 'gi-upi' }); box.dataset.s = sig; box.style.fontSize = cfg.size + 'px'; box.innerHTML = html(curP, goldOf(n));
      if (!touched.has(n)) touched.set(n, { pe: n.style.pointerEvents, mt: n.style.marginTop }); n.style.pointerEvents = 'none'; placeBox(n, box); curBox = box;
      if (moN !== n) { if (mo) mo.disconnect(); moN = n; mo = new MutationObserver(() => { if (cur && curBox && !n.contains(curBox)) placeBox(n, curBox); }); mo.observe(n, { childList: true, subtree: true }); }
      fit(n); return true;
    };
    const place = () => {
      if (!tip) return; const w = tip.offsetWidth, h = tip.offsetHeight, VW = innerWidth, VH = innerHeight; let x = mx + 18, y = my + 18;
      if (x + w > VW - 4) x = mx - w - 14; if (y + h > VH - 4) y = VH - h - 4; tip.style.left = Math.max(2, x) + 'px'; tip.style.top = Math.max(2, y) + 'px';
    };
    const showFloat = () => { if (!tip) { tip = el('div', { className: 'gi-upt' }); document.body.append(tip); } tip.style.fontSize = cfg.size + 'px'; tip.innerHTML = html(curP, ''); place(); };
    const tick = () => {
      if (!cur || !curP) return;
      if (!cur.isConnected || (lastT && !cur.contains(lastT))) return hide();
      learn(); inject();
    };
    const loop = () => { if (!cur) return; try { tick(); } catch (e) { /* */ } iv = giRaf(loop); };
    const sample = { lvl: 100, cl: 1, up: 2, rar: 'leg' };
    document.addEventListener('mouseover', ev => {
      if (!upEnabled) return;
      const n = itemNodeOf(ev.target);
      if (!n || n === cur || n.closest(GI_OWN) || n.closest('[class*="tip" i],[class*="tooltip" i],' + NOT_ITEM)) return;
      mx = ev.clientX; my = ev.clientY; clearTimeout(timer);
      if (cfg.shift && !ev.shiftKey) return;
      timer = setTimeout(() => {
        try { const id = idOf(n), d = id && itemData(id); if (!d) return hide(); const p = parse(d); if (!upgradable(p)) return hide(); strip(); cur = n; curP = p; since = Date.now(); cancelAnimationFrame(iv); iv = giRaf(loop); } catch (e) { /* */ }
      }, 60);
    }, true);
    document.addEventListener('mousemove', ev => { mx = ev.clientX; my = ev.clientY; lastT = ev.target; }, true);
    document.addEventListener('mouseout', ev => { if (cur && !(cur.contains(ev.relatedTarget))) hide(); else if (!cur) clearTimeout(timer); }, true);
    window.addEventListener('keyup', ev => { if (ev.key === 'Shift' && cfg.shift) hide(); }, true);
    const mkC = (key, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[key] })); c.addEventListener('change', () => { cfg[key] = c.checked; save(); }); return el('label', { style: 'display:block;margin:3px 0' }, c, ' ' + label); };
    const posSel = isolate(el('select', {})); 
    const sz = isolate(el('input', { type: 'range', min: 11, max: 20, step: 1, value: cfg.size })); sz.addEventListener('input', () => { cfg.size = Number(sz.value); save(); if (tip) { tip.style.fontSize = cfg.size + 'px'; place(); } });
    const root = el('div');
    root.test = () => { mx = innerWidth / 2 - 120; my = innerHeight / 4; cur = null; curP = sample; showFloat(); setTimeout(() => { if (!cur) { curP = null; if (tip) { tip.remove(); tip = null; } } }, 7000); };
    const diagOut = isolate(el('textarea', { readOnly: true, style: 'display:none;width:100%;height:150px;box-sizing:border-box;font-size:10px;margin-top:6px' }));
    const runDiag = () => {
      const sg = e => e ? (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '')) : 'null';
      const L = ['Dodatki ' + safe(() => GM_info.script.version, '?'), 'Okno: ' + innerWidth + 'x' + innerHeight];
      const cand = [...document.querySelectorAll('body *')].filter(e => /mini.?map|mmap|radar/i.test((e.id || '') + ' ' + (typeof e.className === 'string' ? e.className : '')) && !e.closest('.gi-float,#gi-panel')).slice(0, 12);
      L.push('Elementy minimapy: ' + cand.length);
      cand.forEach(e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); const top = (r.width > 2 && r.height > 2) ? document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))) : null; L.push('- ' + sg(e) + ' disp=' + c.display + ' vis=' + c.visibility + ' op=' + c.opacity + ' z=' + c.zIndex + ' pos=' + c.position + ' rect=' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + (e.tagName === 'CANVAS' ? ' canvas=' + e.width + 'x' + e.height : '') + ' nadNim=' + sg(top)); });
      L.push('Nasze elementy: ' + [...document.querySelectorAll('[id^="gi-"],.gi-gtf,.gi-float')].filter(e => getComputedStyle(e).display !== 'none').map(sg).slice(0, 25).join(' | '));
      L.push('Błędy JS: ' + (GI_ERRS.length ? '\n  ' + GI_ERRS.join('\n  ') : 'brak'));
      diagOut.value = L.join('\n'); diagOut.style.display = 'block'; diagOut.select();
    };
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' },
      el('button', { textContent: '▶ Pokaż przykład', style: 'margin-bottom:8px', onclick: () => root.test() }), el('button', { textContent: '🔍 Diagnoza minimapy', style: 'margin:0 0 8px 6px', onclick: runDiag }), diagOut,
      el('div', { style: 'color:#aaa;margin-bottom:6px' }, 'Najedź myszką na ekwipunek (broń, zbroja, biżuteria od 20 lvl), a pod/obok opisu pokaże się koszt ulepszeń.'),
      mkC('table', 'Tabela punktów na +1…+5 i poziomy statystyk'), mkC('fee', 'Opłata za +5 (złoto i esencja)'), mkC('ing', 'Wartość przedmiotu jako składnik / po rozbiciu'), mkC('shift', 'Pokazuj tylko z wciśniętym Shift'),
      el('div', { style: 'margin-top:6px' }, 'Rozmiar tekstu: ', sz),
      el('details', { style: 'margin-top:8px' }, el('summary', { textContent: 'Własne grafiki esencji (adresy obrazków)' }), el('div', { style: 'color:#888;font-size:11px;margin:4px 0' }, 'Dodatek sam uczy się grafik z przedmiotów widzianych w grze (sklep, plecak). Możesz też wkleić adres obrazka (PPM na ikonie w sklepie → skopiuj adres obrazu).'), ...[['normal', 'Okruchy przeciętności'], ['uni', 'Ekstrakt unikalności'], ['her', 'Pryzmat heroicznej magii'], ['upgraded', 'Płomień lepszej mocy'], ['leg', 'Esencja sakryfikacji']].map(([r, nm]) => { const inp = isolate(el('input', { type: 'text', placeholder: 'https://…', value: (cfg.iconUrls && cfg.iconUrls[r]) || '', style: 'width:100%;box-sizing:border-box' })); inp.addEventListener('change', () => { cfg.iconUrls = Object.assign({}, cfg.iconUrls); if (inp.value.trim()) cfg.iconUrls[r] = inp.value.trim(); else delete cfg.iconUrls[r]; save(); }); return el('div', { style: 'margin:3px 0' }, el('div', { textContent: nm, style: 'font-size:11px' }), inp); })),
      el('div', { style: 'color:#888;margin-top:8px;font-size:11px' }, 'Wzory: dokumentacja i forum Margonem (system ulepszania). Wartości „Razem” i „Do +5” liczone od +0 / od progu. Esencja po rozbiciu liczona dla przedmiotu nieulepszonego.'));
    return root;
  }
  function buildLegendView() {
    const cfg = Object.assign({ fireworks: true, sparks: true, confetti: false, coins: false, stars: false, embers: false, snow: false, lightning: false, pal: 'gold', rays: true, shock: true, flash: true, banner: true, random: false, sound: true, chests: false, snd: 'fanfare', vol: 0.5, dur: 5 }, readLS(LG_CFG_KEY, {}));
    const save = () => writeLS(LG_CFG_KEY, cfg);
    const loadT = Date.now();
    let cv = null, raf = 0;
    function ensureCanvas() {
      if (cv) return cv;
      cv = el('canvas', { id: 'gi-lg-cv', style: 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99996;pointer-events:none' });
      cv.width = innerWidth; cv.height = innerHeight; document.body.append(cv); return cv;
    }
    const CONF = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ffffff', '#ff9100'];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const star = (ctx, x, y, r, rot) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); };
    function run(o) {
      const pal = LG_PALS[cfg.pal] || LG_PALS.gold, COLS = pal.cols, CONFC = pal.conf || (cfg.pal === 'gold' ? CONF : pal.cols);
      const c = ensureCanvas(); c.width = innerWidth; c.height = innerHeight; const ctx = c.getContext('2d');
      const bolts = []; let nextBolt = 0;
      const W = c.width, H = c.height, cx = W / 2, cy = H * .22;
      const P = []; const t0 = performance.now(); let last = t0, nextBurst = 0;
      const endT = t0 + cfg.dur * 1000, dur = cfg.dur * 1000;
      const burst = (x, y) => { const col = COLS[Math.floor(Math.random() * COLS.length)], n = 40; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .2, v = rnd(90, 250); P.push({ k: 'd', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(1, 1.8), col, g: 160, r: rnd(1.8, 3.4) }); } };
      const shocks = o.shock ? [0, 350, 700].map(d => ({ d })) : [];
      const FX = []; const kF = now => Math.max(0, Math.min(1, (now - t0) / 350, (endT - now) / 500));
      const ln = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      let nextExp = 0;
      if (o.lasers) {
        const bs = [0, .2, .4, .6, .8, 1].map((f, i) => ({ x: W * f, ph: rnd(0, 6), sp: rnd(.8, 1.9), base: -Math.PI / 2 + (f - .5) * -.9, col: COLS[i % COLS.length] }));
        FX.push(now => { if (now > endT) return false; const k = kF(now), t = (now - t0) / 1000; ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; bs.forEach(b => { const an = b.base + Math.sin(t * b.sp + b.ph) * .8, ex = b.x + Math.cos(an) * H * 2, ey = H + Math.sin(an) * H * 2; ctx.strokeStyle = b.col; ctx.lineWidth = 14; ctx.globalAlpha = k * .2; ln(b.x, H, ex, ey); ctx.lineWidth = 5; ctx.globalAlpha = k * .65; ln(b.x, H, ex, ey); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.globalAlpha = k; ln(b.x, H, ex, ey); }); return true; });
      }
      if (o.knights) {
        const n = Math.max(4, Math.round(W / 240)), sc = Math.max(.9, Math.min(1.5, H / 620));
        const knight = (x, y, fl, ph, t) => {
          ctx.save(); ctx.translate(x, y); ctx.scale(fl * sc, sc); const sw = Math.sin(ph);
          ctx.fillStyle = '#3d4650'; ctx.fillRect(-10, -32, 9, 32 + sw * 4); ctx.fillRect(1, -32, 9, 32 - sw * 4);
          ctx.fillStyle = '#9aa7b4'; ctx.fillRect(-15, -72, 30, 42); ctx.fillStyle = pal.b; ctx.fillRect(-15, -54, 30, 7);
          ctx.save(); ctx.translate(13, -62); ctx.rotate(-.45 + Math.sin(t * 5 + ph) * .3); ctx.shadowColor = pal.b; ctx.shadowBlur = 14; ctx.fillStyle = '#eef3f8'; ctx.fillRect(-2.5, -58, 5, 58); ctx.fillStyle = pal.b; ctx.fillRect(-10, -3, 20, 5); ctx.restore();
          ctx.fillStyle = pal.b; ctx.beginPath(); ctx.moveTo(-36, -74); ctx.lineTo(-13, -74); ctx.lineTo(-13, -46); ctx.quadraticCurveTo(-24, -30, -36, -46); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fff'; star(ctx, -24.5, -56, 7, 0);
          ctx.fillStyle = '#b8c4d0'; ctx.beginPath(); ctx.arc(0, -83, 14, Math.PI, 0); ctx.fill(); ctx.fillRect(-14, -83, 28, 15); ctx.fillStyle = '#1a1f24'; ctx.fillRect(-10, -80, 20, 3);
          ctx.fillStyle = COLS[0]; ctx.beginPath(); ctx.ellipse(Math.sin(t * 4 + ph) * 3, -100, 5, 11, 0, 0, 6.283); ctx.fill(); ctx.restore();
        };
        let nsp = 0;
        FX.push(now => { if (now > endT) return false; const k = kF(now), t = (now - t0) / 1000, e = 1 - Math.pow(1 - Math.min(1, t / .8), 3); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k;
          for (let i = 0; i < n; i++) { const x = (i + .5) * W / n, fl = x < cx ? 1 : -1; knight(x, H - 14 + (1 - e) * 190, fl, i * 1.3 + t * 6, t); }
          if (now > nsp && e > .9) { nsp = now + 220; const i = Math.floor(Math.random() * n), x = (i + .5) * W / n, fl = x < cx ? 1 : -1; for (let j = 0; j < 7; j++) P.push({ k: 'd', x: x + fl * 38 * sc, y: H - 100 * sc, vx: rnd(-90, 90), vy: -rnd(40, 170), life: 0, max: rnd(.4, .8), g: 220, r: rnd(1.5, 3), col: COLS[j % COLS.length] }); }
          return true; });
      }
      if (o.casino) {
        const SY = ['7', '🍒', '🍋', '🔔', '💎', '⭐', 'BAR'], stops = [900, 1450, 2000]; let done = false;
        FX.push(now => { if (now > endT) return false; const el = now - t0, t = el / 1000, k = kF(now), w = 360, h = 150, x0 = cx - w / 2, y0 = H * .45 - h / 2;
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k; const sc = .6 + .4 * Math.min(1, el / 300); ctx.translate(cx, y0 + h / 2); ctx.scale(sc, sc); ctx.translate(-cx, -(y0 + h / 2));
          ctx.fillStyle = '#2a0a0a'; ctx.strokeStyle = pal.b; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 16); ctx.fill(); ctx.stroke();
          const nb = 26; for (let i = 0; i < nb; i++) { const f = i / nb * 2 * (w + h), px = f < w ? x0 + f : f < w + h ? x0 + w : f < 2 * w + h ? x0 + w - (f - w - h) : x0, py = f < w ? y0 : f < w + h ? y0 + f - w : f < 2 * w + h ? y0 + h : y0 + h - (f - 2 * w - h); ctx.fillStyle = (i + Math.floor(t * 6)) % 2 ? '#fff6b0' : pal.b; ctx.globalAlpha = k * ((i + Math.floor(t * 6)) % 2 ? 1 : .4); ctx.beginPath(); ctx.arc(px, py, 4.5, 0, 6.283); ctx.fill(); }
          ctx.globalAlpha = k;
          for (let r = 0; r < 3; r++) { const rx = x0 + 22 + r * 108, ry = y0 + 28, rw = 96, rh = 94, st = el > stops[r]; ctx.save(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, 8); ctx.fill(); ctx.clip();
            const sym = st ? '7' : SY[Math.floor(t * 18 + r * 2) % SY.length], off = st ? -Math.max(0, 1 - (el - stops[r]) / 220) * 16 : ((t * 18) % 1 - .5) * 34;
            ctx.font = 'bold 66px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = sym === '7' ? '#d50000' : '#222'; ctx.fillText(sym, rx + rw / 2, ry + rh / 2 + off); ctx.restore(); }
          if (el > stops[2]) { if (!done) { done = true; for (let i = 0; i < 46; i++) P.push({ k: 'o', x: cx + rnd(-120, 120), y: y0 + h / 2, vx: rnd(-260, 260), vy: -rnd(250, 620), life: 0, max: 4, g: 800, r: rnd(9, 14), sp: rnd(3, 7), ph: rnd(0, 6) }); }
            const pu = 1 + .08 * Math.sin(t * 10); ctx.save(); ctx.translate(cx, y0 + h + 34); ctx.scale(pu, pu); ctx.font = 'bold 34px Impact, Arial Black, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = '#3a0a0a'; ctx.strokeText('JACKPOT!', 0, 0); ctx.fillStyle = Math.floor(t * 8) % 2 ? '#fff176' : pal.b; ctx.fillText('JACKPOT!', 0, 0); ctx.restore(); }
          return true; });
      }
      if (o.vortex) {
        const vp = Array.from({ length: 150 }, () => ({ a: rnd(0, 6.283), o: Math.random(), v: rnd(.25, .6), c: COLS[Math.floor(Math.random() * COLS.length)], s: rnd(1.2, 3.2) }));
        FX.push(now => { if (now > endT) return false; const k = kF(now), t = (now - t0) / 1000, R = Math.min(W, H) * .42, vx = cx, vy = H * .5; ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(vx, vy, 0, vx, vy, R * .6); g.addColorStop(0, 'rgba(' + pal.fl[0] + ',' + (.6 * k) + ')'); g.addColorStop(1, 'rgba(' + pal.fl[1] + ',0)'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(vx, vy, R * .6, 0, 6.283); ctx.fill();
          vp.forEach(q => { const f = (t * q.v + q.o) % 1, rad = R * (1 - f), ang = q.a + f * 7 + t * .8; ctx.globalAlpha = k * Math.min(1, f * 4) * (1 - f * .3); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(vx + Math.cos(ang) * rad, vy + Math.sin(ang) * rad * .55, q.s * (1.4 - f * .8), 0, 6.283); ctx.fill(); });
          ctx.strokeStyle = 'rgba(' + pal.ray + ',.8)'; ctx.lineWidth = 3; for (let r = 0; r < 3; r++) { const rr = R * ((t * .5 + r / 3) % 1); ctx.globalAlpha = k * (1 - rr / R); ctx.beginPath(); ctx.ellipse(vx, vy, rr, rr * .55, 0, 0, 6.283); ctx.stroke(); } return true; });
      }
      if (o.aurora) FX.push(now => { if (now > endT) return false; const k = kF(now), t = (now - t0) / 1000; ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) { const base = H * (.1 + i * .07), th = H * .22, g = ctx.createLinearGradient(0, base - 30, 0, base + th); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.35, COLS[i % COLS.length]); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.globalAlpha = k * .33;
          const yf = x => base + Math.sin(x * .004 + t * .7 + i * 1.7) * 46 + Math.sin(x * .011 - t * 1.1 + i) * 18; ctx.beginPath(); for (let x = 0; x <= W; x += 14) x ? ctx.lineTo(x, yf(x)) : ctx.moveTo(x, yf(x)); for (let x = W; x >= 0; x -= 14) ctx.lineTo(x, yf(x) + th * (.7 + .3 * Math.sin(x * .006 + t + i))); ctx.closePath(); ctx.fill(); } return true; });
      if (o.matrix) {
        const cw = 20, nc = Math.ceil(W / cw), CH = '01アイウエオカキクケコサシスセソ', mc = Array.from({ length: nc }, () => ({ y: rnd(-H, 0), v: rnd(180, 420), l: Math.floor(rnd(8, 20)) })); let pm = t0;
        FX.push(now => { if (now > endT) return false; const k = kF(now), t = (now - t0) / 1000, d = Math.min(.05, (now - pm) / 1000); pm = now; ctx.globalCompositeOperation = 'source-over'; ctx.font = '16px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          mc.forEach((c, i) => { c.y += c.v * d; if (c.y - c.l * 18 > H) { c.y = rnd(-200, 0); c.v = rnd(180, 420); } for (let j = 0; j < c.l; j++) { const y = c.y - j * 18; if (y < -18 || y > H) continue; ctx.globalAlpha = k * (1 - j / c.l) * .9; ctx.fillStyle = j ? COLS[0] : '#fff'; ctx.fillText(CH[(i * 7 + j * 13 + Math.floor(t * (j ? 3 : 9))) % CH.length], i * cw + cw / 2, y); } }); return true; });
      }
      if (o.chest) {
        let opened = false;
        FX.push(now => { if (now > endT) return false; const el = (now - t0) / 1000, k = kF(now), bx = cx, by = H * .62; let y = by, sh = 0;
          if (el < .5) { const p = el / .5; y = by - (1 - p * p) * (by + 120); } else if (el < .8) y = by - Math.sin((el - .5) / .3 * Math.PI) * 22; else if (el < 1.3) sh = Math.sin(el * 70) * 4;
          const op = el > 1.3 ? Math.min(1.9, (el - 1.3) * 4.5) : 0;
          if (!opened && el > 1.3) { opened = true; for (let i = 0; i < 16; i++) P.push({ k: 'o', x: bx, y: by - 90, vx: rnd(-260, 260), vy: -rnd(350, 800), life: 0, max: 4, g: 800, r: rnd(9, 14), sp: rnd(3, 7), ph: rnd(0, 6) }); for (let i = 0; i < 8; i++) P.push({ k: 's', x: bx, y: by - 90, vx: rnd(-200, 200), vy: -rnd(250, 600), life: 0, max: rnd(1.2, 2.4), g: 300, r: rnd(7, 14), rot: 0, vr: rnd(-4, 4), ph: rnd(0, 6) }); }
          ctx.save(); ctx.translate(bx + sh, y);
          if (op > 0) { ctx.globalCompositeOperation = 'lighter'; const bg = ctx.createLinearGradient(0, -80, 0, -H); bg.addColorStop(0, 'rgba(' + pal.ray + ',.75)'); bg.addColorStop(1, 'rgba(' + pal.ray + ',0)'); ctx.fillStyle = bg; ctx.globalAlpha = k * Math.min(1, op / 1.9) * (.75 + .25 * Math.sin(el * 9)); ctx.beginPath(); ctx.moveTo(-70, -80); ctx.lineTo(70, -80); ctx.lineTo(W * .35, -H); ctx.lineTo(-W * .35, -H); ctx.closePath(); ctx.fill();
            const rg = ctx.createRadialGradient(0, -80, 0, 0, -80, 130); rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(1, 'rgba(' + pal.ray + ',0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, -80, 130, 0, 6.283); ctx.fill(); }
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k; ctx.strokeStyle = '#2b1406'; ctx.lineWidth = 4; ctx.fillStyle = '#6d3b14'; ctx.beginPath(); ctx.roundRect(-75, -80, 150, 80, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = pal.b; ctx.fillRect(-55, -80, 14, 80); ctx.fillRect(41, -80, 14, 80); ctx.fillRect(-75, -46, 150, 8);
          if (op > 0) { ctx.fillStyle = '#fff3c4'; ctx.fillRect(-72, -84, 144, 8); }
          ctx.save(); ctx.translate(-75, -80); ctx.rotate(-op); ctx.fillStyle = '#7d4719'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -28); ctx.quadraticCurveTo(75, -78, 150, -28); ctx.lineTo(150, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = pal.b; ctx.fillRect(20, -40, 14, 40); ctx.fillRect(116, -40, 14, 40); ctx.restore();
          if (!op) { ctx.fillStyle = pal.h[0]; ctx.fillRect(-9, -92, 18, 22); ctx.strokeRect(-9, -92, 18, 22); }
          ctx.restore(); return true; });
      }
      if (o.slash) {
        let ns = t0 + 500;
        FX.push(now => { if (now > endT) return false; if (now > ns && now < endT - 400) { ns = now + rnd(350, 700);
            const a = rnd(0, Math.PI), len = Math.hypot(W, H) * .7, sx = W * rnd(.3, .7) - Math.cos(a) * len / 2, sy = H * rnd(.3, .6) - Math.sin(a) * len / 2, ex = sx + Math.cos(a) * len, ey = sy + Math.sin(a) * len, st = now;
            for (let j = 0; j < 14; j++) { const f = Math.random(); P.push({ k: 'd', x: sx + (ex - sx) * f, y: sy + (ey - sy) * f, vx: rnd(-90, 90), vy: rnd(-90, 90), life: 0, max: rnd(.3, .7), g: 100, r: rnd(1.5, 3), col: COLS[j % COLS.length] }); }
            FX.push(n2 => { const tt = (n2 - st) / 1000; if (tt > .5) return false; const g = Math.min(1, tt / .1), f = tt < .1 ? 1 : 1 - (tt - .1) / .4, tl = Math.max(0, Math.min(1, (tt - .08) * 2.5)); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(' + pal.ray + ',1)'; ctx.shadowBlur = 24; ctx.globalAlpha = 1;
              const hx = sx + (ex - sx) * g, hy = sy + (ey - sy) * g, tx = sx + (ex - sx) * tl, ty = sy + (ey - sy) * tl; ctx.strokeStyle = 'rgba(' + pal.ray + ',' + f + ')'; ctx.lineWidth = 18 * f + 2; ln(tx, ty, hx, hy); ctx.strokeStyle = 'rgba(255,255,255,' + f + ')'; ctx.lineWidth = 5 * f + 1; ln(tx, ty, hx, hy); return true; }); }
          return true; });
      }
      if (o.frame) FX.push(now => { if (now > endT) return false; const k = kF(now), t = (now - t0) / 1000; ctx.globalCompositeOperation = 'lighter'; const m = Math.min(W, H), g = ctx.createRadialGradient(cx, H / 2, m * .3, cx, H / 2, Math.max(W, H) * .72); g.addColorStop(0, 'rgba(' + pal.ray + ',0)'); g.addColorStop(1, 'rgba(' + pal.ray + ',.6)'); ctx.globalAlpha = k * (.55 + .45 * Math.sin(t * 6)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); return true; });
      if (o.crown) {
        let landed = false;
        FX.push(now => { if (now > endT) return false; const el = (now - t0) / 1000, k = kF(now), ty = H * .62; let y; if (el < .6) { const p = el / .6; y = -140 + (ty + 140) * p * p; } else { const b = el - .6; y = ty - Math.abs(Math.sin(b * 7)) * Math.max(0, 1 - b * 1.6) * 50; }
          if (!landed && el >= .6) { landed = true; for (let i = 0; i < 14; i++) P.push({ k: 's', x: cx + rnd(-110, 110), y: ty - 70, vx: rnd(-160, 160), vy: -rnd(60, 300), life: 0, max: rnd(1, 2), g: 260, r: rnd(6, 13), rot: 0, vr: rnd(-4, 4), ph: rnd(0, 6) }); }
          ctx.save(); ctx.translate(cx, y); ctx.scale(1.35, 1.35); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k; ctx.shadowColor = pal.b; ctx.shadowBlur = 30 * (.6 + .4 * Math.sin(el * 6));
          const g = ctx.createLinearGradient(0, -90, 0, 0); g.addColorStop(0, pal.h[0]); g.addColorStop(.5, pal.h[1]); g.addColorStop(1, pal.h[2]); ctx.fillStyle = g; ctx.strokeStyle = '#3a2605'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(-92, -64); ctx.lineTo(-69, -30); ctx.lineTo(-46, -74); ctx.lineTo(-23, -38); ctx.lineTo(0, -90); ctx.lineTo(23, -38); ctx.lineTo(46, -74); ctx.lineTo(69, -30); ctx.lineTo(92, -64); ctx.lineTo(80, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0; ctx.fillStyle = pal.b; ctx.fillRect(-80, -14, 160, 16); ctx.strokeRect(-80, -14, 160, 16);
          [[-92, -64], [-46, -74], [0, -90], [46, -74], [92, -64]].forEach((q, i) => { ctx.fillStyle = COLS[i % COLS.length]; ctx.beginPath(); ctx.arc(q[0], q[1], 6, 0, 6.283); ctx.fill(); ctx.stroke(); }); ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(0, -6, 8, 0, 6.283); ctx.fill(); ctx.stroke();
          ctx.restore(); return true; });
      }
      cancelAnimationFrame(raf);
      const loop = now => {
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        const el0 = now - t0, live = now < endT;
        ctx.clearRect(0, 0, W, H);
        if (o.flash) { const f = Math.max(0, 1 - el0 / 700); if (f > 0) { const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(W, H) * .75); g.addColorStop(0, 'rgba(' + pal.fl[0] + ',' + (.55 * f) + ')'); g.addColorStop(1, 'rgba(' + pal.fl[1] + ',' + (.25 * f) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } }
        ctx.globalCompositeOperation = 'lighter';
        if (o.rays) {
          const fade = Math.min(1, el0 / 400) * Math.max(0, Math.min(1, (dur - el0) / 700));
          if (fade > 0) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(el0 / 3500); const R = Math.max(W, H); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, w = .09; const g = ctx.createLinearGradient(0, 0, Math.cos(a) * R, Math.sin(a) * R); g.addColorStop(0, 'rgba(' + pal.ray + ',' + (.34 * fade) + ')'); g.addColorStop(1, 'rgba(' + pal.ray + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); ctx.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); ctx.closePath(); ctx.fill(); } ctx.restore(); }
        }
        shocks.forEach(sk => { const t = (el0 - sk.d) / 1100; if (t < 0 || t > 1) return; ctx.strokeStyle = 'rgba(' + pal.ray + ',' + (.85 * (1 - t)) + ')'; ctx.lineWidth = 7 * (1 - t) + 1; ctx.beginPath(); ctx.arc(cx, cy, 30 + t * Math.max(W, H) * .6, 0, 6.283); ctx.stroke(); });
        if (live) {
          if (o.fireworks && now >= nextBurst) { burst(W * rnd(.12, .88), H * rnd(.1, .5)); nextBurst = now + rnd(330, 700); }
          if (o.sparks) for (let i = 0; i < 2; i++) if (Math.random() < .5) P.push({ k: 'p', x: rnd(0, W), y: -10, vx: rnd(-15, 15), vy: rnd(60, 180), life: 0, max: rnd(3, 5), col: COLS[Math.floor(Math.random() * COLS.length)], g: 20, r: rnd(1.5, 3.3), tw: rnd(0, 6) });
          if (o.confetti) for (let i = 0; i < 3; i++) P.push({ k: 'c', x: rnd(0, W), y: -12, vx: rnd(-40, 40), vy: rnd(90, 220), life: 0, max: rnd(3.5, 5.5), col: CONFC[Math.floor(Math.random() * CONFC.length)], g: 25, w: rnd(5, 10), h: rnd(3, 6), rot: rnd(0, 6), vr: rnd(-6, 6), sw: rnd(0, 6) });
          if (o.coins && Math.random() < .35) P.push({ k: 'o', x: rnd(0, W), y: -20, vx: rnd(-20, 20), vy: rnd(120, 240), life: 0, max: 6, g: 120, r: rnd(9, 15), sp: rnd(3, 7), ph: rnd(0, 6) });
          if (o.embers && Math.random() < .55) P.push({ k: 'e', x: rnd(0, W), y: H + 8, vx: rnd(-20, 20), vy: -rnd(60, 220), life: 0, max: rnd(1.6, 3.2), g: -10, r: rnd(1.4, 3.4), ph: rnd(0, 6), col: COLS[Math.floor(Math.random() * COLS.length)] });
          if (o.snow) for (let i = 0; i < 2; i++) if (Math.random() < .6) P.push({ k: 'n', x: rnd(0, W), y: -8, vx: rnd(-12, 12), vy: rnd(40, 110), life: 0, max: rnd(5, 8), g: 0, r: rnd(1.6, 4.2), ph: rnd(0, 6), col: Math.random() < .5 ? '#ffffff' : COLS[Math.floor(Math.random() * COLS.length)] });
          if (o.balloons && Math.random() < .06) P.push({ k: 'b', x: rnd(30, W - 30), y: H + 70, vx: 0, vy: -rnd(70, 150), life: 0, max: 14, g: 0, r: rnd(20, 32), col: CONFC[Math.floor(Math.random() * CONFC.length)], ph: rnd(0, 6) });
          if (o.fireflies && Math.random() < .5) P.push({ k: 'f', x: rnd(0, W), y: rnd(H * .3, H), vx: rnd(-15, 15), vy: rnd(-25, 5), life: 0, max: rnd(2.5, 5), g: 0, r: rnd(2, 4), ph: rnd(0, 6) });
          if (o.fountain && Math.random() < .7) P.push({ k: 'o', x: [W * .2, W * .5, W * .8][Math.floor(Math.random() * 3)] + rnd(-20, 20), y: H + 10, vx: rnd(-180, 180), vy: -rnd(650, 1000), life: 0, max: 4, g: 900, r: rnd(9, 14), sp: rnd(3, 7), ph: rnd(0, 6) });
          if (o.suits && Math.random() < .28) P.push({ k: 'u', x: rnd(0, W), y: -30, vx: rnd(-25, 25), vy: rnd(100, 200), life: 0, max: 8, g: 10, r: rnd(20, 36), ch: '♠♥♦♣'[Math.floor(Math.random() * 4)], rot: rnd(0, 6), vr: rnd(-3, 3) });
          if (o.explosions && now >= nextExp) { nextExp = now + rnd(350, 800); const x = W * rnd(.1, .9), y = H * rnd(.15, .75), R = rnd(90, 190), st = now; for (let i = 0; i < 26; i++) { const a = rnd(0, 6.283), v = rnd(80, 320); P.push({ k: 'd', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0, max: rnd(.7, 1.5), g: 260, r: rnd(1.5, 3.6), col: COLS[Math.floor(Math.random() * COLS.length)] }); }
            FX.push(n2 => { const tt = (n2 - st) / 1000; if (tt > .85) return false; const a = 1 - tt / .85, r = R * (1 - Math.pow(a, 3)) + 2; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(.3, 'rgba(' + pal.fl[0] + ',' + a * .9 + ')'); g.addColorStop(.7, 'rgba(' + pal.fl[1] + ',' + a * .5 + ')'); g.addColorStop(1, 'rgba(' + pal.fl[1] + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(' + pal.ray + ',' + a * .8 + ')'; ctx.lineWidth = 4 * a + 1; ctx.beginPath(); ctx.arc(x, y, r * 1.15, 0, 6.283); ctx.stroke(); return true; }); }
          if (o.meteors && Math.random() < .09) { let mx = rnd(W * .25, W * 1.1), my = rnd(-40, H * .35); const v = rnd(800, 1200), len = rnd(130, 280), mvx = -v * .82, mvy = v * .57, born = now; let pv = now;
            FX.push(n2 => { const d2 = Math.min(.05, (n2 - pv) / 1000); pv = n2; mx += mvx * d2; my += mvy * d2; if (mx < -60 || my > H + 60 || n2 - born > 2500) return false; const tx = mx - mvx / v * len, ty = my - mvy / v * len, g = ctx.createLinearGradient(mx, my, tx, ty); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(' + pal.ray + ',0)'); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ln(mx, my, tx, ty); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx, my, 3.5, 0, 6.283); ctx.fill(); return true; }); }
          if (o.lightning && now >= nextBolt) { const pts = []; let x = rnd(W * .1, W * .9), y = 0; pts.push([x, y]); while (y < H * rnd(.45, .85)) { x += rnd(-45, 45); y += rnd(25, 60); pts.push([x, y]); } bolts.push({ pts, t: 0 }); nextBolt = now + rnd(500, 1300); }
          if (o.stars && Math.random() < .5) P.push({ k: 's', x: rnd(0, W), y: H + 10, vx: rnd(-25, 25), vy: -rnd(70, 190), life: 0, max: rnd(2, 3.8), g: 0, r: rnd(4, 10), rot: rnd(0, 6), vr: rnd(-2, 2), ph: rnd(0, 6) });
        }
        for (let i = FX.length - 1; i >= 0; i--) { ctx.save(); const rr = FX[i](now); ctx.restore(); if (!rr) FX.splice(i, 1); }
        for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t += dt; if (b.t > .35) { bolts.splice(i, 1); continue; } const a = 1 - b.t / .35; ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(' + pal.ray + ',1)'; ctx.lineWidth = 7; ctx.beginPath(); b.pts.forEach((q, k) => k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.stroke(); }
        for (let i = P.length - 1; i >= 0; i--) {
          const q = P[i]; q.life += dt; if (q.life > q.max || q.y > H + 30 || q.y < -40) { P.splice(i, 1); continue; }
          q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
          const a = Math.max(0, 1 - q.life / q.max);
          if (q.k === 'd' || q.k === 'p') { q.vx *= .995; ctx.globalAlpha = a * (q.tw ? .6 + .4 * Math.sin(q.life * 12 + q.tw) : 1); ctx.fillStyle = q.col; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (.6 + .4 * a), 0, 6.283); ctx.fill(); }
          else if (q.k === 'c') { q.rot += q.vr * dt; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = q.col; ctx.save(); ctx.translate(q.x + Math.sin(q.life * 3 + q.sw) * 14, q.y); ctx.rotate(q.rot); ctx.scale(1, Math.cos(q.life * 6 + q.sw)); ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); ctx.restore(); ctx.globalCompositeOperation = 'lighter'; }
          else if (q.k === 'o') { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, a * 3); const sx = Math.cos(q.life * q.sp + q.ph); ctx.save(); ctx.translate(q.x, q.y); ctx.scale(Math.max(.15, Math.abs(sx)), 1); ctx.fillStyle = '#f9a825'; ctx.beginPath(); ctx.arc(0, 0, q.r, 0, 6.283); ctx.fill(); ctx.fillStyle = '#ffe082'; ctx.beginPath(); ctx.arc(0, 0, q.r * .72, 0, 6.283); ctx.fill(); ctx.fillStyle = '#f9a825'; ctx.fillRect(-q.r * .12, -q.r * .45, q.r * .24, q.r * .9); ctx.restore(); ctx.globalCompositeOperation = 'lighter'; }
          else if (q.k === 's') { q.rot += q.vr * dt; ctx.globalAlpha = a * (.65 + .35 * Math.sin(q.life * 9 + q.ph)); ctx.fillStyle = pal.star; star(ctx, q.x, q.y, q.r, q.rot); }
          else if (q.k === 'e') { q.vx += Math.sin(q.life * 5 + q.ph) * 30 * dt; ctx.globalAlpha = a * (.6 + .4 * Math.sin(q.life * 14 + q.ph)); ctx.fillStyle = q.col; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (.5 + .5 * a), 0, 6.283); ctx.fill(); }
          else if (q.k === 'b') { q.x += Math.sin(q.life * 1.6 + q.ph) * 22 * dt; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .95; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(q.x, q.y + q.r * 1.25); ctx.quadraticCurveTo(q.x + Math.sin(q.life * 3 + q.ph) * 8, q.y + q.r * 2.2, q.x, q.y + q.r * 3); ctx.stroke(); ctx.fillStyle = q.col; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r, q.r * 1.2, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(q.x - q.r * .35, q.y - q.r * .4, q.r * .2, q.r * .35, .5, 0, 6.283); ctx.fill(); ctx.fillStyle = q.col; ctx.beginPath(); ctx.moveTo(q.x, q.y + q.r * 1.2); ctx.lineTo(q.x - 4, q.y + q.r * 1.45); ctx.lineTo(q.x + 4, q.y + q.r * 1.45); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; }
          else if (q.k === 'f') { q.vx += Math.sin(q.life * 2 + q.ph) * 30 * dt; const pl = .5 + .5 * Math.sin(q.life * 5 + q.ph), fa = Math.min(1, q.life * 2) * a; ctx.globalAlpha = fa * .2 * (.5 + pl); ctx.fillStyle = pal.star; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 4, 0, 6.283); ctx.fill(); ctx.globalAlpha = fa * (.5 + .5 * pl); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * .7, 0, 6.283); ctx.fill(); }
          else if (q.k === 'u') { q.rot += q.vr * dt; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, a * 3) * .9; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.font = 'bold ' + q.r + 'px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = (q.ch === '♥' || q.ch === '♦') ? '#ff5252' : '#f5f5f5'; ctx.fillText(q.ch, 0, 0); ctx.restore(); ctx.globalCompositeOperation = 'lighter'; }
          else if (q.k === 'n') { ctx.globalCompositeOperation = 'source-over'; q.x += Math.sin(q.life * 2 + q.ph) * 16 * dt; ctx.globalAlpha = Math.min(1, a * 3) * .85; ctx.fillStyle = q.col; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; }
        }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        if (live || P.length || bolts.length || FX.length || el0 < 1400) raf = giRaf(loop);
        else { raf = 0; if (cv) { cv.remove(); cv = null; } }
      };
      raf = giRaf(loop);
    }
    function banner(rec) {
      const b = el('div', { className: 'gi-lgb' });
      const icon = el('div', { className: 'gi-lgi' });
      try { const urls = itemUrls(rec.icon || ''); const u = urls[0] || rec.snap || ''; if (u) icon.style.backgroundImage = 'url("' + u + '")'; } catch (e) { /* */ }
      b.append(icon, el('div', { className: 'gi-lgt' }, el('div', { className: 'gi-lgh', textContent: 'LEGENDA!' }), el('div', { className: 'gi-lgn', textContent: rec.name || 'Legendarny przedmiot' })));
      const pl = LG_PALS[cfg.pal] || LG_PALS.gold;
      b.style.cssText += ';--lb:' + pl.b + ';--lg:' + pl.gl + ';--lh1:' + pl.h[0] + ';--lh2:' + pl.h[1] + ';--lh3:' + pl.h[2] + ';--lbg1:' + pl.bg[0] + ';--lbg2:' + pl.bg[1] + ';--ltx:' + pl.tx;
      b.style.animationDuration = Math.max(2, cfg.dur) + 's';
      document.body.append(b); setTimeout(() => b.remove(), Math.max(2, cfg.dur) * 1000 + 300);
    }
    function play(rec) {
      rec = rec || {};
      const o = {}; LG_EFFECTS.forEach(([k]) => { o[k] = !!cfg[k]; });
      const savedPal = cfg.pal; if (cfg.random && cfg.randPal) { const ks = Object.keys(LG_PALS); cfg.pal = ks[Math.floor(Math.random() * ks.length)]; }
      if (cfg.random) { const vis = ['fireworks', 'sparks', 'confetti', 'coins', 'stars', 'rays', 'shock', 'flash', 'embers', 'snow', 'lightning', 'knights', 'lasers', 'explosions', 'casino', 'fountain', 'suits', 'meteors', 'vortex', 'aurora', 'matrix', 'chest', 'slash', 'balloons', 'fireflies', 'frame', 'crown']; vis.forEach(k => { o[k] = false; }); vis.sort(() => Math.random() - .5).slice(0, 3).forEach(k => { o[k] = true; }); }
      if (LG_EFFECTS.some(([k]) => k !== 'banner' && o[k])) run(o);
      if (o.banner) banner(rec);
      if (cfg.sound) playFireSound(cfg.snd, cfg.vol);
      cfg.pal = savedPal;
    }
    // własne wykrywanie legend w oknie łupów (niezależne od dodatku „Ostatnie dropy”)
    const known = new Set(); let lastFight = 0, wasFight = false;
    const LEG_RE = /(?:^|\s)t-leg\w*/;
    setInterval(() => { try { const b = inBattle(); if (b || wasFight) lastFight = Date.now(); wasFight = b; } catch (e) { /* */ } }, 400);
    function scanLoot() {
      if (!lgEnabled) return;
      if (known.size > 3000) known.clear();
      document.querySelectorAll('[class*="item-id-"]').forEach(node => {
        if (node.closest('#gi-panel,.gi-float,[class*="tip" i]')) return;
        const id = idOf(node); if (!id || known.has(id)) return;
        const d = itemData(id), loc = d && d.loc != null ? String(d.loc) : '';
        if (!node.closest('[class*="loot" i]') && !(loc === 'l' || loc === 'loot')) return;
        if (loc === 'g') return;
        known.add(id);
        let leg = false;
        for (const c of [node, ...node.querySelectorAll('*')]) { if (LEG_RE.test(clsOf(c))) { leg = true; break; } }
        if (!leg) leg = /rarity=legendary/.test(String((d && d.stat) || ''));
        if (!leg) return;
        if (Date.now() - loadT < 5000) return;
        if (!cfg.chests && Date.now() - lastFight > 25000) return;
        try { play({ name: String((d && d.name) || ''), icon: String((d && d.icon) || '') }); } catch (err) { log('efekt legendy – błąd', err); }
      });
    }
    setInterval(() => { try { if (mutGate('legend', 1500)) scanLoot(); } catch (e) { /* */ } }, 700);
    const style = document.createElement('style');
    style.textContent = `.gi-lgb{position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:99997;pointer-events:none;display:flex;align-items:center;gap:14px;padding:12px 26px 12px 16px;border-radius:12px;background:linear-gradient(180deg,rgba(var(--lbg1,60,38,4),.92),rgba(var(--lbg2,20,12,2),.92));border:2px solid var(--lb,#ffc107);box-shadow:0 0 28px 6px rgba(var(--lg,255,193,7),.55),inset 0 0 18px rgba(var(--lg,255,193,7),.25);animation:gi-lgpop 5s ease both}
.gi-lgi{width:48px;height:48px;border:1px solid var(--lb,#ffc107);border-radius:6px;background:#111 center/contain no-repeat;image-rendering:pixelated;box-shadow:0 0 10px var(--lb,#ffc107)}
.gi-lgh{font:900 28px/1 Arial,sans-serif;letter-spacing:3px;background:linear-gradient(180deg,var(--lh1,#fff8c4),var(--lh2,#ffc107) 55%,var(--lh3,#ff8f00));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 6px rgba(var(--lg,255,160,0),.8))}
.gi-lgn{font:bold 15px Arial,sans-serif;color:var(--ltx,#ffe9a8);margin-top:4px;max-width:340px}
@keyframes gi-lgpop{0%{opacity:0;transform:translateX(-50%) scale(.4)}8%{opacity:1;transform:translateX(-50%) scale(1.12)}14%{transform:translateX(-50%) scale(1)}82%{opacity:1}100%{opacity:0;transform:translateX(-50%) translateY(-18px) scale(.98)}}`;
    document.head.append(style);
    const holder = el('div');
    const mkC = (key, label) => { const cb = el('input', { type: 'checkbox', checked: !!cfg[key] }); cb.addEventListener('change', () => { cfg[key] = cb.checked; save(); if (key !== 'sound' && key !== 'chests') rebuild(); }); return el('label', { style: 'display:block;margin:3px 0' }, cb, ' ' + label); };
    const setPreset = on => { LG_EFFECTS.forEach(([k]) => { cfg[k] = on.includes(k); }); cfg.random = false; save(); rebuild(); };
    const curPreset = () => { const on = LG_EFFECTS.map(([k]) => k).filter(k => cfg[k]).sort().join(','); const f = LG_PRESETS.find(([id, , , , d]) => (d.random ? !!cfg.random : (!cfg.random && [...d.fx].sort().join(',') === on && cfg.dur === d.dur && cfg.snd === d.snd && !!cfg.sound === d.sound && (cfg.pal || 'gold') === (d.pal || 'gold')))); return f ? f[0] : 'custom'; };
    const applyPreset = id => { const f = LG_PRESETS.find(x => x[0] === id); if (!f) return; const d = f[4]; LG_EFFECTS.forEach(([k]) => { cfg[k] = d.fx.includes(k); }); cfg.random = !!d.random; cfg.randPal = !!d.randPal; cfg.pal = d.pal || 'gold'; cfg.dur = d.dur; cfg.snd = d.snd; cfg.sound = d.sound; if (d.vol) cfg.vol = d.vol; save(); };
    const palTiles = () => {
      const sel = isolate(el('select', {})); Object.entries(LG_PALS).forEach(([id, v]) => sel.append(el('option', { value: id, textContent: v.n }))); sel.value = cfg.pal || 'gold';
      const w = tileify(sel, v => { const f = LG_PALS[v]; return f ? { css: 'background:' + f.g, icon: f.ic } : null; }, 4);
      sel.addEventListener('change', () => { cfg.pal = sel.value; save(); rebuild(); setTimeout(() => play({ name: 'Przykładowa Legenda', icon: '' }), 60); });
      return w;
    };
    const presetTiles = () => {
      const sel = isolate(el('select', {})); LG_PRESETS.forEach(([id, name]) => sel.append(el('option', { value: id, textContent: name })));
      sel.append(el('option', { value: 'custom', textContent: 'Własny' })); sel.value = curPreset();
      const w = tileify(sel, (v, t) => { const f = LG_PRESETS.find(x => x[0] === v); return f ? { css: 'background:' + f[3], icon: f[2] } : { css: 'background:#202028', icon: '⚙' }; }, 3);
      sel.addEventListener('change', () => { if (sel.value === 'custom') return; applyPreset(sel.value); rebuild(); setTimeout(() => play({ name: 'Przykładowa Legenda', icon: '' }), 60); });
      return w;
    };
    const sel = isolate(el('select', {})); FIRE_SOUNDS.forEach(([v, l]) => sel.append(el('option', { value: v, textContent: l, selected: cfg.snd === v }))); sel.addEventListener('change', () => { cfg.snd = sel.value; save(); playFireSound(cfg.snd, cfg.vol); });
    const vol = isolate(el('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: cfg.vol })); vol.style.cssText = 'width:120px;vertical-align:middle'; vol.addEventListener('change', () => { cfg.vol = Number(vol.value); save(); playFireSound(cfg.snd, cfg.vol); });
    const dur = isolate(el('input', { type: 'range', min: 2, max: 12, step: 1, value: cfg.dur })); dur.style.cssText = 'width:120px;vertical-align:middle'; const durL = el('span', { textContent: cfg.dur + ' s', style: 'margin-left:6px;color:#aaa' }); dur.addEventListener('input', () => { cfg.dur = Number(dur.value); durL.textContent = cfg.dur + ' s'; save(); });
    const test = el('button', { textContent: '▶ Test efektu legendy', style: 'font-weight:bold;padding:4px 10px' });
    test.addEventListener('click', () => play({ name: 'Przykładowa Legenda', icon: '' }));
    function rebuild() {
      holder.replaceChildren(
        el('div', { style: 'margin-bottom:6px' }, test),
        el('div', { style: 'font-weight:bold;margin:2px 0' }, 'Gotowe zestawy (kliknięcie wybiera i od razu pokazuje podgląd)'), presetTiles(),
        el('div', { style: 'font-weight:bold;margin:8px 0 2px' }, 'Kolorystyka'), palTiles(),
        el('div', { style: 'font-weight:bold;margin:8px 0 2px' }, 'Własny wybór efektów'),
        ...LG_EFFECTS.map(([k, l]) => mkC(k, l)),
        mkC('random', 'Losowy zestaw 3 efektów przy każdej legendzie (zamiast powyższych, baner zostaje)'), mkC('chests', 'Reaguj też na legendy ze skrzyń i innych źródeł (domyślnie tylko z walki)'), mkC('sound', 'Dźwięk'),
        el('div', { style: 'margin:4px 0' }, 'Dźwięk: ', sel), el('div', { style: 'margin:4px 0' }, 'Głośność: ', vol), el('div', { style: 'margin:4px 0' }, 'Czas trwania: ', dur, durL),
        el('div', { style: 'color:#90a4ae;font-size:11px;margin-top:6px' }, 'Efekt uruchamia się, gdy w oknie łupów po walce pojawi się legendarny przedmiot. Działa samodzielnie, bez innych dodatków. Więcej efektów naraz = większe obciążenie komputera, więc przy zacinaniu wybierz „Skromny”.'));
    }
    rebuild();
    const root = el('div'); root.settingsBox = el('div', {}, holder); root.test = () => play({ name: 'Przykładowa Legenda', icon: '' }); root.apply = () => {};
    return root;
  }
  function buildItemFramesView() {
    const defRar = { normal: { on: false, fs: 'thin', c: '#9e9e9e' }, upgraded: { on: true, fs: 'pulse', c: '#26c6da' }, uni: { on: true, fs: 'glow', c: '#ffd54f' }, her: { on: true, fs: 'spin', c: '#4fc3f7' }, leg: { on: true, fs: 'chase', c: '#ff7a1a' } };
    const cfg = Object.assign({ where: { bag: true, eq: true, loot: true, other: false }, rar: {}, w: 2, spd: 50, hideGame: false, up: {}, eq: {} }, readLS(IF_CFG_KEY, {}));
    cfg.where = Object.assign({ bag: true, eq: true, loot: true, other: false }, cfg.where);
    IF_RAR.forEach(([k]) => { cfg.rar[k] = Object.assign({}, defRar[k], cfg.rar[k] || {}); });
    cfg.up = Object.assign({ on: true, bs: 'pill', pos: 'br', tier: true, c: '#ffd54f', min: 0, size: 10 }, cfg.up);
    if (!cfg.up.v2) { cfg.up.v2 = true; cfg.up.min = 0; }
    cfg.eq = Object.assign({ on: false, fe: 'shine', rar: true, c: '#ffffff' }, cfg.eq);
    let ver = 1, timer = 0;
    const cssEl = document.createElement('style'); cssEl.id = 'gi-if-css'; cssEl.textContent = IF_CSS; document.head.append(cssEl);
    const hideEl = document.createElement('style'); hideEl.id = 'gi-if-hide'; document.head.append(hideEl);
    const dur = () => (3.6 / Math.max(0.2, (Number(cfg.spd) || 50) / 50)).toFixed(2) + 's';
    const tierCol = n => ['#9e9e9e', '#cd7f32', '#cfd8dc', '#ffd54f', '#4dd0e1', '#ff5252'][Math.max(0, Math.min(5, n))];
    const upLvl = d => { const s = String((d && d.stat) || ''); const m = /(?:^|;)enhancement_upgrade_lvl=(\d+)/.exec(s) || /(?:^|;)(?:upgrade|upgr|ulepszenie)(?:_?lvl|_?level)?=(\d+)/.exec(s); return m ? Number(m[1]) : null; };
    const badgeNode = (bs, pos, lvl, col, fs) => {
      const u = el('div', { className: 'gi-up' }); u.dataset.bs = bs; u.dataset.pos = pos; u.style.setProperty('--c', col); u.style.setProperty('--fs', (fs || 10) + 'px');
      if (bs === 'bar') { for (let i = 0; i < 5; i++) u.append(el('span', { className: 'gi-seg' + (i < lvl ? ' on' : '') })); }
      else u.textContent = bs === 'stars' ? (lvl > 0 ? '★'.repeat(Math.min(5, lvl)) : '☆') : bs === 'dots' ? (lvl > 0 ? '●'.repeat(Math.min(5, lvl)) : '○') : bs === 'star' ? '★' + lvl : '+' + lvl;
      return u;
    };
    const rarOf = (node, d) => {
      const h = node.querySelector(':scope > .highlight'); const m = /(?:^|\s)t-(leg|her|uni|upgraded)(?:\s|$)/.exec(h ? clsOf(h) : '');
      if (m) return m[1];
      const sm = /rarity=(unique|heroic|legendary|upgraded)/.exec(String((d && d.stat) || '')); if (sm) return { unique: 'uni', heroic: 'her', legendary: 'leg', upgraded: 'upgraded' }[sm[1]];
      return 'normal';
    };
    const ctxOf = (node, d) => {
      if (node.closest('.eq-slot') || (d && String(d.loc) === 's')) return 'eq';
      if (node.closest('[class*="loot" i]') || (d && (String(d.loc) === 'l' || String(d.loc) === 'loot'))) return 'loot';
      if ((d && String(d.loc) === 'g') || /(?:^|\s)(?:bag|inventory-item)(?:\s|$)/.test(clsOf(node))) return 'bag';
      return 'other';
    };
    const stt = new WeakMap();
    function clean(node) { node.querySelectorAll(':scope > .gi-rar,:scope > .gi-eqfx,:scope > .gi-up').forEach(n => n.remove()); }
    function decorate(node) {
      const id = idOf(node); if (!id) return;
      const d = itemData(id) || {};
      const ctx = ctxOf(node, d), rar = rarOf(node, d), lvl = upLvl(d), sig = [ctx, rar, lvl == null ? '-' : lvl, ver].join('|');
      const cur = stt.get(node), have = node.querySelectorAll(':scope > .gi-rar,:scope > .gi-eqfx,:scope > .gi-up').length;
      if (cur && cur.sig === sig && cur.n === have) return;
      clean(node);
      const rec = { sig, n: 0 }; stt.set(node, rec);
      if (!cfg.where[ctx]) return;
      if (getComputedStyle(node).position === 'static') node.style.position = 'relative';
      const rc = cfg.rar[rar] || cfg.rar.normal;
      if (rc.on && rc.fs !== 'none') { const f = el('div', { className: 'gi-rar' }); f.dataset.fs = rc.fs; f.style.setProperty('--c', rc.c); f.style.setProperty('--w', (cfg.w || 2) + 'px'); f.style.setProperty('--d', dur()); node.append(f); }
      if (ctx === 'eq' && cfg.eq.on && cfg.eq.fe !== 'none') { const f = el('div', { className: 'gi-eqfx' }); f.dataset.fe = cfg.eq.fe; f.style.setProperty('--c', cfg.eq.rar ? (rc.c || cfg.eq.c) : cfg.eq.c); f.style.setProperty('--d', dur()); node.append(f); }
      rec.n = (rc.on && rc.fs !== 'none' ? 1 : 0) + (ctx === 'eq' && cfg.eq.on && cfg.eq.fe !== 'none' ? 1 : 0) + (cfg.up.on && lvl != null && lvl >= (cfg.up.min || 0) ? 1 : 0);
      if (cfg.up.on && lvl != null && lvl >= (cfg.up.min || 0)) node.append(badgeNode(cfg.up.bs, cfg.up.pos, lvl, cfg.up.tier ? tierCol(lvl) : cfg.up.c, cfg.up.size));
    }
    function scan() {
      if (!ifEnabled) return;
      document.querySelectorAll('[class*="item-id-"]').forEach(node => {
        if (node.closest(GI_OWN + ',[class*="tip" i],' + NOT_ITEM)) return;
        const r = node.getBoundingClientRect(); if (r.width < 14 || r.width > 90 || r.height < 14 || r.height > 90) return;
        try { decorate(node); } catch (e) {  }
      });
    }
    function apply() {
      ver++; clearInterval(timer); timer = 0;
      hideEl.textContent = ifEnabled && cfg.hideGame ? '[class*="item-id-"]>.highlight{opacity:0 !important}' : '';
      if (!ifEnabled) { document.querySelectorAll('.gi-rar,.gi-eqfx,.gi-up').forEach(n => { if (!n.closest('.gi-float')) n.remove(); }); return; }
      scan(); timer = setInterval(() => { if (mutGate('itemfr', 2000)) scan(); }, 600);
    }
    const save = () => { writeLS(IF_CFG_KEY, cfg); apply(); };
    const mkR = (obj, key, label, min, max, step, fmt) => {
      const val = el('span', { style: 'display:inline-block;min-width:44px;text-align:right;color:#aaa' });
      const r = isolate(el('input', { type: 'range', min, max, step, value: obj[key] })); r.style.cssText = 'flex:1;min-width:90px';
      const show = () => { val.textContent = fmt(Number(r.value)); };
      r.addEventListener('input', () => { obj[key] = Number(r.value); show(); save(); }); r.addEventListener('change', () => rebuildPrev()); show();
      return el('div', { style: 'display:flex;align-items:center;gap:6px;margin:3px 0' }, el('span', { textContent: label, style: 'min-width:92px' }), r, val);
    };
    const mkC = (obj, key, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!obj[key] })); c.addEventListener('change', () => { obj[key] = c.checked; save(); rebuildPrev(); }); return el('label', { style: 'display:block;cursor:pointer;margin:2px 0' }, c, ' ' + label); };
    const prevBox = (inner) => el('div', { style: 'position:relative;width:34px;height:34px;margin:4px auto 15px;background:linear-gradient(135deg,#3a3a44,#1c1c22);border-radius:2px;box-shadow:inset 0 0 0 1px #0008' }, ...inner);
    const frTile = (key, label, col, selected, onPick) => {
      const f = el('div', { className: 'gi-rar' }); if (key !== 'none') { f.dataset.fs = key; f.style.setProperty('--c', col); f.style.setProperty('--w', (cfg.w || 2) + 'px'); f.style.setProperty('--d', dur()); }
      const t = el('div', { title: label, style: 'position:relative;border-radius:5px;cursor:pointer;padding:4px 2px 2px;background:#0006;box-sizing:border-box;outline:' + (selected ? '2px solid #ffd54a' : '1px solid #fff3') }, prevBox([f]), el('span', { textContent: label, style: 'position:absolute;left:1px;right:1px;bottom:2px;text-align:center;font-size:9px;line-height:10px;color:#ddd' }));
      t.addEventListener('click', onPick); return t;
    };
    const grid = (cols) => el('div', { style: `display:grid;grid-template-columns:repeat(${cols},1fr);gap:5px;margin:4px 0` });
    const swatches = ['#9e9e9e', '#ffffff', '#26c6da', '#4fc3f7', '#4caf50', '#ffd54f', '#ff7a1a', '#ff5252', '#e040fb', '#7c4dff'];
    const rebuilders = [];
    const rebuildPrev = () => rebuilders.forEach(f => f());
    let curR = 'her';
    const rarBar = el('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;margin:2px 0 6px' });
    const rarBody = el('div');
    const drawRar = () => {
      rarBar.replaceChildren(...IF_RAR.map(([k, l]) => { const b = el('button', { textContent: l, style: `padding:3px 8px;border-radius:10px;cursor:pointer;border:1px solid ${cfg.rar[k].c};background:${curR === k ? cfg.rar[k].c : '#0006'};color:${curR === k ? '#111' : '#fff'};font-weight:bold;font-size:11px` }); b.addEventListener('click', () => { curR = k; drawRar(); }); return b; }));
      const rc = cfg.rar[curR];
      const on = isolate(el('input', { type: 'checkbox', checked: !!rc.on })); on.addEventListener('change', () => { rc.on = on.checked; save(); });
      const col = isolate(el('input', { type: 'color', value: rc.c })); col.addEventListener('input', () => { rc.c = col.value; save(); }); col.addEventListener('change', () => drawRar());
      const sw = el('div', { style: 'display:flex;gap:3px;margin:3px 0;flex-wrap:wrap' }, ...swatches.map(c => { const s = el('div', { style: `width:18px;height:18px;border-radius:3px;cursor:pointer;background:${c};outline:${rc.c.toLowerCase() === c ? '2px solid #ffd54a' : '1px solid #fff4'}` }); s.addEventListener('click', () => { rc.c = c; save(); drawRar(); }); return s; }));
      const g = grid(4); IF_FRAMES.forEach(([k, l]) => g.append(frTile(k, l, rc.c, rc.fs === k, () => { rc.fs = k; rc.on = true; save(); drawRar(); })));
      const all = el('button', { textContent: 'Ten styl dla wszystkich rzadkości' }); all.addEventListener('click', () => { IF_RAR.forEach(([k]) => { cfg.rar[k].fs = rc.fs; cfg.rar[k].on = true; }); save(); drawRar(); });
      rarBody.replaceChildren(el('label', { style: 'display:block;cursor:pointer;margin:2px 0;font-weight:bold' }, on, ' Pokazuj ramkę dla: ' + IF_RAR.find(x => x[0] === curR)[1].toLowerCase()), el('div', {}, 'Kolor: ', col), sw, g, el('div', { style: 'margin-top:4px' }, all));
    };
    rebuilders.push(drawRar); drawRar();
    const upBody = el('div');
    const drawUp = () => {
      const g = grid(3);
      IF_BADGES.forEach(([k, l]) => { const u = badgeNode(k, cfg.up.pos, 3, cfg.up.tier ? tierCol(3) : cfg.up.c, cfg.up.size); const t = el('div', { title: l, style: 'position:relative;border-radius:5px;cursor:pointer;padding:4px 2px 2px;background:#0006;box-sizing:border-box;outline:' + (cfg.up.bs === k ? '2px solid #ffd54a' : '1px solid #fff3') }, prevBox([u]), el('span', { textContent: l, style: 'position:absolute;left:1px;right:1px;bottom:2px;text-align:center;font-size:9px;line-height:10px;color:#ddd' })); t.addEventListener('click', () => { cfg.up.bs = k; save(); drawUp(); }); g.append(t); });
      const pos = el('div', { style: 'display:flex;gap:4px;margin:4px 0' }, 'Miejsce: ', ...[['tl', '↖'], ['tc', '↑'], ['tr', '↗'], ['bl', '↙'], ['bc', '↓'], ['br', '↘']].map(([k, l]) => { const b = el('button', { textContent: l, style: `padding:2px 8px;cursor:pointer;${cfg.up.pos === k ? 'outline:2px solid #ffd54a' : ''}` }); b.addEventListener('click', () => { cfg.up.pos = k; save(); drawUp(); }); return b; }));
      const col = isolate(el('input', { type: 'color', value: cfg.up.c })); col.addEventListener('input', () => { cfg.up.c = col.value; cfg.up.tier = false; save(); }); col.addEventListener('change', () => drawUp());
      upBody.replaceChildren(mkC(cfg.up, 'on', 'Pokazuj poziom ulepszenia (+0 … +5) na przedmiotach'), g, pos, mkC(cfg.up, 'tier', 'Kolor zależny od poziomu (+0 szary, +1 brąz, +2 srebro, +3 złoto, +4 turkus, +5 czerwony)'), el('div', {}, 'Własny kolor: ', col), mkR(cfg.up, 'min', 'Od poziomu', 0, 5, 1, v => '+' + v), mkR(cfg.up, 'size', 'Wielkość', 8, 16, 1, v => v + ' px'), el('div', { style: 'color:#90a4ae;font-size:11px;margin-top:6px' }, 'Poziom czytam z danych przedmiotu. Jeśli nic się nie pojawia, użyj zakładki Diagnostyka i wklej mi wynik.'));
    };
    rebuilders.push(drawUp); drawUp();
    const eqBody = el('div');
    const drawEq = () => {
      const g = grid(4), col0 = cfg.eq.rar ? (cfg.rar.her.c) : cfg.eq.c;
      IF_EQFX.forEach(([k, l]) => { const f = el('div', { className: 'gi-eqfx' }); if (k !== 'none') { f.dataset.fe = k; f.style.setProperty('--c', col0); f.style.setProperty('--d', dur()); } const t = el('div', { title: l, style: 'position:relative;border-radius:5px;cursor:pointer;padding:4px 2px 2px;background:#0006;box-sizing:border-box;outline:' + (cfg.eq.fe === k ? '2px solid #ffd54a' : '1px solid #fff3') }, prevBox([f]), el('span', { textContent: l.replace(/ co kilka sekund/, ''), style: 'position:absolute;left:1px;right:1px;bottom:2px;text-align:center;font-size:9px;line-height:10px;color:#ddd' })); t.addEventListener('click', () => { cfg.eq.fe = k; cfg.eq.on = k !== 'none'; save(); drawEq(); }); g.append(t); });
      const col = isolate(el('input', { type: 'color', value: cfg.eq.c })); col.addEventListener('input', () => { cfg.eq.c = col.value; cfg.eq.rar = false; save(); }); col.addEventListener('change', () => drawEq());
      eqBody.replaceChildren(mkC(cfg.eq, 'on', 'Ruchomy efekt na założonych przedmiotach (okno ekwipunku)'), g, mkC(cfg.eq, 'rar', 'Kolor efektu według rzadkości przedmiotu'), el('div', {}, 'Własny kolor: ', col), el('div', { style: 'color:#90a4ae;font-size:11px;margin-top:6px' }, 'Podgląd pokazuje kolor heroika. Przy kolorach według rzadkości każdy przedmiot dostaje swój.'));
    };
    rebuilders.push(drawEq); drawEq();
    const where = el('div', {}, mkC(cfg.where, 'bag', 'Torba i ekwipunek'), mkC(cfg.where, 'eq', 'Założone przedmioty'), mkC(cfg.where, 'loot', 'Okno łupów'), mkC(cfg.where, 'other', 'Pozostałe okna (sklep, wymiana, aukcje…)'));
    const hideG = mkC(cfg, 'hideGame', 'Ukryj wbudowane podświetlenie rzadkości z gry (żeby nie dublowało ramek)');
    const dbg = isolate(el('textarea', { rows: 9, readOnly: true })); dbg.style.cssText = 'width:100%;box-sizing:border-box;font-size:10px';
    const dbgBtn = el('button', { textContent: 'Zbierz dane o przedmiotach' });
    dbgBtn.addEventListener('click', () => {
      const out = { ile: 0, przedmioty: [] };
      document.querySelectorAll('[class*="item-id-"]').forEach(n => {
        if (n.closest(GI_OWN + ',[class*="tip" i]')) return; out.ile++;
        const id = idOf(n), d = itemData(id) || {}, h = n.querySelector(':scope > .highlight');
        if (out.przedmioty.length < 14 && (upLvl(d) || out.przedmioty.length < 6)) out.przedmioty.push({ cls: clsOf(n).slice(0, 70), highlight: h ? clsOf(h) : null, loc: d.loc, kontekst: ctxOf(n, d), rzadkosc: rarOf(n, d), poziom: upLvl(d), stat: String(d.stat || '').slice(0, 160), nasze: [...n.children].filter(c => /gi-(rar|eqfx|up)/.test(clsOf(c))).length });
      });
      dbg.value = JSON.stringify(out, null, 1);
    });
    const root = el('div');
    root.settingsBox = setTabs([
      ['Ramki', [el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Wybierz rzadkość, potem styl i kolor. Podgląd na kafelkach jest na żywo.'), rarBar, rarBody]],
      ['Ulepszenia', [upBody]],
      ['Założone', [eqBody]],
      ['Ogólne', [el('div', { style: 'font-weight:bold' }, 'Gdzie rysować'), where, hideG, mkR(cfg, 'w', 'Grubość ramki', 1, 4, 1, v => v + ' px'), mkR(cfg, 'spd', 'Szybkość animacji', 10, 200, 5, v => v + '%'), el('div', { style: 'color:#90a4ae;font-size:11px;margin-top:6px' }, 'Dodatek rysuje własne nakładki na ikonach i nic nie zmienia w samej grze. Jeśli masz drugi dodatek z ramkami, wyłącz w nim ramki albo tu opcję „Ukryj wbudowane podświetlenie”.')]],
      ['Diagnostyka', [el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Gdy ramki lub poziomy się nie pojawiają, kliknij i wklej mi wynik.'), dbgBtn, dbg]]
    ]);
    root.test = () => apply(); root.apply = apply; root.stop = () => apply();
    apply();
    return root;
  }

  const CH_ON_KEY = 'gi_chat_on_v1', CH_CFG_KEY = 'gi_chat_cfg_v1';
  let chEnabled = (() => { try { return lsGet(CH_ON_KEY) === '1'; } catch (e) { return false; } })();
  const CH_FONTS = {
    sys: ['Arial', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Georgia', 'Times New Roman', 'Courier New', 'Consolas', 'Segoe UI', 'Calibri', 'Cambria', 'Candara', 'Palatino Linotype', 'Lucida Console'],
    web: ['Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'Nunito', 'PT Sans', 'Ubuntu', 'Merriweather', 'Lora', 'Fira Code', 'Source Code Pro', 'JetBrains Mono']
  };
  // lista czcionek: każda nazwa wyświetlana własną czcionką; czcionki z internetu ładują się jednym zapytaniem przy pierwszym otwarciu listy
  const fontOpt = f => el('option', { value: f, textContent: f, style: `font-family:"${f}",sans-serif;font-size:14px` });
  let FONT_PREV_LOADED = false;
  function loadFontPreviews(list) {
    if (FONT_PREV_LOADED) return; FONT_PREV_LOADED = true;
    try { const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'gi-font-prev'; l.href = 'https://fonts.googleapis.com/css2?' + list.map(f => 'family=' + encodeURIComponent(f).replace(/%20/g, '+')).join('&') + '&display=swap&subset=latin-ext'; document.head.append(l); } catch (e) { /* */ }
  }
  function buildChatView() {
    const cfg = Object.assign({ font: '', size: 0, bold: false, lh: 0, outline: false }, readLS(CH_CFG_KEY, {}));
    const save = () => { writeLS(CH_CFG_KEY, cfg); apply(); };
    const style = document.createElement('style'); style.id = 'gi-chat-css'; document.head.append(style);
    const WR = '.chat-message-wrapper', PFX = 'html body .new-chat-window.new-chat-window';
    const isWeb = f => CH_FONTS.web.includes(f);
    const loadWeb = f => { if (!isWeb(f)) return; const id = 'gi-chat-font-' + f.replace(/\W+/g, ''); if (document.getElementById(id)) return; const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(f).replace(/%20/g, '+') + ':wght@400;700&subset=latin-ext&display=swap'; document.head.append(l); };
    const css = () => {
      if (!chEnabled) return '';
      let o = '';
      const f = [];
      if (cfg.font) f.push(`font-family:"${cfg.font.replace(/["';{}\\]/g, '')}",sans-serif !important`);
      if (cfg.size) f.push(`font-size:${cfg.size}px !important`);
      if (cfg.bold) f.push('font-weight:bold !important');
      if (cfg.outline) f.push('text-shadow:1px 0 #000,-1px 0 #000,0 1px #000,0 -1px #000 !important');
      if (f.length) o += `${PFX} ${WR},${PFX} ${WR} *:not(img):not(svg):not(i){${f.join(';')}}\n`;
      if (cfg.lh) o += `${PFX} ${WR} .new-chat-message{line-height:${cfg.lh}px !important}\n`;
      return o;
    };
    function apply() { if (chEnabled && cfg.font) loadWeb(cfg.font); style.textContent = css(); updPrev(); }
    const mkR = (key, label, min, max, step, fmt) => {
      const val = el('span', { style: 'display:inline-block;min-width:44px;text-align:right;color:#aaa' });
      const r = isolate(el('input', { type: 'range', min, max, step, value: cfg[key] })); r.style.cssText = 'flex:1;min-width:90px';
      const show = () => { val.textContent = fmt(Number(r.value)); };
      r.addEventListener('input', () => { cfg[key] = Number(r.value); show(); save(); }); show();
      return el('div', { style: 'display:flex;align-items:center;gap:6px;margin:3px 0' }, el('span', { textContent: label, style: 'min-width:92px' }), r, val);
    };
    const mkC = (key, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[key] })); c.addEventListener('change', () => { cfg[key] = c.checked; save(); }); return el('label', { style: 'display:block;cursor:pointer;margin:2px 0' }, c, ' ' + label); };
    const fontSel = isolate(el('select', {}));
    fontSel.append(el('option', { value: '', textContent: 'Domyślna (z gry)' }));
    const g1 = el('optgroup', { label: 'Systemowe' }), g2 = el('optgroup', { label: 'Z internetu (Google Fonts, ładują się po wyborze)' });
    CH_FONTS.sys.forEach(f => g1.append(fontOpt(f))); CH_FONTS.web.forEach(f => g2.append(fontOpt(f)));
    fontSel.append(g1, g2); ['mousedown', 'focus'].forEach(ev => fontSel.addEventListener(ev, () => loadFontPreviews([...CH_FONTS.web, ...GF_WEB])));
    const known = [...CH_FONTS.sys, ...CH_FONTS.web];
    fontSel.value = known.includes(cfg.font) ? cfg.font : '';
    const fontIn = isolate(el('input', { type: 'text', placeholder: 'lub wpisz własną nazwę czcionki', value: known.includes(cfg.font) ? '' : cfg.font })); fontIn.style.cssText = 'width:100%;box-sizing:border-box;margin:3px 0';
    fontSel.addEventListener('change', () => { cfg.font = fontSel.value; fontIn.value = ''; save(); });
    fontIn.addEventListener('change', () => { if (fontIn.value.trim()) { cfg.font = fontIn.value.trim(); fontSel.value = ''; } save(); });
    const prev = el('div', { style: 'margin:6px 0;padding:6px;background:#0008;border:1px solid #fff3;border-radius:4px' }, 'Podgląd: Jan Papiesz: Dobry drop na Kryształowej Jaskini! ąęśćżźółń');
    function updPrev() { prev.style.fontFamily = cfg.font ? `"${cfg.font.replace(/["';{}\\]/g, '')}",sans-serif` : ''; prev.style.fontSize = cfg.size ? cfg.size + 'px' : ''; prev.style.fontWeight = cfg.bold ? 'bold' : ''; prev.style.textShadow = cfg.outline ? '1px 0 #000,-1px 0 #000,0 1px #000,0 -1px #000' : ''; }
    const root = el('div');
    root.settingsBox = setTabs([
      ['Czcionka', [el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Kolory czatu ustawisz w samej grze. Tu zmieniasz tylko wygląd liter.'), el('div', {}, 'Czcionka: ', fontSel), fontIn, mkR('size', 'Rozmiar tekstu', 0, 28, 1, v => v ? v + ' px' : 'z gry'), mkR('lh', 'Odstęp wierszy', 0, 36, 1, v => v ? v + ' px' : 'z gry'), mkC('bold', 'Pogrubiony tekst'), mkC('outline', 'Czarny obrys liter (lepsza czytelność)'), prev]]
    ]);
    root.test = () => apply(); root.apply = apply; root.stop = () => apply();
    apply();
    return root;
  }

  // ===== wspólne: przeciąganie ruchomych elementów (zegar, paski) =====
  function giDrag(node, cfg, save, locked) {
    let d = null;
    node.addEventListener('pointerdown', e => { if (locked() || e.button !== 0) return; const r = node.getBoundingClientRect(); d = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId }; try { node.setPointerCapture(e.pointerId); } catch (x) { /* */ } e.preventDefault(); });
    node.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; cfg.x = Math.max(0, Math.min(innerWidth - 40, e.clientX - d.dx)); cfg.y = Math.max(0, Math.min(innerHeight - 20, e.clientY - d.dy)); node.style.left = cfg.x + 'px'; node.style.top = cfg.y + 'px'; });
    const end = e => { if (d && e.pointerId === d.id) { d = null; save(); } };
    node.addEventListener('pointerup', end); node.addEventListener('pointercancel', end);
  }

  // ===== Własne kursory =====
  const CUR_SHAPES = {
    arrow: ['Strzałka', 'M3 2 L3 23 L8.5 18 L12 26 L15.5 24.5 L12 17 L19 17 Z', 3, 2],
    sword: ['Miecz', 'M2 2 L9 3 L22 16 L19 19 L3 9 Z M17 21 L23 15 L26 18 L20 24 Z M21 22 L26 27 L27 26 L23 21 Z', 3, 3],
    wand: ['Różdżka', 'M3 25 L16 12 L18 14 L5 27 Z M20 3 L21.5 7 L26 7.5 L22.5 10.5 L23.5 15 L20 12.5 L16.5 15 L17.5 10.5 L14 7.5 L18.5 7 Z', 20, 9],
    star: ['Gwiazda', 'M14 2 L17.5 10.5 L26.5 11 L19.5 17 L22 26 L14 21 L6 26 L8.5 17 L1.5 11 L10.5 10.5 Z', 14, 14],
    heart: ['Serce', 'M14 25 C2 16 3 6 9 5 C12 4.5 14 7 14 9 C14 7 16 4.5 19 5 C25 6 26 16 14 25 Z', 14, 14],
    dot: ['Kółko', 'M14 5 a9 9 0 1 0 0.01 0 Z M14 11 a3 3 0 1 1 -0.01 0 Z', 14, 14],
    cross: ['Celownik', 'M12.5 2 H15.5 V12.5 H26 V15.5 H15.5 V26 H12.5 V15.5 H2 V12.5 H12.5 Z', 14, 14]
  };
  function curUrl(style, color, size) {
    const s = CUR_SHAPES[style] || CUR_SHAPES.arrow, k = size / 28;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 28 28'><path d='${s[1]}' fill='${color}' stroke='#000' stroke-width='1.6' stroke-linejoin='round' fill-rule='evenodd'/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${Math.round(s[2] * k)} ${Math.round(s[3] * k)}`;
  }
  function buildCursorView(on) {
    const cfg = Object.assign({ style: 'arrow', color: '#ffffff', hover: true, hcolor: '#ffd54f', hstyle: 'same', size: 32, game: false }, readLS('gi_cursor_cfg_v1', {}));
    const save = () => { writeLS('gi_cursor_cfg_v1', cfg); apply(); };
    const st = document.createElement('style'); st.id = 'gi-cursor-css'; document.head.append(st);
    const CLK = 'html a,html button,html input[type=button],html input[type=checkbox],html select,html label,html [role=button],html [class*="button"],html [class*="btn"],html .clickable,html [onclick],html [class*="item-id"],html [class*="slot"],html .gi-mitem,html .gi-chip';
    function apply() {
      if (!on()) { st.textContent = ''; preview(); return; }
      const sz = Math.max(16, Math.min(64, Number(cfg.size) || 32)), d = curUrl(cfg.style, cfg.color, sz), h = curUrl(cfg.hstyle === 'same' ? cfg.style : cfg.hstyle, cfg.hcolor, sz);
      st.textContent = `html,html body,html *${cfg.game ? '' : ':not(canvas)'}{cursor:${d}, auto !important}` + (cfg.hover ? `\n${CLK}{cursor:${h}, pointer !important}` : '');
      preview();
    }
    const pv = el('div', { style: 'display:flex;gap:10px;margin:6px 0' });
    function preview() { pv.replaceChildren(...Object.keys(CUR_SHAPES).map(k => el('div', { title: CUR_SHAPES[k][0], style: `width:56px;height:44px;border:1px solid #fff3;border-radius:4px;background:#0008;display:flex;align-items:center;justify-content:center;cursor:pointer;outline:${cfg.style === k ? '2px solid #ffd54a' : 'none'};font-size:10px;text-align:center`, onclick: () => { cfg.style = k; save(); } }, el('img', { src: curUrl(k, cfg.color, 28).match(/url\("([^"]+)"\)/)[1], style: 'width:26px;height:26px' })))); }
    const root = el('div');
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Zamienia kursor myszy na wybrany. Domyślnie nie rusza kursora nad samą mapą (żeby gra mogła pokazywać swoje: atak, rozmowa, przejście).'), pv,
      uiCol(cfg, 'color', 'Kolor kursora', save), uiRng(cfg, 'size', 'Rozmiar', 20, 56, 2, save, null, ' px'),
      uiChk(cfg, 'hover', 'Inny kolor nad przyciskami i przedmiotami', save), uiCol(cfg, 'hcolor', 'Kolor nad przyciskami', save),
      uiSel(cfg, 'hstyle', 'Kształt nad przyciskami', [['same', 'taki sam'], ...Object.keys(CUR_SHAPES).map(k => [k, CUR_SHAPES[k][0]])], save),
      uiChk(cfg, 'game', 'Także nad mapą gry', save));
    root.apply = apply; apply();
    return root;
  }

  // ===== Przejścia między mapami =====
  function buildMapFxView(on) {
    const cfg = Object.assign({ style: 'fade', dur: 700, color: '#000000', name: true, nameSize: 30 }, readLS('gi_mapfx_cfg_v1', {}));
    const save = () => writeLS('gi_mapfx_cfg_v1', cfg);
    document.head.append(el('style', { textContent: `
      @property --gi-mr{syntax:'<percentage>';inherits:false;initial-value:0%}
      @keyframes gi-mf-fade{0%,22%{opacity:1}100%{opacity:0}}
      @keyframes gi-mf-wipe{0%,18%{clip-path:inset(0 0 0 0)}100%{clip-path:inset(0 0 0 100%)}}
      @keyframes gi-mf-wipev{0%,18%{clip-path:inset(0 0 0 0)}100%{clip-path:inset(100% 0 0 0)}}
      @keyframes gi-mf-iris{0%,15%{--gi-mr:0%}100%{--gi-mr:78%}}
      @keyframes gi-mf-blur{0%,20%{opacity:1;backdrop-filter:blur(22px)}100%{opacity:0;backdrop-filter:blur(0)}}
      @keyframes gi-mf-name{0%{opacity:0;transform:translateY(8px)}25%,60%{opacity:1;transform:none}100%{opacity:0}}
      #gi-mapfx{position:fixed;left:0;top:0;right:0;bottom:0;z-index:99996;pointer-events:none;display:none}
      #gi-mapfx-n{position:fixed;left:0;right:0;top:42%;text-align:center;z-index:99997;pointer-events:none;display:none;color:#fff;font-weight:bold;text-shadow:0 0 10px #000,0 2px 4px #000;letter-spacing:2px}` }));
    const ov = el('div', { id: 'gi-mapfx' }), nm = el('div', { id: 'gi-mapfx-n' });
    document.body.append(ov, nm);
    let t = 0;
    function play(name) {
      const d = Math.max(200, Number(cfg.dur) || 700), c = cfg.color;
      ov.style.cssText = ''; ov.style.display = 'block'; ov.style.animation = 'none'; void ov.offsetWidth;
      const a = { fade: 'gi-mf-fade', wipe: 'gi-mf-wipe', wipev: 'gi-mf-wipev', iris: 'gi-mf-iris', blur: 'gi-mf-blur' }[cfg.style] || 'gi-mf-fade';
      ov.style.background = cfg.style === 'iris' ? `radial-gradient(circle at 50% 50%,transparent var(--gi-mr),${c} calc(var(--gi-mr) + 1%))` : cfg.style === 'blur' ? 'rgba(0,0,0,.15)' : c;
      ov.style.animation = `${a} ${d}ms ease-in-out forwards`;
      if (cfg.name && name) { nm.textContent = name; nm.style.fontSize = cfg.nameSize + 'px'; nm.style.display = 'block'; nm.style.animation = 'none'; void nm.offsetWidth; nm.style.animation = `gi-mf-name ${d + 300}ms ease-out forwards`; }
      clearTimeout(t); t = setTimeout(() => { ov.style.display = 'none'; nm.style.display = 'none'; }, d + 350);
    }
    let last = null;
    setInterval(() => { try { const m = safe(() => W.Engine.map.d, null), id = m && m.id; if (id == null) return; if (last !== null && id !== last && on()) play(m.name || ''); last = id; } catch (e) { /* */ } }, 150);
    const root = el('div');
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Po wejściu na nową mapę pokazuje krótką animację i (opcjonalnie) jej nazwę. Tylko wizualne – nie wpływa na grę.'),
      uiSel(cfg, 'style', 'Styl', [['fade', 'ściemnienie'], ['iris', 'irys (okrąg się rozszerza)'], ['wipe', 'zasłona w bok'], ['wipev', 'zasłona w dół'], ['blur', 'rozmycie']], save),
      uiRng(cfg, 'dur', 'Czas trwania', 300, 2000, 50, save, null, ' ms'), uiCol(cfg, 'color', 'Kolor', save), uiChk(cfg, 'name', 'Pokaż nazwę mapy', save), uiRng(cfg, 'nameSize', 'Wielkość nazwy', 16, 64, 2, save, null, ' px'),
      el('button', { textContent: '▶ Podgląd', style: 'margin-top:6px', onclick: () => play('Smocza Jaskinia') }));
    root.apply = () => {}; root.test = () => play('Smocza Jaskinia');
    return root;
  }

  // ===== Zegar =====
  function buildClockView(on) {
    const cfg = Object.assign({ sec: true, date: false, size: 20, color: '#ffffff', bg: 45, font: '', lock: false, x: null, y: 8 }, readLS('gi_clock_cfg_v1', {}));
    const save = () => { writeLS('gi_clock_cfg_v1', cfg); apply(); };
    const box = el('div', { id: 'gi-clock', title: 'Przeciągnij, aby przesunąć' });
    document.body.append(box);
    const p2 = n => String(n).padStart(2, '0');
    function tick() { if (!on()) return; const d = new Date(); box.textContent = (cfg.date ? p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + ' ' : '') + p2(d.getHours()) + ':' + p2(d.getMinutes()) + (cfg.sec ? ':' + p2(d.getSeconds()) : ''); }
    function apply() {
      if (!on()) { box.style.display = 'none'; return; }
      if (cfg.x == null) cfg.x = Math.max(8, innerWidth - 170);
      box.style.cssText = `position:fixed;left:${cfg.x}px;top:${cfg.y}px;z-index:99300;padding:2px 10px;border-radius:8px;font:bold ${cfg.size}px ${cfg.font ? '"' + cfg.font.replace(/["';{}\\]/g, '') + '",' : ''}Consolas,monospace;color:${cfg.color};background:rgba(0,0,0,${cfg.bg / 100});text-shadow:0 0 4px #000;user-select:none;cursor:${cfg.lock ? 'default' : 'move'};touch-action:none;display:block`;
      tick();
    }
    giDrag(box, cfg, () => { writeLS('gi_clock_cfg_v1', cfg); }, () => cfg.lock);
    setInterval(() => { try { tick(); } catch (e) { /* */ } }, 500);
    const root = el('div');
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Mały zegar z twoją lokalną godziną. Przeciągnij go myszą w dowolne miejsce.'),
      uiChk(cfg, 'sec', 'Pokaż sekundy', save), uiChk(cfg, 'date', 'Pokaż datę', save), uiRng(cfg, 'size', 'Wielkość', 12, 48, 1, save, null, ' px'), uiCol(cfg, 'color', 'Kolor', save), uiRng(cfg, 'bg', 'Tło', 0, 90, 5, save, null, '%'),
      uiSel(cfg, 'font', 'Czcionka', [['', 'domyślna (cyfry stałej szerokości)'], ...CH_FONTS.sys.map(f => [f, f])], save), uiChk(cfg, 'lock', 'Zablokuj pozycję', save),
      el('button', { textContent: 'Przywróć pozycję', style: 'margin-top:6px', onclick: () => { cfg.x = Math.max(8, innerWidth - 170); cfg.y = 8; save(); } }));
    root.apply = apply; apply();
    return root;
  }

  // ===== Profile wyglądu =====
  const PROF_KEYS = [...Object.keys(SHARE_KEYS), 'gi_theme_v1', 'gi_layer_v1'];
  function buildProfilesView(on) {
    const PK = 'gi_prof_v1';
    const load = () => { const v = readLS(PK, []); return Array.isArray(v) ? v : []; }, store = l => writeLS(PK, l);
    const snap = () => { const o = {}; PROF_KEYS.forEach(k => { try { o[k] = lsGet(k); } catch (e) { o[k] = null; } }); return o; };
    const apply = data => { PROF_KEYS.forEach(k => { const v = data[k]; try { if (typeof v === 'string') lsSet(k, v); else lsDel(k); } catch (e) { /* */ } }); };
    const msg = el('div', { style: 'color:#ffd54f;min-height:16px;margin:4px 0' });
    const list = el('div'), nameIn = isolate(el('input', { type: 'text', placeholder: 'Nazwa profilu, np. „Zimowy”', style: 'width:100%;box-sizing:border-box;margin:4px 0' }));
    const code = isolate(el('textarea', { rows: 3, placeholder: 'Tu pojawi się kod profilu do skopiowania, albo wklej cudzy kod i kliknij „Importuj”.', style: 'width:100%;box-sizing:border-box;font-size:10px' }));
    function render() {
      const l = load();
      list.replaceChildren(...(l.length ? l.map((p, i) => el('div', { style: 'display:flex;gap:4px;align-items:center;margin:3px 0;padding:3px 5px;border:1px solid #2b6c8a;border-radius:6px;background:#0c2431' },
        el('b', { textContent: p.n, style: 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }),
        el('button', { textContent: '▶ Zastosuj', title: 'Ustawia ten wygląd i odświeża grę', onclick: () => { apply(p.d); msg.textContent = 'Zastosowano „' + p.n + '”. Odświeżam grę…'; setTimeout(() => location.reload(), 700); } }),
        el('button', { textContent: '💾', title: 'Nadpisz ten profil obecnym wyglądem', onclick: () => { p.d = snap(); store(l); msg.textContent = 'Zapisano obecny wygląd w „' + p.n + '”.'; } }),
        el('button', { textContent: '📋', title: 'Pokaż kod do udostępnienia', onclick: () => { code.value = JSON.stringify({ n: p.n, d: p.d }); code.select(); msg.textContent = 'Kod gotowy – skopiuj go (Ctrl+C) i wyślij komuś.'; } }),
        el('button', { textContent: '🗑', title: 'Usuń profil', onclick: () => { l.splice(i, 1); store(l); render(); } }))) : [el('div', { style: 'color:#90a4ae' }, 'Brak profili. Ustaw wygląd dodatków i zapisz go poniżej.')]));
    }
    const root = el('div');
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' },
      el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Profil zapamiętuje włączenie i ustawienia wszystkich dodatków wizualnych (aury, tło, motyw, czcionka, ramki, nicki, kursor, paski…). Zastosowanie profilu odświeża grę.'),
      nameIn, el('button', { textContent: '💾 Zapisz obecny wygląd jako nowy profil', onclick: () => { const n = nameIn.value.trim().slice(0, 40); if (!n) { msg.textContent = 'Wpisz nazwę profilu.'; return; } const l = load(); l.push({ n, d: snap() }); store(l); nameIn.value = ''; msg.textContent = 'Zapisano profil „' + n + '”.'; render(); } }),
      msg, list, el('div', { style: 'margin-top:8px;font-weight:bold' }, 'Udostępnianie'), code,
      el('button', { textContent: '⬇ Importuj kod', style: 'margin-top:4px', onclick: () => { try { const o = JSON.parse(code.value); if (!o || typeof o.n !== 'string' || !o.d || typeof o.d !== 'object') throw 0; const d = {}; PROF_KEYS.forEach(k => { d[k] = typeof o.d[k] === 'string' && o.d[k].length < 200000 ? o.d[k] : null; }); const l = load(); l.push({ n: String(o.n).slice(0, 40), d }); store(l); code.value = ''; msg.textContent = 'Zaimportowano profil „' + o.n + '”.'; render(); } catch (e) { msg.textContent = 'To nie wygląda na poprawny kod profilu.'; } } }));
    root.apply = render; render();
    return root;
  }

  // ===== Wygląd HUD i walki (CSS na prawdziwych elementach gry) =====
  function buildHudFxView(on) {
    const cfg = Object.assign({
      pScale: 100, pGfx: 100, gHue: 0, gScale: 100, hideLag: false,
      hpSize: 0, hpHide: false, expSize: 0, ttlHide: false, expCol: '',
      hudOp: 100, hudHide: false, barBg: 100, slotOp: 100,
      bScale: 100, logSize: 0, logDim: 0, bBorder: 100, bBright: 100,
      tScale: 100, tCompact: false, tCur: true, tgt: 'pulse', dis: true,
      sides: false, hpH: 0, hideWatch: false, hideNight: false, tgtCol: '#ffd54f'
    }, readLS('gi_hudfx_cfg_v1', {}));
    const save = () => { writeLS('gi_hudfx_cfg_v1', cfg); apply(); };
    const st = document.createElement('style'); st.id = 'gi-hudfx-css'; document.head.append(st);
    function css() {
      if (!on()) return '';
      const o = [], n = v => Number(v) || 0;
      const P = 'html .bottom-panel-of-bottom-positioner', GL = 'html .hp-indicator-wrapper';
      if (n(cfg.pScale) !== 100) o.push(`${P}{transform:scale(${cfg.pScale / 100}) !important;transform-origin:50% 100% !important}`);
      if (n(cfg.pGfx) !== 100) o.push(`html .bottom-panel-graphic{opacity:${cfg.pGfx / 100} !important}`);
      if (n(cfg.gHue)) o.push(`html .hp-indicator .blood{filter:hue-rotate(${cfg.gHue}deg) saturate(1.15) !important}`);
      if (n(cfg.gScale) !== 100) o.push(`${GL}{transform:scale(${cfg.gScale / 100}) !important;transform-origin:50% 100% !important}`);
      if (cfg.hideLag) o.push('html .lagmeter{display:none !important}');
      if (n(cfg.hpSize)) o.push(`html .hp-indicator .hpp .value{font-size:${cfg.hpSize}px !important}`);
      if (cfg.hpHide) o.push('html .hp-indicator .hpp .value{visibility:hidden !important}');
      if (n(cfg.expSize) || cfg.expCol) o.push(`html .pointer-exp,html .pointer-ttl{${cfg.expSize ? `font-size:${cfg.expSize}px !important;` : ''}${cfg.expCol ? `color:${cfg.expCol} !important;` : ''}}`);
      if (cfg.ttlHide) o.push('html .pointer-ttl,html .pointer-ttl-graphic{visibility:hidden !important}');
      if (n(cfg.hudOp) !== 100) o.push(`html .hud-container{opacity:${cfg.hudOp / 100} !important}`);
      if (cfg.hudHide) o.push('html .hud-container{visibility:hidden !important}');
      if (n(cfg.barBg) !== 100) o.push(`html .bottom.positioner>.bg{opacity:${cfg.barBg / 100} !important}`);
      if (n(cfg.slotOp) !== 100) o.push(`html .bottom-panel-of-bottom-positioner .usable-slot{opacity:${cfg.slotOp / 100} !important}`);
      const BC = 'html .battle-controller';
      if (n(cfg.bScale) !== 100) o.push(`${BC}{transform:scale(${cfg.bScale / 100}) !important;transform-origin:50% 100% !important}`);
      if (n(cfg.logSize)) o.push(`${BC} .battle-msg{font-size:${cfg.logSize}px !important;line-height:1.25 !important}`);
      if (n(cfg.logDim)) o.push(`${BC} .battle-content .scroll-pane{background:rgba(0,0,0,${cfg.logDim / 100}) !important;border-radius:4px}`);
      if (n(cfg.bBorder) !== 100) o.push(`${BC} .battle-border,${BC} .bottom-graphic{opacity:${cfg.bBorder / 100} !important}`);
      if (n(cfg.bBright) !== 100) o.push(`html .battle-background{filter:brightness(${cfg.bBright / 100}) !important}`);
      if (n(cfg.tScale) !== 100) o.push(`html .turn-prediction{transform:scale(${cfg.tScale / 100}) !important;transform-origin:100% 0 !important}`);
      if (cfg.tCompact) o.push('html .turn-prediction__av{display:none !important}');
      if (cfg.tCur) o.push('@keyframes gi-hf-cur{from{box-shadow:0 0 0 1px #ffd54f,0 0 4px #ffd54f66}to{box-shadow:0 0 0 2px #ffd54f,0 0 12px #ffd54f}}html .turn-prediction__item:first-child{animation:gi-hf-cur .8s ease-in-out infinite alternate;border-radius:4px}');
      if (cfg.sides) o.push('html .battle-area .one-warrior--npc{filter:drop-shadow(0 0 3px #ff3b3b) !important}html .battle-area .one-warrior:not(.one-warrior--npc){filter:drop-shadow(0 0 3px #3bff6a) !important}');
      const tc = String(cfg.tgtCol || '#ffd54f').replace(/[^#0-9a-fA-F]/g, '');
      if (cfg.tgt === 'glow') o.push(`html .battle-area .one-warrior.selected{filter:drop-shadow(0 0 4px ${tc}) drop-shadow(0 0 10px ${tc}) !important}`);
      else if (cfg.tgt === 'pulse') o.push(`@keyframes gi-hf-sel{from{filter:drop-shadow(0 0 2px ${tc}) drop-shadow(0 0 4px ${tc})}to{filter:drop-shadow(0 0 6px ${tc}) drop-shadow(0 0 14px ${tc})}}html .battle-area .one-warrior.selected{animation:gi-hf-sel .7s ease-in-out infinite alternate !important}`);
      if (n(cfg.hpH)) o.push(`html .battle-area .stat-bar{height:${cfg.hpH}px !important}`);
      if (cfg.dis) o.push('html .battle-skill.disabled{opacity:.3 !important;filter:grayscale(1) !important}');
      if (cfg.hideWatch) o.push('html .battle-watch{display:none !important}');
      if (cfg.hideNight) o.push('html .battle-night2-layer{display:none !important}');
      return o.join('\n');
    }
    function apply() { st.textContent = css(); }
    const root = el('div');
    const D = t => el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, t);
    root.settingsBox = setTabs([
      ['Dolny pasek', [D('Zmienia wygląd dolnego paska z globem życia. Tylko kosmetyka.'), uiRng(cfg, 'pScale', 'Wielkość całego paska', 60, 140, 5, save, null, '%'), uiRng(cfg, 'pGfx', 'Widoczność tła paska', 0, 100, 5, save, null, '%'), uiRng(cfg, 'gHue', 'Kolor globu (obrót barwy)', 0, 360, 10, save, null, '°'), uiRng(cfg, 'gScale', 'Wielkość globu', 60, 160, 5, save, null, '%'), uiChk(cfg, 'hideLag', 'Ukryj wskaźnik laga', save)]],
      ['Napisy HUD', [D('Napisy na dolnym pasku: procent życia, exp i czas do poziomu.'), uiRng(cfg, 'hpSize', 'Rozmiar % życia na globie (0 = z gry)', 0, 40, 1, save, null, ' px'), uiChk(cfg, 'hpHide', 'Ukryj % życia na globie', save), uiRng(cfg, 'expSize', 'Rozmiar napisu expa (0 = z gry)', 0, 24, 1, save, null, ' px'), uiCol(cfg, 'expCol', 'Kolor napisów expa', save), uiChk(cfg, 'ttlHide', 'Ukryj czas do poziomu', save)]],
      ['Góra i boki', [D('Złoto, belka z przyciskami i sloty skrótów.'), uiRng(cfg, 'hudOp', 'Widoczność okienka złota', 0, 100, 5, save, null, '%'), uiChk(cfg, 'hudHide', 'Ukryj okienko złota', save), uiRng(cfg, 'barBg', 'Widoczność belki z przyciskami', 0, 100, 5, save, null, '%'), uiRng(cfg, 'slotOp', 'Widoczność slotów skrótów', 20, 100, 5, save, null, '%')]],
      ['Walka: okno', [D('Dolny panel walki: umiejętności, dziennik i przyciski.'), uiRng(cfg, 'bScale', 'Wielkość panelu walki', 60, 140, 5, save, null, '%'), uiRng(cfg, 'logSize', 'Rozmiar tekstu dziennika (0 = z gry)', 0, 22, 1, save, null, ' px'), uiRng(cfg, 'logDim', 'Ciemne tło dziennika', 0, 90, 5, save, null, '%'), uiRng(cfg, 'bBorder', 'Widoczność ramki panelu', 0, 100, 5, save, null, '%'), uiRng(cfg, 'bBright', 'Jasność tła areny', 30, 130, 5, save, null, '%')]],
      ['Walka: tury', [D('Kolejka tur po prawej oraz umiejętności.'), uiRng(cfg, 'tScale', 'Wielkość kolejki tur', 60, 160, 5, save, null, '%'), uiChk(cfg, 'tCompact', 'Kompaktowa kolejka (bez awatarów)', save), uiChk(cfg, 'tCur', 'Pulsująca ramka na aktualnej turze', save), uiChk(cfg, 'dis', 'Wyraźnie wygaszone niedostępne umiejętności', save)]],
      ['Walka: cele', [D('Postacie i potwory na arenie.'), uiSel(cfg, 'tgt', 'Zaznaczony cel', [['none', 'bez zmian'], ['glow', 'poświata'], ['pulse', 'pulsująca poświata']], save), uiCol(cfg, 'tgtCol', 'Kolor poświaty celu', save), uiChk(cfg, 'sides', 'Zielona poświata sojuszników, czerwona wrogów', save), uiRng(cfg, 'hpH', 'Grubość pasków życia (0 = z gry)', 0, 14, 1, save, null, ' px'), uiChk(cfg, 'hideWatch', 'Ukryj datę i godzinę w walce', save), uiChk(cfg, 'hideNight', 'Wyłącz nocną nakładkę w walce', save)]]
    ]);
    root.apply = apply; apply();
    return root;
  }

  // ===== Paski zdrowia i many =====
  function buildBarsView(on) {
    const cfg = Object.assign({ style: 'bar', w: 220, h: 18, hpCol: '#e53935', mpCol: '#2196f3', mpSrc: 'mana', showMp: true, text: 'both', trail: true, warn: true, warnPct: 30, vig: false, lock: false, x: null, y: null }, readLS('gi_bars_cfg_v1', {}));
    const save = () => { writeLS('gi_bars_cfg_v1', cfg); apply(); };
    document.head.append(el('style', { textContent: `
      #gi-bars{position:fixed;z-index:99400;display:flex;flex-direction:column;gap:5px;touch-action:none;user-select:none}
      #gi-bars.orbs{flex-direction:row;gap:12px;align-items:flex-end}
      .gi-br{position:relative;width:var(--w);height:var(--h);background:rgba(0,0,0,.62);border:2px solid rgba(0,0,0,.8);border-radius:var(--r,6px);overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.2)}
      .gi-br .t{position:absolute;left:0;top:0;bottom:0;width:var(--t);background:rgba(255,255,255,.55);transition:width .8s ease .35s}
      .gi-br .f{position:absolute;left:0;top:0;bottom:0;width:var(--p);background:linear-gradient(180deg,color-mix(in srgb,var(--c) 65%,#fff),var(--c) 50%,color-mix(in srgb,var(--c) 60%,#000));transition:width .25s}
      .gi-br .x{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;font:bold calc(var(--h)*.6) Arial,sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000,0 1px 2px #000;z-index:3;white-space:nowrap}
      .gi-br.seg::after{content:'';position:absolute;left:0;right:0;top:0;bottom:0;z-index:2;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(10% - 2px),rgba(0,0,0,.8) calc(10% - 2px),rgba(0,0,0,.8) 10%)}
      .gi-br.slim{height:calc(var(--h)*.45)}.gi-br.slim .x{display:none}
      .gi-br.orb{width:calc(var(--h)*3);height:calc(var(--h)*3);border-radius:50%}
      .gi-br.orb .t{top:auto;width:100%;height:var(--t);transition:height .8s ease .35s}
      .gi-br.orb .f{top:auto;width:100%;height:var(--p);background:linear-gradient(90deg,color-mix(in srgb,var(--c) 60%,#000),var(--c) 45%,color-mix(in srgb,var(--c) 65%,#fff) 70%,var(--c));transition:height .25s}
      .gi-br.orb::before{content:'';position:absolute;left:14%;top:8%;width:46%;height:30%;border-radius:50%;background:radial-gradient(ellipse,rgba(255,255,255,.55),transparent 70%);z-index:4}
      .gi-br.low{animation:gi-br-low .65s ease-in-out infinite alternate}
      @keyframes gi-br-low{from{box-shadow:0 0 0 1px rgba(255,255,255,.2)}to{box-shadow:0 0 12px 3px rgba(255,40,40,.95)}}
      #gi-bars-vig{position:fixed;left:0;top:0;right:0;bottom:0;z-index:99300;pointer-events:none;display:none}` }));
    const box = el('div', { id: 'gi-bars', title: 'Przeciągnij, aby przesunąć' }), vig = el('div', { id: 'gi-bars-vig' });
    document.body.append(box, vig);
    const mkRow = () => { const t = el('div', { className: 't' }), f = el('div', { className: 'f' }), x = el('div', { className: 'x' }), r = el('div', { className: 'gi-br' }, t, f, x); return { r, x, sig: '' }; };
    const rows = { hp: mkRow(), mp: mkRow() };
    const num = (...a) => { for (const v of a) { if (v !== undefined && v !== null && v !== '' && isFinite(Number(v))) return Number(v); } return null; };
    function vals() {
      const hd = safe(() => W.Engine.hero.d, null); if (!hd) return null;
      const ws = hd.warrior_stats || hd.stats || {}, mana = cfg.mpSrc === 'energy';
      // mana i energia istnieją tylko w walce – gra pokazuje je w .battle-bar (wartość w .values, wypełnienie w .inner)
      let mp = [null, null];
      const bar = document.querySelector('.battle-bar.' + (cfg.mpSrc === 'energy' ? 'energy' : 'mana'));
      if (bar) { const t = num(String((bar.querySelector('.values') || {}).textContent || '').replace(/\s/g, '')), inn = bar.querySelector('.inner'), ov = bar.querySelector('.bar-overflow'); let pc = null; if (inn && ov) { const a = inn.getBoundingClientRect().width, b = ov.getBoundingClientRect().width; if (b > 0) pc = Math.min(1, a / b); } if (t != null) mp = [t, pc && pc > 0.02 ? Math.round(t / pc) : t]; }
      return { hp: [num(hd.hp, ws.hp), num(hd.maxhp, ws.maxhp)], mp };
    }
    const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    function apply() {
      const orb = cfg.style === 'orb';
      if (!on()) { box.style.display = 'none'; vig.style.display = 'none'; return; }
      if (cfg.x == null) { cfg.x = 20; cfg.y = Math.max(40, innerHeight - 130); }
      box.className = orb ? 'orbs' : ''; box.style.cssText = `left:${cfg.x}px;top:${cfg.y}px;--w:${cfg.w}px;--h:${cfg.h}px;--r:${cfg.style === 'bar' || cfg.style === 'seg' ? 6 : 3}px;display:flex;cursor:${cfg.lock ? 'default' : 'move'}`;
      const list = [['hp', cfg.hpCol, true], ['mp', cfg.mpCol, cfg.showMp]].filter(x => x[2]);
      box.replaceChildren(...list.map(([k, c]) => { const R = rows[k]; R.r.className = 'gi-br ' + (cfg.style === 'bar' ? '' : cfg.style); R.r.style.setProperty('--c', c); R.sig = ''; return R.r; }));
      upd();
    }
    function upd() {
      if (!on()) return; const v = vals(); if (!v) return;
      let lowest = 1;
      ['hp', 'mp'].forEach(k => {
        if (k === 'mp' && !cfg.showMp) return; const R = rows[k], [cur, max] = v[k];
        if (cur == null || !max) { R.r.style.display = 'none'; return; } R.r.style.display = '';
        const p = Math.max(0, Math.min(100, cur / max * 100)), sig = cur + '/' + max + '|' + cfg.text + '|' + cfg.trail + '|' + cfg.warn;
        if (k === 'hp') lowest = p / 100;
        if (sig === R.sig) return; R.sig = sig;
        R.r.style.setProperty('--p', p.toFixed(1) + '%'); R.r.style.setProperty('--t', (cfg.trail ? p : 0).toFixed(1) + '%');
        R.x.textContent = cfg.text === 'none' ? '' : cfg.text === 'pct' ? Math.round(p) + '%' : cfg.text === 'val' ? fmt(cur) + ' / ' + fmt(max) : fmt(cur) + ' (' + Math.round(p) + '%)';
        R.r.classList.toggle('low', !!(cfg.warn && k === 'hp' && p <= cfg.warnPct));
      });
      const wp = cfg.warnPct / 100;
      if (cfg.vig && lowest < wp) { vig.style.display = 'block'; vig.style.background = `radial-gradient(ellipse at center,rgba(0,0,0,0) 50%,rgba(210,0,0,${((1 - lowest / wp) * 0.55).toFixed(2)}) 100%)`; } else vig.style.display = 'none';
    }
    giDrag(box, cfg, () => writeLS('gi_bars_cfg_v1', cfg), () => cfg.lock);
    setInterval(() => { try { upd(); } catch (e) { /* */ } }, 150);
    const out = isolate(el('textarea', { readOnly: true, rows: 6, style: 'width:100%;box-sizing:border-box;font-size:10px;display:none' }));
    const root = el('div');
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' }, el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Własne, ładniejsze paski życia i many w dowolnym miejscu ekranu (przeciągnij myszą). Czysto wizualne: odczytują te same wartości, które pokazuje gra.'),
      uiSel(cfg, 'style', 'Wygląd', [['bar', 'pasek'], ['seg', 'pasek segmentowany'], ['slim', 'cienki pasek'], ['orb', 'kule']], save), uiRng(cfg, 'w', 'Szerokość', 100, 420, 10, save, null, ' px'), uiRng(cfg, 'h', 'Wysokość', 10, 40, 1, save, null, ' px'),
      uiCol(cfg, 'hpCol', 'Kolor życia', save), uiChk(cfg, 'showMp', 'Pokaż drugi pasek (mana / energia – tylko w walce)', save), uiSel(cfg, 'mpSrc', 'Drugi pasek pokazuje', [['mana', 'manę'], ['energy', 'energię']], save), uiCol(cfg, 'mpCol', 'Kolor many / energii', save),
      uiSel(cfg, 'text', 'Napis', [['both', 'wartość i procent'], ['val', 'wartość / maksimum'], ['pct', 'sam procent'], ['none', 'brak']], save),
      uiChk(cfg, 'trail', 'Biały „ślad” po utracie życia', save), uiChk(cfg, 'warn', 'Pulsowanie przy niskim życiu', save), uiRng(cfg, 'warnPct', 'Próg niskiego życia', 10, 60, 5, save, null, '%'), uiChk(cfg, 'vig', 'Czerwone ściemnienie brzegów ekranu przy niskim życiu', save),
      uiChk(cfg, 'lock', 'Zablokuj pozycję', save), el('button', { textContent: 'Przywróć pozycję', style: 'margin-top:6px', onclick: () => { cfg.x = null; save(); } }),
      el('button', { textContent: '🧩 Diagnoza interfejsu: HUD i walka (wklej mi wynik)', style: 'display:block;margin-top:8px', title: 'Zapisuje strukturę dolnego paska, statystyk i okna walki. Kliknij raz zwykle, a drugi raz podczas walki.', onclick: () => {
        const out2 = [], own = n => n.closest('.gi-float,#gi-panel,#gi-bars,#gi-btn,#gi-clock,#gi-mapfx,#gi-mapfx-n,#gi-bars-vig,.gi-gtf,#gi-mo-canvas');
        out2.push('walka: ' + (safe(() => inBattle(), false) ? 'TAK' : 'nie') + ' | viewport ' + innerWidth + 'x' + innerHeight);
        const E = safe(() => W.Engine, null) || {};
        out2.push('Engine: ' + Object.keys(E).slice(0, 80).join(','));
        out2.push('Engine.hero: ' + Object.keys(safe(() => E.hero, {}) || {}).slice(0, 80).join(','));
        const vis = [...document.querySelectorAll('body *')].filter(n => { if (own(n)) return false; const r = n.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const own2 = [...n.childNodes].filter(c => c.nodeType === 3).map(c => c.textContent).join('').trim(); return r.bottom > innerHeight - 280 || /^[\d.,\s\/]+%?$/.test(own2) && own2.length > 0 || /battle|fight|exp|hud|stats|hp|health|life|skill|spell|log/i.test(String(n.className && n.className.baseVal === undefined ? n.className : '')); });
        out2.push('widocznych elementów: ' + vis.length);
        vis.slice(0, 420).forEach(n => { const r = n.getBoundingClientRect(), cs = getComputedStyle(n), t = [...n.childNodes].filter(c => c.nodeType === 3).map(c => c.textContent).join('').trim().slice(0, 28), bg = cs.backgroundImage !== 'none' ? ' bg=' + cs.backgroundImage.replace(/url\(\"?/, '').slice(0, 70) : ''; out2.push(n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + '.' + String(n.className && n.className.baseVal === undefined ? n.className : '').trim().split(/\s+/).join('.') + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + cs.position + (t ? ' "' + t + '"' : '') + bg + (n.parentElement ? ' <' + String(n.parentElement.className).trim().split(/\s+/)[0] : '')); });
        const hd = safe(() => W.Engine.hero.d, {}) || {}; const o = {}; Object.keys(hd).forEach(k => { const v = hd[k]; if (typeof v === 'number' || (typeof v === 'string' && v.length < 24)) o[k] = v; });
        out2.push('--- hero.d: ' + JSON.stringify(o));
        out.value = out2.slice(0, 700).join('\n'); out.style.display = 'block'; out.rows = 10; out.select(); } }),
      el('button', { textContent: '🔍 Diagnoza (wklej mi wynik, jeśli paski są puste)', style: 'display:block;margin-top:8px', onclick: () => { const hd = safe(() => W.Engine.hero.d, {}) || {}, o = {}; Object.keys(hd).forEach(k => { const v = hd[k]; if (/hp|mana|energy|life|max|stat|lvl/i.test(k) && (typeof v === 'number' || typeof v === 'string' || (v && typeof v === 'object'))) o[k] = typeof v === 'object' ? JSON.stringify(v).slice(0, 200) : v; }); out.value = JSON.stringify(o, null, 1); out.style.display = 'block'; out.select(); } }), out);
    root.apply = apply; apply();
    return root;
  }

  const GF_WEB = ['Cinzel', 'MedievalSharp', 'Almendra', 'Philosopher', 'Oswald', 'Raleway', 'Quicksand', 'Exo 2', 'Orbitron', 'Press Start 2P', 'Caveat', 'Bitter', 'Rubik', 'Fira Sans', 'Noto Sans'];
  // ===== Czcionka gry =====
  const GF_ON_KEY = 'gi_gf_on_v1', GF_CFG_KEY = 'gi_gf_cfg_v1';
  let gfEnabled = (() => { try { return lsGet(GF_ON_KEY) === '1'; } catch (e) { return false; } })();
  function buildGameFontView() {
    const cfg = Object.assign({ font: '', bold: false, outline: false, ls: 0, ui: true, tips: true, addons: false, chat: false }, readLS(GF_CFG_KEY, {}));
    const save = () => { writeLS(GF_CFG_KEY, cfg); apply(); };
    const style = document.createElement('style'); style.id = 'gi-gf-css'; document.head.append(style);
    const isWeb = f => CH_FONTS.web.includes(f) || GF_WEB.includes(f);
    const loadWeb = f => { if (!isWeb(f)) return; const id = 'gi-gf-font-' + f.replace(/\W+/g, ''); if (document.getElementById(id)) return; const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(f).replace(/%20/g, '+') + ':wght@400;700&display=swap&subset=latin-ext'; document.head.append(l); };
    const NOT = ':not(canvas):not(img):not(svg):not(i):not([class*="icon"]):not([class*="Icon"])';
    const css = () => {
      if (!gfEnabled || !(cfg.font || cfg.bold || cfg.outline || cfg.ls)) return '';
      const f = [];
      if (cfg.font) f.push(`font-family:"${cfg.font.replace(/["';{}\\]/g, '')}",sans-serif !important`);
      if (cfg.bold) f.push('font-weight:bold !important');
      if (cfg.ls) f.push(`letter-spacing:${cfg.ls / 10}px !important`);
      if (cfg.outline) f.push('text-shadow:1px 0 #000,-1px 0 #000,0 1px #000,0 -1px #000 !important');
      const sel = [];
      if (cfg.ui) sel.push(`html .interface-layer ${NOT}`, `html .interface-layer`);
      if (cfg.tips) sel.push(`html .tip-layer ${NOT}`, `html .tip-layer`);
      if (cfg.addons) sel.push(`html .gi-float ${NOT}`, `html #gi-panel ${NOT}`);
      if (cfg.chat) sel.push(`html .new-chat-window ${NOT}`);
      return sel.length ? `${sel.join(',')}{${f.join(';')}}` : '';
    };
    function apply() { if (gfEnabled && cfg.font) loadWeb(cfg.font); style.textContent = css(); updPrev(); }
    const fontSel = isolate(el('select', {}));
    fontSel.append(el('option', { value: '', textContent: 'Domyślna (z gry)' }));
    const g1 = el('optgroup', { label: 'Systemowe' }), g2 = el('optgroup', { label: 'Z internetu (Google Fonts, ładują się po wyborze)' });
    CH_FONTS.sys.forEach(f => g1.append(fontOpt(f))); [...CH_FONTS.web, ...GF_WEB].forEach(f => g2.append(fontOpt(f)));
    fontSel.append(g1, g2); ['mousedown', 'focus'].forEach(ev => fontSel.addEventListener(ev, () => loadFontPreviews([...CH_FONTS.web, ...GF_WEB])));
    const known = [...CH_FONTS.sys, ...CH_FONTS.web, ...GF_WEB];
    fontSel.value = known.includes(cfg.font) ? cfg.font : '';
    const fontIn = isolate(el('input', { type: 'text', placeholder: 'lub wpisz własną nazwę czcionki', value: known.includes(cfg.font) ? '' : cfg.font })); fontIn.style.cssText = 'width:100%;box-sizing:border-box;margin:3px 0';
    fontSel.addEventListener('change', () => { cfg.font = fontSel.value; fontIn.value = ''; save(); });
    fontIn.addEventListener('change', () => { if (fontIn.value.trim()) { cfg.font = fontIn.value.trim(); fontSel.value = ''; } save(); });
    const prev = el('div', { style: 'margin:6px 0;padding:6px;background:#0008;border:1px solid #fff3;border-radius:4px' }, 'Podgląd: Smocza Jaskinia — poziom 245, ątęśćżźółń 0123456789');
    function updPrev() { prev.style.fontFamily = cfg.font ? `"${cfg.font.replace(/["';{}\\]/g, '')}",sans-serif` : ''; prev.style.fontWeight = cfg.bold ? 'bold' : ''; prev.style.letterSpacing = cfg.ls ? cfg.ls / 10 + 'px' : ''; prev.style.textShadow = cfg.outline ? '1px 0 #000,-1px 0 #000,0 1px #000,0 -1px #000' : ''; }
    const mkC = (key, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[key] })); c.addEventListener('change', () => { cfg[key] = c.checked; save(); }); return el('label', { style: 'display:block;cursor:pointer;margin:2px 0' }, c, ' ' + label); };
    const ls = isolate(el('input', { type: 'range', min: -5, max: 20, step: 1, value: cfg.ls, style: 'flex:1' })), lsV = el('span', { style: 'min-width:46px;text-align:right;color:#aaa' });
    const showLs = () => { lsV.textContent = cfg.ls ? (cfg.ls / 10) + ' px' : 'z gry'; }; ls.addEventListener('input', () => { cfg.ls = Number(ls.value); showLs(); save(); }); showLs();
    const root = el('div');
    root.settingsBox = el('div', { style: 'padding:6px;font-size:12px' },
      el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Zmienia czcionkę napisów w oknach gry, podpowiedziach i (opcjonalnie) w naszych dodatkach i na czacie. Napisy rysowane bezpośrednio na mapie (np. nicki graczy) są częścią obrazu gry i się nie zmieniają.'),
      el('div', {}, 'Czcionka: ', fontSel), fontIn, prev,
      mkC('ui', 'Okna i interfejs gry'), mkC('tips', 'Podpowiedzi (przedmioty, umiejętności)'), mkC('chat', 'Czat (nadpisuje się ustawieniami „Zmieniacza czatu”, jeśli jest włączony)'), mkC('addons', 'Okna naszych dodatków'),
      mkC('bold', 'Pogrubienie'), mkC('outline', 'Czarny obrys liter (lepsza czytelność)'),
      el('div', { style: 'display:flex;align-items:center;gap:6px;margin:4px 0' }, el('span', { style: 'min-width:92px' }, 'Odstęp liter'), ls, lsV));
    root.test = () => apply(); root.apply = apply; root.stop = () => apply();
    apply();
    return root;
  }

  const DM_ON_KEY = 'gi_dmg_on_v1', DM_CFG_KEY = 'gi_dmg_cfg_v1';
  let dmEnabled = (() => { try { return lsGet(DM_ON_KEY) === '1'; } catch (e) { return false; } })();
  const DM_KINDS = [['dmg', 'Obrażenia', '#ffffff'], ['crit', 'Krytyki', '#ffd54f'], ['dot', 'Krwawienie i rany', '#ef5350'], ['heal', 'Leczenie / regeneracja', '#69f0ae'], ['bonus', 'Siła uderzenia i bonusy', '#ff9800'], ['block', 'Osłona i unik', '#90caf9'], ['combo', 'Kombinacje', '#ce93d8']];
  const DM_ELEM = { fire: ['🔥', '#ff7a2f', /ogie[ńn]|ognist|płomie|pożog|żar/i], frost: ['❄', '#7fd8ff', /zimn|lod[ouz]|lód|mróz|mroź|zamroz/i], lightning: ['⚡', '#ffe94d', /błyskaw|piorun|elektr|wyładowa|burz/i], poison: ['☠', '#8bdc3a', /truciz|jad|zatru|toksycz/i], light: ['✦', '#fff3b0', /świat|święt|blask/i], dark: ['☾', '#b388ff', /cie[ńn]|mrok|ciemn|nekro/i], arcane: ['✺', '#e06bff', /magiczn\w+ obra|arkan/i] };
  function buildDmgView() {
    const PW = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
    const cfg = Object.assign({ on: { dmg: true, crit: true, dot: true, heal: true, bonus: true, block: true, combo: true }, colors: {}, elem: true, elemColor: true, size: 1, dur: 1.4, rise: 1, anim: 'float', who: 'all', scale: true, fmt: 'full', font: 'Impact, Arial Black, sans-serif', burst: true, pos: 'target', max: 40 }, readLS(DM_CFG_KEY, {}));
    cfg.on = Object.assign({ dmg: true, crit: true, dot: true, heal: true, bonus: true, block: true, combo: true }, cfg.on); cfg.colors = Object.assign({}, cfg.colors);
    const save = () => writeLS(DM_CFG_KEY, cfg);
    const box = document.createElement('div'); box.id = 'gi-dmg'; box.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:99500';
    document.body.append(box);
    const done = new WeakSet(), tcache = new Map(), stack = new Map(), lastEv = [], lastRaw = [], fcap = new Map();
    const nameOf0 = o => { const d = o.d && typeof o.d === 'object' ? o.d : o, nm = d.nick || d.name || o.nick || o.name; return typeof nm === 'string' && nm.length > 1 && nm.length < 40 ? nm : ''; };
    let discN = 0;
    const capPos = name => { const c = fcap.get(name); if (!c || performance.now() - c.t > 1500 || !c.cw) return null; const g = document.querySelector('#GAME_CANVAS') || document.querySelector('.game-layer'); if (!g) return null; const r = g.getBoundingClientRect(), sc = r.width / c.cw; return { x: r.left + c.x * sc, y: r.top + (c.top + (c.bot - c.top) * .1) * sc, found: true }; };
    let maxSeen = 1, pendHit = null;
    const seen = new Map(), sigSeen = new Map(), lanes = new Map();
    const me = () => { try { const h = PW.Engine && PW.Engine.hero && PW.Engine.hero.d; return h && h.nick || ''; } catch (e) { return ''; } };
    const num = s => Number(String(s).replace(/[^\d]/g, '')) || 0;
    const fmtN = n => cfg.fmt === 'short' && n >= 1000 ? (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'k') : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const clean = s => String(s || '').replace(/[:,.\-+]+$/g, '').replace(/^[\s:,.\-+]+/, '').trim();
    const kcol = k => cfg.colors[k] || DM_KINDS.find(x => x[0] === k)[2];
    const elemOf = t => { if (!cfg.elem) return null; const s = t.replace(/odporno[śs][^\n.]*/gi, ''); for (const k in DM_ELEM) if (DM_ELEM[k][2].test(s)) return k; return null; };
    const RX = {
      taken1: /(-?\d[\d\s.]*)\s*obra[żz]e[ńn]\s+otrzyma[łl](?:\(a\))?\s+([^\n()%]+?)\s*\(/g,
      taken2: /([^\n()%]+?)\s*\(\s*[\d.,]+%\s*\)\s*otrzyma[łl](?:\(a\))?\s*((?:[-−–]\s*\d[\d\s.]*?\s*)+)\s*obra[żz]e[ńn]/g,
      dot: /([^\n()%]+?)\s*\(\s*[\d.,]+%\s*\)\s*:\s*(\d[\d\s.]*)\s*obra[żz]e[ńn]\s+(?:od|po)\s+([^\n.]+)/g,
      heal1: /Przywr[óo]cono\s+(\d[\d\s.]*)\s*punkt[óo]w\s+[żz]ycia\s+([^\n()%]+?)\s*\(/g,
      heal2: /([^\n()%]+?)\s*\(\s*[\d.,]+%\s*\)\s*:[^\n]*?zregenerowano\s+(\d[\d\s.]*)\s*punkt/gi,
      hit: /([^\n()%]+?)\s*\(\s*[\d.,]+%\s*\)\s*uderzy[łl](?:a)?\s+z\s+si[łl]ą\s*\+?(\d[\d\s.]*)(?:\s*\+\s*(\d[\d\s.]*))?/g,
      dodge: /([^\n()%]+?)\s*(?:\(\s*[\d.,]+%\s*\))?\s*(?:unik(?:n[ąa][łl]|n[ęe][łl]a)|uniknięto)/gi
    };
    const rowText = r => { const out = [], tw = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let t; while ((t = tw.nextNode())) { const v = t.nodeValue.replace(/ /g, ' ').trim(); if (v) out.push(v); } return out.join('\n') || (r.innerText || r.textContent || ''); };
    function parse(row) {
      const text = rowText(row).replace(/\r/g, '');
      if (text.length > 700) return [];
      const effs = []; text.replace(/(?:^|\n)\s*\+\s*([^\n+]+)/g, (_, t) => { t = t.trim(); if (t && !/^\d/.test(t) && !/kombinacja|niszczenie odporno/i.test(t)) effs.push(t); return ''; });
      const crit = effs.some(t => /cios krytyczny/i.test(t)) || /Cios krytyczny/i.test(text);
      const shield = /krytyczna os[łl]ona/i.test(text), comboM = text.match(/Kombinacja\s*x\s*(\d+)/i), skillM = text.match(/wykonuje\s+([^\n.]+)/i);
      const labels = effs.filter(t => !/cios krytyczny/i.test(t)).map(t => t.replace(/\s+/g, ' ').slice(0, 26)).slice(0, 2);
      const el0 = elemOf(effs.join(' ') + ' ' + (skillM ? skillM[1] : ''));
      const atkM = /([^\n()%]+?)\s*\(\s*[\d.,]+%\s*\)\s*uderzy[łl](?:a)?\s+z\s+si[łl]ą/.exec(text), skA = /([^\n()%]+?)\s*(?:\(\s*[\d.,]+%\s*\))?\s*wykonuje\s+([^\n.]+)/.exec(text), turnM = text.match(/\btur[aęy]\s*[:#]?\s*(\d+)/i);
      const meta = { text, attacker: atkM ? clean(atkM[1].replace(/^[\s\S]*\+\s*\d[\d.]*/, '')) : '', skill: skA ? clean(skA[2]).slice(0, 40) : '', skillActor: skA ? clean(skA[1]) : '', effs: effs.slice(0, 8), turn: turnM ? Number(turnM[1]) : 0 };
      if (!/obra[żz]e[ńn]|punkt[óo]w [żz]ycia|zregenerowano|unik/i.test(text)) return Object.assign([], { meta });
      const ev = [];
      let m;
      for (const re in RX) RX[re].lastIndex = 0;
      while ((m = RX.taken1.exec(text))) ev.push({ kind: crit ? 'crit' : 'dmg', amount: num(m[1]), target: clean(m[2]), elem: el0, shield });
      while ((m = RX.taken2.exec(text))) { const parts = m[2].replace(/\s+/g, ' ').split(/[-−–]/).map(num).filter(Boolean); if (!parts.length) continue; ev.push({ kind: crit ? 'crit' : 'dmg', amount: parts.reduce((a, b) => a + b, 0), parts: parts.length > 1 ? parts : null, target: clean(m[1].replace(/^[\s\S]*\+\s*\d[\d.]*/, '')), elem: el0, shield }); }
      while ((m = RX.dot.exec(text))) { const w = m[3] || ''; ev.push({ kind: 'dot', amount: num(m[2]), target: clean(m[1]), elem: /krwaw|ran|zranie/i.test(w) ? null : elemOf(w), label: /g[łl]ębok/i.test(w) ? 'głęboka rana' : /zranie/i.test(w) ? 'zranienie' : '' }); }
      while ((m = RX.heal1.exec(text))) ev.push({ kind: 'heal', amount: num(m[1]), target: clean(m[2]) });
      while ((m = RX.heal2.exec(text))) ev.push({ kind: 'heal', amount: num(m[2]), target: clean(m[1]), label: /ostatni ratunek/i.test(text) ? 'ostatni ratunek' : '' });
      while ((m = RX.dodge.exec(text))) { const t = clean(m[1]); if (t && t.length < 40 && !/obra/i.test(t)) ev.push({ kind: 'block', amount: 0, target: t, label: 'UNIK' }); }
      const dm = ev.filter(e => e.kind === 'dmg' || e.kind === 'crit');
      if (dm.length) { const last = dm[dm.length - 1]; if (comboM) last.combo = comboM[1]; if (labels.length) last.label = labels.join(' · '); if (skillM) dm[0].skill = clean(skillM[1]).slice(0, 28); }
      ev.meta = meta; return ev;
    }
    function anchor(name, row) {
      const now = performance.now();
      if (cfg.pos === 'target') { const cp = capPos(name); if (cp) return cp; }
      if (cfg.pos === 'target' && name && me() && name.toLowerCase() === me().toLowerCase()) { try { const hs = window.__giShared && window.__giShared.heroScreen && window.__giShared.heroScreen(); if (hs) return { x: hs.x, y: hs.y, found: true, hero: true }; } catch (e) {  } }
      const c = tcache.get(name);
      if (c && c.el.isConnected && now - c.t < 1500) { const r = c.el.getBoundingClientRect(); if (r.width > 0) return { x: r.left + r.width / 2, y: r.top + r.height * .3, found: true }; }
      let logRoot = row; for (let n = row; n && n !== document.body; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 4 && n.clientHeight > 40) { logRoot = n; break; }
      if (cfg.pos === 'target') {
        const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: t => { const v = t.nodeValue.trim(); return (v === name || (v.length < name.length + 14 && v.startsWith(name) && !/\p{L}/u.test(v.charAt(name.length) || ' '))) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
        let t; while ((t = tw.nextNode())) { const p = t.parentElement; if (!p || logRoot.contains(p) || p.closest(GI_OWN + ',.new-chat-window,script,style')) continue; const r = p.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight) { tcache.set(name, { el: p, t: now }); return { x: r.left + r.width / 2, y: r.top + r.height * .3, found: true }; } }
      }
      const g = document.querySelector('.game-layer'), r = g ? g.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
      return { x: r.left + r.width / 2, y: r.top + r.height * .38, found: false };
    }
    function chip(txt, color, size, extra) { const d = document.createElement('div'); d.textContent = txt; d.style.cssText = `position:absolute;left:0;top:0;white-space:nowrap;font:${extra || 'bold'} ${size}px ${cfg.font};color:${color};text-shadow:1px 0 #000,-1px 0 #000,0 1px #000,0 -1px #000,0 0 8px ${color}88;will-change:transform,opacity;opacity:0`; return d; }
    function anim(d, x, y, dx, dy, dur, delay, style, scl) {
      const s = scl || 1, A = [];
      if (style === 'arc') A.push({ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(${.6 * s})`, opacity: 0 }, { transform: `translate(${x + dx * .4}px,${y - 42 * cfg.rise}px) translate(-50%,-50%) scale(${1.15 * s})`, opacity: 1, offset: .25 }, { transform: `translate(${x + dx}px,${y + 10}px) translate(-50%,-50%) scale(${s})`, opacity: 0 });
      else if (style === 'bounce') A.push({ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(${.5 * s})`, opacity: 0 }, { transform: `translate(${x + dx * .3}px,${y - 40 * cfg.rise}px) translate(-50%,-50%) scale(${1.2 * s})`, opacity: 1, offset: .2 }, { transform: `translate(${x + dx * .55}px,${y - 6}px) translate(-50%,-50%) scale(${s})`, opacity: 1, offset: .45 }, { transform: `translate(${x + dx * .75}px,${y - 22 * cfg.rise}px) translate(-50%,-50%) scale(${s})`, opacity: 1, offset: .65 }, { transform: `translate(${x + dx}px,${y - 4}px) translate(-50%,-50%) scale(${s * .9})`, opacity: 0 });
      else if (style === 'pop') A.push({ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(0.2)`, opacity: 0 }, { transform: `translate(${x}px,${y - 6}px) translate(-50%,-50%) scale(${1.6 * s})`, opacity: 1, offset: .15 }, { transform: `translate(${x}px,${y - 10}px) translate(-50%,-50%) scale(${s})`, opacity: 1, offset: .3 }, { transform: `translate(${x + dx * .3}px,${y - 70 * cfg.rise}px) translate(-50%,-50%) scale(${s * .9})`, opacity: 0 });
      else if (style === 'shake') A.push({ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(${.7 * s})`, opacity: 0 }, ...[-9, 8, -6, 5, -3, 0].map((j, i) => ({ transform: `translate(${x + j}px,${y - (8 + i * 4) * cfg.rise}px) translate(-50%,-50%) scale(${(1.1 - i * .02) * s})`, opacity: 1, offset: .08 + i * .07 })), { transform: `translate(${x}px,${y - 60 * cfg.rise}px) translate(-50%,-50%) scale(${s})`, opacity: 0 });
      else A.push({ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(${.7 * s})`, opacity: 0 }, { transform: `translate(${x + dx * .3}px,${y - 18 * cfg.rise}px) translate(-50%,-50%) scale(${1.15 * s})`, opacity: 1, offset: .18 }, { transform: `translate(${x + dx}px,${y + dy * cfg.rise}px) translate(-50%,-50%) scale(${s})`, opacity: 0 });
      const a = d.animate(A, { duration: dur * 1000, delay: delay * 1000, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
      a.onfinish = () => d.remove();
    }
    function burst(x, y, color, size) {
      const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;border-radius:50%;border:3px solid ${color};box-shadow:0 0 16px ${color},inset 0 0 12px ${color};opacity:0`;
      box.append(d); const a = d.animate([{ transform: 'scale(.2)', opacity: .95 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 520, easing: 'ease-out' }); a.onfinish = () => d.remove();
      for (let i = 0; i < 9; i++) { const p = document.createElement('div'), ang = i / 9 * 6.283 + Math.random() * .4; p.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:5px;height:5px;border-radius:50%;background:${color};box-shadow:0 0 6px ${color}`; box.append(p); const r = 40 + Math.random() * 30; const b = p.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * r}px,${Math.sin(ang) * r}px) scale(.2)`, opacity: 0 }], { duration: 520 + Math.random() * 200, easing: 'ease-out' }); b.onfinish = () => p.remove(); }
    }
    function show(e) {
      if (!cfg.on[e.kind] || e.kind === 'bonus') return;
      const mine = me(), tm = e.target && mine && e.target.toLowerCase() === mine.toLowerCase();
      if (cfg.who === 'me' && !tm) return; if (cfg.who === 'others' && tm) return;
      if (box.childElementCount > cfg.max) box.firstChild.remove();
      const a = e._a || anchor(e.target, e.row || document.body);
      const nowL = performance.now(), key = Math.round(a.x / 40) + '|' + Math.round(a.y / 40); let arr = lanes.get(key); if (!arr) lanes.set(key, arr = []);
      let slot = arr.findIndex(t => t < nowL); if (slot < 0) slot = arr.length < 4 ? arr.length : (arr._r = ((arr._r || 0) + 1) % 4); arr[slot] = nowL + cfg.dur * 480;
      if (lanes.size > 40) for (const [kk, v] of lanes) if (v.every(t => t < nowL)) lanes.delete(kk);
      const x = a.x + (Math.random() - .5) * 14;
      const ei = e.elem ? DM_ELEM[e.elem] : null, base = e.kind === 'crit' ? 21 : e.kind === 'dot' ? 13 : e.kind === 'heal' ? 16 : 17;
      if (e.amount) maxSeen = Math.max(maxSeen * .995, e.amount);
      const rel = cfg.scale && e.amount ? .85 + .45 * Math.min(1, e.amount / maxSeen) : 1, sz = Math.round(base * cfg.size * rel);
      const y = a.y - slot * Math.round(sz * 1.3 + 4);
      const col = cfg.elemColor && ei && (e.kind === 'dmg' || e.kind === 'crit') ? ei[1] : kcol(e.kind);
      const style = e.kind === 'crit' ? (cfg.anim === 'float' ? 'pop' : cfg.anim) : (e.kind === 'heal' || e.kind === 'dot') ? 'float' : cfg.anim;
      let txt;
      if (e.kind === 'heal') txt = '+' + fmtN(e.amount); else if (e.kind === 'dot') txt = '-' + fmtN(e.amount); else if (e.kind === 'block') txt = e.label || 'BLOK'; else txt = '-' + fmtN(e.amount);
      if (ei && e.kind !== 'heal') txt = ei[0] + ' ' + txt;
      if (e.kind === 'crit') txt += '!';
      const d = chip('', col, sz); d.style.display = 'flex'; d.style.alignItems = 'baseline'; d.style.gap = Math.round(5 * cfg.size) + 'px';
      const main = document.createElement('span'); main.textContent = txt; d.append(main);
      const small = Math.max(10, Math.round(sz * .55));
      const add = (t, c, w) => { const q = document.createElement('span'); q.textContent = t; q.style.cssText = `font-size:${small}px;color:${c};font-weight:${w || 'bold'}`; d.append(q); };
      if (e.parts && cfg.on.bonus) { add(fmtN(e.parts[0]), '#4dd0e1'); for (let i = 1; i < e.parts.length; i++) add('+' + fmtN(e.parts[i]), kcol('bonus')); }
      else if (e.bonusA && cfg.on.bonus) { add('+' + fmtN(e.bonusA), '#4dd0e1'); if (e.bonusB) add('+' + fmtN(e.bonusB), kcol('bonus')); }
      if (e.combo && cfg.on.combo) add('x' + e.combo, kcol('combo'));
      if (e.shield && cfg.on.block) add('🛡', kcol('block'));
      if (e.label && e.kind !== 'block') add(e.label, e.kind === 'heal' ? kcol('heal') : '#ffab91', 'normal');
      if (e.skill && (e.kind === 'dmg' || e.kind === 'crit')) add(e.skill, '#cfd8dc', 'normal');
      if (!a.found && e.target) { const q = document.createElement('span'); q.textContent = e.target.slice(0, 14); q.style.cssText = `font-size:${small}px;color:#cfd8dc;font-weight:normal`; d.insertBefore(q, main); }
      box.append(d);
      const dx = (Math.random() < .5 ? -1 : 1) * (6 + Math.random() * 12), dy = e.kind === 'dot' ? 24 : e.kind === 'heal' ? -34 : -28;
      anim(d, x, y, dx, dy, cfg.dur, 0, style, e.kind === 'crit' ? 1.08 : 1);
      if (e.kind === 'crit' && cfg.burst) burst(x, y, col, 40 * cfg.size);
      lastEv.push({ ...e, row: undefined, _a: undefined, znalazlem_cel: a.found }); if (lastEv.length > 8) lastEv.shift();
    }
    let queue = [], qt = 0;
    const rowsOf = n => { const t = n.textContent || ''; if (t.length <= 500 || !n.children.length) return [n]; return [...n.children].flatMap(rowsOf); };
    const mo = new MutationObserver(ms => {
      if (!dmEnabled) return;
      for (const m of ms) for (const n of m.addedNodes) {
        if (n.nodeType !== 1 || n.closest(GI_OWN + ',#gi-dmg,.new-chat-window,.chat-message-wrapper')) continue;
        if (n.childElementCount > 80) continue; const t = n.textContent || ''; if (t.length < 8 || t.length > 4000 || !/obra[żz]e[ńn]|punkt[óo]w [żz]ycia|uderzy[łl]|unik/i.test(t)) continue;
        rowsOf(n).forEach(r => { if (!done.has(r)) { done.add(r); queue.push(r); } });
      }
      if (queue.length && !qt) qt = setTimeout(drain, 40);
    });
    function drain() {
      qt = 0; let rows = queue; queue = [];
      if (rows.length > 14) rows = rows.slice(-5);
      let i = 0; const evs = [], nowT = performance.now();
      rows.forEach(r => {
        if (!r.isConnected) return;
        const raw = rowText(r).replace(/\n/g, ' | ').slice(0, 300); let ev = [];
        const sig = raw.replace(/\s+/g, ' ').trim();
        if (sigSeen.has(sig) && nowT - sigSeen.get(sig) < 120000) return;
        sigSeen.set(sig, nowT);
        try { ev = parse(r); } catch (e) {  }
        if (!ev.length) { if (/obra[żz]e[ńn]/i.test(raw)) lastRaw.push('NIEROZPOZNANE: ' + raw); return; }
        lastRaw.push(raw);
        ev.forEach(e => {
          const key = e.kind + '|' + e.target + '|' + e.amount + '|' + (e.amount2 || 0);
          if (seen.has(key) && nowT - seen.get(key) < 700) return; seen.set(key, nowT);
          if (e.kind === 'bonus') { pendHit = { t: nowT, a: e.amount, b: e.amount2 }; return; }
          if ((e.kind === 'dmg' || e.kind === 'crit') && pendHit && nowT - pendHit.t < 2500) { e.bonusA = pendHit.a; e.bonusB = pendHit.b; pendHit = null; }
          e.row = r; evs.push(e);
        });
      });
      if (seen.size > 200) for (const [k, t] of seen) if (nowT - t > 2000) seen.delete(k);
      if (sigSeen.size > 400) for (const [k, t] of sigSeen) if (nowT - t > 120000) sigSeen.delete(k);
      while (lastRaw.length > 10) lastRaw.shift();
      evs.forEach(e => { setTimeout(() => { try { show(e); } catch (er) { log('obrażenia – błąd', er); } }, i * 140); i++; });
    }
    mo.observe(document.body, { childList: true, subtree: true });
    const mkR = (key, label, min, max, step, fmt) => {
      const val = el('span', { style: 'display:inline-block;min-width:44px;text-align:right;color:#aaa' });
      const r = isolate(el('input', { type: 'range', min, max, step, value: cfg[key] })); r.style.cssText = 'flex:1;min-width:90px';
      const sh = () => { val.textContent = fmt(Number(r.value)); };
      r.addEventListener('input', () => { cfg[key] = Number(r.value); sh(); save(); }); sh();
      return el('div', { style: 'display:flex;align-items:center;gap:6px;margin:3px 0' }, el('span', { textContent: label, style: 'min-width:92px' }), r, val);
    };
    const mkC = (key, label) => { const c = isolate(el('input', { type: 'checkbox', checked: !!cfg[key] })); c.addEventListener('change', () => { cfg[key] = c.checked; save(); }); return el('label', { style: 'display:block;cursor:pointer;margin:2px 0' }, c, ' ' + label); };
    const mkSel = (key, opts) => { const s = isolate(el('select', {})); opts.forEach(([v, l]) => s.append(el('option', { value: v, textContent: l, selected: cfg[key] === v }))); s.addEventListener('change', () => { cfg[key] = s.value; save(); }); return s; };
    const kindRows = DM_KINDS.map(([k, l]) => {
      const c = isolate(el('input', { type: 'checkbox', checked: cfg.on[k] !== false })); c.addEventListener('change', () => { cfg.on[k] = c.checked; save(); });
      const col = isolate(el('input', { type: 'color', value: kcol(k) })); col.addEventListener('input', () => { cfg.colors[k] = col.value; save(); });
      return el('div', { style: 'margin:3px 0' }, c, ' ', col, ' ' + l);
    });
    const test = () => {
      const g = document.querySelector('.game-layer'), r = g ? g.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight }, cx = r.left + r.width / 2;
      const S = [[{ kind: 'dmg', amount: 2380, elem: 'fire' }, -140], [{ kind: 'crit', amount: 8905, elem: 'lightning', combo: '3', skill: 'Fuzja żywiołów' }, -60], [{ kind: 'dot', amount: 1850, label: 'głęboka rana' }, 20], [{ kind: 'heal', amount: 604 }, 90], [{ kind: 'dmg', amount: 3255, bonusA: 1126, bonusB: 2129, elem: 'poison' }, 150], [{ kind: 'dmg', amount: 1468, elem: 'frost', shield: true }, 210]];
      S.forEach(([e, dx], i) => setTimeout(() => { const a = { x: cx + dx, y: r.top + r.height * .5 }; show(Object.assign({ target: '__test' + i, row: document.body, _a: a }, e)); }, i * 230));
    };
    const dbg = isolate(el('textarea', { rows: 8, readOnly: true })); dbg.style.cssText = 'width:100%;box-sizing:border-box;font-size:10px';
    const dbgBtn = el('button', { textContent: 'Pokaż ostatnie odczytane wiersze' });
    dbgBtn.addEventListener('click', () => { const b = PW.Engine && PW.Engine.battle; dbg.value = JSON.stringify({ moj_nick: me(), walka_klucze: b ? Object.keys(b).slice(0, 40) : null, przejrzane_obiekty: discN, rozpoznani_walczacy: [...fcap.entries()].map(([k, v]) => k + ' @' + Math.round(v.x) + ',' + Math.round(v.top) + ' wiek ' + Math.round(performance.now() - v.t)), wiersze: lastRaw.slice(-8), zdarzenia: lastEv.slice(-6) }, null, 1); });
    const testBtn = el('button', { textContent: '▶ Pokaż przykład' }); testBtn.addEventListener('click', test);
    const root = el('div');
    root.settingsBox = setTabs([
      ['Wygląd', [testBtn, el('div', { style: 'margin:5px 0' }, 'Animacja: ', mkSel('anim', [['float', 'Unoszenie'], ['arc', 'Łuk'], ['bounce', 'Odbicie'], ['pop', 'Wybuch'], ['shake', 'Drżenie']])), mkR('size', 'Rozmiar', .5, 2.5, .05, v => '×' + v.toFixed(2)), mkR('dur', 'Czas trwania', .6, 3, .1, v => v.toFixed(1) + ' s'), mkR('rise', 'Wysokość lotu', .3, 2.5, .1, v => '×' + v.toFixed(1)), mkC('scale', 'Większe liczby przy mocniejszych uderzeniach'), mkC('burst', 'Rozbłysk przy krytyku i leczeniu'), el('div', {}, 'Format liczb: ', mkSel('fmt', [['full', '2 380'], ['short', '2.4k']]))]],
      ['Zdarzenia', [el('div', { style: 'font-weight:bold' }, 'Co pokazywać i jakim kolorem'), ...kindRows, mkC('elem', 'Ikona żywiołu (🔥 ❄ ⚡ ☠ ✦ ☾) przy obrażeniach'), mkC('elemColor', 'Kolor liczby zależny od żywiołu'), el('div', { style: 'margin-top:5px' }, 'Czyje liczby: ', mkSel('who', [['all', 'Wszystkie'], ['me', 'Tylko otrzymane przeze mnie'], ['others', 'Tylko otrzymane przez innych']]))]],
      ['Pozycja', [el('div', {}, 'Gdzie pokazywać: ', mkSel('pos', [['target', 'Nad celem (jeśli go znajdę)'], ['center', 'Środek mapy']])), mkR('max', 'Limit naraz', 10, 80, 5, v => String(v)), el('div', { style: 'color:#90a4ae;font-size:11px;margin:6px 0' }, 'Liczby powstają z linii dziennika walki. Obrażenia otrzymane przez Ciebie pojawiają się przy Twojej postaci. Przy przeciwnikach szukam ich nicku w oknie walki; gdy go nie ma, liczby lecą ze środka mapy.')]],
      ['Diagnostyka', [el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Jeśli liczby się nie pojawiają, zrób walkę, kliknij i wklej mi wynik.'), dbgBtn, dbg]]
    ]);
    root.test = test; root.stop = () => { box.replaceChildren(); };
    return root;
  }

  let panel, status, selBox, pickBtn, rulesBox, urlIn, prev, scopeSel, dumpBox;
  function setStatus(t) { if (status) status.textContent = t; }

  function renderRules() {
    if (!rulesBox) return;
    rulesBox.replaceChildren(...(rules.length ? rules.map((r, i) => {
      const th = el('img', { src: r.url, width: 24, height: 24 });
      th.style.cssText = 'vertical-align:middle;object-fit:contain;background:#111;border:1px solid #2b6c8a;margin-right:4px';
      const x = el('button', { textContent: '×', title: 'Usuń regułę' });
      x.addEventListener('click', () => { rules.splice(i, 1); saveRules(); renderRules(); sweep(); });
      const label = `${r.label || r.key} (${SCOPES[r.scope]})`;
      const row = el('div', {}, th, el('span', { textContent: label.length > 34 ? label.slice(0, 33) + '…' : label, title: label }), ' ', x);
      row.style.cssText = 'padding:2px 0';
      return row;
    }) : [el('div', { textContent: 'Brak reguł.', style: 'color:#888' })]));
  }

  function tileify(sel, tileFn, cols) {
    if (!document.getElementById('gi-tile-css')) { const st = document.createElement('style'); st.id = 'gi-tile-css'; st.textContent = '@keyframes gitpulse{from{opacity:.55}to{opacity:1}}@keyframes gitHue{from{filter:hue-rotate(0)}to{filter:hue-rotate(360deg)}}'; document.head.append(st); }
    const wrap = el('div'), grid = el('div', { style: `display:grid;grid-template-columns:repeat(${cols || 3},1fr);gap:5px;margin:4px 0` });
    sel.style.display = 'none';
    const tiles = []; let lastGroup = null;
    [...sel.querySelectorAll('option')].forEach(o => {
      if (o.value === '' && !o.textContent.trim().match(/\S/)) return;
      let t0 = tileFn(o.value, o.textContent, o); if (!t0) return;
      const ic = typeof t0 === 'object' ? t0.icon : ''; if (typeof t0 === 'object') t0 = t0.css;
      const g = o.parentElement && o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : null;
      if (g && g !== lastGroup) { grid.append(el('div', { textContent: g, style: 'grid-column:1/-1;font-size:11px;color:#90a4ae;margin-top:4px' })); }
      lastGroup = g;
      const label = o.textContent.replace(/\s*\(.*\)\s*$/, '').replace(/…$/, '');
      const t = el('div', { title: o.textContent, style: 'min-height:42px;border-radius:5px;cursor:pointer;position:relative;overflow:hidden;box-sizing:border-box;' + t0 }, ic ? el('span', { textContent: ic, style: 'position:absolute;left:0;right:0;top:3px;text-align:center;font-size:17px;line-height:20px;animation:gitpulse 1.4s ease-in-out infinite alternate' }) : '', el('span', { textContent: label, style: 'position:absolute;left:2px;right:2px;bottom:2px;text-align:center;font-size:10px;line-height:11px;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000,0 0 2px #000' }));
      t.addEventListener('click', () => { if (sel.disabled) return; sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); sync(); });
      tiles.push([t, o]); grid.append(t);
    });
    function sync() { tiles.forEach(([t, o]) => { const on = sel.value === o.value; t.style.outline = on ? '2px solid #ffd54a' : '1px solid #fff4'; t.style.opacity = sel.disabled ? '.45' : ''; }); }
    sync(); setInterval(() => { if (wrap.isConnected) sync(); }, 700);
    wrap.append(sel, grid); return wrap;
  }
  const FXV = {
    none: ['⊘', '#202028'], sparks: ['✨', 'linear-gradient(160deg,#2a1505,#ff9800)'], embers: ['🔥', 'radial-gradient(circle at 50% 100%,#ff8a3a,#2a0a05 75%)'], snow: ['❄', 'linear-gradient(#0a2038,#5a8ab0)'],
    stars: ['⭐', 'linear-gradient(#050818,#1a2050)'], magic: ['🔮', 'radial-gradient(circle,#b388ff,#1a0a33 75%)'], lightning: ['⚡', 'linear-gradient(160deg,#1a1040,#7a5cff 70%)'], orbit: ['🌀', 'radial-gradient(circle,#ffe082,#2a1f05 75%)'],
    fireflies: ['✦', 'radial-gradient(circle,#d4ff6a,#0f200a 75%)'], bubbles: ['🫧', 'linear-gradient(#0a3a4a,#7fd8e6)'], leaves: ['🍂', 'linear-gradient(#2a1a08,#8a5a1c)'], rain: ['🌧', 'linear-gradient(#0c1a2a,#4a6a8a)'],
    confetti: ['🎉', 'linear-gradient(135deg,#ff6fa8,#ffd54f,#69f0ae,#4fc3f7)'], runes: ['ᚱ', 'radial-gradient(circle,#6a4acf,#120a2a 75%)'], smoke: ['💨', 'linear-gradient(#222,#667)'], meteors: ['☄', 'linear-gradient(160deg,#050510,#2a3a7a)'],
    aurora: ['🌌', 'linear-gradient(135deg,#052a22,#3a2a8a)'], flow: ['〰', 'linear-gradient(135deg,#1b2a5a,#7a2a6a,#1b2a5a)'], shift: ['🎨', 'linear-gradient(135deg,#d33,#dd3,#3d3,#33d)'],
    fire: ['🔥', 'linear-gradient(160deg,#7a1608,#ff6d00,#ffd54f)'], ring: ['⭕', 'radial-gradient(circle,#0b1a30 40%,#4fc3f7 75%)'], glow: ['💡', 'radial-gradient(circle,#fff3b0,#3a2a05 75%)'], chaser: ['✦', 'linear-gradient(135deg,#1a1a40,#ffd54f)'],
    mist: ['🌫', 'linear-gradient(#2a3036,#8a96a0)'], waves: ['🌊', 'linear-gradient(#073a5a,#3aa0d0)'], scan: ['📡', 'radial-gradient(circle,#0a3a1a,#2ecc40 80%)'], flames: ['🔥', 'linear-gradient(160deg,#7a1608,#ff6d00,#ffd54f)'], frost: ['❄', 'linear-gradient(#0a2540,#7ad0ff)'], dust: ['🌟', 'radial-gradient(circle at 30% 30%,#d2a8ff,#2a1450 75%)']
  };
  const fxTile = k => { const v = FXV[k]; return v ? { css: 'background:' + v[1], icon: v[0] } : { css: 'background:#222', icon: '' }; };
  function checkTiles(list, tileFn, cols) {
    const wrap = el('div'), hide = el('div', { style: 'display:none' }), grid = el('div', { style: `display:grid;grid-template-columns:repeat(${cols || 3},1fr);gap:5px;margin:4px 0` });
    const items = list.map(([cb, label, key]) => {
      let t0 = tileFn(key); const ic = t0.icon || ''; t0 = t0.css || t0;
      hide.append(cb);
      const t = el('div', { title: label, style: 'min-height:46px;border-radius:5px;cursor:pointer;position:relative;overflow:hidden;box-sizing:border-box;' + t0 }, ic ? el('span', { textContent: ic, style: 'position:absolute;left:0;right:0;top:3px;text-align:center;font-size:17px;line-height:20px;animation:gitpulse 1.4s ease-in-out infinite alternate' }) : '', el('span', { textContent: label.replace(/\s*\(.*\)\s*$/, ''), style: 'position:absolute;left:2px;right:2px;bottom:2px;text-align:center;font-size:10px;line-height:11px;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000,0 0 2px #000' }));
      t.addEventListener('click', () => { cb.click(); sync(); });
      grid.append(t); return [t, cb];
    });
    function sync() { items.forEach(([t, cb]) => { t.style.outline = cb.checked ? '2px solid #ffd54a' : '1px solid #fff4'; t.style.filter = cb.checked ? '' : 'saturate(.55) brightness(.8)'; }); }
    sync(); setInterval(() => { if (wrap.isConnected) sync(); }, 700);
    wrap.append(hide, grid); return wrap;
  }
  const CONIC = 'conic-gradient(#f44,#fd4,#4f4,#4df,#44f,#f4f,#f44)';
  const auraTile = v => v === 'custom' ? `background:${CONIC}` : (AURA_COLORS[v] ? `background:linear-gradient(135deg,${AURA_COLORS[v][1]},${AURA_COLORS[v][2]},${AURA_COLORS[v][3]})` : null);
  // Upraszcza okno ustawień: pierwsze opcje widoczne, reszta pod przyciskiem „Więcej opcji”.
  function collapseOpts(box, keep) {
    try {
      if (!box || box.__giCol) return; box.__giCol = true;
      const kids = [...box.children]; if (kids.length <= keep + 1) return;
      const rest = kids.slice(keep), hold = el('div', { style: 'display:none' });
      const tg = el('button', { textContent: '▾ Więcej opcji (' + rest.length + ')', style: 'margin:6px 0;padding:3px 10px;border-radius:10px;cursor:pointer;background:#123446;border:1px solid #2b6c8a;color:#fff;font-size:11px', onclick: () => { const o = hold.style.display === 'none'; hold.style.display = o ? '' : 'none'; tg.textContent = (o ? '▴ Mniej opcji' : '▾ Więcej opcji (' + rest.length + ')'); } });
      rest[0].before(tg); tg.after(hold); rest.forEach(n => hold.append(n));
    } catch (e) { /* */ }
  }
  function setTabs(groups) {
    const bar = el('div', { className: 'gi-stabs' });
    const wrap = el('div', { className: 'gi-rset gi-sbox' }, bar);
    const panes = groups.map(([, nodes]) => el('div', { className: 'gi-spane' }, ...nodes));
    const tabs = groups.map(([label], i) => { const t = el('div', { className: 'gi-stab', textContent: label }); t.addEventListener('click', () => pick(i)); bar.append(t); return t; });
    function pick(i) { tabs.forEach((t, j) => t.classList.toggle('on', i === j)); panes.forEach((pn, j) => { pn.style.display = i === j ? '' : 'none'; }); }
    wrap.append(...panes); panes.forEach(pn => collapseOpts(pn, 5)); pick(0);
    return wrap;
  }

  const GI_OWN = '.gi-float,#gi-panel,#gi-btn,.gi-gtf,#gi-gtp,.gi-dtip,.gi-utip,.gi-upt,.gi-pcb,#gi-ask,#gi-eqaura,#gi-flame';
  const NOT_ITEM = '[class*="mini-map" i],[class*="minimap" i],[class*="mini_map" i],[class*="map-marker" i],.game-layer';
  let _tipsC = { t: 0, v: [] };
  function findGameTips() {
    const nowT = performance.now(); if (nowT - _tipsC.t < 120) return _tipsC.v;
    const out = _findGameTips(); _tipsC = { t: nowT, v: out }; return out;
  }
  function _findGameTips() {
    const out = [];
    document.querySelectorAll('[class*="tip" i],[class*="tooltip" i],[id*="tooltip" i]').forEach(n => {
      if (n.closest(GI_OWN)) return;
      const cs = getComputedStyle(n); if ((cs.position !== 'absolute' && cs.position !== 'fixed') || cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return;
      const r = n.getBoundingClientRect(); if (r.width < 30 || r.height < 14 || r.width > 700 || r.height > 700) return;
      if (out.some(o => o.n.contains(n))) return;
      for (let i = out.length - 1; i >= 0; i--) if (n.contains(out[i].n)) out.splice(i, 1);
      out.push({ n, l: r.left - 3, t: r.top - 3, r: r.right + 3, b: r.bottom + 3 });
    });
    return out;
  }
  function isolate(n) { ['keydown', 'keyup', 'keypress'].forEach(ev => n.addEventListener(ev, e => e.stopPropagation())); return n; }

  const THEME_KEY = 'gi_theme_v1';
  const ART = {"tl": "data:image/png;base64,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", "tr": "data:image/png;base64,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", "bl": "data:image/png;base64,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", "br": "data:image/png;base64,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", "top": "data:image/png;base64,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", "bot": "data:image/png;base64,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", "left": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAkAAADwCAIAAABdbtmWAAAId0lEQVR42o1ZzW40xw2sIntmJX12YMfnIA+Qex4h7/8iAQzbn6SdabJy4Pz0jAzEugjYXnaTzWKx2OvY//7z73/+6x+//PxD62rvz/Xnv8uOtaX3l7k9106yPtnWjPz9+2Jm5jZPXh+2+je5fX9fjHTzuemy9vLw94/FjK15qzXue76+zM8eAubmVsdpX3t7eSyRgubmhADo8GWaHEAm5+YRcbGrr4f0MrXMBMDjvGZG49Lzh8dcn+iwe300AM+1Pw5fDrtvr7PAz7U3t1aLh50bCKxrBDQ3u5xHwoge0aV5co7nQWruvUdkPKYG8rSDZGaZmamp+SV2UWYElJCRAHjsmZkE3D2lhMjBLiWSrbkEQQAvuSUMkBsnt3veQQIiYbyu/enfed5uBLMBSwQSScgII411LYddiEDvAQIV33YvJCCrnckNnxW7JHMnZTSAd+xOUyPhNFbY49o8TWbm7iSkKz5Z8bKOIzTkvT4WYKBd/ASUKVCSJJIaz9N2/7JK63geCAkpzE4pJZ14kbK+HamyO89LZWV0zS2E08+MLB/c2G/x5b5pM4ubHQQpATzM8m6XigiAgvar3tci1SMg9NQ9D8+uwucSec/D55qkudm6xTmsvX+u0zS5UXkEOMRnZoBIZl7XCrqZ6WRk4pYHM1ZV7FueMSRpWTDDdc/PJc1IwI/ojnt5Lh2SJDdufh73uSxrZtZafvWlir1H9sStxqjMlJbIfsOLGY0kaVWn43ms0huKYcDZcb9E4upn+Z0SpbrPAWchEKlEZoYu/EnCzCQ0c+ELrglK9Y3reWaWKRCdLJyNPFjXia4iDoz1IAGCltS9/lJqRiUA1Z4Df2Y2t9ontO2720HNKWly9siLXd1ikW7e7Jr72gNSSvt17v3PaJEiBG6xc9iTqRRE493PDJGAQGy+DH5q802qQhztAEmk1si42RXTklx7z1sdYbPjsvY7vwB0tyoGVR4w5pYErJkJVzsjJBF6mafC0pk/IyvEqfm9T5tbjwDgvtdt3mLA2VTEsY5UfWPz5TxvWaOYMPfIz/N6ZKYArhG486eUmSA/e9xxLe10rp3MB3xiZJYrZ2W21khlfsF1ZjUxxMGDQz9ijw6x7wQy6BCnUimlvvDn1BxQZK3q1huNZiQyVSDXgGsjaUdjvOCFFYYbN5oZ+DOUkpvx1vsrD8g0kqD7duCeh54gQUTk6zxVLZ05Ki5bIx6PdsUgJIHGkNxQpH3ipXSIBNvJ8C/olyJWJCR+Pp8vj3nArhOkBIEfH8+318doZ8qEkCnSfvnp26D59puU5K29zI3gpf7EFPT6Mv/+/Z3kyT3SVmjz3H77/eMxz6dGScEMRs2T/frbx9vL68BZBEE3J5DCD2/f7KRkCNg6SApXO1BSZBpbeXbaFRgi5W2SIMWJT6FahKapAUj1M3ZUDyDcrYqvnUtCCka6GUk77qUCF2TGxzxXBsc+zao0I93dzfa1HnQSMDJ6TFPz1obeKKAOU7pxav4XMKFiHikyRYvU2vfYvblCAlLy5uvao/djRjCpMKiUIiIyh9xCBDP1XJZqa/t5VfxEShEpKaGGc1EkUohMCTn6SRCCkevaARjbsecm2dwYfSVB+nnXJaTcLNVLPJx2Rb4lS414//wY7ARBkSHAiD/ev5+61YhMpLis+dPfXi92Fb6EZel/+/H1uSxnHkhSRvDjc/nx29uJQWjjG5LR++fSNz1dvZFmIMwo5X9//X7VLxIJQq+vj/eP52VeKbVN6uXx+Hwu5F/hiWqVFUlqI0obQoBSTkZu8Dm5tTTM5P589queaAYJgrt9LCvBc56eJ4cVjSt2AdOOHmDc0XDTwhDMrPdIpXaZd3Lr1joPrXisrWsqU4IZcdMvaw+gKtbuWj9CNO4D3pc6at5ANbN7jzNjyZt9Cr9qxd67RNuHp8usXTX2JzliUSc3YrueR5oZpJfmvJ3X3GrWntxxexOYJy+Vb3uAoxam1bSobc4ZZsOt5M8EcZzVmntdntfV2IBPc0pYexTJDZqhtAb4uazVb+8aGsieefcT2Ghlq8MxtxudS/PUtiaqWwzS1NqR3nZceXHy5OZulz5dwqbUgrtfzqvgQAhqNztJRiOoQ+sf56XSjRKg5E2/9IipOQqDW9oxch0MTG17Dn6CPURyjc2XQUOb9UgSCfjdjuypCvLw88REdeP50Pq6amgSjV9wnZlmhNAOPy8zevWA3GK/aNPMJNEz7rg2r+ZgMDPnrY5YkYgsLI14wQE4w/08YSMW3es2c+saub0LXWZR0czI2a3d3gBJmpkZm9vev476myczIxmpo+lv/x5zvacxjjeI47yX2WoCiMPR4S3Pql1p6/QXDmGmjBxZZpwDYGahvW4HXFtmlpy6a+G3l2ld10jRvvDny2RSRuZkX/jz0SggImY33dbc2NxBtOMNAgO3ujugQ8ThOscZgGfm/S3ByHKiZ/qNB61YkIhU+2JnpTKnI7zxbY27w3d+gban0yXETaCO+CQI7qPTiBczQvVYJ4nX+VaQCOTxJjC+rQ2vDTVBnvPKmpkRoaM96uyNXUJUQx3zQDIjpGpluuZBApj1YiPd3xzNKaA1r/5x+inAYAJT2Me8QQsbWTok/6T3/593Wmk3zfuakAAjtUbe5yNJvceWj3FWM7PCp5FW4uisI9UzHYt6L/M7yMyskl97XPsR2SNaczd/rvXONnKd0Nwbuayhkc8iIWCa3MGl5yXv3z8WQi9T65E9r3n4eHYAj6k9+z6Jn3NqplJzsz+eC279fekh0MnPtd/79LoGADMtPar/nee9fz5nN4K1wSX2j8/l0ZzAcvhy2H0+4+11zlTv0fv2W8jWG9fIb29zSpGx9OvvMin9+G3OzIxc1rzjZW7tc+mPqR3Y/R+IczdoTPvfogAAAABJRU5ErkJggg==", "right": "data:image/png;base64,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", "tex": "data:image/jpeg;base64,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"};
  const GAME_BG = ['tl left top', 'tr right top', 'bl left bottom', 'br right bottom'].map(x => { const [k, h, v] = x.split(' '); return `url(${ART[k]}) ${h} ${v} no-repeat`; })
    .concat([`url(${ART.top}) repeat-x left top`, `url(${ART.bot}) repeat-x left bottom`, `url(${ART.left}) repeat-y left top`, `url(${ART.right}) repeat-y right top`, 'linear-gradient(rgba(0,0,0,.38),rgba(0,0,0,.38))', `url(${ART.tex}) left top`]).join(',');
  const PALETTES = {
    game:    { bg: '#0c0c0c', head: '#181818', bd: '#8f8f8f', bd2: '#3b3b3b', txt: '#e8e8e8', mute: '#a9a9a9', h: '#ffffff', btn: '#1b1b1b', btnbd: '#b5b5b5', inbg: '#050505', tabon: '#2a2a2a', acc: '#d9b13a', r1: '#171717', r2: '#101010', bw: '1px', rad: '4px' },
    crimson: { bg: '#160a0c', head: '#2a1014', bd: '#c0392b', bd2: '#6d2a2a', txt: '#f3dede', mute: '#c9a4a4', h: '#ff8a80', btn: '#4a1a1e', btnbd: '#e0524a', inbg: '#0d0506', tabon: '#5a1c22', acc: '#ff6b5e', r1: '#2a1216', r2: '#1a0b0e', bw: '2px', rad: '6px' },
    violet:  { bg: '#120d1f', head: '#221638', bd: '#9575ff', bd2: '#4a3a85', txt: '#ece6ff', mute: '#b7a9e0', h: '#cdb8ff', btn: '#2d1f55', btnbd: '#a58bff', inbg: '#0b0715', tabon: '#3a2872', acc: '#c4a8ff', r1: '#1f1538', r2: '#150e28', bw: '2px', rad: '6px' },
    gold:    { bg: '#14110a', head: '#2a2210', bd: '#d4af37', bd2: '#6e5a1e', txt: '#f6ecc9', mute: '#c9b98a', h: '#ffe082', btn: '#3d3112', btnbd: '#e0bd4a', inbg: '#0b0905', tabon: '#51400f', acc: '#ffd54f', r1: '#241d0d', r2: '#17130a', bw: '2px', rad: '6px' },
    mono:    { bg: '#000000', head: '#0b0b0b', bd: '#5a5a5a', bd2: '#262626', txt: '#dcdcdc', mute: '#8a8a8a', h: '#ffffff', btn: '#111111', btnbd: '#6a6a6a', inbg: '#000000', tabon: '#1e1e1e', acc: '#ffffff', r1: '#0e0e0e', r2: '#070707', bw: '1px', rad: '3px' }
  };
  const THEMES = [['game', 'Oryginalny (jak okna gry)'], ['fantasy', 'Fantasy (zielone ramki)'], ['classic', 'Błękitny (dawny)'], ['crimson', 'Szkarłat'], ['violet', 'Magia (fiolet)'], ['gold', 'Złoty'], ['mono', 'Czerń (OLED)']];
  const themeOk = t => THEMES.some(x => x[0] === t);
  const applyTheme = t => {
    const root = document.documentElement;
    root.classList.toggle('gi-fantasy', t === 'fantasy');
    root.setAttribute('data-gi-theme', t);
  };
  const getTheme = () => { try { const t = lsGet(THEME_KEY); return themeOk(t) ? t : 'fantasy'; } catch (e) { return 'fantasy'; } };
  const themeHooks = [];
  const setTheme = t => { try { lsSet(THEME_KEY, t); } catch (e) {  } applyTheme(t); themeHooks.forEach(f => { try { f(t); } catch (e) {  } }); };
  applyTheme(getTheme());
  const paletteCss = () => Object.keys(PALETTES).map(id => {
    const P = PALETTES[id], a = `html[data-gi-theme="${id}"]`, W = `${a} .gi-float:not(.gi-bare),${a} #gi-panel`;
    return `
      ${W}{background:${P.bg};color:${P.txt};border:${P.bw} solid ${P.bd};border-radius:${P.rad};box-shadow:0 0 0 1px #000,0 5px 18px rgba(0,0,0,.85)}
      ${a} .gi-float:not(.gi-bare) .gi-fhead,${a} #gi-head{background:linear-gradient(${P.head},${P.bg});border-bottom:1px solid ${P.bd2};color:${P.h}}
      ${a} .gi-float:not(.gi-bare) .gi-ft,${a} .gi-float:not(.gi-bare) .gi-fhead>span,${a} .gi-mtitle{color:${P.h} !important}
      ${a} .gi-float h4,${a} #gi-panel h4,${a} .gi-float summary{color:${P.h};border-color:${P.bd2}}
      ${a} .gi-float:not(.gi-bare) button,${a} .gi-float:not(.gi-bare) select,${a} #gi-panel button,${a} #gi-panel select{background:${P.btn};color:${P.txt};border:1px solid ${P.btnbd};border-radius:3px}
      ${a} .gi-float:not(.gi-bare) .gi-fhead button,${a} #gi-head button{background:none;border:0;color:${P.txt}}
      ${a} .gi-float input[type=text],${a} .gi-float input[type=number],${a} .gi-float textarea,${a} #gi-panel input[type=text],${a} #gi-panel textarea{background:${P.inbg};color:${P.txt};border:1px solid ${P.bd2}}
      ${a} .gi-stab,${a} .gi-rtab{background:${P.r2};border-color:${P.bd2};color:${P.mute}}
      ${a} .gi-stab:hover,${a} .gi-rtab:hover{color:${P.h};border-color:${P.btnbd}}
      ${a} .gi-stab.on{background:${P.tabon};border-color:${P.acc};color:${P.h}}
      ${a} .gi-rtab.on{background:${P.tabon};color:${P.h}}
      :where(${a}) .gi-rrow{background:${P.r2}}
      :where(${a}) .gi-ch,:where(${a}) .gi-rwtile,:where(${a}) .gi-dslot{background:${P.r2};border-color:${P.bd2}}
      ${a} .gi-add{background:${P.r2} !important;border-color:${P.btnbd} !important}
      ${a} .gi-rset{border-color:${P.bd2}}
      ${a} .gi-mdesc{color:${P.mute} !important}
      ${a} .gi-mitem{background:linear-gradient(${P.r1},${P.r2}) !important;border-color:${P.bd2} !important}
      ${a} .gi-mitem:hover{border-color:${P.acc} !important}
      ${a} .gi-mgear{background:${P.btn} !important;border-color:${P.btnbd} !important}
      ${a} .gi-dsep{background:linear-gradient(#0000,${P.acc},#0000)}
      ${a} .gi-askc{background:${P.bg};border:${P.bw} solid ${P.bd};color:${P.txt}}
      ${a} .gi-askt{color:${P.h}}
      ${a} .gi-askb button{background:${P.btn};border-color:${P.btnbd};color:${P.txt}}`;
  }).join('\n');

  const LOGO = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMzAiIGZpbGw9IiNmN2Q0NGMiIHN0cm9rZT0iI2I4OTAxZSIgc3Ryb2tlLXdpZHRoPSIzIi8+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMjQiIGZpbGw9IiNmZmY4ZGMiLz48ZyBmaWxsPSIjYjg5MDFlIj48cmVjdCB4PSIyOSIgeT0iOSIgd2lkdGg9IjYiIGhlaWdodD0iMzQiIHJ4PSIxIi8+PHJlY3QgeD0iMjIiIHk9IjE1IiB3aWR0aD0iMjAiIGhlaWdodD0iNSIgcng9IjEiLz48cmVjdCB4PSIxOSIgeT0iMjQiIHdpZHRoPSIyNiIgaGVpZ2h0PSI1IiByeD0iMSIvPjxyZWN0IHg9IjE2IiB5PSIzMyIgd2lkdGg9IjMyIiBoZWlnaHQ9IjUiIHJ4PSIxIi8+PC9nPjx0ZXh0IHg9IjMyIiB5PSI1NSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtd2VpZ2h0PSJib2xkIiBmb250LXNpemU9IjEzIiBmaWxsPSIjN2E1YTBhIj4yMTM3PC90ZXh0Pjwvc3ZnPg==';

  function installTheme() {
    document.head.append(el('style', { id: 'gi-theme-css', textContent: `
      .gi-float select,#gi-panel select{color-scheme:dark}
      .gi-float select option,.gi-float select optgroup,#gi-panel select option,#gi-panel select optgroup{background:#16202a;color:#e8eef2}
      .gi-float select option:checked,#gi-panel select option:checked{background:#2f6f9f;color:#fff}
      /* czytelniejsze ustawienia motywu gry */
      #gi-gt-set{width:440px !important;font-size:13px}
      #gi-gt-set .gi-stabs{flex-wrap:wrap;gap:5px;margin:0 0 10px;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,.12)}
      #gi-gt-set .gi-stab{padding:5px 8px !important;font-size:12.5px !important;cursor:pointer;flex:1;text-align:center}
      #gi-gt-set .gi-spane{line-height:1.45}
      #gi-gt-set .gi-spane>div[style*="bold"]{font-size:13px;margin:14px 0 6px !important;padding:3px 0 3px 8px;border-left:3px solid #4fc3f7;background:rgba(255,255,255,.05);letter-spacing:.3px}
      #gi-gt-set .gi-spane>div[style*="bold"]:first-child{margin-top:2px !important}
      #gi-gt-set label{padding:3px 5px;border-radius:4px;line-height:1.35}
      #gi-gt-set label:hover{background:rgba(255,255,255,.07)}
      #gi-gt-set input[type=checkbox]{width:15px;height:15px;vertical-align:-3px;margin-right:4px}
      #gi-gt-set select{padding:4px 6px;font-size:13px;max-width:100%}
      #gi-gt-set button{padding:4px 10px !important;font-size:12px !important;margin:3px 5px 3px 0 !important;cursor:pointer}
      #gi-gt-set input[type=range]{width:100%;margin:2px 0 8px}
      #gi-gt-set .gi-spane>div[style*="font-size: 11px"]{opacity:.85;font-size:12px !important;margin:6px 0 !important}
      .gi-stabs{display:flex;gap:4px;margin:0 0 6px}
      .gi-stab{flex:1;text-align:center;padding:3px 0;font:bold 11px Arial,sans-serif;color:#9e9e9e;background:#111;border:1px solid #333;border-radius:10px;cursor:pointer;user-select:none}
      .gi-stab:hover{color:#fff;border-color:#666}
      .gi-stab.on{color:#fff;background:#173a4c;border-color:#4fc3f7}
      .gi-sbox{margin-top:0;padding-top:0;border-top:0}
      .gi-spane>*{margin-top:3px}
      .gi-rminwin .gi-rrow{background:transparent !important;border:0 !important;box-shadow:none !important;animation:none !important;padding:1px 4px;margin:0;border-radius:0}
      .gi-rminwin .gi-rrow>img,.gi-rminwin .gi-rrow>canvas,.gi-rminwin .gi-rrow>.gi-flames,.gi-rminwin .gi-rrow>div:not(.gi-rinfo):not(.gi-rtime):not(.gi-rdel){display:none !important}
      .gi-rminwin .gi-rrow .gi-rnick{display:none}
      .gi-rminwin .gi-rname{font-size:12px}
      .gi-rminwin .gi-rrow.gi-fire,.gi-rminwin .gi-rrow.gi-exp{font-weight:bold}
      .gi-rminwin .gi-rrow.gi-fire.gi-fblue{--c:#4fc3f7 !important}
      .gi-rminwin .gi-rrow.gi-fire.gi-fblue.gi-win{--c:#b39ddb !important}
      .gi-rminwin .gi-rtime{font-size:12px}
      .gi-rminwin .gi-rtabs{margin-bottom:2px}
      .gi-themebtn{background:none !important;border:0 !important;color:#ddd;font-size:15px;line-height:1;padding:0 4px !important;margin:0 !important;cursor:pointer}
      html.gi-fantasy .gi-float:not(.gi-bare),html.gi-fantasy #gi-panel{
        border:0;padding:27px 22px 24px;color:#f1ecd2;background:${GAME_BG};background-color:#0a1f12;
        box-shadow:0 6px 22px rgba(0,0,0,.85)}
      html.gi-fantasy .gi-float:not(.gi-bare) .gi-fhead,html.gi-fantasy #gi-head{background:transparent;border-bottom:1px solid rgba(201,178,90,.45);top:0;margin:0 0 6px;padding:2px 6px;color:#f1e3a6}
      html.gi-fantasy .gi-mini:not(.gi-bare) .gi-fhead{background:transparent;border-bottom:0;top:0;margin:0 0 4px;padding:2px 4px}
      html.gi-fantasy .gi-float:not(.gi-bare) .gi-ft{color:#f1e3a6;text-shadow:0 1px 2px #000;letter-spacing:.3px}
      html.gi-fantasy .gi-float h4,html.gi-fantasy #gi-panel h4,html.gi-fantasy .gi-float summary{color:#e6d38a;border-color:#8a7430}
      html.gi-fantasy .gi-float:not(.gi-bare) button,html.gi-fantasy .gi-float:not(.gi-bare) select,html.gi-fantasy #gi-panel button,html.gi-fantasy #gi-panel select{background:linear-gradient(#2a5a30,#16381d);color:#f3ecc8;border:1px solid #9a8236;border-radius:3px}
      html.gi-fantasy .gi-float:not(.gi-bare) .gi-fhead button,html.gi-fantasy #gi-head button{background:none;border:0}
      html.gi-fantasy .gi-float input[type=text],html.gi-fantasy .gi-float input[type=number],html.gi-fantasy .gi-float textarea,html.gi-fantasy #gi-panel input[type=text],html.gi-fantasy #gi-panel textarea{background:#08170d;color:#eaf2da;border:1px solid #6f6128}
      html.gi-fantasy .gi-stab{background:#0c2214;border-color:#4d5a2a;color:#b9c79a}
      html.gi-fantasy .gi-stab.on{background:linear-gradient(#2f6a37,#1a4423);border-color:#c9b25a;color:#fff1b8}
      html.gi-fantasy .gi-rtab{background:#0c2214;border-color:#4d5a2a}
      html.gi-fantasy .gi-rtab.on{background:#1a4423}
      :where(html.gi-fantasy) .gi-rrow{background:#0a1c10}
      :where(html.gi-fantasy) .gi-ch,:where(html.gi-fantasy) .gi-rwtile,:where(html.gi-fantasy) .gi-dslot{background:#0a1c10;border-color:#4d5a2a}
      html.gi-fantasy .gi-add{background:#0a1c10 !important;border-color:#9a8236 !important}
      html.gi-fantasy .gi-rset{border-color:#4d5a2a}
      html.gi-fantasy .gi-mtitle{color:#f1e3a6 !important}
      html.gi-fantasy .gi-mdesc{color:#d9e2c4 !important}
      html.gi-fantasy .gi-float:not(.gi-bare) .gi-fhead>span{color:#f1e3a6 !important}
      html.gi-fantasy .gi-mitem{background:linear-gradient(#17391f,#0d2415) !important;border-color:#8a7430 !important}
      html.gi-fantasy .gi-mitem:hover{border-color:#d8c36a !important}
      html.gi-fantasy .gi-mgear{background:linear-gradient(#2a5a30,#16381d) !important;border-color:#9a8236 !important}
      html.gi-fantasy .gi-dsep{background:linear-gradient(#0000,#c9b25a,#0000)}
      #gi-ask{position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:var(--gi-za,2147482990);display:flex;flex-direction:column;gap:8px;align-items:center;cursor:move;touch-action:none}
      .gi-askc{min-width:260px;max-width:420px;text-align:center;background:#0a1820;border:2px solid #4fc3f7;border-radius:8px;padding:10px 16px;color:#e6f4fb;font:13px/1.4 Arial,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.85)}
      .gi-askt{font-weight:bold;font-size:15px;color:#ffd54f}
      .gi-asks{margin:2px 0 8px}
      .gi-askb{display:flex;gap:8px;justify-content:center}
      .gi-askb button{background:#123446;color:#e6f4fb;border:1px solid #4fc3f7;border-radius:4px;padding:4px 14px;cursor:pointer;font:bold 12px Arial,sans-serif}
      .gi-askb button:hover{filter:brightness(1.25)}
      html.gi-fantasy .gi-askc{border:0;padding:30px 34px 28px;background:${GAME_BG};background-color:#0a1f12;color:#f1ecd2}
      html.gi-fantasy .gi-askt{color:#f1e3a6;text-shadow:0 1px 2px #000}
      html.gi-fantasy .gi-askb button{background:linear-gradient(#2a5a30,#16381d);border-color:#9a8236;color:#f3ecc8}
      ${paletteCss()}
    ` }));
  }

  function build() {
    document.head.append(el('style', { textContent: `
      #gi-btn{position:fixed;left:8px;bottom:8px;z-index:2147483002;width:32px;height:32px;border-radius:50%;
        background:#fff8dc url("${LOGO}") center/cover no-repeat;border:2px solid #d9b13a;box-shadow:0 0 6px rgba(0,0,0,.7);cursor:pointer;user-select:none}
      .gi-rl{width:max-content;display:grid;grid-auto-flow:column;grid-template-rows:repeat(var(--rows,1),auto);gap:6px;padding:6px;justify-content:start;align-items:stretch}
      .gi-rl.gi-v{grid-auto-flow:row;grid-template-rows:none;grid-template-columns:repeat(var(--rows,1),auto)}
      .gi-utip{position:fixed;z-index:100001;pointer-events:none;background:rgba(5,5,5,.96);border:1px solid #333;border-radius:3px;padding:6px 12px;text-align:center;font-family:Arial,sans-serif;box-shadow:0 2px 8px #000}
      .gi-ultra{gap:2px !important}
      .gi-ultra .gi-ch{width:auto !important;padding:0 !important;border:0 !important;background:transparent !important;box-shadow:none !important}
      .gi-ultra .gi-ch>div:first-child{background:transparent !important;border:0 !important}
      .gi-ultra .gi-ch:hover{filter:brightness(1.25)}
      .gi-ultra .gi-ch-on{filter:drop-shadow(0 0 4px #4fc3f7)}
      .gi-ch{display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 6px;width:var(--tw,90px);box-sizing:border-box;border:1px solid #333;border-radius:4px;background:#0b0b0b;cursor:pointer;color:#ddd;font-family:Arial,sans-serif;font-size:inherit;min-width:0}
      .gi-ch.gi-ch-row{flex-direction:row;width:calc(var(--tw,90px) * 1.9)}
      .gi-ch:hover{border-color:#8c6d1f;background:#15110a}
      .gi-ch-on{border-color:#4fc3f7;box-shadow:0 0 8px #4fc3f7}
      .gi-ch-off{opacity:.4;cursor:not-allowed}
      .gi-chi{text-align:center;min-width:0;flex:1 1 auto;max-width:100%}
      .gi-ch-row .gi-chi{text-align:left}
      .gi-chn{font-weight:bold;white-space:normal;overflow-wrap:anywhere;line-height:1.15}
      .gi-chs{color:#9e9e9e;font-size:.9em;white-space:normal;overflow-wrap:anywhere}
      .gi-drops{display:flex;align-items:center;gap:8px;padding:4px 2px}
      .gi-dgrp{display:flex;gap:4px}
      .gi-dslot{width:34px;height:34px;flex:none;box-sizing:border-box;border:1px solid #333;border-radius:4px;background:#050505;display:flex;align-items:center;justify-content:center;color:#607d8b;overflow:hidden}
      .gi-dsep{width:2px;align-self:stretch;background:linear-gradient(#0000,#8c6d1f,#0000)}
      .gi-float,#gi-panel{box-sizing:border-box}
      .gi-float.gi-setwin{z-index:var(--gi-z,2147483000)}
      .gi-float{position:fixed;z-index:var(--gi-z,99998);width:380px;min-width:260px;max-width:98vw;max-height:92vh;resize:both;overflow:auto;display:none;
        background:rgba(10,24,32,.97);color:#e6f4fb;border:2px solid #4fc3f7;border-radius:6px;padding:8px;font:12px/1.5 Arial,sans-serif}
      .gi-float.gi-autoh{height:auto !important;resize:horizontal}
      .gi-float.gi-min{resize:none;overflow:hidden;height:auto !important;min-height:0}
      .gi-float.gi-min .gi-fbody{display:none}
      .gi-float.gi-min .gi-fhead{margin-bottom:-8px;border-bottom:0}
      .gi-fhead{position:sticky;top:-8px;z-index:5;display:flex;align-items:center;gap:6px;margin:-8px -8px 6px;padding:6px 8px;
        background:rgb(10,24,32);border-bottom:1px solid #2b6c8a;cursor:move;user-select:none;touch-action:none}
      .gi-float h4{margin:6px 0 4px;color:#81d4fa;font-size:13px;border-bottom:1px solid #2b6c8a}
      .gi-float summary{cursor:pointer;color:#81d4fa;font-weight:bold;margin:6px 0 2px;user-select:none}
      .gi-float button,.gi-float select{background:#123446;color:#e6f4fb;border:1px solid #4fc3f7;border-radius:3px;cursor:pointer;margin:2px 0}
      .gi-float input[type=text]{width:150px}
      .gi-float input[type=text],.gi-float input[type=number],.gi-float textarea{box-sizing:border-box;background:#06141b;color:#e6f4fb;border:1px solid #2b6c8a}
      .gi-float textarea{width:100%}
      .gi-mini{width:300px;min-width:210px;padding:6px;background:#0a0a0a;border:2px solid #8c6d1f;border-radius:8px}
      .gi-mini .gi-fhead{display:grid;grid-template-columns:1fr auto 1fr;top:-6px;margin:-6px -6px 4px;padding:4px 6px;background:#0a0a0a;border-bottom:0}
      .gi-mini.gi-min .gi-fhead{margin-bottom:-6px}
      .gi-mini .gi-ft{font-weight:bold;color:#fff;font-size:13px;text-align:center}
      .gi-mini .gi-fl{display:flex;gap:2px;align-items:center}
      .gi-mini .gi-fr{display:flex;justify-content:flex-end;align-items:center}
      .gi-float.gi-fitwin{width:max-content;min-width:0;max-width:98vw}
      .gi-float.gi-bare.gi-ultrawin{padding:0 12px 12px 0;cursor:grab}
      .gi-ultrawin .gi-fhead{display:none}
      .gi-float.gi-bare{background:transparent;border:0;box-shadow:none;padding:24px 12px 12px 0;overflow:hidden;resize:both;min-width:0}
      .gi-bare .gi-fhead{position:absolute;left:0;right:0;top:0;height:24px;box-sizing:border-box;margin:0;padding:2px 6px;border-radius:6px 6px 0 0;opacity:0;pointer-events:none;transition:opacity .15s;background:rgba(10,10,10,.92)}
      .gi-bare:hover .gi-fhead{opacity:1;pointer-events:auto}
      .gi-bare .gi-rl{padding:0;gap:10px}
      .gi-bare .gi-ch{border-color:transparent;background:transparent;padding:2px 4px;text-shadow:0 1px 3px #000,0 0 4px #000}
      .gi-bare .gi-ch:hover{background:rgba(0,0,0,.35);border-color:rgba(255,255,255,.18)}
      .gi-bare .gi-ch-on{box-shadow:none;filter:drop-shadow(0 0 5px #4fc3f7);border-color:transparent}
      .gi-rworlds{width:0;min-width:100%;display:flex;flex-wrap:wrap;gap:4px;margin:0 0 4px 0;padding:0 2px}
      .gi-rwtile{padding:2px 9px;border:1px solid #455a64;border-radius:4px;background:#0b0b0b;color:#b0bec5;font:11px Arial,sans-serif;cursor:pointer;user-select:none}
      .gi-rwtile:hover{border-color:#8c6d1f}
      .gi-rwtile.cur{color:#fff}
      .gi-rwtile.on{border-color:#4fc3f7;color:#fff;box-shadow:0 0 6px #4fc3f7}
      .gi-bare .gi-rwtile{background:rgba(0,0,0,.45);text-shadow:0 1px 3px #000}
      .gi-bare .gi-rtoast{position:absolute;left:0;bottom:0;white-space:nowrap}
      .gi-rtabs{display:flex;gap:4px;margin:0 0 5px}
      .gi-rtab{flex:1;text-align:center;padding:2px 0;font:bold 11px Arial,sans-serif;color:#9e9e9e;background:#111;border:1px solid #333;border-radius:10px;cursor:pointer;user-select:none;white-space:nowrap}
      .gi-rtab:hover{color:#fff;border-color:#666}
      .gi-rtab.on{color:#fff;background:#222;border-color:var(--tc,#8c6d1f);box-shadow:0 0 6px var(--tc,#8c6d1f)}
      .gi-mini .gi-fhead button{background:none;border:0;color:#ddd;font-size:16px;line-height:1;padding:0 4px;margin:0;cursor:pointer}
      .gi-mini .gi-fhead button:hover{color:#fff}
      .gi-rrow{position:relative;display:flex;align-items:center;gap:6px;padding:3px 6px;margin:4px 0;border:1px solid var(--c,#8c6d1f);border-radius:4px;background:#0d0d0d;color:var(--c,#ddd)}
      .gi-rrow.gi-exp,.gi-rrow.gi-fire{--c:#ff3b30 !important}
      .gi-rrow>*:not(.gi-flames):not(.gi-rdel){position:relative;z-index:1}
      .gi-flames{display:none;position:absolute;left:0;right:0;top:0;bottom:0;overflow:hidden;border-radius:3px;pointer-events:none;z-index:0}
      .gi-flames{--fl:${FLAME_RED}}
      .gi-flames::before{content:"";position:absolute;left:0;right:0;bottom:0;height:70%;background:linear-gradient(0deg,rgba(255,120,20,.55),rgba(255,60,0,.18) 55%,transparent)}
      .gi-flames span{position:absolute;bottom:-3px;width:26%;height:78%;transform-origin:50% 100%;background:var(--fl) center bottom/100% 100% no-repeat;opacity:.95;animation:gi-flick .7s ease-in-out infinite alternate}
      .gi-flames i{position:absolute;bottom:2px;width:3px;height:3px;border-radius:50%;background:#ffe082;box-shadow:0 0 5px 1px #ff9100;opacity:0;animation:gi-ember 1.4s linear infinite}
      @keyframes gi-ember{0%{transform:translate(0,0) scale(1);opacity:0}15%{opacity:1}100%{transform:translate(6px,-30px) scale(.3);opacity:0}}
      @keyframes gi-flick{0%{transform:scale(.85,.62) translateX(-2px) skewX(-5deg)}30%{transform:scale(1.02,1) translateX(2px) skewX(4deg)}65%{transform:scale(.92,.8) translateX(-1px) skewX(-3deg)}100%{transform:scale(1.06,1.08) translateX(2px) skewX(6deg)}}
      .gi-rrow.gi-fire{background:linear-gradient(0deg,#4a0f0a,#140505 70%);border-width:2px;animation:gi-fpulse 1s ease-in-out infinite alternate}
      .gi-rrow.gi-fire .gi-flames{display:block}
      .gi-rrow.gi-fire.gi-fblue.gi-win{--c:#9575ff !important;background:linear-gradient(0deg,#1d1050,#0a0714 70%);animation-name:gi-fpulsev}
      .gi-fblue.gi-win .gi-flames{--fl:${FLAME_VIOLET}}
      .gi-fblue.gi-win .gi-flames::before{background:linear-gradient(0deg,rgba(120,90,255,.55),rgba(80,50,220,.18) 55%,transparent)}
      .gi-fblue.gi-win .gi-flames i{background:#d1c4e9;box-shadow:0 0 5px 1px #7c4dff}
      @keyframes gi-fpulsev{from{box-shadow:0 0 4px #9575ff,inset 0 0 6px rgba(149,117,255,.35)}to{box-shadow:0 0 14px #9575ff,inset 0 0 14px rgba(103,58,255,.6)}}
      .gi-rrow.gi-fire.gi-fblue{--c:#4fc3f7 !important;background:linear-gradient(0deg,#0a2a4a,#050b14 70%);animation-name:gi-fpulseb}
      .gi-fblue .gi-flames{--fl:${FLAME_BLUE}}
      .gi-fblue .gi-flames::before{background:linear-gradient(0deg,rgba(60,170,255,.55),rgba(30,110,230,.18) 55%,transparent)}
      .gi-fblue .gi-flames i{background:#b3e5fc;box-shadow:0 0 5px 1px #29b6f6}
      @keyframes gi-fpulseb{from{box-shadow:0 0 4px #4fc3f7,inset 0 0 6px rgba(79,195,247,.35)}to{box-shadow:0 0 14px #4fc3f7,inset 0 0 14px rgba(41,121,255,.6)}}
      @keyframes gi-fpulse{from{box-shadow:0 0 4px #ff3b30,inset 0 0 6px rgba(255,59,48,.35)}to{box-shadow:0 0 14px #ff3b30,inset 0 0 14px rgba(255,87,34,.6)}}
      ${FXROW_CSS}
      .gi-rinfo{flex:1;min-width:0}
      .gi-rname{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}
      .gi-rnick{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;color:#9e9e9e;line-height:1.1}
      .gi-rt2{font-size:10px;color:#9e9e9e;margin-top:2px;text-align:right}
      .gi-rt1{text-align:right}
      .gi-rtime{flex:none;font:13px/1 Arial,sans-serif;font-variant-numeric:tabular-nums;cursor:pointer}
      .gi-rdel{position:absolute;top:-7px;right:-5px;width:15px;height:15px;line-height:14px;border-radius:50%;background:#5a1515;color:#fff;font-size:11px;text-align:center;cursor:pointer;display:none}
      .gi-rrow:hover .gi-rdel{display:block}
      .gi-rrow.gi-glow{background:linear-gradient(90deg,color-mix(in srgb,var(--c) 16%,#000),#0d0d0d 70%);border-width:2px;box-shadow:0 0 var(--g) var(--c),inset 0 0 calc(var(--g) * .9) color-mix(in srgb,var(--c) 40%,transparent)}
      .gi-rrow.gi-glow .gi-rname{font-weight:bold;text-shadow:0 0 6px var(--c)}
      .gi-rrow[data-sw]{cursor:pointer}
      .gi-rtoast{color:#ffd54f;font-size:12px;padding:2px 4px;white-space:normal}.gi-rtoast:not(:empty){background:#2a2200;border:1px solid #8c6d1f;border-radius:4px;margin:4px 0;padding:4px 6px}
      .gi-rempty{color:#777;font-size:11px;padding:4px 2px}
      .gi-add{display:block;width:100%;background:#000 !important;border:1px solid #8c6d1f !important;color:#ddd;border-radius:4px;font-size:18px;line-height:20px;cursor:pointer;margin:4px 0 0 !important;padding:0}
      .gi-rform{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:4px}
      .gi-rset{margin-top:6px;padding-top:6px;border-top:1px solid #333;font-size:11px}
      #gi-panel .gi-rset{grid-column:1/-1}
      #gi-panel{position:fixed;left:8px;bottom:48px;z-index:var(--gi-zp,2147483001);width:460px;min-width:260px;min-height:140px;max-width:98vw;max-height:92vh;resize:both;overflow:auto;display:none;
        background:rgba(10,24,32,.97);color:#e6f4fb;border:2px solid #4fc3f7;border-radius:6px;padding:8px;font:12px/1.5 Arial,sans-serif}
      #gi-panel h4{margin:6px 0 4px;color:#81d4fa;font-size:13px;border-bottom:1px solid #2b6c8a}
      #gi-head{position:sticky;top:-8px;z-index:5;display:flex;align-items:center;gap:6px;margin:-8px -8px 6px;padding:6px 8px;
        background:rgb(10,24,32);border-bottom:1px solid #2b6c8a;cursor:move;user-select:none;touch-action:none}
      #gi-head button{cursor:pointer}
      #gi-panel button,#gi-panel select{background:#123446;color:#e6f4fb;border:1px solid #4fc3f7;border-radius:3px;cursor:pointer;margin:2px 0}
      #gi-panel input[type=text],#gi-panel textarea{width:100%;box-sizing:border-box;background:#06141b;color:#e6f4fb;border:1px solid #2b6c8a}
    ` }));

    pickBtn = el('button', { textContent: '🎯 Wybierz przedmiot' });
    pickBtn.addEventListener('click', () => {
      picking = !picking;
      pickBtn.textContent = picking ? '🎯 Kliknij przedmiot… (ponownie = anuluj)' : '🎯 Wybierz przedmiot';
      if (!picking) clearHl();
      else setStatus('Tryb wyboru: kliknięcia nie trafiają do gry.');
    });

    selBox = el('div', { textContent: 'Nic nie wybrano.', style: 'white-space:pre-wrap;word-break:break-all;color:#b3e5fc' });

    urlIn = isolate(el('input', { type: 'text', placeholder: 'https://…/obrazek.png' }));
    prev = el('img', { width: 48, height: 48 });
    prev.style.cssText = 'display:none;object-fit:contain;background:#06141b;border:1px solid #2b6c8a;margin:4px 0';
    urlIn.addEventListener('input', () => {
      const u = cleanUrl(urlIn.value);
      if (u) { prev.src = u; prev.style.display = 'block'; } else { prev.style.display = 'none'; }
    });
    prev.addEventListener('error', () => setStatus('Nie udało się wczytać obrazka z tego linku (zły adres lub blokada hostingu).'));

    scopeSel = el('select');
    Object.entries(SCOPES).forEach(([v, t]) => scopeSel.append(el('option', { value: v, textContent: t })));

    const apply = el('button', { textContent: '✔ Zastosuj' });
    apply.addEventListener('click', () => {
      if (!sel) return setStatus('Najpierw wybierz przedmiot.');
      const url = cleanUrl(urlIn.value);
      if (!url) return setStatus('Link musi zaczynać się od http:// lub https:// (albo być obrazkiem data:image).');
      const key = scopeSel.value === 'name' ? sel.name : scopeSel.value === 'icon' ? sel.icon : sel.id;
      if (!key) return setStatus('Nie udało się odczytać tej cechy przedmiotu – wybierz inny zakres (np. „tylko ten egzemplarz”).');
      rules = rules.filter(r => !(r.scope === scopeSel.value && String(r.key) === String(key)));
      rules.push({ scope: scopeSel.value, key: String(key), label: sel.name || String(key), url });
      saveRules(); renderRules(); sweep();
      setStatus('Zastosowano. Jeśli grafika nadal wygląda źle, użyj „Kopiuj strukturę przedmiotu” i wklej mi wynik.');
    });

    const onCb = el('input', { type: 'checkbox', checked: enabled });
    onCbRef = onCb;
    onCb.addEventListener('change', () => { enabled = onCb.checked; try { lsSet(ON_KEY, enabled ? '1' : '0'); } catch (e) {} sweep(); });

    rulesBox = el('div');

    const io = isolate(el('textarea', { rows: 3, placeholder: 'Eksport/import reguł (JSON)' }));
    const exp = el('button', { textContent: 'Eksportuj' });
    exp.addEventListener('click', () => { io.value = JSON.stringify(rules); io.select(); });
    const imp = el('button', { textContent: 'Importuj' });
    imp.addEventListener('click', () => {
      try {
        const arr = JSON.parse(io.value);
        const ok = (Array.isArray(arr) ? arr : []).filter(r => r && SCOPES[r.scope] && r.key && cleanUrl(r.url))
          .map(r => ({ scope: r.scope, key: String(r.key), label: String(r.label || r.key), url: cleanUrl(r.url) }));
        rules = ok; saveRules(); renderRules(); sweep();
        setStatus(`Zaimportowano reguł: ${ok.length}.`);
      } catch (e) { setStatus('Niepoprawny JSON.'); }
    });

    dumpBox = isolate(el('textarea', { rows: 6, readOnly: true, placeholder: 'Tu pojawi się struktura wybranego przedmiotu.' }));
    dumpBox.style.fontSize = '10px';
    const dump = el('button', { textContent: 'Kopiuj strukturę przedmiotu' });
    dump.addEventListener('click', () => {
      if (!selNode || !selNode.isConnected) return setStatus('Najpierw wybierz przedmiot (nadal widoczny w oknie).');
      const wasOverlaid = overlays.has(selNode);
      const text = describeTree(selNode, 0, []).join('\n');
      dumpBox.value = (wasOverlaid ? '[uwaga: przedmiot ma teraz aktywną nakładkę]\n' : '') + text;
      dumpBox.select();
      const done = () => setStatus('Struktura skopiowana – wklej ją w rozmowie.');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(dumpBox.value).then(done, () => setStatus('Zaznacz tekst w polu i skopiuj ręcznie (Ctrl+C).'));
      else setStatus('Zaznacz tekst w polu i skopiuj ręcznie (Ctrl+C).');
      log('struktura:\n' + text);
    });

    status = el('div', { style: 'color:#ffd54f;min-height:16px;margin-top:4px' });

    const imagesView = el('div', {},
      el('label', {}, onCb, ' Podmiana włączona'),
      el('h4', { textContent: '1. Przedmiot' }), pickBtn, selBox,
      el('h4', { textContent: '2. Nowa grafika' }), urlIn, prev,
      el('div', {}, 'Zakres: ', scopeSel), apply, status,
      el('div', { style: 'color:#90a4ae;font-size:11px;margin-top:8px' }, 'Reguły, kopię zapasową i diagnostykę znajdziesz w ustawieniach (⚙ przy tym dodatku w menu).')
    );
    const imgSettingsBox = setTabs([
      ['Reguły', [el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Zapisane podmiany grafik. Usuń regułę, aby wrócić do oryginalnego wyglądu przedmiotu.'), rulesBox]],
      ['Kopia', [el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Eksport zapisuje wszystkie reguły jako tekst, import wczytuje je z powrotem (np. na innym komputerze).'), io, el('div', {}, exp, ' ', imp)]],
      ['Diagnostyka', [el('div', { style: 'color:#90a4ae;font-size:11px;margin-bottom:4px' }, 'Jeśli podmiana nie działa dla jakiegoś przedmiotu, wskaż go, kliknij i wklej mi wynik.'), dump, dumpBox]]
    ]);

    const safeView = (name, fn) => {
      try { return fn(); } catch (err) {
        log('błąd dodatku', name, err);
        return el('div', { textContent: `Błąd dodatku „${name}”: ${err.message}`, style: 'color:#ff8a80' });
      }
    };
    const respView = safeView('Respawny', buildRespView);
    const respWin = (() => {
      try {
        const w = makeFloatWindow({
          id: 'gi-resp-win', title: 'Minutnik', key: 'gi_win_resp_v1', content: respView, width: 300, top: 90,
          mini: true, headLeft: respView.gearBtn ? [respView.gearBtn] : []
        });
        respView.resetPos = w.reset;
        respView.onCfg = () => { const c = respView.cfg || {}; w.el.classList.toggle('gi-autoh', c.autoH !== false); w.el.classList.toggle('gi-rminwin', !!c.minimal); };
        respView.onCfg();
        return w;
      } catch (err) { log('błąd okna respawnów', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; }
    })();

    function applyResp() {
      if (!respEnabled) { respWin.setOpen(false); respSetWin.setOpen(false); } else respWin.restore();
    }

    const dropsView = safeView('Ostatnie dropy', buildDropsView);
    const dropsWin = (() => {
      try {
        return makeFloatWindow({ id: 'gi-drops-win', title: 'Ostatnie dropy', key: 'gi_win_drops_v1', content: dropsView, width: 520, top: 8, mini: true, autoSize: true, headLeft: dropsView.gearBtn ? [dropsView.gearBtn] : [] });
      } catch (err) { log('błąd okna dropów', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; }
    })();
    const flameView = safeView('Efekt przy unikacie/heroiku', buildFlameView);
    const auraView = safeView('Aura ekwipunku', buildAuraView);
    const haView = safeView('Aura postaci', buildHeroAuraView);
    const chView = safeView('Zmieniacz czatu', buildChatView);
    const dmView = safeView('Obrażenia w walce', buildDmgView);
    const bgView = safeView('Zmieniacz tła', buildBgView);
    const ifView = safeView('Ramki przedmiotów', buildItemFramesView);
    const lgView = safeView('Efekt legendy', buildLegendView);
    const relogView = safeView('Przelogowanie', buildRelogView);
    const relogWin = (() => {
      try {
        return makeFloatWindow({ id: 'gi-relog-win', title: 'Postacie', key: 'gi_win_relog_v1', content: relogView, width: 420, top: 60, mini: true, autoSize: true, dragBody: () => !!(relogView.cfg && relogView.cfg.ultra), headLeft: relogView.gearBtn ? [relogView.gearBtn] : [] });
      } catch (err) { log('błąd okna postaci', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; }
    })();
    relogView.onCfg = () => { const c = relogView.cfg || {}; relogWin.el.classList.toggle('gi-bare', c.bare !== false || !!c.ultra); relogWin.el.classList.toggle('gi-ultrawin', !!c.ultra); };
    relogView.onCfg();
    relogView.clearSize = relogWin.clearSize;
    relogView.resetPos = relogWin.reset;
    function applyRelog() {
      if (!relogEnabled) { relogWin.setOpen(false); relogSetWin.setOpen(false); } else relogWin.restore();
    }
    function applyDrops() {
      if (!dropsEnabled) { dropsWin.setOpen(false); dropsSetWin.setOpen(false); } else dropsWin.restore();
    }

    const mkSetWin = (id, title, key, box, top) => {
      try {
        box.style.display = 'block'; if (!box.classList || !box.classList.contains('gi-sbox')) collapseOpts(box, 6);
        return makeFloatWindow({ id, title, key, content: box, width: 360, top, center: true });
      } catch (err) { log('błąd okna ustawień', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; }
    };
    const respSetWin = mkSetWin('gi-resp-set', 'Ustawienia – Minutnik', 'gi_win_respset_v1', respView.settingsBox || el('div'), 330);
    const imgSetWin = mkSetWin('gi-img-set', 'Ustawienia – Zmieniacz grafik', 'gi_win_imgset_v1', imgSettingsBox, 330);
    const dropsSetWin = mkSetWin('gi-drops-set', 'Ustawienia – Ostatnie dropy', 'gi_win_dropset_v1', dropsView.settingsBox || el('div'), 330);
    const relogSetWin = mkSetWin('gi-relog-set', 'Ustawienia – Przelogowanie', 'gi_win_relogset_v1', relogView.settingsBox || el('div'), 330);
    const gtView = safeView('Motyw gry', buildGameThemeView);
    const gtSetWin = mkSetWin('gi-gt-set', 'Ustawienia – Motyw gry', 'gi_win_gtset_v1', gtView.settingsBox || el('div'), 360);
    const auraSetWin = mkSetWin('gi-aura-set', 'Ustawienia – Aura ekwipunku', 'gi_win_auraset_v1', auraView.settingsBox || el('div'), 340);
    const haSetWin = mkSetWin('gi-ha-set', 'Ustawienia – Aura postaci', 'gi_win_haset_v1', haView.settingsBox || el('div'), 340);
    const gfView = safeView('Czcionka gry', buildGameFontView);
    const gfSetWin = mkSetWin('gi-gf-set', 'Ustawienia – Czcionka gry', 'gi_win_gfset_v1', gfView.settingsBox || el('div'), 340);
    const simple = (id, icon, title, desc, build) => {
      const KEY = 'gi_' + id + '_on_v1'; let en = false; try { en = lsGet(KEY) === '1'; } catch (e) { /* */ }
      const view = safeView(title, () => build(() => en));
      const setWin = mkSetWin('gi-' + id + '-set', 'Ustawienia – ' + title, 'gi_win_' + id + 'set_v1', view.settingsBox || el('div'), 340);
      const entry = { id, icon, title, desc, view: el('div'), action: () => { if (en) setWin.toggle(); }, settings: () => setWin.toggle(), isOn: () => en,
        setOn: v => { en = v; try { lsSet(KEY, v ? '1' : '0'); } catch (e) { /* */ } if (view.apply) view.apply(); if (v) setWin.setOpen(true, true); else setWin.setOpen(false); } };
      return { entry, setWin };
    };
    const NEWA = [
      simple('cursor', '🖱️', 'Własne kursory', 'Zamienia kursor myszy na wybrany: strzałka, miecz, różdżka, gwiazda, serce, celownik. Własny kolor i rozmiar oraz osobny wygląd nad przyciskami.', buildCursorView),
      simple('mapfx', '🌀', 'Przejścia między mapami', 'Krótka animacja (ściemnienie, irys, zasłona, rozmycie) i nazwa mapy po wejściu na nową mapę.', buildMapFxView),
      simple('clock', '🕒', 'Zegar', 'Mały, przesuwalny zegar z twoją godziną: sekundy, data, kolor, czcionka i przezroczystość tła.', buildClockView),
      simple('look', '🎭', 'Profile wyglądu', 'Zapisuje cały wygląd dodatków wizualnych jako profil i przełącza je jednym kliknięciem. Profile można eksportować i importować jako kod.', buildProfilesView),
      simple('hudfx', '🎛️', 'Wygląd HUD i walki', 'Zmienia wygląd dolnego paska (glob życia, exp, sloty) i panelu walki (dziennik, kolejka tur, umiejętności, zaznaczony cel). Rozmiary, kolory, przezroczystość i podświetlenia. Tylko kosmetyka.', buildHudFxView),
      simple('bars', '❤️', 'Paski życia i many', 'Własne paski życia i many: pasek, segmenty, cienki pasek lub kule. Biały ślad po utracie życia, pulsowanie i czerwone brzegi ekranu przy niskim życiu.', buildBarsView)
    ];
    NEWA.forEach(n => document.body.append(n.setWin.el));
    const chSetWin = mkSetWin('gi-ch-set', 'Ustawienia – Zmieniacz czatu', 'gi_win_chset_v1', chView.settingsBox || el('div'), 340);
    const pcView = safeView('Postacie gracza', buildPlayerCharsView);
    const pcSetWin = mkSetWin('gi-pc-set', 'Ustawienia – Postacie gracza', 'gi_win_pcset_v1', pcView.settingsBox || el('div'), 330);
    const ksView = safeView('Statystyki ubić', buildKillStatsView);
    const ksWin = (() => { try { return makeFloatWindow({ id: 'gi-ks-win', title: 'Statystyki ubić', key: 'gi_win_ks_v1', content: ksView, width: 640, top: 70, mini: true, autoSize: true }); } catch (err) { log('błąd okna statystyk', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const ksSetWin = mkSetWin('gi-ks-set', 'Ustawienia – Statystyki ubić', 'gi_win_ksset_v1', ksView.settingsBox || el('div'), 330);
    const kcView = safeView('Licznik zabić i lootu', buildKillCounterView);
    const kcWin = (() => { try { return makeFloatWindow({ id: 'gi-kc-win', title: 'Licznik zabić i lootu', key: 'gi_win_kc_v1', content: kcView, width: 440, top: 80, mini: true, autoSize: true }); } catch (err) { log('błąd okna licznika', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const rdView = safeView('Radar bossów', buildRadarView);
    const rdWin = (() => { try { return makeFloatWindow({ id: 'gi-rd-win', title: 'Radar bossów', key: 'gi_win_rd_v1', content: rdView, width: 300, top: 120, mini: true, autoSize: true }); } catch (err) { log('błąd okna radaru', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const rdSetWin = mkSetWin('gi-rd-set', 'Ustawienia – Radar bossów', 'gi_win_rdset_v1', rdView.settingsBox || el('div'), 330);
    const qtView = safeView('Podgląd questów', buildQuestView);
    const qtWin = (() => { try { return makeFloatWindow({ id: 'gi-qt-win', title: 'Podgląd questów', key: 'gi_win_qt_v1', content: qtView, width: 320, top: 160, mini: true, autoSize: true }); } catch (err) { log('błąd okna questów', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const srView = safeView('Wyszukiwarka MargoWorld', buildSearchView);
    const srSetWin = mkSetWin('gi-sr-set', 'Ustawienia – Wyszukiwarka MargoWorld', 'gi_win_srset_v1', srView.settingsBox || el('div'), 140);
    const srWin = (() => { try { return makeFloatWindow({ id: 'gi-sr-win', title: 'Wyszukiwarka MargoWorld', key: 'gi_win_sr_v1', content: srView, width: 360, top: 120, mini: true, autoSize: true }); } catch (err) { log('błąd okna wyszukiwarki', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const waView = safeView('Kto jest na mapie', buildWhoView);
    const waWin = (() => { try { return makeFloatWindow({ id: 'gi-wa-win', title: 'Kto jest na mapie', key: 'gi_win_wa_v1', content: waView, width: 280, top: 200, mini: true, autoSize: true }); } catch (err) { log('błąd okna listy graczy', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const waSetWin = mkSetWin('gi-wa-set', 'Ustawienia – Kto jest na mapie', 'gi_win_waset_v1', waView.settingsBox || el('div'), 330);
    const e2View = safeView('E2 Border', buildE2BorderView), e2SetWin = mkSetWin('gi-e2-set', 'Ustawienia – E2 Border', 'gi_win_e2set_v1', e2View.settingsBox || el('div'), 120);
    const ghView = safeView('Podświetlenie grup', buildGroupHlView), ghSetWin = mkSetWin('gi-gh-set', 'Ustawienia – Podświetlenie grup potworów', 'gi_win_ghset_v1', ghView.settingsBox || el('div'), 120);
    const mbView = safeView('Jasność mapy', buildMapBrightView), mbSetWin = mkSetWin('gi-mb-set', 'Ustawienia – Jasność mapy', 'gi_win_mbset_v1', mbView.settingsBox || el('div'), 120);
    const boView = safeView('Margo Booster', buildBoosterView), boSetWin = mkSetWin('gi-bo-set', 'Ustawienia – Margo Booster', 'gi_win_boset_v1', boView.settingsBox || el('div'), 120);
    const pmView = safeView('Podręczna mapa', buildPocketMapView);
    const pmWin = (() => { try { return makeFloatWindow({ id: 'gi-pm-win', title: 'Podręczna mapa', key: 'gi_win_pm_v1', content: pmView, width: 290, top: 140, mini: true, autoSize: true }); } catch (err) { log('błąd okna mapy', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const pmSetWin = mkSetWin('gi-pm-set', 'Ustawienia – Podręczna mapa', 'gi_win_pmset_v1', pmView.settingsBox || el('div'), 330);
    const xpView = safeView('Tempo expienia', buildExpPaceView);
    const xpWin = (() => { try { return makeFloatWindow({ id: 'gi-xp-win', title: 'Tempo expienia', key: 'gi_win_xp_v1', content: xpView, width: 250, top: 200, mini: true, autoSize: true }); } catch (err) { log('błąd okna expa', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const xpSetWin = mkSetWin('gi-xp-set', 'Ustawienia – Tempo expienia', 'gi_win_xpset_v1', xpView.settingsBox || el('div'), 330);
    const hhView = safeView('Poszukiwacz herosów', buildHeroHuntView);
    const hhWin = (() => { try { return makeFloatWindow({ id: 'gi-hh-win', title: 'Poszukiwacz herosów', key: 'gi_win_hh_v1', content: hhView, width: 290, top: 150, mini: true, autoSize: true }); } catch (err) { log('błąd okna herosów', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const hhSetWin = mkSetWin('gi-hh-set', 'Ustawienia – Poszukiwacz herosów', 'gi_win_hhset_v1', hhView.settingsBox || el('div'), 330);
    const qpView = safeView('Szybka grupa', buildQuickPartyView);
    const qpWin = (() => { try { return makeFloatWindow({ id: 'gi-qp-win', title: 'Szybka grupa', key: 'gi_win_qp_v1', content: qpView, width: 120, top: 160, mini: true, autoSize: true }); } catch (err) { log('błąd okna grupy', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const qpSetWin = mkSetWin('gi-qp-set', 'Ustawienia – Szybka grupa', 'gi_win_qpset_v1', qpView.settingsBox || el('div'), 330);
    const ufView = safeView('Punkty ulepszenia z dropu', buildUpFarmView);
    const ufWin = (() => { try { return makeFloatWindow({ id: 'gi-uf-win', title: 'Punkty ulepszenia', key: 'gi_win_uf_v1', content: ufView, width: 270, top: 180, mini: true, autoSize: true }); } catch (err) { log('błąd okna ulepszeń', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const ufSetWin = mkSetWin('gi-uf-set', 'Ustawienia – Punkty ulepszenia', 'gi_win_ufset_v1', ufView.settingsBox || el('div'), 330);
    const SC_ON_KEY = 'gi_sc_on_v1', SC_PIN_KEY = 'gi_sc_pins_v1';
    let scEnabled = (() => { try { return lsGet(SC_ON_KEY) === '1'; } catch (e) { return false; } })();
    const SC = { pins: (() => { const v = readLS(SC_PIN_KEY, []); return Array.isArray(v) ? v : []; })(), render() {} };
    const scBody = el('div', { style: 'padding:6px;font:12px Arial,sans-serif;color:#e6e6e6;min-width:150px' });
    const scWin = (() => { try { return makeFloatWindow({ id: 'gi-sc-win', title: '📌 Skróty', key: 'gi_win_sc_v1', content: scBody, width: 190, top: 120, mini: true, autoSize: true }); } catch (err) { log('błąd okna skrótów', err); return { el: el('div'), toggle() {}, restore() {}, setOpen() {} }; } })();
    const qtSetWin = mkSetWin('gi-qt-set', 'Ustawienia – Podgląd questów', 'gi_win_qtset_v1', qtView.settingsBox || el('div'), 330);
    const ltView = safeView('Łupy bossów na mapie', buildLootView);
    const ltSetWin = mkSetWin('gi-lt-set', 'Ustawienia – Łupy bossów na mapie', 'gi_win_ltset_v1', ltView.settingsBox || el('div'), 330);
    const kcSetWin = mkSetWin('gi-kc-set', 'Ustawienia – Licznik zabić i lootu', 'gi_win_kcset_v1', kcView.settingsBox || el('div'), 330);
    const nkView = safeView('Nicki nad głowami', buildNicksView);
    const nkSetWin = mkSetWin('gi-nk-set', 'Ustawienia – Nicki nad głowami', 'gi_win_nkset_v1', nkView.settingsBox || el('div'), 330);
    const upView = safeView('Podgląd ulepszania', buildUpgradeView);
    const upSetWin = mkSetWin('gi-up-set', 'Ustawienia – Podgląd ulepszania', 'gi_win_upset_v1', upView.settingsBox || el('div'), 330);
    const lgSetWin = mkSetWin('gi-lg-set', 'Ustawienia – Efekt legendy', 'gi_win_lgset_v1', lgView.settingsBox || el('div'), 330);
    const ifSetWin = mkSetWin('gi-if-set', 'Ustawienia – Ramki przedmiotów', 'gi_win_ifset_v1', ifView.settingsBox || el('div'), 330);
    const bgSetWin = mkSetWin('gi-bg-set', 'Ustawienia – Zmieniacz tła', 'gi_win_bgset_v1', bgView.settingsBox || el('div'), 340);
    const dmSetWin = mkSetWin('gi-dm-set', 'Ustawienia – Obrażenia w walce', 'gi_win_dmset_v1', dmView.settingsBox || el('div'), 340);
    const flameSetWin = mkSetWin('gi-flame-set', 'Ustawienia – Efekt przy unikacie/heroiku', 'gi_win_flameset_v1', flameView.settingsBox || el('div'), 330);
    relogView.openSettings = () => relogSetWin.toggle();
    respView.openSettings = () => respSetWin.toggle();
    dropsView.openSettings = () => dropsSetWin.toggle();
    dropsView.clearSize = dropsWin.clearSize;
    dropsView.resetPos = dropsWin.reset;

    const ADDONS = [
      { id: 'grafiki', icon: '🖼', title: 'Zmieniacz grafik', desc: 'Podmienia wygląd wybranych przedmiotów w grze na Twój własny obrazek (np. inna ikona miecza). Zmiana jest widoczna tylko u Ciebie. Wskazujesz przedmiot i wklejasz link do grafiki.', view: imagesView,
        settings: () => imgSetWin.toggle(),
        isOn: () => enabled,
        setOn: v => { enabled = v; try { lsSet(ON_KEY, v ? '1' : '0'); } catch (e) {} if (onCbRef) onCbRef.checked = v; sweep(); } },
      { id: 'resp', icon: '⏱', title: 'Minutnik', desc: 'Okno z licznikami respawnu elit II, herosów i tytanów, z ogniem i dźwiękiem przed respawnem. WYMAGA włączonego i widocznego minutnika z gry – schowaj go pod tym oknem (okno dodatku przesuń na wierzch), bo bez niego czasy są tylko szacowane.', view: el('div'), action: () => { if (respEnabled) respWin.toggle(); },
        settings: () => respSetWin.toggle(),
        isOn: () => respEnabled,
        setOn: v => { respEnabled = v; try { lsSet(RESP_ON_KEY, v ? '1' : '0'); } catch (e) {} applyResp(); } },
      { id: 'drops', icon: '💎', title: 'Ostatnie dropy', desc: 'Pasek z ostatnimi heroikami i unikatami (3–9) oraz 3 ostatnimi legendami z okna łupów, osobno dla każdej postaci. Najedź na przedmiot, aby zobaczyć jego opis.', view: el('div'), action: () => { if (dropsEnabled) dropsWin.toggle(); },
        settings: () => dropsSetWin.toggle(),
        isOn: () => dropsEnabled,
        setOn: v => { dropsEnabled = v; try { lsSet(DROPS_ON_KEY, v ? '1' : '0'); } catch (e) {} applyDrops(); } },
      { id: 'flame', icon: '🔥', title: 'Efekt przy unikacie/heroiku', desc: 'Gdy w oknie łupów pojawi się heroik (niebieski efekt) lub unikat (żółty), dookoła ekranu uruchamia się efekt na kilka sekund: ogień, iskry, błyskawice, poświata, konfetti albo magiczny pył. Styl i test w ustawieniach.', view: el('div'), action: () => { if (flameEnabled && flameView.test) flameView.test(); },
        settings: () => flameSetWin.toggle(),
        isOn: () => flameEnabled,
        setOn: v => { flameEnabled = v; try { lsSet(FLAME_ON_KEY, v ? '1' : '0'); } catch (e) {} if (!v) { if (flameView.stop) flameView.stop(); flameSetWin.setOpen(false); } } },
      { id: 'haura', icon: '🌀', title: 'Aura postaci', desc: 'Animowana aura pod i wokół Twojej postaci: runiczny krąg, płomienie, lód, błyskawice, spirala energii i inne, do łączenia w warstwy. Kolory mogą iść za motywem gry. Rozmiar i pozycję ustawisz w ustawieniach.', view: el('div'), action: () => { if (haEnabled && haSetWin) haSetWin.toggle(); },
        settings: () => haSetWin.toggle(),
        isOn: () => haEnabled,
        setOn: v => { haEnabled = v; try { lsSet(HA_ON_KEY, v ? '1' : '0'); } catch (e) {} if (!v) { if (haView.stop) haView.stop(); haSetWin.setOpen(false); } else if (haView.test) haView.test(); } },
      { id: 'chat', icon: '💬', title: 'Zmieniacz czatu', desc: 'Własna czcionka (systemowe i z internetu, także z polskimi znakami), rozmiar, odstęp wierszy, pogrubienie i obrys tekstu czatu. Kolory czatu ustawiasz w samej grze.', view: el('div'), action: () => { if (chEnabled) chSetWin.toggle(); },
        settings: () => chSetWin.toggle(),
        isOn: () => chEnabled,
        setOn: v => { chEnabled = v; try { lsSet(CH_ON_KEY, v ? '1' : '0'); } catch (e) {} if (chView.apply) chView.apply(); if (!v) chSetWin.setOpen(false); } },
      { id: 'legend', icon: '🎆', title: 'Efekt legendy', desc: 'Gdy z walki wypadnie legenda: 8 efektów do wyboru (fajerwerki, iskry, konfetti, deszcz monet, gwiazdki, promienie, fale, błysk), baner „LEGENDA!” z nazwą przedmiotu i fanfary. Działa samodzielnie. Przycisk testu w ustawieniach (kliknięcie w nazwę też uruchamia test).', view: el('div'), action: () => { if (lgEnabled && lgView.test) lgView.test(); },
        settings: () => lgSetWin.toggle(),
        isOn: () => lgEnabled,
        setOn: v => { lgEnabled = v; try { lsSet(LG_ON_KEY, v ? '1' : '0'); } catch (e) {} if (!v) lgSetWin.setOpen(false); } },
      { id: 'kstat', icon: '🏆', title: 'Statystyki ubić', desc: 'Przenosi tabelę z okna gry „Świat → Twoje statystyki” (ubici E, E2, herosi, tytani, unikaty, heroiki, legendy) do wygodnego okna z grafikami potworów, rangami, wyszukiwarką, filtrami i sortowaniem.', view: el('div'), action: () => { if (ksEnabled) ksWin.toggle(); },
        settings: () => ksSetWin.toggle(),
        isOn: () => ksEnabled,
        setOn: v => { ksEnabled = v; try { lsSet(KS_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) { ksWin.setOpen(true); ksView.apply && ksView.apply(); } else { ksWin.setOpen(false); ksSetWin.setOpen(false); } } },
      { id: 'kcnt', icon: '⚔', title: 'Licznik zabić i lootu', desc: 'Zlicza zabitych przeciwników (zwykli, E, E2, E3, herosi, tytani), łupy według rzadkości, złoto i doświadczenie. Pokazuje tempo na godzinę, ostatnie dropy, najczęściej zabijanych i wykres zabić na minutę.', view: el('div'), action: () => { if (kcEnabled) kcWin.toggle(); },
        settings: () => kcSetWin.toggle(),
        isOn: () => kcEnabled,
        setOn: v => { kcEnabled = v; try { lsSet(KC_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) { kcWin.setOpen(true); kcView.apply && kcView.apply(); } else { kcWin.setOpen(false); kcSetWin.setOpen(false); } } },
      { id: 'nicks', icon: '🏷', title: 'Nicki nad głowami', desc: 'Wyświetla nicki (i poziomy) innych graczy nad ich postaciami na mapie. Czysto informacyjny dodatek, rysowany na własnej nakładce.', view: el('div'), action: () => {},
        settings: () => nkSetWin.toggle(),
        isOn: () => nkEnabled,
        setOn: v => { nkEnabled = v; try { lsSet(NK_ON_KEY, v ? '1' : '0'); } catch (e) {} if (nkView.apply) nkView.apply(); if (!v) nkSetWin.setOpen(false); } },
      { id: 'pchars', icon: '👥', title: 'Postacie gracza', desc: 'Po najechaniu na innego gracza dopisuje do dymka listę jego postaci z tego świata (nicki i poziomy), pobraną z jego profilu konta – tak jak „Pokaż profil”. Domyślnie wyłączony (pobiera dane ze strony profilu).', view: el('div'), action: () => {},
        settings: () => pcSetWin.toggle(),
        isOn: () => pcEnabled,
        setOn: v => { pcEnabled = v; try { lsSet(PC_ON_KEY, v ? '1' : '0'); } catch (e) {} if (!v) { pcSetWin.setOpen(false); document.querySelectorAll('.gi-pcb').forEach(x => x.remove()); } } },
      { id: 'upgr', icon: '⚒', title: 'Podgląd ulepszania', desc: 'Po najechaniu na ekwipunek pokazuje, ile punktów ulepszenia trzeba na każdy poziom (+1…+5), opłatę za +5 (złoto i esencja), poziomy statystyk oraz ile dany przedmiot daje jako składnik i po rozbiciu. Dane z dokumentacji i forum.', view: el('div'), action: () => { if (upEnabled && upView.test) upView.test(); },
        settings: () => upSetWin.toggle(),
        isOn: () => upEnabled,
        setOn: v => { upEnabled = v; try { lsSet(UP_ON_KEY, v ? '1' : '0'); } catch (e) {} if (!v) { upSetWin.setOpen(false); } } },
      { id: 'itemfr', icon: '🟦', title: 'Ramki przedmiotów', desc: 'Ramki na ikonach przedmiotów według rzadkości (zwykłe, ulepszone, unikaty, heroiki, legendy), 22 style statyczne i animowane, oznaczenie poziomu ulepszenia (+N) oraz ruchome efekty na założonych przedmiotach. Nie koliduje z innymi dodatkami.', view: el('div'), action: () => { if (ifEnabled) ifSetWin.toggle(); },
        settings: () => ifSetWin.toggle(),
        isOn: () => ifEnabled,
        setOn: v => { ifEnabled = v; try { lsSet(IF_ON_KEY, v ? '1' : '0'); } catch (e) {} if (ifView.apply) ifView.apply(); if (!v) ifSetWin.setOpen(false); } },
      { id: 'bg', icon: '🌄', title: 'Zmieniacz tła', desc: 'Własne tło za grą: ponad 60 gotowych teł (gradienty, wzory i sceny z sylwetkami) i wzorów, własny gradient lub kolor oraz efekty w tle (gwiazdy, śnieg, deszcz, żar, świetliki, bąbelki, spadające gwiazdy, zorza, płynący gradient), z przyciemnieniem i winietą.', view: el('div'), action: () => { if (bgEnabled) bgSetWin.toggle(); },
        settings: () => bgSetWin.toggle(),
        isOn: () => bgEnabled,
        setOn: v => { bgEnabled = v; try { lsSet(BG_ON_KEY, v ? '1' : '0'); } catch (e) {} if (bgView.apply) bgView.apply(); if (!v) bgSetWin.setOpen(false); } },
      { id: 'dmg', icon: '💥', title: 'Obrażenia w walce', desc: 'Animowane liczby obrażeń nad celem na podstawie dziennika walki: osobne style dla zwykłych trafień, krytyków, krwawienia, leczenia, bonusów, osłon i kombinacji, z ikoną i kolorem żywiołu. Styl animacji i kolory w ustawieniach.', view: el('div'), action: () => { if (dmEnabled && dmView.test) dmView.test(); },
        settings: () => dmSetWin.toggle(),
        isOn: () => dmEnabled,
        setOn: v => { dmEnabled = v; try { lsSet(DM_ON_KEY, v ? '1' : '0'); } catch (e) {} if (!v) { if (dmView.stop) dmView.stop(); dmSetWin.setOpen(false); } else if (dmView.test) dmView.test(); } },
      { id: 'aura', icon: '✨', title: 'Aura ekwipunku', desc: 'Animowana aura (płomienie, obracająca się ramka lub poświata) dookoła całego miejsca, w którym leżą Twoje założone przedmioty. Styl, kolor i siłę ustawisz w ustawieniach.', view: el('div'), action: () => { if (auraEnabled && auraSetWin) auraSetWin.toggle(); },
        settings: () => auraSetWin.toggle(),
        isOn: () => auraEnabled,
        setOn: v => { auraEnabled = v; try { lsSet(AURA_ON_KEY, v ? '1' : '0'); } catch (e) {} if (!v) { if (auraView.stop) auraView.stop(); auraSetWin.setOpen(false); } } },
      { id: 'gt', icon: '🖼', title: 'Motyw gry', desc: 'Przefarbowuje wygląd samej gry: ramki, tła czatu i ekwipunku, przyciski. Kolor, siłę i jasność ustawisz w ustawieniach. Działa tylko u Ciebie.', view: el('div'), action: () => gtSetWin.toggle(),
        settings: () => gtSetWin.toggle(),
        isOn: () => gtEnabled,
        setOn: v => { gtEnabled = v; try { lsSet(GT_ON_KEY, v ? '1' : '0'); } catch (e) {} if (gtView.apply) gtView.apply(); if (!v) gtSetWin.setOpen(false); } },
      { id: 'relog', icon: '👥', title: 'Przelogowanie', desc: 'Własny pasek postaci z outfitami, nickiem i poziomem. Klik (lub dwuklik) przełącza postać. Można filtrować po świecie, ustawić liczbę rzędów i tryb „ultra clear” (same outfity).', view: el('div'), action: () => { if (relogEnabled) relogWin.toggle(); },
        settings: () => relogSetWin.toggle(),
        isOn: () => relogEnabled,
        setOn: v => { relogEnabled = v; try { lsSet(RELOG_ON_KEY, v ? '1' : '0'); } catch (e) {} applyRelog(); } },
      { id: 'radar', icon: '📡', title: 'Radar bossów', desc: 'Okno z elitami, herosami i tytanami na obecnej mapie: ranga, poziom, odległość w krokach i strzałka kierunku od Twojej postaci. Tylko informacja, nic nie robi za Ciebie.', view: el('div'), action: () => { if (rdEnabled) rdWin.toggle(); },
        settings: () => rdSetWin.toggle(),
        isOn: () => rdEnabled,
        setOn: v => { rdEnabled = v; try { lsSet(RD_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) { rdWin.setOpen(true); } else { rdWin.setOpen(false); rdSetWin.setOpen(false); } } },
      { id: 'quests', icon: '📜', title: 'Podgląd questów', desc: 'Okno z listą questów do wyboru i paskiem postępu w procentach (np. zabite 50 ze 100 = 50%), także dla questów z kilkoma celami. Tylko odczyt danych z gry.', view: el('div'), action: () => { if (qtEnabled) qtWin.toggle(); },
        settings: () => qtSetWin.toggle(),
        isOn: () => qtEnabled,
        setOn: v => { qtEnabled = v; try { lsSet(QT_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) { qtWin.setOpen(true); } else { qtWin.setOpen(false); qtSetWin.setOpen(false); } } },
      { id: 'loot', icon: '🎁', title: 'Łupy bossów na mapie', desc: 'Ikonka nad elitą II/III, herosem, tytanem i kolosem na mapie. Po kliknięciu pokazuje zdobycze tego potwora (z MargoWorld). Dla bossów z Minutnika pokazuje też przygaszoną ikonkę w miejscu respawnu. Tylko informacja.', view: el('div'), action: () => { ltSetWin.toggle(); },
        settings: () => ltSetWin.toggle(),
        isOn: () => ltEnabled,
        setOn: v => { ltEnabled = v; try { lsSet(LT_ON_KEY, v ? '1' : '0'); } catch (e) {} if (ltView.apply) ltView.apply(); if (!v) ltSetWin.setOpen(false); } },
      { id: 'search', icon: '🔎', title: 'Wyszukiwarka MargoWorld', desc: 'Okno z wyszukiwarką potworów i przedmiotów po fragmentach nazw i frazach (np. „pan nico”). Pokazuje łupy z podglądem jak w grze, czasy i miejsca respawnu. Dane z MargoWorld, tylko informacja.', view: el('div'), action: () => { if (srEnabled) srWin.toggle(); },
        settings: () => srSetWin.toggle(),
        isOn: () => srEnabled,
        setOn: v => { srEnabled = v; try { lsSet(SR_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) { srWin.setOpen(true); if (srView.focusInput) setTimeout(srView.focusInput, 150); } else srWin.setOpen(false); } },
      { id: 'whohere', icon: '👥', title: 'Kto jest na mapie', desc: 'Okno z listą graczy na twojej mapie: kolor relacji (wróg, grupa, klan, przyjaciel), poziom, profesja i odległość. Tylko odczyt danych z gry.', view: el('div'), action: () => { if (waEnabled) waWin.toggle(); },
        settings: () => waSetWin.toggle(),
        isOn: () => waEnabled,
        setOn: v => { waEnabled = v; try { lsSet(WA_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) waWin.setOpen(true); else { waWin.setOpen(false); waSetWin.setOpen(false); } } },
      { id: 'pmap', icon: '🗺️', title: 'Podręczna mapa', desc: 'Cała mapa w małym oknie: ty, gracze w kolorach relacji, elity i bossy, przejścia i ramka widoku gry. Najedź na punkt, aby zobaczyć nazwę. Tylko odczyt danych z gry.', view: el('div'), action: () => { if (pmEnabled) pmWin.toggle(); },
        settings: () => pmSetWin.toggle(),
        isOn: () => pmEnabled,
        setOn: v => { pmEnabled = v; try { lsSet(PM_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) pmWin.setOpen(true); else { pmWin.setOpen(false); pmSetWin.setOpen(false); } } },
      { id: 'e2border', icon: '🟧', title: 'E2 Border', desc: 'Konfigurowalna obramówka wokół elity II i potworów z jego grupy (kształt, kolor, linia, poświata, pulsowanie). Rysowana na własnej nakładce.', view: el('div'), action: () => { e2SetWin.toggle(); },
        settings: () => e2SetWin.toggle(),
        isOn: () => e2Enabled,
        setOn: v => { e2Enabled = v; try { lsSet(E2_ON_KEY, v ? '1' : '0'); } catch (e) {} if (e2View.apply) e2View.apply(); if (v) e2SetWin.setOpen(true); else e2SetWin.setOpen(false); } },
      { id: 'grouphl', icon: '🌈', title: 'Podświetlenie grup potworów', desc: 'Potwory z tej samej grupy dostają ten sam kolor: obrys, wypełnienie, elipsa, linie łączące i licznik. Styl i paletę ustawiasz w ustawieniach.', view: el('div'), action: () => { ghSetWin.toggle(); },
        settings: () => ghSetWin.toggle(),
        isOn: () => ghEnabled,
        setOn: v => { ghEnabled = v; try { lsSet(GH_ON_KEY, v ? '1' : '0'); } catch (e) {} if (ghView.apply) ghView.apply(); if (v) ghSetWin.setOpen(true); else ghSetWin.setOpen(false); } },
      { id: 'mapbright', icon: '🌗', title: 'Jasność mapy', desc: 'Przyciemnia lub rozjaśnia sam obraz mapy (jasność, kontrast, nasycenie), opcjonalnie osobno dla każdej mapy. Okna, czat i nasze nakładki zostają bez zmian.', view: el('div'), action: () => { mbSetWin.toggle(); },
        settings: () => mbSetWin.toggle(),
        isOn: () => mbEnabled,
        setOn: v => { mbEnabled = v; try { lsSet(MB_ON_KEY, v ? '1' : '0'); } catch (e) {} if (mbView.apply) mbView.apply(); if (v) mbSetWin.setOpen(true); else mbSetWin.setOpen(false); } },
      { id: 'booster', icon: '⚡', title: 'Margo Booster', desc: 'Odciąża procesor i kartę graficzną: limit FPS gry, wyłączanie animacji interfejsu, gotowe profile wydajności i licznik FPS. Pomaga przy lagach.', view: el('div'), action: () => { boSetWin.toggle(); },
        settings: () => boSetWin.toggle(),
        isOn: () => boEnabled,
        setOn: v => { boEnabled = v; try { lsSet(BO_ON_KEY, v ? '1' : '0'); } catch (e) {} if (boView.apply) boView.apply(); if (v) boSetWin.setOpen(true); else boSetWin.setOpen(false); } },
      { id: 'exppace', icon: '📈', title: 'Tempo expienia', desc: 'Exp na godzinę z ruchomego okna (5–60 min), postęp poziomu, szacowany czas do następnego poziomu i podsumowanie sesji. Tylko odczyt danych z gry.', view: el('div'), action: () => { if (xpEnabled) xpWin.toggle(); },
        settings: () => xpSetWin.toggle(),
        isOn: () => xpEnabled,
        setOn: v => { xpEnabled = v; try { lsSet(XP_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) xpWin.setOpen(true); else { xpWin.setOpen(false); xpSetWin.setOpen(false); } } },
      { id: 'herohunt', icon: '🧭', title: 'Poszukiwacz herosów', desc: 'Wybierasz herosa z listy, a okienko pokazuje jego respawny z MargoWorld. Gdy podczas chodzenia respawn wejdzie na ekran, a herosa tam nie ma, zostaje odznaczony, więc żadnego nie ominiesz. Opcja filtra „mogę bić” według poziomu.', view: el('div'), action: () => { if (hhEnabled) hhWin.toggle(); },
        settings: () => hhSetWin.toggle(),
        isOn: () => hhEnabled,
        setOn: v => { hhEnabled = v; try { lsSet(HH_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) hhWin.setOpen(true); else { hhWin.setOpen(false); hhSetWin.setOpen(false); } } },
      { id: 'quickparty', icon: '🧑‍🤝‍🧑', title: 'Szybka grupa', desc: 'Panel z kafelkami 1–9: klik zaprasza tylu losowych graczy z twojej mapy (klanowicze, sojusznicy, przyjaciele), którzy nie są jeszcze w grupie. Zaproszenia idą jedno po drugim.', view: el('div'), action: () => { if (qpEnabled) qpWin.toggle(); },
        settings: () => qpSetWin.toggle(),
        isOn: () => qpEnabled,
        setOn: v => { qpEnabled = v; try { localStorage.setItem(QP_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) qpWin.setOpen(true); else { qpWin.setOpen(false); qpSetWin.setOpen(false); } } },
      { id: 'upfarm', icon: '♻️', title: 'Punkty ulepszenia z dropu', view: el('div'), action: () => { if (ufEnabled) ufWin.toggle(); }, desc: 'Liczy ubieralne przedmioty, które po walkach wpadają do torby, i przelicza je na punkty ulepszenia wskazanego przez ciebie przedmiotu (do +1 i do +5). Pokazuje tempo punktów na godzinę i czas do celu. Czysto informacyjne.',
        settings: () => ufSetWin.toggle(),
        isOn: () => ufEnabled,
        setOn: v => { ufEnabled = v; try { lsSet(UF_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) ufWin.setOpen(true); else { ufWin.setOpen(false); ufSetWin.setOpen(false); } } },
      { id: 'shortcuts', icon: '📌', title: 'Skróty do ustawień', view: el('div'), action: () => { if (scEnabled) scWin.toggle(); }, desc: 'Mały panel z wybranymi przez ciebie dodatkami. Przypinasz je przyciskiem 📌 na kafelku w panelu; z mini panelu jednym kliknięciem otwierasz ustawienia dodatku albo go włączasz/wyłączasz.',
        isOn: () => scEnabled,
        setOn: v => { scEnabled = v; try { lsSet(SC_ON_KEY, v ? '1' : '0'); } catch (e) {} if (v) { scWin.setOpen(true); SC.render(); } else scWin.setOpen(false); } },
      { id: 'gamefont', icon: '🔤', title: 'Czcionka gry', view: el('div'), action: () => { if (gfEnabled) gfSetWin.toggle(); }, desc: 'Zmienia czcionkę napisów w całej grze: okna, interfejs, podpowiedzi, opcjonalnie czat i nasze dodatki. Czcionki systemowe i z internetu (z polskimi znakami), pogrubienie, obrys liter i odstęp liter.',
        settings: () => gfSetWin.toggle(),
        isOn: () => gfEnabled,
        setOn: v => { gfEnabled = v; try { lsSet(GF_ON_KEY, v ? '1' : '0'); } catch (e) {} if (gfView.apply) gfView.apply(); if (v) gfSetWin.setOpen(true, true); else gfSetWin.setOpen(false); } },
      ...NEWA.map(n => n.entry)
    ];

    const WIN_KEY = 'gi_win_v1';
    let win = readLS(WIN_KEY, {});
    if (!win || typeof win !== 'object') win = {};
    const saveWin = () => writeLS(WIN_KEY, win);
    let curId = null;

    const titleEl = el('span', { className: 'gi-mtitle', style: 'font-weight:bold;color:#81d4fa' });
    const backBtn = el('button', { textContent: '←', title: 'Wróć do listy dodatków' });
    const menuView = el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:6px;padding:2px 0' });
    ADDONS.forEach(a => {
      const txt = el('div', { style: 'flex:1;min-width:0;text-align:center;width:100%' }, el('div', { textContent: a.icon, style: 'font-size:30px;line-height:1.15' }), el('div', { textContent: a.title, style: 'font-weight:bold;color:#e6f4fb;font-size:12px;line-height:1.25;margin-top:2px' }));
      const sw = el('button', { title: 'Włącz / wyłącz ten dodatek' });
      const paint = () => {
        const on = a.isOn();
        sw.textContent = on ? '✔ ON' : '✖ OFF';
        sw.style.cssText = `flex:none;margin:0;min-width:54px;padding:3px 8px;border-radius:10px;cursor:pointer;font:bold 11px Arial,sans-serif;border:1px solid ${on ? '#5dff95' : '#ff6b6b'};background:${on ? '#17a34a' : '#b3261e'};color:#fff;text-shadow:0 1px 1px #0008;box-shadow:${on ? '0 0 6px #2ecc7188' : 'none'}`;
        item.style.opacity = on ? '' : '0.72'; item.style.boxShadow = on ? 'inset 4px 0 0 #2ecc71' : 'inset 4px 0 0 #b3261e';
      };
      const gb = a.settings ? el('button', { textContent: '⚙', title: 'Ustawienia (osobne okno)' }) : null;
      if (gb) { gb.className = 'gi-mgear'; gb.style.cssText = 'flex:none;margin:0;padding:2px 6px;border-radius:10px;cursor:pointer;background:#123446;border:1px solid #2b6c8a;color:#fff'; gb.addEventListener('click', e => { e.stopPropagation(); a.settings(); }); }
      const pinB = a.id === 'shortcuts' ? null : el('button', { textContent: '📌', title: 'Przypnij do mini panelu skrótów' });
      const paintPin = () => { if (pinB) pinB.style.cssText = `flex:none;margin:0;padding:2px 5px;border-radius:10px;cursor:pointer;border:1px solid #2b6c8a;background:${SC.pins.includes(a.id) ? '#8a6d1a' : '#123446'};color:#fff;opacity:${SC.pins.includes(a.id) ? 1 : .55}`; };
      if (pinB) { paintPin(); pinB.addEventListener('click', e => { e.stopPropagation(); const i = SC.pins.indexOf(a.id); if (i >= 0) SC.pins.splice(i, 1); else SC.pins.push(a.id); writeLS(SC_PIN_KEY, SC.pins); paintPin(); SC.render(); }); }
      const ctl = el('div', { style: 'display:flex;gap:6px;justify-content:center;align-items:center;margin-top:6px' }, sw, ...(gb ? [gb] : []), ...(pinB ? [pinB] : []));
      const item = el('div', { title: a.desc }, txt, ctl);
      item.className = 'gi-mitem';
      item.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:8px 6px;margin:0;border:1px solid #2b6c8a;border-radius:6px;cursor:pointer;background:#0c2431;box-sizing:border-box';
      item.addEventListener('mouseenter', () => { item.style.background = '#123446'; });
      item.addEventListener('mouseleave', () => { item.style.background = '#0c2431'; });
      item.addEventListener('click', () => { if (a.isOn && !a.isOn()) return; if (a.action) a.action(); else showView(a.id); });
      sw.addEventListener('click', e => { e.stopPropagation(); a.setOn(!a.isOn()); paint(); });
      a.paint = paint; a.item = item;
      paint();
      menuView.append(item);
    });
    {
      const FK = 'gi_menu_f_v1', fcfg = Object.assign({ mode: 'all', q: '' }, readLS(FK, {}));
      const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
      const CATS = [['all', 'Wszystkie'], ['look', '🎨 Wygląd'], ['info', '📊 Informacje'], ['tools', '🧰 Narzędzia']];
      const LOOK = 'grafiki gamefont cursor mapfx clock bars hudfx flame haura chat legend nicks itemfr bg aura gt e2border grouphl mapbright dmg'.split(' '), TOOLS = 'look booster shortcuts quickparty relog search pmap herohunt radar'.split(' ');
      const catOf = id => LOOK.includes(id) ? 'look' : TOOLS.includes(id) ? 'tools' : 'info';
      const chips = el('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;width:100%' });
      const qIn = isolate(el('input', { type: 'text', placeholder: '🔍 Szukaj dodatku…', value: fcfg.q, style: 'flex:1;min-width:120px;padding:4px 6px;box-sizing:border-box' }));
      const mSel = isolate(el('select', { style: 'padding:3px' })); [['all', 'Wszystkie'], ['on', 'Tylko włączone'], ['off', 'Tylko wyłączone']].forEach(([v, t]) => mSel.append(el('option', { value: v, textContent: t, selected: fcfg.mode === v })));
      const cnt = el('span', { style: 'color:#90a4ae;font-size:11px;white-space:nowrap' });
      const paintChips = () => [...chips.children].forEach(c => { const a = c.dataset.cat === (fcfg.cat || 'all'); c.style.background = a ? '#1f7a9a' : '#123446'; c.style.borderColor = a ? '#7fd8ff' : '#2b6c8a'; });
      CATS.forEach(([v, t]) => chips.append(el('button', { textContent: t, className: 'gi-chip', style: 'margin:0;padding:3px 9px;border-radius:12px;cursor:pointer;color:#fff;border:1px solid #2b6c8a;font-size:11px', onclick: () => { fcfg.cat = v; paintChips(); applyF(); } }, )));
      [...chips.children].forEach((c, i) => { c.dataset.cat = CATS[i][0]; });
      const none = el('div', { style: 'grid-column:1/-1;color:#90a4ae;text-align:center;padding:10px;display:none' }, 'Brak dodatków pasujących do filtra.');
      const applyF = () => {
        const q = norm(qIn.value).trim().split(/\s+/).filter(Boolean); let shown = 0;
        ADDONS.forEach(a => { if (!a.item) return; const hay = norm(a.title + ' ' + a.desc), on = a.isOn ? a.isOn() : true;
          const ok = q.every(w => hay.includes(w)) && (mSel.value === 'all' || (mSel.value === 'on') === !!on) && (!fcfg.cat || fcfg.cat === 'all' || catOf(a.id) === fcfg.cat);
          a.item.style.display = ok ? 'flex' : 'none'; if (ok) shown++; });
        none.style.display = shown ? 'none' : ''; cnt.textContent = shown + ' / ' + ADDONS.length;
        fcfg.q = qIn.value; fcfg.mode = mSel.value; writeLS(FK, fcfg); paintChips();
      };
      qIn.addEventListener('input', applyF); mSel.addEventListener('change', applyF);
      const clr = el('button', { textContent: '✕', title: 'Wyczyść filtr', style: 'margin:0;padding:2px 6px', onclick: () => { qIn.value = ''; mSel.value = 'all'; fcfg.cat = 'all'; applyF(); } });
      menuView.prepend(el('div', { style: 'grid-column:1/-1;display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, chips, qIn, mSel, clr, cnt), none);
      setTimeout(applyF, 0);
    }

    {
      let sig = '';
      SC.render = (force) => {
        const list = SC.pins.map(id => ADDONS.find(x => x.id === id)).filter(Boolean);
        const nsig = list.map(a => a.id + (a.isOn() ? 1 : 0)).join(',');
        if (!force && nsig === sig) return; sig = nsig;
        if (!list.length) { scBody.replaceChildren(el('div', { style: 'color:#90a4ae;max-width:170px' }, 'Pusto. W panelu dodatków kliknij 📌 na kafelku, żeby go tu dodać.')); return; }
        scBody.replaceChildren(...list.map(a => {
          const on = a.isOn(), go = el('button', { textContent: a.icon + ' ' + a.title, title: a.action ? 'Otwórz dodatek' : a.settings ? 'Otwórz ustawienia' : 'Otwórz', style: 'flex:1;text-align:left;margin:0;padding:3px 6px;cursor:pointer;background:#123446;border:1px solid #2b6c8a;color:#fff;border-radius:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis' });
          go.addEventListener('click', () => { if (!a.isOn()) { a.setOn(true); a.paint && a.paint(); SC.render(true); } if (a.action) a.action(); else if (a.settings) a.settings(); else { panel.style.display = ''; showView(a.id); } });
          const sw2 = el('button', { textContent: on ? '✔ ON' : '✖ OFF', title: 'Włącz / wyłącz', style: `flex:none;margin:0;min-width:48px;padding:3px 5px;border-radius:10px;cursor:pointer;font:bold 10px Arial;border:1px solid ${on ? '#5dff95' : '#ff6b6b'};background:${on ? '#17a34a' : '#b3261e'};color:#fff` });
          sw2.addEventListener('click', () => { a.setOn(!a.isOn()); a.paint && a.paint(); SC.render(true); });
          const gear = (a.settings && a.action) ? el('button', { textContent: '⚙', title: 'Ustawienia', style: 'flex:none;margin:0;padding:2px 6px;border-radius:10px;cursor:pointer;background:#123446;border:1px solid #2b6c8a;color:#fff', onclick: () => a.settings() }) : null;
          return el('div', { style: 'display:flex;gap:4px;margin:2px 0;align-items:center' }, go, ...(gear ? [gear] : []), sw2);
        }));
      };
      SC.render(true); setInterval(() => { try { if (scEnabled && scBody.isConnected) SC.render(); } catch (e) { /* */ } }, 1200);
    }

    const LAYER_KEY = 'gi_layer_v1';
    const layerCfg = Object.assign({ mode: 'top' }, readLS(LAYER_KEY, {}));
    const OURS_SEL = '.gi-float,#gi-panel,#gi-ask,#gi-btn,#gi-flame,.gi-utip,.gi-upt,.gi-pcb,.gi-dtip';
    const GAME_WIN_SEL = '.border-window,.ui-draggable,[class*="-wnd"],[class*="window" i]';
    const gameWins = () => [...document.querySelectorAll(GAME_WIN_SEL)].filter(n => {
      if (n.closest(OURS_SEL) || n.offsetParent === null && getComputedStyle(n).position !== 'fixed') return false;
      const r = n.getBoundingClientRect(), cs = getComputedStyle(n);
      return r.width > 20 && r.height > 20 && r.width * r.height < innerWidth * innerHeight * 0.85 && /absolute|fixed/.test(cs.position) && /^-?\d+$/.test(cs.zIndex);
    });
    let layerMsg = '';
    const setZ = z => { const r = document.documentElement.style; if (z == null) { ['--gi-z', '--gi-zp', '--gi-za'].forEach(k => r.removeProperty(k)); return; } if (r.getPropertyValue('--gi-z') !== String(z)) { r.setProperty('--gi-z', String(z)); r.setProperty('--gi-zp', String(z + 1)); r.setProperty('--gi-za', String(Math.max(1, z - 1))); } };
    const Z_OTHERS = 100000;
    function otherRoots() {
      const gp = document.querySelector('.game-window-positioner'), out = [];
      for (const c of document.body.children) {
        if (c === gp || /^(SCRIPT|STYLE|IFRAME|LINK|NOSCRIPT|CANVAS)$/.test(c.tagName) || c.matches(OURS_SEL + ',[id^="gi-"],[class^="gi-"],.gi-gtf') || (gp && c.contains(gp))) continue;
        if (/map|radar|tip|tooltip|minimap/i.test((c.id || '') + ' ' + (typeof c.className === 'string' ? c.className : ''))) continue;
        const cs = getComputedStyle(c); if (cs.display === 'none' || !/fixed|absolute/.test(cs.position)) continue;
        if (!c.childElementCount) continue;
        out.push([c, cs]);
      }
      if (gp) for (const c of gp.children) {
        if (c.classList.contains('layer') || c.matches('.game-layer,.interface-layer,.tip-layer,.border-window,.c-window,script,style,canvas') || c.matches(OURS_SEL + ',[id^="gi-"],[class^="gi-"],.gi-gtf') || !c.childElementCount) continue;
        if (/map|radar|tip|tooltip|minimap/i.test((c.id || '') + ' ' + (typeof c.className === 'string' ? c.className : ''))) continue;
        const cs = getComputedStyle(c); if (cs.display === 'none' || !/fixed|absolute/.test(cs.position)) continue;
        out.push([c, cs]);
      }
      return out;
    }
    function raiseOthers(on) {
      if (on) otherRoots().forEach(([c, cs]) => { const z = /^-?\d+$/.test(cs.zIndex) ? Number(cs.zIndex) : 0; if (z < Z_OTHERS) { if (!c.hasAttribute('data-gi-z0')) c.setAttribute('data-gi-z0', c.style.zIndex || '-'); c.style.setProperty('z-index', String(Z_OTHERS), 'important'); } });
      else document.querySelectorAll('[data-gi-z0]').forEach(c => { const o = c.getAttribute('data-gi-z0'); if (o === '-') c.style.removeProperty('z-index'); else c.style.zIndex = o; c.removeAttribute('data-gi-z0'); });
    }
    // gdy gra pokazuje opis przedmiotu, okna cudzych dodatków (podniesione nad grę) wracają na swoje miejsce, żeby nie zasłaniały opisu
    const tipActive = () => { const l = document.querySelector('.tip-layer'); return !!(l && l.childElementCount && (l.textContent || '').trim().length > 2); };
    const tipRect = () => { const l = document.querySelector('.tip-layer'); if (!l) return null; let r = null; l.querySelectorAll('*').forEach(n => { const q = n.getBoundingClientRect(); if (q.width > 60 && q.height > 20) r = r ? { left: Math.min(r.left, q.left), top: Math.min(r.top, q.top), right: Math.max(r.right, q.right), bottom: Math.max(r.bottom, q.bottom) } : { left: q.left, top: q.top, right: q.right, bottom: q.bottom }; }); return r; };
    // okna cudzych dodatków są podniesione nad grę, ale na czas opisu przedmiotu/potwora wraca tylko to okno, które opis zasłania (reszta zostaje na wierzchu)
    function applyOthers(tip) {
      const tr = tip ? tipRect() : null;
      otherRoots().forEach(([c, cs]) => {
        const q = tr ? c.getBoundingClientRect() : null, hit = !!(tr && q.left < tr.right && q.right > tr.left && q.top < tr.bottom && q.bottom > tr.top), raised = c.hasAttribute('data-gi-z0');
        if (!hit && !raised) { const z = /^-?\d+$/.test(cs.zIndex) ? Number(cs.zIndex) : 0; if (z < Z_OTHERS) { c.setAttribute('data-gi-z0', c.style.zIndex || '-'); c.style.setProperty('z-index', String(Z_OTHERS), 'important'); } }
        else if (hit && raised) { const o = c.getAttribute('data-gi-z0'); if (o === '-') c.style.removeProperty('z-index'); else c.style.zIndex = o; c.removeAttribute('data-gi-z0'); }
      });
    }
    let lastTipState = null;
    setInterval(() => { try { if (layerCfg.mode === 'under') return; const t = tipActive(); if (t || t !== lastTipState) { lastTipState = t; applyOthers(t); } } catch (e) { /* */ } }, 200);
    function layerApply() {
      if (layerCfg.mode !== 'under') { setZ(null); applyOthers(tipActive()); return; }
      raiseOthers(false);
      const zs = gameWins().map(n => Number(getComputedStyle(n).zIndex)).filter(z => isFinite(z));
      if (!zs.length) return;
      const z = Math.max(1, Math.min(...zs) - 1);
      if (document.documentElement.style.getPropertyValue('--gi-z') !== String(z)) { setZ(z); setTimeout(layerVerify, 500); }
    }
    function layerVerify() {
      if (layerCfg.mode !== 'under') return;
      const open = [...document.querySelectorAll('.gi-float')].filter(f => f.style.display === 'block');
      for (const f of open) {
        const r = f.getBoundingClientRect();
        const list = document.elementsFromPoint(r.left + r.width / 2, r.top + Math.min(30, r.height / 2));
        for (const n of list) {
          if (f.contains(n)) break;
          if (n.closest(GAME_WIN_SEL)) break;
          layerCfg.mode = 'top'; writeLS(LAYER_KEY, layerCfg); layerApply(); layerSel.value = 'top';
          layerMsg = 'Nie da się zejść pod okna gry w tej grze (okna zniknęłyby za planszą) – wracam do „nad grą”. Wyślij mi diagnostykę warstw.';
          layerNote.textContent = layerMsg; return;
        }
      }
    }
    const layerSel = isolate(el('select', {}));
    [['top', 'Nad wszystkim (domyślnie)'], ['under', 'Pod oknami gry (ekwipunek, sklep itp.)']].forEach(([v, l]) => layerSel.append(el('option', { value: v, textContent: l, selected: layerCfg.mode === v })));
    const layerNote = el('div', { style: 'color:#ffd54f;font-size:10px;margin-top:2px' });
    layerSel.addEventListener('change', () => { layerCfg.mode = layerSel.value; writeLS(LAYER_KEY, layerCfg); layerNote.textContent = ''; setZ(null); layerApply(); });
    const layerDbg = isolate(el('textarea', { rows: 6, readOnly: true, placeholder: 'Diagnostyka warstw' })); layerDbg.style.fontSize = '10px';
    const layerBtn = el('button', { textContent: 'Diagnostyka warstw' });
    layerBtn.addEventListener('click', () => {
      const chain = n => { const a = []; for (let c = n; c && c !== document.documentElement && a.length < 6; c = c.parentElement) { const cs = getComputedStyle(c); a.push(c.tagName.toLowerCase() + (c.id ? '#' + c.id : '') + '.' + String(c.className || '').split(/\s+/).slice(0, 2).join('.') + ' z=' + cs.zIndex + ' ' + cs.position); } return a; };
      const out = {
        mode: layerCfg.mode, giZ: document.documentElement.style.getPropertyValue('--gi-z') || null,
        gameWindows: gameWins().slice(0, 12).map(n => ({ cls: String(n.className).slice(0, 60), z: getComputedStyle(n).zIndex, chain: chain(n) })),
        bodyChildren: [...document.body.children].slice(0, 40).map(n => { const cs = getComputedStyle(n); return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + '.' + String(n.className || '').slice(0, 30) + ' z=' + cs.zIndex + ' ' + cs.position; }),
        ours: [...document.querySelectorAll('.gi-float')].map(n => ({ id: n.id, z: getComputedStyle(n).zIndex, shown: n.style.display === 'block' }))
      };
      layerDbg.value = JSON.stringify(out, null, 1); layerDbg.select();
      if (navigator.clipboard) navigator.clipboard.writeText(layerDbg.value).catch(() => {});
    });
    menuView.append(el('div', { className: 'gi-rset' }, el('div', { style: 'font-weight:bold;margin-bottom:2px' }, 'Warstwa okien'), layerSel, layerNote));
    {
      const ids = Object.keys(SHARE_MAP).filter(id => ADDONS.some(x => x.id === id));
      const master = isolate(el('input', { type: 'checkbox' })), boxes = {};
      const sync = () => { master.checked = ids.every(id => isShared(id)); master.indeterminate = !master.checked && ids.some(id => isShared(id)); };
      const list = el('div', { style: 'display:none;margin-top:4px;max-height:170px;overflow-y:auto' });
      ids.forEach(id => { const a = ADDONS.find(x => x.id === id), cb = isolate(el('input', { type: 'checkbox', checked: isShared(id) })); boxes[id] = cb;
        cb.addEventListener('change', () => { setShare(id, cb.checked); sync(); });
        list.append(el('label', { style: 'display:block;margin:2px 0;font-size:11px' }, cb, ' ' + a.icon + ' ' + a.title)); });
      master.addEventListener('change', () => { ids.forEach(id => { setShare(id, master.checked); boxes[id].checked = master.checked; }); sync(); });
      sync();
      const more = el('button', { textContent: 'Wybierz osobno ▾', style: 'margin:4px 0 0;padding:2px 8px', onclick: () => { const o = list.style.display === 'none'; list.style.display = o ? 'block' : 'none'; more.textContent = o ? 'Wybierz osobno ▴' : 'Wybierz osobno ▾'; } });
      menuView.append(el('div', { className: 'gi-rset' }, el('div', { style: 'font-weight:bold;margin-bottom:2px' }, 'Dodatki wizualne – wszystkie postacie'),
        el('label', {}, master, ' Te same dodatki wizualne na wszystkich postaciach'),
        el('div', { style: 'color:#90a4ae;font-size:11px;margin-top:2px' }, 'Aury, tło, ramki, nicki, podświetlenia i inne ozdoby. Domyślnie wygląd jest wspólny. Odznaczenie zostawia tej postaci jej obecny wygląd na własność; ponowne zaznaczenie kopiuje wygląd tej postaci jako wspólny. Inne postacie wczytują zmiany po odświeżeniu gry.'), more, list));
    }
    layerApply();
    setInterval(() => { try { layerApply(); } catch (err) {  } }, 1500);

    function showView(id) {
      stopPick();
      const a = ADDONS.find(x => x.id === id);
      menuView.style.display = a ? 'none' : 'grid';
      ADDONS.forEach(x => { x.view.style.display = x === a ? '' : 'none'; });
      backBtn.style.display = a ? '' : 'none';
      curId = id;
      panel.style.width = win.w ? win.w + 'px' : (a && a.wide ? 'min(640px, 94vw)' : '');
      titleEl.textContent = a ? `${a.icon} ${a.title}` : 'Dodatki by Papiesz';
      if (a) panel.scrollTop = 0;
    }
    backBtn.addEventListener('click', () => showView(null));

    const closeBtn = el('button', { textContent: '✕', title: 'Zamknij okno' });
    titleEl.style.flex = '1';
    const themeSel = isolate(el('select', {}));
    THEMES.forEach(([v, l]) => themeSel.append(el('option', { value: v, textContent: l, selected: getTheme() === v })));
    const themeName = t => (THEMES.find(x => x[0] === t) || [0, t])[1];
    const themeBtn = el('button', { className: 'gi-themebtn', textContent: '🎨' });
    const syncTheme = t => { themeSel.value = t; themeBtn.title = 'Motyw: ' + themeName(t) + ' (kliknij, aby przełączyć na następny)'; };
    syncTheme(getTheme());
    themeSel.addEventListener('change', () => { setTheme(themeSel.value); syncTheme(themeSel.value); });
    themeBtn.addEventListener('click', () => { const i = THEMES.findIndex(x => x[0] === getTheme()); const nt = THEMES[(i + 1) % THEMES.length][0]; setTheme(nt); syncTheme(nt); });
    { const tb = el('div', { className: 'gi-rset' }, el('div', { style: 'font-weight:bold;margin-bottom:2px' }, 'Motyw okien'), tileify(themeSel, v => { const P = { game: ['#ffffff', '#d9b13a', '#8f8f8f'], fantasy: ['#f1e3a6', '#c9b25a', '#2f6a37'], classic: ['#e1f5fe', '#4fc3f7', '#1565c0'], crimson: ['#ff8a80', '#e0524a', '#6d2a2a'], violet: ['#cdb8ff', '#9575ff', '#4a3a85'], gold: ['#ffe082', '#d4af37', '#6e5a1e'], mono: ['#ffffff', '#9a9a9a', '#444444'] }[v]; return P ? `background:linear-gradient(135deg,${P[2]},${P[1]},${P[0]})` : null; }, 4), el('div', { style: 'color:#90a4ae;font-size:10px;margin-top:2px' }, 'Zmienia wygląd okien dodatków. Szybka zmiana: przycisk 🎨 w nagłówku.'), (() => { const c = isolate(el('input', { type: 'checkbox', checked: !!(gtView.getSync && gtView.getSync()) })); c.addEventListener('change', () => { if (gtView.setSync) gtView.setSync(c.checked); }); return el('label', { style: 'display:block;margin-top:6px;cursor:pointer' }, c, ' Kolor interfejsu gry („Motyw gry”) podąża za tym motywem'); })()); const first = [...menuView.children].find(c => c.className === 'gi-rset'); if (first) menuView.insertBefore(tb, first); else menuView.append(tb); }
    { const sets = [...menuView.children].filter(n => n.classList && n.classList.contains('gi-rset')); if (sets.length) { const d = el('details', { className: 'gi-gen', style: 'grid-column:1/-1;margin-top:6px;border-top:1px solid #333;padding-top:6px' }, el('summary', { textContent: '⚙ Ustawienia ogólne', style: 'cursor:pointer;font-weight:bold;padding:2px 0' })); sets.forEach(n => { n.style.borderTop = 'none'; d.append(n); }); menuView.append(d); } }
    const head = el('div', { id: 'gi-head', title: 'Przeciągnij, aby przesunąć okno. Dwuklik = pozycja i rozmiar domyślne.' }, backBtn, titleEl, themeBtn, closeBtn);
    panel = el('div', { id: 'gi-panel' }, head, menuView, ...ADDONS.map(a => a.view));
    showView(null);
    installTheme();

    const btn = el('div', { id: 'gi-btn', title: 'Dodatki by Papiesz' });

    function placePanel(x, y) {
      const w = panel.offsetWidth || 300;
      const nx = Math.min(Math.max(0, x), Math.max(0, window.innerWidth - Math.min(w, 120)));
      const ny = Math.min(Math.max(0, y), Math.max(0, window.innerHeight - 44));
      panel.style.left = nx + 'px'; panel.style.top = ny + 'px'; panel.style.bottom = 'auto';
      return { x: nx, y: ny };
    }
    const togglePanel = open => {
      panel.style.display = open ? 'block' : 'none';
      if (open && typeof win.x === 'number') placePanel(win.x, win.y);
      if (!open) stopPick();
    };
    btn.addEventListener('click', () => togglePanel(panel.style.display !== 'block'));
    closeBtn.addEventListener('click', () => togglePanel(false));

    if (typeof win.x === 'number') placePanel(win.x, win.y);
    if (win.h) panel.style.height = win.h + 'px';

    let drag = null;
    head.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button')) return;
      const r = panel.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
      try { head.setPointerCapture(e.pointerId); } catch (err) {  }
      e.preventDefault();
    });
    head.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = placePanel(e.clientX - drag.dx, e.clientY - drag.dy);
      win.x = p.x; win.y = p.y;
    });
    const endDrag = () => { if (!drag) return; drag = null; saveWin(); };
    head.addEventListener('pointerup', endDrag);
    head.addEventListener('pointercancel', endDrag);
    head.addEventListener('dblclick', e => {
      if (e.target.closest('button')) return;
      win = {}; saveWin();
      ['left', 'top', 'bottom', 'height'].forEach(p => { panel.style[p] = ''; });
      showView(curId);
    });

    let resizing = false;
    panel.addEventListener('mousedown', e => {
      if (e.target !== panel) return;
      const r = panel.getBoundingClientRect();
      resizing = r.right - e.clientX < 26 && r.bottom - e.clientY < 26;
    });
    const endResize = () => {
      if (!resizing) return;
      resizing = false;
      win.w = panel.offsetWidth; win.h = panel.offsetHeight; saveWin();
    };
    document.addEventListener('mouseup', endResize, true);
    document.addEventListener('pointerup', endResize, true);

    window.addEventListener('resize', () => {
      if (panel.style.display === 'block' && typeof win.x === 'number') placePanel(win.x, win.y);
    });

    document.body.append(btn, panel, imgSetWin.el, respWin.el, dropsWin.el, relogWin.el, respSetWin.el, dropsSetWin.el, relogSetWin.el, auraSetWin.el, haSetWin.el, chSetWin.el, lgSetWin.el, upSetWin.el, nkSetWin.el, kcWin.el, kcSetWin.el, rdWin.el, rdSetWin.el, qtWin.el, qtSetWin.el, ltSetWin.el, srWin.el, waWin.el, waSetWin.el, pmWin.el, pmSetWin.el, qpWin.el, qpSetWin.el, hhWin.el, hhSetWin.el, gfSetWin.el, scWin.el, ufWin.el, ufSetWin.el, srSetWin.el, xpWin.el, xpSetWin.el, e2SetWin.el, ghSetWin.el, mbSetWin.el, boSetWin.el, ksWin.el, ksSetWin.el, pcSetWin.el, ifSetWin.el, bgSetWin.el, dmSetWin.el, flameSetWin.el, gtSetWin.el);
    respWin.restore();
    if (rdEnabled) rdWin.restore();
    if (qtEnabled) qtWin.restore();
    if (srEnabled) srWin.restore();
    if (waEnabled) waWin.restore();
    if (pmEnabled) pmWin.restore();
    if (qpEnabled) qpWin.restore();
    if (ufEnabled) ufWin.restore();
    if (scEnabled) scWin.restore();
    if (hhEnabled) hhWin.restore();
    if (xpEnabled) xpWin.restore();
    [e2View, ghView, mbView, boView].forEach(v => { try { if (v.apply) v.apply(); } catch (e) { /* */ } });
    applyResp();
    dropsWin.restore();
    applyDrops();
    relogWin.restore();
    applyRelog();
    renderRules();
    setInterval(() => { if (mutGate('sweep', 2000)) sweep(); }, 600);
    // Dymki gry zawsze nad panelem miniMapPlus (i podobnymi nakładkami innych dodatków)
    (function tipAboveMap() {
      const topOf = n => { let c = n; while (c.parentElement && c.parentElement !== document.body && c.parentElement !== document.documentElement) c = c.parentElement; return c; };
      const zOf = n => { const z = parseInt(getComputedStyle(n).zIndex, 10); return isNaN(z) ? 0 : z; };
      const findMM = () => {
        const hit = [...document.querySelectorAll('body *')].filter(e => e.children.length < 8 && /miniMapPlus/.test(e.textContent || '') && (e.textContent || '').length < 200 && !e.closest('.gi-float,#gi-panel')).pop();
        if (!hit) return null; let c = hit, best = null;
        for (; c && c !== document.body; c = c.parentElement) { const ps = getComputedStyle(c).position; if (ps === 'fixed' || ps === 'absolute') best = c; }
        return best;
      };
      let mm = null;
      setInterval(() => {
        try {
          if (!mm || !mm.isConnected) mm = findMM();
          const tip = document.querySelector('.tip-layer'); if (!mm || !tip || getComputedStyle(mm).display === 'none') return;
          const tt = topOf(tip), mt = topOf(mm);
          if (zOf(mt) < 60 && getComputedStyle(mt).position !== 'static') mt.style.setProperty('z-index', '60', 'important');
          if (tt === mt || tt.contains(mm) || mt.contains(tip)) {
            const a = tip, b = mm; const zb = zOf(b); if (zOf(a) <= zb) a.style.setProperty('z-index', String(zb + 1), 'important');
          } else {
            const zt = zOf(tt), zm = zOf(mt);
            if (zm >= zt) { if (zt > 1) mt.style.setProperty('z-index', String(zt - 1), 'important'); else tt.style.setProperty('z-index', String(zm + 1), 'important'); }
          }
        } catch (e) { /* */ }
      }, 600);
    })();
    sweep();
    log('Załadowano v2.203.0' + (giChar() ? ' · ustawienia postaci ' + giChar() : ' · brak ID postaci (ustawienia wspólne)'));
  }

  let tries = 0;
  const wait = setInterval(() => {
    tries++;
    if (typeof W.Engine !== 'undefined' && document.body && !$('#gi-btn') && safe(() => W.Engine.hero.d.nick, null)) { clearInterval(wait); build(); }
    else if (tries > 240) clearInterval(wait);
  }, 500);
})();
