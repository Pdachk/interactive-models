/* Conservative GNN screening (L-bracket) — JavaScript port of ScienceMorphiX's verify.py for this paper (MIT).
   Re-analyses the author's saved GNN predictions and FEA table (bundled in the page). The GNN itself is not re-trained or run here. */
(function () {
  "use strict";
  const YIELD = 276.0, DISP_FRAC = 0.10, T = ["max_displacement_mm", "p95_von_mises_MPa", "max_von_mises_MPa"];
  let D = null, FE = null, idx = null;
  function init(data, fe) {
    D = data; FE = fe;
    const fc = D.fea.cols, rows = D.fea.rows;
    const fea = rows.map(r => ({ id: r[0], x: r.slice(1, 7), y: r.slice(7, 10) }));
    const byId = new Map(fea.map(r => [r.id, r]));
    const valid = fea.filter(r => r.x.concat(r.y).every(Number.isFinite) && r.y[0] <= 0.10 * r.x[0]);
    const pos = new Map(valid.map((r, k) => [r.id, k]));
    const unpack = s => s.rows.map(r => ({ id: r[0], tru: [r[1], r[3], r[5]], pred: [r[2], r[4], r[6]] }));
    idx = { fea, byId, valid, pos, test: unpack(D.test), val: unpack(D.val), cols: fc };
    return idx;
  }
  function percentile(a, q) { const s = Float64Array.from(a).sort(), p = (s.length - 1) * q / 100, lo = Math.floor(p), hi = Math.ceil(p); return s[lo] + (s[hi] - s[lo]) * (p - lo); }
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  function margins(pc = 95) { return T.map((_, j) => percentile(idx.val.map(r => Math.abs(r.pred[j] - r.tru[j])), pc)); }
  function screen(pc = 95, yld = YIELD, dispFrac = DISP_FRAC) {
    const m = margins(pc), out = { n: idx.test.length, margins: m, pass: 0, fail: 0, defer: 0, false_safe: 0, false_fail: 0, decisions: [], ids: [], true_max: [], pred_max: [] };
    for (const r of idx.test) {
      const lim = [dispFrac * idx.byId.get(r.id).x[0], yld, yld];
      const up = [0, 1, 2].every(j => r.pred[j] + m[j] < lim[j]), lo = [0, 1, 2].some(j => r.pred[j] - m[j] > lim[j]);
      const d = up ? "pass" : lo ? "fail" : "defer", safe = [0, 1, 2].every(j => r.tru[j] <= lim[j]);
      out[d]++; if (d === "pass" && !safe) out.false_safe++; if (d === "fail" && safe) out.false_fail++;
      out.decisions.push(d); out.ids.push(r.id); out.true_max.push(r.tru[2]); out.pred_max.push(r.pred[2]);
    }
    out.automated = out.pass + out.fail; out.automated_rate = out.automated / out.n;
    return out;
  }
  function decisionPlot(r, y = YIELD) {
    const ser = [];
    [["pass", "pass", "#35d0bd"], ["fail", "fail", "#f0727a"], ["defer", "defer to FEA", "#f0b44c"]].forEach(([d, name, color]) => {
      const k = r.decisions.map((q, i) => q === d ? i : -1).filter(i => i >= 0);
      if (k.length) ser.push({ name, color, x: k.map(i => r.true_max[i]), y: k.map(i => r.pred_max[i]), points: true, ids: k.map(i => "case_" + String(r.ids[i]).padStart(5, "0")) });
    });
    return { title: "Decisions on the test set (max stress shown)", xlabel: "FEA max von Mises [MPa]", ylabel: "GNN prediction [MPa]", series: ser, hline: { y, label: `limit ${y.toFixed(0)} MPa` }, vline: { x: y, label: "limit" } };
  }
  // quadratic ridge (author's baseline): standardise, [1, z, z_i z_j (i ≤ j)], ridge on log1p(y), intercept not penalised
  function quad(z) { const o = [1, ...z]; for (let i = 0; i < z.length; i++) for (let j = i; j < z.length; j++) o.push(z[i] * z[j]); return o; }
  function solveSym(A, b) {   // Gaussian elimination with partial pivoting (A small, dense); b is a matrix (n × k)
    const n = A.length, M = A.map((r, i) => r.concat(b[i]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k < M[r].length; k++) M[r][k] -= f * M[c][k]; }
    }
    const k = b[0].length, X = Array.from({ length: n }, () => new Array(k).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let q = 0; q < k; q++) { let s = M[i][n + q]; for (let j = i + 1; j < n; j++) s -= M[i][j] * X[j][q]; X[i][q] = s / M[i][i]; }
    return X;
  }
  function stats(X) { const n = X.length, d = X[0].length, mu = new Array(d).fill(0), sd = new Array(d).fill(0); X.forEach(r => r.forEach((v, j) => mu[j] += v / n)); X.forEach(r => r.forEach((v, j) => sd[j] += (v - mu[j]) ** 2 / n)); return { mu, sd: sd.map(v => Math.sqrt(v) || 1) }; }
  function ridge(X, Y, alpha = 1e-4) {
    const { mu, sd } = stats(X), Phi = X.map(r => quad(r.map((v, j) => (v - mu[j]) / sd[j]))), p = Phi[0].length;
    const A = Array.from({ length: p }, () => new Array(p).fill(0)), B = Array.from({ length: p }, () => new Array(Y[0].length).fill(0));
    Phi.forEach((f, n) => { for (let i = 0; i < p; i++) { for (let j = 0; j < p; j++) A[i][j] += f[i] * f[j]; Y[n].forEach((y, q) => B[i][q] += f[i] * Math.log1p(y)); } });
    for (let i = 1; i < p; i++) A[i][i] += alpha;
    const W = solveSym(A, B);
    return x => { const f = quad(x.map((v, j) => (v - mu[j]) / sd[j])); return W[0].map((_, q) => Math.max(Math.expm1(f.reduce((s, v, i) => s + v * W[i][q], 0)), 0)); };
  }
  let SUR = null;
  function surrogate() {
    if (SUR) return SUR;
    const V = idx.valid, X = V.map(r => r.x), Y = V.map(r => r.y), tr = D.train_ids.map(i => idx.pos.get(i)), va = idx.val.map(r => idx.pos.get(r.id));
    const f = ridge(tr.map(k => X[k]), tr.map(k => Y[k])), m = T.map((_, j) => percentile(va.map(k => Math.abs(f(X[k])[j] - Y[k][j])), 95));
    return (SUR = { f, m, X, Y, ids: V.map(r => r.id), sd: stats(X).sd });
  }
  function rules(p) {
    const bad = [];
    if (!(p.t < 0.35 * Math.min(p.L, p.H))) bad.push("t must be < 0.35 × min(L, H)");
    if (!(p.r_i <= 0.8 * p.t)) bad.push("r_i must be ≤ 0.8 t");
    if (!(p.L >= 3 * p.t)) bad.push("L must be ≥ 3 t"); if (!(p.H >= 3 * p.t)) bad.push("H must be ≥ 3 t"); if (!(p.b >= 2 * p.t)) bad.push("b must be ≥ 2 t");
    return bad;
  }
  const f3 = (v, d) => Number(v).toFixed(d);
  function bracket(p) {
    const bad = rules(p);
    if (bad.length) return { views: [{ type: "note", text: "These dimensions are outside the paper's design family (author's validity rules): " + bad.join("; ") + ". Adjust the sliders." }] };
    const s = FE.solve(p.L, p.H, p.t, p.b, p.r_i, p.F, p.h), S = surrogate(), x = [p.L, p.H, p.t, p.b, p.r_i, p.F], yhat = S.f(x), m = S.m;
    const lim = [0.1 * p.L, YIELD, YIELD], fe = [s.max_displacement_mm, s.p95_von_mises_MPa, s.max_von_mises_MPa];
    const dec = [0, 1, 2].every(j => yhat[j] + m[j] < lim[j]) ? "pass" : [0, 1, 2].some(j => yhat[j] - m[j] > lim[j]) ? "fail" : "defer to FEA";
    const feSafe = [0, 1, 2].every(j => fe[j] <= lim[j]);
    let k = 0, bd = Infinity; S.X.forEach((r, i) => { const d = r.reduce((a, v, j) => a + ((v - x[j]) / S.sd[j]) ** 2, 0); if (d < bd) { bd = d; k = i; } });
    const near = S.Y[k], cap = Math.max(FE.percentile(s.vm, 99), 1e-9), st = (v, L) => v <= L ? "ok" : "bad";
    return { views: [
      { type: "mesh3d", title: `Live FEA of your L-bracket — von Mises stress (${s.n_elements} elements)`, nodes: s.nodes, tris: s.tris, field: s.vm, u: s.u, b: p.b, field_label: "von Mises", unit: "MPa",
        fmin: 0, fmax: Math.round(cap * 10) / 10, legend_note: "colour scale capped at the 99th percentile; the clamped corners are stress singularities", up: [0, 1, 0], yaw: -1.2, pitch: 0.35 },
      { type: "metrics", items: [
        { label: "Max displacement (FEA)", value: fe[0], unit: "mm", status: st(fe[0], lim[0]), note: `limit 0.1·L = ${lim[0].toFixed(1)} mm` },
        { label: "p95 von Mises (FEA)", value: fe[1], unit: "MPa", status: st(fe[1], YIELD), note: "limit σy = 276 MPa" },
        { label: "Max von Mises (FEA)", value: fe[2], unit: "MPa", status: st(fe[2], YIELD), note: "mesh-dependent at the corner" },
        { label: "Safety factor (p95)", value: YIELD / Math.max(fe[1], 1e-9), unit: "", status: fe[1] < YIELD ? "ok" : "bad" },
        { label: "Screening decision (surrogate + margin)", value: dec, unit: "", status: (dec === "pass" && feSafe) || (dec === "fail" && !feSafe) ? "ok" : dec.startsWith("defer") ? "warn" : "bad", note: "FEA says " + (feSafe ? "safe" : "unsafe") }] },
      { type: "table", title: "Three ways to answer the same question", columns: ["Quantity", "Live FEA (this page)", "Quadratic-ridge surrogate ± 95% margin", "Nearest design in the author's dataset"],
        rows: T.map((t, j) => [t.replace(/_/g, " "), fe[j], `${f3(yhat[j], j ? 1 : 3)} ± ${f3(m[j], j ? 1 : 3)}`, near[j]]),
        caption: `Live FEA: ScienceMorphiX's own plane-stress solver running in your browser, mesh size ${p.h} mm (the paper used 1.0 mm). Surrogate: quadratic ridge trained here on the paper's training designs, margins from its validation designs. Nearest dataset design: case_${String(S.ids[k]).padStart(5, "0")} (the author's FEA label). The GNN itself is not run here.` },
    ] };
  }
  function stressC4(p) {
    const r = screen(p.percentile, p.yield, p.disp_frac), holds = r.false_safe <= p.max_false_safe;
    return { holds, value: `pass ${r.pass} · fail ${r.fail} · defer ${r.defer} → ${(100 * r.automated_rate).toFixed(1)}% automated, ${r.false_safe} false-safe, ${r.false_fail} false-fail`,
      criterion: `at most ${p.max_false_safe} false-safe case(s) among ${r.n} test designs`,
      message: `Margins at the ${p.percentile.toFixed(1)}th percentile of validation errors: ${r.margins[0].toFixed(3)} mm, ${r.margins[1].toFixed(1)} MPa, ${r.margins[2].toFixed(1)} MPa. Uses the author's saved predictions; no retraining.`,
      plot: decisionPlot(r, p.yield), r };
  }
  const EXPLORE = [{ id: "bracket3d", tab: "3D L-bracket", title: "Explore the L-bracket in 3D", description: "Change the geometry and the load: a finite-element model is solved live in your browser and shown in 3D with the stress field and the exaggerated deflection. The surrogate prediction and the paper's pass / fail / defer rule are shown next to it.", fn: bracket, debounce: 90,
    inputs: [["L", "Horizontal leg length L", "mm", 50, 160, 1, 100], ["H", "Vertical leg height H", "mm", 40, 140, 1, 80], ["t", "Leg thickness t", "mm", 4, 18, 0.5, 8], ["b", "Width b", "mm", 20, 70, 1, 40],
      ["r_i", "Inner fillet radius r_i", "mm", 2, 15, 0.5, 5], ["F", "End load F", "N", 100, 2000, 10, 1000], ["h", "FE mesh size h", "mm", 0.8, 4, 0.1, 1.5]] },
  { id: "stress", tab: "Screening policy", title: "Choose your own margin and limits: how many designs are automated, and how many are wrongly passed?", description: "The paper's pass / fail / defer rule applied to the author's 271 saved test predictions. Move the margin percentile and the limits; every point is one test design.", fn: p => { const s = stressC4(p); return { views: [
      { type: "verdict", holds: s.holds, value: s.value, criterion: s.criterion, message: s.message },
      { type: "plot", wide: true, ...s.plot, square: true },
      { type: "plot", wide: true, title: "Safety–automation trade-off vs margin percentile (your limits)", xlabel: "margin percentile [%]", ylabel: "cases (of 271)", vline: { x: p.percentile, label: "your margin" }, series: (() => { const ps = []; for (let q = 50; q <= 100; q += 1) ps.push(q); const c = ps.map(q => screen(q, p.yield, p.disp_frac)); return [{ name: "automated", x: ps, y: c.map(r => r.automated) }, { name: "false-safe", x: ps, y: c.map(r => r.false_safe) }, { name: "false-fail", x: ps, y: c.map(r => r.false_fail), dash: true }]; })() }] }; },
    inputs: [["percentile", "Margin percentile", "%", 50, 100, 0.5, 95], ["yield", "Allowable stress σ", "MPa", 150, 400, 1, 276], ["disp_frac", "Displacement limit (fraction of L)", "", 0.01, 0.2, 0.005, 0.1], ["max_false_safe", "Accepted false-safe cases", "", 0, 10, 1, 1]] },
  ].map(e => ({ ...e, inputs: e.inputs.map(([key, label, unit, min, max, step, def]) => ({ key, label, unit, min, max, step, default: def })) }));

  // ---------------------------------------------------------------- browser re-computation (same method as verify.py)
  function metrics(rows, j) { const e = rows.map(r => r.pred[j] - r.tru[j]), y = rows.map(r => r.tru[j]), my = mean(y); return [mean(e.map(Math.abs)), Math.sqrt(mean(e.map(v => v * v))), 1 - e.reduce((s, v) => s + v * v, 0) / y.reduce((s, v) => s + (v - my) ** 2, 0)]; }
  function recompute(onFEA) {
    const o = {}, V = idx.valid;
    const p95u = V.filter(r => r.y[1] > YIELD).length, maxu = V.filter(r => r.y[2] > YIELD).length;
    o.C1 = { value: `${V.length} valid; ${p95u} / ${maxu} unsafe`, ok: V.length === 1803 && p95u === 79 && maxu === 370, note: `Re-applied here: the exclusion rule u_max ≤ 0.1 L on all ${idx.fea.length} rows of the author's FEA summary, then σ > 276 MPa.` };
    const g = T.map((_, j) => metrics(idx.test, j)), pub = [[0.357, 0.712, 0.925], [23.87, 43.30, 0.758], [46.39, 82.91, 0.787]];
    let dev = 0; g.forEach((r, j) => r.forEach((v, i) => { const d = j === 0 || i === 2 ? 3 : 2; dev = Math.max(dev, Math.abs(Number(v.toFixed(d)) - pub[j][i])); }));
    o.C2 = { value: g.map(r => r.map(v => v.toFixed(3)).join(" / ")).join("; "), ok: dev < 1e-9 };
    const m = margins(95); o.C3 = { value: `${m[0].toFixed(4)} mm / ${m[1].toFixed(2)} MPa / ${m[2].toFixed(2)} MPa`, ok: Number(m[0].toFixed(4)) === 1.446 && Number(m[1].toFixed(2)) === 80.74 && Number(m[2].toFixed(2)) === 142.86 };
    const r = screen(95); o.C4 = { value: `${r.pass} / ${r.fail} / ${r.defer}; ${(100 * r.automated_rate).toFixed(1)}%; ${r.false_safe} false-safe; ${r.false_fail} false-fail`, ok: r.pass === 139 && r.fail === 24 && r.defer === 108 && r.false_safe === 1 && r.false_fail === 1 };
    const a = screen(90), b = screen(99);
    o.C5 = { value: `90%: ${a.automated} (${(100 * a.automated_rate).toFixed(1)}%), ${a.false_safe} false-safe; 99%: ${b.automated} (${(100 * b.automated_rate).toFixed(1)}%), ${b.false_safe} / ${b.false_fail}`, ok: a.automated === 203 && a.false_safe === 5 && b.automated === 19 && b.false_safe === 0 && b.false_fail === 0 };
    const P = D.perm42, nt = Math.floor(0.7 * V.length), nv = Math.floor(0.15 * V.length), tr = P.slice(0, nt), te = P.slice(nt + nv);
    const f = ridge(tr.map(k => V[k].x), tr.map(k => V[k].y)), mae = T.map((_, j) => mean(te.map(k => Math.abs(f(V[k].x)[j] - V[k].y[j]))));
    o.C6 = { value: `${mae[0].toFixed(3)} mm / ${mae[1].toFixed(2)} MPa / ${mae[2].toFixed(2)} MPa`, ok: Number(mae[0].toFixed(3)) === 0.203 && Number(mae[1].toFixed(2)) === 5.33 && Number(mae[2].toFixed(2)) === 11.85, note: "Ridge re-trained here (28 quadratic features, α = 1e-4). The seed-42 split is bundled as NumPy drew it, because the browser cannot reproduce NumPy's random generator." };
    // checks
    const ids = [new Set(D.train_ids), new Set(idx.val.map(q => q.id)), new Set(idx.test.map(q => q.id))], all = new Set(V.map(q => q.id));
    const disj = ![...ids[0]].some(i => ids[1].has(i) || ids[2].has(i)) && ![...ids[1]].some(i => ids[2].has(i)), uni = ids[0].size + ids[1].size + ids[2].size === all.size && [...ids[0], ...ids[1], ...ids[2]].every(i => all.has(i));
    o.M1 = { value: `sizes ${ids.map(s => s.size).join(", ")}; disjoint ${disj}; together = the ${all.size} valid designs: ${uni}`, ok: disj && uni };
    const diff = r.ids.filter((id, i) => D.author_decisions[String(id)] !== r.decisions[i]);
    o.M4 = { value: `${r.ids.length - diff.length} / ${r.ids.length} cases identical to the author's saved decisions`, ok: diff.length === 0 };
    const gtr = D.train_ids.map(i => idx.pos.get(i)), gva = idx.val.map(q => idx.pos.get(q.id)), gte = idx.test.map(q => idx.pos.get(q.id));
    const S = surrogate(), mr = T.map((_, j) => mean(gte.map(k => Math.abs(S.f(V[k].x)[j] - V[k].y[j]))));
    let auto = 0, fs = 0; gte.forEach(k => { const pr = S.f(V[k].x), lim = [0.1 * V[k].x[0], YIELD, YIELD], up = [0, 1, 2].every(j => pr[j] + S.m[j] < lim[j]), lo = [0, 1, 2].some(j => pr[j] - S.m[j] > lim[j]); if (up || lo) auto++; if (up && ![0, 1, 2].every(j => V[k].y[j] <= lim[j])) fs++; });
    const overlap = te.filter(k => ids[2].has(V[k].id)).length;
    o.M6 = { value: `${overlap} of 271 test designs shared; same-set ridge MAE ${mr[0].toFixed(3)} mm / ${mr[1].toFixed(2)} / ${mr[2].toFixed(2)} MPa; screening ${auto}/271 (${(100 * auto / 271).toFixed(1)}%) automated, ${fs} false-safe`, ok: null };
    o.M7 = { value: "", ok: null, pending: true };
    return o;
  }
  async function recomputeFEA(onStep) {   // check M7: re-solve the same 30 designs (h = 1.0 mm) in the browser
    const du = [], dp = [], dm = [], fea = idx.fea;
    for (let i = 0; i < D.m7_pick.length; i++) {
      const r = fea[D.m7_pick[i]], s = FE.solve(...r.x, 1.0);
      du.push(Math.abs(s.max_displacement_mm / r.y[0] - 1)); dp.push(s.p95_von_mises_MPa / r.y[1] - 1); dm.push(s.max_von_mises_MPa / r.y[2] - 1);
      if (onStep) onStep(i + 1, D.m7_pick.length); await new Promise(res => setTimeout(res, 0));
    }
    const med = a => percentile(a, 50), pc = v => (100 * v).toFixed(2), sg = v => (v >= 0 ? "+" : "") + (100 * v).toFixed(1);
    return { value: `displacement: median |Δ| ${pc(med(du))}%, worst ${pc(Math.max(...du))}%; p95 stress median ${sg(med(dp))}% (range ${sg(Math.min(...dp))}…${sg(Math.max(...dp))}%); max stress median ${sg(med(dm))}% (range ${sg(Math.min(...dm))}…${sg(Math.max(...dm))}%)`, ok: Math.max(...du) <= 0.02 };
  }
  const api = { init, screen, margins, ridge, surrogate, bracket, stressC4, decisionPlot, EXPLORE, recompute, recomputeFEA, percentile, YIELD };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else window.GNN = api;
})();
