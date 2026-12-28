/* The little robot, and the wall of skill cubes it looks after (the objects themselves are S.bot, S.block and S.skills in js/scenes.js).

     SanjidRobot.wall(ctl, view, options)   the skill cubes: pointing at one highlights its skill in the list (and the other way round); a
                                            cube can be pulled off the wall and taken anywhere on the page. When it is let go the robot comes
                                            from the lower left corner, picks it up and presses it back into its place
     SanjidRobot.door(ctl, options)         at the end of the page the robot comes to the contact button and knocks on it

   The robot is only on the page while it has something to do. It is decoration: everything it touches also works, and reads, without it.
   With reduced motion a cube goes straight back by itself and the robot only stands beside the button. */
(function () {
  "use strict";
  var doc = document, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches, ctl = null;
  function layer(cls) { var e = doc.createElement("div"); e.className = cls; e.setAttribute("aria-hidden", "true"); e.hidden = true; doc.body.appendChild(e); return e; }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  /* ---------- the robot: it follows a goal (a function that says where to be now), and says when it has got there ---------- */
  var bot = { el: null, v: null, x: 0, y: 0, vx: 0, w: 0, goal: null, speed: 9, there: null, raf: 0, last: 0, out: false, cargo: null };
  function pose() { var d = ctl && ctl.scene("bot"); return d ? d.pose : {}; }
  function corner() { return { x: 14 + bot.w / 2, y: window.innerHeight + bot.w * 0.75 }; }
  function wakeBot() {
    if (!bot.el) { bot.el = layer("bot"); bot.v = ctl.attach(bot.el, "bot", { still: false, fixed: false, solo: true }); }
    if (!bot.out) { bot.out = true; bot.el.hidden = false; bot.w = bot.el.offsetWidth; var c = corner(); bot.x = c.x; bot.y = c.y; bot.vx = 0; }
    if (!bot.raf) { bot.last = 0; bot.raf = requestAnimationFrame(step); }
  }
  function send(goal, speed) { /* resolves once the robot is there; a newer order takes its place */
    wakeBot(); bot.goal = goal; bot.speed = speed || 9;
    if (bot.there) { bot.there(false); }
    return new Promise(function (ok) { bot.there = ok; });
  }
  function step(now) {
    var dt = bot.last ? Math.min(0.05, (now - bot.last) / 1000) : 1 / 60, g = bot.goal && bot.goal(), p = pose(), k, dx, dy;
    bot.last = now; bot.raf = 0;
    if (!bot.out) { return; }
    if (g) {
      k = 1 - Math.exp(-dt * bot.speed); dx = g.x - bot.x; dy = g.y - bot.y;
      bot.x += dx * k; bot.y += dy * k; bot.vx += (dx * k / dt - bot.vx) * 0.3;
      p.lean = Math.max(-1, Math.min(1, bot.vx / 900)); if (!p.busy) { p.yaw = Math.max(-0.5, Math.min(0.5, bot.vx / 900)); }
      if (Math.abs(dx) + Math.abs(dy) < 7 && bot.there) { k = bot.there; bot.there = null; k(true); }
    }
    bot.el.style.transform = "translate3d(" + (bot.x - bot.w / 2).toFixed(1) + "px," + (bot.y - bot.el.offsetHeight / 2).toFixed(1) + "px,0)";
    if (bot.cargo) { bot.cargo(); }
    ctl.wake(bot.v);
    bot.raf = requestAnimationFrame(step);
  }
  function home() {
    var p = pose(); p.armL = p.armR = 0.35; p.busy = false; p.joy = 0; p.lookX = p.lookY = 0;
    return send(corner, 6).then(function (ok) { if (ok) { bot.out = false; bot.goal = null; bot.el.hidden = true; } return ok; });
  }

  /* ---------- the wall of cubes ---------- */
  var busyWith = null; /* the cube the robot is dealing with: { finish } */
  function wall(c, view, o) {
    ctl = c;
    var host = view.host, d = ctl.scene("skills"), box = layer("blk"), bv = ctl.attach(box, "block", { still: false, solo: true }), share = 0.66, known = false;
    var tip = doc.createElement("span"), hint = doc.createElement("span"), hot = -1, drag = null, loose = null, press = 0;
    tip.className = "blk-n"; hint.className = "blk-h"; hint.textContent = o.hint; host.appendChild(tip); host.appendChild(hint);
    host.classList.add("is-wall"); ctl.ready("bot");

    function lit(k) { /* one cube and its line in the list */
      if (k === hot) { return; }
      hot = k; d.hot(k); ctl.wake(view); o.mark(k);
      var s = k >= 0 && ctl.spot(view, k), r = s && host.getBoundingClientRect();
      tip.classList.toggle("is-on", !!s);
      if (s) { tip.textContent = o.name(k); tip.style.transform = "translate(" + Math.max(70, Math.min(r.width - 70, s.x - r.left)).toFixed(0) + "px," + (s.y - r.top - s.size * 0.62).toFixed(0) + "px) translate(-50%,-100%)"; }
      host.style.setProperty("--cur", k >= 0 ? "grab" : "");
    }
    o.list(function (k) { if (!drag && k < d.count() && !(k >= 0 && loose && loose.k === k)) { lit(k); } });

    /* the loose cube: a picture of its own over the page, as large as it was in the wall */
    function put(x, y, s) {
      var w = s / share;
      if (loose.w !== w) { loose.w = w; box.style.width = box.style.height = Math.round(w) + "px"; }
      loose.x = x; loose.y = y; box.style.transform = "translate3d(" + (x - w / 2).toFixed(1) + "px," + (y - w / 2).toFixed(1) + "px,0)";
      ctl.wake(bv);
    }
    function take(k, x, y, size) {
      var b = ctl.scene("block"); if (!b) { return false; }
      loose = { k: k, g: d.group(), size: size, x: x, y: y, w: 0 };
      b.show(d.face(k)); box.hidden = false; put(x, y, size); d.lift(k); ctl.wake(view);
      if (!known) { (function look() { /* how much of its picture the cube fills: measured once, on the first picture */
        if (!loose || known) { return; }
        var s = bv.drawn && ctl.spot(bv, 0), r = box.offsetWidth;
        if (s && s.size > 4) { known = true; share = s.size / r; loose.w = 0; put(loose.x, loose.y, loose.size); } else { requestAnimationFrame(look); }
      })(); }
      return true;
    }
    function back(now) { /* into its socket */
      if (!loose) { return; }
      var l = loose; loose = null; busyWith = null; bot.cargo = null; box.hidden = true;
      if (d.group() === l.g) { d.put(l.k, now); }
      ctl.wake(view);
    }
    function rescue() {
      var l = loose, s = ctl.spot(view, l.k), p, t0 = performance.now(), y0 = l.y;
      if (!s || Math.hypot(s.x - l.x, s.y - l.y) < l.size * 0.55 || reduce) { back(reduce); return; }
      busyWith = l; l.finish = function () { back(true); };
      function mine() { return loose === l; }
      function under() { return { x: l.x, y: l.y + l.size * 0.5 + bot.w * 0.42 }; }
      p = pose(); p.joy = 0;
      /* it bobs where it was let go until the robot has it */
      bot.cargo = function () { if (mine()) { put(l.x, y0 + Math.sin((performance.now() - t0) / 150) * 5, l.size); var q = pose(); q.lookX = Math.max(-1, Math.min(1, (l.x - bot.x) / 200)); q.lookY = 1; } };
      send(under, 11).then(function (ok) {
        if (!ok || !mine()) { return; }
        p = pose(); p.armL = p.armR = 2.72; p.lookY = 0.8; p.lookX = 0;
        return wait(110).then(function () {
          if (!mine()) { return; }
          bot.cargo = function () { if (mine()) { put(bot.x, bot.y - l.size * 0.5 - bot.w * 0.42, l.size); var b = ctl.scene("block"); b.lean(Math.max(-0.5, Math.min(0.5, bot.vx / 1400)), 0); } };
          return send(function () { var q = ctl.spot(view, l.k) || l; return { x: q.x, y: q.y + l.size * 0.5 + bot.w * 0.42 }; }, 10);
        });
      }).then(function (ok) {
        if (!ok || !mine()) { return; }
        back(); p = pose(); p.joy = 1; p.armL = 0.35; p.armR = 2.5; /* a wave */
        var n = 0, w = setInterval(function () { p.armR = n % 2 ? 2.8 : 2.1; if (++n > 4) { clearInterval(w); } }, 110);
        return wait(620).then(function () { if (!busyWith && !drag) { next(); } });
      });
    }

    /* taking hold: the cube sticks at first and its neighbours come along a little; past a third of its size it comes off */
    function start(e, k) {
      var s = ctl.spot(view, k); if (!s || d.busy()) { return; }
      if (busyWith) { busyWith.finish(); }
      lit(k); tip.classList.remove("is-on"); drag = { id: e.pointerId, k: k, sx: e.clientX, sy: e.clientY, s: s, off: false, lx: e.clientX, ly: e.clientY };
      doc.documentElement.classList.add("is-grabbing");
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) { return; }
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, b;
      if (!drag.off) {
        var u = 1.32 * (d.tiles[drag.k].userData.s || 1) / drag.s.size;
        d.pull(drag.k, dx * u, -dy * u); ctl.wake(view);
        if (Math.hypot(dx, dy) < drag.s.size * 0.36) { return; }
        if (!take(drag.k, drag.s.x + dx, drag.s.y + dy, drag.s.size)) { return; }
        drag.off = true; hint.classList.add("is-off");
      }
      put(drag.s.x + dx, drag.s.y + dy, drag.s.size * 1.06);
      b = ctl.scene("block"); b.lean(Math.max(-0.7, Math.min(0.7, (e.clientX - drag.lx) / 26)), Math.max(-0.5, Math.min(0.5, (e.clientY - drag.ly) / 34))); drag.lx = e.clientX; drag.ly = e.clientY;
    }
    function end(e) {
      clearTimeout(press); press = 0;
      if (!drag || (e && e.pointerId !== drag.id)) { return; }
      var g = drag; drag = null; doc.documentElement.classList.remove("is-grabbing");
      if (g.off) { ctl.scene("block").lean(0, 0); if (loose) { loose.size = g.s.size; rescue(); } } else { d.pull(-1, 0, 0); ctl.wake(view); }
      if (g.off || (e && e.pointerType !== "mouse")) { hold(g.k); } else { hot = -2; lit(g.k); }
    }
    /* the line in the list stays lit until the cube is home again */
    function hold(k) { o.mark(k); (function look() { if (loose || drag) { setTimeout(look, 80); return; } hot = -2; lit(-1); })(); }
    host.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" && !drag) { lit(ctl.cubeAt(view, e)); } });
    host.addEventListener("pointerleave", function () { if (!drag && !loose) { lit(-1); } });
    host.addEventListener("pointerdown", function (e) {
      if (drag || (e.pointerType === "mouse" && e.button)) { return; }
      var k = ctl.cubeAt(view, e); if (k < 0) { return; }
      if (e.pointerType === "mouse") { e.preventDefault(); start(e, k); return; }
      /* a finger: a short press takes hold, so a swipe over the cubes still scrolls the page */
      var x = e.clientX, y = e.clientY; clearTimeout(press); lit(k);
      press = setTimeout(function () { press = 0; start({ pointerId: e.pointerId, clientX: x, clientY: y }, k); }, 160);
    });
    host.addEventListener("touchmove", function (e) { if (drag && e.cancelable) { e.preventDefault(); } }, { passive: false });
    host.addEventListener("contextmenu", function (e) { if (drag || press) { e.preventDefault(); } });
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
    window.addEventListener("blur", function () { if (drag) { end(null); } });
    return { change: function () { if (drag) { drag = null; doc.documentElement.classList.remove("is-grabbing"); } if (loose) { loose.g = -1; back(true); next(); } hot = -2; lit(-1); } };
  }

  /* ---------- the contact button ---------- */
  var door = null;
  function next() { /* what now? to the button if it is on screen, else home */
    if (door && door.seen) { knock(); } else { home(); }
  }
  function doorSide() { var r = door.b.getBoundingClientRect(); return { x: Math.max(bot.w * 0.42, r.left - bot.w * 0.37), y: r.top + r.height / 2 - bot.w * 0.03 }; }
  function knock() {
    var run = door.run = {}, p;
    function on() { return door.run === run && door.seen && !busyWith; }
    send(doorSide, 5).then(function (ok) {
      if (!ok || !on()) { return; }
      p = pose(); p.busy = true; p.yaw = 0.42; p.lookX = 0.7; p.joy = 0; p.armL = 0.35;
      if (reduce) { p.armR = 1.3; return; }
      (function round() {
        if (!on()) { return; }
        var n = 0; p.joy = 0; p.lookX = 0.7; p.lookY = 0;
        (function rap() {
          if (!on()) { return; }
          p.armR = 1.0;
          wait(130).then(function () { if (!on()) { return; } p.armR = 1.62; return wait(80).then(function () { if (on()) { hit(); } return wait(90); }); }).then(function () {
            if (!on()) { return; }
            if (++n < 3) { rap(); return; }
            /* then it turns to the visitor and waits */
            p.armR = 0.5; p.joy = 1; p.lookX = -0.1; p.lookY = 0.1; p.yaw = 0.1;
            wait(2600).then(function () { if (on()) { p.yaw = 0.42; round(); } });
          });
        })();
      })();
    });
  }
  function hit() {
    var b = door.b; if (!b.animate) { return; }
    b.animate([{ transform: "none" }, { transform: "translateX(4px) rotate(.5deg)", offset: 0.3 }, { transform: "none" }], { duration: 200, easing: "ease-out" });
    b.animate([{ outline: "2px solid " + door.colour(), outlineOffset: "1px" }, { outline: "2px solid transparent", outlineOffset: "12px" }], { duration: 520, easing: "ease-out" });
  }
  function doorway(c, o) {
    ctl = c; door = { b: o.button, seen: false, run: null, colour: function () { return window.getComputedStyle(doc.documentElement).getPropertyValue("--ac").trim(); } };
    new IntersectionObserver(function (en) {
      var s = en[en.length - 1].isIntersecting;
      if (s === door.seen) { return; }
      door.seen = s;
      if (busyWith) { return; }
      if (s) { knock(); } else if (bot.out) { home(); }
    }, { threshold: 0.9, rootMargin: "-70px 0px 0px" }).observe(o.button);
  }
  window.SanjidRobot = { wall: wall, door: doorway };
})();
