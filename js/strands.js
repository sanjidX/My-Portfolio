/* The data strands behind the home hero: fibres of light that enter as one bundle at the left, fan out behind the ID card and gather into
   a bright knot where the visitor points. They are streams of data. A light packet that passes through the knot, or is hit by the pulse a
   click sends out, gets labeled: it turns from a dim warm white to mint.
   Settings: hero.strands in js/content.js. Plain WebGL, no libraries. With reduced motion or data saver the strands are drawn once and
   stay still; without WebGL the same still shapes are drawn on a 2D canvas. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, hx = doc.getElementById("hx");
  var S = ((window.PORTFOLIO || {}).hero || {}).strands;
  var canvas = hx && hx.querySelector(".hx-strands");
  if (!canvas || !S || !S.enabled) { return; }

  var TAU = Math.PI * 2;
  var FLOATS = 9; /* per vertex: position 2, normal 2, side, palette position, brightness, width, packet label */
  var wideQ = window.matchMedia("(min-width: 1000px)"), cn = navigator.connection;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!(cn && cn.saveData);

  var W = 0, H = 0, dpr = 1, wide = wideQ.matches;
  var strands = [], M = 0, verts = null, lite = false;
  var card = { x: 0, y: 0, w: 0, h: 0 }, srcY = 0, endTop = 0, endBottom = 0, floorY = null;
  var PAL, TEXT;
  var A = { x: 0, y: 0, s: 0.55, invR2: 1 };               /* the attractor: where the knot is, and how strong */
  var ptr = { x: 0, y: 0, at: -1e9 }, dragging = false, pulses = [];
  var time = 0, raf = 0, last = 0, onScreen = false, light = false, shown = false;
  var pace = { skip: 30, sum: 0, n: 0 };
  var gl = null, G = null;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  /* ---------- colours, read from the CSS ---------- */
  function readColours() {
    var probe = doc.createElement("canvas").getContext("2d"), css = window.getComputedStyle(root);
    function colour(name, fallback) {
      probe.fillStyle = fallback;
      probe.fillStyle = css.getPropertyValue(name).trim() || fallback;
      var v = probe.fillStyle;
      if (v.charAt(0) === "#") { return [1, 3, 5].map(function (i) { return parseInt(v.substr(i, 2), 16) / 255; }); }
      return v.match(/[\d.]+/g).slice(0, 3).map(function (n) { return n / 255; });
    }
    PAL = [colour("--ac", "#6fe3a9"), colour("--ac2", "#53d0c4"), colour("--glow2", "#708aff")]; /* mint, teal, indigo */
    TEXT = colour("--tx", "#f2efe7");
  }

  /* ---------- layout: the strands follow the hero as it is laid out ---------- */
  function measure() {
    var hr = hx.getBoundingClientRect();
    function box(sel) {
      var e = hx.querySelector(sel);
      if (!e) { return null; }
      var r = e.getBoundingClientRect();
      return { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height };
    }
    W = hx.clientWidth;
    H = hx.clientHeight;
    wide = wideQ.matches;
    card = box(".ly-view") || box(".hx-fig") || { x: W * 0.6, y: 0, w: W * 0.4, h: H };
    if (wide) {
      /* the bundle enters between the menu and the location chip (kept above the chip in short windows) */
      var chip = box(".hero-k");
      srcY = H * 0.15;
      if (chip) { srcY = Math.max(8, Math.min(srcY, chip.y - 18)); }
      endTop = card.y - H * 0.04;
      endBottom = card.y + card.h;
      floorY = null;
    } else {
      /* one column: the bundle enters level with the card, and nothing rises above the last row of links */
      var links = box(".hero-links") || box(".hx-main");
      srcY = endTop = card.y;
      endBottom = card.y + card.h;
      floorY = links ? links.y + links.h + 10 : null;
    }
  }

  function makeStrands() {
    var c = (wide ? S.desktop : S.phone) || {};
    var n = clamp(Math.round(c.strands || (wide ? 46 : 26)), 2, 120), i, k, seed = 9137;
    function rnd() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
    M = clamp(Math.round(c.points || (wide ? 60 : 40)), 8, 160);
    strands = [];
    for (i = 0; i < n; i++) {
      k = i / (n - 1);
      var s = {
        end: clamp(k + (rnd() - 0.5) * 0.06, 0, 1),                                       /* where it ends, top to bottom */
        pal: clamp(k + (rnd() - 0.5) * 0.35, 0, 1),                                       /* its colour: mint, through teal, to indigo */
        a1: 0.03 + rnd() * 0.05, f1: 0.6 + rnd() * 0.7, p1: rnd() * TAU, v1: 0.3 + rnd() * 0.45,  /* two waves of its own */
        a2: 0.01 + rnd() * 0.03, f2: 1.5 + rnd() * 1.4, p2: rnd() * TAU, v2: 0.55 + rnd() * 0.7,
        w: 0.6 + rnd() * 0.9,
        b: 0.2 + Math.pow(rnd(), 1.7) * 0.7,
        lane: rnd() - 0.5,                                                                /* its place inside the bundle */
        pk: rnd() * 1.3 - 0.25, pv: 0.09 + rnd() * 0.12, lab: false, la: 0                /* its packet: place, speed, labeled */
      };
      ["rx", "ry", "ox", "oy", "vx", "vy", "x", "y"].forEach(function (key) { s[key] = new Float32Array(M); });
      strands.push(s);
    }
    if (lite) { halve(); }
    verts = new Float32Array(strands.length * (2 * M + 2) * FLOATS);
  }
  function halve() { strands = strands.filter(function (s, i) { return i % 2 === 0; }); }

  /* ---------- physics ---------- */
  /* the rest shape: one shared source on the left, spreading to the strand's own end; the waves grow as it spreads */
  function shape(s, t) {
    var to = endTop + s.end * (endBottom - endTop), j, u, f, from, wave;
    var src = srcY + H * (0.007 * Math.sin(t * 0.37) + 0.004 * Math.sin(t * 0.83));
    var spread = Math.min(18, H * 0.02);
    for (j = 0; j < M; j++) {
      u = j / (M - 1);
      f = wide ? smoothstep((u - 0.38) / 0.5) : smoothstep(u / 0.7);
      from = src + spread * (s.lane + 0.3 * Math.sin(u * 15 + s.p2 - t * 0.7));
      wave = s.a1 * Math.sin(TAU * s.f1 * u + s.p1 - t * s.v1) + s.a2 * Math.sin(TAU * s.f2 * u + s.p2 - t * s.v2);
      s.rx[j] = W * (-0.1 + 1.18 * u);
      s.ry[j] = from + (to - from) * f + wave * H * f;
    }
  }
  /* a spring home, a Gaussian pull toward the attractor and a swirl around it; both ends stay pinned */
  function push(s, h, damp) {
    var j, ox, oy, dx, dy, g, vx, vy;
    for (j = 1; j < M - 1; j++) {
      ox = s.ox[j];
      oy = s.oy[j];
      dx = A.x - (s.rx[j] + ox);
      dy = A.y - (s.ry[j] + oy);
      g = Math.exp(-(dx * dx + dy * dy) * A.invR2) * A.s;
      vx = (s.vx[j] + (-9 * ox + g * (13 * dx - 2.6 * dy)) * h) * damp;
      vy = (s.vy[j] + (-9 * oy + g * (13 * dy + 2.6 * dx)) * h) * damp;
      s.vx[j] = vx;
      s.vy[j] = vy;
      s.ox[j] = ox + vx * h;
      s.oy[j] = oy + vy * h;
    }
  }
  /* one Laplacian pass over the displacement, so the rest shape itself is never flattened */
  function relax(s, along, across) {
    var px = s.ox[0], py = s.oy[0], j, cx, cy;
    for (j = 1; j < M - 1; j++) {
      cx = s.ox[j];
      cy = s.oy[j];
      s.ox[j] = cx + along * ((px + s.ox[j + 1]) / 2 - cx);
      s.oy[j] = cy + across * ((py + s.oy[j + 1]) / 2 - cy);
      px = cx;
      py = cy;
    }
  }
  function place(s) {
    var j, y, K = 18;
    for (j = 0; j < M; j++) {
      s.x[j] = s.rx[j] + s.ox[j];
      y = s.ry[j] + s.oy[j];
      if (floorY !== null && y < floorY + K) { y = floorY + K * Math.exp((y - floorY - K) / K); } /* a soft floor under the links */
      s.y[j] = y;
    }
  }
  /* the wandering path: around the edges of the ID card, so the knot peeks out from behind it */
  function wander(t) {
    var a = t * 0.34 + 0.7 * Math.sin(t * 0.17) + 2.4, c = Math.cos(a), s = Math.sin(a), k = 1 + 0.1 * Math.sin(t * 0.53);
    return {
      x: clamp(card.x + card.w * (0.5 + 0.41 * k * (c < 0 ? -1 : 1) * Math.sqrt(Math.abs(c))), 0, W),
      y: clamp(card.y + card.h * (0.52 + 0.32 * k * (s < 0 ? -1 : 1) * Math.sqrt(Math.abs(s))), 0, H)
    };
  }
  function steer(dt, now) {
    var held = !dragging && now - ptr.at < 3500, to = held ? ptr : wander(time);
    var k = 1 - Math.exp(-(held ? 9 : 1.6) * dt), R = 0.22 * Math.min(W, H);
    A.x += (to.x - A.x) * k;
    A.y += (to.y - A.y) * k;
    A.s += ((held ? 1 : 0.55) - A.s) * (1 - Math.exp(-3 * dt));
    A.invR2 = 1 / (R * R);
  }
  /* each strand carries one packet. It is labeled by the knot or a pulse, and stays labeled to the end of its strand */
  function travel(s, dt) {
    s.pk += s.pv * dt;
    if (s.pk > 1.04) { s.pk = -0.04 - Math.random() * 0.3; s.lab = false; s.la = 0; }
    if (!s.lab && s.pk > 0 && s.pk < 1) {
      var f = s.pk * (M - 1), j = Math.min(M - 2, Math.floor(f)), t = f - j;
      var x = s.x[j] + (s.x[j + 1] - s.x[j]) * t, y = s.y[j] + (s.y[j + 1] - s.y[j]) * t;
      var dx = x - A.x, dy = y - A.y, knot = 0.08 * Math.min(W, H);
      if (dx * dx + dy * dy < knot * knot || pulses.some(function (q) { return Math.abs(Math.sqrt((x - q.x) * (x - q.x) + (y - q.y) * (y - q.y)) - q.r) < q.band; })) { s.lab = true; }
    }
    if (s.lab && s.la < 1) { s.la = Math.min(1, s.la + dt * 8); }
  }
  function step(dt, now) {
    var damp = Math.exp(-4.2 * dt / 2), along = 1 - Math.pow(0.9, dt * 60), across = 1 - Math.pow(0.75, dt * 60), i, q, age;
    steer(dt, now);
    /* a click pulse: a ring moving out at 55% of the width a second, gone after about two seconds */
    for (i = pulses.length - 1; i >= 0; i--) {
      q = pulses[i];
      age = time - q.born;
      if (age >= 2) { pulses.splice(i, 1); continue; }
      q.r = 0.55 * W * age;
      q.band = Math.max(18, W * 0.018);
      q.power = Math.pow(1 - age / 2, 1.3);
    }
    strands.forEach(function (s) {
      shape(s, time);
      push(s, dt / 2, damp);
      push(s, dt / 2, damp);
      relax(s, along, across);
      place(s);
      travel(s, dt);
    });
  }

  /* ---------- one triangle strip for all strands, joined by degenerate vertices ---------- */
  function build(live) {
    var v = verts, n = 0, knot = 0.07 * Math.min(W, H), invK = 1 / (knot * knot), i, j, k;
    for (i = 0; i < strands.length; i++) {
      var s = strands[i];
      for (j = 0; j < M; j++) {
        var u = j / (M - 1), x = s.x[j], y = s.y[j], a = j ? j - 1 : 0, z = j < M - 1 ? j + 1 : j;
        var tx = s.x[z] - s.x[a], ty = s.y[z] - s.y[a], len = Math.sqrt(tx * tx + ty * ty) || 1, nx = -ty / len, ny = tx / len;
        var spreadOut = wide ? smoothstep((u - 0.38) / 0.35) : smoothstep(u / 0.5);
        var bright = s.b * (0.55 + 0.45 * spreadOut), lab = 0; /* a little dimmer where all of them lie together, so the bundle keeps its colour */
        if (live) {
          var dx = x - A.x, dy = y - A.y;
          bright += 1.5 * A.s * Math.exp(-(dx * dx + dy * dy) * invK);
          var d = u - s.pk;
          if (d > -0.16 && d < 0.05) {
            var w = d < 0 ? 0.052 : 0.015, g = Math.exp(-(d * d) / (w * w)); /* a short tail behind */
            bright += g * (0.55 + 0.75 * s.la);
            lab = g * (2 * s.la - 1); /* below zero: not yet labeled; above: labeled */
          }
          for (k = 0; k < pulses.length; k++) {
            var q = pulses[k], r = (Math.sqrt((x - q.x) * (x - q.x) + (y - q.y) * (y - q.y)) - q.r) / q.band;
            if (r * r < 6) { bright += 1.1 * q.power * Math.exp(-r * r); }
          }
        }
        bright *= smoothstep(u / 0.08) * smoothstep((1 - u) / 0.12);
        for (k = -1; k <= 1; k += 2) {
          var again = (j === 0 && k === -1) || (j === M - 1 && k === 1) ? 2 : 1; /* the first and last vertex twice */
          while (again--) {
            v[n++] = x; v[n++] = y; v[n++] = nx; v[n++] = ny; v[n++] = k; v[n++] = s.pal; v[n++] = bright; v[n++] = s.w; v[n++] = lab;
          }
        }
      }
    }
    return n / FLOATS;
  }

  /* ---------- WebGL: two additive passes (a wide faint glow, a bright core), then bloom where float targets exist ---------- */
  var LINE_VS = "attribute vec2 p;attribute vec2 n;attribute vec4 d;attribute float l;uniform vec2 size;uniform float scale;" +
    "varying float vSide;varying float vPal;varying float vBright;varying float vLab;" +
    "void main(){vec2 q=p+n*d.x*d.w*scale;vSide=d.x;vPal=d.y;vBright=d.z;vLab=l;gl_Position=vec4(q.x/size.x*2.0-1.0,1.0-q.y/size.y*2.0,0.0,1.0);}";
  var LINE_FS = "precision mediump float;uniform vec3 c0,c1,c2,tx,lc;uniform float gain,white;" +
    "varying float vSide;varying float vPal;varying float vBright;varying float vLab;" +
    "void main(){float s2=vSide*vSide;vec3 c=vPal<0.5?mix(c0,c1,vPal*2.0):mix(c1,c2,vPal*2.0-1.0);" +
    "c=mix(c,tx,clamp(-vLab*1.5,0.0,1.0));c=mix(c,lc,clamp(vLab*1.5,0.0,1.0));c=mix(c,vec3(1.0),white*exp(-14.0*s2));" +
    "c*=exp(-2.6*s2)*vBright*gain;gl_FragColor=vec4(c,max(c.r,max(c.g,c.b)));}"; /* premultiplied: alpha is the brightest channel */
  var QUAD_VS = "attribute vec2 p;varying vec2 uv;void main(){uv=p*0.5+0.5;gl_Position=vec4(p,0.0,1.0);}";
  var HEAD = "precision mediump float;uniform mediump sampler2D tex;uniform vec2 px;varying vec2 uv;";
  var DOWN_FS = HEAD + "void main(){gl_FragColor=0.25*(texture2D(tex,uv-px)+texture2D(tex,uv+px)+texture2D(tex,uv+vec2(px.x,-px.y))+texture2D(tex,uv+vec2(-px.x,px.y)));}"; /* box */
  var UP_FS = HEAD + "void main(){vec4 s=texture2D(tex,uv)*4.0;" + /* tent */
    "s+=(texture2D(tex,uv+vec2(px.x,0.0))+texture2D(tex,uv-vec2(px.x,0.0))+texture2D(tex,uv+vec2(0.0,px.y))+texture2D(tex,uv-vec2(0.0,px.y)))*2.0;" +
    "s+=texture2D(tex,uv-px)+texture2D(tex,uv+px)+texture2D(tex,uv+vec2(px.x,-px.y))+texture2D(tex,uv+vec2(-px.x,px.y));gl_FragColor=s/16.0;}";
  var OUT_FS = "precision mediump float;uniform mediump sampler2D tex;uniform mediump sampler2D halo;uniform float amount;varying vec2 uv;" +
    "void main(){vec3 x=texture2D(tex,uv).rgb+texture2D(halo,uv).rgb*amount;vec3 c=pow(1.0-exp(-1.25*x),vec3(1.0/2.2));" +
    "c=clamp(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5)/255.0,0.0,1.0);" +
    "float a=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c,vec3(a)),a);}";

  function program(vs, fs, attribs) {
    var p = gl.createProgram(), u = {}, i, n;
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) {
      var sh = gl.createShader(x[0]);
      gl.shaderSource(sh, x[1]);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
    });
    attribs.forEach(function (a, k) { gl.bindAttribLocation(p, k, a); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { throw new Error("strands: shader failed"); }
    n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p: p, u: u };
  }
  function setupGL() {
    var opt = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
    try {
      var two = canvas.getContext("webgl2", opt);
      gl = two || canvas.getContext("webgl", opt);
      if (!gl) { return false; }
      G = {
        line: program(LINE_VS, LINE_FS, ["p", "n", "d", "l"]),
        lines: gl.createBuffer(), quad: gl.createBuffer(), scene: null, mips: [],
        bloom: !!(two && (gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float")))
      };
      if (G.bloom) {
        G.down = program(QUAD_VS, DOWN_FS, ["p"]);
        G.up = program(QUAD_VS, UP_FS, ["p"]);
        G.out = program(QUAD_VS, OUT_FS, ["p"]);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, G.quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      return true;
    } catch (e) { gl = null; return false; }
  }
  function target(w, h) {
    var t = { w: w, h: h, tex: gl.createTexture(), fbo: gl.createFramebuffer() };
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    t.ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    return t;
  }
  function dropTargets() {
    [G.scene].concat(G.mips).forEach(function (t) { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); } });
    G.scene = null;
    G.mips = [];
  }
  /* the half-float scene and six bloom levels, the first at half size */
  function makeTargets() {
    dropTargets();
    if (!G.bloom) { return; }
    var w = canvas.width, h = canvas.height, i;
    G.scene = target(w, h);
    for (i = 0; i < 6; i++) {
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
      G.mips.push(target(w, h));
    }
    if (!G.scene.ok) { G.bloom = false; dropTargets(); }
  }
  function pass(prog, src, dst) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fbo : null);
    gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
    gl.useProgram(prog.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(prog.u.tex, 0);
    if (prog.u.px) { gl.uniform2f(prog.u.px, 1 / src.w, 1 / src.h); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function render(count) {
    var L = G.line, i;
    function set(u, c) { /* bloom adds light in linear space; drawing straight to the canvas uses the colours as they are */
      if (G.bloom) { gl.uniform3f(u, Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2)); } else { gl.uniform3f(u, c[0], c[1], c[2]); }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.bloom ? G.scene.fbo : null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(L.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.lines);
    gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, count * FLOATS), gl.DYNAMIC_DRAW);
    [[2, 0], [2, 2], [4, 4], [1, 8]].forEach(function (a, k) {
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, a[0], gl.FLOAT, false, FLOATS * 4, a[1] * 4);
    });
    gl.uniform2f(L.u.size, W, H);
    set(L.u.c0, PAL[0]); set(L.u.c1, PAL[1]); set(L.u.c2, PAL[2]);
    set(L.u.tx, mix([0, 0, 0], TEXT, 0.85)); /* an unlabeled packet: a dim warm white */
    set(L.u.lc, PAL[0]);                    /* a labeled one: mint */
    gl.uniform1f(L.u.scale, 5); gl.uniform1f(L.u.gain, 0.035); gl.uniform1f(L.u.white, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);
    gl.uniform1f(L.u.scale, 1.2); gl.uniform1f(L.u.gain, 0.75); gl.uniform1f(L.u.white, 0.14);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);
    if (!G.bloom) { return; }

    for (i = 1; i < 4; i++) { gl.disableVertexAttribArray(i); }
    gl.bindBuffer(gl.ARRAY_BUFFER, G.quad);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.BLEND);
    for (i = 0; i < 6; i++) { pass(G.down, i ? G.mips[i - 1] : G.scene, G.mips[i]); }
    gl.enable(gl.BLEND);
    for (i = 5; i > 0; i--) { pass(G.up, G.mips[i], G.mips[i - 1]); }
    gl.disable(gl.BLEND);
    gl.useProgram(G.out.p);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, G.mips[0].tex);
    gl.uniform1i(G.out.u.halo, 1);
    gl.uniform1f(G.out.u.amount, 0.12);
    pass(G.out, G.scene, null);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  /* ---------- without WebGL: the same rest shapes on a 2D canvas ---------- */
  function draw2D() {
    var c = canvas.getContext("2d");
    if (!c) { return; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = "lighter";
    strands.forEach(function (s) {
      var col = s.pal < 0.5 ? mix(PAL[0], PAL[1], s.pal * 2) : mix(PAL[1], PAL[2], s.pal * 2 - 1), j;
      function rgba(a) { return "rgba(" + Math.round(col[0] * 255) + "," + Math.round(col[1] * 255) + "," + Math.round(col[2] * 255) + "," + a + ")"; }
      var a = 0.18 + s.b * 0.45, g = c.createLinearGradient(s.x[0], 0, s.x[M - 1], 0);
      g.addColorStop(0, rgba(0));
      g.addColorStop(0.09, rgba(a * 0.65));
      g.addColorStop(0.6, rgba(a));
      g.addColorStop(0.86, rgba(a));
      g.addColorStop(1, rgba(0));
      c.strokeStyle = g;
      c.lineWidth = s.w;
      c.shadowColor = rgba(a);
      c.shadowBlur = 6 * dpr;
      c.beginPath();
      c.moveTo(s.x[0], s.y[0]);
      for (j = 1; j < M; j++) { c.lineTo(s.x[j], s.y[j]); }
      c.stroke();
    });
  }

  /* ---------- drawing and the loop ---------- */
  function reveal() { /* fades in over 0.8s (css/style.css), with the scrim behind the text */
    if (!shown) { shown = true; canvas.classList.add("is-on"); hx.classList.add("has-strands"); }
  }
  function drawStill() {
    strands.forEach(function (s) { shape(s, 0); place(s); });
    if (gl) { render(build(false)); } else { draw2D(); }
    reveal();
  }
  function moving() { return !still && !!gl; }
  function active() { return moving() && onScreen && !light && !doc.hidden; }
  function frame(now) {
    raf = 0;
    if (!active()) { return; }
    var ms = last ? now - last : 0, dt = Math.min(ms || 16.7, 50) / 1000;
    last = now;
    time += dt;
    keepPace(ms);
    step(dt, now);
    render(build(true));
    reveal();
    raf = requestAnimationFrame(frame);
  }
  function kick() {
    if (!raf && active()) { last = 0; pace.skip = 30; pace.sum = pace.n = 0; raf = requestAnimationFrame(frame); }
  }
  function halt() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  /* a slow device (frames averaging over 20 ms for 3 s): half as many strands and no bloom */
  function keepPace(ms) {
    if (lite || !ms || ms > 250) { return; }
    if (pace.skip > 0) { pace.skip--; return; }
    pace.sum += ms;
    pace.n++;
    if (pace.sum < 3000) { return; }
    if (pace.sum / pace.n > 20) {
      lite = true;
      halve();
      dropTargets();
      G.bloom = false;
    }
    pace.sum = pace.n = 0;
  }
  /* measures again and sizes the canvas whenever the hero changes */
  function layout() {
    var was = wide;
    measure();
    if (!W || !H) { return; }
    if (!strands.length || was !== wide) { makeStrands(); }
    dpr = Math.min(window.devicePixelRatio || 1, wide ? 1.5 : 1.25);
    var w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      if (gl) { makeTargets(); }
    }
    if (!moving()) { drawStill(); } else if (shown && active()) { step(0, performance.now()); render(build(true)); }
  }
  /* a canvas that has had a WebGL context cannot draw in 2D: swap in a clean one */
  function freshCanvas() {
    var c = canvas.cloneNode(false);
    canvas.parentNode.replaceChild(c, canvas);
    canvas = c;
  }

  /* ---------- pointer: passive listeners only, so a swipe always scrolls the page ---------- */
  function listen() {
    var down = null;
    function at(e) { var r = hx.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    hx.addEventListener("pointermove", function (e) { var p = at(e); ptr.x = p.x; ptr.y = p.y; ptr.at = performance.now(); }, { passive: true });
    hx.addEventListener("pointerdown", function (e) {
      /* js/lanyard.js calls preventDefault only when a press takes hold of the card. While it is held, the knot wanders */
      var grabbed = e.defaultPrevented && !!e.target.closest(".ly-view");
      if (grabbed) { dragging = true; }
      down = { x: e.clientX, y: e.clientY, card: grabbed };
    }, { passive: true });
    function release() { dragging = false; }
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", release, { passive: true });
    /* a click on empty space sends a pulse; links, buttons and the ID card keep their own job */
    hx.addEventListener("click", function (e) {
      var d = down;
      down = null;
      if (!d || d.card || e.target.closest("a,button,input,select,textarea,label,summary,.ly-ui,.hx-card")) { return; }
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 12 || String(window.getSelection())) { return; }
      var p = at(e);
      pulses.push({ x: p.x, y: p.y, born: time, r: 0, band: 18, power: 1 });
      if (pulses.length > 4) { pulses.shift(); }
    }, { passive: true });
  }

  function init() {
    readColours();
    if (!setupGL()) { freshCanvas(); }
    if (gl) {
      canvas.addEventListener("webglcontextlost", function (e) {
        e.preventDefault();
        halt();
        gl = null;
        freshCanvas();
        layout();
      });
    }
    layout();
    var w = wander(0);
    A.x = w.x;
    A.y = w.y;

    /* the site is dark only: should the light theme ever be set, the strands go */
    new MutationObserver(function () {
      light = root.getAttribute("data-theme") === "light";
      canvas.style.display = light ? "none" : "";
      hx.classList.toggle("has-strands", shown && !light);
      if (light) { halt(); } else { kick(); }
    }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    var fig = hx.querySelector(".hx-fig");
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(layout);
      [hx, hx.querySelector(".hx-main"), fig].forEach(function (e) { if (e) { ro.observe(e); } });
    } else {
      window.addEventListener("resize", layout);
    }
    if (fig) { new MutationObserver(layout).observe(fig, { childList: true }); } /* the framed portrait took the card's place */

    if (!moving()) { return; }
    listen();
    /* no frames while less than a fifth of the hero is on screen, or the tab is hidden */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        onScreen = en[en.length - 1].intersectionRatio >= 0.2;
        if (onScreen) { kick(); } else { halt(); }
      }, { threshold: [0, 0.2] }).observe(hx);
    } else {
      onScreen = true;
      kick();
    }
    doc.addEventListener("visibilitychange", function () { if (doc.hidden) { halt(); } else { kick(); } });
  }

  /* ---------- start: after the ID card has loaded, or after 600 ms of idle time, so the strands never delay it ---------- */
  var started = false, watch = null;
  function begin() {
    if (started || root.getAttribute("data-theme") === "light") { return; }
    started = true;
    if (watch) { watch.disconnect(); }
    init();
  }
  function whenIdle() {
    setTimeout(function () {
      if (window.requestIdleCallback) { window.requestIdleCallback(begin, { timeout: 600 }); } else { begin(); }
    }, 600);
  }
  var cardBox = hx.querySelector(".hx-fig");
  if (cardBox && hx.querySelector(".ly")) {
    watch = new MutationObserver(function () {
      var ly = hx.querySelector(".ly");
      if (!ly || ly.classList.contains("is-3d")) { requestAnimationFrame(begin); }
    });
    watch.observe(cardBox, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  }
  if (doc.readyState === "complete") { whenIdle(); } else { window.addEventListener("load", whenIdle); }
})();
