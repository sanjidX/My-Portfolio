/* Builds every page from window.PORTFOLIO (js/content.js).
   Content lives in content.js · markup and behaviour live here · the look lives in css/style.css. */
(function () {
  "use strict";
  var C = window.PORTFOLIO;
  if (!C) { return; }

  /* ---------- helpers ---------- */
  var doc = document, root = doc.documentElement;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || doc).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (location.hash) { root.style.scrollBehavior = "auto"; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* the last word of a multi-word heading is set as an italic accent; the text itself stays identical */
  function accent(t) {
    var m = /^(.*\s)(\S+)$/.exec(String(t));
    return m ? esc(m[1]) + '<span class="acc">' + esc(m[2]) + "</span>" : esc(t);
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function put(id, html, cls) { var e = doc.getElementById(id); if (e) { e.innerHTML = html; if (cls) { e.className = cls; } } }
  function wrap(html) { return '<div class="wrap">' + html + "</div>"; }
  function curFile() { return (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") + ".html"; }
  /* "Name (details)" -> details set in a quieter tone; "Bengali: Native" -> level label. Text stays identical. */
  function fmtItem(t) {
    var m = /^([^:()]+):\s+(\S.*)$/.exec(t);
    if (m) { return esc(m[1]) + '<span class="sr">:</span> <span class="lvl">' + esc(m[2]) + "</span>"; }
    m = /^(.+?)\s(\([^)]*\))$/.exec(t);
    return m ? esc(m[1]) + " <small>" + esc(m[2]) + "</small>" : esc(t);
  }
  function tagsH(list, cls) {
    return '<ul class="tags' + (cls ? " " + cls : "") + '">' + list.map(function (t) { return '<li class="tag">' + fmtItem(t) + "</li>"; }).join("") + "</ul>";
  }
  function ptsH(list) { return '<ul class="pts">' + list.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>"; }
  /* ---------- springs ----------
     Apple's two numbers: response (seconds, how quickly it gets there) and damping ratio (1 settles without overshoot, lower bounces).
     A spring state is { x, v }: it always moves on from where it is and how fast it is going, so any motion can be caught and redirected. */
  function springK(response, damping) { var w = 2 * Math.PI / response; return { k: w * w, c: 4 * Math.PI * damping / response }; }
  /* one step of a damped spring (mass 1), in small slices so it stays stable at any frame rate; false once it has settled */
  function springStep(s, to, k, c, dt, eps) {
    var n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, i;
    for (i = 0; i < n; i++) { s.v += (-k * (s.x - to) - c * s.v) * h; s.x += s.v * h; }
    if (Math.abs(s.x - to) < eps && Math.abs(s.v) < eps * 10) { s.x = to; s.v = 0; return false; }
    return true;
  }
  /* where a flick at v px/s comes to rest (Apple's projection, as a scroll view decelerates) */
  function project(v, d) { d = d || 0.998; return (v / 1000) * d / (1 - d); }
  /* past an edge the content follows less and less: resistance, not a wall */
  function rubber(over, dim) { return (over * dim * 0.55) / (dim + 0.55 * Math.abs(over)); }
  var ARROW = '<span class="arr" aria-hidden="true">→</span>';
  var NE = '<span class="arr ne" aria-hidden="true">↗</span>';
  var BB = '<span class="bb" aria-hidden="true"></span>';

  /* ---------- icons (24px line icons) ---------- */
  function icon(path, cls) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : "") + ">" + path + "</svg>";
  }
  var IC = {
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    audio: '<path d="M4 10v4M8 6v12M12 3v18M16 8v8M20 11v2"/>',
    text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
    qa: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    menu: '<path d="M4 8h16M4 16h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    seal: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/>',
    cap: '<path d="M2 9.5l10-5 10 5-10 5z"/><path d="M6 11.5v4.6c0 1.6 2.7 2.9 6 2.9s6-1.3 6-2.9v-4.6M22 9.5v5.5"/>',
    case: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V7M3 13h18"/>',
    bars: '<rect x="3" y="4" width="12" height="4" rx="2"/><rect x="3" y="10" width="18" height="4" rx="2"/><rect x="3" y="16" width="8" height="4" rx="2"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    chevL: '<path d="M15 6l-6 6 6 6"/>',
    chevR: '<path d="M9 6l6 6-6 6"/>',
    pause: '<path d="M9 5.5v13M15 5.5v13"/>',
    play: '<path d="M8 5v14l11-7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M20 14.6A8 8 0 0 1 9.4 4a8 8 0 1 0 10.6 10.6z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/>',
    /* skill icons (skills.icons in content.js names them "ic:<name>") */
    bbox: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><rect x="8.5" y="8.5" width="7" height="7" rx="1"/>',
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    car: '<path d="M3 16.5V12l2.2-5.4A1.5 1.5 0 0 1 6.6 5.6h10.8a1.5 1.5 0 0 1 1.4 1L21 12v4.5zM3 12h18M5 16.5V19M19 16.5V19"/><circle cx="7.5" cy="14.3" r=".6"/><circle cx="16.5" cy="14.3" r=".6"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.4"/><path d="M3.3 10.5h6.3M14.4 10.5h6.3M12 14.4v6.6"/>',
    headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/>',
    shield: '<path d="M12 3l8 3v6c0 4.6-3.4 8.3-8 9-4.6-.7-8-4.4-8-9V6z"/>',
    alert: '<path d="M10.3 4.2L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4.5M12 17.5h.01"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M5.8 16.2c.6-1.4 1.8-2.1 3.2-2.1s2.6.7 3.2 2.1M15 10h3.5M15 13.5h3.5"/>',
    compare: '<rect x="3" y="4" width="7.5" height="16" rx="1.5"/><rect x="13.5" y="4" width="7.5" height="16" rx="1.5"/><path d="M5.5 9h2.5M5.5 12.5h2.5M16 9h2.5M16 12.5h2.5"/>',
    translate: '<path d="M3 5.5h10M8 3.5v2M10.5 5.5c-.8 3.8-3.4 6.8-7 8.3M6 8.5c1.2 2.2 3 3.9 5.2 5"/><path d="M13 21l4-9 4 9M14.4 18h5.2"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    db: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>',
    book: '<path d="M4 19.5v-15A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5zm0 0A1.5 1.5 0 0 0 5.5 21H20"/><path d="M8.5 7.5h7"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 3.3-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.6 3.5 5.2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5l-4.6-4.6"/>',
    clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 13.5h6M9 17h3.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    chart: '<path d="M4 4v16h16M8.5 16.5v-4M12.5 16.5V8M16.5 16.5v-6"/>',
    pie: '<path d="M11 4.1A8 8 0 1 0 19.9 13H11z"/><path d="M14 3.2A8 8 0 0 1 20.8 10H14z"/>',
    scatter: '<path d="M4 4v16h16"/><circle cx="9" cy="14.5" r="1.2"/><circle cx="12.5" cy="10" r="1.2"/><circle cx="17" cy="7" r="1.2"/><circle cx="15.5" cy="14" r="1.2"/>',
    flow: '<rect x="3" y="3.5" width="6.5" height="6.5" rx="1.5"/><rect x="14.5" y="14" width="6.5" height="6.5" rx="1.5"/><path d="M9.5 6.8h6.3a2 2 0 0 1 2 2V14M15 11.2l2.8 2.8 2.8-2.8"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
    sparkle: '<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.4 2.5 3.7 5.5 3.7 9s-1.3 6.5-3.7 9c-2.4-2.5-3.7-5.5-3.7-9S9.6 5.5 12 3z"/>',
    refresh: '<path d="M19.5 10.5A7.7 7.7 0 0 0 5.6 7.2L4 9M4 4.5V9h4.5M4.5 13.5a7.7 7.7 0 0 0 13.9 3.3L20 15M20 19.5V15h-4.5"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5M3 16.5l9 5 9-5"/>',
    kanban: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16M5.5 8h1.5M11.2 8h1.6M17 8h1.5M5.5 11.5h1.5M17 11.5h1.5"/>',
    doc: '<path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14 3v5h5M9 12.5h6.5M9 16h6.5"/>',
    present: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20.5h8M7 12.5l3-3 2.2 2.2L16.5 7.5"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9.3 10h.01M12.6 10h.01M15.9 10h.01M18.5 10h.01M7.5 14h9"/>'
  };
  /* filled brand marks for the social links (they follow the text colour) */
  var SOC = {
    linkedin: '<svg viewBox="0 0 128 128" fill="currentColor" aria-hidden="true"><path d="M116 3H12a8.91 8.91 0 00-9 8.8v104.42a8.91 8.91 0 009 8.78h104a8.93 8.93 0 009-8.81V11.77A8.93 8.93 0 00116 3zM39.17 107H21.06V48.73h18.11zm-9-66.21a10.5 10.5 0 1110.49-10.5 10.5 10.5 0 01-10.54 10.48zM107 107H88.89V78.65c0-6.75-.12-15.44-9.41-15.44s-10.87 7.36-10.87 15V107H50.53V48.73h17.36v8h.24c2.42-4.58 8.32-9.41 17.13-9.41C103.6 47.28 107 59.35 107 75z"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>'
  };
  /* the social links (contact in content.js): LinkedIn, GitHub (once set) and email, as round icon buttons */
  function socialsH(cls) {
    var K = C.contact || {}, L = (C.hero && C.hero.socials) || {}, out = [];
    if (K.linkedin) { out.push('<li><a class="soc" href="' + esc(K.linkedin) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(L.linkedin || "LinkedIn") + '" title="' + esc(L.linkedin || "LinkedIn") + '">' + SOC.linkedin + "</a></li>"); }
    if (K.github) { out.push('<li><a class="soc" href="' + esc(K.github) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(L.github || "GitHub") + '" title="' + esc(L.github || "GitHub") + '">' + SOC.github + "</a></li>"); }
    if (K.email) { out.push('<li><a class="soc" href="mailto:' + esc(K.email) + '" aria-label="' + esc((L.email || "Email") + ": " + K.email) + '" title="' + esc(L.email || "Email") + '">' + icon(IC.mail) + "</a></li>"); }
    return out.length ? '<ul class="socs' + (cls ? " " + cls : "") + '">' + out.join("") + "</ul>" : "";
  }

  /* ---------- skill tiles ----------
     A small tile per skill: a logo (assets/icons/<name>.svg on a white tile), a line icon ("ic:<name>") or a lettermark ("lt:<text>"),
     as named in skills.icons (content.js). The lookup tries the whole name, then the name without its note in brackets or its level.
     A suite (skills.suites: Microsoft Office, Google Workspace) also shows its apps as a row of small icons under its name. */
  var SKI = (C.skills && C.skills.icons) || {}, SUITES = (C.skills && C.skills.suites) || {};
  function iconSrc(spec) { return "assets/icons/" + esc(spec) + (/\.\w+$/.test(spec) ? "" : ".svg"); } /* a name with its own extension is used as it is */
  function markH(spec) {
    spec = spec || "ic:qa";
    if (spec.indexOf("ic:") === 0) { return '<span class="mk mk--ic" aria-hidden="true">' + icon(IC[spec.slice(3)] || IC.qa) + "</span>"; }
    if (spec.indexOf("lt:") === 0) { var t = spec.slice(3); return '<span class="mk mk--lt' + (t.length > 2 ? " mk--lt3" : "") + '" aria-hidden="true">' + esc(t) + "</span>"; }
    return '<span class="mk mk--logo" aria-hidden="true"><img src="' + iconSrc(spec) + '" alt="" width="24" height="24" loading="lazy" decoding="async"></span>';
  }
  function skillMark(name, fallback) {
    var bare = String(name).replace(/\s*\([^)]*\)\s*$/, ""), base = bare.replace(/:\s.*$/, "");
    return SKI[name] || SKI[bare] || SKI[base] || fallback;
  }
  function tilesH(list, fallback, cls) {
    return '<ul class="sks' + (cls ? " " + cls : "") + '">' + list.map(function (t) {
      var apps = SUITES[t];
      if (apps) { /* the apps' names are read out with the suite's ("Microsoft Office Suite: Word, Excel, …") */
        return '<li class="skt skt--suite">' + markH(skillMark(t, fallback)) + '<span class="skt-n">' + esc(t) + '<span class="sr">: </span><span class="skt-apps">' + apps.map(function (a, i) {
          return '<span class="skt-app" title="' + esc(a[1]) + '"><img src="' + iconSrc(a[0]) + '" alt="" width="18" height="18" loading="lazy" decoding="async"><span class="sr">' + esc(a[1]) + (i < apps.length - 1 ? ", " : "") + "</span></span>";
        }).join("") + "</span></span></li>";
      }
      return '<li class="skt">' + markH(skillMark(t, fallback)) + '<span class="skt-n">' + fmtItem(t) + "</span></li>";
    }).join("") + "</ul>";
  }

  /* ---------- illustrative visuals (generated SVG, never real client data) ---------- */
  var vgc = 0;
  function gid() { return "vg" + (++vgc); } /* gradient and pattern ids must be unique on the page */
  function n1(v) { return Math.round(v * 10) / 10; }
  function rect(cls, x, y, w, h, rx) { return '<rect class="' + cls + '" x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '"' + (rx ? ' rx="' + rx + '"' : "") + "/>"; }
  function txt(cls, x, y, t, mid) { return '<text class="' + cls + '" x="' + n1(x) + '" y="' + y + '"' + (mid ? ' text-anchor="middle"' : "") + ">" + t + "</text>"; }
  function chip(x, y, w, t) { return rect("v-chip", x, y, w, 16, 8) + txt("v-tb", x + w / 2, y + 11, t, true); }
  function stops(a, b) { return '<stop class="' + a + '" offset="0"/><stop class="' + b + '" offset="1"/>'; }
  function linear(id, a, b, x2, y2) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '" y2="' + y2 + '">' + stops(a, b) + "</linearGradient>"; }
  function frame(inner, alt) {
    return '<svg viewBox="0 0 320 180" role="img" aria-label="' + esc(alt) + '" xmlns="http://www.w3.org/2000/svg">' + inner + "</svg>";
  }
  /* the standard canvas: flat background with a faint accent wash */
  function W(inner, alt) {
    var g = gid();
    return frame("<defs>" + linear(g, "v-g0", "v-g1", 1, 1) + '</defs><rect class="v-bg" width="320" height="180"/><rect width="320" height="180" fill="url(#' + g + ')"/>' + inner, alt);
  }
  /* segs: [first bar, end bar, colour class, label] · rows: [speaker colour, word widths, highlighted word] */
  function wave(segs, rows) {
    var tint = { "v-a": "v-band", "v-b": "v-band2", "v-m": "v-band0" }, o = "", i, k, c, h;
    segs.forEach(function (g) {
      var x1 = 14 + g[0] * 6.4, x2 = 14 + g[1] * 6.4 - 2.8;
      o += rect(tint[g[2]], x1 - 1.5, 32, x2 - x1 + 3, 68, 7) + '<path class="v-ln" d="M' + n1(x1 + 3) + " 101H" + n1(x2 - 3) + '"/>' + txt("v-t", (x1 + x2) / 2, 113, g[3], true);
    });
    for (i = 0; i < 46; i++) {
      c = "v-a";
      for (k = 0; k < segs.length; k++) { if (i >= segs[k][0] && i < segs[k][1]) { c = segs[k][2]; } }
      h = Math.min(56, 5 + Math.abs(Math.sin(i * 0.55) * 28 + Math.cos(i * 1.7) * 13));
      o += '<rect class="' + c + ' eq" style="--k:' + i + '" x="' + n1(14 + i * 6.4) + '" y="' + n1(66 - h / 2) + '" width="3.6" height="' + n1(h) + '" rx="1.8"/>';
    }
    o += '<path class="v-head" d="M104 26V99"/><circle class="v-headf" cx="104" cy="26" r="3"/>'; /* playhead */
    rows.forEach(function (row, n) { /* transcript lines under the waveform */
      var x = 28, y = 128 + n * 16;
      o += '<circle class="' + row[0] + '" cx="18" cy="' + (y + 3) + '" r="3.5"/>';
      row[1].forEach(function (w, j) {
        if (j === row[2]) { o += rect("v-hl", x - 3, y - 3, w + 6, 12, 4); }
        o += rect("v-m", x, y, w, 6, 3);
        x += w + 8;
      });
    });
    return o;
  }
  var V = {
    video: function (sweep) {
      var id = gid(), px = sweep ? 48 : 160, ticks = "", o, x;
      /* sky, skyline and road */
      o = "<defs>" + linear(id + "s", "v-sky0", "v-sky1", 0, 1) + linear(id + "r", "v-road0", "v-road1", 0, 1) +
        '<radialGradient id="' + id + 'g">' + stops("v-glow0", "v-glow1") + '</radialGradient><radialGradient id="' + id + 't">' + stops("v-tail0", "v-tail1") + "</radialGradient></defs>" +
        '<rect width="320" height="136" fill="url(#' + id + 's)"/><ellipse cx="160" cy="68" rx="140" ry="30" fill="url(#' + id + 'g)"/>';
      [[6, 14, 12], [22, 10, 20], [36, 18, 9], [60, 9, 15], [74, 22, 7], [102, 11, 11], [118, 16, 6], [188, 13, 8], [206, 9, 17], [219, 21, 10], [246, 12, 22], [262, 17, 11], [284, 10, 16], [298, 18, 8]].forEach(function (b) {
        o += rect("v-city", b[0], 68 - b[2], b[1], b[2], 1);
      });
      o += '<rect class="v-ground" y="68" width="320" height="68"/><path fill="url(#' + id + 'r)" d="M146 68H174L322 136H-2Z"/><path class="v-edge" d="M146 68L-2 136M174 68L322 136"/>';
      /* lane markings, wider as they get closer */
      [[155.4, 105], [164.6, 215]].forEach(function (lane) {
        [[0.05, 0.1], [0.18, 0.27], [0.4, 0.55], [0.7, 0.95]].forEach(function (d) {
          var ax = lane[0] + (lane[1] - lane[0]) * d[0], bx = lane[0] + (lane[1] - lane[0]) * d[1],
            ay = n1(68 + 68 * d[0]), by = n1(68 + 68 * d[1]), aw = 0.25 + 1.5 * d[0], bw = 0.25 + 1.5 * d[1];
          o += '<path class="v-dash" d="M' + n1(ax - aw) + " " + ay + "H" + n1(ax + aw) + "L" + n1(bx + bw) + " " + by + "H" + n1(bx - bw) + 'Z"/>';
        });
      });
      /* farther vehicle, then the lead vehicle with its box and event tag */
      o += '<ellipse class="v-shadow" cx="124" cy="87" rx="13" ry="2"/>' + rect("v-wheel", 114, 82, 4, 5, 1) + rect("v-wheel", 130, 82, 4, 5, 1) +
        '<path class="v-car2" d="M114 85v-6l4-1 2-5h8l2 5 4 1v6z"/><path class="v-glass" d="M119.5 77.5l1.4-3h6.2l1.4 3z"/>' + rect("v-tail", 115, 79.5, 3.5, 1.8) + rect("v-tail", 129.5, 79.5, 3.5, 1.8) + rect("v-box2", 110, 69, 28, 21, 1) +
        '<ellipse class="v-shadow" cx="163" cy="105" rx="28" ry="4"/>' + rect("v-wheel", 143, 97, 8, 8, 2) + rect("v-wheel", 175, 97, 8, 8, 2) +
        '<path class="v-car" d="M141 101V91q0-5 6-6l5-11q1-2 4-2h14q3 0 4 2l5 11q6 1 6 6v10z"/><path class="v-glass" d="M150.5 84l4-8.5q.5-1 2-1h13q1.5 0 2 1l4 8.5z"/>' +
        '<circle cx="148" cy="92" r="9" fill="url(#' + id + 't)"/><circle cx="178" cy="92" r="9" fill="url(#' + id + 't)"/>' + rect("v-tail", 143.5, 90, 9, 3.6, 1.5) + rect("v-tail", 173.5, 90, 9, 3.6, 1.5) + rect("v-plate", 157, 94, 12, 4.5, 1) +
        '<rect class="v-box" x="136" y="68" width="54" height="42" opacity=".55"/><path class="v-corner" d="M136 76v-8h8M182 68h8v8M190 102v8h-8M144 110h-8v-8"/>' +
        rect("v-tag", 135, 53, 72, 13, 3) + txt("v-tagt", 171, 62.4, "harsh braking", true);
      /* on-screen text and driver camera */
      o += '<circle class="v-rec" cx="14" cy="14" r="3"/>' + txt("v-t", 21, 17, "road view") + txt("v-tm", 11, 30, "00:14:08") +
        rect("v-inset", 238, 8, 74, 48, 6) + '<circle class="v-sil" cx="275" cy="23" r="7"/><path class="v-sil" d="M262 42q2-11 13-11t13 11z"/><path class="v-corner v-thin" d="M264 17v-4h4M282 13h4v4M286 29v4h-4M268 33h-4v-4"/>' + txt("v-tm", 275, 52, "driver cam", true);
      /* event timeline */
      for (x = 16; x <= 304; x += 8) { ticks += "M" + x + " 142v" + ((x - 16) % 48 ? 2.5 : 5); }
      o += '<rect class="v-tl" y="136" width="320" height="44"/><path class="v-sep" d="M0 136H320"/><path class="v-tick" d="' + ticks + '"/>' +
        rect("v-track", 16, 153, 288, 2, 1) + rect("v-ev", 36, 151, 24, 6, 3) + rect("v-on", 140, 151, 40, 6, 3) + rect("v-ev", 250, 151, 24, 6, 3) +
        txt("v-t", 48, 171, "acceleration", true) + txt("v-tb", 160, 171, "harsh braking", true) + txt("v-t", 262, 171, "cornering", true) +
        '<g class="' + (sweep ? "sweep" : "") + '"><path class="v-head" d="M' + px + ' 142v19"/><path class="v-headf" d="M' + (px - 3.5) + ' 139h7l-3.5 4.5z"/></g>';
      return frame(o, "Dashcam frame with an event tag and timeline");
    },
    transcript: function () {
      return W(wave([[0, 17, "v-a", "speaker 1"], [17, 31, "v-b", "speaker 2"], [31, 38, "v-b", "overlap"], [38, 46, "v-m", "[noise]"]],
        [["v-a", [38, 26, 52, 30, 44], 2], ["v-b", [24, 48, 34, 58]], ["v-a", [46, 30, 40]]]) + chip(236, 8, 72, "DTMF tone"), "Audio waveform with speaker, overlap and noise tags");
    },
    noise: function () {
      return W(wave([[0, 22, "v-a", "speech"], [22, 34, "v-m", "noise"], [34, 46, "v-a", "speech"]],
        [["v-a", [38, 26, 52, 30, 44], 2], ["v-a", [46, 30, 40]]]), "Audio waveform with speech and noise tags");
    },
    moderation: function () {
      /* [label, colour, first line width, second line width, flagged phrase start, flagged phrase width] */
      var items = [["hate speech", "v-r", 150, 118, 60, 46], ["PII", "v-b", 132, 140, 8, 40], ["med. misinfo", "v-p", 158, 104, 34, 52]], o = "";
      items.forEach(function (e, n) {
        var y = 12 + n * 46;
        o += rect("v-card", 12, y, 296, 40, 9) + '<circle class="v-av" cx="28" cy="' + (y + 20) + '" r="8"/>' +
          '<rect class="' + e[1] + '" x="' + (42 + e[4]) + '" y="' + (y + 9) + '" width="' + (e[5] + 4) + '" height="11" rx="3" opacity=".32"/>' +
          rect("v-m", 44, y + 12, e[2], 5, 2.5) + rect("v-m", 44, y + 23, e[3], 5, 2.5) +
          rect("v-chip", 212, y + 12, 88, 16, 8) + '<circle class="' + e[1] + '" cx="222" cy="' + (y + 20) + '" r="3"/>' + txt("v-tb", 261, y + 23, e[0], true);
      });
      return W(o + txt("v-tb", 16, 166, "3,700+ items reviewed"), "Text items with risk category labels");
    },
    voice: function () {
      var id = gid(), o = "<defs>" + linear(id, "v-s0", "v-s1", 1, 1) + "</defs>";
      ["pronunciation", "clarity", "tone", "overall quality"].forEach(function (t, n) {
        var y = 20 + n * 36, j, h;
        o += rect("v-card", 14, y, 170, 28, 14) + '<circle class="v-a" cx="28" cy="' + (y + 14) + '" r="8"/><path class="v-ck" d="M24 ' + (y + 14) + 'l3 3 6-6"/>' + txt("v-tb", 42, y + 17, t);
        for (j = 0; j < 8; j++) {
          h = 4 + Math.abs(Math.sin((n * 8 + j) * 1.3)) * 11;
          o += '<rect class="v-m eq" style="--k:' + (n * 8 + j) + '" x="' + (134 + j * 5) + '" y="' + n1(y + 14 - h / 2) + '" width="2.4" height="' + n1(h) + '" rx="1.2"/>';
        }
      });
      o += '<circle class="v-ring2" cx="252" cy="82" r="38"/><circle cx="252" cy="82" r="38" fill="none" stroke="url(#' + id + ')" stroke-width="7" stroke-linecap="round" transform="rotate(-90 252 82)"/>' +
        '<text x="252" y="88" text-anchor="middle" class="v-tb" style="font-size:18px">100%</text>' + txt("v-t", 252, 140, "guideline", true) + txt("v-t", 252, 152, "adherence", true);
      return W(o, "Voiceover criteria checklist");
    },
    context: function () {
      var o = "", P = function (x, lab) { return '<rect class="ctx-p" x="' + x + '" y="8" width="146" height="164" rx="10"/><text class="v-t" x="' + (x + 10) + '" y="24">' + lab + "</text>"; };
      o += P(10, "A · everyday talk") + P(164, "B · said in anger");
      o += '<path class="ctx-tone" d="M120 21q3-3 6.5 0t6.5 0t6.5 0t6.5 0"/><path class="ctx-tone ctx-hot" d="M272 21l3-5 4 10 4-9 3 7 4-8 3 9 3-4"/>'; /* calm and raised tone */
      o += '<rect class="ctx-b" x="20" y="34" width="92" height="22" rx="9"/><rect class="v-m" x="29" y="42" width="66" height="6" rx="3"/>';
      o += '<rect class="ctx-b" x="40" y="64" width="108" height="30" rx="9"/><rect class="v-m" x="48" y="76" width="30" height="6" rx="3"/>' +
        '<g class="ctx-wA"><rect class="ctx-chip" x="84" y="70" width="58" height="16" rx="8"/><text class="v-tc" x="113" y="81" text-anchor="middle">animal word</text></g>';
      o += '<rect class="ctx-b" x="20" y="102" width="74" height="20" rx="9"/><rect class="v-m" x="29" y="109" width="50" height="6" rx="3"/>';
      o += '<g class="ctx-tA"><rect class="ctx-ok" x="20" y="138" width="126" height="22" rx="11"/><path class="ctx-okc" d="M31 149l3 3 6-6"/><text class="v-tb" x="46" y="152">neutral · literal</text></g>';
      o += '<rect class="ctx-b" x="174" y="34" width="86" height="22" rx="9"/><rect class="v-m" x="183" y="42" width="60" height="6" rx="3"/>';
      o += '<rect class="ctx-b ctx-angry" x="186" y="64" width="116" height="30" rx="9"/><rect class="v-m" x="194" y="76" width="32" height="6" rx="3"/>' +
        '<g class="ctx-wB"><rect class="ctx-chip ctx-chipB" x="236" y="70" width="58" height="16" rx="8"/><text class="v-tc" x="265" y="81" text-anchor="middle">animal word</text></g>' +
        '<circle class="v-r" cx="300" cy="64" r="7"/><text x="300" y="67.5" text-anchor="middle" class="ctx-bang">!</text>';
      o += '<path class="ctx-arrow" d="M238 96C228 110 214 112 204 112"/><circle class="ctx-person" cx="194" cy="108" r="6"/><path class="ctx-person" d="M184 126c2-7 18-7 20 0"/>';
      o += '<g class="ctx-tB"><rect class="ctx-bad" x="174" y="138" width="128" height="22" rx="11"/><text class="ctx-badc" x="186" y="153">!</text><text class="v-tb" x="198" y="152">insult · targeted</text></g>';
      return W(o, "The same word labeled neutral in an everyday conversation and an insult when said in anger at a person");
    },
    dataset: function () {
      var id = gid(), hue = ["v-a", "v-b", "v-p", "v-b", "v-a", "v-p", "v-p", "v-a", "v-b"], i, x, y, o;
      o = '<defs><pattern id="' + id + '" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="v-hatch" d="M1 0V5"/></pattern></defs>';
      for (i = 0; i < 9; i++) {
        x = 16 + (i % 3) * 58; y = 18 + Math.floor(i / 3) * 46;
        o += rect("v-card", x, y, 52, 40, 6) + '<circle class="' + hue[i] + '" cx="' + (x + 11 + (i % 3) * 3) + '" cy="' + (y + 12) + '" r="5" opacity=".9"/>' +
          '<path class="' + hue[i] + '" d="M' + (x + 3) + " " + (y + 37) + 'l13-15 10 9 8-8 15 14z" opacity=".4"/>';
        if (i === 2 || i === 4 || i === 6) {
          o += rect("v-mark", x + 24, y + 8, 22, 24, 3) + '<rect x="' + (x + 24) + '" y="' + (y + 8) + '" width="22" height="24" rx="3" fill="url(#' + id + ')"/>' + rect("v-box", x + 22, y + 6, 26, 28);
        }
      }
      o += '<path class="v-ln" d="M196 80H226M220 74l6 6-6 6"/><text class="v-tb" x="262" y="82" text-anchor="middle" style="font-size:18px">1,000+</text>' +
        txt("v-t", 262, 96, "samples / week", true) + txt("v-t", 16, 170, "composited and masked");
      return W(o, "Grid of composite image tiles with masked regions");
    }
  };

  /* ---------- shared components ---------- */
  var p = C.profile, cats = C.work.categories, page = doc.body.getAttribute("data-page"), base = page === "home" ? "" : "index.html";
  function org(o) { return (C.orgs || {})[o] || {}; }
  function orgShort(o) { return org(o).short || o; }
  /* named: the logo carries the organisation's name for screen readers (where no visible text names it) */
  function logoTile(name, size, named) {
    var o = (C.orgs || {})[name];
    if (!o) { return named ? '<span class="sr">' + esc(name) + "</span>" : ""; }
    var cls = "lg lg--" + (size || "md") + (o.wide ? " lg--wide" : "");
    if (o.logo) { return '<span class="' + cls + '"><img src="' + esc(o.logo) + '" alt="' + (named ? esc(o.alt || name) : "") + '" loading="lazy" decoding="async"></span>'; }
    return '<span class="' + cls + ' lg--mono"' + (named ? ' role="img" aria-label="' + esc(name) + '"' : ' aria-hidden="true"') + ">" + esc(o.mono || name.charAt(0)) + "</span>";
  }
  /* the eyebrow over a section heading ("Data annotation · Projects"); "01 · Results" still gives a numbered label */
  function kicker(eb, heading) {
    if (!eb) { return ""; }
    var m = /^(\d+)\s*·\s*(.+)$/.exec(eb);
    if (!m) { return '<p class="shead-k k"><i class="ek" aria-hidden="true"></i>' + esc(eb) + "</p>"; }
    var same = heading && m[2].toLowerCase() === String(heading).toLowerCase();
    return '<p class="shead-k k"><b>' + esc(m[1]) + "</b>" + (same ? "" : '<span class="sr"> · </span><span>' + esc(m[2]) + "</span>") + "</p>";
  }
  /* section header: eyebrow, heading and intro on the left; act ({ label, href }) is a link on the right, such as "Full history" */
  function secHead(eb, h, sub, act) {
    return '<header class="shead reveal"><div class="shead-t">' + kicker(eb, h) + "<h2>" + accent(h) + "</h2>" + (sub ? '<p class="sub">' + esc(sub) + "</p>" : "") + "</div>" +
      (act && act.label ? '<a class="shead-a" href="' + esc(act.href) + '">' + esc(act.label) + ARROW + "</a>" : "") + "</header>";
  }
  function photoH(sz, eager, decor) {
    var ph = p.photo;
    if (!ph) { return ""; }
    var b = ph.base, ws = ph.sizes, big = ws[ws.length - 1];
    function ss(ext) { return ws.map(function (w) { return b + "-" + w + "." + ext + " " + w + "w"; }).join(", "); }
    return '<picture><source type="image/webp" srcset="' + ss("webp") + '" sizes="' + sz + '"><img src="' + b + "-" + big + '.jpg" srcset="' + ss("jpg") + '" sizes="' + sz + '" width="' + big + '" height="' + big + '" alt="' + (decor ? "" : esc(ph.alt)) + '" style="object-position:' + esc(ph.position || "50% 20%") + '" ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async"></picture>';
  }
  var logoInner = '<span class="logo-m" aria-hidden="true">' + esc(p.short.charAt(0)) + BB + '</span><span class="logo-t">' + esc(p.short) + "<span>.</span></span>";

  function buildMenu() {
    var cur = curFile(), live = cats.filter(function (f) { return f.items.length; });
    $("#menu").innerHTML = C.nav.map(function (n) {
      var here = n.href === cur, cc = here ? ' cur" aria-current="page' : "";
      if (n.cta) { return '<a class="nav-cta" href="' + esc(n.href) + '">' + esc(n.label) + "</a>"; }
      if (n.dynamic === "projects" && live.length) {
        return '<div class="dd"><a class="nl' + cc + '" href="' + esc(n.href) + '">' + esc(n.label) + icon(IC.chev, "chev") + '</a><div class="dd-p">' + live.map(function (f) {
          return '<div class="dd-g">' + (live.length > 1 ? '<span class="k">' + esc(f.label) + "</span>" : "") + f.items.map(function (x) {
            return '<a class="dd-i" href="work.html#' + esc(f.id) + "/" + esc(x.id) + '">' + logoTile(x.org, "sm") + "<span><b>" + esc(x.title) + "</b><small>" + esc(orgShort(x.org)) + " · " + esc(x.type) + "</small></span></a>";
          }).join("") + "</div>";
        }).join("") + "</div></div>";
      }
      if (n.more) {
        var inMore = n.more.some(function (m) { return m.href === cur; });
        return '<div class="dd dd--more"><button class="nl' + (inMore ? " cur" : "") + '" type="button" aria-expanded="false" aria-controls="dd-more">' + esc(n.label) + icon(IC.chev, "chev") +
          '</button><div class="dd-p" id="dd-more">' + n.more.map(function (m) {
            return '<a class="dd-i dd-i--t" href="' + esc(m.href) + '"' + (m.href === cur ? ' aria-current="page"' : "") + "><span><b>" + esc(m.label) + "</b>" + (m.text ? "<small>" + esc(m.text) + "</small>" : "") + "</span></a>";
          }).join("") + "</div></div>";
      }
      return '<a class="nl' + cc + '" href="' + esc(n.href) + '">' + esc(n.label) + "</a>";
    }).join("");
    $$("#menu > *").forEach(function (c, i) { c.style.setProperty("--i", i); });
    /* "More" opens on a click as well as on hover (a click does not focus a button in every browser); Escape or a click elsewhere closes it */
    $$(".dd--more").forEach(function (d) {
      var b = $("button", d);
      function set(o) { d.classList.toggle("open", o); b.setAttribute("aria-expanded", o ? "true" : "false"); }
      b.addEventListener("click", function () { set(!d.classList.contains("open")); });
      doc.addEventListener("pointerdown", function (e) { if (!d.contains(e.target)) { set(false); } });
      d.addEventListener("keydown", function (e) { if (e.key === "Escape" && d.classList.contains("open")) { set(false); b.focus(); } });
      d.addEventListener("focusout", function (e) { if (e.relatedTarget && !d.contains(e.relatedTarget)) { set(false); } });
    });
  }
  $("#logo").innerHTML = logoInner;
  $("#logo").setAttribute("href", base + "#hero");
  $("#burger").innerHTML = icon(IC.menu, "i-menu") + icon(IC.close, "i-close");
  buildMenu();
  /* the theme button sits in the bar beside the menu button (not on the story page, which is always dark) */
  var themeBtn = null;
  if (page !== "story") {
    themeBtn = doc.createElement("button");
    themeBtn.className = "icon-btn theme-btn";
    themeBtn.type = "button";
    themeBtn.innerHTML = icon(IC.sun, "i-sun") + icon(IC.moon, "i-moon");
    $("#burger").parentNode.insertBefore(themeBtn, $("#burger"));
  }

  /* ---------- home ---------- */
  /* ---------- home hero ----------
     Text on the left. On the right the 3D ID card on a lanyard (js/lanyard.js): drag it or click to flip it. It is the only photo on the
     home page. With reduced motion, data saver, no WebGL or any error, the framed portrait stands in for it (never both).
     The data strands (js/strands.js) run behind it all; hovering the name shows an annotation frame around it. */
  var HX = C.hero || {};
  /* the card's still pictures (captured from the card itself, at twice the slot's size): from 760 px wide, and below */
  var LY_POSTER = { wide: "assets/id-card-poster.webp", narrow: "assets/id-card-poster-sp.webp" };
  /* the first sign of a visitor: a wheel turn, a pointer move or press, a touch or a key, or a page already scrolled past 50 px
     (a restored position). The ID card and the data strands (js/strands.js keeps its own copy) start then, so the first screen
     never waits for 3D */
  function firstInput(fn) {
    var evs = ["wheel", "pointermove", "pointerdown", "touchstart", "keydown"], opt = { passive: true, capture: true }, done = false;
    function go() {
      if (done) { return; }
      done = true;
      evs.forEach(function (e) { window.removeEventListener(e, go, opt); });
      window.removeEventListener("scroll", far, opt);
      fn();
    }
    function far() { if (window.pageYOffset > 50) { go(); } }
    evs.forEach(function (e) { window.addEventListener(e, go, opt); });
    window.addEventListener("scroll", far, opt);
    far();
  }
  var LYH =page === "home" && p.photo && p.lanyard && p.lanyard.enabled && lanyardOK() ? p.lanyard : null;
  var hxGrab = function () {};
  function portraitH() {
    return '<div class="hx-float"><div class="hx-card"><div class="hx-frame"><div class="hx-ph">' + photoH("(min-width:1000px) 420px, 84vw", true) +
      '</div><span class="hx-glare" aria-hidden="true"></span></div><span class="hx-hi" aria-hidden="true">' + esc(HX.hello) + "</span></div></div>";
  }
  /* the figures under the hero, counted from the content (hero.glance keys) */
  function glanceCount(key) {
    var n = 0;
    if (key === "projects") { cats.forEach(function (f) { n += f.items.length; }); return n; }
    if (key === "roles") { return ((C.experience || {}).items || []).length; }
    if (key === "certs") { return ((C.certs || {}).items || []).length; }
    if (key === "languages") { return (((C.skills || {}).groups || []).filter(function (g) { return g.id === "languages"; })[0] || { list: [] }).list.length; }
    return 0;
  }
  function tabAttr(x) { return x.tab ? ' data-tab="' + esc(x.tab) + '"' : ""; }
  function heroH() {
    var H = C.hero || {}, A = C.about || {}, d0 = ((C.education || {}).degrees || [])[0];
    var edu = [d0 && d0.name, d0 && d0.short, p.location].filter(Boolean);
    var bio = [A.lead].concat(A.paragraphs || []).filter(Boolean).join(" ");
    var main = '<div class="hx-main">' + (H.badge ? '<p class="hero-k">' + esc(H.badge) + "</p>" : "") + '<h1 class="hero-name">' + esc(p.name) + "</h1>" +
      '<p class="hx-edu">' + edu.map(esc).join('<i aria-hidden="true">·</i>') + "</p>" +
      (H.chips && H.chips.length ? '<ol class="hx-chips">' + H.chips.map(function (c, i) {
        return '<li><a href="' + esc(c.href) + '"' + tabAttr(c) + '><span class="n" aria-hidden="true">' + pad2(i + 1) + "</span>" + esc(c.label) + "</a></li>";
      }).join("") + "</ol>" : "") +
      (bio ? '<p class="hero-tag">' + esc(bio) + "</p>" : "") +
      '<div class="hero-cta">' + C.ctas.map(function (c) {
        return '<a class="btn' + (c.primary ? " btn--pri" : "") + '" href="' + esc(c.href) + '">' + esc(c.label) + (c.primary ? ARROW : "") + "</a>";
      }).join("") + "</div>" + socialsH("hx-soc") + "</div>";
    /* under the hero: the figures at a glance, and the kinds of work open to */
    var G = H.glance, O = H.openTo;
    var foot = (G || O) ? '<div class="hx-foot">' +
      (G ? '<section class="gl" aria-labelledby="gl-h"><h2 class="k" id="gl-h">' + esc(G.heading) + '</h2><ul class="gl-l">' + G.items.map(function (g) {
        var v = String(glanceCount(g.key));
        return '<li><a href="' + esc(g.href) + '"' + tabAttr(g) + '><b class="cnt" data-v="' + v + '">' + v + "</b><span>" + esc(g.label) + "</span></a></li>";
      }).join("") + "</ul></section>" : "") +
      (O ? '<section class="ot" aria-labelledby="ot-h"><h2 class="k" id="ot-h">' + esc(O.heading) + "</h2>" + tagsH(O.items) + "</section>" : "") + "</div>" : "";
    /* the card's place: a still picture of the card at rest (its first frame) holds it until the card starts on the visitor's first
       input; should the picture be missing, a dashed outline the size of the card holds it and the card drops in */
    var poster = '<picture class="ly-poster"><source media="(max-width:759px)" srcset="' + LY_POSTER.narrow + '"><img src="' + LY_POSTER.wide + '" alt="' + esc(LYH ? LYH.alt : "") + '" fetchpriority="high" decoding="async"></picture>';
    var id = LYH ? '<div class="ly hx-id ly--poster" id="ly"><div class="ly-view"><span class="ly-ph" aria-hidden="true"></span>' + poster + '<div class="ly-3d"></div></div><div class="ly-ui"><span class="ly-hint k">' +
      esc(LYH.hint) + '</span><button class="btn ly-flip" type="button" aria-pressed="false">' + esc(LYH.flipLabel) + "</button></div></div>" : (p.photo ? portraitH() : "");
    var fig = '<div class="hx-fig' + (LYH ? " hx-fig--ly" : "") + '">' + id + "</div>";
    /* the data strands (strands in content.js) are one fixed layer behind the whole page (js/strands.js); with them off on home,
       the hero has grid cells that light up under the cursor instead */
    var strands = !!(C.strands && C.strands.enabled && (C.strands.pages || []).indexOf("home") >= 0);
    /* the lit cells are there either way: they light up when the strands are off, which includes the light theme */
    return '<div class="hx' + (strands ? " hx--strands" : "") + '" id="hx"><canvas class="hx-cells" aria-hidden="true"></canvas><div class="hx-shell"><div class="hx-stage">' + main + fig +
      '<div class="hx-ov" aria-hidden="true"></div></div>' + foot + "</div></div>";
  }
  function heroCanvas() {
    var hx = $("#hx");
    if (!hx) { return; }
    var stage = $(".hx-stage", hx), ov = $(".hx-ov", hx), cells = $(".hx-cells", hx), name = $(".hero-name", hx), card = null, frame = null;
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches, sel = null, seen = true;
    hxGrab = function () { card = $(".hx-card", hx); frame = $(".hx-frame", hx); };
    hxGrab();
    function sz(w, h) { return Math.round(w) + " × " + Math.round(h) + " px"; }
    function offRect(el) {
      var x = 0, y = 0, e = el;
      while (e && e !== stage) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
    }
    function pos(el, r) { var st = el.style; st.left = r.x.toFixed(1) + "px"; st.top = r.y.toFixed(1) + "px"; st.width = r.w.toFixed(1) + "px"; st.height = r.h.toFixed(1) + "px"; }

    /* hovering the name snaps an annotation frame around it, with its tag and live size */
    function showSel() {
      var r = offRect(name);
      if (!sel) {
        sel = doc.createElement("div");
        sel.className = "hx-sel";
        sel.innerHTML = '<i></i><i></i><i></i><i></i><span class="hx-tag">' + esc(HX.nameTag) + '</span><span class="hx-sz"></span>';
        ov.appendChild(sel);
      }
      pos(sel, r);
      $(".hx-sz", sel).textContent = sz(r.w, r.h);
    }
    function hideSel() { if (sel) { sel.parentNode.removeChild(sel); sel = null; } }
    if (name && HX.nameTag) {
      name.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { showSel(); } });
      name.addEventListener("pointerleave", hideSel);
    }

    /* without the data strands, the grid lights up near the cursor and fades; the framed portrait (when it stands in for the card) tilts toward the mouse */
    var cctx = cells && cells.getContext && cells.getContext("2d"), lit = {}, craf = 0, clast = 0, CS = 44, cdpr = 1;
    function accent() { return window.getComputedStyle(hx).getPropertyValue("--ac").trim() || "#6fe3a9"; }
    function sizeCells() {
      cdpr = Math.min(2, window.devicePixelRatio || 1);
      cells.width = Math.round(hx.offsetWidth * cdpr);
      cells.height = Math.round(hx.offsetHeight * cdpr);
    }
    function drawCells(t) {
      craf = 0;
      var dt = clast ? Math.min(64, t - clast) : 16, any = false, c = accent(), k, v, q;
      clast = t;
      cctx.setTransform(cdpr, 0, 0, cdpr, 0, 0);
      cctx.clearRect(0, 0, hx.offsetWidth, hx.offsetHeight);
      cctx.fillStyle = c;
      cctx.strokeStyle = c;
      cctx.lineWidth = 1;
      for (k in lit) {
        v = lit[k] -= dt / 1100;
        if (v <= 0) { delete lit[k]; continue; }
        any = true;
        q = k.split(",");
        cctx.globalAlpha = v * 0.13;
        cctx.fillRect(q[0] * CS + 1, q[1] * CS + 1, CS - 1, CS - 1);
        cctx.globalAlpha = v * 0.55;
        cctx.strokeRect(q[0] * CS + 0.5, q[1] * CS + 0.5, CS, CS);
      }
      if (any) { craf = requestAnimationFrame(drawCells); } else { clast = 0; }
    }
    var withStrands = hx.classList.contains("hx--strands");
    function lightAt(x, y) {
      if (!cctx || !seen || (withStrands && root.getAttribute("data-theme") !== "light")) { return; }
      var c0 = Math.floor(x / CS), r0 = Math.floor(y / CS), i, j, v, k;
      for (i = -2; i <= 2; i++) {
        for (j = -2; j <= 2; j++) {
          v = 1 - Math.hypot((c0 + i + 0.5) * CS - x, (r0 + j + 0.5) * CS - y) / (CS * 2.1);
          k = (c0 + i) + "," + (r0 + j);
          if (v > 0 && !(lit[k] >= v)) { lit[k] = v; }
        }
      }
      if (!craf) { craf = requestAnimationFrame(drawCells); }
    }
    var rx = 0, ry = 0, trx = 0, try2 = 0, traf = 0;
    function tilt() {
      traf = 0;
      if (!card) { return; }
      rx += (trx - rx) * 0.1;
      ry += (try2 - ry) * 0.1;
      card.style.setProperty("--rx", rx.toFixed(2) + "deg");
      card.style.setProperty("--ry", ry.toFixed(2) + "deg");
      if (Math.abs(trx - rx) > 0.02 || Math.abs(try2 - ry) > 0.02) { traf = requestAnimationFrame(tilt); }
    }
    if (fine && !reduce) {
      hx.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") { return; }
        var hr = hx.getBoundingClientRect();
        lightAt(e.clientX - hr.left, e.clientY - hr.top);
        if (!card) { return; }
        var r = frame.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / Math.max(r.width, 1), dy = (e.clientY - (r.top + r.height / 2)) / Math.max(r.height, 1);
        try2 = Math.max(-1, Math.min(1, dx / 1.6)) * 9;
        trx = -Math.max(-1, Math.min(1, dy / 1.6)) * 7;
        frame.style.setProperty("--gx", (50 + Math.max(-1, Math.min(1, dx)) * 50).toFixed(1) + "%");
        frame.style.setProperty("--gy", (50 + Math.max(-1, Math.min(1, dy)) * 50).toFixed(1) + "%");
        if (!traf) { traf = requestAnimationFrame(tilt); }
      }, { passive: true });
      hx.addEventListener("pointerleave", function () { trx = 0; try2 = 0; if (card && !traf) { traf = requestAnimationFrame(tilt); } });
    }

    /* animation stops off screen (the card pauses itself) */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        seen = en[0].isIntersecting;
        hx.classList.toggle("is-idle", !seen);
      }).observe(hx);
    }

    function layout() { if (cctx) { sizeCells(); } if (sel) { showSel(); } }
    if ("ResizeObserver" in window) { new ResizeObserver(layout).observe(hx); } else { window.addEventListener("resize", layout); }
    layout();
    /* the figures at a glance count up once */
    $$(".gl .cnt", hx).forEach(countUp);
  }
  /* "Worked with": the logos scroll slowly in a loop (paused on hover, on focus and while a menu is open; still with reduced motion).
     Each logo leads to the work done there: one project opens its case study, several projects open a small menu,
     no project but a role opens that role on the Experience page. The destinations are worked out from work.categories and experience.items. */
  function slug(t) { return String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function clientWork(name) {
    var ps = [], roles = ((C.experience || {}).items || []).filter(function (r) { return r.org === name; });
    cats.forEach(function (f) { f.items.forEach(function (x) { if (x.org === name) { ps.push({ f: f, x: x }); } }); });
    return { ps: ps, roles: roles };
  }
  function clientsH() {
    var c = C.clients;
    if (!c) { return ""; }
    function item(x, i, clone) {
      var o = org(x), w = clientWork(x), mark = o.logo ? '<img src="' + esc(o.logo) + '" alt="" loading="lazy" decoding="async">' : '<span class="mono-mark">' + esc(o.mono || x.charAt(0)) + "</span>";
      var inner = '<span class="cl-logo' + (o.wide ? " wide" : "") + '" aria-hidden="true">' + mark + '</span><span class="k">' + esc(orgShort(x)) + "</span>", to, lbl, tag;
      var ti = clone ? ' tabindex="-1"' : "";
      if (w.ps.length === 1) {
        to = w.ps[0].x.label || w.ps[0].x.title;
        tag = '<a class="cl" href="work.html#' + esc(w.ps[0].f.id) + "/" + esc(w.ps[0].x.id) + '"' + ti + ' aria-label="' + esc(x + ": " + w.ps[0].x.title) + '">';
        return "<li>" + tag + inner + '<span class="cl-to">' + esc(to) + ' <i aria-hidden="true">→</i></span></a></li>';
      }
      if (w.ps.length > 1) {
        lbl = fill(c.projects, { n: w.ps.length });
        return '<li><button class="cl" type="button" data-o="' + i + '" aria-expanded="false" aria-controls="clpop"' + ti + ' aria-label="' + esc(x + ": " + lbl) + '">' + inner +
          '<span class="cl-to">' + esc(lbl) + ' <i aria-hidden="true">▾</i></span></button></li>';
      }
      if (w.roles.length) {
        return '<li><a class="cl" href="experience.html#x-' + esc(slug(x)) + '"' + ti + ' aria-label="' + esc(x + ": " + c.experience) + '">' + inner +
          '<span class="cl-to">' + esc(c.experience) + ' <i aria-hidden="true">→</i></span></a></li>';
      }
      return '<li><span class="cl cl--na">' + inner + "</span></li>";
    }
    var list = function (clone) { return '<ul class="logos"' + (clone ? ' aria-hidden="true"' : "") + ">" + c.items.map(function (x, i) { return item(x, i, clone); }).join("") + "</ul>"; };
    return wrap('<div class="clients reveal" id="clients"><div class="cl-head"><span class="k">' + esc(c.heading) + "</span>" + (c.hint ? '<p class="cl-hint">' + esc(c.hint) + "</p>" : "") + "</div>" +
      '<div class="cl-mq"><div class="cl-run">' + list(false) + list(true) + '</div></div><div class="cl-pop" id="clpop" role="group" hidden></div></div>');
  }
  function clients() {
    var box = $("#clients"), c = C.clients;
    if (!box) { return; }
    var mq = $(".cl-mq", box), pop = $(".cl-pop", box), open = null;
    /* off screen the loop stops */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { box.classList.toggle("is-off", !en[0].isIntersecting); }).observe(box);
    }
    /* keyboard: while focus is in the strip it stands still at its start, so the focused logo is always in view */
    box.addEventListener("focusin", function (e) {
      var kbd = true;
      try { kbd = e.target.matches(":focus-visible"); } catch (er) {}
      if (kbd && mq.contains(e.target)) { box.classList.add("is-kbd"); }
    });
    box.addEventListener("focusout", function (e) {
      if (!e.relatedTarget || !box.contains(e.relatedTarget)) { box.classList.remove("is-kbd"); mq.scrollLeft = 0; }
    });
    function close(focus) {
      if (!open) { return; }
      var b = open;
      open = null;
      pop.hidden = true;
      box.classList.remove("is-paused");
      $$('.cl[aria-expanded="true"]', box).forEach(function (o) { o.setAttribute("aria-expanded", "false"); });
      if (focus) { (b.tabIndex < 0 ? $('.cl[data-o="' + b.getAttribute("data-o") + '"]', box) : b).focus({ preventScroll: true }); }
    }
    function show(b) {
      var name = c.items[+b.getAttribute("data-o")], w = clientWork(name);
      open = b;
      box.classList.add("is-paused");
      b.setAttribute("aria-expanded", "true");
      pop.setAttribute("aria-label", fill(c.menu, { org: name }));
      pop.innerHTML = '<p class="k">' + esc(fill(c.menu, { org: orgShort(name) })) + "</p>" + w.ps.map(function (e) {
        return '<a href="work.html#' + esc(e.f.id) + "/" + esc(e.x.id) + '"><b>' + esc(e.x.title) + "</b><span>" + esc([e.x.type, e.x.period].filter(Boolean).join(" · ")) + '</span><i aria-hidden="true">→</i></a>';
      }).join("");
      pop.hidden = false;
      var br = b.getBoundingClientRect(), cr = box.getBoundingClientRect(), pw = pop.offsetWidth;
      pop.style.left = Math.max(0, Math.min(cr.width - pw, br.left - cr.left + br.width / 2 - pw / 2)).toFixed(1) + "px";
      pop.style.top = (br.bottom - cr.top + 10).toFixed(1) + "px";
      var f = $("a", pop);
      if (f && b.tabIndex >= 0) { f.focus({ preventScroll: true }); }
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button.cl");
      if (!b) { return; }
      if (open === b) { close(true); return; }
      close(false);
      show(b);
    });
    doc.addEventListener("pointerdown", function (e) { if (open && !e.target.closest(".cl-pop,button.cl")) { close(false); } });
    doc.addEventListener("keydown", function (e) { if (open && e.key === "Escape") { close(true); } });
    pop.addEventListener("focusout", function (e) { if (open && e.relatedTarget && !pop.contains(e.relatedTarget) && e.relatedTarget !== open) { close(false); } });
    window.addEventListener("resize", function () { close(false); });
  }
  function countUp(el) {
    var raw = el.getAttribute("data-v"), m = /^(\D*)([\d,]+)(\D*)$/.exec(raw || "");
    if (!m || reduce) { return; }
    var num = parseInt(m[2].replace(/,/g, ""), 10), comma = m[2].indexOf(",") > -1, t0 = null, D = 1500;
    function fmt(v) { var s = String(Math.round(v)); return comma ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : s; }
    (function step(t) {
      if (t0 === null) { t0 = t; }
      var k = Math.min(1, (t - t0) / D);
      el.textContent = k < 1 ? m[1] + fmt(num * (1 - Math.pow(1 - k, 4))) + m[3] : raw;
      if (k < 1) { requestAnimationFrame(step); }
    })(performance.now());
  }

  /* ---------- projects: shared by the home carousel, the work page wall and quick look, and the story ----------
     close-up areas of each illustration, the project's caption and close-up lines. Everything comes from work.categories. */
  var SC = C.work.showcase || {};
  /* close-up areas of each illustration (x, y, width, height in its 320 × 180 drawing) */
  var CROP = {
    video: [[104, 44, 112, 70], [232, 4, 86, 54], [108, 128, 104, 65]],
    transcript: [[4, 96, 130, 81], [176, 46, 116, 73], [226, 64, 94, 59]],
    noise: [[8, 26, 148, 92], [144, 60, 100, 62], [4, 110, 160, 70]],
    voice: [[6, 12, 190, 148], [10, 14, 120, 75], [196, 36, 112, 124]],
    context: [[10, 8, 148, 92], [164, 8, 148, 92], [160, 92, 150, 94]],
    moderation: [[8, 8, 200, 90], [200, 8, 112, 70], [8, 140, 200, 40]],
    dataset: [[12, 14, 116, 72], [126, 12, 66, 41], [192, 52, 120, 75]]
  };
  var DTI = { video: IC.video, transcript: IC.audio, noise: IC.audio, voice: IC.mic, moderation: IC.text, context: IC.text, dataset: IC.image };
  function lineFrom(x, src) {
    var m = /^(steps|edges)(?:\.(\d+))?$/.exec(src || ""), l;
    if (!m) { return ""; }
    if (m[1] === "steps") { return (x.steps || x.highlights || [])[+(m[2] || 0)] || ""; }
    if (!x.edges) { return ""; }
    l = x.edges.list || [];
    return x.edges.title + ": " + (m[2] === undefined ? l.join(", ") : l[+m[2]] || "");
  }
  function scInfo(e) {
    var x = e.x, crops = CROP[x.visual] || CROP.video, cl = x.closeups || [], st = x.steps || x.highlights || [];
    return {
      label: x.label || x.title,
      shots: [0, 1, 2].map(function (k) {
        var c = cl[k];
        return { crop: crops[k], name: c && c.name ? c.name : (SC.closeup || "Close-up") + " " + (k + 1), line: (c && lineFrom(x, c.from)) || st[k] || x.summary || "" };
      })
    };
  }
  function vis(x, live) { return (V[x.visual] || V.video)(live); }
  /* the same illustration framed on one area; decorative where the label is given by its button */
  function cropSvg(x, c, label) {
    return vis(x, false).replace(/^<svg viewBox="0 0 320 180" role="img" aria-label="[^"]*"/, '<svg viewBox="' + c.join(" ") + '"' + (label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true" focusable="false"'));
  }
  function fill(t, o) { return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined ? m : o[k]; }); }

  /* ---------- home: selected projects (a carousel) ----------
     One card per project, in the order of work.categories. The track moves on a spring: it follows a drag 1:1 once the drag is clearly
     sideways (so the page still scrolls), resists past the ends, and on release is thrown to the card nearest where the flick would
     come to rest, keeping the finger's speed. Arrows, keys and a sideways trackpad swipe drive the same spring, and a moving track can be
     caught at any moment. It moves on by itself (Play / Pause) until a visitor takes over; never with reduced motion. Words: work.carousel. */
  function pjColour(x) { var d = (x.data || [])[0]; return d ? flColour(d) : "var(--ac)"; }
  function quietSvg(svg) { return svg.replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true" focusable="false"'); }
  function projectCardsH(list) {
    var W = C.work.carousel || {}, n = list.length;
    var slides = list.map(function (e, i) {
      var x = e.x, m = (x.metrics || [])[0], tg = x.tags || [], cur = /present/i.test(x.period || "");
      return '<li class="pj-s" role="group" aria-roledescription="slide" aria-label="' + esc(fill(W.slide, { n: i + 1, total: n })) + '"><article class="pj" style="--c:' + pjColour(x) + '">' +
        '<div class="pj-viz">' + quietSvg(vis(x, false)) + "</div>" +
        '<div class="pj-b"><p class="pj-meta">' + logoTile(x.org, "sm", true) + '<span class="pj-when"><span class="k">' + esc(x.period || "") + "</span>" + (cur ? '<span class="now">' + esc(W.current || "Current") + "</span>" : "") + "</span></p>" +
        '<p class="pj-type k">' + esc(x.type || "") + "</p>" +
        '<h3 class="pj-t"><a class="pj-a" href="work.html#' + esc(e.f.id) + "/" + esc(x.id) + '" draggable="false">' + esc(x.title) + "</a></h3>" +
        '<p class="pj-sum">' + esc(x.summary || "") + "</p>" +
        '<ul class="tags pj-tags">' + tg.slice(0, 3).map(function (t) { return '<li class="tag">' + fmtItem(t) + "</li>"; }).join("") +
        (tg.length > 3 ? '<li class="tag tag--more">' + esc(fill(W.more, { n: tg.length - 3 })) + "</li>" : "") + "</ul>" +
        '<p class="pj-f">' + (m ? '<span class="pj-m"><b>' + esc(m.v) + "</b>" + esc(m.l) + "</span>" : "<span></span>") + '<span class="pj-go" aria-hidden="true">' + esc(W.open || "") + ARROW + "</span></p>" +
        "</div></article></li>";
    }).join("");
    return '<div class="pj-car" role="region" aria-roledescription="carousel" aria-label="' + esc(W.label || "") + '"><div class="pj-view"><ul class="pj-track">' + slides + "</ul></div>" +
      '<div class="pj-ctl"><span class="pj-cnt k" aria-hidden="true"></span><span class="pj-bar" aria-hidden="true"><i></i></span>' +
      (reduce ? "" : '<button class="icon-btn pj-play" type="button" aria-label="' + esc(W.pause || "") + '">' + icon(IC.pause, "i-pause") + icon(IC.play, "i-play") + "</button>") +
      '<button class="icon-btn pj-prev" type="button" aria-label="' + esc(W.prev || "") + '">' + icon(IC.chevL) + "</button>" +
      '<button class="icon-btn pj-next" type="button" aria-label="' + esc(W.next || "") + '">' + icon(IC.chevR) + "</button></div>" +
      '<p class="sr" aria-live="polite"></p></div>';
  }
  function projectCarousel(list) {
    var car = $(".pj-car");
    if (!car) { return; }
    var W = C.work.carousel || {}, view = $(".pj-view", car), track = $(".pj-track", car), slides = $$(".pj-s", car), n = slides.length;
    var cnt = $(".pj-cnt", car), bar = $(".pj-bar i", car), live = $("[aria-live]", car), playB = $(".pj-play", car);
    var S = { x: 0, v: 0 }, T = springK(0.4, 1), target = 0, raf = 0, last = 0, idx = 0;
    var step = 1, per = 1, max = 0, vw = 1, snaps = [0], drag = null, dragged = false, wheelEnd = 0;

    /* vw: the width the cards show in (the view less its side padding, which lets shadows and the focus ring show past the edge) */
    function measure() {
      var cs = window.getComputedStyle(view), gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
      vw = Math.max(1, view.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0));
      step = slides[0].offsetWidth + gap;
      per = Math.max(1, Math.floor((vw + gap + 2) / step));
      max = Math.max(0, n * step - gap - vw);
      snaps = [];
      for (var k = 0; k < n; k++) { var s = Math.min(k * step, max); if (!snaps.length || s - snaps[snaps.length - 1] > 1) { snaps.push(s); } }
      idx = Math.min(idx, snaps.length - 1);
      car.classList.toggle("is-fit", max <= 1); /* every card shows: no controls needed */
    }
    function nearest(pos) {
      var b = 0;
      snaps.forEach(function (s, i) { if (Math.abs(s - pos) < Math.abs(snaps[b] - pos)) { b = i; } });
      return b;
    }
    /* drawn from the live value, every frame: the track, the counter and the position bar */
    function paint() {
      track.style.transform = "translate3d(" + (-S.x).toFixed(2) + "px,0,0)";
      var first = Math.max(0, Math.min(n - 1, Math.round(S.x / step))), lastV = Math.min(n, first + per);
      cnt.textContent = (per > 1 && lastV - first > 1 ? pad2(first + 1) + "–" + pad2(lastV) : pad2(first + 1)) + " / " + pad2(n);
      var share = Math.min(1, per / n), at = max > 0 ? Math.max(0, Math.min(1, S.x / max)) : 0;
      bar.style.width = (share * 100).toFixed(2) + "%";
      bar.style.transform = "translateX(" + (at * (1 / share - 1) * 100).toFixed(2) + "%)";
    }
    function tick(t) {
      raf = 0;
      var dt = last ? Math.min(0.064, (t - last) / 1000) : 1 / 60;
      last = t;
      var moving = springStep(S, target, T.k, T.c, dt, 0.25);
      paint();
      if (moving) { raf = requestAnimationFrame(tick); } else { last = 0; }
    }
    /* to a position; v (px/s) hands over the speed of a flick. With reduced motion the track goes straight there */
    function go(to, v, response, damping) {
      target = to;
      T = springK(response || 0.4, damping || 1);
      if (typeof v === "number") { S.v = v; }
      if (reduce) { S.x = to; S.v = 0; paint(); return; }
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    }
    function say() {
      var first = Math.max(0, Math.min(n - 1, Math.round(snaps[idx] / step))), x = list[first].x;
      live.textContent = fill(SC.live || "{title}", { n: first + 1, total: n, title: x.title });
    }
    function goIdx(i, user) {
      var m = snaps.length;
      idx = ((i % m) + m) % m;
      go(snaps[idx]);
      if (user) { takeOver(); say(); }
    }

    /* drag: nothing moves until the pointer has gone 10px; a mostly vertical move is left to the page */
    function rubberIn(pos) {
      var d = vw;
      return pos < 0 ? -rubber(-pos, d) : pos > max ? max + rubber(pos - max, d) : pos;
    }
    view.addEventListener("pointerdown", function (e) {
      if ((e.pointerType === "mouse" && e.button !== 0) || max <= 1) { return; }
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, p0: S.x, on: false, hist: [[e.timeStamp, e.clientX]], caught: !!raf };
      /* touching a moving track catches it where it is, as a scroll view does */
      if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; S.v = 0; }
      dragged = false;
    });
    view.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) { return; }
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.on) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) { return; }
        if (Math.abs(dy) > Math.abs(dx)) { release(false); return; }
        drag.on = true;
        drag.sx = e.clientX; /* from here on it follows 1:1, without the jump of the threshold */
        dx = 0;
        try { view.setPointerCapture(e.pointerId); } catch (er) {}
        car.classList.add("is-drag");
        takeOver();
      }
      S.x = rubberIn(drag.p0 - dx);
      S.v = 0;
      paint();
      drag.hist.push([e.timeStamp, e.clientX]);
      if (drag.hist.length > 8) { drag.hist.shift(); }
    });
    function release(fling) {
      var d = drag;
      drag = null;
      if (!d) { return; }
      car.classList.remove("is-drag");
      if (!d.on) { if (d.caught) { idx = nearest(S.x); go(snaps[idx]); } return; }
      dragged = true;
      var h = d.hist, a = h[0], b = h[h.length - 1], now = performance.now(), vx = 0, i;
      for (i = h.length - 1; i >= 0; i--) { if (b[0] - h[i][0] <= 100) { a = h[i]; } }
      if (fling && b[0] !== a[0] && now - b[0] < 80) { vx = (b[1] - a[1]) / ((b[0] - a[0]) / 1000); }
      var vel = -vx, landing = Math.max(0, Math.min(max, S.x + project(vel)));
      idx = nearest(landing);
      /* a flick earns a little bounce; a slow release settles without one */
      go(snaps[idx], vel, 0.4, Math.abs(vel) > 500 ? 0.85 : 1);
    }
    view.addEventListener("pointerup", function (e) { if (drag && e.pointerId === drag.id) { release(true); } });
    view.addEventListener("pointercancel", function (e) { if (drag && e.pointerId === drag.id) { release(false); } });
    view.addEventListener("lostpointercapture", function (e) { if (drag && drag.on && e.pointerId === drag.id) { release(true); } });
    /* a drag is not a click on the card under it */
    view.addEventListener("click", function (e) { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
    view.addEventListener("dragstart", function (e) { e.preventDefault(); });
    /* a sideways trackpad swipe moves the track directly, then it settles on the nearest card */
    view.addEventListener("wheel", function (e) {
      if (max <= 1 || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) { return; }
      e.preventDefault();
      if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; S.v = 0; }
      takeOver();
      S.x = Math.max(-60, Math.min(max + 60, S.x + e.deltaX));
      paint();
      clearTimeout(wheelEnd);
      wheelEnd = setTimeout(function () { idx = nearest(S.x); go(snaps[idx]); }, 140);
    }, { passive: false });

    /* keys and buttons */
    $(".pj-prev", car).addEventListener("click", function () { goIdx(idx - 1, true); });
    $(".pj-next", car).addEventListener("click", function () { goIdx(idx + 1, true); });
    car.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) { return; }
      e.preventDefault();
      goIdx(idx + (e.key === "ArrowRight" ? 1 : -1), true);
    });
    /* a card reached with Tab comes fully into view (and the browser's own scrolling of the window is undone) */
    function gapOf() { return parseFloat(window.getComputedStyle(track).columnGap) || 0; }
    view.addEventListener("scroll", function () { if (view.scrollLeft) { view.scrollLeft = 0; } });
    car.addEventListener("focusin", function (e) {
      var s = e.target.closest && e.target.closest(".pj-s"), i = slides.indexOf(s);
      if (i < 0) { return; }
      var left = i * step, right = left + step;
      if (left < target - 1) { idx = nearest(left); go(snaps[idx]); }
      else if (right - gapOf() > target + vw + 1) { idx = nearest(Math.min(max, right - gapOf() - vw)); go(snaps[idx]); }
    });

    /* moving on by itself: held while the pointer or focus is on the carousel, off screen and in hidden tabs; stopped for good once
       the visitor takes over (Play starts it again) */
    var auto = !!playB, timer = 0, hold = 0;
    function plan() {
      clearTimeout(timer);
      timer = 0;
      if (auto && !hold && max > 1) { timer = setTimeout(function () { goIdx(idx + 1); plan(); }, 5200); }
    }
    function setAuto(on) {
      auto = on;
      if (playB) {
        car.classList.toggle("is-paused", !on);
        playB.setAttribute("aria-label", on ? W.pause : W.play);
      }
      plan();
    }
    function takeOver() { if (auto) { setAuto(false); } }
    function holdIf(bit, on) { hold = on ? hold | bit : hold & ~bit; plan(); }
    if (playB) {
      playB.addEventListener("click", function () { setAuto(!auto); });
      car.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { holdIf(1, true); } });
      car.addEventListener("pointerleave", function () { holdIf(1, false); });
      car.addEventListener("focusin", function (e) { if (e.target !== playB) { holdIf(2, true); } });
      car.addEventListener("focusout", function (e) { if (!e.relatedTarget || !car.contains(e.relatedTarget)) { holdIf(2, false); } });
      if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { holdIf(4, !en[en.length - 1].isIntersecting); }).observe(car); }
      doc.addEventListener("visibilitychange", function () { holdIf(8, doc.hidden); });
    }

    function layout() {
      measure();
      if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; }
      S.x = target = snaps[idx];
      S.v = 0;
      paint();
    }
    if ("ResizeObserver" in window) { new ResizeObserver(layout).observe(view); } else { window.addEventListener("resize", layout); }
    layout();
    setAuto(auto);
  }

  /* ---------- tabs (the technical stack): a row of tabs over one panel ----------
     Arrow keys, Home and End move between tabs (roving tabindex); a pill slides behind the chosen tab. pick(i) shows tab i. */
  function tabsKit(list, vertical, pick) {
    var tabs = $$('[role="tab"]', list), pill = $(".tab-pill", list), cur = -1;
    function place(t) {
      if (!pill || !t) { return; }
      pill.style.width = t.offsetWidth + "px";
      pill.style.height = t.offsetHeight + "px";
      pill.style.transform = "translate(" + t.offsetLeft + "px," + t.offsetTop + "px)";
    }
    function show(i, focus) {
      i = Math.max(0, Math.min(tabs.length - 1, i));
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      place(tabs[i]);
      if (focus) { tabs[i].focus(); }
      /* a tab out of sight in a scrolling row slides into view */
      if (list.scrollWidth > list.clientWidth) {
        var t = tabs[i], l = t.offsetLeft - 16, r = t.offsetLeft + t.offsetWidth + 16;
        if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) { list.scrollTo({ left: Math.max(0, l), behavior: reduce ? "auto" : "smooth" }); }
      }
      if (i !== cur) { cur = i; pick(i); }
    }
    tabs.forEach(function (t, k) { t.addEventListener("click", function () { show(k); }); });
    list.addEventListener("keydown", function (e) {
      var k = tabs.indexOf(doc.activeElement), next = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k < 0) { return; }
      if (next && (vertical || /Left|Right/.test(e.key))) { e.preventDefault(); show((k + next + tabs.length) % tabs.length, true); }
      else if (e.key === "Home" || e.key === "End") { e.preventDefault(); show(e.key === "Home" ? 0 : tabs.length - 1, true); }
    });
    if ("ResizeObserver" in window) { new ResizeObserver(function () { place(tabs[cur]); }).observe(list); }
    return { show: show, index: function () { return cur; } };
  }
  /* a panel's content changes with a short rise and fade (transform and opacity only; a plain swap with reduced motion) */
  function fadeIn(el) {
    if (reduce || !el.animate) { return; }
    el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.75,.2,1)" });
  }

  /* ---------- home: the technical stack, one tab per skill group with its count (skills in content.js) ---------- */
  var stackKit = null;
  function stackH() {
    var S = C.skills, Hm = S.home || {};
    return '<div class="stk reveal"><div class="stk-tabs" role="tablist" aria-label="' + esc(Hm.label || S.heading) + '"><span class="tab-pill" aria-hidden="true"></span>' + S.groups.map(function (g, i) {
      return '<button class="stk-t" type="button" role="tab" id="stk-t-' + esc(g.id) + '" data-g="' + esc(g.id) + '" aria-controls="stk-p" aria-selected="false" tabindex="-1">' + esc(g.label) + '<span class="c">' + g.list.length + "</span></button>";
    }).join("") + '</div><div class="stk-p" id="stk-p" role="tabpanel" tabindex="0"></div></div>';
  }
  function stack() {
    var el = $("#skills .stk");
    if (!el) { return; }
    var S = C.skills, Hm = S.home || {}, panel = $(".stk-p", el), first = 0;
    S.groups.forEach(function (g, i) { if (g.id === Hm.tab) { first = i; } });
    stackKit = tabsKit($(".stk-tabs", el), false, function (i) {
      var g = S.groups[i];
      panel.setAttribute("aria-labelledby", "stk-t-" + g.id);
      panel.innerHTML = tilesH(g.list, g.icon);
      fadeIn(panel);
    });
    stackKit.show(first);
  }
  /* links that name a tab (data-tab, such as the Languages figure in the hero) open it on their way to the section */
  doc.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-tab]");
    if (!a || !stackKit) { return; }
    var t = $('#skills [role="tab"][data-g="' + a.getAttribute("data-tab") + '"]');
    if (t) { stackKit.show($$('#skills [role="tab"]').indexOf(t)); }
  });

  /* ---------- home: previews of the inner pages (Experience, Education, Certifications) ---------- */
  function experienceH() {
    var X = C.experience, Hm = X.home || {}, seen = {};
    return '<ol class="xp">' + X.items.slice(0, Hm.count || 3).map(function (i) {
      var to = seen[i.org] ? "" : "#x-" + slug(i.org);
      seen[i.org] = 1;
      return '<li class="reveal"><a class="xp-c" href="experience.html' + esc(to) + '">' + logoTile(i.org, "md") + '<div class="xp-b"><p class="xp-d"><span class="k">' + esc(i.period) + "</span>" +
        (i.current ? '<span class="now">Current</span>' : "") + "</p><h3>" + esc(i.role) + '</h3><p class="meta">' + esc(i.org) + " · " + esc(i.place) + '</p></div><span class="xp-a" aria-hidden="true">' + icon(IC.arrow) + "</span></a></li>";
    }).join("") + "</ol>";
  }
  /* a degree's mark: its school's crest (education.degrees[].logo, a transparent PNG) standing on the card itself, else a tile with
     its short letters. The school's name is written next to it, so the mark is decorative. chip: the education page's timeline,
     where the letters take the timeline's chip style. */
  function crestH(d, chip) {
    if (d.logo) {
      return '<span class="mk mk--crest" aria-hidden="true"><img src="' + esc(d.logo) + '" alt="" width="56" height="56" loading="lazy" decoding="async"></span>';
    }
    if (chip) { return d.short ? '<span class="lg lg--lg lg--mono" aria-hidden="true">' + esc(d.short) + "</span>" : ""; }
    return markH(d.short ? "lt:" + d.short : "ic:book");
  }
  function educationH() {
    var Ed = C.education, Hm = Ed.home || {};
    var cards = '<ul class="edg">' + Ed.degrees.filter(function (d) { return !d.hidden; }).map(function (d) {
      return '<li class="reveal"><article class="ed">' + crestH(d) + (d.period ? '<p class="k">' + esc(d.period) + "</p>" : "") + "<h3>" + esc(d.name) + '</h3><p class="meta">' + esc(d.org) + "</p>" +
        (d.note ? '<p class="ed-n">' + esc(d.note) + "</p>" : "") + "</article></li>";
    }).join("") + "</ul>";
    var rows = [];
    if (Ed.projects && Ed.projects.length) {
      rows.push('<div><dt class="k">' + esc(Hm.projects || Ed.projectsHeading) + "</dt>" + Ed.projects.map(function (x) { return "<dd><span>" + esc(x.title) + '</span><span class="meta">' + esc(x.org) + " · " + esc(x.period) + "</span></dd>"; }).join("") + "</div>");
    }
    if (Ed.activities && Ed.activities.length) {
      rows.push('<div><dt class="k">' + esc(Hm.activities || Ed.activitiesHeading) + "</dt>" + Ed.activities.map(function (a) { return "<dd><span>" + esc(a.title) + '</span><span class="meta">' + esc(a.role) + "</span></dd>"; }).join("") + "</div>");
    }
    return cards + (rows.length ? '<dl class="ed-more reveal">' + rows.join("") + "</dl>" : "");
  }
  function issuerMarks(issuer) {
    var list = ((C.certs || {}).issuers || {})[issuer] || ["ic:seal"];
    return '<span class="mks">' + list.map(markH).join("") + "</span>";
  }
  function certId(c) { return "c-" + slug(c.title); }
  /* the first certs.home.count certificates; the button under them opens the rest in place (and closes them again) */
  function credentialsH() {
    var Hm = C.certs.home || {}, all = C.certs.items, n = Math.min(Hm.count || all.length, all.length);
    return '<ul class="crg" id="crg">' + all.map(function (c, i) {
      return "<li" + (i < n ? ' class="reveal"' : ' class="cr-x" hidden') + '><a class="cr" href="certifications.html#' + esc(certId(c)) + '">' + issuerMarks(c.issuer) + '<p class="k">' + esc(c.issued) + "</p><h3>" + esc(c.title) + '</h3><p class="meta">' + esc(c.issuer) + "</p></a></li>";
    }).join("") + "</ul>" +
      (n < all.length ? '<div class="cr-more-row"><button class="btn cr-more" type="button" aria-expanded="false" aria-controls="crg">' + esc(fill(Hm.showAll || "Show all ({n})", { n: all.length })) + "</button></div>" : "");
  }
  function certsMore() {
    var b = $("#credentials .cr-more"), Hm = C.certs.home || {};
    if (!b) { return; }
    b.addEventListener("click", function () {
      var open = b.getAttribute("aria-expanded") !== "true", extra = $$("#credentials .cr-x");
      extra.forEach(function (li, i) {
        li.hidden = !open;
        if (open && !reduce && li.animate) { li.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: Math.min(i, 8) * 40, easing: "cubic-bezier(.2,.75,.2,1)", fill: "backwards" }); }
      });
      b.setAttribute("aria-expanded", String(open));
      b.textContent = open ? (Hm.showLess || "Show fewer") : fill(Hm.showAll || "Show all ({n})", { n: C.certs.items.length });
      if (open && extra[0]) { var a = $("a", extra[0]); if (a) { a.focus({ preventScroll: true }); } }
      else if (!open) { var sec = $("#credentials"); if (sec && sec.getBoundingClientRect().top < 0) { sec.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); } }
    });
  }

  /* ---------- home: the moving sections (Results, About, What I annotate, Process, Explore, Contact) ----------
     The markup is built here from content.js; js/motion.js moves it. Every block still reads in order with no script at all. */
  var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  /* "How I keep quality high": one labeled item taken apart. Six flat 520 × 320 planes: the data (the first project's drawing) and five
     see-through layers over it, one per step: the guidelines, the annotation boxes on its three close-up areas, an edge-case flag,
     self-QA ticks and a report card. axLayers gives them in step order; processH stacks them with step I on top, so the steps read
     from the top down: I at the top left, II to the right of it and lower, and so on, as the stack comes apart from the top */
  var AXK = 1.4, AXX = 36, AXY = 34; /* where the 320 × 180 drawing sits on a plane */
  function axBox(c) { /* a close-up area, trimmed to the drawing, in plane coordinates */
    var l = Math.max(3, c[0]), t = Math.max(3, c[1]), r = Math.min(317, c[0] + c[2]), b = Math.min(177, c[1] + c[3]);
    return { x: AXX + l * AXK, y: AXY + t * AXK, w: (r - l) * AXK, h: (b - t) * AXK };
  }
  function corners(b, s) { /* the corner marks of an annotation box */
    var x = n1(b.x), y = n1(b.y), r = n1(b.x + b.w), u = n1(b.y + b.h);
    return "M" + x + " " + (y + s) + "V" + y + "H" + (x + s) + "M" + (r - s) + " " + y + "H" + r + "V" + (y + s) + "M" + r + " " + (u - s) + "V" + u + "H" + (r - s) + "M" + (x + s) + " " + u + "H" + x + "V" + (u - s);
  }
  function axLayers(e) {
    var x = e.x, sh = scInfo(e).shots, L = (C.process && C.process.layers) || {}, bx = sh.map(function (s) { return axBox(s.crop); });
    var plane = function (cls) { return '<rect class="ax-pl' + (cls ? " " + cls : "") + '" x=".5" y=".5" width="519" height="319" rx="10"/>'; };
    var svg = function (inner) { return '<svg viewBox="0 0 520 320" focusable="false">' + inner + "</svg>"; };
    var o = [], s = "", i, y;
    /* guidelines: a ruled sheet with a few rule boxes, labeled SoT (see-through, as it lies over the data) */
    s = plane("ax-pl--glass ax-pl--sheet") + '<text class="ax-sot" x="40" y="62">SoT</text><path class="ax-rule" d="M40 76H480"/>';
    for (i = 0; i < 8; i++) {
      y = 100 + i * 24;
      s += (i % 2 ? "" : '<rect class="ax-cb" x="40" y="' + (y - 9) + '" width="12" height="12" rx="3"/>' + (i < 5 ? '<path class="ax-cbk" d="M43 ' + (y - 3) + "l2.6 2.6 4.6-5.2" + '"/>' : "")) +
        '<path class="ax-rule" d="M' + (i % 2 ? 64 : 64) + " " + y + "H" + [440, 380, 470, 300, 420, 360, 460, 330][i] + '"/>';
    }
    o.push(svg(s));
    /* the data: the project's drawing, the same one the project steps use */
    o.push(svg(plane("ax-pl--data") + vis(x, false).replace(/^<svg [^>]*>/, '<svg x="' + AXX + '" y="' + AXY + '" width="' + 320 * AXK + '" height="' + 180 * AXK + '" viewBox="0 0 320 180">')));
    /* annotation: corner-mark boxes with their tags, in the project's data colour */
    s = plane("ax-pl--glass");
    bx.forEach(function (b, k) {
      var tw = sh[k].name.length * 6.2 + 14, ty = b.y > 22 ? b.y - 19 : b.y + 4, tx = Math.min(b.x, 516 - tw);
      s += '<rect class="ax-bx" x="' + n1(b.x) + '" y="' + n1(b.y) + '" width="' + n1(b.w) + '" height="' + n1(b.h) + '" rx="3"/><path class="ax-bc" d="' + corners(b, 12) + '"/>' +
        '<rect class="ax-tg" x="' + n1(tx) + '" y="' + n1(ty) + '" width="' + n1(tw) + '" height="15" rx="3"/><text class="ax-tgt" x="' + n1(tx + 7) + '" y="' + n1(ty + 10.6) + '">' + esc(sh[k].name) + "</text>";
    });
    o.push(svg(s));
    /* edge cases: a dashed box and a small "?" flag on the second area */
    var b2 = bx[1], fx = Math.min(b2.x + b2.w - 2, 494), fy = Math.max(b2.y - 30, 8);
    o.push(svg(plane("ax-pl--glass") + '<rect class="ax-dash" x="' + n1(b2.x - 6) + '" y="' + n1(b2.y - 6) + '" width="' + n1(b2.w + 12) + '" height="' + n1(b2.h + 12) + '" rx="5"/>' +
      '<path class="ax-pole" d="M' + n1(fx) + " " + n1(b2.y - 4) + "V" + n1(fy) + '"/><path class="ax-flag" d="M' + n1(fx) + " " + n1(fy) + "h22l-5 7 5 7h-22z" + '"/><text class="ax-q" x="' + n1(fx + 8.5) + '" y="' + n1(fy + 10.6) + '">?</text>'));
    /* self-QA: a mint tick at the corner of every box */
    s = plane("ax-pl--glass");
    bx.forEach(function (b) {
      var cx = n1(Math.min(b.x + b.w, 508)), cy = n1(Math.max(b.y + b.h, 12));
      s += '<circle class="ax-ok" cx="' + cx + '" cy="' + cy + '" r="9"/><path class="ax-okc" d="M' + n1(cx - 4) + " " + cy + "l2.8 2.8 5.2-5.6" + '"/>';
    });
    o.push(svg(s));
    /* report: a small card with three labeled bars and no numbers */
    s = plane("ax-pl--glass") + '<rect class="ax-card" x="318" y="206" width="180" height="96" rx="9"/>';
    (L.report || []).slice(0, 3).forEach(function (t, k) {
      var yy = 230 + k * 26;
      s += '<text class="ax-rt" x="332" y="' + yy + '">' + esc(t) + '</text><rect class="ax-rb" x="332" y="' + (yy + 5) + '" width="152" height="4" rx="2"/><rect class="ax-rf" x="332" y="' + (yy + 5) + '" width="' + [128, 96, 146][k] + '" height="4" rx="2"/>';
    });
    o.push(svg(s));
    return o;
  }
  function processH(P, first) {
    var L = P.layers || {}, steps = P.steps || [], made = first ? axLayers(first) : [];
    /* layer l, bottom to top: 0 the data, then the steps from V up to I; step n sits on layer 5 - n (js/motion.js opens the gaps in
       step order, from the top down). Sides: I on the left, II on the right, and so on in turn; the data's label on the right */
    var layers = made.length ? [made[1], made[5], made[4], made[3], made[2], made[0]] : [];
    var stepOf = [-1, 4, 3, 2, 1, 0], top = layers.length - 1;
    function sideOf(n) { return n < 0 || n % 2 ? "r" : "l"; }
    var stack = layers.map(function (svg, l) {
      var n = stepOf[l];
      return '<div class="ax-layer" data-l="' + l + '" style="--l:' + l + '">' + svg + '<span class="ax-pin ax-pin--' + sideOf(n) + '"></span>' +
        (n >= 0 && steps[n] ? '<span class="ax-tag">' + ROMAN[n] + "</span>" : "") + "</div>";
    }).join("");
    var lines = layers.map(function (svg, l) { return stepOf[l] >= 0 && !steps[stepOf[l]] ? "" : '<span class="ax-ln" data-l="' + l + '"><i></i></span>'; }).join("");
    return '<div class="ax-stage"><div class="wrap ax-in"><header class="ax-head">' + kicker(P.eyebrow, P.heading) + "<h2>" + accent(P.heading) + "</h2></header>" +
      (L.describe ? '<p class="sr">' + esc(L.describe) + "</p>" : "") +
      (layers.length ? '<div class="ax-view" aria-hidden="true"><div class="ax-fit"><div class="ax-stack" style="--c:' + (first && (first.x.data || [])[0] ? flColour(first.x.data[0]) : "var(--ac)") + '">' + stack + "</div></div></div>" : "") +
      '<ol class="ax-steps">' + steps.map(function (s, n) {
        return '<li class="ax-co" data-l="' + (top - n) + '" data-side="' + sideOf(n) + '"><span class="ax-num" aria-hidden="true">' + ROMAN[n] + "</span><h3>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></li>";
      }).join("") + "</ol>" +
      (layers.length && L.data ? '<p class="ax-co ax-co--data" data-l="0" data-side="r" aria-hidden="true">' + esc(L.data) + "</p>" : "") +
      (layers.length ? '<div class="ax-lines" aria-hidden="true">' + lines + "</div>" : "") +
      '<div class="ax-foot">' + (L.hint ? '<span class="k ax-hint" aria-hidden="true">' + esc(L.hint) + "</span>" : "") + '<span class="ax-meter" aria-hidden="true"><i></i></span>' +
      (L.note ? '<span class="k ax-note">' + esc(L.note) + "</span>" : "") + "</div></div></div>";
  }
  function ringShots(list) {
    /* the kinds of data take turns around the ring: round by round, one close-up of each kind, from that kind's projects in turn */
    var R = C.ring || {}, info = list.map(scInfo), by = {}, order = [], next = {}, out = [], more = true;
    list.forEach(function (e, j) { var d = (e.x.data || [])[0] || "other"; if (!by[d]) { by[d] = []; next[d] = 0; order.push(d); } by[d].push(j); });
    var n = Math.min(Math.max(R.count || 0, order.length), 12, list.length * 3);
    while (out.length < n && more) {
      more = false;
      order.forEach(function (d) {
        var c = next[d], ps = by[d];
        if (out.length >= n || c >= ps.length * 3) { return; }
        var j = ps[c % ps.length];
        out.push({ e: list[j], s: info[j].shots[Math.floor(c / ps.length)], type: d });
        next[d] = c + 1;
        more = true;
      });
    }
    return out;
  }
  /* the close-up area, trimmed to the drawing, shown whole in a window of the given shape (width / height): the view is widened to
     the window's shape around the area, taking in more of the drawing where there is more, so nothing of the area is ever cut off */
  function ringCrop(e, c, shape) {
    var l = Math.max(0, c[0]), t = Math.max(0, c[1]), w = Math.min(320, c[0] + c[2]) - l, h = Math.min(180, c[1] + c[3]) - t;
    var a = shape > 0.2 ? shape : 1.4, pad = 1.08, vw = Math.max(w, h * a) * pad, vh = vw / a;
    var x = l + w / 2 - vw / 2, y = t + h / 2 - vh / 2;
    if (vw <= 320) { x = Math.min(Math.max(x, 0), 320 - vw); } else { x = 160 - vw / 2; } /* inside the drawing where it fits, else centred */
    if (vh <= 180) { y = Math.min(Math.max(y, 0), 180 - vh); } else { y = 90 - vh / 2; }
    return cropSvg(e.x, [n1(x), n1(y), n1(vw), n1(vh)], null).replace("<svg ", '<svg preserveAspectRatio="xMidYMid meet" ');
  }
  function ringH(list) {
    var R = C.ring, shots = ringShots(list);
    var kind = function (d) { var it = ((C.focus && C.focus.items) || []).filter(function (f) { return f.icon === d; })[0]; return it ? it.title : ""; };
    /* each frame is a card with two faces: in front the kind of data, the close-up in a window of its own (so the badge and the caption
       never sit on it) and its caption; on the back the kind of data (seen as it passes behind) */
    return '<div class="wrap rg-in"><header class="rg-head">' + kicker(R.eyebrow, R.heading) + '<h2 class="rg-title h3d">' + accent(R.heading) + "</h2></header>" +
      (R.describe ? '<p class="sr">' + esc(R.describe) + "</p>" : "") + '<div class="rg-stage"><div class="rg-ring"><ul class="rg-list">' + shots.map(function (h, i) {
        var x = h.e.x, k = kind(h.type), ic = icon(IC[h.type] || IC.qa), c = FL_TYPES.indexOf(h.type) >= 0 ? flColour(h.type) : "var(--ac)";
        return '<li class="rg-li" style="--rg-c:' + c + '"><div class="rg-card"><a class="rg-f" href="work.html#' + esc(h.e.f.id) + "/" + esc(x.id) + '" draggable="false" aria-label="' +
          esc((k ? k + ". " : "") + h.s.name + ", " + x.title + ". " + (R.open || "")) + '">' +
          (k ? '<span class="rg-type" aria-hidden="true">' + ic + esc(k) + "</span>" : "") +
          '<span class="rg-win"><span class="rg-pic" data-i="' + i + '"></span><i class="bb"></i>' + (R.open ? '<span class="rg-go" aria-hidden="true">' + esc(R.open) + ARROW + "</span>" : "") + "</span>" +
          '<span class="rg-cap" aria-hidden="true"><b>' + esc(h.s.name) + "</b><span>" + esc(x.label || x.title) + "</span></span></a>" +
          '<span class="rg-bk" aria-hidden="true">' + ic + "<b>" + esc(k) + "</b></span></div></li>";
      }).join("") + "</ul></div></div>" +
      '<div class="rg-foot">' + (R.lead ? '<p class="sub rg-lead">' + esc(R.lead) + "</p>" : "") + '<div class="rg-ctl">' +
      (R.hint ? '<span class="k rg-hint" aria-hidden="true">' + esc(R.hint) + "</span>" : "") +
      (R.pause ? '<button class="btn rg-play" type="button" data-pause="' + esc(R.pause) + '" data-play="' + esc(R.play || R.pause) + '">' + esc(R.pause) + "</button>" : "") + "</div>" +
      (R.note ? '<p class="note">' + esc(R.note) + "</p>" : "") + "</div></div>";
  }
  /* the drawings in the ring are put in only as the section comes near, so the first screen never waits for them */
  function ringPics(list) {
    var sec = $("#ring"), shots = ringShots(list), done = false;
    if (!sec) { return; }
    function fillAll() {
      if (done) { return; }
      done = true;
      $$(".rg-pic", sec).forEach(function (p) { var h = shots[+p.getAttribute("data-i")]; if (h) { p.innerHTML = ringCrop(h.e, h.s.crop, p.clientWidth / Math.max(1, p.clientHeight)); } });
    }
    if (!("IntersectionObserver" in window)) { fillAll(); return; }
    var io = new IntersectionObserver(function (en) { if (en[en.length - 1].isIntersecting) { io.disconnect(); fillAll(); } }, { rootMargin: "900px 0px" });
    io.observe(sec);
  }

  /* scripts loaded on demand (each once), the site's fonts and waiting for them */
  var needs = {};
  function need(src) {
    return needs[src] || (needs[src] = new Promise(function (ok, no) { var s = doc.createElement("script"); s.src = src; s.async = true; s.onload = ok; s.onerror = no; doc.head.appendChild(s); }));
  }
  function siteFonts() {
    var cs = window.getComputedStyle(root);
    return { serif: cs.getPropertyValue("--serif").trim(), sans: cs.getPropertyValue("--sans").trim(), mono: cs.getPropertyValue("--mono").trim() };
  }
  function fontsReady(list) {
    if (!doc.fonts || !doc.fonts.load) { return Promise.resolve(); }
    var all = Promise.all(list.map(function (f) { return doc.fonts.load(f); })).then(function () { return doc.fonts.ready; });
    return Promise.race([all, new Promise(function (ok) { setTimeout(ok, 3000); })]).catch(function () {});
  }

  /* Hero: the 3D ID card on a lanyard. Until the visitor's first input, a still picture of the card at rest holds its place; then
     js/lanyard.js and the card photo load (fetched ahead after the page's load event), the card mounts and replaces the picture in
     the same frame. With reduced motion, data saver, no WebGL or any error, the framed portrait takes its place. */
  /* still: the story page also runs with reduced motion (it then shows one still frame per scene) */
  function lanyardOK(still) {
    function glOK() {
      try {
        var c = doc.createElement("canvas"), gl = c.getContext("webgl2") || c.getContext("webgl"), lose = gl && gl.getExtension("WEBGL_lose_context");
        if (lose) { lose.loseContext(); }
        return !!gl;
      } catch (e) { return false; }
    }
    var cn = navigator.connection;
    return !((reduce && !still) || (cn && cn.saveData) || !("IntersectionObserver" in window) || !("ResizeObserver" in window) || !window.Promise || !glOK());
  }
  function lanyard() {
    var st = $("#ly"), LY = p.lanyard;
    if (!st || !LY) { return; }
    var box = $(".ly-3d", st), btn = $(".ly-flip", st), ctl = null, loading = null, dead = false, poster = $(".ly-poster", st);
    st.classList.add("ly--on"); /* keeps room for the hint and button, so nothing moves when the card appears */
    function dropPoster() {
      if (poster && poster.parentNode) { poster.parentNode.removeChild(poster); }
      poster = null;
    }
    /* no picture: the dashed outline holds the place and the card drops in, as it did before the pictures existed */
    var pimg = poster && $("img", poster);
    if (pimg) { pimg.addEventListener("error", function () { st.classList.remove("ly--poster"); dropPoster(); }); }
    var F = siteFonts();
    function load() {
      return loading || (loading = Promise.all([window.SanjidLanyard ? 0 : need("js/lanyard.js"), window.LANYARD_PHOTO ? 0 : need("assets/lanyard-photo.js")]));
    }
    function fonts() { return fontsReady(["400 88px " + F.serif, "500 38px " + F.sans, "600 56px " + F.sans, "500 40px " + F.mono]); }
    function photo() {
      return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = window.LANYARD_PHOTO; });
    }
    /* the card cannot run: the framed portrait takes its place, so there is still exactly one photo */
    function fallback() {
      if (dead) { return; }
      dead = true;
      dropPoster();
      if (ctl) { var c = ctl; ctl = null; try { c.destroy(); } catch (e) {} }
      var fig = st.parentNode;
      if (!fig) { return; }
      fig.classList.remove("hx-fig--ly");
      st.insertAdjacentHTML("afterend", p.photo ? portraitH() : "");
      fig.removeChild(st);
      hxGrab();
    }
    function go() {
      load().then(function () {
        if (!window.SanjidLanyard || !window.LANYARD_PHOTO) { throw new Error("lanyard files missing"); }
        return Promise.all([photo(), fonts()]);
      }).then(function (r) {
        if (dead) { return; }
        var S = LY.settings || {};
        var art = window.SanjidLanyard.art({ photo: r[0], name: LY.front.name, title: LY.front.title, wordmark: LY.back.wordmark, rows: LY.back.rows,
          band: LY.band.colors, bandText: LY.band.text, cardColor: S.cardColor, fonts: F }, S.cornerRadius);
        /* over the picture the card starts at rest (no drop), so its first frame is the picture itself */
        var still = !!(poster && pimg && pimg.complete && pimg.naturalWidth);
        ctl = window.SanjidLanyard.mount(box, Object.assign({}, S, { frontImage: art.front, backImage: art.back, strapImage: art.strap }, still ? { intro: false } : {}), {
          onReady: function () {
            if (dead) { return; }
            box.setAttribute("role", "img");
            box.setAttribute("aria-label", LY.alt);
            st.classList.add("is-3d");
            dropPoster(); /* in the same task as the card's first frame */
          },
          onFlip: function (back) { btn.setAttribute("aria-pressed", back ? "true" : "false"); },
          onError: fallback
        });
        if (!ctl) { fallback(); }
      }).catch(fallback);
    }
    btn.addEventListener("click", function () { if (ctl) { ctl.flip(); } });
    /* after the page has loaded, the two files are only fetched ahead (not run); the card starts on the visitor's first input,
       once its slot is on screen */
    function prefetch() {
      if (location.protocol === "file:") { return; } /* opened by double-click: nothing to fetch ahead */
      ["js/lanyard.js", "assets/lanyard-photo.js"].forEach(function (h) { var l = doc.createElement("link"); l.rel = "prefetch"; l.href = h; doc.head.appendChild(l); });
    }
    if (doc.readyState === "complete") { prefetch(); } else { window.addEventListener("load", prefetch); }
    var shown = false, woke = false, started = false;
    function maybe() { if (shown && woke && !started) { started = true; seen.disconnect(); go(); } }
    var seen = new IntersectionObserver(function (en) { shown = en[en.length - 1].isIntersecting; maybe(); }, { threshold: 0.2 });
    seen.observe(st);
    firstInput(function () { woke = true; maybe(); });
  }

  /* ---------- data flow (home, right under the hero) ----------
     Data types on the left, my annotation and QA step in the middle, projects on the right, joined by fine curved wires. Items travel the
     wires as small comets of light: the hub flares in their colour, then they fan out to every project that handles that kind of data.
     It has no list of its own: the types are the focus items with these four icons, the projects are those in work with a "data" field,
     the pips on the hub are process.steps. The words are in content.js (flow). The wires are measured from the boxes on screen, so the
     layout can reflow freely, and the comets are plain elements moved along CSS motion paths. With reduced motion (or no offset-path)
     nothing moves, but pointing and clicking still light the routes. */
  var FL_TYPES = ["video", "audio", "text", "image"];
  function flColour(id) { return "var(--fl-" + id + ")"; }
  function flowData() {
    var items = (C.focus && C.focus.items) || [], types = [], projects = [];
    FL_TYPES.forEach(function (id) {
      var it = items.filter(function (i) { return i.icon === id; })[0];
      if (it) { types.push({ id: id, name: it.title, to: [] }); } /* to: the projects it goes to */
    });
    cats.forEach(function (f) {
      (f.items || []).forEach(function (x) {
        var on = types.filter(function (t) { return (x.data || []).indexOf(t.id) >= 0; });
        if (!on.length) { return; }
        on.forEach(function (t) { t.to.push(projects.length); });
        projects.push({ f: f, x: x, type: on[0].id });
      });
    });
    return { types: types, projects: projects };
  }
  /* the status line: where data type i goes, or the summary when nothing is pointed at (i < 0) */
  function flowWords(D, i) {
    var S = C.flow.status;
    if (i < 0) { return fill(S.rest, { types: D.types.length, projects: D.projects.length }); }
    var t = D.types[i], names = t.to.map(function (j) { return D.projects[j].x.title; });
    if (!names.length) { return fill(S.none, { name: t.name }); }
    var end = names.pop();
    return fill(S.active, { name: t.name, list: names.length ? names.join(", ") + " " + S.and + " " + end : end });
  }
  function flowH(D) {
    var X = C.flow, S = X.source, steps = (C.process && C.process.steps) || [];
    /* the heading is read once, as plain text; on screen each word rises from its own clipping box */
    var words = accent(X.heading).split(/\s+(?![^<]*>)/).map(function (w, i) { return '<span class="fl-wd"><span style="--i:' + i + '">' + w + "</span></span>"; }).join(" ");
    var head = '<header class="shead fl-head"><div class="fl-title">' + kicker(X.eyebrow, X.heading) + '<h2><span class="sr">' + esc(X.heading) + '</span><span aria-hidden="true">' + words + "</span></h2></div>" +
      '<div class="fl-lede"><p class="sub">' + esc(X.intro) + "</p>" + (X.cta ? '<a class="btn" href="' + esc(X.cta.href) + '">' + esc(X.cta.label) + ARROW + "</a>" : "") + "</div></header>";
    var sources = '<ul class="fl-sources">' + D.types.map(function (t) {
      var count = t.to.length === 1 ? S.project : fill(S.projects, { n: t.to.length });
      return '<li><button class="fl-node fl-src" type="button" style="--c:' + flColour(t.id) + '" aria-label="' + esc(fill(S.button, { name: t.name, projects: count })) + '" aria-describedby="fl-s-' + t.id + '">' +
        '<span class="fl-ic" aria-hidden="true">' + icon(IC[t.id]) + '</span><span class="fl-txt"><b>' + esc(t.name) + '</b><span class="fl-fig" id="fl-s-' + t.id + '"><span>' + esc(count) + "</span>" +
        '<span class="fl-sent"><i aria-hidden="true"> · </i><span class="fl-n">' + esc(fill(S.sent, { n: 0 })) + "</span></span></span></span></button></li>";
    }).join("") + "</ul>";
    var hub = '<div class="fl-mid"><div class="fl-hub" aria-hidden="true"><i class="fl-ring"></i><div class="fl-core"><i class="fl-flare"></i><span class="fl-glyph">' + BB + icon(IC.check) + "</span></div></div>" +
      '<p class="fl-hubt">' + esc(X.hub.title) + '</p><ol class="fl-pips">' + steps.map(function (s) { return '<li><span class="sr">' + esc(s.title) + "</span></li>"; }).join("") + "</ol>" +
      '<p class="fl-checked">' + esc(fill(X.hub.checked, { n: 0 })) + "</p></div>";
    var projects = '<ul class="fl-projects">' + D.projects.map(function (q, j) {
      var x = q.x, m = (x.metrics || [])[0];
      return '<li><a class="fl-node fl-prj" style="--c:' + flColour(q.type) + '" href="work.html#' + esc(q.f.id) + "/" + esc(x.id) + '" aria-label="' + esc(fill(X.open, { title: x.title })) + '" aria-describedby="fl-p-' + j + '">' +
        logoTile(x.org, "sm") + '<span class="fl-txt"><b>' + esc(x.title) + '</b><span class="fl-fig" id="fl-p-' + j + '">' + (m ? esc(m.v + " " + m.l) : "") + "</span></span>" +
        '<i class="fl-flash" aria-hidden="true"></i></a></li>';
    }).join("") + "</ul>";
    return head + '<div class="fl-panel"><i class="fl-disc fl-disc--a" aria-hidden="true"></i><i class="fl-disc fl-disc--b" aria-hidden="true"></i>' +
      '<div class="fl-map" role="group" aria-label="' + esc(X.describe) + '"><svg class="fl-wires" aria-hidden="true" focusable="false"></svg><div class="fl-packets" aria-hidden="true"></div>' +
      sources + hub + projects + "</div>" + '<p class="fl-status" role="status">' + esc(flowWords(D, -1)) + "</p></div>" +
      '<p class="fl-note k">' + esc(X.note) + "</p>";
  }
  function flow() {
    var el = $("#flow"), D = flowData();
    if (!el || !D.types.length || !D.projects.length) { return; }
    put("flow", wrap(flowH(D)), "sec");
    var X = C.flow, map = $(".fl-map", el), svg = $(".fl-wires", el), layer = $(".fl-packets", el), mid = $(".fl-mid", el), core = $(".fl-core", el);
    var ring = $(".fl-ring", el), flare = $(".fl-flare", el), pips = $$(".fl-pips li", el), checkedEl = $(".fl-checked", el), status = $(".fl-status", el);
    var src = $$(".fl-src", el), prj = $$(".fl-prj", el), stacked = window.matchMedia("(max-width: 759px)");
    var motion = !reduce && !!(window.CSS && CSS.supports && CSS.supports("offset-path", 'path("M0 0")')) && !!el.animate;
    el.classList.toggle("fl-still", !motion);

    /* ---- wires: one curve into the hub for each data type, one out of it for each project ---- */
    function newWire(cls, id) {
      var w = doc.createElementNS("http://www.w3.org/2000/svg", "path");
      w.setAttribute("class", cls);
      w.style.setProperty("--c", flColour(id));
      svg.appendChild(w);
      return w;
    }
    var wIn = D.types.map(function (t) { return newWire("fl-wire", t.id); });
    var wOut = D.projects.map(function (q) { return newWire("fl-wire fl-wire--out", q.type); });
    var dIn = [], dOut = [];
    function pt(x, y) { return n1(x) + " " + n1(y); }
    function measure() {
      var m = map.getBoundingClientRect(), down = stacked.matches;
      if (!m.width) { return; }
      function box(e) {
        var r = e.getBoundingClientRect(), l = r.left - m.left, t = r.top - m.top;
        return { l: l, t: t, r: l + r.width, b: t + r.height, x: l + r.width / 2, y: t + r.height / 2 };
      }
      var h = box(core);
      /* each curve leaves and arrives level (upright when stacked), starting 8px inside the card edge; on the hub they sit 9px apart */
      function paths(nodes, into) {
        var boxes = nodes.map(box), d = [];
        boxes.map(function (b, i) { return i; }).sort(function (i, k) {
          var a = boxes[i], b = boxes[k];
          return down ? Math.round(a.x - b.x) || a.y - b.y : Math.round(a.y - b.y) || a.x - b.x;
        }).forEach(function (i, n) {
          var b = boxes[i], off = (n - (boxes.length - 1) / 2) * 9, from, to, c;
          if (down) {
            from = into ? [b.x, b.b - 8] : [h.x + off, h.b - 8];
            to = into ? [h.x + off, h.t + 8] : [b.x, b.t + 8];
            c = (from[1] + to[1]) / 2;
            d[i] = "M" + pt(from[0], from[1]) + "C" + pt(from[0], c) + " " + pt(to[0], c) + " " + pt(to[0], to[1]);
          } else {
            from = into ? [b.r - 8, b.y] : [h.r - 8, h.y + off];
            to = into ? [h.l + 8, h.y + off] : [b.l + 8, b.y];
            c = (from[0] + to[0]) / 2;
            d[i] = "M" + pt(from[0], from[1]) + "C" + pt(c, from[1]) + " " + pt(c, to[1]) + " " + pt(to[0], to[1]);
          }
        });
        return d;
      }
      svg.setAttribute("viewBox", "0 0 " + m.width + " " + m.height);
      dIn = paths(src, true);
      dOut = paths(prj, false);
      dIn.forEach(function (d, i) { wIn[i].setAttribute("d", d); });
      dOut.forEach(function (d, j) { wOut[j].setAttribute("d", d); });
    }
    var queued = 0;
    function remeasure() { if (!queued) { queued = requestAnimationFrame(function () { queued = 0; measure(); }); } }
    if ("ResizeObserver" in window) { new ResizeObserver(remeasure).observe(map); } else { window.addEventListener("resize", remeasure); }
    if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(remeasure); }
    measure();

    /* ---- pointing, focus and clicks: one data type at a time lights its routes ---- */
    var hover = -1, focused = -1, pinned = -1, tapped = -1, active = -1, touch = false;
    function light() {
      var a = hover >= 0 ? hover : focused >= 0 ? focused : pinned >= 0 ? pinned : tapped;
      if (a === active) { return; }
      active = a;
      var goes = a >= 0 ? D.types[a].to : [];
      map.classList.toggle("has-active", a >= 0);
      src.forEach(function (e, i) { e.classList.toggle("is-on", i === a); });
      wIn.forEach(function (w, i) { w.classList.toggle("is-on", i === a); });
      prj.forEach(function (e, j) {
        var on = goes.indexOf(j) >= 0;
        e.classList.toggle("is-on", on);
        wOut[j].classList.toggle("is-on", on);
        wOut[j].style.setProperty("--c", flColour(on ? D.types[a].id : D.projects[j].type));
      });
      status.textContent = flowWords(D, a);
    }
    /* without motion a click holds the selection, so the button still does something */
    function pin(i) {
      pinned = i;
      src.forEach(function (e, k) { e.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      light();
    }
    if (!motion) { pin(-1); }
    src.forEach(function (b, i) {
      b.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") { hover = i; light(); } });
      b.addEventListener("pointerleave", function () { if (hover === i) { hover = -1; light(); } });
      b.addEventListener("pointerdown", function (e) { touch = e.pointerType === "touch"; });
      b.addEventListener("focus", function () {
        var keys = true;
        try { keys = b.matches(":focus-visible"); } catch (e) {}
        if (keys) { focused = i; light(); }
      });
      b.addEventListener("blur", function () { if (focused === i) { focused = -1; light(); } });
      b.addEventListener("click", function () {
        var tap = touch;
        touch = false;
        if (!motion) { pin(pinned === i ? -1 : i); return; }
        if (tap) { tapped = i; light(); } /* a tap lights the routes and sends the batch */
        burst(i);
      });
    });
    doc.addEventListener("pointerdown", function (e) { if (tapped >= 0 && !(e.target.closest && e.target.closest(".fl-src"))) { tapped = -1; light(); } }, { passive: true });
    doc.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") { return; }
      tapped = -1;
      if (pinned >= 0) { pin(-1); } else { light(); }
    });

    /* ---- traffic ---- */
    var MAX = 40, load = 0, flying = [], waiting = [], sent = D.types.map(function () { return 0; });
    var checked = 0, pip = -1, ready = false, seen = false, running = false, steady = 0, batching = 0;
    function comet(d, id, delay, done) {
      var c = doc.createElement("i");
      c.className = "fl-pk";
      c.style.setProperty("--c", flColour(id));
      c.style.offsetPath = 'path("' + d + '")'; /* its own copy of the wire, so a resize never moves an item already on its way */
      layer.appendChild(c);
      var a = c.animate([{ offsetDistance: "0%", opacity: 0 }, { opacity: 1, offset: 0.1 }, { offsetDistance: "100%", opacity: 1 }],
        { duration: 620 + Math.random() * 260, delay: delay, easing: "cubic-bezier(.5,0,.8,.6)", fill: "both" });
      flying.push(a);
      if (!running) { a.pause(); }
      a.onfinish = function () {
        flying.splice(flying.indexOf(a), 1);
        layer.removeChild(c);
        done();
      };
    }
    /* one item from a data type. It leaves only when there is room for it and for the copies it fans into: 40 in flight at most */
    function send(i) {
      var t = D.types[i], n = t.to.length;
      if (!n || !dIn[i] || load + n > MAX) { return false; }
      load += n;
      $(".fl-n", src[i]).textContent = fill(X.source.sent, { n: ++sent[i] });
      comet(dIn[i], t.id, 0, function () { atHub(t); });
      return true;
    }
    function atHub(t) {
      mid.style.setProperty("--hub", flColour(t.id));
      ring.animate([{ transform: "scale(.92)", opacity: 0.9 }, { transform: "scale(1.5)", opacity: 0 }], { duration: 520, easing: "ease-out" });
      flare.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: "ease-out" });
      if (pips.length) {
        pip = (pip + 1) % pips.length;
        pips.forEach(function (e, k) { e.classList.toggle("is-on", k === pip); });
      }
      checkedEl.textContent = fill(X.hub.checked, { n: ++checked });
      t.to.forEach(function (j, k) { comet(dOut[j], t.id, k * 70, function () { load--; atProject(j, t.id); }); });
    }
    function atProject(j, id) {
      prj[j].style.setProperty("--flash", flColour(id));
      $(".fl-flash", prj[j]).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: "ease-out" });
    }
    /* every 230ms one item, from a data type picked by how many projects it has; while one is pointed at, only from that one */
    function tick() {
      if (waiting.length) { return; }
      if (active >= 0) { send(active); return; }
      var r = Math.random() * D.types.reduce(function (sum, t) { return sum + t.to.length; }, 0), i;
      for (i = 0; i < D.types.length; i++) {
        r -= D.types[i].to.length;
        if (r < 0) { send(i); return; }
      }
    }
    function drain() {
      if (waiting.length && send(waiting[0])) { waiting.shift(); }
      if (!waiting.length) { clearInterval(batching); batching = 0; }
    }
    /* a click: ten items, 55ms apart */
    function burst(i) {
      if (!D.types[i].to.length || waiting.length > 20) { return; }
      for (var k = 0; k < 10; k++) { waiting.push(i); }
      if (running && !batching) { batching = setInterval(drain, 55); drain(); }
    }
    /* nothing is sent in a hidden tab or off screen, and nothing piles up meanwhile */
    function run() {
      var on = motion && ready && seen && !doc.hidden;
      if (on === running) { return; }
      running = on;
      if (on) {
        flying.forEach(function (a) { if (a.playState === "paused") { a.play(); } });
        steady = setInterval(tick, 230);
        if (waiting.length) { batching = setInterval(drain, 55); }
      } else {
        clearInterval(steady);
        clearInterval(batching);
        batching = 0;
        flying.forEach(function (a) { if (a.playState === "running") { a.pause(); } });
      }
    }
    doc.addEventListener("visibilitychange", run);

    /* ---- entrance, once: the words rise, the rest sharpens and settles on a spring, then the traffic starts ---- */
    var entered = false;
    if (motion && "IntersectionObserver" in window) {
      el.classList.add("fl-anim");
      new IntersectionObserver(function (en) {
        var e = en[en.length - 1];
        if (!entered && e.isIntersecting && e.intersectionRatio >= 0.12) {
          entered = true;
          el.classList.add("is-in");
          setTimeout(function () { el.classList.add("is-settled"); measure(); ready = true; run(); }, 1400);
        }
      }, { threshold: [0.12] }).observe(el);
      /* traffic runs only while the diagram itself is on screen; merely touching the edge of the window doesn't count */
      new IntersectionObserver(function (en) {
        seen = en[en.length - 1].isIntersecting;
        el.classList.toggle("is-off", !seen);
        run();
      }, { rootMargin: "-1px 0px" }).observe(map);
    } else if (motion) {
      ready = seen = true;
      run();
    }

    /* a pointer light: a pool under the pointer and a lit stretch of border on the cards nearby */
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      var cards = src.concat(prj), px = 0, py = 0, raf = 0;
      var paint = function () {
        raf = 0;
        cards.forEach(function (c) {
          var r = c.getBoundingClientRect(), dx = Math.max(r.left - px, 0, px - r.right), dy = Math.max(r.top - py, 0, py - r.bottom);
          c.style.setProperty("--mx", (px - r.left).toFixed(1) + "px");
          c.style.setProperty("--my", (py - r.top).toFixed(1) + "px");
          c.style.setProperty("--o", Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 200).toFixed(3));
        });
      };
      el.addEventListener("pointermove", function (e) { px = e.clientX; py = e.clientY; if (!raf) { raf = requestAnimationFrame(paint); } }, { passive: true });
      el.addEventListener("pointerleave", function () { cancelAnimationFrame(raf); raf = 0; cards.forEach(function (c) { c.style.setProperty("--o", "0"); }); });
    }
  }

  /* ---------- home: the sections in order (the ids are in index.html) ----------
     hero · worked with · projects · data & quality · results · what I annotate (the ring) · how I keep quality high (the stack)
     · technical stack · experience · education · certifications · contact. Each section header has its eyebrow; the previews link
     on to their full pages. The hero and the logo strip are built at once; every section below them is built in its own task after
     the first paint (see the end of this file), so the hero shows sooner. js/motion.js moves the results, the ring, the stack and
     the contact heading. */
  var later = []; /* home: the building steps for after the first paint */
  if (page === "home") {
    put("hero", heroH());
    heroCanvas();
    lanyard();
    put("worked", clientsH());
    clients();

    var allP = [], Wk = C.work;
    cats.forEach(function (f) { f.items.forEach(function (x) { allP.push({ f: f, x: x }); }); });
    later.push(function () {
      if (allP.length) {
        put("projects", wrap(secHead(Wk.eyebrow, Wk.heading, Wk.intro, Wk.wall && Wk.wall.home ? { label: Wk.wall.home, href: "work.html" } : null) +
          projectCardsH(allP) + '<p class="note">' + esc(Wk.note) + "</p>"), "sec");
        projectCarousel(allP);
      }
      /* the data flow, then the results: one column per impact item, standing on rising rungs until js/motion.js lets them land on
         one baseline */
      if (C.flow) { flow(); }
      var IM = C.impact.items;
      put("impact", wrap(secHead(C.impact.eyebrow, C.impact.heading) + '<ul class="rs' + (IM.length > 5 ? " rs--wrap" : "") + '" style="--n:' + IM.length + '">' + IM.map(function (s) {
        return '<li class="rs-col"><div class="rs-in"><b class="rs-v" data-v="' + esc(s.value) + '" aria-hidden="true">' + esc(s.value) + '</b><span class="sr">' + esc(s.value) + " </span>" +
          '<span class="rs-l">' + esc(s.label) + "</span>" + (s.pct ? '<span class="rs-bar" aria-hidden="true"><i style="--p:' + Number(s.pct) + '%"></i></span>' : '<span class="rs-bar rs-bar--none" aria-hidden="true"></span>') + "</div></li>";
      }).join("") + "</ul>"), "sec");
    });
    var P = C.process, K = C.contact;
    later.push(function () {
      /* What I annotate: close-ups of every kind of data on a 3D ring that keeps turning (js/motion.js) */
      if (C.ring && allP.length) { put("ring", ringH(allP), "rg"); ringPics(allP); }
      /* How I keep quality high: a pinned stage (its height is set in css from the first paint) */
      put("process", processH(P, allP[0]), "ax" + (reduce ? " ax--still" : ""));
    });
    later.push(function () {
      /* the technical stack (tabs of skill tiles), then previews of the experience, education and certifications pages */
      var SkH = C.skills.home || {}, XH = C.experience.home || {}, EdH = C.education.home || {}, CeH = C.certs.home || {};
      put("skills", wrap(secHead(SkH.eyebrow, SkH.heading, null, { label: SkH.more, href: "skills.html" }) + stackH()), "sec");
      stack();
      put("experience", wrap(secHead(XH.eyebrow, XH.heading, null, { label: XH.more, href: "experience.html" }) + experienceH()), "sec");
      put("education", wrap(secHead(EdH.eyebrow, EdH.heading, null, { label: EdH.more, href: "education.html" }) + educationH()), "sec");
      put("credentials", wrap(secHead(CeH.eyebrow, CeH.heading, null, { label: CeH.more, href: "certifications.html" }) + credentialsH()), "sec");
      certsMore();

      var btns = [];
      if (K.email) { btns.push('<a class="btn btn--pri" href="mailto:' + esc(K.email) + '">Email me' + ARROW + "</a>"); }
      if (K.linkedin) { btns.push('<a class="btn" href="' + esc(K.linkedin) + '" target="_blank" rel="noopener noreferrer">LinkedIn' + NE + "</a>"); }
      if (K.github) { btns.push('<a class="btn" href="' + esc(K.github) + '" target="_blank" rel="noopener noreferrer">GitHub' + NE + "</a>"); }
      var gmt = /GMT\s*([+-]\d{1,2})(?::?(\d{2}))?/.exec(K.note || "");
      put("contact", wrap('<div class="contact reveal"><div>' + kicker(K.eyebrow || "Contact", K.heading) + '<h2 class="ct-h">' + accent(K.heading) + '</h2><p class="sub">' + esc(K.intro) + "</p>" +
        (K.email ? '<button class="mail" type="button" data-mail="' + esc(K.email) + '" aria-label="Copy email address ' + esc(K.email) + '"><span class="mail-a">' + esc(K.email) + '</span><span class="mail-b">Copy</span></button><span class="sr" id="copied" aria-live="polite"></span>' : "") +
        '<div class="ct-btns">' + btns.join("") + "</div>" +
        (K.note ? '<p class="ct-note"><span class="k">' + esc(K.note) + "</span>" + (gmt ? '<span class="k" id="lt"></span>' : "") + "</p>" : "") +
        "</div></div>"), "sec");
      if (gmt) {
        var off = (parseInt(gmt[1], 10) + (gmt[2] ? (gmt[1].charAt(0) === "-" ? -1 : 1) * parseInt(gmt[2], 10) / 60 : 0)) * 36e5;
        var lt = $("#lt"), tick = function () { var d = new Date(Date.now() + off); lt.innerHTML = "Local time <b>" + pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes()) + "</b>"; };
        tick(); setInterval(tick, 15000);
      }
      var mc = $(".mail");
      if (mc) {
        mc.addEventListener("click", function () {
          var t = mc.getAttribute("data-mail"), act = $(".mail-b", mc), live = $("#copied");
          function done() { act.textContent = "Copied"; mc.classList.add("ok"); if (live) { live.textContent = "Email address copied"; } setTimeout(function () { act.textContent = "Copy"; mc.classList.remove("ok"); }, 1800); }
          function fallback() { var ta = doc.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0"; doc.body.appendChild(ta); ta.select(); try { doc.execCommand("copy"); done(); } catch (e) {} doc.body.removeChild(ta); }
          if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, fallback); } else { fallback(); }
        });
      }
    });
    /* js/motion.js (loaded after this file, home only) moves the sections built above; it uses the count-up from here.
       window.SanjidMotion is its one global: this file only leaves the kit on it */
    (window.SanjidMotion = window.SanjidMotion || {}).kit = { countUp: countUp };
  }

  /* ---------- inner pages ---------- */
  function pHead(k, t, sub, extra) {
    return '<header class="phead"><p class="k">' + esc(k) + '</p><h1 class="ptitle">' + accent(t) + "</h1>" + (sub ? '<p class="plead">' + esc(sub) + "</p>" : "") + (extra || "") + "</header>";
  }
  function filtersH(list, label) {
    return '<div class="filters" role="group" aria-label="' + esc(label) + '">' + list.map(function (f, n) {
      return '<button class="fbtn" type="button" data-g="' + esc(f.id) + '" aria-pressed="' + (n === 0) + '">' + esc(f.label) + "</button>";
    }).join("") + "</div>";
  }
  function bindFilters(draw) {
    var bs = $$(".fbtn[data-g]");
    bs.forEach(function (b) {
      b.addEventListener("click", function () {
        bs.forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
        draw(b.getAttribute("data-g"));
      });
    });
  }
  function swapIn(el) { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); }

  /* ---------- work page: the wall ----------
     work.html and field links (work.html#annotation) open on a wall of the field's projects; project links (#field/id) skip it.
     Grey data points drift over faint, tilted project cards. Scrolling lines the points up into an even grid, straightens the wall and
     slides its three rows apart; a card opens a quick look (a <dialog>). Everything comes from the field's projects: three cards per
     project (its full drawing and its first two close-ups), its label as caption, its closeups names as tags on the points.
     Rebuilt from the motion values of the original effects (no source copied). One requestAnimationFrame loop runs the points, the
     wall and the springs; it stops when nothing moves, off screen and in hidden tabs. Reduced motion: a simple grid, points lined up. */
  var WL = C.work.wall;
  function hasWall(f) { return !!(WL && f && f.items.length >= 4); }
  function navH() { return parseFloat(window.getComputedStyle(root).getPropertyValue("--nav-h")) || 68; }
  /* instant scroll, also where the page otherwise scrolls smoothly */
  function jump(y) { var b = root.style.scrollBehavior; root.style.scrollBehavior = "auto"; window.scrollTo(0, Math.max(0, Math.round(y))); root.style.scrollBehavior = b; }
  function wallKit() {
    var still = reduce, on = false, list = [], info = [], el = null, pin = null, tilt = null, rows = [], head = null, cv = null, ctx = null, io = null;
    var L = { W: 0, h: 0, sec: 1, top: 0, nav: 68, end: 0.4, cw: 300, gap: 20, S: 0, tf: 1, reps: 0, x0: 0, cardH: 0, wallH: 0, yTop: 0, yBot: 0, y0: 0 };
    var sp = { x: 0, v: 0 }, sf = { x: 0, v: 0 }, sox = { x: 0, v: 0 }, soy = { x: 0, v: 0 }, fT = 0, fCard = null, al = 0, css = [];
    var raf = 0, last = 0, seen = true, dirty = true, wyT = 0, rzF = 0;
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function lerp(a, b, t) { return a + (b - a) * t; }
    var spring = springStep; /* the shared spring (top of this file) */
    function quiet(svg) { return svg.replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true" focusable="false"'); }
    function fit(svg) { return svg.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" '); }

    /* cards: kind 0 is the full drawing, 1 and 2 the first two close-ups. One card per project is a real button; repeats are hidden */
    function cardH(i, kind, real) {
      var x = list[i].x, sh = info[i].shots[kind - 1];
      var inner = '<span class="wl-viz">' + (kind ? fit(cropSvg(x, sh.crop)) : quiet(vis(x, false))) + '</span><span class="wl-cap">' + icon(DTI[x.visual] || IC.qa) + "<span>" + esc(info[i].label) + "</span></span>" + BB;
      return real ? '<button class="wl-card" type="button" data-i="' + i + '" aria-label="' + esc(fill(WL.card, { title: x.title })) + '">' + inner + "</button>" :
        '<div class="wl-card" data-i="' + i + '" aria-hidden="true">' + inner + "</div>";
    }
    /* each row shows every project once; the rows start at different projects so none sits above itself, and mix the card kinds */
    function rowSet(r, real) {
      var n = list.length, off = [0, Math.ceil(n / 3), Math.ceil(2 * n / 3)][r], o = "", k, j;
      for (k = 0; k < n; k++) { j = (k + off) % n; o += cardH(j, (j + r) % 3, real); }
      return o;
    }
    function html(f, backs) {
      list = f.items.map(function (x) { return { f: f, x: x }; });
      info = list.map(scInfo);
      var h = '<div class="wl-head"><div class="wrap">' + backs + pHead("See my work", f.label, f.tagline) +
        '<div class="wl-more"><p class="wl-hint">' + esc(WL.hint) + '</p><a class="wl-skip" href="#wk">' + esc(WL.skip) + ' <span aria-hidden="true">↓</span></a></div></div></div>';
      if (still) {
        return '<div class="wl is-still" id="wall"><canvas class="wl-cv" aria-hidden="true"></canvas>' + h + '<div class="wrap wl-gw"><div class="wl-grid">' +
          list.map(function (e, i) { return cardH(i, 0, true); }).join("") + "</div></div></div>";
      }
      return '<div class="wl" id="wall">' + h + '<div class="wl-pin"><canvas class="wl-cv" aria-hidden="true"></canvas><div class="wl-stage"><div class="wl-tilt">' +
        '<div class="wl-row"></div><div class="wl-row"></div><div class="wl-row"></div></div></div></div></div>';
    }

    /* layout: card size, slide distance, how often each row repeats so it reaches past both edges at every tilt and slide */
    function progress() { return clamp((window.pageYOffset + L.nav - L.top) / L.sec, 0, 1); }
    function layout() {
      if (!on || !el) { return; }
      var vw = root.clientWidth, phone = vw < 768, m = 16, room, setW, need, reps, r, k, o;
      L.W = vw;
      L.nav = navH();
      if (!still) {
        L.gap = parseFloat(window.getComputedStyle(el).getPropertyValue("--gap")) || 20;
        L.cw = Math.round(clamp(vw * 0.28, 230, 384));
        el.style.setProperty("--cw", L.cw + "px");
        L.tf = phone ? 0.5 : 1;
        L.S = Math.min(1000, vw * 0.6) * L.tf;
        L.h = pin.offsetHeight;
        L.sec = Math.max(1, el.offsetHeight);
        L.end = clamp((L.sec - L.h) / L.sec, 0.26, 1);
        L.top = el.getBoundingClientRect().top + window.pageYOffset;
        setW = list.length * (L.cw + L.gap);
        need = 1.25 * Math.max(vw + 2 * L.S, 1.07 * vw + 0.37 * L.h * L.tf) + 2 * L.cw;
        reps = Math.max(1, Math.ceil(need / setW));
        if (reps !== L.reps) {
          L.reps = reps;
          for (r = 0; r < 3; r++) {
            o = rowSet(r, r === 0);
            for (k = 1; k < reps; k++) { o += rowSet(r, false); }
            rows[r].innerHTML = o;
          }
        }
        L.x0 = (vw - (reps * setW - L.gap)) / 2;
        L.cardH = rows[0].firstChild.offsetHeight;
        L.wallH = tilt.offsetHeight;
        room = L.h - L.wallH;
        /* a wall taller than the screen (short laptops) moves from its top row to its bottom row while it is pinned */
        if (room >= 0) { L.yTop = L.yBot = room / 2; } else { L.yTop = m; L.yBot = room - m; }
        L.y0 = L.yTop - 0.1 * L.h;
        css = [];
      }
      if (ctx) { size(cv.clientWidth, cv.clientHeight, phone); }
      dirty = true;
    }

    /* the wall: one spring on the scroll progress (stiffness 300, damping 30) drives the tilt, the rows, the header and the points */
    function wallTick(dt) {
      var mv = spring(sp, progress(), 300, 30, dt, 1e-4), p = sp.x, q = clamp(p / 0.25, 0, 1), oxT = 0, oyT = 0, ty, fs, st, bx, cl, m, hp, s, r;
      ty = p < 0.25 ? lerp(L.y0, L.yTop, q) : lerp(L.yTop, L.yBot, clamp((p - 0.25) / Math.max(0.01, L.end - 0.25), 0, 1));
      /* a card with keyboard focus: its row slides and the wall moves until the whole card is on screen */
      if (fCard && fCard.isConnected) {
        m = Math.max(16, L.W * 0.04);
        bx = L.x0 + L.S * p;
        cl = bx + fCard.offsetLeft;
        if (cl < m) { oxT = m - cl; } else if (cl + L.cw > L.W - m) { oxT = L.W - m - L.cw - cl; }
        if (ty < 16) { oyT = 16 - ty; } else if (ty + L.cardH > L.h - 16) { oyT = L.h - 16 - L.cardH - ty; }
      }
      mv = spring(sf, fT, 300, 30, dt, 1e-3) || mv;
      mv = spring(sox, oxT, 300, 30, dt, 0.05) || mv;
      mv = spring(soy, oyT, 300, 30, dt, 0.05) || mv;
      fs = clamp(sf.x, 0, 1);
      st = Math.max(q, fs);
      al = Math.max(q * q * (3 - 2 * q), fs);
      set(0, tilt, "transform", "translate3d(0," + (ty + soy.x).toFixed(1) + "px,0) rotateX(" + (15 * L.tf * (1 - st)).toFixed(2) + "deg) rotateZ(" + (20 * L.tf * (1 - st)).toFixed(2) + "deg)");
      set(1, tilt, "opacity", (0.2 + 0.8 * st).toFixed(3));
      for (r = 0; r < 3; r++) {
        s = L.x0 + (r === 1 ? -1 : 1) * L.S * p + (r === 0 ? sox.x : 0);
        set(2 + r, rows[r], "transform", "translate3d(" + s.toFixed(1) + "px,0,0)");
      }
      /* the header fades before the cards reach half brightness (they do at p = .125) */
      hp = Math.min(1 - clamp(p / 0.1, 0, 1), 1 - fs);
      set(5, head, "opacity", hp.toFixed(3));
      set(6, head, "transform", hp > 0.999 ? "none" : "translate3d(0," + (-20 * (1 - hp)).toFixed(1) + "px,0)");
      if ((hp < 0.05) !== head.classList.contains("is-gone")) { head.classList.toggle("is-gone", hp < 0.05); }
      return mv;
    }
    function set(k, node, prop, v) { if (css[k] !== v) { css[k] = v; node.style[prop] = v; } }

    /* ---- the data points ---- */
    var P = [], PW = 0, PH = 0, dpr = 1, ord = [], placed = false, col = null, spr = {}, cur = null, lastMove = -1e9, autoI = -1, autoT = 0, pool = [];
    function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
    /* colours and font come from the CSS variables */
    function colors() {
      var cs = window.getComputedStyle(el), t = doc.createElement("canvas").getContext("2d");
      function rgb(v) {
        t.fillStyle = "#888";
        t.fillStyle = (v || "").trim() || "#888";
        var c = t.fillStyle, m = /^#(..)(..)(..)$/.exec(c);
        return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : (c.match(/[\d.]+/g) || [136, 136, 136]).slice(0, 3).map(Number);
      }
      col = { mu: rgb(cs.getPropertyValue("--mu")), ac: rgb(cs.getPropertyValue("--ac")), ink: rgb(cs.getPropertyValue("--ac-ink")), mono: cs.getPropertyValue("--mono").trim() || "monospace" };
      spr.mu = sprite(col.mu);
      spr.ac = sprite(col.ac);
    }
    /* soft halo, drawn once and reused for every point */
    function sprite(c) {
      var s = doc.createElement("canvas"), x, g;
      s.width = s.height = 64;
      x = s.getContext("2d");
      g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, rgba(c, 0.5));
      g.addColorStop(0.3, rgba(c, 0.15));
      g.addColorStop(1, rgba(c, 0));
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return s;
    }
    function seed(n) {
      var a, s, ch = P.length !== n;
      while (P.length < n) {
        a = Math.random() * 6.2832;
        s = 3 + Math.random() * 6; /* drift of 3 to 9 px a second */
        P.push({ x: Math.random() * PW, y: Math.random() * PH, vx: Math.cos(a) * s, vy: Math.sin(a) * s, ph: Math.random() * 6.2832, r: 1.1 + Math.random() * 0.9, ox: 0, oy: 0, gx: 0, gy: 0, X: 0, Y: 0, R: 1, lab: 0, tag: "" });
      }
      if (P.length > n) { P.length = n; }
      if (ch) { placed = false; }
      P.forEach(function (p, i) { p.tag = pool.length ? pool[i % pool.length] : ""; });
    }
    /* canvas size. Only the height changed (a phone's address bar): the points stay. The width changed: they keep their place in proportion */
    function size(w, h, phone) {
      var d = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2), i;
      if (!w || !h) { return; }
      if (PW && w !== PW) { for (i = 0; i < P.length; i++) { P[i].x *= w / PW; P[i].y *= h / PH; } }
      PW = w;
      PH = h;
      dpr = d;
      if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      seed(phone ? 40 : 85);
      if (still || placed) { assign(); }
    }
    /* the even grid: slots in rows, each point takes the slot nearest its place in the reading order (rows by height, then left to right) */
    function cols() { return Math.max(2, Math.round(Math.sqrt(P.length * PW / PH))); }
    function assign() {
      var n = P.length, c = cols(), idx = P.map(function (p, i) { return i; }), r;
      idx.sort(function (a, b) { return P[a].y + P[a].oy - P[b].y - P[b].oy; });
      ord = [];
      for (r = 0; r * c < n; r++) { ord = ord.concat(idx.slice(r * c, r * c + c).sort(function (a, b) { return P[a].x + P[a].ox - P[b].x - P[b].ox; })); }
      var rr = Math.ceil(n / c), sx = PW / c, sy = PH * 0.84 / rr;
      ord.forEach(function (pi, s) {
        var row = Math.floor(s / c), inRow = Math.min(c, n - row * c);
        P[pi].gx = (s % c + 0.5 + (c - inRow) / 2) * sx;
        P[pi].gy = PH * 0.08 + (row + 0.5) * sy;
      });
      placed = true;
    }
    function pick() {
      var i, k, p;
      for (k = 0; k < 10; k++) { i = Math.floor(Math.random() * P.length); p = P[i]; if (i !== autoI && p.X > 50 && p.X < PW - 50 && p.Y > 50 && p.Y < PH - 50) { return i; } }
      return Math.floor(Math.random() * P.length);
    }
    function ptsTick(dt, now) {
      var a = still ? 1 : al, fr = 1 - a, n = P.length, k = 1 - Math.exp(-dt * 5), kl = 1 - Math.exp(-dt * 9), mv = false, want = {}, i, p, dx, dy, d, tx, ty, best;
      if (!n || !col) { return false; }
      if (a > 0 && !placed) { assign(); }
      if (a <= 0 && placed && !still) { placed = false; }
      for (i = 0; i < n; i++) {
        p = P[i];
        if (fr > 0.001) {
          p.x += p.vx * dt * fr;
          p.y += p.vy * dt * fr;
          if (p.x < -20) { p.x += PW + 40; } else if (p.x > PW + 20) { p.x -= PW + 40; }
          if (p.y < -20) { p.y += PH + 40; } else if (p.y > PH + 20) { p.y -= PH + 40; }
          mv = true;
        }
        /* a gentle pull toward the cursor within 220 px */
        tx = ty = 0;
        if (cur && fr > 0.001) {
          dx = cur.x - p.x;
          dy = cur.y - p.y;
          d = Math.sqrt(dx * dx + dy * dy);
          if (d < 220) { tx = dx * 0.14 * (1 - d / 220) * fr; ty = dy * 0.14 * (1 - d / 220) * fr; }
        }
        if (Math.abs(tx - p.ox) + Math.abs(ty - p.oy) > 0.05) { p.ox += (tx - p.ox) * k; p.oy += (ty - p.oy) * k; mv = true; } else { p.ox = tx; p.oy = ty; }
        p.X = lerp(p.x + p.ox, p.gx, a);
        p.Y = lerp(p.y + p.oy, p.gy, a);
        p.R = p.r * (1 + (fr > 0.001 ? 0.25 * Math.sin(now / 1000 * 1.4 + p.ph) * fr : 0));
      }
      /* labels: the three points nearest a moving cursor; on touch, or when the cursor is still, one point at a time */
      if (cur && now - lastMove < 2500) {
        best = P.map(function (q, j) { return [(q.X - cur.x) * (q.X - cur.x) + (q.Y - cur.y) * (q.Y - cur.y), j]; }).sort(function (u, v) { return u[0] - v[0]; });
        for (i = 0; i < 3 && i < n; i++) { want[best[i][1]] = 1; }
        autoI = -1;
        mv = true;
      } else if (!still && a < 0.98) {
        if (now >= autoT || autoI < 0 || autoI >= n) { autoI = pick(); autoT = now + 3000; }
        want[autoI] = 1;
        mv = true;
      } else { autoI = -1; }
      for (i = 0; i < n; i++) {
        p = P[i];
        d = want[i] ? 1 : 0;
        if (still || Math.abs(d - p.lab) < 0.01) { p.lab = d; } else { p.lab += (d - p.lab) * kl; mv = true; }
      }
      if (mv || dirty) { draw(a); }
      dirty = false;
      return mv;
    }
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function draw(a) {
      var n = P.length, R = 160, R2 = R * R, B = 5, paths = [[], [], [], [], []], labs = [], spots = [], i, j, p, q, dx, dy, d2, b, k, pa, hr, s, w, h, c, t;
      ctx.clearRect(0, 0, PW, PH);
      /* lines between points closer than 160 px, stronger when closer (batched by strength) */
      for (i = 0; i < n; i++) {
        p = P[i];
        if (p.lab > 0.01) { labs.push(p); }
        for (j = i + 1; j < n; j++) {
          q = P[j];
          dx = p.X - q.X;
          dy = p.Y - q.Y;
          d2 = dx * dx + dy * dy;
          if (d2 < R2) { b = Math.min(B - 1, Math.floor((1 - Math.sqrt(d2) / R) * B)); paths[b].push(p.X, p.Y, q.X, q.Y); }
        }
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = rgba(col.mu, 1);
      for (b = 0; b < B; b++) {
        pa = paths[b];
        if (!pa.length) { continue; }
        ctx.globalAlpha = (b + 1) / B * 0.22 * (1 - 0.35 * a);
        ctx.beginPath();
        for (k = 0; k < pa.length; k += 4) { ctx.moveTo(pa[k], pa[k + 1]); ctx.lineTo(pa[k + 2], pa[k + 3]); }
        ctx.stroke();
      }
      ctx.strokeStyle = rgba(col.ac, 1);
      labs.forEach(function (l) {
        P.forEach(function (o) {
          if (o === l) { return; }
          var ex = l.X - o.X, ey = l.Y - o.Y, dd = ex * ex + ey * ey;
          if (dd < R2) { ctx.globalAlpha = (1 - Math.sqrt(dd) / R) * 0.55 * l.lab; ctx.beginPath(); ctx.moveTo(l.X, l.Y); ctx.lineTo(o.X, o.Y); ctx.stroke(); }
        });
      });
      /* points: soft halo and a small core that pulses slowly */
      for (i = 0; i < n; i++) {
        p = P[i];
        hr = p.R * 7;
        ctx.globalAlpha = 0.6 * (1 - p.lab);
        ctx.drawImage(spr.mu, p.X - hr, p.Y - hr, hr * 2, hr * 2);
      }
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = rgba(col.mu, 1);
      ctx.beginPath();
      for (i = 0; i < n; i++) { p = P[i]; ctx.moveTo(p.X + p.R, p.Y); ctx.arc(p.X, p.Y, p.R, 0, 6.2832); }
      ctx.fill();
      /* labeled points: mint, a corner-mark box and a tag (the project's close-up names) */
      labs.sort(function (u, v) { return v.lab - u.lab; });
      ctx.font = "600 10px " + col.mono;
      ctx.textBaseline = "middle";
      labs.forEach(function (l) {
        hr = l.R * 9;
        ctx.globalAlpha = l.lab;
        ctx.drawImage(spr.ac, l.X - hr, l.Y - hr, hr * 2, hr * 2);
        ctx.fillStyle = rgba(col.ac, 1);
        ctx.beginPath();
        ctx.arc(l.X, l.Y, l.R + 0.8, 0, 6.2832);
        ctx.fill();
        s = 9 + 5 * (1 - l.lab);
        k = 4.5;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(l.X - s, l.Y - s + k); ctx.lineTo(l.X - s, l.Y - s); ctx.lineTo(l.X - s + k, l.Y - s);
        ctx.moveTo(l.X + s - k, l.Y - s); ctx.lineTo(l.X + s, l.Y - s); ctx.lineTo(l.X + s, l.Y - s + k);
        ctx.moveTo(l.X + s, l.Y + s - k); ctx.lineTo(l.X + s, l.Y + s); ctx.lineTo(l.X + s - k, l.Y + s);
        ctx.moveTo(l.X - s + k, l.Y + s); ctx.lineTo(l.X - s, l.Y + s); ctx.lineTo(l.X - s, l.Y + s - k);
        ctx.stroke();
        if (!l.tag) { return; }
        w = Math.ceil(ctx.measureText(l.tag).width) + 12;
        h = 17;
        c = [[l.X - s, l.Y - s - h - 5], [l.X - s, l.Y + s + 5], [l.X + s + 6, l.Y - h / 2], [l.X - s - 6 - w, l.Y - h / 2]];
        t = null;
        c.forEach(function (o) {
          if (t) { return; }
          var inside = o[0] > 4 && o[1] > 4 && o[0] + w < PW - 4 && o[1] + h < PH - 4, free = spots.every(function (z) { return o[0] > z[0] + z[2] + 3 || o[0] + w + 3 < z[0] || o[1] > z[1] + z[3] + 3 || o[1] + h + 3 < z[1]; });
          if (inside && free) { t = o; }
        });
        if (!t) { t = [clamp(c[0][0], 4, PW - w - 4), clamp(c[0][1], 4, PH - h - 4)]; }
        spots.push([t[0], t[1], w, h]);
        ctx.fillStyle = rgba(col.ac, 1);
        rr(t[0], t[1], w, h, 4);
        ctx.fill();
        ctx.fillStyle = rgba(col.ink, 1);
        ctx.fillText(l.tag, t[0] + 6, t[1] + h / 2 + 0.5);
      });
      ctx.globalAlpha = 1;
    }

    /* ---- one loop ---- */
    function wake() { if (!raf && !doc.hidden) { raf = requestAnimationFrame(tick); } }
    function tick(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60, go = false;
      last = now;
      if (qMode) { go = qlTick(dt, now) || go; }
      if (on && el && seen) {
        if (!still) { go = wallTick(dt) || go; }
        if (ctx && !(ql && ql.open)) { go = ptsTick(dt, now) || go; } /* the points rest while the quick look is open */
      }
      if (go) { raf = requestAnimationFrame(tick); } else { last = 0; }
    }

    /* ---- quick look ---- */
    var ql = null, qi = 0, qs = { x: 0, v: 0 }, qMode = 0, qT0 = 0, qOpener = null, qLeave = false, qDown = false;
    function qlBuild() {
      ql = doc.createElement("dialog");
      ql.className = "gal ql";
      ql.setAttribute("aria-labelledby", "qlt");
      ql.setAttribute("aria-describedby", "qls");
      ql.innerHTML = '<div class="gal-in ql-in"><div class="ql-top"><span class="ql-lg"></span><div class="ql-hd"><p class="k gal-k ql-k"></p><h2 class="gal-t ql-t" id="qlt"></h2></div>' +
        '<button class="icon-btn gal-x ql-x" type="button" aria-label="' + esc(WL.close) + '">' + icon(IC.close) + '</button></div>' +
        '<div class="ql-body"><p class="ql-sum" id="qls"></p><div class="ql-fan"></div><div class="ql-res"></div></div>' +
        '<div class="ql-nav"><button class="btn ql-p" type="button"><span aria-hidden="true">←</span>' + esc(WL.prev) + '</button>' +
        '<a class="btn btn--pri ql-go" href="#"><span class="ql-gt">' + esc(WL.open) + '</span><span class="ql-ga" aria-hidden="true">' + icon(IC.arrow) + "</span></a>" +
        '<button class="btn ql-n" type="button">' + esc(WL.next) + '<span aria-hidden="true">→</span></button></div><p class="sr ql-live" aria-live="polite"></p></div>';
      doc.body.appendChild(ql);
      ql.addEventListener("close", qlDone);
      ql.addEventListener("cancel", function (e) { e.preventDefault(); qlClose(); });
      ql.addEventListener("pointerdown", function (e) { qDown = e.target === ql; });
      ql.addEventListener("click", function (e) {
        var t = e.target, ph;
        if (t === ql) { if (qDown) { qlClose(); } return; } /* a click on the backdrop, outside the window */
        if (t.closest(".ql-x")) { qlClose(); return; }
        if (t.closest(".ql-p")) { qlStep(-1); return; }
        if (t.closest(".ql-n")) { qlStep(1); return; }
        if (t.closest(".ql-go")) { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { qLeave = true; saveWy(); } return; }
        ph = t.closest(".ql-ph");
        if (ph) { $$(".ql-ph", ql).forEach(function (o) { o.classList.toggle("on", o === ph && !o.classList.contains("on")); }); }
      });
      ql.addEventListener("keydown", function (e) {
        if (e.key !== "Tab") { return; }
        var f = $$("button, a[href]", ql).filter(function (b) { return b.offsetParent !== null; }), a = f.indexOf(doc.activeElement);
        if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); }
      });
    }
    function qlFill(i) {
      var e = list[i], x = e.x, m = x.metrics || [], rows2 = [[SC.role || "Role", x.role], ["Engagement", x.engagement]].filter(function (r) { return r[1]; });
      qi = i;
      $(".ql-lg", ql).innerHTML = logoTile(x.org, "lg", true);
      $(".ql-k", ql).textContent = [x.type, x.period].filter(Boolean).join(" · ");
      $(".ql-t", ql).textContent = x.title;
      $(".ql-sum", ql).textContent = x.summary || "";
      $(".ql-fan", ql).innerHTML = [vis(x, false)].concat(info[i].shots.map(function (s) { return fit(cropSvg(x, s.crop, (SC.closeup || "") + ": " + s.name)); })).map(function (svg) {
        return '<span class="ql-ph">' + svg + "</span>";
      }).join("");
      $(".ql-res", ql).innerHTML = (m.length ? '<h3 class="k ql-h">' + esc(SC.results || "") + '</h3><div class="mets">' + m.map(function (q) { return "<div><b>" + esc(q.v) + "</b><span>" + esc(q.l) + "</span></div>"; }).join("") + "</div>" : "") +
        (rows2.length ? '<dl class="sc-dl ql-dl">' + rows2.map(function (r) { return '<div><dt class="k">' + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>" : "");
      $(".ql-go", ql).setAttribute("href", "#" + e.f.id + "/" + x.id);
    }
    function qlStep(d) {
      var n = list.length, live = $(".ql-live", ql);
      if (n < 2) { return; }
      qlFill((qi + d + n) % n);
      live.textContent = "";
      setTimeout(function () { live.textContent = fill(SC.live, { n: qi + 1, total: n, title: list[qi].x.title }); }, 30);
      if (reduce) { return; }
      [$(".ql-lg", ql), $(".ql-hd", ql), $(".ql-body", ql)].forEach(function (b, k) {
        if (b.animate) { b.animate([{ opacity: 0, transform: "translateX(" + 16 * d + "px)" }, { opacity: 1, transform: "none" }], { duration: 340, delay: k * 30, easing: "cubic-bezier(.2,.75,.2,1)", fill: "backwards" }); }
      });
    }
    function qlOpen(i, from) {
      if (!ql) { qlBuild(); }
      qOpener = from || null;
      qLeave = false;
      qlFill(i);
      ql.classList.remove("is-out");
      if (!ql.open) { if (ql.showModal) { ql.showModal(); } else { ql.setAttribute("open", ""); } }
      doc.body.classList.add("gal-open");
      ql.scrollTop = 0;
      $(".ql-x", ql).focus();
      if (reduce) { qMode = 0; ql.style.transform = ql.style.opacity = ""; return; }
      /* springs open: from scale .5, rotateX 40deg, 40 px lower and transparent, with 800 px perspective (stiffness 260, damping 15) */
      qs.x = 0;
      qs.v = 0;
      qMode = 1;
      qlTick(0, performance.now());
      wake();
    }
    function qlTick(dt, now) {
      var s, u, e, mv;
      if (!ql || !ql.open) { qMode = 0; return false; }
      if (qMode === 1) {
        mv = spring(qs, 1, 260, 15, dt, 1e-3);
        s = qs.x;
        if (!mv) { qMode = 0; ql.style.transform = ql.style.opacity = ""; return false; }
        ql.style.transform = "perspective(800px) translateY(" + (40 * (1 - s)).toFixed(1) + "px) rotateX(" + (40 * (1 - s)).toFixed(2) + "deg) scale(" + (0.5 + 0.5 * s).toFixed(4) + ")";
        ql.style.opacity = clamp(s, 0, 1).toFixed(3);
        return true;
      }
      if (qMode === 2) { /* closes toward scale .8, rotateX 10deg and transparent */
        u = clamp((now - qT0) / 200, 0, 1);
        e = u * u;
        ql.style.transform = "perspective(800px) rotateX(" + (10 * e).toFixed(2) + "deg) scale(" + (1 - 0.2 * e).toFixed(4) + ")";
        ql.style.opacity = (1 - e).toFixed(3);
        if (u >= 1) { qMode = 0; if (ql.close) { ql.close(); } else { ql.removeAttribute("open"); qlDone(); } return false; }
        return true;
      }
      return false;
    }
    function qlClose(instant) {
      if (!ql || !ql.open || qMode === 2) { return; }
      if (instant || reduce) {
        qMode = 0;
        if (ql.close) { ql.close(); } else { ql.removeAttribute("open"); qlDone(); }
        return;
      }
      qMode = 2;
      qT0 = performance.now();
      ql.classList.add("is-out");
      wake();
    }
    /* after closing (also when the browser closes it on its own): focus goes back to the card, or to the case study it opened */
    function qlDone() {
      var t = null, o = qOpener;
      qMode = 0;
      ql.style.transform = ql.style.opacity = "";
      ql.classList.remove("is-out");
      doc.body.classList.remove("gal-open");
      $(".ql-fan", ql).innerHTML = "";
      if (qLeave) { t = $(".cs-head h2"); } else if (o && o.isConnected) { t = o.tagName === "BUTTON" ? o : el && $('button.wl-card[data-i="' + o.getAttribute("data-i") + '"]', el); }
      qLeave = false;
      qOpener = null;
      if (t) { t.focus({ preventScroll: true }); }
      dirty = true;
      wake();
    }
    /* while the quick look is open, Left and Right change only its project */
    doc.addEventListener("keydown", function (e) {
      if (!ql || !ql.open || qMode === 2 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) { return; }
      e.preventDefault();
      e.stopPropagation();
      qlStep(e.key === "ArrowRight" ? 1 : -1);
    }, true);

    /* Back returns to the wall where the visitor left it: its scroll position is kept in the history entry */
    function saveWy() {
      if (!on) { return; }
      try { history.replaceState(Object.assign({}, history.state, { wy: window.pageYOffset }), ""); } catch (e) {}
    }
    function skip() {
      var wk = $("#wk"), pl = wk && $(".plist", wk);
      if (!wk) { return; }
      jump(wk.getBoundingClientRect().top + window.pageYOffset - navH() - 16);
      if (pl) { pl.setAttribute("tabindex", "-1"); pl.focus({ preventScroll: true }); }
    }
    window.addEventListener("scroll", function () {
      if (!on) { return; }
      wake();
      clearTimeout(wyT);
      wyT = setTimeout(saveWy, 200);
    }, { passive: true });
    doc.addEventListener("click", function (e) { if (on && e.target.closest && e.target.closest("a[href]")) { saveWy(); } }, true);
    window.addEventListener("resize", function () {
      if (!on || rzF) { return; }
      rzF = requestAnimationFrame(function () { rzF = 0; if (on) { layout(); wake(); } });
    });
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden) { dirty = true; wake(); } });

    function mount() {
      el = $("#wall");
      if (!el) { return; }
      on = true;
      seen = true;
      head = $(".wl-head", el);
      cv = $(".wl-cv", el);
      ctx = cv && cv.getContext ? cv.getContext("2d") : null;
      if (!still) { pin = $(".wl-pin", el); tilt = $(".wl-tilt", el); rows = $$(".wl-row", el); }
      pool = [];
      list.forEach(function (e) { (e.x.closeups || []).forEach(function (c) { if (c && c.name) { pool.push(c.name); } }); });
      if (!pool.length) { info.forEach(function (f) { f.shots.forEach(function (s) { pool.push(s.name); }); }); }
      L.reps = 0;
      fCard = null;
      fT = 0;
      sf.x = sf.v = sox.x = sox.v = soy.x = soy.v = 0;
      if (ctx) { colors(); }
      layout();
      sp.x = progress(); /* arriving mid-page (Back, reload): the wall starts where the scroll is, without animating there */
      sp.v = 0;
      if (still) { al = 1; }
      el.addEventListener("click", function (e) {
        var t = e.target, c;
        if (t.closest(".wl-skip")) { e.preventDefault(); skip(); return; }
        c = t.closest(".wl-card");
        if (c) { qlOpen(+c.getAttribute("data-i"), c); }
      });
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch" || !cv) { return; }
        var r = cv.getBoundingClientRect();
        cur = { x: e.clientX - r.left, y: e.clientY - r.top };
        lastMove = performance.now();
        wake();
      }, { passive: true });
      el.addEventListener("pointerleave", function () { cur = null; wake(); });
      /* keyboard focus on a card straightens the wall and brings the card fully into view */
      el.addEventListener("focusin", function (e) {
        var c = e.target.closest && e.target.closest("button.wl-card"), kb = true;
        if (!c || still) { return; }
        try { kb = c.matches(":focus-visible"); } catch (er) {}
        if (!kb) { return; }
        fCard = c;
        fT = 1;
        if (progress() > L.end) { jump(L.top - L.nav + L.end * L.sec); }
        wake();
      });
      el.addEventListener("focusout", function (e) {
        var to = e.relatedTarget;
        if (to && el.contains(to) && to.closest("button.wl-card")) { return; }
        fCard = null;
        fT = 0;
        wake();
      });
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (seen) { dirty = true; wake(); } });
        io.observe(el);
      }
      dirty = true;
      wake();
    }
    function unmount() {
      if (io) { io.disconnect(); io = null; }
      on = false;
      el = pin = tilt = head = cv = ctx = null;
      rows = [];
      cur = null;
      fCard = null;
    }
    /* after the page changed: a quick look that opened a case study closes over it; any other one closes at once */
    function after() { if (ql && ql.open) { qlClose(!qLeave); } }
    return {
      html: html, mount: mount, unmount: unmount, after: after,
      leaving: function () { return !!(ql && ql.open && qLeave); },
      active: function () { return on || !!(ql && ql.open); }
    };
  }

  if (page === "work") {
    var wp = $("#workpage"), wc = cats.filter(function (c) { return c.items.length; }), wall = wallKit(), wKey = "";
    if (!wc.length) { wc = cats; }
    /* w: the wall shows for work.html and for a field link (#annotation), never for a project link (#annotation/dashcam) */
    var state = function () {
      var raw = decodeURIComponent(location.hash.replace("#", "")), h = raw.split("/"), f = wc[0], i = 0, known = !raw;
      wc.forEach(function (c) { if (c.id === h[0]) { f = c; known = true; } });
      f.items.forEach(function (it, k) { if (it.id === h[1]) { i = k; } });
      return { f: f, i: i, w: known && !h[1] && hasWall(f) };
    };
    var show = function (again) {
      var s = state(), f = s.f, n = f.items.length, it = f.items[s.i], list, body, key = s.w ? "wall:" + f.id : f.id + "/" + s.i;
      if (again && s.w && key === wKey) { return; }
      /* leaving the wall: the project list stays where it is on screen, or (from the quick look) the case study is shown straight away */
      var leave = wKey.indexOf("wall:") === 0 && !s.w, wk0 = leave ? $("#wk", wp) : null, r0 = wk0 ? wk0.getBoundingClientRect() : null;
      var anchor = r0 && r0.top < window.innerHeight && r0.bottom > 0 ? r0.top : null, fa = doc.activeElement, fh = leave && fa && wp.contains(fa) ? fa.getAttribute("href") : null;
      doc.title = f.label + " | " + p.name;
      var tabs = wc.length < 2 ? "" : '<nav class="filters" aria-label="Fields">' + wc.map(function (c) {
        return '<a class="fbtn" href="#' + esc(c.id) + '"' + (c === f ? ' aria-current="page"' : "") + ">" + esc(c.label) + (c.items.length ? "" : " · soon") + "</a>";
      }).join("") + "</nav>";
      if (n) {
        var pv = f.items[(s.i + n - 1) % n], nx = f.items[(s.i + 1) % n], m0 = it.metrics && it.metrics[0];
        list = f.items.map(function (x, k) {
          return '<a class="pi' + (k === s.i ? " on" : "") + '" href="#' + esc(f.id) + "/" + esc(x.id) + '"' + (k === s.i ? ' aria-current="true"' : "") + ">" + logoTile(x.org, "sm") + "<span><b>" + esc(x.title) + "</b><small>" + esc(x.org) + " · " + esc(x.period) + "</small></span></a>";
        }).join("");
        body = '<article class="cs"><div class="cs-stage"><div class="cs-frame">' + BB + '<div class="viz">' + V[it.visual](true) + '</div></div><span class="flt f1">' + esc(it.type) + "</span>" +
          (m0 ? '<span class="flt f2"><b>' + esc(m0.v) + "</b> " + esc(m0.l) + "</span>" : "") + '<span class="ill k">Illustrative visual</span></div><div class="cs-body">' +
          '<div class="cs-head">' + logoTile(it.org, "lg") + '<div><p class="k"><span>' + esc(it.period) + "</span>" + (it.badge ? '<span class="now">' + esc(it.badge) + "</span>" : "") + '</p><h2 tabindex="-1">' + esc(it.title) + '</h2><p class="meta">' + esc(it.org) + (it.role ? " · " + esc(it.role) : "") + '</p></div></div><span class="cs-cnt k">' + pad2(s.i + 1) + " / " + pad2(n) + "</span>" +
          (it.metrics ? '<div class="mets">' + it.metrics.map(function (m) { return "<div><b>" + esc(m.v) + "</b><span>" + esc(m.l) + "</span></div>"; }).join("") + "</div>" : "") +
          '<dl class="facts glance">' + [["Role", it.role], ["Engagement", it.engagement], ["Period", it.period], ["Data type", it.type]].filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt class="k">' + r[0] + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>" +
          '<h3 class="cs-h k">The brief</h3><p class="cs-brief">' + esc(it.brief || it.summary) + "</p>" +
          (it.insight ? '<aside class="callout"><span class="k">' + esc(it.insight.title) + "</span><p>" + esc(it.insight.text) + "</p></aside>" : "") +
          '<h3 class="cs-h k">How I worked</h3><ol class="how">' + (it.steps || it.highlights || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>" +
          (it.edges ? '<h3 class="cs-h k">' + esc(it.edges.title) + '</h3><ul class="checks">' + it.edges.list.map(function (t) { return "<li>" + icon(IC.check) + "<span>" + esc(t) + "</span></li>"; }).join("") + "</ul>" : "") +
          '<h3 class="cs-h k">Skills &amp; tools</h3>' + tagsH(it.tags) +
          (n > 1 ? '<nav class="pnav" aria-label="More projects"><a class="pn" href="#' + esc(f.id) + "/" + esc(pv.id) + '"><span class="k">← Previous</span><b>' + esc(pv.title) + '</b></a><a class="pn r" href="#' + esc(f.id) + "/" + esc(nx.id) + '"><span class="k">Next →</span><b>' + esc(nx.title) + "</b></a></nav>" : "") +
          '<div class="pcta"><p><b>Need data work like this?</b><span>Available for remote, contract-based annotation and AI data work.</span></p><a class="btn" href="index.html#contact">Contact me' + ARROW + "</a></div></div></article>";
      } else {
        list = [1, 2, 3].map(function () { return '<span class="pi ghost"></span>'; }).join("");
        body = '<article class="cs soonpane"><h2>Projects coming soon</h2><p>Projects for this field are on the way.</p></article>';
      }
      var backs = '<a class="back" href="index.html#projects"><span aria-hidden="true">←</span> Back to portfolio</a>';
      var rest = tabs + '<div class="wk" id="wk"><div class="plist-wrap"><span class="plist-k k">Projects · ' + pad2(n) + '</span><nav class="plist" aria-label="Projects">' + list + "</nav></div>" + body + '</div><p class="note">' + esc(C.work.note) + "</p>";
      wall.unmount();
      if (s.w) {
        wp.innerHTML = wall.html(f, backs) + '<div class="wrap page wl-next">' + rest + "</div>";
      } else {
        wp.innerHTML = '<div class="wrap page">' + (hasWall(f) ? '<div class="backs">' + backs + '<a class="back" href="#' + esc(f.id) + '">' + icon(IC.grid) + esc(WL.all) + "</a></div>" : backs) +
          pHead("See my work", f.label, f.tagline) + rest + "</div>";
      }
      var on = $(".pi.on", wp), pl = $(".plist", wp), wk = $("#wk", wp), ft;
      if (on && pl && pl.scrollWidth > pl.clientWidth) { pl.scrollLeft = on.offsetLeft - (pl.clientWidth - on.offsetWidth) / 2; }
      if (s.w) {
        /* Back lands where the visitor left the wall; "All projects" and new visits at its top */
        if (again) { jump((history.state && history.state.wy) || 0); }
        wall.mount();
      } else if (leave && wk) {
        if (anchor !== null && !wall.leaving()) { jump(wk.getBoundingClientRect().top + window.pageYOffset - anchor); } else { jump(wk.getBoundingClientRect().top + window.pageYOffset - 96); again = false; }
        if (fh) { ft = $$("a", wp).filter(function (a) { return a.getAttribute("href") === fh; })[0]; if (ft) { ft.focus({ preventScroll: true }); } }
      }
      if (again && !s.w && wk) { window.scrollTo({ top: wk.getBoundingClientRect().top + window.pageYOffset - 96, behavior: reduce ? "auto" : "smooth" }); }
      wall.after();
      wKey = key;
    };
    doc.addEventListener("keydown", function (e) {
      if (wall.active()) { return; } /* the arrow keys change the case study, not while the wall or the quick look is showing */
      var s = state(), n = s.f.items.length, t = e.target;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || n < 2 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) { return; }
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) { return; }
      location.hash = s.f.id + "/" + s.f.items[(s.i + (e.key === "ArrowRight" ? 1 : n - 1)) % n].id;
    });
    /* a hash that names no field (such as #main from "Skip to content") leaves the page as it is */
    window.addEventListener("hashchange", function () {
      var h0 = decodeURIComponent(location.hash.replace("#", "")).split("/")[0];
      if (h0 && !wc.some(function (c) { return c.id === h0; })) { return; }
      show(true);
    });
    show();
  }

  if (page === "education") {
    var Ed = C.education;
    put("pg", '<div class="wrap page">' + pHead("Education", Ed.heading, Ed.tagline) + '<h2 class="sr">Degrees</h2><ol class="tl">' + Ed.degrees.filter(function (d) { return !d.hidden; }).map(function (d) {
      return '<li class="tl-i reveal"><div class="tl-d">' + (d.period ? '<span class="k">' + esc(d.period) + "</span>" : "") + '</div><div class="tl-c"><div class="tl-h">' + crestH(d, true) + "<div><h3>" + esc(d.name) + '</h3><p class="meta">' + esc(d.org) + "</p></div></div>" +
        (d.grade ? '<span class="tag gpa">' + esc(d.grade) + "</span>" : "") + (d.note ? "<p>" + esc(d.note) + "</p>" : "") + "</div></li>";
    }).join("") + '</ol><h2 class="sech">' + accent(Ed.projectsHeading) + '</h2><div class="egrid">' + Ed.projects.map(function (x) {
      return '<article class="card reveal"><p class="k">' + esc(x.period) + " · " + esc(x.org) + "</p><h3>" + esc(x.title) + "</h3><p>" + esc(x.summary) + "</p>" + ptsH(x.highlights) + tagsH(x.tags) + "</article>";
    }).join("") + '</div><h2 class="sech">' + accent(Ed.activitiesHeading) + '</h2><ul class="acts">' + Ed.activities.map(function (a) {
      return '<li class="reveal"><b>' + esc(a.title) + '</b><span class="k">' + esc(a.role) + (a.period ? " · " + esc(a.period) : "") + "</span></li>";
    }).join("") + "</ul></div>");
  }

  if (page === "experience") {
    var X = C.experience;
    var drawX = function (g) {
      var box = $("#xlist");
      var seenOrg = {};
      box.innerHTML = X.items.filter(function (i) { return g === "all" || i.group === g; }).map(function (i) {
        var aid = seenOrg[i.org] ? "" : ' id="x-' + esc(slug(i.org)) + '"';
        seenOrg[i.org] = 1;
        return '<li class="tl-i"' + aid + '><div class="tl-d"><span class="k">' + esc(i.period) + "</span>" + (i.current ? '<span class="now">Current</span>' : "") + '</div><article class="tl-c"><div class="tl-h">' + logoTile(i.org, "md") +
          "<div><h3>" + esc(i.role) + '</h3><p class="meta">' + esc(i.org) + " · " + esc(i.place) + "</p></div></div>" + ptsH(i.points) + tagsH(i.tags) + "</article></li>";
      }).join("");
      swapIn(box);
    };
    put("pg", '<div class="wrap page">' + pHead("Experience", X.heading, X.tagline, X.note ? '<p class="meta pnote">' + esc(X.note) + ' <a href="' + esc(X.noteLink.href) + '">' + esc(X.noteLink.label) + "</a>.</p>" : "") +
      filtersH(X.filters, "Filter roles") + '<h2 class="sr">Roles</h2><ol class="tl" id="xlist"></ol></div>');
    drawX("all");
    bindFilters(drawX);
    /* experience.html#x-<organisation> (from a logo on the home page): scroll to that role and light it up briefly */
    var xTarget = function () {
      var xt = /^#x-[a-z0-9-]+$/.test(location.hash) ? doc.getElementById(location.hash.slice(1)) : null;
      if (!xt) { return; }
      $$(".tl-i.is-target").forEach(function (o) { o.classList.remove("is-target"); });
      void xt.offsetWidth;
      xt.classList.add("is-target");
      setTimeout(function () { xt.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }); }, 80);
    };
    xTarget();
    window.addEventListener("hashchange", xTarget);
  }

  if (page === "skills") {
    var S = C.skills, sf = [{ id: "all", label: "All skills" }].concat(S.groups.map(function (g) { return { id: g.id, label: g.label }; }));
    var drawS = function (g) {
      var box = $("#slist");
      box.className = "sgrid";
      box.innerHTML = S.groups.filter(function (x) { return g === "all" || x.id === g; }).map(function (x) {
        return '<section class="sg"><header><h3>' + esc(x.label) + '</h3><span class="k">' + x.list.length + "</span></header>" + tilesH(x.list, x.icon) + "</section>";
      }).join("");
      swapIn(box);
    };
    put("pg", '<div class="wrap page">' + pHead("Skills", S.heading, S.tagline) + filtersH(sf, "Filter skills") + '<h2 class="sr">Skill groups</h2><div class="sgrid" id="slist"></div></div>');
    drawS("all");
    bindFilters(drawS);
  }

  if (page === "certs") {
    var Ce = C.certs;
    put("pg", '<div class="wrap page">' + pHead("Credentials", Ce.heading, Ce.tagline) + '<h2 class="sr">Certificates</h2><div class="cgrid">' + Ce.items.map(function (c) {
      var sk = c.skills || [];
      return '<article class="cert reveal" id="' + esc(certId(c)) + '"><div class="cert-top">' + issuerMarks(c.issuer) + '<span class="k">Issued ' + esc(c.issued) + (c.length ? " · " + esc(c.length) : "") + "</span></div><h3>" + esc(c.title) + '</h3><p class="meta">' + esc(c.issuer) + "</p>" +
        (c.about ? '<p class="cdesc">' + esc(c.about) + "</p>" : "") + (sk.length ? '<span class="k sk">' + esc(c.skillsLabel || "Skills covered") + "</span>" + tagsH(sk) : "") +
        (c.url ? '<a class="btn" href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">View credential' + NE + "</a>" : "") + "</article>";
    }).join("") + '</div><div class="cta-row"><a class="btn" href="' + esc(C.contact.linkedin) + '" target="_blank" rel="noopener noreferrer">See all on LinkedIn' + NE + "</a></div></div>");
  }

  /* ---------- story page (story.html) ----------
     A scroll-driven 3D story (js/story.js, on the three.js inside js/lanyard.js): a plush robot that knows nothing sits in a dark room
     of unlabeled data, walks through a glowing labeling frame, lights up, passes the projects and an archive, and waves at the end.
     This part builds everything that is text (one section per scene, all of it readable with no 3D at all), the chapter rail and
     the still fallback, and works out the timeline from the sections' positions: g runs from 0 to 6, one unit per scene, measured
     at the middle of the screen. js/story.js draws g; scrolling back gives back every earlier state. Words: story in content.js.
     The stations, archive cards and figures follow work, certs, hero.facts, process and story.labels by themselves. */
  var STIDS = ["hero-scene", "unknown-scene", "portal-scene", "work-scene", "archive-scene", "contact-scene"];
  function robotSvg(mode) { /* the still robot: dim, mint-lit or waving */
    var eye = mode === "dim" ? "var(--tx)" : "var(--ac)", eo = mode === "dim" ? 0.55 : 1, wave = mode === "wave";
    return '<svg viewBox="0 0 240 300" xmlns="http://www.w3.org/2000/svg" focusable="false"><defs><radialGradient id="stfb-' + mode + '"><stop offset="0" stop-color="' + eye + '" stop-opacity=".55"/><stop offset="1" stop-color="' + eye + '" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="120" cy="286" rx="74" ry="9" fill="#000" opacity=".55"/>' +
      '<path d="M60 222q0-62 60-62t60 62q0 52-60 52t-60-52z" fill="#23272e" stroke="rgba(255,255,255,.08)"/>' +
      '<rect x="98" y="206" width="44" height="30" rx="8" fill="#0a0c0f" stroke="rgba(255,255,255,.12)"/>' + (mode === "dim" ? "" : '<path d="M110 221l6 6 12-12" fill="none" stroke="var(--ac)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>') +
      '<rect x="78" y="262" width="30" height="20" rx="10" fill="var(--tx)" opacity=".86"/><rect x="132" y="262" width="30" height="20" rx="10" fill="var(--tx)" opacity=".86"/>' +
      (wave ? '<path d="M176 206q30-14 34-56" stroke="#23272e" stroke-width="20" stroke-linecap="round" fill="none"/><circle cx="211" cy="144" r="12" fill="var(--tx)" opacity=".9"/>' :
        '<path d="M176 208q16 16 14 40" stroke="#23272e" stroke-width="20" stroke-linecap="round" fill="none"/><circle cx="189" cy="252" r="12" fill="var(--tx)" opacity=".9"/>') +
      '<path d="M64 208q-16 16-14 40" stroke="#23272e" stroke-width="20" stroke-linecap="round" fill="none"/><circle cx="51" cy="252" r="12" fill="var(--tx)" opacity=".9"/>' +
      '<path d="M120 52V28" stroke="#3a3f47" stroke-width="5" stroke-linecap="round"/><circle cx="120" cy="24" r="16" fill="url(#stfb-' + mode + ')"/><circle cx="120" cy="24" r="6" fill="' + eye + '" opacity="' + eo + '"/>' +
      '<rect x="44" y="50" width="152" height="120" rx="50" fill="#262a31" stroke="rgba(255,255,255,.08)"/>' +
      '<rect x="62" y="66" width="116" height="86" rx="34" fill="var(--tx)" opacity=".9"/><rect x="68" y="72" width="104" height="74" rx="29" fill="#07080a"/>' +
      '<ellipse cx="120" cy="108" rx="66" ry="40" fill="url(#stfb-' + mode + ')" opacity=".55"/>' +
      '<rect x="88" y="96" width="18" height="24" rx="8" fill="' + eye + '" opacity="' + eo + '"/><rect x="134" y="96" width="18" height="24" rx="8" fill="' + eye + '" opacity="' + eo + '"/></svg>';
  }
  function storyPage() {
    var ST = C.story, host = $("#story"), K = C.contact || {}, steps = (C.process && C.process.steps) || [];
    if (!host) { return; }
    var all = [];
    cats.forEach(function (f) { (f.items || []).forEach(function (x) { all.push({ f: f, x: x, type: (x.data || [])[0] || "" }); }); });
    var N = all.length, ch = ST.chapters || [], H0 = ST.hero || {}, U = ST.unknown || {}, Pt = ST.portal || {}, Wk = ST.work || {}, Ar = ST.archive || {}, Ct = ST.contact || {};
    var lens = [140, 160, 220, 60 * Math.max(N, 1) + 40, 170, 110];
    function sec(i, cls, inner, extra) {
      return '<section class="st-sc ' + cls + '" id="' + STIDS[i] + '" style="--len:' + lens[i] + 'vh" aria-labelledby="st-t' + i + '"><div class="st-pin"><div class="st-txt">' + inner + "</div></div>" + (extra || "") + "</section>";
    }
    var rail = '<nav class="st-rail" aria-label="Chapters"><ol>' + STIDS.map(function (id, i) {
      return '<li><a href="#' + id + '"' + (i ? "" : ' aria-current="true"') + '><span class="st-dot" aria-hidden="true"></span><span class="st-rl k"><b>' + pad2(i + 1) + '</b><span class="st-of"> / ' + pad2(STIDS.length) + " ·</span> " + esc(ch[i] || "") + "</span></a></li>";
    }).join("") + "</ol></nav>";
    var btns = [];
    if (K.email) { btns.push('<a class="btn btn--pri" href="mailto:' + esc(K.email) + '">' + esc(Ct.email || "Email me") + ARROW + "</a>"); }
    btns.push('<a class="btn" href="work.html">' + esc(Ct.work || "See my work") + "</a>");
    if (K.linkedin) { btns.push('<a class="btn" href="' + esc(K.linkedin) + '" target="_blank" rel="noopener noreferrer">' + esc(Ct.linkedin || "LinkedIn") + NE + "</a>"); }
    host.innerHTML = '<div class="st" id="st"><p class="sr">' + esc(ST.describe || "") + '</p>' +
      '<div class="st-load" role="status"><span class="logo-m" aria-hidden="true">' + esc(p.short.charAt(0)) + BB + '</span><span class="k">' + esc(ST.loading || "") + '</span><i class="st-load-l" aria-hidden="true"></i></div>' +
      '<div class="st-fb" aria-hidden="true"><i class="st-fb-haze"></i><i class="st-fb-portal"></i>' + ["dim", "lit", "wave"].map(function (m) { return '<div class="st-fb-bot" data-pose="' + m + '">' + robotSvg(m) + "</div>"; }).join("") + "</div>" +
      '<a class="st-skip" href="#' + STIDS[5] + '">' + esc(ST.skip || "") + ' <span aria-hidden="true">↓</span></a>' + rail +
      sec(0, "st-hero", '<p class="k st-kick">' + esc(H0.kicker || "") + '</p><h1 class="st-h1" id="st-t0">' + accent(H0.heading || "") + '</h1><p class="st-lead">' + esc(H0.text || "") + '</p><span class="st-scroll k" aria-hidden="true">' + esc(ST.scroll || "") + "<i></i></span>", '<div class="st-anchor" aria-hidden="true"></div>') +
      sec(1, "st-unknown", '<h2 class="st-stmt" id="st-t1"><span>' + esc(U.statement || "") + '</span></h2><p class="st-lead">' + esc(U.text || "") + "</p>") +
      sec(2, "st-portal", '<p class="k st-kick">' + esc(Pt.kicker || "") + '</p><h2 class="st-h2" id="st-t2">' + accent(Pt.heading || "") + '</h2><p class="st-lead">' + esc(Pt.text || "") + '</p><ol class="st-steps">' +
        steps.map(function (s, n) { return '<li><span class="st-pip" aria-hidden="true">' + icon(IC.check) + '</span><span class="k">' + pad2(n + 1) + "</span>" + esc(s.title) + "</li>"; }).join("") + "</ol>") +
      sec(3, "st-work", '<p class="k st-kick">' + esc(Wk.kicker || "") + '</p><h2 class="st-h2" id="st-t3">' + accent(Wk.heading || "") + '</h2><ol class="st-pjs">' + all.map(function (e, j) {
        var x = e.x, m = (x.metrics || [])[0];
        return '<li class="st-pj' + (j ? "" : " is-on") + '" data-i="' + j + '" style="--c:' + (e.type ? flColour(e.type) : "var(--ac)") + '"><div class="st-pj-top"><span class="k st-pj-n"><b>' + pad2(j + 1) + "</b> / " + pad2(N) + "</span>" + logoTile(x.org, "md", true) + "</div>" +
          "<h3>" + esc(x.title) + '</h3><p class="k st-pj-p">' + esc(x.period || "") + "</p>" + (m ? '<p class="st-pj-m"><b>' + esc(m.v) + "</b><span>" + esc(m.l) + "</span></p>" : "") +
          '<a class="btn" href="work.html#' + esc(e.f.id) + "/" + esc(x.id) + '">' + esc(Wk.open || "View details") + ARROW + "</a></li>";
      }).join("") + "</ol>") +
      sec(4, "st-archive", '<p class="k st-kick">' + esc(Ar.kicker || "") + '</p><h2 class="st-h2" id="st-t4">' + accent(Ar.heading || "") + '</h2><p class="st-lead">' + esc(Ar.text || "") + '</p><ul class="st-arch">' +
        all.map(function (e, j) { return '<li><a href="work.html#' + esc(e.f.id) + "/" + esc(e.x.id) + '" data-i="' + j + '" style="--c:' + (e.type ? flColour(e.type) : "var(--ac)") + '"><span class="st-ad" aria-hidden="true"></span>' + esc(e.x.title) + "</a></li>"; }).join("") +
        ((C.certs && C.certs.items && C.certs.items.length) ? '<li><a href="certifications.html" data-c="1"><span class="st-ad" aria-hidden="true"></span>' + esc(Ar.certs || "Certifications") + "</a></li>" : "") + "</ul>") +
      sec(5, "st-contact", '<h2 class="st-h2" id="st-t5">' + accent(K.heading || "") + '</h2><p class="st-lead">' + esc(K.intro || "") + '</p><div class="st-btns">' + btns.join("") + "</div>") +
      '<p class="wrap st-note k">' + esc(ST.note || "") + "</p></div>";

    var st = $("#st"), secs = $$(".st-sc", st), txts = secs.map(function (s) { return $(".st-txt", s); }), links = $$(".st-rail a", st), pjs = $$(".st-pj", st), pips = $$(".st-steps li", st);
    var noteEl = $(".st-note", st), fbBots = $$(".st-fb-bot", st), geo = [], navh = 68, vh = 1, raf = 0, g = 0, curI = -1, curP = -1, curN = -1, api = null, fb = false, loaded = false;
    function clamp01(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }
    function sm(t) { t = clamp01(t); return t * t * (3 - 2 * t); }
    /* the shared timeline: js/story.js uses the same three functions, so the text and the 3D always agree */
    function wkEnt() { return 0.4 / (0.6 * Math.max(N, 1) + 0.4); }
    function wkT(q) { var e = wkEnt(); return clamp01((q - e) / (1 - e)) * N; }                /* the work scene: 0 to N along the stations */
    function wkJ(q) { return Math.max(0, Math.min(N - 1, Math.floor(wkT(q)))); }              /* the project being shown */
    function cross(q) { return clamp01((q - 0.56) / 0.26); }                                  /* the portal scene: 0 at the threshold, 1 through it */
    function measureS() {
      navh = parseFloat(window.getComputedStyle(root).getPropertyValue("--nav-h")) || 68;
      vh = window.innerHeight || 1;
      var y = window.pageYOffset;
      geo = secs.map(function (s) { var r = s.getBoundingClientRect(); return { t: r.top + y, l: r.height || 1 }; });
      fitStmt();
    }
    function timeline(y) {
      var s = y + vh / 2, i;
      if (!geo.length || s < geo[0].t) { return 0; }
      for (i = 0; i < geo.length; i++) { if (s < geo[i].t + geo[i].l) { return i + clamp01((s - geo[i].t) / geo[i].l); } }
      return geo.length;
    }
    /* "Unlabeled": as wide as the screen allows */
    var stmt = $(".st-stmt span", st);
    function fitStmt() {
      if (!stmt) { return; }
      var box = stmt.parentNode.clientWidth;
      /* measured small, so the word never spills past the page while it is measured (a phone would zoom the page out) */
      stmt.style.fontSize = "20px";
      var w = stmt.offsetWidth || 1, s = Math.max(32, Math.min(box / w * 20, vh * 0.34));
      stmt.style.fontSize = s.toFixed(1) + "px";
      if (stmt.offsetWidth > box && box > 0) { stmt.style.fontSize = Math.max(24, s * box / stmt.offsetWidth * 0.99).toFixed(1) + "px"; }
    }
    function update() {
      raf = 0;
      var y = window.pageYOffset, i, pinH = vh - navh;
      g = timeline(y);
      secs.forEach(function (s, n) {
        var G = geo[n];
        if (!G) { return; }
        var a = n === 0 ? 1 : sm(((y + navh - G.t) / vh + 0.45) / 0.4), b = n === secs.length - 1 ? 1 : 1 - sm(((y + navh - (G.t + G.l - pinH)) / vh + 0.1) / 0.35);
        var o = Math.min(a, b), t = txts[n];
        t.style.opacity = o.toFixed(3);
        t.style.transform = reduce ? "" : "translate3d(0," + ((1 - a) * 36 - (1 - b) * 36).toFixed(1) + "px,0)";
        t.classList.toggle("is-off", o < 0.03);
      });
      i = Math.min(5, Math.floor(g));
      if (i !== curI) {
        curI = i;
        links.forEach(function (a, n) { if (n === i) { a.setAttribute("aria-current", "true"); } else { a.removeAttribute("aria-current"); } });
      }
      var j = wkJ(i === 3 ? g - 3 : i < 3 ? 0 : 1);
      if (j !== curP) { curP = j; pjs.forEach(function (li, n) { li.classList.toggle("is-on", n === j); }); }
      var lit = i < 2 ? 0 : i > 2 ? pips.length : Math.floor(cross(g - 2) * pips.length + 1e-6);
      if (lit !== curN) { curN = lit; pips.forEach(function (li, n) { li.classList.toggle("is-on", n < lit); }); }
      st.classList.toggle("is-end", noteEl.getBoundingClientRect().top < vh - 8); /* the footer is in view: the rail and the skip pill step aside */
      if (fb) { /* the still robot: dim before the frame, lit after it, waving at the end */
        var pose = g < 2.6 ? 0 : g < 5.05 ? 1 : 2;
        fbBots.forEach(function (b, n) { b.classList.toggle("is-on", n === pose); });
        st.style.setProperty("--fbp", (sm((g - 1.9) / 0.3) * (1 - sm((g - 3.2) / 0.4))).toFixed(3));
      }
    }
    function queue() { if (!raf) { raf = requestAnimationFrame(update); } }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", function () { measureS(); queue(); });
    if ("ResizeObserver" in window) { new ResizeObserver(function () { measureS(); queue(); }).observe(st); }
    measureS();
    update();
    if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(function () { measureS(); queue(); }); }

    /* pointing at or focusing a project or an archive link lights its station or cards in 3D */
    function hl(e, on) {
      var li = e.target.closest && e.target.closest(".st-pj"), a = e.target.closest && e.target.closest(".st-arch a");
      if (!api || !api.highlight) { return; }
      if (li) { api.highlight(on ? "station" : null, +li.getAttribute("data-i")); }
      if (a) { api.highlight(on ? (a.hasAttribute("data-c") ? "certs" : "cards") : null, +a.getAttribute("data-i") || 0); }
    }
    st.addEventListener("pointerover", function (e) { hl(e, true); });
    st.addEventListener("pointerout", function (e) { hl(e, false); });
    st.addEventListener("focusout", function (e) { hl(e, false); });
    st.addEventListener("focusin", function (e) {
      var li = e.target.closest && e.target.closest(".st-pj");
      if (li && (curI !== 3 || +li.getAttribute("data-i") !== curP) && geo[3]) { /* a project out of sight: bring its station into view */
        var q = wkEnt() + (+li.getAttribute("data-i") + 0.55) / N * (1 - wkEnt());
        window.scrollTo({ top: Math.max(0, geo[3].t + q * geo[3].l - vh / 2), behavior: "instant" });
        update();
      }
      hl(e, true);
    });

    /* the 3D: loaded with the same loader and check as the ID card; anything else shows the still robot */
    function done() {
      if (loaded) { return; }
      loaded = true;
      var l = $(".st-load", st);
      if (l) { l.classList.add("is-done"); setTimeout(function () { if (l.parentNode) { l.parentNode.removeChild(l); } }, 700); }
    }
    function fallback() {
      if (fb) { return; }
      fb = true;
      if (api && api.destroy) { try { api.destroy(); } catch (e) {} }
      api = null;
      st.classList.add("is-fb");
      done();
      update();
    }
    var types = [];
    ["video", "audio", "text", "image"].forEach(function (id) {
      var it = ((C.focus && C.focus.items) || []).filter(function (f) { return f.icon === id; })[0];
      if (it) { types.push({ id: id, name: it.title, n: all.filter(function (e) { return (e.x.data || []).indexOf(id) >= 0; }).length }); }
    });
    var ctx = {
      projects: all, info: all.map(scInfo), vis: vis, cropSvg: cropSvg, IC: IC, DTI: DTI, types: types,
      facts: ((C.hero && C.hero.facts) || []).map(function (f) { return { v: f.value === "projects" ? String(N) : f.value, l: f.label }; }),
      /* the archive shows the same top certificates as the home page (certs.home.count) */
      certs: ((C.certs && C.certs.items) || []).slice(0, ((C.certs && C.certs.home) || {}).count || 4).map(function (c) { return c.title; }), certLabel: Ar.certs || "Certifications",
      steps: steps.map(function (s) { return s.title; }), labels: ST.labels || {}, fonts: siteFonts(), reduce: reduce,
      g: function () { return g; }, wkT: wkT, wkJ: wkJ, cross: cross,
      ready: done, fail: fallback
    };
    if (!lanyardOK(true)) { fallback(); return; }
    var timer = setTimeout(fallback, 20000);
    Promise.all([window.SanjidLanyard ? 0 : need("js/lanyard.js"), window.SanjidStory ? 0 : need("js/story.js")]).then(function () {
      if (!window.SanjidLanyard || !window.SanjidStory) { throw new Error("story files missing"); }
      return fontsReady(["400 64px " + ctx.fonts.serif, "500 24px " + ctx.fonts.mono, "700 64px " + ctx.fonts.sans]);
    }).then(function () {
      if (fb) { return; }
      api = window.SanjidStory.mount(st, ctx);
      if (!api) { throw new Error("story could not start"); }
      clearTimeout(timer);
    }).catch(function () { clearTimeout(timer); fallback(); });
  }
  if (page === "story" && C.story) { storyPage(); }

  /* ---------- footer ---------- */
  /* ---------- footer: the brand and a button, two columns of links (sections of the home page, the pages), the social links ---------- */
  var FT = C.footer || {}, yr = Math.max(FT.year || 0, new Date().getFullYear());
  var pages = [];
  C.nav.forEach(function (n) { if (n.more) { pages = pages.concat(n.more); } else if (!n.cta) { pages.push(n); } });
  function colH(label, list, home) {
    return '<nav class="foot-col" aria-label="' + esc(label) + '"><h2 class="k">' + esc(label) + "</h2><ul>" + list.map(function (l) {
      return '<li><a href="' + esc((home && l.href.charAt(0) === "#" ? base : "") + l.href) + '">' + esc(l.label) + "</a></li>";
    }).join("") + "</ul></nav>";
  }
  $("#footer").innerHTML = '<div class="wrap"><div class="foot-in"><div class="foot-brand"><a class="logo" href="' + base + '#hero">' + logoInner + "</a>" +
    (p.tagline ? '<p class="foot-tag">' + esc(p.tagline) + "</p>" : "") + ((p.roles || []).length ? '<p class="foot-roles k">' + p.roles.map(esc).join("<i aria-hidden=\"true\"> · </i>") + "</p>" : "") +
    (FT.cta ? '<a class="btn btn--pri" href="' + base + '#contact">' + esc(FT.cta) + ARROW + "</a>" : "") + "</div>" +
    (FT.explore ? colH(FT.exploreLabel || "Explore", FT.explore, true) : "") + colH(FT.pagesLabel || "Pages", pages) + "</div>" +
    '<div class="foot-bot"><p class="meta">© ' + yr + " " + esc(p.name) + " · " + esc(p.location) + "</p>" + socialsH("foot-soc") +
    '<button class="btn totop" type="button">Back to top <span aria-hidden="true">↑</span></button></div></div>';
  $(".totop").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); $("#logo").focus({ preventScroll: true }); });

  /* ---------- theme: light or dark. The page's head sets it before anything is drawn (from a saved choice, else the device's
     setting); the button switches it and saves the choice, and until a visitor chooses, the site follows the device. The story page
     is always dark. The switch cross-fades (a view transition) where the browser can, with no movement. ---------- */
  var THEME_BG = { dark: "#07080a", light: "#f3f1ea" }, themeMeta = $('meta[name="theme-color"]');
  function themeNow() { return root.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    if (themeMeta) { themeMeta.setAttribute("content", THEME_BG[t]); }
    if (themeBtn) {
      var to = t === "light" ? "dark" : "light", L = C.theme || {};
      themeBtn.setAttribute("aria-label", to === "dark" ? L.toDark || "Switch to dark theme" : L.toLight || "Switch to light theme");
      themeBtn.title = themeBtn.getAttribute("aria-label");
    }
  }
  function switchTheme(t) {
    if (!reduce && doc.startViewTransition) { root.classList.add("theme-x"); var vt = doc.startViewTransition(function () { applyTheme(t); }); vt.finished.then(function () { root.classList.remove("theme-x"); }, function () { root.classList.remove("theme-x"); }); }
    else if (!reduce) { root.classList.add("theme-fade"); applyTheme(t); setTimeout(function () { root.classList.remove("theme-fade"); }, 400); } /* colours ease instead */
    else { applyTheme(t); }
  }
  if (page === "story") {
    applyTheme("dark");
  } else {
    applyTheme(themeNow());
    themeBtn.addEventListener("click", function () {
      var t = themeNow() === "light" ? "dark" : "light";
      try { localStorage.setItem("theme", t); } catch (e) {}
      switchTheme(t);
    });
    var sysLight = window.matchMedia("(prefers-color-scheme: light)");
    var follow = function () { var saved = null; try { saved = localStorage.getItem("theme"); } catch (e) {} if (saved !== "light" && saved !== "dark") { switchTheme(sysLight.matches ? "light" : "dark"); } };
    if (sysLight.addEventListener) { sysLight.addEventListener("change", follow); } else if (sysLight.addListener) { sysLight.addListener(follow); }
  }

  /* ---------- mobile menu: a sheet that grows from the menu button over a dimmed page; tapping the dimmed page closes it ---------- */
  var bg = $("#burger"), menu = $("#menu"), scrim = doc.createElement("div");
  scrim.className = "scrim";
  scrim.setAttribute("aria-hidden", "true");
  doc.body.appendChild(scrim);
  function setMenu(o) {
    menu.classList.toggle("open", o);
    scrim.classList.toggle("on", o);
    doc.body.classList.toggle("menu-open", o);
    bg.setAttribute("aria-expanded", o);
    bg.setAttribute("aria-label", o ? "Close menu" : "Open menu");
  }
  bg.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
  scrim.addEventListener("click", function () { setMenu(false); });
  menu.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) { setMenu(false); } });
  window.addEventListener("resize", function () { if (window.innerWidth > 980 && menu.classList.contains("open")) { setMenu(false); } });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); bg.focus(); } });

  /* ---------- light that follows the cursor across project, education and certificate cards ---------- */
  if (window.matchMedia("(hover: hover)").matches) {
    doc.addEventListener("pointermove", function (e) {
      var el = e.target.closest && e.target.closest(".pj,.card,.cert,.ed,.cr,.xp-c");
      if (!el) { return; }
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  }

  /* ---------- nav state, reveal-on-scroll, deep links ---------- */
  var navEl = $("#nav");
  function onScroll() { navEl.classList.toggle("scrolled", window.pageYOffset > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  /* reveal-on-scroll and deep links need every section: on home they wait for the later building steps */
  function settle() {
  $$(".reveal").forEach(function (el) {
    var sib = [].filter.call(el.parentNode.children, function (c) { return c.classList.contains("reveal"); }), i = sib.indexOf(el);
    if (i > 0) { el.style.setProperty("--d", (Math.min(i, 5) * 0.07).toFixed(2) + "s"); }
  });
  function reveal(el) { el.classList.add("in"); $$(".stat-v,.cnt", el).forEach(countUp); }
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { reveal(x.target); io.unobserve(x.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    $$(".reveal").forEach(function (e) { io.observe(e); });
  } else {
    $$(".reveal").forEach(reveal);
  }
  if (location.hash.length > 1 && page !== "work") {
    var target = doc.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) { requestAnimationFrame(function () { target.scrollIntoView(); }); }
  }
  }
  if (location.hash) { window.addEventListener("load", function () { setTimeout(function () { root.style.scrollBehavior = ""; }, 400); }); }

  /* home: one task per building step, the first after the hero has been painted (or after 100 ms if no frame comes, as in a
     background tab); then the reveals and deep links; then js/motion.js is told that the sections are there */
  if (later.length) {
    var li = 0, going = false;
    var stepLater = function () {
      later[li++]();
      if (li < later.length) { setTimeout(stepLater, 0); return; }
      settle();
      var M = window.SanjidMotion = window.SanjidMotion || {};
      M.built = true;
      if (M.start) { M.start(); }
    };
    var goLater = function () { if (!going) { going = true; setTimeout(stepLater, 0); } };
    requestAnimationFrame(goLater);
    setTimeout(goLater, 100);
  } else {
    settle();
  }
})();
