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
    seal: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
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
  /* named: the logo carries the organisation's name for screen readers (where no visible text names it) */
  function logoTile(name, size, named) {
    var o = (C.orgs || {})[name];
    if (!o) { return named ? '<span class="sr">' + esc(name) + "</span>" : ""; }
    var cls = "lg lg--" + (size || "md") + (o.wide ? " lg--wide" : "");
    if (o.logo) { return '<span class="' + cls + '"><img src="' + esc(o.logo) + '" alt="' + (named ? esc(o.alt || name) : "") + '" loading="lazy" decoding="async"></span>'; }
    return '<span class="' + cls + ' lg--mono"' + (named ? ' role="img" aria-label="' + esc(name) + '"' : ' aria-hidden="true"') + ">" + esc(o.mono || name.charAt(0)) + "</span>";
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
  /* ---------- home hero: an annotation canvas ----------
     Text on the left, the portrait card on the right, a slim toolbar (Select, Box, Highlight, Zoom, accent colour, Reset) and a status bar.
     The grid lights up near the cursor. Nothing a visitor draws is saved or sent anywhere. */
  var HX = C.hero || {};
  var TI = {
    select: '<path d="M6 3.5l12 6.8-5.4 1.6-2.5 5.4z"/>',
    box: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><path d="M9 9h6v6H9z" stroke-dasharray="2 2"/>',
    highlight: '<path d="M14.5 4.5l5 5L11 18H6v-5z"/><path d="M4 21h9"/>',
    zoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8M10.5 7.5v6M7.5 10.5h6"/>',
    accent: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor" stroke="none"/>',
    reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4v4h4"/>',
    tools: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
  };
  function heroH() {
    var tools = HX.tools || [], AC = HX.accents || [], roles = p.roles || [], nProj = 0, t0 = tools[0] || {};
    cats.forEach(function (f) { nProj += f.items.length; });
    var mainCtas = C.ctas.filter(function (c) { return c.primary || c.accent; });
    var linkCtas = C.ctas.filter(function (c) { return !(c.primary || c.accent); });
    var bar = '<div class="hx-tb" id="hxtb" role="toolbar" aria-label="' + esc(HX.toolbar) + '" aria-orientation="vertical">' + tools.map(function (t, n) {
      var a = ' class="hx-t" type="button" data-t="' + esc(t.id) + '" aria-label="' + esc(t.label) + '" data-tip="' + esc(t.label + (t.key ? " (" + t.key + ")" : "")) + '" tabindex="' + (n ? "-1" : "0") + '"' + (t.key ? ' aria-keyshortcuts="' + esc(t.key) + '"' : "");
      if (t.id === "accent") {
        return '<div class="hx-acw"><button' + a + ' aria-haspopup="true" aria-expanded="false">' + icon(TI.accent) + '</button><div class="hx-sw" role="radiogroup" aria-label="' + esc(t.label) + '" hidden>' + AC.map(function (c, k) {
          return '<button type="button" role="radio" aria-checked="' + (k === 0) + '" aria-label="' + esc(c.name) + '" data-a="' + k + '" tabindex="' + (k ? "-1" : "0") + '" style="--sd:' + esc(c.dark) + ";--sl:" + esc(c.light) + '"><i></i></button>';
        }).join("") + "</div></div>";
      }
      return '<button' + a + (t.id === "reset" ? "" : ' aria-pressed="' + (t.id === "select") + '"') + ">" + icon(TI[t.id] || TI.select) + "</button>";
    }).join("") + "</div>";
    var main = '<div class="hx-main"><p class="hero-k k">' + esc(p.location) + '</p><h1 class="hero-name">' + esc(p.name) + "</h1>" +
      (roles.length ? '<p class="hx-role"><span class="sr">' + esc(roles.join(", ")) + '</span><span class="hx-type" aria-hidden="true">' + esc(reduce ? roles.join(" · ") : roles[0]) + "</span></p>" : "") +
      '<p class="hero-tag">' + esc(p.tagline) + '</p><nav aria-label="Explore"><div class="hero-cta">' + mainCtas.map(function (c) {
        return '<a class="btn' + (c.primary ? " btn--pri" : "") + '" href="' + esc(c.href) + '">' + esc(c.label) + (c.primary ? ARROW : "") + "</a>";
      }).join("") + '</div><div class="hero-links">' + linkCtas.map(function (c) {
        return '<a href="' + esc(c.href) + '">' + esc(c.label) + '<span aria-hidden="true">→</span></a>';
      }).join("") + "</div></nav></div>";
    var fig = '<div class="hx-fig">' + (p.photo ? '<div class="hx-float"><div class="hx-card"><div class="hx-frame"><div class="hx-ph">' + photoH("(min-width:1000px) 420px, 84vw", true) +
      '</div><span class="hx-glare" aria-hidden="true"></span></div><span class="hx-hi" aria-hidden="true">' + esc(HX.hello) + "</span></div></div>" : "") +
      '<ul class="hx-facts">' + (HX.facts || []).map(function (f) {
        var v = f.value === "projects" ? String(nProj) : String(f.value);
        return '<li><b data-v="' + esc(v) + '">' + esc(v) + "</b><span>" + esc(f.label) + "</span></li>";
      }).join("") + "</ul></div>";
    return '<div class="hx" id="hx" data-tool="select"><canvas class="hx-cells" aria-hidden="true"></canvas><div class="hx-shell">' +
      '<div class="hx-top"><p class="hx-status"><span class="hx-dot" aria-hidden="true"></span><b class="hx-st-t">' + esc(t0.label || "") + '</b><span class="hx-st-m">' + esc(t0.hint || "") + "</span></p>" +
      '<button class="btn hx-tgl" type="button" aria-expanded="false" aria-controls="hxtb">' + icon(TI.tools) + esc(HX.toolsButton) + "</button></div>" + bar +
      '<div class="hx-view"><div class="hx-stage">' + main + fig + '<div class="hx-ov" aria-hidden="true"><canvas class="hx-ink"></canvas></div></div></div></div>' +
      '<button class="btn btn--pri hx-done" type="button" hidden>' + esc(HX.done) + "</button></div>";
  }
  function heroCanvas() {
    var hx = $("#hx");
    if (!hx) { return; }
    var sec = $("#hero"), stage = $(".hx-stage", hx), view = $(".hx-view", hx), ov = $(".hx-ov", hx), ink = $(".hx-ink", hx), cells = $(".hx-cells", hx),
      name = $(".hero-name", hx), flt = $(".hx-float", hx), card = $(".hx-card", hx), frame = $(".hx-frame", hx),
      stT = $(".hx-st-t", hx), stM = $(".hx-st-m", hx), tb = $(".hx-tb", hx), tgl = $(".hx-tgl", hx), done = $(".hx-done", hx),
      sw = $(".hx-sw", hx), accBtn = $('[data-t="accent"]', hx), tbtns = $$(".hx-t", hx), AC = HX.accents || [];
    var T = {};
    (HX.tools || []).forEach(function (t) { T[t.id] = t; });
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches, MAX = 8;
    var tool = "select", boxes = [], pick = null, drag = null, zoom = null, sel = null, inside = false, seen = true, msgT = 0, zoomT = 0, acc = 0;

    /* status bar: the active tool, then a hint or a live measurement */
    function status(t, m) { stT.textContent = t || ""; stM.textContent = m || ""; }
    function idle() { clearTimeout(msgT); if (T[tool]) { status(T[tool].label, zoom ? HX.zoomed : T[tool].hint); } }
    function flash(t, m) { status(t, m); clearTimeout(msgT); msgT = setTimeout(idle, 2600); }
    function sz(w, h) { return Math.round(w) + " × " + Math.round(h) + " px"; }

    /* geometry in the stage's own (unzoomed) pixels; offsets ignore the float and tilt transforms */
    function zs() { return zoom ? zoom.s : 1; }
    function local(e) { var r = stage.getBoundingClientRect(), s = zs(); return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; }
    function offRect(el) {
      var x = 0, y = 0, e = el;
      while (e && e !== stage) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
    }
    function W() { return stage.offsetWidth || 1; }
    function Hh() { return stage.offsetHeight || 1; }
    function pos(el, r) { var st = el.style; st.left = r.x.toFixed(1) + "px"; st.top = r.y.toFixed(1) + "px"; st.width = r.w.toFixed(1) + "px"; st.height = r.h.toFixed(1) + "px"; }
    function norm(a, b) {
      var x = Math.max(0, Math.min(a.x, b.x)), y = Math.max(0, Math.min(a.y, b.y));
      return { x: x, y: y, w: Math.min(W(), Math.max(a.x, b.x)) - x, h: Math.min(Hh(), Math.max(a.y, b.y)) - y };
    }

    /* boxes: user boxes are stored as fractions of the stage, the self-drawn one follows the portrait */
    function boxEl(draft) {
      var d = doc.createElement("div");
      d.className = "hx-box" + (draft ? " is-draft" : "");
      d.innerHTML = '<svg><rect class="hx-ants" x="0" y="0" width="100%" height="100%" rx="3"/></svg><span class="hx-tag"></span>';
      ov.appendChild(d);
      return d;
    }
    function rectOf(b) {
      if (b.anchor) { var r = offRect(flt), m = 10; return { x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m }; }
      return { x: b.fx * W(), y: b.fy * Hh(), w: b.fw * W(), h: b.fh * Hh() };
    }
    function place() { boxes.forEach(function (b) { pos(b.el, rectOf(b)); }); }
    function drop(b) { if (b.el.parentNode) { b.el.parentNode.removeChild(b.el); } boxes = boxes.filter(function (o) { return o !== b; }); }
    function addAuto(animate) {
      if (!flt) { return; }
      var b = { anchor: true, el: boxEl(false), label: HX.autoBox };
      boxes.unshift(b);
      pos(b.el, rectOf(b));
      $(".hx-tag", b.el).textContent = HX.autoBox || "";
      if (animate && !reduce) {
        b.el.classList.add("is-drawing");
        $("svg", b.el).insertAdjacentHTML("beforeend", '<rect class="hx-draw" x="0" y="0" width="100%" height="100%" rx="3" pathLength="100"/>');
        setTimeout(function () {
          b.el.classList.remove("is-drawing");
          var d = $(".hx-draw", b.el);
          if (d) { d.parentNode.removeChild(d); }
          if (tool === "select" && !drag) { status(T.select && T.select.label, HX.tryIt); clearTimeout(msgT); }
        }, 1900);
      } else if (animate) { status(T.select && T.select.label, HX.tryIt); }
    }

    /* label picker under a new box; a box left without a label is removed */
    function closePick(keep) {
      if (!pick) { return; }
      var pk = pick;
      pick = null;
      if (pk.el.parentNode) { pk.el.parentNode.removeChild(pk.el); }
      if (!keep && !pk.box.label) { drop(pk.box); }
    }
    function openPick(b) {
      closePick();
      var el = doc.createElement("div"), r = rectOf(b);
      el.className = "hx-pick";
      el.setAttribute("role", "group");
      el.setAttribute("aria-label", HX.labelPrompt || "");
      el.innerHTML = (HX.labels || []).map(function (l) { return '<button type="button">' + esc(l) + "</button>"; }).join("");
      stage.appendChild(el);
      var pw = el.offsetWidth, ph = el.offsetHeight, top = r.y + r.h + 8;
      if (top + ph > Hh()) { top = Math.max(0, r.y - ph - 30); }
      el.style.left = Math.max(0, Math.min(W() - pw, r.x)).toFixed(1) + "px";
      el.style.top = top.toFixed(1) + "px";
      pick = { el: el, box: b };
      el.addEventListener("click", function (e) {
        var btn = e.target.closest("button");
        if (!btn) { return; }
        b.label = btn.textContent;
        $(".hx-tag", b.el).textContent = b.label;
        b.el.classList.remove("is-draft");
        closePick(true);
        flash(T.box.label, b.label + " · " + sz(rectOf(b).w, rectOf(b).h));
      });
      var f = $("button", el);
      if (f) { f.focus({ preventScroll: true }); }
      status(T.box && T.box.label, HX.labelPrompt);
    }

    /* select: hovering the name snaps a selection frame around it with its live size */
    function showSel() {
      if (tool !== "select" || drag) { return; }
      var r = offRect(name);
      if (!sel) {
        sel = doc.createElement("div");
        sel.className = "hx-sel";
        sel.innerHTML = '<i></i><i></i><i></i><i></i><span class="hx-tag">' + esc(HX.nameTag) + '</span><span class="hx-sz"></span>';
        ov.appendChild(sel);
      }
      pos(sel, r);
      $(".hx-sz", sel).textContent = sz(r.w, r.h);
      status(HX.nameTag, sz(r.w, r.h));
    }
    function hideSel() { if (sel) { sel.parentNode.removeChild(sel); sel = null; idle(); } }

    /* highlight: glowing strokes on a canvas that fade by themselves in about 2 seconds */
    var ictx = ink.getContext && ink.getContext("2d"), strokes = [], iraf = 0, dpr = 1, LIFE = 2000;
    function sizeInk() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      ink.width = Math.round(W() * dpr);
      ink.height = Math.round(Hh() * dpr);
    }
    function accent() { return window.getComputedStyle(hx).getPropertyValue("--ac").trim() || "#818cf8"; }
    function drawInk() {
      iraf = 0;
      if (!ictx) { return; }
      var now = performance.now(), c = accent();
      ictx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ictx.clearRect(0, 0, W(), Hh());
      ictx.lineCap = "round";
      ictx.lineJoin = "round";
      ictx.strokeStyle = c;
      ictx.shadowColor = c;
      strokes = strokes.filter(function (s) { return s.live || now - s.pts[s.pts.length - 1].t < LIFE; });
      strokes.forEach(function (s) {
        for (var i = 1; i < s.pts.length; i++) {
          var a = s.pts[i - 1], b = s.pts[i], k = 1 - (now - b.t) / LIFE;
          if (k <= 0) { continue; }
          ictx.globalAlpha = Math.min(1, k * 1.4) * 0.85;
          ictx.lineWidth = 12;
          ictx.shadowBlur = 16;
          ictx.beginPath(); ictx.moveTo(a.x, a.y); ictx.lineTo(b.x, b.y); ictx.stroke();
        }
      });
      if (strokes.length) { iraf = requestAnimationFrame(drawInk); } else { ictx.clearRect(0, 0, W(), Hh()); }
    }
    function kickInk() { if (!iraf) { iraf = requestAnimationFrame(drawInk); } }

    /* zoom: the stage scales into the dragged area, up to 3x; the toolbar, status bar and menu stay as they are */
    function zoomTo(r) {
      var w = W(), h = Hh(), s = Math.min(3, w / Math.max(r.w, 1), h / Math.max(r.h, 1));
      if (s < 1.1) { return; }
      var tx = Math.min(0, Math.max(w - s * w, w / 2 - s * (r.x + r.w / 2))), ty = Math.min(0, Math.max(h - s * h, h / 2 - s * (r.y + r.h / 2)));
      clearTimeout(zoomT);
      closePick();
      hideSel();
      zoom = { s: s };
      hx.classList.add("is-zoomed");
      stage.style.transform = "translate(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px) scale(" + s.toFixed(3) + ")";
      flash(T.zoom && T.zoom.label, Math.round(s * 10) / 10 + "x · " + HX.zoomed);
    }
    function unzoom() {
      if (!zoom) { return; }
      zoom = null;
      stage.style.transform = "";
      clearTimeout(zoomT);
      zoomT = setTimeout(function () { if (!zoom) { hx.classList.remove("is-zoomed"); } }, reduce ? 0 : 650);
      idle();
    }

    /* tools */
    function setTool(t) {
      if (!T[t] || t === "accent" || t === "reset") { return; }
      endDrag(true);
      closePick();
      hideSel();
      tool = t;
      hx.setAttribute("data-tool", t);
      tbtns.forEach(function (b) { if (b.hasAttribute("aria-pressed")) { b.setAttribute("aria-pressed", b.getAttribute("data-t") === t ? "true" : "false"); } });
      done.hidden = fine || t === "select";
      idle();
    }
    function setAccent(i) {
      var a = AC[i];
      if (!a) { return; }
      acc = i;
      sec.style.setProperty("--hac-d", a.dark);
      sec.style.setProperty("--hac-l", a.light);
      $$("[role=radio]", sw).forEach(function (r, k) { r.setAttribute("aria-checked", k === i ? "true" : "false"); r.tabIndex = k === i ? 0 : -1; });
    }
    function swatches(open, focus) {
      if (!sw) { return; }
      sw.hidden = !open;
      accBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && focus) { $$("[role=radio]", sw)[acc].focus(); }
    }
    function reset() {
      endDrag(true);
      closePick();
      hideSel();
      boxes.slice().forEach(drop);
      strokes = [];
      kickInk();
      unzoom();
      swatches(false);
      setAccent(0);
      setTool("select");
      addAuto(false);
      flash(T.reset && T.reset.label, T.reset && T.reset.hint);
    }

    /* drawing on the stage; links, buttons and the label picker keep working with every tool */
    function interactive(t) { return t.closest && t.closest("a,button,input,select,textarea,label,.hx-pick"); }
    stage.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || drag || interactive(e.target)) { return; }
      var pt = local(e);
      if (tool === "select" || (tool === "box" && boxes.length >= MAX)) {
        if (tool === "box") { flash(T.box.label, HX.boxLimit); }
        drag = { kind: "click", id: e.pointerId, cx: e.clientX, cy: e.clientY };
        return;
      }
      e.preventDefault();
      closePick();
      try { stage.setPointerCapture(e.pointerId); } catch (er) {}
      drag = { kind: tool, id: e.pointerId, p0: pt, cx: e.clientX, cy: e.clientY, moved: false };
      if (tool === "highlight") { drag.s = { live: true, pts: [{ x: pt.x, y: pt.y, t: performance.now() }] }; strokes.push(drag.s); kickInk(); }
      if (tool === "box") { drag.el = boxEl(true); pos(drag.el, { x: pt.x, y: pt.y, w: 0, h: 0 }); }
      if (tool === "zoom") { drag.el = doc.createElement("div"); drag.el.className = "hx-zr"; ov.appendChild(drag.el); pos(drag.el, { x: pt.x, y: pt.y, w: 0, h: 0 }); }
    });
    stage.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) { return; }
      if (Math.abs(e.clientX - drag.cx) + Math.abs(e.clientY - drag.cy) > 5) { drag.moved = true; }
      if (drag.kind === "click") { return; }
      var pt = local(e);
      if (drag.kind === "highlight") { drag.s.pts.push({ x: pt.x, y: pt.y, t: performance.now() }); kickInk(); return; }
      var r = norm(drag.p0, pt);
      pos(drag.el, r);
      if (drag.kind === "box") { $(".hx-tag", drag.el).textContent = sz(r.w, r.h); }
      status(T[drag.kind].label, sz(r.w, r.h));
    });
    function endDrag(cancel, e) {
      var d = drag;
      if (!d) { return; }
      drag = null;
      try { stage.releasePointerCapture(d.id); } catch (er) {}
      if (d.kind === "click") {
        if (!cancel && !d.moved && zoom) { unzoom(); }
        return;
      }
      if (d.kind === "highlight") { d.s.live = false; kickInk(); idle(); return; }
      var r = e ? norm(d.p0, local(e)) : null;
      if (d.el.parentNode) { d.el.parentNode.removeChild(d.el); }
      if (cancel || !r || r.w < 12 || r.h < 12) {
        if (!cancel && !d.moved && zoom) { unzoom(); } else { idle(); }
        return;
      }
      if (d.kind === "zoom") { zoomTo(r); return; }
      var b = { fx: r.x / W(), fy: r.y / Hh(), fw: r.w / W(), fh: r.h / Hh(), el: boxEl(true), label: null };
      boxes.push(b);
      pos(b.el, r);
      $(".hx-tag", b.el).textContent = sz(r.w, r.h);
      openPick(b);
    }
    stage.addEventListener("pointerup", function (e) { if (drag && e.pointerId === drag.id) { endDrag(false, e); } });
    stage.addEventListener("pointercancel", function (e) { if (drag && e.pointerId === drag.id) { endDrag(true); } });
    if (name) {
      name.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { showSel(); } });
      name.addEventListener("pointerleave", function () { hideSel(); });
    }

    /* toolbar: one tab stop, arrow keys move between tools; on phones it opens from the Tools button */
    tb.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) { return; }
      if (b.getAttribute("role") === "radio") {
        setAccent(+b.getAttribute("data-a"));
        swatches(false);
        accBtn.focus();
        return;
      }
      var t = b.getAttribute("data-t");
      tbtns.forEach(function (o) { o.tabIndex = o === b ? 0 : -1; });
      if (t === "accent") { swatches(sw.hidden, true); return; }
      swatches(false);
      if (t === "reset") { reset(); } else { setTool(t); }
    });
    tb.addEventListener("keydown", function (e) {
      var radios = $$("[role=radio]", sw), ri = radios.indexOf(doc.activeElement), list = tbtns, i = list.indexOf(doc.activeElement), d;
      if (ri > -1) {
        d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (d) { e.preventDefault(); var k = (ri + d + radios.length) % radios.length; setAccent(k); radios[k].focus(); }
        else if (e.key === "Escape") { e.stopPropagation(); swatches(false); accBtn.focus(); }
        return;
      }
      if (i < 0) { return; }
      d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      var to = d ? (i + d + list.length) % list.length : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : -1;
      if (to < 0) { return; }
      e.preventDefault();
      list.forEach(function (o, n) { o.tabIndex = n === to ? 0 : -1; });
      list[to].focus();
    });
    function openTools(o) {
      hx.classList.toggle("hx-open", o);
      tgl.setAttribute("aria-expanded", o ? "true" : "false");
      if (!o) { swatches(false); }
    }
    tgl.addEventListener("click", function () { openTools(!hx.classList.contains("hx-open")); });
    done.addEventListener("click", function () { setTool("select"); openTools(false); tgl.focus({ preventScroll: true }); });
    doc.addEventListener("pointerdown", function (e) {
      if (sw && !sw.hidden && !e.target.closest(".hx-acw")) { swatches(false); }
      if (hx.classList.contains("hx-open") && !e.target.closest(".hx-tb,.hx-tgl,.hx-done") && tool === "select") { openTools(false); }
    });

    /* shortcuts work only while the mouse or focus is in the hero, and never while typing */
    hx.addEventListener("pointerenter", function () { inside = true; });
    hx.addEventListener("pointerleave", function () { inside = false; });
    doc.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) { return; }
      var t = e.target, focusIn = hx.contains(doc.activeElement);
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) { return; }
      if (t && t.closest && t.closest("dialog")) { return; }
      if (e.key === "Escape") {
        if (!inside && !focusIn && !zoom && !pick) { return; }
        if (sw && !sw.hidden) { swatches(false); return; }
        if (drag) { endDrag(true); return; }
        if (pick) { var pb = pick.box; closePick(); if (!pb.label) { idle(); } return; }
        if (zoom) { unzoom(); return; }
        if (tool !== "select") { setTool("select"); }
        return;
      }
      if (!inside && !focusIn) { return; }
      var k = e.key.length === 1 ? e.key.toUpperCase() : "";
      (HX.tools || []).forEach(function (o) {
        if (o.key && o.key === k) {
          e.preventDefault();
          if (o.id === "reset") { reset(); } else { setTool(o.id); }
        }
      });
    });

    /* the grid lights up near the cursor and fades; the portrait card tilts toward the mouse */
    var cctx = cells.getContext && cells.getContext("2d"), lit = {}, craf = 0, clast = 0, CS = 44, cdpr = 1;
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
    function lightAt(x, y) {
      if (!cctx || !seen) { return; }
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

    /* the role line types itself out, one role after another */
    var typeEl = $(".hx-type", hx), roles = p.roles || [], ti = 0, tn = roles[0] ? roles[0].length : 0, tdel = false, tt = 0;
    function typeStep() {
      tt = 0;
      if (!seen || doc.hidden) { return; }
      var r = roles[ti];
      if (!tdel) {
        if (tn < r.length) { tn++; typeEl.textContent = r.slice(0, tn); tt = setTimeout(typeStep, 55); } else { tdel = true; tt = setTimeout(typeStep, 2000); }
      } else if (tn > 0) { tn--; typeEl.textContent = r.slice(0, tn); tt = setTimeout(typeStep, 26); } else { tdel = false; ti = (ti + 1) % roles.length; tt = setTimeout(typeStep, 320); }
    }
    function typing() { if (typeEl && !reduce && roles.length > 1 && !tt) { tt = setTimeout(typeStep, 900); } }

    /* animation stops off screen and in hidden tabs */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        seen = en[0].isIntersecting;
        hx.classList.toggle("is-idle", !seen);
        if (seen) { typing(); }
      }).observe(hx);
      var facts = $(".hx-facts", hx);
      if (facts) {
        var fo = new IntersectionObserver(function (en) {
          if (en[0].isIntersecting) { fo.disconnect(); $$("b[data-v]", facts).forEach(countUp); }
        }, { threshold: 0.4 });
        fo.observe(facts);
      }
    }
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden) { typing(); } });

    function layout() {
      sizeInk();
      if (cctx) { sizeCells(); }
      place();
      if (sel) { showSel(); }
      closePick();
      if (zoom) { zoom = null; stage.style.transform = ""; hx.classList.remove("is-zoomed"); idle(); }
    }
    if ("ResizeObserver" in window) {
      var lw = 0, lh = 0;
      new ResizeObserver(function () {
        var w = hx.offsetWidth, h = hx.offsetHeight;
        if (w === lw) { if (Math.abs(h - lh) > 1) { lh = h; sizeInk(); if (cctx) { sizeCells(); } } place(); return; }
        lw = w; lh = h;
        layout();
      }).observe(hx);
    } else {
      window.addEventListener("resize", layout);
    }
    layout();
    setAccent(0);
    addAuto(true);
    typing();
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

  /* ---------- home: project showcase ("Explore my work") ----------
     Left: logo, data type, title, summary, close-ups. Centre: the project's animated visual on a floating glass plate. Right: results, role,
     period, the project selector and the buttons. Every text block stacks all projects in one grid cell, so nothing moves when the project changes. */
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
      word: String(x.word || (x.type || x.title || "").split(" ")[0]).toUpperCase(),
      tint: x.tint || "",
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
  function showcaseH(list, start) {
    var info = list.map(scInfo);
    function on(i) { return i === start ? " on" : ""; }
    function stack(cls, fn) {
      return '<div class="sc-stack ' + cls + '">' + list.map(function (e, i) { return '<div class="sc-ly' + on(i) + '" data-i="' + i + '">' + fn(e.x, i) + "</div>"; }).join("") + "</div>";
    }
    var left = '<div class="sc-col sc-l">' +
      stack("sc-head", function (x) { return logoTile(x.org, "lg", true) + '<p class="sc-type k">' + esc(x.type) + '</p><h3 class="sc-t">' + esc(x.title) + "</h3>"; }) +
      stack("sc-sum", function (x) { return "<p>" + esc(x.summary || "") + "</p>"; }) +
      stack("sc-ths", function (x, i) {
        return '<div class="sc-thr">' + info[i].shots.map(function (s, k) {
          return '<button class="sc-th" type="button" data-g="' + (k + 1) + '" aria-label="' + esc(s.name + ": " + (SC.openGallery || "")) + '">' + cropSvg(x, s.crop) + '<span aria-hidden="true">' + esc(s.name) + "</span></button>";
        }).join("") + "</div>";
      }) + "</div>";
    var mid = '<div class="sc-c"><div class="sc-word" aria-hidden="true">' + info.map(function (f, i) { return '<span class="' + on(i).trim() + '">' + esc(f.word) + "</span>"; }).join("") + "</div>" +
      '<div class="sc-float"><div class="sc-tilt"><button class="sc-plates" type="button" aria-label="' + esc((SC.openGallery || "") + ": " + list[start].x.title) + '">' + list.map(function (e, i) {
        return '<span class="sc-plate"' + (i === start ? "" : " hidden") + '><span class="viz">' + vis(e.x, true) + "</span></span>";
      }).join("") + '</button><span class="sc-sweep" aria-hidden="true"><i></i></span></div></div>' +
      '<span class="sc-ill k">' + esc(SC.illustrative) + '</span><span class="sc-hint k" aria-hidden="true">' + esc(SC.inspect) + '</span><div class="sc-lens" aria-hidden="true" hidden></div></div>';
    var right = '<div class="sc-col sc-r">' +
      stack("sc-res", function (x) {
        var m = x.metrics || [];
        if (!m.length) { return ""; }
        return '<div class="sc-pills" role="group" aria-label="' + esc(SC.results) + '">' + m.map(function (q, k) {
          return '<button class="sc-pill" type="button" data-k="' + k + '" aria-pressed="' + (k === 0) + '">' + esc(q.l) + "</button>";
        }).join("") + '</div><p class="sc-num"><b' + (m[0].v.length > 8 ? ' class="is-word"' : "") + ">" + esc(m[0].v) + '</b></p><p class="sc-nl">' + esc(m[0].l) + "</p>";
      }) +
      stack("sc-meta", function (x) {
        return '<dl class="sc-dl">' + [[SC.role, x.role], [SC.period, x.period]].filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt class="k">' + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>";
      }) +
      '<div class="sc-sel" role="group" aria-label="' + esc(SC.selector) + '">' + list.map(function (e, i) {
        return '<button class="sc-sb" type="button" data-i="' + i + '" aria-pressed="' + (i === start) + '" tabindex="' + (i === start ? 0 : -1) + '">' + icon(DTI[e.x.visual] || IC.qa) + "<span>" + esc(info[i].label) + "</span></button>";
      }).join("") + "</div>" +
      '<div class="sc-btns"><a class="btn btn--pri sc-go" href="work.html#' + esc(list[start].f.id) + "/" + esc(list[start].x.id) + '">' + esc(SC.view) + ARROW + "</a>" +
      (location.protocol === "file:" ? "" : '<button class="btn sc-copy" type="button"><span class="sc-ci">' + icon(IC.link) + "</span><span>" + esc(SC.copy) + "</span></button>") + "</div></div>";
    return '<div class="sc" id="sc" style="--tint:' + esc(info[start].tint || "var(--ac)") + '"><p class="sr" id="sclive" aria-live="polite"></p>' + left + mid + right + "</div>";
  }
  var toastEl = null, toastT = 0;
  function toast(msg) {
    if (!toastEl) { return; }
    toastEl.innerHTML = icon(IC.check) + "<span>" + esc(msg) + "</span>";
    toastEl.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2600);
  }
  function showcase(list, start) {
    var sc = $("#sc");
    if (!sc) { return; }
    var n = list.length, cur = start, info = list.map(scInfo), anims = [], seen = true, fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var live = $("#sclive", sc), plates = $$(".sc-plate", sc), words = $$(".sc-word span", sc), stacks = $$(".sc-stack", sc), sel = $$(".sc-sb", sc),
      go = $(".sc-go", sc), copy = $(".sc-copy", sc), pbtn = $(".sc-plates", sc), tl = $(".sc-tilt", sc), sweep = $(".sc-sweep i", sc), lens = $(".sc-lens", sc), cc = $(".sc-c", sc);
    toastEl = doc.createElement("div");
    toastEl.className = "toast";
    toastEl.setAttribute("role", "status");
    doc.body.appendChild(toastEl);
    function url(i) { return "work.html#" + list[i].f.id + "/" + list[i].x.id; }
    function say(t) { live.textContent = ""; setTimeout(function () { live.textContent = t; }, 30); }
    function apply(i) {
      sel.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); b.tabIndex = k === i ? 0 : -1; });
      stacks.forEach(function (st) { [].forEach.call(st.children, function (l, k) { l.classList.toggle("on", k === i); }); });
      words.forEach(function (w, k) { w.className = k === i ? "on" : ""; });
      plates.forEach(function (pl, k) { pl.hidden = k !== i; });
      sc.style.setProperty("--tint", info[i].tint || "var(--ac)");
      go.setAttribute("href", url(i));
      pbtn.setAttribute("aria-label", (SC.openGallery || "") + ": " + list[i].x.title);
    }
    function keep(a) { if (a) { anims.push(a); } return a; }
    var EASE = "cubic-bezier(.2,.75,.2,1)";
    /* about 0.7s: the old plate tilts up and out, the new one rises with a slight overshoot, the word slides past, a light sweeps the plate */
    function change(i, dir) {
      i = (i + n) % n;
      if (i === cur) { return; }
      var prev = cur;
      cur = i;
      dir = dir || (i > prev ? 1 : -1);
      anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
      anims = [];
      apply(i);
      say(fill(SC.live, { n: i + 1, total: n, title: list[i].x.title }));
      if (reduce || !plates[i].animate) { return; }
      var old = plates[prev], neu = plates[i];
      old.hidden = false;
      var out = keep(old.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-34px) rotateX(24deg) scale(.92)", opacity: 0 }], { duration: 300, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" }));
      out.onfinish = function () { if (cur !== prev) { old.hidden = true; } out.cancel(); };
      keep(neu.animate([{ transform: "translateY(64px) rotateX(-16deg) scale(.95)", opacity: 0 }, { transform: "translateY(-7px) rotateX(2deg) scale(1.01)", opacity: 1, offset: 0.72 }, { transform: "none", opacity: 1 }], { duration: 560, delay: 150, easing: EASE, fill: "backwards" }));
      keep(words[prev].animate([{ transform: "none", opacity: 1 }, { transform: "translateX(" + (-dir * 18) + "%)", opacity: 0 }], { duration: 520, easing: EASE }));
      keep(words[i].animate([{ transform: "translateX(" + (dir * 18) + "%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 640, delay: 80, easing: EASE, fill: "backwards" }));
      keep(sweep.animate([{ transform: "translateX(-140%) skewX(-16deg)", opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: "translateX(240%) skewX(-16deg)", opacity: 0 }], { duration: 700, delay: 220, easing: "ease-in-out", fill: "backwards" }));
    }
    /* result pills: numbers roll up to the new value; words and ranges fade in */
    function roll(b, v) {
      var id = (b._r = (b._r || 0) + 1), m = /^(\D*)([\d,]+)(\D*)$/.exec(v);
      if (b._a) { try { b._a.cancel(); } catch (e) {} }
      b.classList.toggle("is-word", v.length > 8);
      b.textContent = v;
      if (reduce || !b.animate) { return; }
      if (!m) { b._a = b.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: EASE }); return; }
      var num = parseInt(m[2].replace(/,/g, ""), 10), comma = m[2].indexOf(",") > -1, t0 = performance.now();
      b._a = b.animate([{ transform: "translateY(55%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 460, easing: EASE });
      (function step(t) {
        if (b._r !== id) { return; }
        var k = Math.min(1, (t - t0) / 700), s = String(Math.round(num * (1 - Math.pow(1 - k, 3))));
        b.textContent = k < 1 ? m[1] + (comma ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : s) + m[3] : v;
        if (k < 1) { requestAnimationFrame(step); }
      })(t0);
    }
    function metric(pl) {
      var ly = pl.closest(".sc-ly"), x = list[+ly.getAttribute("data-i")].x, q = x.metrics[+pl.getAttribute("data-k")];
      $$(".sc-pill", ly).forEach(function (o) { o.setAttribute("aria-pressed", o === pl ? "true" : "false"); });
      $(".sc-nl", ly).textContent = q.l;
      roll($(".sc-num b", ly), q.v);
      say(q.v + " " + q.l);
    }
    function copyLink() {
      var x = list[cur].x, href = new URL(url(cur), location.href).href, ci = $(".sc-ci", copy);
      function done() {
        copy.classList.add("ok");
        ci.innerHTML = icon(IC.check);
        toast((SC.copied || "") + ": " + x.title);
        clearTimeout(copy._t);
        copy._t = setTimeout(function () { copy.classList.remove("ok"); ci.innerHTML = icon(IC.link); }, 1800);
      }
      function fallback() { var ta = doc.createElement("textarea"); ta.value = href; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0"; doc.body.appendChild(ta); ta.select(); try { doc.execCommand("copy"); done(); } catch (e) {} doc.body.removeChild(ta); }
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(href).then(done, fallback); } else { fallback(); }
    }
    var suppress = false;
    sc.addEventListener("click", function (e) {
      var t = e.target, b;
      if ((b = t.closest(".sc-pill"))) { metric(b); return; }
      if ((b = t.closest(".sc-sb"))) { change(+b.getAttribute("data-i")); return; }
      if ((b = t.closest(".sc-th"))) { gallery(+b.getAttribute("data-g"), b); return; }
      if (t.closest(".sc-copy")) { copyLink(); return; }
      if (t.closest(".sc-plates")) {
        if (suppress) { suppress = false; return; }
        gallery(0, pbtn);
      }
    });
    $(".sc-sel", sc).addEventListener("keydown", function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], to = d ? cur + d : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
      if (to === null) { return; }
      e.preventDefault();
      change(to, d);
      sel[cur].focus();
      if (sel[cur].scrollIntoView && sel[0].parentNode.scrollWidth > sel[0].parentNode.clientWidth) { sel[cur].scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" }); }
    });

    /* the plate floats and tilts toward the mouse; holding the mouse opens a 2.2x magnifier; a sideways swipe changes project */
    var rx = 0, ry = 0, trx = 0, try2 = 0, traf = 0, hold = 0, lensOn = false, ZM = 2.2, down = null;
    function tilt() {
      traf = 0;
      rx += (trx - rx) * 0.1;
      ry += (try2 - ry) * 0.1;
      tl.style.setProperty("--rx", rx.toFixed(2) + "deg");
      tl.style.setProperty("--ry", ry.toFixed(2) + "deg");
      if (seen && (Math.abs(trx - rx) > 0.02 || Math.abs(try2 - ry) > 0.02)) { traf = requestAnimationFrame(tilt); }
    }
    function moveLens(e) {
      var svg = $("svg", lens), src = $("svg", plates[cur]);
      if (!svg || !src) { return; }
      var r = src.getBoundingClientRect(), c = cc.getBoundingClientRect(), R = lens.offsetWidth / 2;
      var x = Math.max(0, Math.min(r.width, e.clientX - r.left)), y = Math.max(0, Math.min(r.height, e.clientY - r.top));
      svg.style.width = (r.width * ZM).toFixed(1) + "px";
      svg.style.height = (r.height * ZM).toFixed(1) + "px";
      svg.style.transform = "translate(" + (R - x * ZM).toFixed(1) + "px," + (R - y * ZM).toFixed(1) + "px)";
      lens.style.left = (e.clientX - c.left).toFixed(1) + "px";
      lens.style.top = (e.clientY - c.top).toFixed(1) + "px";
    }
    function openLens(e) {
      lensOn = true;
      trx = try2 = rx = ry = 0;
      tilt();
      lens.innerHTML = "";
      lens.appendChild($("svg", plates[cur]).cloneNode(true));
      lens.hidden = false;
      moveLens(e);
      sc.classList.add("is-lens");
    }
    function closeLens() { clearTimeout(hold); if (lensOn) { lensOn = false; lens.hidden = true; lens.innerHTML = ""; sc.classList.remove("is-lens"); } }
    pbtn.addEventListener("pointerdown", function (e) {
      down = { x: e.clientX, y: e.clientY, t: e.pointerType };
      suppress = false;
      if (e.pointerType !== "mouse" || e.button !== 0) { return; }
      var ev = { clientX: e.clientX, clientY: e.clientY };
      clearTimeout(hold);
      hold = setTimeout(function () { openLens(ev); }, 240);
    });
    pbtn.addEventListener("pointermove", function (e) {
      if (lensOn) { moveLens(e); return; }
      if (down && down.t === "mouse" && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 6) { clearTimeout(hold); }
    });
    function up(e) {
      var d = down;
      down = null;
      if (lensOn) { closeLens(); suppress = true; return; }
      clearTimeout(hold);
      if (!d || !e || d.t === "mouse") { return; }
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) { suppress = true; change(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
    }
    pbtn.addEventListener("pointerup", up);
    pbtn.addEventListener("pointercancel", function () { down = null; closeLens(); });
    pbtn.addEventListener("pointerleave", function () { if (lensOn) { closeLens(); suppress = false; } clearTimeout(hold); });
    pbtn.addEventListener("contextmenu", function (e) { if (lensOn) { e.preventDefault(); } });
    if (fine && !reduce) {
      cc.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" || lensOn || !seen) { return; }
        var r = cc.getBoundingClientRect();
        try2 = ((e.clientX - r.left) / r.width - 0.5) * 14;
        trx = -((e.clientY - r.top) / r.height - 0.5) * 10;
        if (!traf) { traf = requestAnimationFrame(tilt); }
      }, { passive: true });
      cc.addEventListener("pointerleave", function () { trx = try2 = 0; if (!traf) { traf = requestAnimationFrame(tilt); } });
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { seen = en[0].isIntersecting; sc.classList.toggle("is-off", !seen); if (!seen) { closeLens(); } }).observe(sc);
    }

    /* gallery: the full visual and the three close-ups, each with its caption. Arrow keys, Escape, focus kept inside and returned on close */
    var G = SC.gallery || {}, gal = null, gi = 0, gp = 0, opener = null;
    function slides() {
      var x = list[gp].x, f = info[gp], full = vis(x, true), alt = (/aria-label="([^"]*)"/.exec(full) || [])[1] || "";
      return [{ svg: full, name: G.full, line: alt }].concat(f.shots.map(function (s) { return { svg: cropSvg(x, s.crop, (SC.closeup || "") + ": " + s.name), name: s.name, line: s.line }; }));
    }
    function galShow(k) {
      var s = slides();
      gi = (k + s.length) % s.length;
      $(".gal-v", gal).innerHTML = s[gi].svg;
      $(".gal-cap b", gal).textContent = s[gi].name;
      $(".gal-cap span", gal).textContent = s[gi].line;
      $(".gal-c", gal).textContent = pad2(gi + 1) + " / " + pad2(s.length);
      $$(".gal-d", gal).forEach(function (d, j) { d.setAttribute("aria-current", j === gi ? "true" : "false"); });
    }
    function focusables() { return $$("button", gal).filter(function (b) { return b.offsetParent !== null; }); }
    function galBuild() {
      gal = doc.createElement("dialog");
      gal.className = "gal";
      gal.setAttribute("aria-labelledby", "galt");
      gal.innerHTML = '<div class="gal-in"><div class="gal-top"><div><p class="k gal-k"></p><h2 class="gal-t" id="galt"></h2></div><span class="k gal-c"></span>' +
        '<button class="icon-btn gal-x" type="button" aria-label="' + esc(G.close) + '">' + icon(IC.close) + '</button></div><figure class="gal-fig"><div class="viz gal-v"></div>' +
        '<figcaption class="gal-cap"><b class="k"></b><span></span></figcaption></figure><div class="gal-nav"><button class="btn gal-p" type="button"><span aria-hidden="true">←</span>' + esc(G.prev) +
        '</button><div class="gal-ds"></div><button class="btn gal-n" type="button">' + esc(G.next) + '<span aria-hidden="true">→</span></button></div></div>';
      doc.body.appendChild(gal);
      gal.addEventListener("click", function (e) {
        var t = e.target;
        if (t === gal || t.closest(".gal-x")) { galClose(); return; }
        if (t.closest(".gal-p")) { galShow(gi - 1); return; }
        if (t.closest(".gal-n")) { galShow(gi + 1); return; }
        var d = t.closest(".gal-d");
        if (d) { galShow(+d.getAttribute("data-j")); }
      });
      gal.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); galShow(gi + (e.key === "ArrowRight" ? 1 : -1)); return; }
        if (e.key === "Escape") { e.preventDefault(); galClose(); return; }
        if (e.key === "Tab") {
          var f = focusables(), a = f.indexOf(doc.activeElement);
          if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
      });
      gal.addEventListener("cancel", function (e) { e.preventDefault(); galClose(); });
    }
    function galClose() {
      if (!gal || !gal.hasAttribute("open")) { return; }
      if (gal.close) { gal.close(); } else { gal.removeAttribute("open"); }
      doc.body.classList.remove("gal-open");
      $(".gal-v", gal).innerHTML = "";
      if (opener && opener.focus) { opener.focus({ preventScroll: true }); }
    }
    function gallery(k, from) {
      if (!gal) { galBuild(); }
      opener = from || doc.activeElement;
      gp = cur;
      var x = list[gp].x, s = slides();
      gal.style.setProperty("--tint", info[gp].tint || "var(--ac)");
      $(".gal-k", gal).textContent = x.type + " · " + (SC.illustrative || "");
      $(".gal-t", gal).textContent = x.title;
      $(".gal-ds", gal).innerHTML = s.map(function (q, j) { return '<button class="gal-d" type="button" data-j="' + j + '" aria-label="' + esc(q.name) + '"></button>'; }).join("");
      galShow(k);
      if (gal.showModal) { gal.showModal(); } else { gal.setAttribute("open", ""); }
      doc.body.classList.add("gal-open");
      $(".gal-n", gal).focus();
    }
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

  /* About: the 3D ID card on a lanyard. js/lanyard.js and the card photo load only when About is close to the screen and
     the card drops in when the section is visible. With reduced motion, data saver, no WebGL or any error, About shows its text alone. */
  function lanyardOK() {
    function glOK() {
      try {
        var c = doc.createElement("canvas"), gl = c.getContext("webgl2") || c.getContext("webgl"), lose = gl && gl.getExtension("WEBGL_lose_context");
        if (lose) { lose.loseContext(); }
        return !!gl;
      } catch (e) { return false; }
    }
    var cn = navigator.connection;
    return !(reduce || (cn && cn.saveData) || !("IntersectionObserver" in window) || !("ResizeObserver" in window) || !window.Promise || !glOK());
  }
  function lanyard() {
    var st = $("#ly"), LY = p.lanyard;
    if (!st || !LY) { return; }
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
      if (st.parentNode) { st.parentNode.classList.add("about--lyoff"); }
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
    put("hero", heroH() + clientsH());
    heroCanvas();

    var allP = [];
    cats.forEach(function (f) { f.items.forEach(function (x) { allP.push({ f: f, x: x }); }); });
    put("impact", wrap(secHead(C.impact.eyebrow, C.impact.heading) + '<ul class="stats reveal">' + C.impact.items.map(function (s, n) {
      return '<li class="stat"><span class="k">' + pad2(n + 1) + '</span><b class="stat-v" data-v="' + esc(s.value) + '">' + esc(s.value) + "</b>" +
        '<span class="stat-bar" aria-hidden="true">' + (s.pct ? '<i style="--p:' + Number(s.pct) + '%"></i>' : "") + '</span><span class="stat-l">' + esc(s.label) + "</span></li>";
    }).join("") + "</ul>"), "sec");

    var scStart = 0;
    allP.forEach(function (e, i) { if (e.x.id === "dashcam") { scStart = i; } });
    if (allP.length) {
      put("work", wrap(secHead(C.work.eyebrow, C.work.heading, C.work.intro) + '<div class="reveal">' + showcaseH(allP, scStart) + '</div><p class="note">' + esc(C.work.note) + "</p>"), "sec");
      showcase(allP, scStart);
    }

    var A = C.about, LY = p.photo && p.lanyard && p.lanyard.enabled && lanyardOK() ? p.lanyard : null;
    var aboutTxt = '<div class="about-txt reveal"><p class="lead">' + esc(A.lead) + "</p>" + A.paragraphs.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") +
      (A.facts ? '<dl class="facts">' + A.facts.map(function (f) { return '<div><dt class="k">' + esc(f.k) + "</dt><dd>" + esc(f.v) + "</dd></div>"; }).join("") + "</dl>" : "") +
      '<span class="k">' + esc(A.topLabel) + "</span>" + tagsH(A.top, "tags--lg") + "</div>";
    if (LY) {
      /* heading, card, text: the card takes the left column on desktop. The portrait itself is in the hero, so nothing stands in for the card while it loads */
      put("about", wrap('<div class="about about--ly">' + secHead(A.eyebrow, A.heading) +
        '<div class="ly reveal" id="ly"><div class="ly-view"><div class="ly-3d"></div></div><div class="ly-ui"><span class="ly-hint k">' + esc(LY.hint) +
        '</span><button class="btn ly-flip" type="button" aria-pressed="false">' + esc(LY.flipLabel) + "</button></div></div>" + aboutTxt + "</div>"), "sec");
    } else {
      put("about", wrap(secHead(A.eyebrow, A.heading) + '<div class="about about--solo">' + aboutTxt + "</div>"), "sec");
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
    put("contact", wrap('<div class="contact reveal"><div>' + kicker(K.eyebrow || "Contact", K.heading) + "<h2>" + accent(K.heading) + '</h2><p class="sub">' + esc(K.intro) + "</p>" +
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
