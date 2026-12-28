/* The ground of every page: large, slowly moving sheets that lie over one another, behind the data strands and the content. Each sheet
   rises to a rolled edge that catches the light from the upper left, and drops a soft shadow on the sheet below it. The page travels over
   them as it scrolls (slower than the content, so they lie further back), and a soft light follows the mouse across them.
   Colours: --bg, --st1, --st2 and --st3 in css/style.css, so both themes follow. Plain WebGL in a small canvas (the shapes are soft, so
   half the screen's size is enough), 20 pictures a second at rest. With reduced motion or data saver it is a still picture that only
   follows the scroll; without WebGL, or on a machine too slow for it, the soft light of .depth in css/style.css stands in.
   Settings: backdrop in js/content.js. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, body = doc.body, S = (window.PORTFOLIO || {}).backdrop, page = body.getAttribute("data-page");
  if (!S || !S.enabled || (S.pages || []).indexOf(page) < 0) { return; }
  var box = doc.createElement("div"), cv = doc.createElement("canvas");
  box.className = "depth"; box.setAttribute("aria-hidden", "true"); box.appendChild(cv);
  body.insertBefore(box, body.firstChild);
  var gl = null;
  try { gl = cv.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" }); } catch (e) {}
  if (!gl) { return; }
  var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!hp || !hp.precision) { return; }

  var FS = [
    "precision highp float;",
    "uniform vec2 r;uniform float t,s,L;uniform vec3 p,bg,a,b,c;",
    /* where a point lies across the sheets: whole numbers are edges, the rest is how far it is from the edge above it (0) to its own (1).
       Slow waves bend it, so no two edges run side by side */
    "float F(vec2 q){",
    " q+=.34*vec2(sin(q.y*1.1+t*.10),sin(q.x*1.0-t*.08+1.7));",
    " float w=q.y*.95+q.x*.5;",
    " w+=.34*sin(q.x*1.25+t*.07+.4)+.16*sin(q.x*2.3-q.y*1.1-t*.09)+.05*sin(q.x*4.1+q.y*2.6+t*.12);",
    " return w*1.12;}",
    /* one sheet: it rises towards its edge, rolls over there, and drops a shadow on the one below. i: which sheet, f: where on it */
    "vec3 sheet(float i,float f,vec2 g,vec2 q,vec2 u){",
    " float roll=smoothstep(.62,1.,f),up=.25+.75*f;",
    " vec3 n=normalize(vec3(-g*(.30+roll*1.5),1.)),l=normalize(vec3(-.42,.70,.58));",
    " float d=max(dot(n,l),0.),sp=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),26.);",
    " float along=.5+.5*sin(q.x*1.35-q.y*.7+i*2.4+t*.08),edge=exp(-(1.-f)*26.)*(.18+.82*along*along);",
    " float shadow=exp(-f*5.2)*.78+exp(-f*22.)*.22;",
    " vec3 m=vec3(p.xy-u,.42-.12*f);float ml=length(m),lamp=p.z*max(dot(n,m/ml),0.)/(1.+ml*ml*8.);",
    " float k=fract(i*.37+.1);vec3 tone=k<.36?a:k<.7?b:c;tone=mix(tone,b,.25);vec3 col;",
    " if(L<.5){",
    "  col=bg*(.62+.5*up)+tone*(.018+.115*up*d*(.35+.65*along)+.16*sp*roll+.27*edge+lamp*.11*up)+vec3(.06)*edge*along;",
    "  col*=1.-.80*shadow;",
    " }else{",
    "  col=mix(bg*vec3(.955,.972,.972),vec3(1.),clamp(.2+.5*up*d+.5*sp*roll+edge*.8,0.,1.));",
    "  col=mix(col,tone,.035+.03*along*up+lamp*.07);",
    "  col*=1.-vec3(.150,.105,.100)*shadow*(.55+.45*along);",
    " }",
    " return col;}",
    "void main(){",
    " float s0=min(r.y,r.x*1.25);vec2 u=(gl_FragCoord.xy-.5*r)/s0,q=u*1.35+vec2(.2,-s);",
    " float e=.01,w=F(q);vec2 g=vec2(F(q+vec2(e,0.))-w,F(q+vec2(0.,e))-w)/e;",
    " float i=floor(w),f=w-i,px=length(g)*1.35/s0*1.3;",
    /* the edge itself is blended over a pixel and a half, so it stays smooth */
    " vec3 col=sheet(i,f,g,q,u);",
    " if(f>1.-px){col=mix(col,sheet(i+1.,0.,g,q,u),smoothstep(1.-px,1.,f));}",
    /* a grain finer than one step of colour keeps the soft light free of bands */
    " float gr=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;",
    " gl_FragColor=vec4(col+gr/200.,1.);}"].join("\n");
  function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
  var pr, U = {}, ok = false;
  function setup() {
    pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 q;void main(){gl_Position=vec4(q,0.,1.);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(pr, 0, "q");
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (window.console && !gl.isContextLost()) { console.warn("backdrop:", gl.getProgramInfoLog(pr)); } return false; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ["r", "t", "s", "L", "p", "bg", "a", "b", "c"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    return true;
  }

  var cn = navigator.connection, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!(cn && cn.saveData);
  var W = 1, HH = 1, scale = 0.5, time = 40, last = 0, acc = 0, raf = 0, dirty = true, sy = 0, P = { x: 0, y: 0, k: 0, tx: 0, ty: 0, tk: 0 }, slow = 0, frames = 0;
  function colours() {
    var css = window.getComputedStyle(root), x = doc.createElement("canvas").getContext("2d");
    function rgb(name) { x.fillStyle = "#000"; x.fillStyle = css.getPropertyValue(name).trim(); var h = x.fillStyle; return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
    gl.uniform3fv(U.bg, rgb("--bg")); gl.uniform3fv(U.a, rgb("--st1")); gl.uniform3fv(U.b, rgb("--st2")); gl.uniform3fv(U.c, rgb("--st3"));
    gl.uniform1f(U.L, root.getAttribute("data-theme") === "light" ? 1 : 0);
  }
  function size() {
    var w = box.clientWidth || window.innerWidth, h = box.clientHeight || window.innerHeight;
    W = Math.max(2, Math.round(w * scale)); HH = Math.max(2, Math.round(h * scale));
    if (cv.width !== W || cv.height !== HH) { cv.width = W; cv.height = HH; gl.viewport(0, 0, W, HH); gl.uniform2f(U.r, W, HH); }
    dirty = true; go();
  }
  function draw() {
    gl.uniform1f(U.t, time);
    gl.uniform1f(U.s, sy / Math.max(1, window.innerHeight) * 0.42);
    gl.uniform3f(U.p, P.x, P.y, P.k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    dirty = false;
    if (!box.classList.contains("is-on")) { box.classList.add("is-on"); }
  }
  function frame(now) {
    raf = 0;
    if (!ok || doc.hidden) { last = 0; return; }
    var gap = last ? now - last : 16, dt = Math.min(0.1, gap / 1000), e = 1 - Math.exp(-dt * 5), far;
    last = now; acc += dt;
    P.x += (P.tx - P.x) * e; P.y += (P.ty - P.y) * e; P.k += (P.tk - P.k) * e;
    far = Math.abs(P.tx - P.x) + Math.abs(P.ty - P.y) + Math.abs(P.tk - P.k) > 0.004;
    if (!still) { time += dt; }
    if (dirty || far || acc > 0.048) { draw(); acc = 0; }
    /* a machine that cannot keep up (as measured over the whole page): fewer pixels first, then a still picture */
    frames++; slow = slow * 0.97 + (gap > 45 ? 1 : 0) * 0.03;
    if (frames > 120 && slow > 0.6) { frames = 0; slow = 0; if (scale > 0.3) { scale = 0.3; size(); } else { still = true; } }
    if (!still || far) { go(); } else { last = 0; }
  }
  function go() { if (!raf && ok && !doc.hidden) { raf = requestAnimationFrame(frame); } }

  ok = setup();
  if (!ok) { return; }
  colours(); sy = window.pageYOffset || 0; size();
  window.addEventListener("resize", size);
  window.addEventListener("scroll", function () { sy = window.pageYOffset || 0; dirty = true; go(); }, { passive: true });
  if (!still && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") { return; }
      var w = window.innerWidth, h = window.innerHeight, m = Math.min(h, w * 1.25);
      P.tx = (e.clientX - w / 2) / m; P.ty = (h / 2 - e.clientY) / m;
      if (!P.tk && P.k < 0.01) { P.x = P.tx; P.y = P.ty; }
      P.tk = 1; go();
    }, { passive: true });
    root.addEventListener("pointerleave", function () { P.tk = 0; go(); });
  }
  doc.addEventListener("visibilitychange", function () { last = 0; go(); });
  new MutationObserver(function () { colours(); dirty = true; if (!doc.hidden) { draw(); } go(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ok = false; box.classList.remove("is-on"); });
  cv.addEventListener("webglcontextrestored", function () { ok = setup(); if (ok) { colours(); gl.viewport(0, 0, W, HH); gl.uniform2f(U.r, W, HH); dirty = true; go(); } });
})();
