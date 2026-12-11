/* ScienceMorphiX gl3d — a small WebGL viewer (no dependencies).
   Meshes: {pos: Float32Array (xyz per vertex, triangles), col: Float32Array (rgb per vertex), mat?: 16 floats, alpha?}
   Lines:  {pos: Float32Array (xyz pairs), col: [r,g,b]}
   Drag = rotate, Shift/right-drag = pan, wheel = zoom, double-click = reset view. */
(function () {
  "use strict";
  const VS = `attribute vec3 p; attribute vec3 n; attribute vec3 c; uniform mat4 M; uniform mat4 V; uniform mat4 P; varying vec3 vc; varying vec3 vn; varying vec3 vw;
    void main(){ vec4 w = M*vec4(p,1.0); vw = w.xyz; vn = mat3(M)*n; vc = c; gl_Position = P*V*w; }`;
  const FS = `precision mediump float; varying vec3 vc; varying vec3 vn; varying vec3 vw; uniform vec3 eye; uniform float lit; uniform float alpha;
    void main(){ vec3 N = normalize(vn); vec3 L1 = normalize(vec3(0.4,0.8,0.6)); vec3 L2 = normalize(eye - vw);
      float d = lit > 0.5 ? 0.30 + 0.45*abs(dot(N,L1)) + 0.35*abs(dot(N,L2)) : 1.0; gl_FragColor = vec4(vc*d, alpha); }`;
  const I4 = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  function mul(a, b) { const o = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function persp(f, a, n, fr) { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]; }
  function lookAt(e, c, u) {
    let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]]; let l = Math.hypot(...z); z = z.map(v => v / l);
    let x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]; l = Math.hypot(...x) || 1; x = x.map(v => v / l);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
  }
  function flatNormals(pos) {
    const n = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 9) {
      const ax = pos[i + 3] - pos[i], ay = pos[i + 4] - pos[i + 1], az = pos[i + 5] - pos[i + 2];
      const bx = pos[i + 6] - pos[i], by = pos[i + 7] - pos[i + 1], bz = pos[i + 8] - pos[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1;
      for (let k = 0; k < 3; k++) { n[i + 3 * k] = nx / l; n[i + 3 * k + 1] = ny / l; n[i + 3 * k + 2] = nz / l; }
    }
    return n;
  }
  function create(canvas, opts = {}) {
    const gl = canvas.getContext("webgl", { antialias: true, premultipliedAlpha: false });
    if (!gl) { canvas.replaceWith(Object.assign(document.createElement("div"), { className: "empty", textContent: "3D view needs WebGL, which this browser has turned off." })); return null; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    const loc = { p: gl.getAttribLocation(prog, "p"), n: gl.getAttribLocation(prog, "n"), c: gl.getAttribLocation(prog, "c") };
    const U = k => gl.getUniformLocation(prog, k);
    const up = opts.up || [0, 0, 1];
    const st = { yaw: opts.yaw ?? -0.9, pitch: opts.pitch ?? 0.45, dist: 1, target: [0, 0, 0], meshes: [], lines: [], home: null };
    const buf = arr => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b; };
    function upload(m) {
      if (m._gl) { m._gl.forEach(b => gl.deleteBuffer(b)); }
      const n = m.nrm || flatNormals(m.pos);
      m._gl = [buf(m.pos), buf(n), buf(m.col)]; m._count = m.pos.length / 3;
    }
    function frame(center, radius) {
      const asp = canvas.clientWidth && canvas.clientHeight ? canvas.clientWidth / canvas.clientHeight : 1.6; st.target = center.slice(); st.dist = radius * 2.6 * Math.max(1, 1.3 / asp);  /* portrait screens: step back so the model fits the width */ st.home = { target: center.slice(), dist: st.dist, yaw: st.yaw, pitch: st.pitch }; draw();
    }
    function eye() {
      const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch), cy = Math.cos(st.yaw), sy = Math.sin(st.yaw);
      let d;
      if (up[2] === 1) d = [cp * cy, cp * sy, sp]; else d = [cp * cy, sp, cp * sy];
      return [st.target[0] + st.dist * d[0], st.target[1] + st.dist * d[1], st.target[2] + st.dist * d[2]];
    }
    function draw() {
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      const e = eye();
      gl.uniformMatrix4fv(U("P"), false, persp(0.75, w / Math.max(h, 1), st.dist * 0.01, st.dist * 20));
      gl.uniformMatrix4fv(U("V"), false, lookAt(e, st.target, up));
      gl.uniform3fv(U("eye"), e);
      const drawSet = (list, mode, lit) => {
        for (const m of list) {
          if (!m._gl || m.hidden) continue;
          gl.uniformMatrix4fv(U("M"), false, m.mat || I4()); gl.uniform1f(U("lit"), lit); gl.uniform1f(U("alpha"), m.alpha ?? 1);
          if ((m.alpha ?? 1) < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); }
          [[loc.p, 0], [loc.n, 1], [loc.c, 2]].forEach(([l, k]) => { gl.bindBuffer(gl.ARRAY_BUFFER, m._gl[k]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); });
          gl.drawArrays(mode, 0, m._count);
        }
        gl.depthMask(true);
      };
      drawSet(st.meshes, gl.TRIANGLES, 1); drawSet(st.lines, gl.LINES, 0);
    }
    let drag = null;
    const touches = new Map(); let pinch = 0;
    canvas.addEventListener("pointerdown", ev => { touches.set(ev.pointerId, [ev.clientX, ev.clientY]); if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = null; } else drag = { x: ev.clientX, y: ev.clientY, pan: ev.shiftKey || ev.button === 2 }; canvas.setPointerCapture(ev.pointerId); });
    const up_ = ev => { touches.delete(ev.pointerId); drag = null; pinch = 0; };
    canvas.addEventListener("pointerup", up_); canvas.addEventListener("pointercancel", up_);
    canvas.addEventListener("pointermove", ev => { if (!touches.has(ev.pointerId)) return; touches.set(ev.pointerId, [ev.clientX, ev.clientY]); if (touches.size === 2 && pinch) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); st.dist *= pinch / Math.max(d, 1); pinch = d; draw(); } });
    canvas.addEventListener("contextmenu", ev => ev.preventDefault());
    canvas.addEventListener("pointermove", ev => {
      if (!drag) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag.x = ev.clientX; drag.y = ev.clientY;
      if (drag.pan) {
        const e = eye(); const f = [st.target[0] - e[0], st.target[1] - e[1], st.target[2] - e[2]]; const l = Math.hypot(...f);
        let r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const rl = Math.hypot(...r) || 1; r = r.map(v => v / rl);
        const k = st.dist * 0.0016; for (let i = 0; i < 3; i++) st.target[i] += -r[i] * dx * k + up[i] * dy * k;
      } else { st.yaw -= dx * 0.008; st.pitch = Math.max(-1.5, Math.min(1.5, st.pitch + dy * 0.008)); }
      draw();
    });
    // zoom only with Ctrl/⌘ + wheel or a trackpad pinch (which browsers report as Ctrl + wheel), so the page itself keeps scrolling
    canvas.addEventListener("wheel", ev => { if (!(ev.ctrlKey || ev.metaKey)) return; ev.preventDefault(); st.dist *= Math.exp(ev.deltaY * (ev.ctrlKey && Math.abs(ev.deltaY) < 30 ? 0.01 : 0.0012)); draw(); }, { passive: false });
    canvas.addEventListener("dblclick", () => { if (st.home) { Object.assign(st, JSON.parse(JSON.stringify(st.home))); st.home = { ...st.home }; draw(); } });
    new ResizeObserver(() => draw()).observe(canvas);
    return {
      setMeshes(list) { st.meshes.forEach(m => m._gl && m._gl.forEach(b => gl.deleteBuffer(b))); st.meshes = list; list.forEach(upload); draw(); },
      setLines(list) { st.lines.forEach(m => m._gl && m._gl.forEach(b => gl.deleteBuffer(b))); st.lines = list.map(l => { const col = new Float32Array(l.pos.length); for (let i = 0; i < col.length; i += 3) col.set(l.col, i); const m = { pos: l.pos, col, nrm: new Float32Array(l.pos.length), alpha: 1 }; upload(m); return m; }); draw(); },
      meshes: () => st.meshes, frame, draw, state: st, zoom(f) { st.dist *= f; draw(); }, reset() { if (st.home) { Object.assign(st, JSON.parse(JSON.stringify(st.home))); st.home = { ...st.home }; draw(); } },
    };
  }
  // colour map (viridis-like, perceptually ordered) for scalar fields
  const STOPS = [[0.267, 0.005, 0.329], [0.229, 0.322, 0.546], [0.128, 0.567, 0.551], [0.369, 0.789, 0.383], [0.993, 0.906, 0.144]];
  function cmap(t) { t = Math.max(0, Math.min(1, t)) * (STOPS.length - 1); const i = Math.min(STOPS.length - 2, Math.floor(t)), f = t - i; return STOPS[i].map((a, k) => a + (STOPS[i + 1][k] - a) * f); }
  function rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function trans(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  window.GL3D = { create, cmap, mul, rotX, rotY, rotZ, trans, I4, flatNormals };
})();
