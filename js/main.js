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
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>',
    menu: '<path d="M4 8h16M4 16h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    seal: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/>'
  };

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
  function logoTile(name, size) {
    var o = (C.orgs || {})[name];
    if (!o) { return ""; }
    var cls = "lg lg--" + (size || "md") + (o.wide ? " lg--wide" : "");
    if (o.logo) { return '<span class="' + cls + '"><img src="' + esc(o.logo) + '" alt="" loading="lazy" decoding="async"></span>'; }
    return '<span class="' + cls + ' lg--mono" aria-hidden="true">' + esc(o.mono || name.charAt(0)) + "</span>";
  }
  /* "01 · Results" -> numbered label; the label is dropped when it repeats the heading */
  function kicker(eb, heading) {
    if (!eb) { return ""; }
    var m = /^(\d+)\s*·\s*(.+)$/.exec(eb);
    if (!m) { return '<p class="shead-k k">' + esc(eb) + "</p>"; }
    var same = heading && m[2].toLowerCase() === String(heading).toLowerCase();
    return '<p class="shead-k k"><b>' + esc(m[1]) + "</b>" + (same ? "" : '<span class="sr"> · </span><span>' + esc(m[2]) + "</span>") + "</p>";
  }
  function secHead(eb, h, sub) {
    return '<header class="shead reveal">' + kicker(eb, h) + "<div><h2>" + accent(h) + "</h2>" +(sub ? '<p class="sub">' + esc(sub) + "</p>" : "") + "</div></header>";
  }
  function photoH(sz, eager, decor) {
    var ph = p.photo;
    if (!ph) { return ""; }
    var b = ph.base, ws = ph.sizes, big = ws[ws.length - 1];
    function ss(ext) { return ws.map(function (w) { return b + "-" + w + "." + ext + " " + w + "w"; }).join(", "); }
    return '<picture><source type="image/webp" srcset="' + ss("webp") + '" sizes="' + sz + '"><img src="' + b + "-" + big + '.jpg" srcset="' + ss("jpg") + '" sizes="' + sz + '" width="' + big + '" height="' + big + '" alt="' + (decor ? "" : esc(ph.alt)) + '" style="object-position:' + esc(ph.position || "50% 20%") + '" ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async"></picture>';
  }
  function portraitH(sz, opts) {
    opts = opts || {};
    var h = photoH(sz, opts.eager, opts.decor);
    return h ? '<figure class="portrait' + (opts.cls ? " " + opts.cls : "") + '"><div class="ph">' + h + "</div>" + BB + (opts.label ? '<span class="bb-lbl" aria-hidden="true">' + esc(opts.label) + "</span>" : "") + "</figure>" : "";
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
      return '<a class="nl' + cc + '" href="' + esc(n.href) + '">' + esc(n.label) + "</a>";
    }).join("");
    $$("#menu > *").forEach(function (c, i) { c.style.setProperty("--i", i); });
  }
  $("#logo").innerHTML = logoInner;
  $("#logo").setAttribute("href", base + "#hero");
  $("#theme").innerHTML = icon(IC.sun, "i-sun") + icon(IC.moon, "i-moon");
  $("#burger").innerHTML = icon(IC.menu, "i-menu") + icon(IC.close, "i-close");
  buildMenu();

  /* ---------- home ---------- */
  function workspaceH() {
    var cards = C.hero.cards;
    return '<div class="ws-wrap"><div class="ws" id="ws">' + BB + '<div class="ws-top"><div class="ws-tabs" role="tablist" aria-label="' + esc(C.hero.caption) + '">' + cards.map(function (c, n) {
      return '<button class="ws-tab" type="button" role="tab" id="wst' + n + '" aria-controls="wsp' + n + '" aria-selected="' + (n === 0) + '" tabindex="' + (n ? -1 : 0) + '">' + esc(c.label) + "</button>";
    }).join("") + '</div><span class="ws-cnt k" aria-hidden="true">01 / ' + pad2(cards.length) + '</span></div><div class="ws-view">' + cards.map(function (c, n) {
      return '<div class="ws-panel viz" role="tabpanel" id="wsp' + n + '" aria-labelledby="wst' + n + '"' + (n ? " hidden" : "") + ">" + V[c.visual](true) + "</div>";
    }).join("") + '</div></div><span class="ws-cap k">' + esc(C.hero.caption) + "</span></div>";
  }
  function workspace() {
    var ws = $("#ws");
    if (!ws) { return; }
    var tabs = $$(".ws-tab", ws), panels = $$(".ws-panel", ws), cnt = $(".ws-cnt", ws);
    var i = 0, DUR = 5200, timer = null, left = DUR, t0 = 0, stopped = reduce, paused = false, seen = true;
    function next() { show(i + 1); }
    function run() {
      clearTimeout(timer);
      if (stopped || paused || !seen) { return; }
      t0 = Date.now(); timer = setTimeout(next, left);
    }
    function show(k, focus) {
      i = (k + tabs.length) % tabs.length;
      tabs.forEach(function (t, n) { t.setAttribute("aria-selected", n === i); t.tabIndex = n === i ? 0 : -1; });
      panels.forEach(function (pn, n) { pn.hidden = n !== i; });
      if (cnt) { cnt.textContent = pad2(i + 1) + " / " + pad2(tabs.length); }
      if (focus) { tabs[i].focus(); }
      ws.classList.remove("playing"); void ws.offsetWidth;
      if (!stopped) { ws.classList.add("playing"); }
      left = DUR; run();
    }
    function pause() { if (paused || stopped) { return; } paused = true; clearTimeout(timer); left -= Date.now() - t0; ws.classList.add("paused"); }
    function resume() { if (!paused) { return; } paused = false; ws.classList.remove("paused"); run(); }
    ws.style.setProperty("--dur", DUR + "ms");
    tabs.forEach(function (t, n) { t.addEventListener("click", function () { stopped = true; show(n); }); });
    ws.querySelector(".ws-tabs").addEventListener("keydown", function (e) {
      var k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (k === undefined) { return; }
      e.preventDefault(); stopped = true; show(k, true);
    });
    ws.addEventListener("pointerenter", pause); ws.addEventListener("pointerleave", resume);
    ws.addEventListener("focusin", pause); ws.addEventListener("focusout", resume);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (seen) { run(); } else { clearTimeout(timer); } }).observe(ws);
    }
    show(0);
  }
  function clientsH() {
    var c = C.clients;
    if (!c) { return ""; }
    return wrap('<div class="clients reveal"><span class="k">' + esc(c.heading) + '</span><ul class="logos">' + c.items.map(function (x) {
      var o = org(x), mark = o.logo ? '<img src="' + esc(o.logo) + '" alt="" loading="lazy" decoding="async">' : '<span class="mono-mark">' + esc(o.mono || x.charAt(0)) + "</span>";
      return '<li><span class="cl-logo' + (o.wide ? " wide" : "") + '" aria-hidden="true">' + mark + '</span><span class="k">' + esc(orgShort(x)) + "</span></li>";
    }).join("") + "</ul></div>");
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

  /* "What I annotate" bento: card borders light up near the cursor (neighbouring cards too), a spotlight follows it
     inside the card (the shared --mx/--my effect), and a click sends a ring of light across the grid.
     Light needs a mouse; taps still send the ring; reduced motion turns the ring off. */
  function bento() {
    var b = $(".bento"), sec = $("#focus");
    if (!b || !sec) { return; }
    var cards = $$(".focus > li", b), fx = $(".bento-fx", b), R = 260, px = 0, py = 0, raf = 0;
    function paint() {
      raf = 0;
      cards.forEach(function (c) {
        var r = c.getBoundingClientRect(), dx = Math.max(r.left - px, 0, px - r.right), dy = Math.max(r.top - py, 0, py - r.bottom);
        c.style.setProperty("--mx", (px - r.left).toFixed(1) + "px");
        c.style.setProperty("--my", (py - r.top).toFixed(1) + "px");
        c.style.setProperty("--o", Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / R).toFixed(3));
      });
    }
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      sec.addEventListener("pointermove", function (e) { px = e.clientX; py = e.clientY; if (!raf) { raf = requestAnimationFrame(paint); } }, { passive: true });
      sec.addEventListener("pointerleave", function () { cancelAnimationFrame(raf); raf = 0; cards.forEach(function (c) { c.style.setProperty("--o", "0"); }); });
    }
    if (reduce || !fx) { return; }
    b.addEventListener("click", function (e) {
      var r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w = r.width, h = r.height;
      var d = 2 * Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y));
      var ring = doc.createElement("i");
      ring.style.cssText = "left:" + x.toFixed(1) + "px;top:" + y.toFixed(1) + "px;--d:" + Math.round(d) + "px";
      fx.appendChild(ring);
      setTimeout(function () { if (ring.parentNode) { ring.parentNode.removeChild(ring); } }, 1600);
    });
  }

  /* About: the 3D ID card on a lanyard. js/lanyard.js and the card photo load only when About is close to the screen,
     the card drops in when the section is visible, and the framed portrait stays for reduced motion, data saver, no WebGL or any error. */
  function lanyard() {
    var st = $("#ly"), LY = p.lanyard;
    if (!st || !LY) { return; }
    function glOK() {
      try {
        var c = doc.createElement("canvas"), gl = c.getContext("webgl2") || c.getContext("webgl"), lose = gl && gl.getExtension("WEBGL_lose_context");
        if (lose) { lose.loseContext(); }
        return !!gl;
      } catch (e) { return false; }
    }
    var cn = navigator.connection;
    if (reduce || (cn && cn.saveData) || !("IntersectionObserver" in window) || !("ResizeObserver" in window) || !window.Promise || !glOK()) { return; }
    var box = $(".ly-3d", st), btn = $(".ly-flip", st), ctl = null, loading = null, dead = false;
    st.classList.add("ly--on"); /* keeps room for the hint and button, so nothing moves when the card appears */
    var cs = window.getComputedStyle(root), F = { serif: cs.getPropertyValue("--serif").trim(), sans: cs.getPropertyValue("--sans").trim(), mono: cs.getPropertyValue("--mono").trim() };
    function script(src) {
      return new Promise(function (ok, no) { var s = doc.createElement("script"); s.src = src; s.async = true; s.onload = ok; s.onerror = no; doc.head.appendChild(s); });
    }
    function load() {
      return loading || (loading = Promise.all([window.SanjidLanyard ? 0 : script("js/lanyard.js"), window.LANYARD_PHOTO ? 0 : script("assets/lanyard-photo.js")]));
    }
    function fonts() {
      if (!doc.fonts || !doc.fonts.load) { return Promise.resolve(); }
      var all = Promise.all([doc.fonts.load("400 88px " + F.serif), doc.fonts.load("500 38px " + F.sans), doc.fonts.load("600 56px " + F.sans), doc.fonts.load("500 40px " + F.mono)]).then(function () { return doc.fonts.ready; });
      return Promise.race([all, new Promise(function (ok) { setTimeout(ok, 3000); })]).catch(function () {});
    }
    function photo() {
      return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = window.LANYARD_PHOTO; });
    }
    function fallback() {
      dead = true;
      if (ctl) { var c = ctl; ctl = null; try { c.destroy(); } catch (e) {} }
      st.classList.remove("is-3d", "ly--on");
      box.removeAttribute("role");
      box.removeAttribute("aria-label");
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
        ctl = window.SanjidLanyard.mount(box, Object.assign({}, S, { frontImage: art.front, backImage: art.back, strapImage: art.strap }), {
          onReady: function () {
            if (dead) { return; }
            box.setAttribute("role", "img");
            box.setAttribute("aria-label", LY.alt);
            st.classList.add("is-3d");
          },
          onFlip: function (back) { btn.setAttribute("aria-pressed", back ? "true" : "false"); },
          onError: fallback
        });
        if (!ctl) { fallback(); }
      }).catch(fallback);
    }
    btn.addEventListener("click", function () { if (ctl) { ctl.flip(); } });
    var near = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { near.disconnect(); load().catch(function () {}); }
    }, { rootMargin: "600px 0px" });
    var seen = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { seen.disconnect(); go(); }
    }, { threshold: 0.3 });
    near.observe(st);
    seen.observe(st);
  }

  if (page === "home") {
    var roleCols = ["var(--ac)", "var(--l2)", "var(--l3)", "var(--l4)"];
    var heroPhoto = p.heroPhoto && p.photo;
    var mainCtas = C.ctas.filter(function (c) { return c.primary || c.accent; });
    var linkCtas = C.ctas.filter(function (c) { return !(c.primary || c.accent); });
    put("hero", '<div class="wrap hero"><div class="hero-main"><p class="hero-k k">' + esc(p.location) + '</p><h1 class="hero-name">' + esc(p.name) + "</h1>" +
      '<ul class="roles" aria-label="Roles">' + p.roles.map(function (r, n) { return '<li class="tag" style="--c:' + roleCols[n % roleCols.length] + '"><i aria-hidden="true"></i>' + esc(r) + "</li>"; }).join("") + "</ul>" +
      '<p class="hero-tag">' + esc(p.tagline) + '</p><nav aria-label="Explore"><div class="hero-cta">' + mainCtas.map(function (c) {
        return '<a class="btn' + (c.primary ? " btn--pri" : "") + '" href="' + esc(c.href) + '">' + esc(c.label) + (c.primary ? ARROW : "") + "</a>";
      }).join("") + '</div><div class="hero-links">' + linkCtas.map(function (c) {
        return '<a href="' + esc(c.href) + '">' + esc(c.label) + '<span aria-hidden="true">→</span></a>';
      }).join("") + '</div></nav></div><div class="hero-aside' + (heroPhoto ? " has-photo" : "") + '">' +
      (heroPhoto ? portraitH("(min-width:1100px) 340px, 64vw", { eager: true, label: p.short }) : "") + workspaceH() + "</div></div>" + clientsH());
    workspace();

    var allP = [];
    cats.forEach(function (f) { f.items.forEach(function (x) { allP.push({ f: f, x: x }); }); });
    put("impact", wrap(secHead(C.impact.eyebrow, C.impact.heading) + '<ul class="stats reveal">' + C.impact.items.map(function (s, n) {
      return '<li class="stat"><span class="k">' + pad2(n + 1) + '</span><b class="stat-v" data-v="' + esc(s.value) + '">' + esc(s.value) + "</b>" +
        '<span class="stat-bar" aria-hidden="true">' + (s.pct ? '<i style="--p:' + Number(s.pct) + '%"></i>' : "") + '</span><span class="stat-l">' + esc(s.label) + "</span></li>";
    }).join("") + "</ul>"), "sec");

    put("work", wrap(secHead(C.work.eyebrow, C.work.heading, C.work.intro) + '<div class="pgrid">' + allP.map(function (e) {
      var x = e.x;
      return '<div class="reveal"><a class="pc" href="work.html#' + esc(e.f.id) + "/" + esc(x.id) + '"><div class="pc-viz viz">' + V[x.visual](false) + BB + '</div><div class="pc-body"><div class="pc-main"><p class="pc-k k"><span>' + esc(x.type) + "</span>" + (x.badge ? '<span class="now">' + esc(x.badge) + "</span>" : "") +
        "</p><h3>" + esc(x.title) + "</h3>" + (x.summary ? '<p class="pc-sum">' + esc(x.summary) + "</p>" : "") +
        '</div><div class="pc-foot"><span class="pc-org">' + logoTile(x.org, "sm") + "<span><b>" + esc(x.org) + "</b><small>" + esc(x.period) + '</small></span></span><span class="pc-go"><span class="sr">View project</span>' + icon(IC.arrow) + "</span></div></div></a></div>";
    }).join("") + '</div><p class="note">' + esc(C.work.note) + "</p>"), "sec");

    var A = C.about, LY = p.photo && p.lanyard && p.lanyard.enabled ? p.lanyard : null;
    var aboutTxt = '<div class="about-txt reveal"><p class="lead">' + esc(A.lead) + "</p>" + A.paragraphs.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") +
      (A.facts ? '<dl class="facts">' + A.facts.map(function (f) { return '<div><dt class="k">' + esc(f.k) + "</dt><dd>" + esc(f.v) + "</dd></div>"; }).join("") + "</dl>" : "") +
      '<span class="k">' + esc(A.topLabel) + "</span>" + tagsH(A.top, "tags--lg") + "</div>";
    if (LY) {
      /* heading, card, text: the card takes the left column on desktop; the framed portrait shows until the 3D card is ready */
      put("about", wrap('<div class="about about--ly">' + secHead(A.eyebrow, A.heading) +
        '<div class="ly reveal" id="ly"><div class="ly-view">' + portraitH("(min-width:900px) 380px, 300px", { label: p.short }) +
        '<div class="ly-3d"></div></div><div class="ly-ui"><span class="ly-hint k">' + esc(LY.hint) + '</span><button class="btn ly-flip" type="button" aria-pressed="false">' + esc(LY.flipLabel) + "</button></div></div>" +
        aboutTxt + "</div>"), "sec");
    } else {
      put("about", wrap(secHead(A.eyebrow, A.heading) + '<div class="about' + (p.photo ? "" : " about--solo") + '">' +
        (p.photo ? '<div class="reveal">' + portraitH("(min-width:960px) 380px, 80vw", { label: p.short }) + "</div>" : "") + aboutTxt + "</div>"), "sec");
    }
  }

  if (page === "home") {
    var F = C.focus, P = C.process, E = C.explore, T = C.tools, K = C.contact;
    /* bento grid; the large card's outline icon (.fi-bg) is decoration only */
    put("focus", wrap(secHead(F.eyebrow, F.heading) + '<div class="bento"><ul class="focus">' + F.items.map(function (i) {
      var ic = icon(IC[i.icon] || IC.qa);
      return '<li class="reveal"><span class="fi">' + ic + '</span><span class="fi-bg" aria-hidden="true">' + ic + "</span><h3>" + esc(i.title) + "</h3><p>" + esc(i.text) + "</p></li>";
    }).join("") + '</ul><span class="bento-fx" aria-hidden="true"></span></div>'), "sec");
    bento();
    lanyard();
    put("process", wrap(secHead(P.eyebrow, P.heading) + '<ol class="steps reveal">' + P.steps.map(function (s, n) {
      return '<li class="step"><span class="k">' + pad2(n + 1) + "</span><h3>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></li>";
    }).join("") + "</ol>"), "sec");
    put("path", wrap(secHead(E.eyebrow, E.heading, E.intro) + '<ul class="index">' + E.items.map(function (e) {
      return '<li class="reveal"><a class="ix" href="' + esc(e.href) + '"><span class="ix-n k">' + esc(e.n) + '</span><div class="ix-b"><h3>' + esc(e.title) + '</h3><p class="ix-d">' + esc(e.text) + '</p><span class="ix-a" aria-hidden="true">' + icon(IC.arrow) + "</span></div></a></li>";
    }).join("") + "</ul>"), "sec");
    put("tools", wrap(secHead(T.eyebrow, T.heading) + '<div class="tools">' + T.groups.map(function (g) {
      return '<div class="tg reveal"><h3 class="k">' + esc(g.name) + "</h3><ul>" + g.list.map(function (t) { return "<li>" + fmtItem(t) + "</li>"; }).join("") + "</ul></div>";
    }).join("") + "</div>"), "sec");

    var btns = [];
    if (K.email) { btns.push('<a class="btn btn--pri" href="mailto:' + esc(K.email) + '">Email me' + ARROW + "</a>"); }
    if (K.linkedin) { btns.push('<a class="btn" href="' + esc(K.linkedin) + '" target="_blank" rel="noopener noreferrer">LinkedIn' + NE + "</a>"); }
    if (K.github) { btns.push('<a class="btn" href="' + esc(K.github) + '" target="_blank" rel="noopener noreferrer">GitHub' + NE + "</a>"); }
    var gmt = /GMT\s*([+-]\d{1,2})(?::?(\d{2}))?/.exec(K.note || "");
    put("contact", wrap('<div class="contact reveal' + (p.photo ? " has-photo" : "") + '"><div>' + kicker(K.eyebrow || "Contact", K.heading) + "<h2>" + accent(K.heading) + '</h2><p class="sub">' + esc(K.intro) + "</p>" +
      (K.email ? '<button class="mail" type="button" data-mail="' + esc(K.email) + '" aria-label="Copy email address ' + esc(K.email) + '"><span class="mail-a">' + esc(K.email) + '</span><span class="mail-b">Copy</span></button><span class="sr" id="copied" aria-live="polite"></span>' : "") +
      '<div class="ct-btns">' + btns.join("") + "</div>" +
      (K.note ? '<p class="ct-note"><span class="k">' + esc(K.note) + "</span>" + (gmt ? '<span class="k" id="lt"></span>' : "") + "</p>" : "") +
      "</div>" + (p.photo ? portraitH("270px", { decor: true, cls: "ct-ph" }) : "") + "</div>"), "sec");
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

  if (page === "work") {
    var wp = $("#workpage"), wc = cats.filter(function (c) { return c.items.length; });
    if (!wc.length) { wc = cats; }
    var state = function () {
      var h = decodeURIComponent(location.hash.replace("#", "")).split("/"), f = wc[0], i = 0;
      wc.forEach(function (c) { if (c.id === h[0]) { f = c; } });
      f.items.forEach(function (it, k) { if (it.id === h[1]) { i = k; } });
      return { f: f, i: i };
    };
    var show = function (again) {
      var s = state(), f = s.f, n = f.items.length, it = f.items[s.i], list, body;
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
          '<div class="cs-head">' + logoTile(it.org, "lg") + '<div><p class="k"><span>' + esc(it.period) + "</span>" + (it.badge ? '<span class="now">' + esc(it.badge) + "</span>" : "") + "</p><h2>" + esc(it.title) + '</h2><p class="meta">' + esc(it.org) + (it.role ? " · " + esc(it.role) : "") + '</p></div></div><span class="cs-cnt k">' + pad2(s.i + 1) + " / " + pad2(n) + "</span>" +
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
      wp.innerHTML = '<div class="wrap page"><a class="back" href="index.html#work"><span aria-hidden="true">←</span> Back to portfolio</a>' + pHead("See my work", f.label, f.tagline) + tabs +
        '<div class="wk"><div class="plist-wrap"><span class="plist-k k">Projects · ' + pad2(n) + '</span><nav class="plist" aria-label="Projects">' + list + "</nav></div>" + body + '</div><p class="note">' + esc(C.work.note) + "</p></div>";
      var on = $(".pi.on", wp), pl = $(".plist", wp);
      if (on && pl && pl.scrollWidth > pl.clientWidth) { pl.scrollLeft = on.offsetLeft - (pl.clientWidth - on.offsetWidth) / 2; }
      if (again) { var wk = $(".wk", wp); if (wk) { window.scrollTo({ top: wk.getBoundingClientRect().top + window.pageYOffset - 96, behavior: reduce ? "auto" : "smooth" }); } }
    };
    doc.addEventListener("keydown", function (e) {
      var s = state(), n = s.f.items.length, t = e.target;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || n < 2 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) { return; }
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) { return; }
      location.hash = s.f.id + "/" + s.f.items[(s.i + (e.key === "ArrowRight" ? 1 : n - 1)) % n].id;
    });
    window.addEventListener("hashchange", function () { show(true); });
    show();
  }

  if (page === "education") {
    var Ed = C.education;
    put("pg", '<div class="wrap page">' + pHead("Education", Ed.heading, Ed.tagline) + '<h2 class="sr">Degrees</h2><ol class="tl">' + Ed.degrees.map(function (d) {
      return '<li class="tl-i reveal"><div class="tl-d">' + (d.period ? '<span class="k">' + esc(d.period) + "</span>" : "") + '</div><div class="tl-c"><div class="tl-h"><div><h3>' + esc(d.name) + '</h3><p class="meta">' + esc(d.org) + "</p></div></div>" +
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
      box.innerHTML = X.items.filter(function (i) { return g === "all" || i.group === g; }).map(function (i) {
        return '<li class="tl-i"><div class="tl-d"><span class="k">' + esc(i.period) + "</span>" + (i.current ? '<span class="now">Current</span>' : "") + '</div><article class="tl-c"><div class="tl-h">' + logoTile(i.org, "md") +
          "<div><h3>" + esc(i.role) + '</h3><p class="meta">' + esc(i.org) + " · " + esc(i.place) + "</p></div></div>" + ptsH(i.points) + tagsH(i.tags) + "</article></li>";
      }).join("");
      swapIn(box);
    };
    put("pg", '<div class="wrap page">' + pHead("Experience", X.heading, X.tagline, X.note ? '<p class="meta pnote">' + esc(X.note) + ' <a href="' + esc(X.noteLink.href) + '">' + esc(X.noteLink.label) + "</a>.</p>" : "") +
      filtersH(X.filters, "Filter roles") + '<h2 class="sr">Roles</h2><ol class="tl" id="xlist"></ol></div>');
    drawX("all");
    bindFilters(drawX);
  }

  if (page === "skills") {
    var S = C.skills, sf = [{ id: "all", label: "All skills" }].concat(S.groups.map(function (g) { return { id: g.id, label: g.label }; }));
    var drawS = function (g) {
      var box = $("#slist");
      box.className = "sgrid";
      box.innerHTML = S.groups.filter(function (x) { return g === "all" || x.id === g; }).map(function (x) {
        return '<section class="sg"><header><h3>' + esc(x.label) + '</h3><span class="k">' + x.list.length + "</span></header>" + tagsH(x.list, "tags--lg") + "</section>";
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
      return '<article class="cert reveal"><div class="cert-top"><span class="seal">' + icon(IC.seal) + '</span><span class="k">Issued ' + esc(c.issued) + "</span></div><h3>" + esc(c.title) + '</h3><p class="meta">' + esc(c.issuer) + "</p>" +
        (c.about ? '<p class="cdesc">' + esc(c.about) + "</p>" : "") + (c.skills.length ? '<span class="k sk">Skills covered</span>' + tagsH(c.skills) : "") +
        (c.url ? '<a class="btn" href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">View credential' + NE + "</a>" : "") + "</article>";
    }).join("") + '</div><div class="cta-row"><a class="btn" href="' + esc(C.contact.linkedin) + '" target="_blank" rel="noopener noreferrer">See all on LinkedIn' + NE + "</a></div></div>");
  }

  /* ---------- footer ---------- */
  var yr = Math.max((C.footer && C.footer.year) || 0, new Date().getFullYear());
  $("#footer").innerHTML = '<div class="wrap foot-in"><div><a class="logo" href="' + base + '#hero">' + logoInner + '</a><p class="meta">© ' + yr + " " + esc(p.name) + " · " + esc(p.location) + '</p></div><button class="btn totop" type="button">Back to top <span aria-hidden="true">↑</span></button></div>';
  $(".totop").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); $("#logo").focus({ preventScroll: true }); });

  /* ---------- theme ---------- */
  var tb = $("#theme"), tcm = $('meta[name="theme-color"]');
  function setTheme(t) {
    root.setAttribute("data-theme", t);
    tb.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
    if (tcm) { tcm.setAttribute("content", t === "dark" ? "#07080a" : "#f3f1ea"); }
    try { localStorage.setItem("theme", t); } catch (e) {}
  }
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  setTheme(saved === "light" ? "light" : "dark");
  tb.addEventListener("click", function () { setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark"); });

  /* ---------- mobile menu ---------- */
  var bg = $("#burger"), menu = $("#menu");
  function setMenu(o) {
    menu.classList.toggle("open", o);
    doc.body.classList.toggle("menu-open", o);
    bg.setAttribute("aria-expanded", o);
    bg.setAttribute("aria-label", o ? "Close menu" : "Open menu");
  }
  bg.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) { setMenu(false); } });
  window.addEventListener("resize", function () { if (window.innerWidth > 980 && menu.classList.contains("open")) { setMenu(false); } });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); bg.focus(); } });

  /* ---------- light that follows the cursor across project, education and certificate cards ---------- */
  if (window.matchMedia("(hover: hover)").matches) {
    doc.addEventListener("pointermove", function (e) {
      var el = e.target.closest && e.target.closest(".pc,.card,.cert");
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
  $$(".reveal").forEach(function (el) {
    var sib = [].filter.call(el.parentNode.children, function (c) { return c.classList.contains("reveal"); }), i = sib.indexOf(el);
    if (i > 0) { el.style.setProperty("--d", (Math.min(i, 5) * 0.07).toFixed(2) + "s"); }
  });
  function reveal(el) { el.classList.add("in"); $$(".stat-v", el).forEach(countUp); }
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
  if (location.hash) { window.addEventListener("load", function () { setTimeout(function () { root.style.scrollBehavior = ""; }, 400); }); }
})();
