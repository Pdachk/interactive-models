/* Page: descriptor MLP vs point GNN for L-brackets with 0–8 holes (Dachkinov & Tanev, Discover Applied Sciences 2026). */
(async function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const { fmt, esc, linePlot } = SRPlot;
  const BLUE = "#1270c7", ORANGE = "#ff5b1e", GREY = "#8c8c8f";
  const app = $("#app");
  let D;
  try { const r = await fetch("lbgnn-data.json"); if (!r.ok) throw new Error("lbgnn-data.json: HTTP " + r.status); D = await r.json(); }
  catch (e) { app.innerHTML = `<div class="wrap"><div class="err">Could not load the data files (${esc(e.message)}). ${location.protocol === "file:" ? "Open the page from its web address, or run <code>python3 -m http.server</code> in this folder." : "Check that all files were uploaded next to this page."}</div></div>`; return; }

  // ------------------------------------------------------------------ families (paper Fig. 1) and the authors' CAD models
  const CAD = { L: 120, H: 90, t: 12, b: 40, r: 8, F: 1000 };   // from the authors' STEP files; F is not in the CAD files and is set to 1000 N here
  const FAM = {
    L1: { name: "Level 1 — smooth, no holes", n: [0, 0], cad: [] },
    L2: { name: "Level 2 — one hole", n: [1, 1], cad: [[54, 7, 4.2]] },
    L3: { name: "Level 3 — 1 to 4 holes in the horizontal leg", n: [1, 4], cad: [[40, 7, 3.5], [75, 7, 3.2], [108, 7, 3.2]] },
    L4: { name: "Level 4 — up to 8 holes in both legs", n: [2, 8], cad: [[40, 7, 3.5], [75, 7, 3.2], [108, 7, 3.2], [8, 40, 3.0], [8, 60, 3.4], [6, 75, 2.4]] },
  };
  const famOf = (n, holes, t) => n === 0 ? "L1" : n === 1 ? "L2" : holes.every(h => h[0] > t) ? (n <= 4 ? "L3" : null) : "L4";
  const TEST = D.test.map(r => ({ id: r[0], n: r[1], p: { L: r[2][0], H: r[2][1], t: r[2][2], b: r[2][3], r: r[2][4], F: r[2][5] }, holes: r[3], fea: r[4], pred: r[5] }));
  TEST.forEach(c => c.fam = famOf(c.n, c.holes, c.p.t));
  const byFam = k => TEST.filter(c => c.fam === k);

  // holes are kept relative to the bracket (leg, position along the leg, offset across it, size weight) so they follow the sliders
  const GAP = 0.1;
  const interval = (p, leg, a) => { const t = p.t, lo = t + p.r + a + GAP * t, hi = (leg === "v" ? p.H : p.L) - a - GAP * t, half = Math.max(0, t / 2 - a - GAP * t); return { lo, hi, half }; };
  function toRel(p, holes) {
    const t = p.t, S = holes.reduce((s, h) => s + (h[2] / t) ** 2, 0);
    return { S, rel: holes.map(([x, y, a]) => { const leg = x > t ? "h" : "v", along = leg === "h" ? x : y, across = leg === "h" ? y : x, I = interval(p, leg, a);
      return { leg, s: I.hi > I.lo ? (along - I.lo) / (I.hi - I.lo) : 0.5, c: I.half > 0 ? (across - t / 2) / I.half : 0, w: a / t }; }) };
  }
  function fromRel(p, S, rel) {
    const t = p.t, sw = rel.reduce((s, h) => s + h.w * h.w, 0) || 1;
    return rel.map(h => { const a = t * Math.sqrt(S * h.w * h.w / sw), I = interval(p, h.leg, a), along = I.lo + h.s * (I.hi - I.lo), across = t / 2 + h.c * I.half;
      return h.leg === "v" ? [across, along, a] : [along, across, a]; });
  }
  function layout(fam, n, off) {
    const legs = fam === "L4" ? Array.from({ length: n }, (_, i) => i < Math.ceil(n / 2) ? "h" : "v") : Array(n).fill("h");
    const cnt = { h: legs.filter(l => l === "h").length, v: legs.filter(l => l === "v").length }, k = { h: 0, v: 0 };
    return legs.map(leg => { const i = k[leg]++; return { leg, s: fam === "L2" ? 0.35 : (i + 0.5) / cnt[leg], c: off * (i % 2 ? -1 : 1), w: 1 }; });
  }

  // ------------------------------------------------------------------ state
  const st = { fam: "L2", src: "cad", p: { ...CAD }, S: 0, rel: [], off: 0, n: 1, test: null, pristine: false, k: {} };
  function loadPreset() {
    const f = FAM[st.fam];
    if (st.src === "test") {
      const list = byFam(st.fam); st.k[st.fam] = ((st.k[st.fam] ?? -1) + 1) % list.length;
      const c = list[st.k[st.fam]]; st.test = c; st.p = { ...c.p }; st.pristine = true;
      const R = toRel(c.p, c.holes); st.S = R.S; st.rel = R.rel;
    } else {
      st.test = null; st.pristine = false; st.p = { ...CAD };
      const R = toRel(CAD, f.cad); st.S = R.S || 0.14; st.rel = R.rel;
    }
    st.n = st.rel.length; st.off = st.rel.length ? st.rel.reduce((s, h) => s + Math.abs(h.c), 0) / st.rel.length : 0.5;
  }
  const holesNow = () => st.pristine ? st.test.holes : fromRel(st.p, st.S, st.rel);

  // ------------------------------------------------------------------ layout
  const SL = [["L", "Horizontal leg length L", "mm", 50, 160, 1], ["H", "Vertical leg height H", "mm", 40, 140, 1], ["t", "Leg thickness t", "mm", 4, 18, 0.1], ["b", "Width b (out of plane)", "mm", 20, 70, 1],
    ["r", "Inner fillet radius r", "mm", 2, 15, 0.1], ["F", "End load F", "N", 100, 2000, 10], ["n", "Number of holes", "", 0, 8, 1], ["S", "Hole size Σ(aᵢ/t)²", "", 0.03, 0.4, 0.001], ["off", "Off-axis placement", "", 0, 2, 0.01]];
  const fld = ([k, label, u, mn, mx, step]) => `<div class="fld" data-k="${k}"><label for="f-${k}"><span>${esc(label)}</span><span class="row"><input type="number" id="f-${k}" min="${mn}" max="${mx}" step="${step}"><span class="u">${esc(u)}</span></span></label><input type="range" min="${mn}" max="${mx}" step="${step}" aria-label="${esc(label)}"></div>`;
  const v = D.validation, A = D.bootstrap, pi = A.analysis.map((a, i) => a === "primary" ? i : -1).filter(i => i >= 0);
  const red = pi.map(i => A.relative_MAE_reduction_pct[i]);
  app.innerHTML = `<div class="wrap">
    <header class="whead"><h1>Descriptor model or graph neural network?</h1>
      <p>L-brackets with 0 to 8 holes. In the paper, the graph neural network (GNN) cut the error of the best descriptor model by ${red[0].toFixed(1)}% for maximum displacement and ${red[1].toFixed(1)}% for 95th-percentile stress, at about 7× its cost. Pick a bracket family, change the bracket, and compare both models with a finite-element solution — all in your browser.</p></header>
    <section class="sec" id="try">
      <div class="xhead"><h2>Try a bracket</h2><span class="xtime" id="tm"></span></div>
      <p class="xdesc">Choose one of the paper's four complexity levels and start from the authors' CAD model or from a held-out test design. The descriptor MLP and the GNN are the authors' fitted models (5 training seeds each); the finite-element model is solved here.</p>
      <div class="xgrid"><div class="card xform">
        <div class="fld"><label for="f-fam"><span>Bracket family</span></label><select id="f-fam" class="sel">${Object.entries(FAM).map(([k, f]) => `<option value="${k}">${esc(f.name)}</option>`).join("")}</select></div>
        <div class="fld"><label for="f-src"><span>Start from</span></label><select id="f-src" class="sel"><option value="cad">The authors' CAD model (Fig. 1)</option><option value="test">A held-out test design from the paper</option></select></div>
        <div class="tst" id="tst"><span id="tst-id"></span><button class="btn" id="tst-next" type="button">Next test design →</button></div>
        <div class="sk" id="sk"></div>
        ${SL.map(fld).join("")}
        <div class="xbtns"><button class="btn" id="reset" type="button">Reset</button></div>
      </div>
      <div class="xviews">
        <div class="xv wide" id="v3d"></div>
        <div class="xv xv-metrics" id="vm"></div>
        <div class="xv wide" id="vtab"></div>
        <div class="xv" id="vgraph"></div>
        <div class="xv" id="vdom"></div>
      </div></div>
    </section>
    <section class="sec" id="res">
      <div class="xhead"><h2>What the paper found</h2></div>
      <p class="xdesc">Held-out test set: 185 matched groups, 1665 designs. The models never saw these designs during training or selection. Hover the plots for values.</p>
      <div class="xviews" id="rviews"></div>
    </section>
    <footer class="foot" id="foot"></footer></div>`;

  // ------------------------------------------------------------------ form wiring
  const inputs = {};
  SL.forEach(([k, , , mn, mx, step]) => {
    const el = $(`.fld[data-k="${k}"]`), num = $("input[type=number]", el), rng = $("input[type=range]", el);
    const set = (val, from) => { val = Math.min(mx, Math.max(mn, +val)); if (!Number.isFinite(val)) return null; if (from !== num) num.value = +val.toFixed(3); if (from !== rng) rng.value = val; return val; };
    inputs[k] = { el, set };
    const on = from => { const val = set(from.value, from); if (val === null) return; change(k, val); };
    rng.addEventListener("input", () => on(rng)); num.addEventListener("change", () => on(num));
  });
  function syncForm() {
    $("#f-fam").value = st.fam; $("#f-src").value = st.src;
    ["L", "H", "t", "b", "r", "F"].forEach(k => inputs[k].set(st.p[k]));
    inputs.n.set(st.n); inputs.S.set(st.S); inputs.off.set(st.off);
    const f = FAM[st.fam], rn = $('.fld[data-k="n"] input[type=range]'), nn = $('.fld[data-k="n"] input[type=number]');
    rn.min = nn.min = f.n[0]; rn.max = nn.max = f.n[1];
    inputs.n.el.style.display = f.n[0] === f.n[1] ? "none" : ""; inputs.S.el.style.display = inputs.off.el.style.display = f.n[1] ? "" : "none";
    $("#tst").style.display = st.src === "test" ? "" : "none";
    if (!drag) sketch();
    if (st.test) $("#tst-id").textContent = `${st.test.id} (${st.test.n} hole${st.test.n === 1 ? "" : "s"}) · ${st.k[st.fam] + 1} of ${byFam(st.fam).length}` + (st.pristine ? "" : " — modified");
  }
  // 2D sketch of the profile: drag a hole to move it (it stays inside the paper's leg interval; Level 2 and 4 holes can change leg)
  const SVGNS = "http://www.w3.org/2000/svg";
  let drag = null;
  function sketch() {
    const el = $("#sk"), p = st.p, { L, H, t, r } = p, holes = holesNow(), pad = 4, w = L + 2 * pad, h = H + 2 * pad;
    const outline = `M0 0 L${L} 0 L${L} ${t} L${t + r} ${t} A${r} ${r} 0 0 0 ${t} ${t + r} L${t} ${H} L0 ${H} Z`;
    el.innerHTML = `<div class="sk-t">${holes.length ? "Drag a hole to move it" : "Profile"}</div><svg viewBox="${-pad} ${-pad} ${w} ${h}" width="100%"><g transform="translate(0 ${H}) scale(1 -1)">
      <path d="${outline}" class="sk-o"/>${holes.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" class="sk-h" data-v="${i}"/><circle cx="${q[0]}" cy="${q[1]}" r="${Math.max(q[2] * 1.4, 0.045 * Math.max(L, H))}" class="sk-hit" data-i="${i}"/>`).join("")}
      <line x1="0" y1="0" x2="0" y2="${H}" class="sk-fix"/><path d="M${L} ${t + 2} l0 ${Math.max(6, H * 0.12)}" class="sk-f"/></g></svg>
      <div class="sk-c">clamped edge on the left · load F at the right end</div>`;
    const svg = $("svg", el), g = $("g", svg);
    const toMM = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(g.getScreenCTM().inverse()); };
    $$(".sk-hit", el).forEach(c => c.addEventListener("pointerdown", e => { e.preventDefault(); c.setPointerCapture(e.pointerId); const v = $(`.sk-h[data-v="${c.dataset.i}"]`, el); drag = { i: +c.dataset.i, c: [c, v] }; v.classList.add("on"); }));
    svg.addEventListener("pointermove", e => {
      if (!drag) return;
      const m = toMM(e), hs = holesNow(), a = hs[drag.i][2], h0 = st.rel[drag.i];
      if (st.pristine) { const R = toRel(st.p, st.test.holes); st.rel = R.rel; st.S = R.S; st.pristine = false; }
      let leg = h0.leg; if (st.fam !== "L3") leg = m.y > t + r && m.x < t * 1.5 ? "v" : m.x > t + r || m.y < t ? "h" : leg;
      const I = interval(p, leg, a), along = leg === "h" ? m.x : m.y, across = leg === "h" ? m.y : m.x;
      Object.assign(st.rel[drag.i], { leg, s: I.hi > I.lo ? Math.min(1, Math.max(0, (along - I.lo) / (I.hi - I.lo))) : 0.5, c: I.half > 0 ? (cm => Math.min(cm, Math.max(-cm, (across - t / 2) / I.half)))(Math.max(0, (t / 2 - a - 0.02 * t) / I.half)) : 0 });
      const q = fromRel(p, st.S, st.rel)[drag.i]; drag.c.forEach(c => { c.setAttribute("cx", q[0]); c.setAttribute("cy", q[1]); });
      compute();
    });
    const end = () => { if (!drag) return; drag = null; syncForm(); compute(true); };
    svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", end);
  }
  function change(k, val) {
    if (["L", "H", "t", "b", "r", "F"].includes(k)) st.p[k] = val;
    else if (k === "S") st.S = val;
    else if (k === "n") { st.n = Math.round(val); st.rel = layout(st.fam, st.n, st.off); }
    else if (k === "off") { st.off = val; st.rel.forEach((h, i) => h.c = val * (Math.sign(h.c) || (i % 2 ? -1 : 1))); }
    st.pristine = false; syncForm(); compute();
  }
  $("#f-fam").addEventListener("change", e => { st.fam = e.target.value; loadPreset(); syncForm(); compute(true); });
  $("#f-src").addEventListener("change", e => { st.src = e.target.value; loadPreset(); syncForm(); compute(true); });
  $("#tst-next").addEventListener("click", () => { loadPreset(); syncForm(); compute(true); });
  $("#reset").addEventListener("click", () => { if (st.src === "test") st.k[st.fam] = (st.k[st.fam] ?? 0) - 1; loadPreset(); syncForm(); compute(true); });

  // ------------------------------------------------------------------ worker
  const W = new Worker("lbgnn-worker.js");
  let seq = 0, busy = false, pending = null, last = {}, timer = 0;
  function compute(now) { clearTimeout(timer); timer = setTimeout(send, now ? 0 : 140); $("#v3d .plot-title") && ($("#v3d .plot-title").dataset.busy = "1"); }
  function send() { const job = { id: ++seq, p: { ...st.p }, holes: holesNow(), fe: true }; if (busy) { pending = job; return; } busy = true; W.postMessage(job); last = { id: job.id, holes: job.holes, p: job.p, test: st.pristine ? st.test : null }; }
  W.onmessage = e => {
    const m = e.data;
    if (m.id !== last.id) return;
    if (m.error) { $("#v3d").innerHTML = `<div class="err">${esc(m.error)}</div>`; busy = false; next(); return; }
    if (m.fe) { last.fe = m.fe; last.t_fe = m.t_fe; render(); busy = false; next(); return; }
    Object.assign(last, m); render();
    if (m.measures && m.measures.error) { busy = false; next(); }
  };
  W.onerror = e => { $("#v3d").innerHTML = `<div class="err">The calculation could not start (${esc(e.message || "worker error")}).</div>`; };
  function next() { if (pending) { const j = pending; pending = null; busy = true; W.postMessage(j); last = { id: j.id, holes: j.holes, p: j.p, test: st.pristine ? st.test : null }; } }

  // ------------------------------------------------------------------ 3D view (same viewer as the other models)
  let G3 = null;
  function view3d() {
    const el = $("#v3d");
    if (!G3) {
      el.innerHTML = `<div class="plot"><div class="plot-title">Finite-element model — von Mises stress</div><div class="gl-wrap"><canvas class="gl"></canvas><div class="gl-hint">drag to rotate · shift-drag or right-drag to pan · Ctrl/⌘ + scroll or pinch to zoom · double-click to reset</div><div class="gl-zoom"><button title="zoom in" data-z="0.83">+</button><button title="zoom out" data-z="1.2">−</button><button title="reset view" data-z="0">⟲</button></div><div class="gl-load" id="busy">Solving…</div></div><div class="gl-legend"></div><label class="gl-ctl">Exaggerate deflection<input type="range" min="0" max="1" step="0.01" value="0.5"><span></span></label></div>`;
      const view = GL3D.create($("canvas", el), { up: [0, 1, 0], yaw: -1.2, pitch: 0.35 });
      G3 = { view, scale: 0.5, key: "" };
      $$(".gl-zoom button", el).forEach(b => b.addEventListener("click", () => +b.dataset.z ? view.zoom(+b.dataset.z) : view.reset()));
      $(".gl-ctl input", el).addEventListener("input", e => { G3.scale = +e.target.value; draw3d(); });
    }
    return G3;
  }
  function draw3d() {
    const g = view3d(), s = last.fe, el = $("#v3d");
    $("#busy").style.display = s ? "none" : "";
    if (!s) return;
    let maxU = 0, span = 0; s.u.forEach(q => maxU = Math.max(maxU, Math.hypot(q[0], q[1]))); s.nodes.forEach(q => span = Math.max(span, q[0], q[1]));
    const amp = maxU > 0 ? g.scale * 0.15 * span / maxU : 0, sv = s.vm.slice().sort((a, b) => a - b), hi = sv[Math.floor(0.99 * (sv.length - 1))];
    $(".gl-ctl span", el).textContent = maxU > 0 ? ` deflection shown ×${fmt(amp)}` : "";
    const N = s.nodes, U = s.u, b = last.p.b, pos = [], col = [], edge = new Map(), P = i => [N[i][0] + amp * U[i][0], N[i][1] + amp * U[i][1]];
    const tri = (a, bb, c, cc) => { pos.push(...a, ...bb, ...c); for (let q = 0; q < 3; q++) col.push(...cc); };
    s.tris.forEach((t, e) => { const cc = GL3D.cmap(s.vm[e] / (hi || 1)), [p0, p1, p2] = t.map(P);
      tri([p0[0], p0[1], 0], [p1[0], p1[1], 0], [p2[0], p2[1], 0], cc); tri([p0[0], p0[1], b], [p2[0], p2[1], b], [p1[0], p1[1], b], cc);
      [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].forEach(([a, c]) => { const k = a < c ? a + "_" + c : c + "_" + a; edge.set(k, edge.has(k) ? null : [a, c, cc]); }); });
    edge.forEach(q => { if (!q) return; const [a, c, cc] = q, pa = P(a), pc = P(c); tri([pa[0], pa[1], 0], [pc[0], pc[1], 0], [pc[0], pc[1], b], cc); tri([pa[0], pa[1], 0], [pc[0], pc[1], b], [pa[0], pa[1], b], cc); });
    g.view.setMeshes([{ pos: new Float32Array(pos), col: new Float32Array(col) }]);
    const key = [last.p.L, last.p.H, b].join();
    if (g.key !== key) { g.view.frame([last.p.L / 2.2, last.p.H / 2.2, b / 2], Math.max(last.p.L, last.p.H) * 0.78); g.key = key; }
    $(".gl-legend", el).innerHTML = `<span>von Mises</span><i class="cbar"></i><span>0 – ${fmt(hi)} MPa</span><span style="color:var(--faint)">colour scale capped at the 99th percentile · ${fmt(s.n_elements)} elements, solved in ${fmt(last.t_fe)} ms</span>`;
  }

  // ------------------------------------------------------------------ results of one design
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const pct = (a, ref) => (a - ref) / ref * 100;
  const sgn = x => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(1) + "%";
  function render() {
    const L = last;
    if (L.measures && L.measures.error) {
      G3 = null; $("#v3d").innerHTML = `<div class="err">This bracket cannot be built: ${esc(L.measures.error)}. Change the sliders (for example, fewer or smaller holes, or a thicker leg).</div>`;
      $("#vm").innerHTML = ""; $("#vtab").innerHTML = ""; $("#vgraph").innerHTML = ""; domainView(L.domain || []); post(); return;
    }
    if (!L.mlp) return;
    if (!$("#v3d canvas")) G3 = null;
    draw3d();
    const T = L.test, fe = L.fe, ref = T ? [T.fea[0], T.fea[1]] : fe ? [fe.max_disp, fe.p95_vm_area_weighted] : null;
    const refName = T ? "paper's FEA" : "FEA here";
    const md = mean(L.mlp.max_disp), ms = mean(L.mlp.p95), gd = mean(L.gnn.max_disp), gs = mean(L.gnn.p95);
    const rng = a => `5 models: ${fmt(Math.min(...a))}–${fmt(Math.max(...a))}`;
    const st_ = e => Math.abs(e) <= 2 ? "ok" : Math.abs(e) <= 5 ? "warn" : "bad";
    const card = (label, val, unit, a, j) => ({ label, value: val, unit, note: ref ? `${sgn(pct(val, ref[j]))} vs ${refName} · ${rng(a)}` : rng(a), status: ref ? st_(pct(val, ref[j])) : "" });
    const items = [
      { label: "FEA here — max displacement", value: fe ? fe.max_disp : "…", unit: "mm", note: T ? (fe ? `${sgn(pct(fe.max_disp, T.fea[0]))} vs paper's FEA` : "solving…") : "reference for this design" },
      { label: "FEA here — p95 stress", value: fe ? fe.p95_vm_area_weighted : "…", unit: "MPa", note: T ? (fe ? `${sgn(pct(fe.p95_vm_area_weighted, T.fea[1]))} vs paper's FEA` : "solving…") : `yield 276 MPa${fe ? " · safety factor " + fmt(276 / fe.p95_vm_area_weighted) : ""}` },
      card("Descriptor MLP — displacement", md, "mm", L.mlp.max_disp, 0), card("Descriptor MLP — p95 stress", ms, "MPa", L.mlp.p95, 1),
      card("GNN — displacement", gd, "mm", L.gnn.max_disp, 0), card("GNN — p95 stress", gs, "MPa", L.gnn.p95, 1)];
    $("#vm").innerHTML = items.map(i => `<div class="xm ${i.status || ""}"><span>${esc(i.label)}</span><b>${typeof i.value === "number" ? fmt(i.value) : esc(i.value)}<small> ${esc(i.unit)}</small></b>${i.note ? `<em>${esc(i.note)}</em>` : ""}</div>`).join("");
    // comparison table
    const cell = (x, r) => x === null || x === undefined ? "—" : `${fmt(x)}${r ? ` <small class="${Math.abs(pct(x, r)) <= 2 ? "g" : Math.abs(pct(x, r)) <= 5 ? "w" : "b"}">${sgn(pct(x, r))}</small>` : ""}`;
    const rows = [["Max displacement [mm]", 0, "max_disp"], ["p95 von Mises, area-weighted [MPa]", 1, "p95_vm_area_weighted"]];
    const cols = ["Quantity", "FEA here (your browser)", ...(T ? ["Paper FEA (h = 0.25 mm)", "Paper: descriptor MLP", "Paper: GNN"] : []), "Descriptor MLP here", "GNN here"];
    const body = rows.map(([q, j, k]) => [esc(q), cell(fe ? fe[k] : null, T ? T.fea[j] : null), ...(T ? [fmt(T.fea[j]), cell(mean(T.pred[j]), T.fea[j]), cell(mean(T.pred[2 + j]), T.fea[j])] : []),
      cell(j ? ms : md, ref ? ref[j] : null), cell(j ? gs : gd, ref ? ref[j] : null)]);
    if (fe) body.push([esc("Max von Mises [MPa] (secondary, mesh-sensitive)"), fmt(fe.max_vm), ...(T ? [fmt(T.fea[3]), "—", "—"] : []), "—", "—"]);
    $("#vtab").innerHTML = `<div class="plot"><div class="plot-title">Side by side</div><div class="tablewrap"><table class="t"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${body.map(r => `<tr>${r.map((c, i) => `<td class="${i ? "num" : ""}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="caption">Model values are the mean of the 5 fitted models (training seeds 100–104); percentages are relative to ${T ? "the paper's FEA label" : "the FEA solved here"}. ${T ? "“Paper” columns are the authors' saved results for this held-out design; “here” columns are recomputed in your browser from the same geometry." : ""} Time here: descriptor ${fmt(L.t_mlp)} ms · GNN graph ${fmt(L.t_graph)} ms + 10 networks ${fmt(L.t_gnn)} ms${fe ? ` · FEA ${fmt(L.t_fe)} ms` : ""}.</div></div>`;
    graphView(L); domainView(L.domain); post();
  }
  function graphView(L) {
    const G = L.graph, { L: Lx, H } = L.p, w = 420, s = (w - 20) / Math.max(Lx, H), h = H * s + 20, X = x => 10 + x * s, Y = y => h - 10 - y * s;
    let e = ""; G.nb.forEach((n, i) => n.forEach(j => { if (j > i) e += `M${X(G.pos[i][0]).toFixed(1)} ${Y(G.pos[i][1]).toFixed(1)}L${X(G.pos[j][0]).toFixed(1)} ${Y(G.pos[j][1]).toFixed(1)}`; }));
    const col = x => x[4] ? "#1270c7" : x[5] ? "#d62f2f" : x[3] ? ORANGE : x[2] ? "#1e1e1f" : "#9b9b9e";
    const pts = G.pos.map((q, i) => `<circle cx="${X(q[0]).toFixed(1)}" cy="${Y(q[1]).toFixed(1)}" r="${G.x[i][2] || G.x[i][3] ? 1.9 : 1.4}" fill="${col(G.x[i])}"/>`).join("");
    const holes = L.holes.map(([cx, cy, a]) => `<circle cx="${X(cx)}" cy="${Y(cy)}" r="${a * s}" fill="none" stroke="${ORANGE}" stroke-opacity=".35"/>`).join("");
    const m = L.measures, lg = [["#9b9b9e", "inside"], ["#1e1e1f", "outer edge"], [ORANGE, "hole edge"], ["#1270c7", "clamped"], ["#d62f2f", "loaded"]];
    $("#vgraph").innerHTML = `<div class="plot"><div class="plot-title">What each model sees</div>
      <svg viewBox="0 0 ${w} ${h}" width="100%" class="gsvg"><path d="${e}" stroke="#9b9b9e" stroke-opacity=".28" stroke-width=".5" fill="none"/>${holes}${pts}</svg>
      <div class="gl-legend">${lg.map(([c, t]) => `<span class="lg"><i style="background:${c}"></i>${t}</span>`).join("")}</div>
      <div class="caption"><b>GNN:</b> 512 points (75% inside, 25% on edges), each joined to its 12 nearest neighbours, plus the 6 global values. <b>Descriptor MLP:</b> 25 numbers — the 6 global values, ${m.hole_count} hole${m.hole_count === 1 ? "" : "s"}, removed area ${fmt(100 * m.hole_area_fraction)}%, boundary multiplier ${fmt(m.boundary_multiplier)}, inverse compactness ${fmt(m.inverse_compactness)}, minimum ligament ${fmt(m.min_ligament_over_t)}·t, placement and hole statistics. The graph's points are drawn at random here, so they differ from the paper's (see notes below).</div></div>`;
  }
  function domainView(dom) {
    const bad = dom.filter(d => !d.ok);
    $("#vdom").innerHTML = `<div class="plot"><div class="plot-title">Inside the paper's design domain?</div>
      <div class="dom ${bad.length ? "out" : "in"}">${bad.length ? `Outside the training domain on ${bad.length} rule${bad.length > 1 ? "s" : ""}: predictions are extrapolations and were not tested in the paper.` : "Yes — every rule of the paper's sampling domain holds."}</div>
      <ul class="rules">${dom.map(d => `<li class="${d.ok ? "ok" : "no"}"><span>${d.ok ? "✓" : "✕"}</span>${esc(d.rule)}<em>${typeof d.value === "number" ? fmt(d.value) : esc(d.value)}</em></li>`).join("")}</ul>
      <div class="caption">The CAD models of Fig. 1 illustrate the four levels; some of their holes are larger or closer to an edge than the paper's dataset allows, so the check above can flag them.</div></div>`;
  }

  // ------------------------------------------------------------------ paper results
  function results() {
    const H = D.accuracy_by_hole_count, sel = (fam, tg) => H.hole_count.map((_, i) => i).filter(i => H.analysis[i] === "primary" && H.family[i] === fam && H.target[i] === tg);
    const fig3 = (tg, unit, title) => { const s = []; [["descriptor", "Descriptor MLP", BLUE], ["gnn", "GNN", ORANGE]].forEach(([f, n, c]) => { const ix = sel(f, tg), x = ix.map(i => H.hole_count[i]), m = ix.map(i => H.MAE_mean[i]), sd = ix.map(i => H.MAE_seed_std[i]);
      s.push({ name: n, x, y: m, color: c }, { name: n + " ± 1 SD across seeds", x: x.concat(x.slice().reverse()), y: m.map((v, k) => v + sd[k]).concat(m.map((v, k) => v - sd[k]).reverse()), color: c, dash: true }); });
      return { title, xlabel: "number of holes", ylabel: `test MAE [${unit}]`, series: s }; };
    const LC = D.learning_curves, lc = (tg, unit) => { const s = []; [["descriptor_mlp", "Descriptor MLP", BLUE], ["point_gnn", "GNN", ORANGE]].forEach(([f, n, c]) => { const ix = LC.family.map((_, i) => i).filter(i => LC.family[i] === f && LC.target[i] === tg);
      s.push({ name: n, x: ix.map(i => LC.training_groups[i]), y: ix.map(i => LC.validation_MAE_mean[i]), color: c }); }); return { title: `Learning curves — ${tg === "max_disp" ? "max displacement" : "p95 stress"}`, xlabel: "training groups (9 designs each)", ylabel: `validation MAE [${unit}]`, series: s }; };
    const MC = D.mesh_changes, mc = tg => { const s = []; [[0.35, "0.35 → 0.25 mm", BLUE], [0.25, "0.25 → 0.18 mm", ORANGE]].forEach(([h, n, c]) => { const ix = MC.target.map((_, i) => i).filter(i => MC.target[i] === tg && MC.coarse_h_mm[i] === h);
      s.push({ name: n, x: ix.map(i => MC.hole_count[i]), y: ix.map(i => MC.absolute_change_pct[i]), color: c, points: true }); }); return { title: `Mesh convergence — ${tg === "max_disp" ? "max displacement" : "p95 stress"}`, xlabel: "number of holes", ylabel: "change between meshes [%]", series: s, hline: { y: 1, label: "1% criterion" } }; };
    const plots = [fig3("max_disp", "mm", "Test error by hole count — max displacement"), fig3("p95_vm_area_weighted", "MPa", "Test error by hole count — p95 stress"),
      lc("max_disp", "mm"), lc("p95_vm_area_weighted", "MPa"), mc("max_disp"), mc("p95_vm_area_weighted")];
    const TM = D.timing, tget = (mode, met) => { const i = TM.mode.findIndex((m, k) => m === mode && TM.metric[k] === met); return i < 0 ? null : TM.median_seconds[i] * 1000; };
    const B = i => `${A.relative_MAE_reduction_pct[i].toFixed(1)}% (95% CI ${A.reduction_CI95_low_pct[i].toFixed(1)}–${A.reduction_CI95_high_pct[i].toFixed(1)}%)`;
    const items = [{ label: "GNN error reduction — displacement", value: A.relative_MAE_reduction_pct[pi[0]], unit: "%", note: `MAE ${fmt(A.descriptor_MAE[pi[0]])} → ${fmt(A.gnn_MAE[pi[0]])} mm · ${B(pi[0])}`, status: "ok" },
      { label: "GNN error reduction — p95 stress", value: A.relative_MAE_reduction_pct[pi[1]], unit: "%", note: `MAE ${fmt(A.descriptor_MAE[pi[1]])} → ${fmt(A.gnn_MAE[pi[1]])} MPa · ${B(pi[1])}`, status: "ok" },
      { label: "Time per design — descriptor", value: tget("descriptor_primary", "end_to_end_seconds"), unit: "ms", note: "inputs + both predictions (paper, Apple M4 Pro)" },
      { label: "Time per design — GNN", value: tget("gnn_primary", "end_to_end_seconds"), unit: "ms", note: "graph building + both predictions" },
      { label: "Time per design — FEA", value: tget("fe", "end_to_end_seconds"), unit: "ms", note: "mesh, solve, stresses at h = 0.25 mm" }];
    $("#rviews").innerHTML = `<div class="xv xv-metrics">${items.map(i => `<div class="xm ${i.status || ""}"><span>${esc(i.label)}</span><b>${i.value === null ? "—" : fmt(i.value)}<small> ${esc(i.unit)}</small></b><em>${esc(i.note)}</em></div>`).join("")}</div>` +
      plots.map(p => `<div class="xv"><div class="plot"><div class="plot-title">${esc(p.title)}</div>${linePlot({ ...p, height: 250 })}</div></div>`).join("") +
      `<div class="xv wide pfsel"><span>Predicted vs FEA on held-out designs —</span><select id="pf" class="sel sm"><option value="all">all 1665 designs</option>${Object.entries(FAM).map(([k, f]) => `<option value="${k}">${esc(f.name)} (${byFam(k).length})</option>`).join("")}</select></div><div class="xv" id="par0"></div><div class="xv" id="par1"></div>`;
    const parity = () => { const f = $("#pf").value, L = f === "all" ? TEST : byFam(f);
      [0, 1].forEach(j => { const x = L.map(c => c.fea[j]), lo = Math.min(...x), hi = Math.max(...x), pm = L.map(c => mean(c.pred[j])), pg = L.map(c => mean(c.pred[2 + j]));
        const neg = j ? 0 : pm.concat(pg).filter(v => v <= 0).length;
        $("#par" + j).innerHTML = `<div class="plot"><div class="plot-title">${j ? "p95 stress" : "Max displacement"} — predicted vs FEA</div>` + linePlot({ xlabel: `FEA ${j ? "p95 stress [MPa]" : "max displacement [mm]"}`, ylabel: "predicted (mean of 5 models)", height: 300, logx: !j, logy: !j, series: [
          { name: "Descriptor MLP", x, y: pm, color: BLUE, points: true, ids: L.map(c => c.id) }, { name: "GNN", x, y: pg, color: ORANGE, points: true, ids: L.map(c => c.id) },
          { name: "perfect prediction", x: [lo, hi], y: [lo, hi], color: GREY, dash: true }] }) +
          `<div class="caption">${L.length} designs · MAE: descriptor ${fmt(mean(L.map((c, k) => Math.abs(pm[k] - c.fea[j]))))}, GNN ${fmt(mean(L.map((c, k) => Math.abs(pg[k] - c.fea[j]))))} ${j ? "MPa" : "mm"} (error of the 5-model mean; the paper averages single-model errors, so its values are slightly higher).${j ? "" : ` Log scales${neg ? `; ${neg} negative predictions of very small displacements cannot be drawn` : ""}.`}</div></div>`; });
      post(); };
    $("#pf").addEventListener("change", parity); parity();
  }

  const V = D.validation, gb = V.gnn_browser_graphs;
  $("#foot").innerHTML = `<p><b>Paper:</b> P. Dachkinov, T. Tanev, “Selecting descriptor models and graph neural networks for structural response prediction of varying geometric complexity”, <i>Discover Applied Sciences</i> (2026), <a href="${D.source.paper}" target="_blank" rel="noopener">doi:10.1007/s42452-026-10128-8</a> (CC BY 4.0). Code: <a href="${D.source.code}" target="_blank" rel="noopener">Zenodo 10.5281/zenodo.23104545</a>. Data and fitted models: <a href="${D.source.data}" target="_blank" rel="noopener">Zenodo 10.5281/zenodo.23104827</a>.</p>
    <p><b>How this page was checked.</b> The descriptor MLPs and GNNs are the authors' fitted models (weights stored as 32-bit floats). On the paper's own stored graphs the GNN port reproduces the saved predictions to 6–7 significant digits; the MLP port matches to within 0.003%. The GNN graph is rebuilt here with the paper's sampling rules but a different random generator: over all 1665 test designs this changes the test MAE from ${gb.disp.MAE_paper_graphs} to ${gb.disp.MAE_browser_graphs} mm and from ${gb.p95.MAE_paper_graphs} to ${gb.p95.MAE_browser_graphs} MPa (median change per design ${(100 * gb.disp.median_rel_diff_5seed_mean).toFixed(2)}% and ${(100 * gb.p95.median_rel_diff_5seed_mean).toFixed(2)}%). The finite-element model uses the paper's formulation (plane stress, linear triangles, Al 6061-T6, clamped left face, uniform end traction) on a graded mesh coarser than the paper's 0.25 mm; on ${V.fe.designs} held-out designs it was within ${V.fe.disp_err_pct[0]}% to ${V.fe.disp_err_pct[1]}% of the paper's maximum displacement and ${V.fe.p95_err_pct[0]}% to ${V.fe.p95_err_pct[1]}% of its p95 stress; the local maximum stress differs more (${V.fe.maxvm_err_pct[0]}% to ${V.fe.maxvm_err_pct[1]}%) and is shown only for reference, as in the paper. Plane-stress, linear-elastic model: it does not check yielding, buckling or fatigue.</p>
    <p>CAD presets: the authors' Fig. 1 models (L = 120, H = 90, t = 12, r = 8, b = 40 mm); the load F = 1000 N is chosen here. Triangulation: Delaunator (ISC licence). Everything runs in your browser; nothing is sent anywhere.</p>`;

  let post = () => {};
  if (window.self !== window.top) post = () => requestAnimationFrame(() => parent.postMessage({ smx: "height", page: "lbracket-gnn", h: Math.ceil($(".wrap").getBoundingClientRect().height) }, "*"));
  new ResizeObserver(() => post()).observe(document.body);
  window.addEventListener("themechange", () => { if (last.fe) draw3d(); });

  loadPreset(); syncForm(); results(); compute(true);
})();
