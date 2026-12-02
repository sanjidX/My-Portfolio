(function () {
  "use strict";
  var C = window.PORTFOLIO;
  if (!C) { return; }
  var rootEl = document.documentElement;
  if (location.hash) { rootEl.style.scrollBehavior = "auto"; window.addEventListener("load", function () { setTimeout(function () { rootEl.style.scrollBehavior = ""; }, 600); }); }
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function logoTile(org, size) {
    var o = (C.orgs || {})[org];
    if (!o) { return ""; }
    var cls = "ologo " + (size || "md") + (o.wide ? " wide" : "");
    if (o.logo) { return '<span class="' + cls + '"><img src="' + esc(o.logo) + '" alt="" loading="lazy" decoding="async"></span>'; }
    return '<span class="' + cls + ' mono-logo" aria-hidden="true">' + esc(o.mono || org.charAt(0)) + "</span>";
  }
  function orgShort(org) { var o = (C.orgs || {})[org]; return (o && o.short) || org; }
  function clientsH() {
    var c = C.clients; if (!c) { return ""; }
    return '<div class="wrap clients reveal"><span class="mono clabel">' + esc(c.heading) + '</span><ul class="logowall">' + c.items.map(function (x) {
      return "<li>" + logoTile(x, "md") + "<span>" + esc(orgShort(x)) + "</span></li>";
    }).join("") + "</ul></div>";
  }
  function ul(a) { return "<ul>" + a.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; }
  function put(id, html) { var e = $("#" + id); if (e) { e.innerHTML = html; } }
  function head(h, sub, eb) { return (eb ? '<div class="sec-eyebrow">' + esc(eb) + "</div>" : "") + "<h2>" + esc(h) + "</h2>" + (sub ? '<p class="sub">' + esc(sub) + "</p>" : ""); }

  /* ---------- illustrative visuals (generated SVG, no real client data) ---------- */
  var vgc = 0;
  function W(inner, label) {
    var g = "vg" + (++vgc);
    return '<svg viewBox="0 0 320 180" role="img" aria-label="' + esc(label) + '" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1" stop-opacity=".24"/><stop offset="1" stop-color="#22d3ee" stop-opacity=".04"/></linearGradient></defs><rect class="v-bg" width="320" height="180"/><rect width="320" height="180" fill="url(#' + g + ')"/>' + inner + "</svg>";
  }
  function chip(x, y, w, t) {
    return '<rect class="v-chip" x="' + x + '" y="' + y + '" width="' + w + '" height="16" rx="8"/><text class="v-tb" x="' + (x + w / 2) + '" y="' + (y + 11) + '" text-anchor="middle">' + t + "</text>";
  }
  function wave(segs, lines) {
    var o = "", i, s, h, c, k;
    for (i = 0; i < 46; i++) {
      c = "v-a";
      for (k = 0; k < segs.length; k++) { if (i >= segs[k][0] && i < segs[k][1]) { c = segs[k][2]; } }
      h = 6 + Math.abs(Math.sin(i * 0.55) * 20 + Math.cos(i * 1.7) * 9);
      o += '<rect class="' + c + ' eq" style="--k:' + i + '" x="' + (12 + i * 6.6) + '" y="' + (62 - h / 2) + '" width="4" height="' + h + '" rx="2"/>';
    }
    segs.forEach(function (g) {
      var x1 = 12 + g[0] * 6.6, x2 = 12 + g[1] * 6.6 - 3;
      o += '<path class="v-ln" d="M' + x1 + " 100H" + x2 + '"/><text class="v-t" x="' + (x1 + x2) / 2 + '" y="113" text-anchor="middle">' + g[3] + "</text>";
    });
    lines.forEach(function (w, n) { o += '<rect class="v-m" x="14" y="' + (128 + n * 15) + '" width="' + w + '" height="7" rx="3.5"/>'; });
    return o;
  }
  var V = {
    video: function (sweep) {
      var m = [[48, "acceleration"], [160, "harsh braking"], [262, "cornering"]], o =
        '<polygon class="v-m" points="145,50 175,50 290,124 30,124"/><path class="v-ln" d="M160 50V124" stroke-dasharray="5 5"/>' +
        '<rect class="v-b" x="143" y="68" width="34" height="24" rx="4"/><rect class="v-box" x="136" y="62" width="48" height="36"/>' + chip(118, 42, 84, "harsh braking") +
        '<rect class="v-m" x="238" y="10" width="72" height="44" rx="6"/><circle class="v-a" cx="274" cy="28" r="9"/><text class="v-t" x="274" y="49" text-anchor="middle">driver cam</text>' +
        '<text class="v-t" x="12" y="20">road view</text><path class="v-ln" d="M16 150H304"/>';
      m.forEach(function (e) { o += '<rect class="v-b" x="' + (e[0] - 3) + '" y="143" width="6" height="14" rx="2"/><text class="v-t" x="' + e[0] + '" y="172" text-anchor="middle">' + e[1] + "</text>"; });
      return W(o + '<g class="' + (sweep ? "sweep" : "") + '"><rect class="v-a" x="45" y="136" width="2" height="28"/></g>', "Dashcam frame with an event tag and timeline");
    },
    transcript: function () {
      return W(wave([[0, 17, "v-a", "speaker 1"], [17, 31, "v-b", "speaker 2"], [31, 38, "v-b", "overlap"], [38, 46, "v-m", "[noise]"]], [250, 210, 170]) + chip(236, 8, 72, "DTMF tone"), "Audio waveform with speaker, overlap and noise tags");
    },
    noise: function () {
      return W(wave([[0, 22, "v-a", "speech"], [22, 34, "v-m", "noise"], [34, 46, "v-a", "speech"]], [250, 190]), "Audio waveform with speech and noise tags");
    },
    moderation: function () {
      var r = [[18, "hate speech", 80], [60, "PII", 40], [102, "med. misinfo", 80]], o = "";
      r.forEach(function (e, n) {
        o += '<rect class="v-m" x="16" y="' + e[0] + '" width="' + (190 - n * 14) + '" height="7" rx="3.5"/><rect class="v-m" x="16" y="' + (e[0] + 15) + '" width="' + (140 + n * 10) + '" height="7" rx="3.5"/>' + chip(224, e[0] + 2, e[2] + 4, e[1]) + '<path class="v-ln" d="M16 ' + (e[0] + 34) + "H304" + '"/>';
      });
      return W(o + '<text class="v-tb" x="16" y="166">3,700+ items reviewed</text>', "Text items with risk category labels");
    },
    voice: function () {
      var r = ["pronunciation", "clarity", "tone", "overall quality"], o = "";
      r.forEach(function (t, n) {
        var y = 34 + n * 30;
        o += '<circle class="v-a" cx="26" cy="' + (y - 3) + '" r="8"/><path d="M22 ' + (y - 3) + 'l3 3 6-6" stroke="#fff" stroke-width="2" fill="none"/><text class="v-tb" x="42" y="' + y + '">' + t + "</text>";
      });
      return W(o + '<circle cx="252" cy="82" r="38" fill="none" style="stroke:var(--a)" stroke-width="8"/><text x="252" y="88" text-anchor="middle" class="v-tb" style="font-size:18px">100%</text><text class="v-t" x="252" y="140" text-anchor="middle">guideline</text><text class="v-t" x="252" y="152" text-anchor="middle">adherence</text>', "Voiceover criteria checklist");
    },
    context: function () {
      var o = "", P = function (x, lab) { return '<rect class="ctx-p" x="' + x + '" y="8" width="146" height="164" rx="10"/><text class="v-t" x="' + (x + 10) + '" y="24">' + lab + "</text>"; };
      o += P(10, "A · everyday talk") + P(164, "B · said in anger");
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
      var o = "", i, x, y;
      for (i = 0; i < 9; i++) {
        x = 16 + (i % 3) * 58; y = 18 + Math.floor(i / 3) * 46;
        o += '<rect class="v-m" x="' + x + '" y="' + y + '" width="52" height="40" rx="5"/><circle class="' + (i % 2 ? "v-b" : "v-a") + '" cx="' + (x + 14 + (i % 3) * 8) + '" cy="' + (y + 20) + '" r="9" opacity=".85"/>';
        if (i === 2 || i === 4 || i === 6) { o += '<rect class="v-a" x="' + (x + 24) + '" y="' + (y + 8) + '" width="22" height="24" rx="3"/>'; }
      }
      return W(o + '<path class="v-ln" d="M196 80H226M220 74l6 6-6 6"/><text class="v-tb" x="262" y="82" text-anchor="middle" style="font-size:18px">1,000+</text><text class="v-t" x="262" y="96" text-anchor="middle">samples / week</text><text class="v-t" x="16" y="170">composited and masked</text>', "Grid of composite image tiles with masked regions");
    }
  };
  var IC = {
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    audio: '<path d="M4 10v4M8 6v12M12 3v18M16 8v8M20 11v2"/>',
    text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
    qa: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'
  };

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce;
  function tilt(el, max) {
    if (!el || !fine) { return; }
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", ((x - 0.5) * 2 * max).toFixed(2) + "deg");
      el.style.setProperty("--rx", ((0.5 - y) * 2 * max).toFixed(2) + "deg");
      el.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
      el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      el.classList.add("hot");
    });
    el.addEventListener("pointerleave", function () {
      el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); el.classList.remove("hot");
    });
  }
  function photoH(sz, eager, decor) {
    var ph = C.profile.photo;
    if (!ph) { return ""; }
    var b = ph.base, ws = ph.sizes, big = ws[ws.length - 1];
    function ss(ext) { return ws.map(function (w) { return b + "-" + w + "." + ext + " " + w + "w"; }).join(", "); }
    return '<picture><source type="image/webp" srcset="' + ss("webp") + '" sizes="' + sz + '"><img src="' + b + "-" + big + '.jpg" srcset="' + ss("jpg") + '" sizes="' + sz + '" width="' + big + '" height="' + big + '" alt="' + (decor ? "" : esc(ph.alt)) + '" style="object-position:' + esc(ph.position || "50% 20%") + '" ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async"></picture>';
  }
  function frameH(sz, eager, decor) {
    var h = photoH(sz, eager, decor);
    return h ? '<div class="ph-frame"><div class="ph-in">' + h + "</div></div>" : "";
  }
  function cluster() {
    var ph = C.profile.heroPhoto && C.profile.photo;
    return '<div class="cluster tilt'+ (ph ? " has-photo" : "") + '">' + (ph ? '<figure class="cl-photo">' + frameH("(min-width:960px) 340px, 62vw", true, false) + "</figure>" : "") + C.hero.cards.map(function (c, n) {
      return '<div class="cl-card c' + (n + 1) + '" aria-hidden="true"><div class="gc" style="animation-delay:' + (n * -1.7) + 's"><span class="gl mono">' + esc(c.label) + '</span><div class="viz">' + V[c.visual](true) + "</div></div></div>";
    }).join("") + "</div>";
  }
  function rotate(el, list) {
    if (!el) { return; }
    if (reduce) { el.textContent = list[0]; return; }
    var i = 0, j = 0, del = false;
    (function tick() {
      var w = list[i], d = del ? 35 : 70;
      j += del ? -1 : 1;
      el.textContent = w.slice(0, j);
      if (!del && j === w.length) { del = true; d = 1700; }
      else if (del && j === 0) { del = false; i = (i + 1) % list.length; d = 350; }
      setTimeout(tick, d);
    })();
  }

  function statLoop(list) {
    var num = $(".rs-num"), lbl = $("#rl"), dots = document.querySelectorAll(".rs-dots i");
    if (!num || !lbl) { return; }
    var i = 0, j = 0, del = false;
    function show() {
      num.textContent = list[i].value;
      num.classList.remove("pop"); void num.offsetWidth; num.classList.add("pop");
      [].forEach.call(dots, function (d, k) { d.className = k === i ? "on" : ""; });
    }
    show();
    (function tick() {
      var w = list[i].label, d = del ? 18 : 38;
      j += del ? -1 : 1;
      lbl.textContent = w.slice(0, j);
      if (!del && j === w.length) { del = true; d = 2200; }
      else if (del && j === 0) { del = false; i = (i + 1) % list.length; show(); d = 450; }
      setTimeout(tick, d);
    })();
  }

  function buildMenu() {
    var cur = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") + ".html";
    var live = cats.filter(function (f) { return f.items.length; });
    function plink(f, x) { return '<a href="work.html#' + f.id + "/" + x.id + '">' + esc(x.title) + "</a>"; }
    $("#menu").innerHTML = C.nav.map(function (n) {
      var here = n.href === cur, cc = here ? ' class="cur" aria-current="page"' : "";
      if (n.dynamic === "projects" && live.length) {
        var inner = live.length === 1 ? live[0].items.map(function (x) { return plink(live[0], x); }).join("") : live.map(function (f) {
          return '<div class="ddi"><a href="work.html#' + f.id + '">' + esc(f.label) + ' <i>▸</i></a><div class="dds">' + f.items.map(function (x) { return plink(f, x); }).join("") + "</div></div>";
        }).join("");
        return '<div class="dd"><a class="ddt' + (here ? " cur" : "") + '" href="' + n.href + '" aria-haspopup="true">' + esc(n.label) + ' <i>▾</i></a><div class="ddp">' + inner + "</div></div>";
      }
      return '<a href="' + n.href + '"' + (n.cta ? ' class="navcta"' : cc) + ">" + esc(n.label) + "</a>";
    }).join("");
  }
  var page = document.body.getAttribute("data-page"), base = page === "home" ? "" : "index.html";
  var p = C.profile, cats = C.work.categories;
  $("#logo").innerHTML = esc(p.short) + "<span>.</span>";
  $("#logo").setAttribute("href", base + "#hero");
  buildMenu();
  [].forEach.call($("#menu").children, function (c, i) { c.style.setProperty("--i", i); });

  if (page === "home") {
    put("hero", '<div class="wrap hero-in"><div><div class="sec-eyebrow">' + esc(p.location) + "</div>" +
      '<h1 class="name">' + esc(p.name) + '</h1><p class="rolebar" aria-hidden="true"><span id="rot"></span><b class="caret"></b></p>' +
      '<p class="sr">Roles: ' + esc(p.roles.join(", ")) + ".</p>" +
      '<p class="role">' + esc(p.tagline) + '</p><div class="cta hero-nav" role="navigation" aria-label="Explore">' + C.ctas.map(function (c) {
        return '<a class="btn' + (c.primary ? " pri" : "") + (c.accent ? " acc" : "") + '" href="' + esc(c.href) + '">' + esc(c.label) + "</a>";
      }).join("") + "</div></div><div>" + cluster() + '<span class="cap mono">' + esc(C.hero.caption) + "</span></div></div>" + clientsH());
    rotate($("#rot"), p.roles);
    tilt($(".cluster"), 9);
    var allP = [];
    cats.forEach(function (f) { f.items.forEach(function (x) { allP.push({ f: f, x: x }); }); });
    put("work", '<div class="wrap">' + head(C.work.heading, C.work.intro, C.work.eyebrow) + '<div class="fields">' + allP.map(function (e) {
      return '<div class="fw reveal"><a class="field pcard tilt" href="work.html#' + e.f.id + "/" + e.x.id + '"><div class="pc-viz viz">' + V[e.x.visual](false) + '</div><div class="pc-body">' + logoTile(e.x.org, "md") + '<span class="eyebrow mono">' + esc(e.x.type) + (e.x.badge ? ' <b class="now">' + esc(e.x.badge) + "</b>" : "") + "</span><h3>" + esc(e.x.title) + '</h3><p class="meta">' + esc(e.x.org) + " · " + esc(e.x.period) + '</p><span class="go">View project <i>→</i></span></div></a></div>';
    }).join("") + '</div><p class="meta" style="margin-top:22px">' + esc(C.work.note) + "</p></div>");
    var ab = C.about;
    put("about", '<div class="wrap about-in reveal"><div><div class="sec-eyebrow">' + esc(ab.eyebrow) + '</div><h2>' + esc(ab.heading) + '</h2>' + (C.profile.photo ? '<figure class="ab-photo">' + frameH("240px", false, true) + "</figure>" : "") + '</div><div class="aglass"><p class="lead">' + esc(ab.lead) + "</p>" +
      ab.paragraphs.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") +
      (ab.facts ? '<dl class="facts">' + ab.facts.map(function (f) { return "<div><dt class=\"mono\">" + esc(f.k) + "</dt><dd>" + esc(f.v) + "</dd></div>"; }).join("") + "</dl>" : "") + '<span class="meta">' + esc(ab.topLabel) + '</span><div class="chips" style="margin-top:8px">' + ab.top.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</div></div></div>");
    [].forEach.call(document.querySelectorAll("a.field"), function (c) { tilt(c, 7); });
  }

  if (page === "work") {
    var wp = $("#workpage");
    var wc = cats.filter(function (c) { return c.items.length; });
    if (!wc.length) { wc = cats; }
    var state = function () {
      var h = location.hash.replace("#", "").split("/"), f = wc[0], i = 0;
      wc.forEach(function (c) { if (c.id === h[0]) { f = c; } });
      f.items.forEach(function (it, k) { if (it.id === h[1]) { i = k; } });
      return { f: f, i: i };
    };
    var show = function (again) {
      var s = state(), f = s.f, n = f.items.length, it = f.items[s.i], list, body;
      document.title = f.label + " | " + p.name;
      var tabsH = wc.length < 2 ? "" : wc.map(function (c) {
        return '<a class="tab" role="tab" href="#' + c.id + '" aria-selected="' + (c === f) + '">' + esc(c.label) + (c.items.length ? "" : " · soon") + "</a>";
      }).join("");
      if (n) {
        var pv = f.items[(s.i + n - 1) % n], nx = f.items[(s.i + 1) % n], m0 = it.metrics && it.metrics[0];
        list = f.items.map(function (x, k) {
          return '<a class="pi' + (k === s.i ? " on" : "") + '" href="#' + f.id + "/" + x.id + '"' + (k === s.i ? ' aria-current="true"' : "") + ">" + logoTile(x.org, "sm") + "<span><b>" + esc(x.title) + "</b><small>" + esc(x.org) + " · " + esc(x.period) + "</small></span></a>";
        }).join("");
        body = '<article class="pd"><div class="stage tilt"><div class="bk"></div><div class="plate"><div class="viz">' + V[it.visual](true) + '</div></div><span class="flt f1">' + esc(it.type) + "</span>" +
          (m0 ? '<span class="flt f2"><b>' + esc(m0.v) + "</b> " + esc(m0.l) + "</span>" : "") + '<span class="ill">Illustrative visual</span></div><div class="pbody">' +
          '<div class="phead">' + logoTile(it.org, "lg") + '<div><span class="eyebrow mono">' + esc(it.period) + (it.badge ? ' <b class="now">' + esc(it.badge) + "</b>" : "") + '</span><h2>' + esc(it.title) + '</h2><p class="meta">' + esc(it.org) + (it.role ? " · " + esc(it.role) : "") + '</p></div></div><span class="cnt mono">' + (s.i < 9 ? "0" : "") + (s.i + 1) + " / " + (n < 10 ? "0" : "") + n + "</span>" +
          (it.metrics ? '<div class="mets">' + it.metrics.map(function (m) { return "<div><b>" + esc(m.v) + "</b><span>" + esc(m.l) + "</span></div>"; }).join("") + "</div>" : "") +
          '<dl class="facts glance">' + [["Role", it.role], ["Engagement", it.engagement], ["Period", it.period], ["Data type", it.type]].filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt class="mono">' + r[0] + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>" +
          '<h3 class="sh">The brief</h3><p class="brief">' + esc(it.brief || it.summary) + "</p>" +
          (it.insight ? '<aside class="insight"><span class="mono">' + esc(it.insight.title) + "</span><p>" + esc(it.insight.text) + "</p></aside>" : "") +
          '<h3 class="sh">How I worked</h3><ol class="howlist">' + (it.steps || it.highlights).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>" +
          (it.edges ? '<h3 class="sh">' + esc(it.edges.title) + '</h3><div class="chips edges">' + it.edges.list.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</div>" : "") +
          '<h3 class="sh">Skills &amp; tools</h3><div class="tags">' + it.tags.map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("") + "</div>" +
          (n > 1 ? '<div class="pnav"><a class="pn" href="#' + f.id + "/" + pv.id + '"><span class="mono">← Previous</span><b>' + esc(pv.title) + '</b></a><a class="pn r" href="#' + f.id + "/" + nx.id + '"><span class="mono">Next →</span><b>' + esc(nx.title) + "</b></a></div>" : "") +
          '<div class="pcta"><p><b>Need data work like this?</b><span class="meta">Available for remote, contract-based annotation and AI data work.</span></p><a class="btn pri" href="index.html#contact">Contact me</a></div>' + "</div></article>";
      } else {
        list = [1, 2, 3].map(function () { return '<span class="pi ghost"><span class="sk"><b></b><b></b></span></span>'; }).join("");
        body = '<article class="pd soonpane"><h2>Projects coming soon</h2><p>Projects for this field are on the way.</p><div class="sk" style="max-width:360px;margin:24px auto 0"><b></b><b></b><b></b></div></article>';
      }
      wp.innerHTML = '<div class="wrap workpage"><a class="back" href="index.html#work">← Back to portfolio</a>' + (tabsH ? '<div class="tabs" role="tablist" aria-label="Fields">' + tabsH + "</div>" : "") + '<header class="fhead"><span class="eyebrow mono">See my work</span><h1 class="ftitle">' + esc(f.label) + "</h1>" +
        (f.tagline ? '<p class="role">' + esc(f.tagline) + "</p>" : "") + '</header><div class="wk"><div class="plist" role="navigation" aria-label="Projects">' + list + "</div>" + body + '</div><p class="meta" style="margin-top:28px">' + esc(C.work.note) + "</p></div>";
      tilt(wp.querySelector(".stage"), 6);
      var on = wp.querySelector(".pi.on"), pl = wp.querySelector(".plist");
      if (on && pl && pl.scrollWidth > pl.clientWidth) { pl.scrollLeft = on.offsetLeft - (pl.clientWidth - on.offsetWidth) / 2; }
      if (again) { var wk = wp.querySelector(".wk"); if (wk) { window.scrollTo({ top: wk.getBoundingClientRect().top + window.pageYOffset - 84, behavior: "smooth" }); } }
    };
    document.addEventListener("keydown", function (e) {
      var s = state(), n = s.f.items.length;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || n < 2 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) { return; }
      location.hash = s.f.id + "/" + s.f.items[(s.i + (e.key === "ArrowRight" ? 1 : n - 1)) % n].id;
    });
    window.addEventListener("hashchange", function () { show(true); });
    show();
  }

  function pHead(kicker, title, sub) {
    return '<header class="fhead"><span class="eyebrow mono">' + esc(kicker) + '</span><h1 class="ftitle">' + esc(title) + "</h1>" + (sub ? '<p class="role">' + esc(sub) + "</p>" : "") + "</header>";
  }
  function tagsH(a) { return '<div class="tags">' + a.map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("") + "</div>"; }
  function filterTabs(list, onPick) {
    var bs = [].slice.call(document.querySelectorAll(".tab[data-g]"));
    bs.forEach(function (b) {
      b.addEventListener("click", function () {
        bs.forEach(function (o) { o.setAttribute("aria-selected", o === b); });
        onPick(b.getAttribute("data-g"));
      });
    });
  }
  function tabsH(list) {
    return '<div class="tabs" role="tablist">' + list.map(function (f, n) { return '<button class="tab" role="tab" data-g="' + f.id + '" aria-selected="' + (n === 0) + '">' + esc(f.label) + "</button>"; }).join("") + "</div>";
  }

  if (page === "education") {
    var E = C.education;
    put("pg", '<div class="wrap workpage">' + pHead("Education", E.heading, E.tagline) + '<h2 class="sr">Degrees</h2><div class="tl3">' + E.degrees.map(function (d) {
      return '<div class="reveal"><article class="tcard">' + (d.period ? '<span class="eyebrow mono">' + esc(d.period) + "</span>" : "") + "<h3>" + esc(d.name) + '</h3><p class="meta">' + esc(d.org) + "</p>" +
        (d.grade ? '<span class="gpa">' + esc(d.grade) + "</span>" : "") + (d.note ? "<p>" + esc(d.note) + "</p>" : "") + "</article></div>";
    }).join("") + '</div><h2 class="sech">' + esc(E.projectsHeading) + '</h2><div class="grid pgrid">' + E.projects.map(function (x) {
      return '<article class="card reveal"><span class="eyebrow mono">' + esc(x.period) + " · " + esc(x.org) + "</span><h3>" + esc(x.title) + '</h3><p style="margin-top:8px;color:var(--mu)">' + esc(x.summary) + "</p>" + ul(x.highlights) + tagsH(x.tags) + "</article>";
    }).join("") + '</div><h2 class="sech" style="margin-top:44px">' + esc(E.activitiesHeading) + '</h2><div class="chips reveal">' + E.activities.map(function (a) {
      return '<span class="chip">' + esc(a.title) + " · " + esc(a.role) + (a.period ? " · " + esc(a.period) : "") + "</span>";
    }).join("") + "</div></div>");
  }

  if (page === "experience") {
    var X = C.experience;
    var drawX = function (g) {
      var box = $("#xlist");
      box.className = ""; void box.offsetWidth; box.className = "tl3";
      box.innerHTML = X.items.filter(function (i) { return g === "all" || i.group === g; }).map(function (i) {
        return '<article class="tcard"><div class="xhead">' + logoTile(i.org, "md") + '<div><span class="eyebrow mono">' + esc(i.period) + (i.current ? ' <b class="now">Current</b>' : "") + "</span><h3>" + esc(i.role) + '</h3><p class="meta">' + esc(i.org) + " · " + esc(i.place) + "</p></div></div>" + ul(i.points) + tagsH(i.tags) + "</article>";
      }).join("");
    };
    put("pg", '<div class="wrap workpage">' + pHead("Experience", X.heading, X.tagline) + (X.note ? '<p class="meta" style="margin:-16px 0 20px">' + esc(X.note) + ' <a href="' + esc(X.noteLink.href) + '">' + esc(X.noteLink.label) + "</a>.</p>" : "") + tabsH(X.filters) + '<h2 class="sr">Roles</h2><div class="tl3" id="xlist"></div></div>');
    drawX("all");
    filterTabs(X.filters, drawX);
  }

  if (page === "skills") {
    var S = C.skills, sf = [{ id: "all", label: "All skills" }].concat(S.groups.map(function (g) { return { id: g.id, label: g.label }; }));
    var drawS = function (g) {
      var box = $("#slist");
      box.className = ""; void box.offsetWidth; box.className = "slist";
      box.innerHTML = S.groups.filter(function (x) { return g === "all" || x.id === g; }).map(function (x) {
        return '<section class="sgroup"><h3>' + esc(x.label) + "<small>" + x.list.length + '</small></h3><div class="chips">' + x.list.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</div></section>";
      }).join("");
    };
    put("pg", '<div class="wrap workpage">' + pHead("Skills", S.heading, S.tagline) + tabsH(sf) + '<h2 class="sr">Skill groups</h2><div class="slist" id="slist"></div></div>');
    drawS("all");
    filterTabs(sf, drawS);
  }

  if (page === "certs") {
    var K = C.certs;
    put("pg", '<div class="wrap workpage">' + pHead("Credentials", K.heading, K.tagline) + '<h2 class="sr">Certificates</h2><div class="fields certgrid">' + K.items.map(function (c) {
      return '<div class="fw reveal"><article class="field cert tilt"><div class="seal"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/></svg></div>' +
        "<h3>" + esc(c.title) + '</h3><p class="meta">' + esc(c.issuer) + " · Issued " + esc(c.issued) + "</p>" + (c.about ? '<p class="cdesc">' + esc(c.about) + "</p>" : "") + (c.skills.length ? '<span class="sklab mono">Skills covered</span>' + tagsH(c.skills) : "") +
        (c.url ? '<a class="btn pri" href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">View credential</a>' : "") + "</article></div>";
    }).join("") + '</div><div class="cta"><a class="btn" href="' + esc(C.contact.linkedin) + '" target="_blank" rel="noopener noreferrer">See all on LinkedIn</a></div></div>');
    [].forEach.call(document.querySelectorAll(".cert"), function (c) { tilt(c, 7); });
  }

  /* smooth fade-and-slide between the home page and the work page */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!a || reduce || e.metaKey || e.ctrlKey || e.shiftKey || e.button) { return; }
    var h = a.getAttribute("href") || "", cur = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") + ".html";
    if (!/^(index|work|education|experience|skills|certifications)\.html/.test(h) || h.split("#")[0] === cur) { return; }
    e.preventDefault();
    document.body.classList.add("leave");
    setTimeout(function () { location.href = h; }, 320);
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { document.body.classList.remove("leave"); } });

  if (!reduce) {
    put("impact", '<div class="wrap">' + head(C.impact.heading, "", C.impact.eyebrow) + '<div class="rstat reveal" aria-hidden="true"><b class="rs-num"></b><p class="rs-lbl"><span id="rl"></span><b class="caret"></b></p><div class="rs-dots">' + C.impact.items.map(function () { return "<i></i>"; }).join("") + '</div></div><ul class="sr">' + C.impact.items.map(function (i) { return "<li>" + esc(i.value + " " + i.label) + "</li>"; }).join("") + "</ul></div>");
    statLoop(C.impact.items);
  } else put("impact", '<div class="wrap">' + head(C.impact.heading, "", C.impact.eyebrow) + '<div class="grid">' + C.impact.items.map(function (i) {
    var ring = i.pct ? '<svg class="ring" viewBox="0 0 96 96" aria-hidden="true"><circle class="t" cx="48" cy="48" r="42"/><circle class="f" cx="48" cy="48" r="42" transform="rotate(-90 48 48)" style="--d:' + (i.pct * 2.64) + '"/></svg>' : "";
    return '<div class="card imp reveal">' + ring + "<div><b>" + esc(i.value) + "</b><span>" + esc(i.label) + "</span></div></div>";
  }).join("") + "</div></div>");

  put("focus", '<div class="wrap">' + head(C.focus.heading, "", C.focus.eyebrow) + '<div class="grid">' + C.focus.items.map(function (i) {
    return '<div class="card focus reveal"><div class="ico"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[i.icon] + "</svg></div><h3>" + esc(i.title) + "</h3><p>" + esc(i.text) + "</p></div>";
  }).join("") + "</div></div>");

  put("process", '<div class="wrap">' + head(C.process.heading, "", C.process.eyebrow) + '<div class="steps">' + C.process.steps.map(function (s, n) {
    return '<div class="step reveal"><i>' + (n + 1) + "</i><h3>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></div>";
  }).join("") + "</div></div>");

  put("path", '<div class="wrap">' + head(C.explore.heading, C.explore.intro, C.explore.eyebrow) + '<div class="fields">' + C.explore.items.map(function (e) {
    return '<div class="fw reveal"><a class="field sm tilt" href="' + esc(e.href) + '"><span class="fn mono">' + esc(e.n) + "</span><h3>" + esc(e.title) + "</h3><p>" + esc(e.text) + '</p><span class="go">Open <i>→</i></span></a></div>';
  }).join("") + "</div></div>");
  [].forEach.call(document.querySelectorAll("a.field.sm"), function (c) { tilt(c, 7); });
  put("tools", '<div class="wrap">' + head(C.tools.heading, "", C.tools.eyebrow) + '<div class="two">' + C.tools.groups.map(function (g) {
    return '<div class="reveal"><h3 class="meta" style="margin-bottom:8px">' + esc(g.name) + '</h3><div class="chips">' + g.list.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</div></div>";
  }).join("") + "</div></div>");

  var k = C.contact, links = [];
  if (k.email) { links.push('<a class="btn pri" href="mailto:' + esc(k.email) + '">Email me</a>'); }
  if (k.linkedin) { links.push('<a class="btn" href="' + esc(k.linkedin) + '" target="_blank" rel="noopener noreferrer">LinkedIn</a>'); }
  if (k.github) { links.push('<a class="btn" href="' + esc(k.github) + '" target="_blank" rel="noopener noreferrer">GitHub</a>'); }
  put("contact", '<div class="wrap reveal"><div class="cta-card' + (C.profile.photo ? " has-photo" : "") + '">' + (C.profile.photo ? '<figure class="ct-photo">' + frameH("210px", false, true) + "</figure>" : "") + '<div class="sec-eyebrow">' + esc(k.eyebrow || "Contact") + "</div><h2>" + esc(k.heading) + '</h2><p class="sub">' + esc(k.intro) + "</p>" +
    (k.email ? '<button class="mailcopy" type="button" data-mail="' + esc(k.email) + '" aria-label="Copy email address"><span class="mc-addr mono">' + esc(k.email) + '</span><span class="mc-act">Copy</span></button><span class="sr" id="copied" aria-live="polite"></span>' : "") +
    '<div class="cta" style="margin-top:22px">' + links.join("") + "</div>" + (k.note ? '<p class="meta mono" style="margin-top:22px">' + esc(k.note) + "</p>" : "") + "</div></div>");
  var mc = $(".mailcopy");
  if (mc) {
    mc.addEventListener("click", function () {
      var t = mc.getAttribute("data-mail"), act = mc.querySelector(".mc-act"), live = $("#copied");
      function done() { act.textContent = "Copied"; mc.classList.add("ok"); if (live) { live.textContent = "Email address copied"; } setTimeout(function () { act.textContent = "Copy"; mc.classList.remove("ok"); }, 1800); }
      function fallback() { var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) {} document.body.removeChild(ta); }
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, fallback); } else { fallback(); }
    });
  }
  var yr = Math.max((C.footer && C.footer.year) || 0, new Date().getFullYear());
  $("#footer").innerHTML = '<div class="wrap foot-in"><div><a class="logo" href="' + base + '#hero">' + esc(p.short) + '<span>.</span></a><p class="meta">© ' + yr + " " + esc(p.name) + " · " + esc(p.location) + '</p></div><button class="totop" type="button">Back to top ↑</button></div>';
  $(".totop").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });

  var root = document.documentElement, tb = $("#theme");
  function setTheme(t) {
    root.setAttribute("data-theme", t);
    tb.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
    try { localStorage.setItem("theme", t); } catch (e) {}
  }
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  setTheme(saved === "light" ? "light" : "dark");
  tb.addEventListener("click", function () { setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark"); });

  var bg = $("#burger"), menu = $("#menu");
  function closeMenu() { menu.classList.remove("open"); document.body.classList.remove("menu-open"); bg.setAttribute("aria-expanded", "false"); }
  window.addEventListener("resize", function () { if (window.innerWidth > 820) { closeMenu(); } });
  bg.addEventListener("click", function () { var o = menu.classList.toggle("open"); document.body.classList.toggle("menu-open", o); bg.setAttribute("aria-expanded", o); });
  menu.addEventListener("click", closeMenu);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeMenu(); } });

  var navEl = $("#nav");
  function onScroll() { navEl.classList.toggle("scrolled", window.pageYOffset > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  [].forEach.call(document.querySelectorAll(".fields,.grid,.steps,.two"), function (g) {
    [].forEach.call(g.children, function (c, i) { if (c.classList.contains("reveal")) { c.style.setProperty("--d", (i * 0.07).toFixed(2) + "s"); } });
  });
  var els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); (function (t) { setTimeout(function () { t.style.removeProperty("--d"); }, 1400); })(x.target); } });
    }, { threshold: 0.12 });
    [].forEach.call(els, function (e) { io.observe(e); });
  } else {
    [].forEach.call(els, function (e) { e.classList.add("in"); });
  }
})();
