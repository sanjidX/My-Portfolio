/* The ground of every page: a quiet galaxy with technology in it, behind the data strands and the content.
   - a nebula in the page's own colours, and a tilted spiral galaxy of small stars that turns very slowly;
   - technology in it: dotted orbits with a light running round each, streams of light that flow along the arms into the middle like data,
     and now and then a star that gets a label frame, like an object in an annotated picture.
   Scrolling flies slowly through it (near stars pass faster than far ones), the mouse shifts it a little and lights the space around it.
   Colours: --bg, --tx, --st1, --st2 and --st3 in css/style.css, so both themes follow (light on the dark page, ink on the light one).
   Speed: plain WebGL, drawn at the screen's own refresh rate. Only the nebula is costly per pixel, so it is worked out in a tiny picture
   (NEB pixels high) and enlarged; the stars never leave the graphics card, which moves them from the time alone. A machine that
   cannot keep up gets fewer pixels, then fewer stars, then a still picture. With reduced motion or data saver it is a still picture;
   without WebGL the soft light of .depth in css/style.css stands in.
   Settings: backdrop in js/content.js. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, body = doc.body, S = (window.PORTFOLIO || {}).backdrop, page = body.getAttribute("data-page");
  if (!S || !S.enabled || (S.pages || []).indexOf(page) < 0) { return; }
  var box = doc.createElement("div"), cv = doc.createElement("canvas");
  box.className = "depth"; box.setAttribute("aria-hidden", "true"); box.appendChild(cv);
  body.insertBefore(box, body.firstChild);
  var gl = null;
  try { gl = cv.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false }); } catch (e) {}
  if (!gl) { return; }
  var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!hp || !hp.precision) { return; }

  var small = window.matchMedia("(max-width: 999px)").matches, TAU = Math.PI * 2;
  var NEB = 128, WIND = 2.2;                       /* the nebula's height in pixels; how tightly the arms wind */
  var STARS = small ? 2000 : 4600;
  var XR = Math.max(1.35, window.screen.width / Math.max(1, window.screen.height) / 2 + 0.08), FT = 1.3, NT = 1.64;  /* half the width the sky covers, the heights after which the stars and the framed stars repeat */
  var FIELD = Math.round(310 * XR), FRAMES = Math.round(9 * XR); /* as many as the width needs */

  /* ---------- shaders. Positions are in screen heights from the middle of the screen, y up ---------- */
  /* G: the galaxy's middle (xy), size (z) and how far it has turned (w). O: its roll as cos and sin, how flat it lies (z), its strength (w) */
  var COMMON = "precision highp float;uniform float t,s,A;uniform vec4 G,O;uniform vec3 p;";
  var QUAD_VS = "attribute vec2 q;varying vec2 v;void main(){v=q*.5+.5;gl_Position=vec4(q,0.,1.);}";
  /* the nebula: how much there is of each colour (rgb) and of the galaxy's core (a), as square roots so dark tones stay smooth */
  var NEB_FS = COMMON + [
    "varying vec2 v;",
    "float h(vec2 i){i=fract(i*vec2(.1031,.1030));i+=dot(i,i.yx+33.33);return fract((i.x+i.y)*i.x*7.13);}",
    "float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);",
    " return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}",
    "float fbm(vec2 x){float r=0.,a=.53;for(int i=0;i<4;i++){r+=a*n(x);x=mat2(1.6,1.2,-1.2,1.6)*x+17.3;a*=.5;}return r;}",
    "void main(){",
    " vec2 u=(v-.5)*vec2(A,1.),x=u+vec2(31.,41.-s*.16)-p.xy*.02;",
    " float w=fbm(x*1.3+vec2(t*.012,-t*.009));",
    " float n1=fbm(x*1.7+w*1.9+vec2(-t*.010,t*.006)),n2=fbm(x*1.25-w*1.5+vec2(9.+t*.008,4.));",
    /* the galaxy: the same disc the stars lie on, seen from the same side */
    " vec2 d=u-G.xy;d=vec2(d.x*O.x+d.y*O.y,(d.y*O.x-d.x*O.y)/O.z)/G.z;",
    " float r=length(d)+.001,arm=.5+.5*cos(2.*(atan(d.y,d.x)-G.w+" + WIND.toFixed(2) + "*log(r)));",
    " float g=exp(-r*3.1)*(.22+.78*arm*arm)*(.35+1.1*n1)*O.w;",
    " float core=(exp(-r*r*70.)*.8+exp(-r*8.)*.55)*O.w;",
    " vec3 c=vec3(smoothstep(.46,.92,n1),smoothstep(.30,.95,w)*.55,smoothstep(.44,.90,n2));",
    " c=c*.62+g*vec3(.35,.75,1.05)+core*vec3(.1,.3,.25);",
    " gl_FragColor=sqrt(clamp(vec4(c,core),0.,1.));}"].join("\n");
  /* the nebula enlarged and coloured; a grain finer than one step of colour keeps it free of bands */
  var OUT_FS = "precision highp float;varying vec2 v;uniform sampler2D tex;uniform vec3 bg,a,b,c,tx,p;uniform float L,A;" + [
    "void main(){vec4 w=texture2D(tex,v);w*=w;vec2 u=(v-.5)*vec2(A,1.),m=u-p.xy;float lamp=p.z*exp(-dot(m,m)*9.);vec3 col;",
    " if(L<.5){col=bg*.72+(a*w.r*.17+b*w.g*.15+c*w.b*.24)*(1.+lamp*.7)+mix(b,tx,.6)*w.a*.32+b*lamp*.018;col*=1.-.28*dot(v-.5,v-.5)*2.;}",
    " else{col=mix(bg,vec3(1.),.35);col=mix(col,a,w.r*.16);col=mix(col,b,w.g*.11);col=mix(col,c,w.b*.19);col=mix(col,vec3(1.),w.a*.5+lamp*.12);}",
    " float gr=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;",
    " gl_FragColor=vec4(col+gr/255.,1.);}"].join("\n");
  /* every dot. e.w is its kind: 0 a star of the galaxy, 1 a dot of an orbit (both: distance, angle, height), 2 a star of the sky,
     3 a star that gets a label frame, 4 that frame (x, y), 5 a light flowing along an arm (the arm, how far behind). d: size, colour, phase, brightness */
  var PT_VS = COMMON + "\n#define WIND " + WIND.toFixed(2) + "\n" + "attribute vec4 e;attribute vec4 d;uniform float H;uniform vec3 a,b,c,tx;uniform float L;varying vec4 k;varying float f;" + [
    "void main(){vec2 u;float z=d.x,br=d.w,ph=d.z;f=0.;",
    " if(e.w<1.5||e.w>4.5){",
    "  float an=e.y+(e.w<.5?G.w:t*.012*(1.+ph)),ra=e.x,fl=0.;",
    "  if(e.w>4.5){fl=fract(t*.028+ph-e.y);ra=1.12*pow(1.-fl,1.4)+.012;an=e.x-WIND*log(ra)+G.w;}",
    "  vec2 q=ra*vec2(cos(an),sin(an))*G.z;q.y=q.y*O.z+e.z*G.z*sqrt(1.-O.z*O.z);",
    "  u=G.xy+vec2(q.x*O.x-q.y*O.y,q.x*O.y+q.y*O.x);br*=O.w;",
    "  if(e.w>4.5){br*=smoothstep(0.,.12,fl)*(1.-smoothstep(.88,.99,fl));}",
    "  else if(e.w<.5){br*=.8+.2*sin(t*.7+ph*40.);}",
    /* the light that runs round an orbit, with a long tail */
    "  else{float g=fract((t*.05*(1.-.5*ph)+ph)-e.y/6.2831853);br*=.55+3.2*exp(-g*16.);z*=1.+.7*exp(-g*30.);}",
    " }else if(e.w<2.5){",
    "  u=vec2(e.x,mod(e.y+s*(.06+.24*e.z)+.65,1.3)-.65)+p.xy*.018*e.z;br*=.72+.28*sin(t*(.4+.5*fract(ph*7.))+ph*6.28);",
    " }else{",
    "  u=vec2(e.x,mod(e.y+s*.34+.82,1.64)-.82)+.010*vec2(sin(t*.23+ph*6.28),cos(t*.19+ph*9.))+p.xy*.024;",
    "  vec2 m=u-p.xy;float near=p.z*exp(-dot(m,m)*22.);",
    "  if(e.w<3.5){br*=.75+.25*sin(t*.6+ph*6.28)+1.1*near;z*=1.+.35*near;}",
    "  else{f=1.;float o=smoothstep(.25,.8,sin(t*.22+ph*6.28));br*=max(o,near);z*=1.25-.25*max(o,near);}",
    " }",
    " vec3 col=d.y<.5?mix(a,b,d.y*2.):d.y<1.?mix(b,c,d.y*2.-1.):tx;",
    " br=min(br,1.);k=L<.5?vec4(col*br,0.):vec4(col*.62*br,br)*.8;",
    " gl_Position=vec4(u.x*2./A,u.y*2.,0.,1.);gl_PointSize=max(z*H,2.);}"].join("\n");
  var PT_FS = "precision mediump float;varying vec4 k;varying float f;" + [
    "void main(){vec2 q=gl_PointCoord*2.-1.;float m;",
    " if(f<.5){float r=dot(q,q);m=max(0.,1.-r);m*=m*(.45+.55*m);}",
    " else{q=abs(q);float x=max(q.x,q.y);m=smoothstep(.76,.84,x)*(1.-smoothstep(.90,.98,x))*smoothstep(.42,.50,min(q.x,q.y));}",
    " gl_FragColor=k*m;}"].join("\n");
  /* ---------- the sky, made once: the same on every visit ---------- */
  var seed = 7321;
  function rnd() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
  function bell() { return (rnd() + rnd() + rnd() + rnd() - 2) / 1.15; }
  function sky() {
    var pt = [], framed = [], i, j, r, best, far, c;
    function dot(x, y, z, kind, size, pal, ph, br) { pt.push(x, y, z, kind, size / 900, pal, ph, br); }
    /* three dotted orbits, with gaps like the marks on a dial */
    [[0.46, 150], [0.7, 210], [0.98, 280]].forEach(function (g, a) {
      for (i = 0; i < g[1]; i++) { if (i % 10 < 8) { dot(g[0], i / g[1] * TAU, 0, 1, i % 10 ? 2.8 : 4.6, a / 2, a * 0.31, 0.46); } }
    });
    for (i = 0; i < FIELD; i++) {
      r = Math.pow(rnd(), 5);
      dot((rnd() * 2 - 1) * XR, rnd() * FT, rnd(), 2, 2.8 + r * 4.6, rnd() < 0.5 ? 1 : rnd(), rnd(), 0.28 + 0.5 * r + 0.2 * rnd());
    }
    /* the stars that get a frame keep their distance from each other (the best of a few places each); the sky repeats from bottom to top */
    function gap(a, b) { var dy = b[1] - a[1]; dy -= NT * Math.round(dy / NT); return Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + dy * dy); }
    for (i = 0; i < FRAMES; i++) {
      best = null; far = -1;
      for (j = 0; j < 9; j++) {
        c = [(rnd() * 2 - 1) * XR, rnd() * NT];
        r = framed.reduce(function (m, q) { return Math.min(m, gap(c, q)); }, 9);
        if (r > far) { far = r; best = c; }
      }
      framed.push(best);
      dot(best[0], best[1], 0, 3, 7, i % 3 / 2, i / FRAMES, 0.8);
      dot(best[0], best[1], 0, 4, 30, 0, i / FRAMES, 0.5);
    }
    /* the streams: seven lights on each arm, each a short row of dots that grows fainter behind */
    for (i = 0; i < 14; i++) {
      for (j = 0; j < 14; j++) { dot(i % 2 ? Math.PI : 0, j * 0.0035, 0, 5, 6.5 - j * 0.25, i % 4 < 2 ? 0 : 0.4, i / 14 + 0.02 * (i % 3), 0.95 * Math.pow(1 - j / 14, 1.5)); }
    }
    /* the galaxy last, so that a slower machine can draw fewer of its stars: two arms, a thin disc between them and a round middle */
    for (i = 0; i < STARS; i++) {
      c = rnd();
      if (c < 0.2) { r = Math.sqrt(Math.pow(bell(), 2) + Math.pow(bell(), 2)) * 0.075; dot(r, rnd() * TAU, bell() * 0.05, 0, 2.6 + rnd() * 1.6, 1, rnd(), 0.3 + rnd() * 0.3); continue; }
      r = Math.min(1.25, 0.07 - Math.log(1 - rnd() * 0.985) * 0.27);
      var arm = c < 0.82, big = Math.pow(rnd(), 14);
      dot(r, arm ? (rnd() < 0.5 ? 0 : Math.PI) - WIND * Math.log(r) + bell() * 0.42 : rnd() * TAU, bell() * 0.022, 0,
        2.4 + rnd() * 1.5 + big * 4, rnd() < 0.2 ? 1 : Math.min(0.99, Math.max(0, r * 0.95 + bell() * 0.3)), rnd(), (arm ? 0.34 : 0.2) * (0.6 + 0.8 * rnd()) + big * 0.4);
    }
    return new Float32Array(pt);
  }

  /* ---------- WebGL ---------- */
  var D = sky(), R = null, neb = null, ok = false;
  function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
  function program(vs, fs, at) {
    var o = gl.createProgram(), u = {}, i, n;
    gl.attachShader(o, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(o, sh(gl.FRAGMENT_SHADER, fs));
    at.forEach(function (x, k) { gl.bindAttribLocation(o, k, x); });
    gl.linkProgram(o);
    if (!gl.getProgramParameter(o, gl.LINK_STATUS)) {
      if (window.console && !gl.isContextLost()) { console.warn("backdrop:", gl.getProgramInfoLog(o), at); }
      return null;
    }
    n = gl.getProgramParameter(o, gl.ACTIVE_UNIFORMS);
    for (i = 0; i < n; i++) { var name = gl.getActiveUniform(o, i).name; u[name] = gl.getUniformLocation(o, name); }
    return { p: o, u: u };
  }
  function buffer(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
  function setup() {
    R = { neb: program(QUAD_VS, NEB_FS, ["q"]), out: program(QUAD_VS, OUT_FS, ["q"]), pt: program(PT_VS, PT_FS, ["e", "d"]) };
    if (!R.neb || !R.out || !R.pt) { return false; }
    R.quad = buffer(new Float32Array([-1, -1, 3, -1, -1, 3])); R.dots = buffer(D);
    neb = { tex: gl.createTexture(), fbo: gl.createFramebuffer(), w: 0, h: 0 };
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); /* on the dark page the dots carry no alpha: they only add light */
    return true;
  }
  function attribs(buf, sizes) {
    var all = sizes.reduce(function (x, y) { return x + y; }, 0) * 4, at = 0, i;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (i = 0; i < 3; i++) {
      if (i < sizes.length) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, sizes[i], gl.FLOAT, false, all, at); at += sizes[i] * 4; } else { gl.disableVertexAttribArray(i); }
    }
  }

  var cn = navigator.connection, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!(cn && cn.saveData);
  var W = 1, HH = 1, asp = 1, level = 0, time = 40, last = 0, raf = 0, sy = 0, sT = 0, beat = 0, C = null;
  var P = { x: 0, y: 0, k: 0, tx: 0, ty: 0, tk: 0 }, pace = { skip: 90, n: 0, sum: 0, slow: 0 };
  function colours() {
    var css = window.getComputedStyle(root), x = doc.createElement("canvas").getContext("2d");
    function rgb(name) { x.fillStyle = "#000"; x.fillStyle = css.getPropertyValue(name).trim(); var h = x.fillStyle; return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
    C = { bg: rgb("--bg"), a: rgb("--st1"), b: rgb("--st2"), c: rgb("--st3"), tx: rgb("--tx"), L: root.getAttribute("data-theme") === "light" ? 1 : 0 };
  }
  function size() {
    if (!ok) { return; }
    var w = box.clientWidth || window.innerWidth, h = box.clientHeight || window.innerHeight;
    var k = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1) * [1, 0.8, 0.65][level];
    W = Math.max(2, Math.round(w * k)); HH = Math.max(2, Math.round(h * k)); asp = w / h;
    if (cv.width !== W || cv.height !== HH) { cv.width = W; cv.height = HH; }
    var nh = level ? 96 : NEB, nw = Math.max(2, Math.min(512, Math.round(nh * asp)));
    if (neb.w !== nw || neb.h !== nh) {
      neb.w = nw; neb.h = nh;
      gl.bindTexture(gl.TEXTURE_2D, neb.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, nw, nh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, neb.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, neb.tex, 0);
    }
    /* drawn at once: a canvas is empty after a change of size */
    draw(); go();
  }
  function scrolled() { return (window.pageYOffset || 0) / Math.max(1, window.innerHeight); }

  function use(pr) {
    var u = pr.u, q = sy * 0.5, roll = -0.42 + 0.22 * Math.sin(q * 0.7) - P.x * P.k * 0.03;
    gl.useProgram(pr.p);
    gl.uniform1f(u.t, time); gl.uniform1f(u.s, sy); gl.uniform1f(u.A, asp); gl.uniform1f(u.H, HH); gl.uniform1f(u.L, C.L);
    gl.uniform3f(u.p, P.x, P.y, P.k);
    /* the galaxy hangs at the upper right; further down the page it wanders slowly from side to side, and steps back */
    if (u.G) {
      gl.uniform4f(u.G, asp * 0.24 * Math.cos(q * 0.8) - P.x * P.k * 0.012, 0.1 + 0.12 * Math.sin(q * 0.9) - P.y * P.k * 0.012, Math.min(0.92, 0.5 + 0.28 * asp), time * 0.022);
      gl.uniform4f(u.O, Math.cos(roll), Math.sin(roll), 0.5 + 0.1 * Math.sin(q * 0.6) + P.y * P.k * 0.03, 1 - 0.45 * Math.min(1, sy / 1.5));
    }
    ["bg", "a", "b", "c", "tx"].forEach(function (n) { if (u[n]) { gl.uniform3fv(u[n], C[n]); } });
  }
  function draw(calm) {
    if (!ok || !C) { return; }
    gl.disable(gl.BLEND);
    attribs(R.quad, [2]);
    /* the nebula drifts far less than one of its pixels a frame, so while the page is at rest every third frame is enough for it */
    if (!calm || beat++ % 3 === 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, neb.fbo); gl.viewport(0, 0, neb.w, neb.h);
      use(R.neb); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, HH);
    gl.bindTexture(gl.TEXTURE_2D, neb.tex);
    use(R.out); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    attribs(R.dots, [4, 4]);
    use(R.pt); gl.drawArrays(gl.POINTS, 0, D.length / 8 - (level > 1 ? Math.round(STARS * 0.55) : 0));
    if (!box.classList.contains("is-on")) { box.classList.add("is-on"); }
  }
  function frame(now) {
    raf = 0;
    if (!ok || still || doc.hidden) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    var gap = last ? now - last : 16.7, dt = Math.min(0.05, gap / 1000), e = 1 - Math.exp(-dt * 4);
    last = now; time += dt;
    P.x += (P.tx - P.x) * e; P.y += (P.ty - P.y) * e; P.k += (P.tk - P.k) * e;
    sy += (sT - sy) * (1 - Math.exp(-dt * 7)); /* it glides after the scroll, so the steps of a mouse wheel never show */
    draw(Math.abs(sT - sy) < 0.0005);
    keepPace(gap);
  }
  /* a machine that cannot keep up (as measured over the whole page): fewer pixels, then fewer stars, then a still picture */
  function keepPace(gap) {
    if (gap > 250) { return; }
    if (pace.skip > 0) { pace.skip--; return; }
    pace.n++; pace.sum += gap;
    if (pace.n < 90) { return; }
    var avg = pace.sum / pace.n;
    pace.n = pace.sum = 0;
    pace.slow = avg > (level < 2 ? 21 : 50) ? pace.slow + 1 : 0;
    if (pace.slow < 2) { return; } /* one slow moment, such as another 3D object starting, does not count */
    pace.slow = 0; pace.skip = 30;
    if (level < 2) { level++; size(); } else { still = true; }
    box.setAttribute("data-level", still ? "still" : level);
  }
  function start() { ok = setup(); if (ok) { size(); } }
  function go() { if (!raf && ok && !still && !doc.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

  /* first, since the graphics card can be taken away at any time, also while this starts */
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ok = false; box.classList.remove("is-on"); });
  cv.addEventListener("webglcontextrestored", start);
  colours(); sy = sT = scrolled(); start();
  window.addEventListener("resize", size);
  window.addEventListener("scroll", function () { sT = scrolled(); }, { passive: true });
  if (!still && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") { return; }
      var h = window.innerHeight;
      P.tx = (e.clientX - window.innerWidth / 2) / h; P.ty = 0.5 - e.clientY / h;
      if (!P.tk && P.k < 0.01) { P.x = P.tx; P.y = P.ty; }
      P.tk = 1;
    }, { passive: true });
    root.addEventListener("pointerleave", function () { P.tk = 0; });
  }
  doc.addEventListener("visibilitychange", go);
  new MutationObserver(function () { colours(); draw(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
})();
