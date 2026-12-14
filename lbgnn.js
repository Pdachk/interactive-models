/* Descriptor MLP vs point GNN for perforated L-brackets — in-browser engine.
   Paper: P. Dachkinov, T. Tanev, "Selecting descriptor models and graph neural networks for structural response prediction
   of varying geometric complexity", Discover Applied Sciences (2026), https://doi.org/10.1007/s42452-026-10128-8 (CC BY 4.0).
   Ports of the authors' released code (Code_v2, Zenodo 10.5281/zenodo.23104545):
     measure()        ← measure_geometry_complexity.py   (exact)
     descriptors()    ← run_descriptor_comparison.py features(…, "aggregate")   (exact)
     mlp()            ← the authors' fitted scikit-learn MLPs (weights exported unchanged)
     pointGraph()     ← prepare_point_graphs.py (same rules; the random stream differs from NumPy's)
     gnn()            ← the authors' fitted PyG GraphSAGE models (weights exported unchanged)
     solve()          ← plane-stress CST finite elements like generate_matched_responses.py, but on a coarser graded mesh
   Needs Delaunator (ISC) for the triangulation. */
(function () {
  "use strict";
  const E_AL = 68900, NU = 0.33, YIELD = 276;
  const BASE = ["L", "H", "t", "b", "r", "F"];

  // ------------------------------------------------------------------ geometry (measure_geometry_complexity.py)
  function distSeg(px, py, ax, ay, bx, by) {
    const vx = bx - ax, vy = by - ay; let f = ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy); f = Math.max(0, Math.min(1, f));
    return Math.hypot(px - ax - f * vx, py - ay - f * vy);
  }
  function distOuter(x, y, L, H, t, r) {
    const S = [[0, 0, L, 0], [L, 0, L, t], [L, t, t + r, t], [t, t + r, t, H], [t, H, 0, H], [0, H, 0, 0]];
    let d = Math.min(...S.map(s => distSeg(x, y, ...s)));
    const dx = x - t - r, dy = y - t - r; let a = Math.atan2(dy, dx); if (a < 0) a += 2 * Math.PI;
    d = Math.min(d, a >= Math.PI && a <= 1.5 * Math.PI ? Math.abs(Math.hypot(dx, dy) - r) : Math.min(Math.hypot(x - t - r, y - t), Math.hypot(x - t, y - t - r)));
    return d;
  }
  /** Returns the paper's complexity measures, or {error} when the geometry breaks the paper's construction rules. */
  function measure(L, H, t, r, holes) {
    if (!(L > t && t > 0 && H > t && r > 0 && r < Math.min(L - t, H - t))) return { error: "invalid outer bracket (needs L > t, H > t, 0 < r < min(L−t, H−t))" };
    const area0 = t * (L + H - t) + (1 - Math.PI / 4) * r * r, per0 = 2 * (L + H) + (Math.PI / 2 - 2) * r;
    let removed = 0, per = per0; const lig = [t], off = []; let vert = 0;
    for (let i = 0; i < holes.length; i++) {
      const [x, y, rh] = holes[i];
      if (!(rh > 0)) return { error: "hole radius must be positive" };
      const hin = rh <= x && x <= L - rh && rh <= y && y <= t - rh, vin = rh <= x && x <= t - rh && rh <= y && y <= H - rh;
      if (!(hin || vin)) return { error: `hole ${i + 1} is not inside one leg` };
      removed += Math.PI * rh * rh; per += 2 * Math.PI * rh;
      lig.push(distOuter(x, y, L, H, t, r) - rh);
      for (let j = 0; j < i; j++) lig.push(Math.hypot(x - holes[j][0], y - holes[j][1]) - rh - holes[j][2]);
      if (x > t) off.push(2 * Math.abs(y / t - 0.5));
      else if (y > t) { vert++; off.push(2 * Math.abs(x / t - 0.5)); }
      else return { error: `hole ${i + 1} sits in the corner junction` };
    }
    const area = area0 - removed, ml = Math.min(...lig);
    if (ml <= 0 || area <= 0) return { error: "holes touch each other or the edge" };
    return { hole_count: holes.length, outer_area_mm2: area0, material_area_mm2: area, total_perimeter_mm: per,
      hole_area_fraction: removed / area0, boundary_multiplier: per / per0, inverse_compactness: per * per / (4 * Math.PI * area),
      min_ligament_over_t: ml / t, mean_off_axis: off.length ? off.reduce((a, b) => a + b, 0) / off.length : 0,
      vertical_hole_fraction: holes.length ? vert / holes.length : 0 };
  }
  const sortHoles = holes => holes.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);

  /** The paper's sampling domain (prepare_matched_benchmark.py). Returns a list of {rule, ok, value}. */
  function domain(p, holes, m) {
    const t = p.t, out = [];
    const rng = (k, lo, hi, u) => out.push({ rule: `${k} in ${lo}–${hi} ${u}`, ok: p[k] >= lo - 1e-9 && p[k] <= hi + 1e-9, value: p[k] });
    rng("L", 50, 160, "mm"); rng("H", 40, 140, "mm"); rng("t", 4, 18, "mm"); rng("b", 20, 70, "mm"); rng("r", 2, 15, "mm"); rng("F", 100, 2000, "N");
    out.push({ rule: "0 to 8 holes", ok: holes.length <= 8, value: holes.length });
    if (holes.length) {
      const S = holes.reduce((s, h) => s + (h[2] / t) ** 2, 0), rr = holes.map(h => h[2] / t);
      out.push({ rule: "hole size Σ(aᵢ/t)² in 0.125–0.155", ok: S >= 0.125 - 1e-9 && S <= 0.155 + 1e-9, value: S });
      out.push({ rule: "each radius 0.12t–0.40t", ok: Math.min(...rr) >= 0.12 - 1e-9 && Math.max(...rr) <= 0.4 + 1e-9, value: `${Math.min(...rr).toFixed(3)}–${Math.max(...rr).toFixed(3)} t` });
      if (m && !m.error) out.push({ rule: "clearance ≥ 0.1t (holes, edges, fillet)", ok: m.min_ligament_over_t >= 0.1 - 1e-9, value: m.min_ligament_over_t });
      const past = holes.every(([x, y, a]) => (x > t ? x : y) >= t + p.r + a + 0.1 * t - 1e-9);
      out.push({ rule: "holes start past the fillet", ok: past, value: past ? "yes" : "no" });
    }
    return out;
  }

  // ------------------------------------------------------------------ descriptors + MLP (run_descriptor_comparison.py)
  const MEAS = ["hole_count", "hole_area_fraction", "boundary_multiplier", "inverse_compactness", "min_ligament_over_t", "mean_off_axis", "vertical_hole_fraction"];
  function descriptors(p, holes, m) {
    const row = {}; BASE.forEach(k => row[k] = p[k]); MEAS.forEach(k => row[k] = m[k]);
    const hs = sortHoles(holes);
    [["x", 0], ["y", 1], ["radius", 2]].forEach(([ax, i]) => {
      const v = hs.map(h => h[i]), n = v.length, mean = n ? v.reduce((a, b) => a + b, 0) / n : 0;
      row[`hole_${ax}_mean`] = n ? mean : 0; row[`hole_${ax}_std`] = n ? Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / n) : 0;
      row[`hole_${ax}_min`] = n ? Math.min(...v) : 0; row[`hole_${ax}_max`] = n ? Math.max(...v) : 0;
    });
    return row;
  }
  function f32(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Float32Array(u.buffer); }
  let MODELS = null;
  function load(json) {
    const dec = mm => mm.map(m => ({ ...m, W: m.W.map(f32), b: m.b.map(f32) }));
    const decg = mm => mm.map(m => { const st = {}; for (const k in m.state) st[k] = { shape: m.state[k].shape, d: f32(m.state[k].data) }; return { ...m, st }; });
    MODELS = { mlp: {}, gnn: {} };
    for (const k in json.mlp) MODELS.mlp[k] = dec(json.mlp[k]);
    for (const k in json.gnn) MODELS.gnn[k] = decg(json.gnn[k]);
    return MODELS;
  }
  function mlpOne(m, row) {
    let x = m.cols.map((c, i) => (row[c] - m.x_mean[i]) / m.x_scale[i]);
    for (let l = 0; l < m.W.length; l++) {
      const [nin, nout] = m.shape[l], W = m.W[l], b = m.b[l], y = new Float64Array(nout);
      for (let j = 0; j < nout; j++) { let s = b[j]; for (let i = 0; i < nin; i++) s += x[i] * W[i * nout + j]; y[j] = l < m.W.length - 1 ? Math.max(0, s) : s; }
      x = y;
    }
    return Math.expm1(x[0] * m.y_scale + m.y_mean);
  }
  const mlp = (target, row) => MODELS.mlp[target].map(m => mlpOne(m, row));

  // ------------------------------------------------------------------ point graph (prepare_point_graphs.py)
  function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function allocate(total, lengths, minimum) {
    const sum = lengths.reduce((a, b) => a + b, 0), shares = lengths.map(l => (total - minimum * lengths.length) * l / sum);
    const counts = shares.map(s => Math.floor(s) + minimum), frac = shares.map(s => s - Math.floor(s));
    const rank = frac.map((f, i) => i).sort((a, b) => (frac[b] - frac[a]) || (a - b));
    let left = total - counts.reduce((a, b) => a + b, 0); for (let k = 0; k < left; k++) counts[rank[k]]++;
    return counts;
  }
  function inMat(x, y, p, holes, tol) {
    const { L, H, t, r } = p; tol = tol || 0;
    const env = x >= -tol && x <= L + tol && y >= -tol && y <= H + tol;
    const corner = x <= t + r + tol && y <= t + r + tol && Math.hypot(x - (t + r), y - (t + r)) >= r - tol;
    if (!(env && (x <= t + tol || y <= t + tol || corner))) return false;
    for (const [cx, cy, a] of holes) if (Math.hypot(x - cx, y - cy) < a - tol) return false;
    return true;
  }
  function pointGraph(p, holes, m, nodes, k, seedText) {
    nodes = nodes || 512; k = k || 12;
    const rnd = mulberry(hashStr(seedText || JSON.stringify([BASE.map(q => p[q]), holes])));
    const { L, H, t, r } = p, bt = nodes >> 2, ht = holes.length ? bt >> 1 : 0, ot = bt - ht, it = nodes - bt;
    const P = [], tag = [];
    while (P.length < it) { const x = rnd() * L, y = rnd() * H; if (inMat(x, y, p, holes)) { P.push([x, y]); tag.push([0, 0, 0, 0]); } }
    const lengths = [L, t, L - t - r, Math.PI * r / 2, H - t - r, t, H], counts = allocate(ot, lengths, 4);
    const st = [[0, 0], [L, 0], [L, t], null, [t, t + r], [t, H], [0, H]], en = [[L, 0], [L, t], [t + r, t], null, [t, H], [0, H], [0, 0]];
    counts.forEach((c, i) => { for (let q = 0; q < c; q++) { const f = (q + 0.5) / c;
      if (i === 3) { const th = -Math.PI / 2 - f * Math.PI / 2; P.push([t + r + r * Math.cos(th), t + r + r * Math.sin(th)]); }
      else P.push([st[i][0] + f * (en[i][0] - st[i][0]), st[i][1] + f * (en[i][1] - st[i][1])]);
      tag.push([1, 0, i === 6 ? 1 : 0, i === 1 ? 1 : 0]); } });
    const hs = sortHoles(holes);
    if (hs.length) allocate(ht, hs.map(h => 2 * Math.PI * h[2]), 8).forEach((c, j) => { const [cx, cy, a] = hs[j], ph = rnd();
      for (let q = 0; q < c; q++) { const th = 2 * Math.PI * (q + ph) / c; P.push([cx + a * Math.cos(th), cy + a * Math.sin(th)]); tag.push([0, 1, 0, 0]); } });
    const n = P.length, x = P.map((q, i) => [q[0] / 160, q[1] / 140, ...tag[i]]);
    // k nearest neighbours in physical coordinates, symmetrised
    const nb = Array.from({ length: n }, () => new Set());
    const d = new Float64Array(n), idx = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) { d[j] = (P[i][0] - P[j][0]) ** 2 + (P[i][1] - P[j][1]) ** 2; idx[j] = j; }
      d[i] = Infinity;
      const best = Array.from(idx).sort((a, b) => d[a] - d[b]).slice(0, k);   // n = 512: plain sort is fast enough
      best.forEach(j => { nb[i].add(j); nb[j].add(i); });
    }
    return { pos: P, x, nb: nb.map(s => Array.from(s)) };
  }
  function gnnOne(m, G, gl) {
    const S = m.st, n = G.x.length;
    let h = G.x.map(r => Float64Array.from(r));
    for (let l = 0; l < 3; l++) {
      const Wl = S[`convs.${l}.lin_l.weight`], bl = S[`convs.${l}.lin_l.bias`], Wr = S[`convs.${l}.lin_r.weight`], [o, ii] = Wl.shape;
      const out = [];
      for (let v = 0; v < n; v++) {
        const agg = new Float64Array(ii), nbs = G.nb[v]; for (const u of nbs) for (let q = 0; q < ii; q++) agg[q] += h[u][q];
        for (let q = 0; q < ii; q++) agg[q] /= Math.max(1, nbs.length);
        const y = new Float64Array(o);
        for (let a = 0; a < o; a++) { let s = bl.d[a]; const ro = a * ii; for (let q = 0; q < ii; q++) s += Wl.d[ro + q] * agg[q] + Wr.d[ro + q] * h[v][q]; y[a] = s > 0 ? s : 0; }
        out.push(y);
      }
      h = out;
    }
    const w = h[0].length, pool = new Float64Array(w); h.forEach(r => { for (let q = 0; q < w; q++) pool[q] += r[q] / n; });
    const z = Array.from(pool).concat(BASE.map((q, i) => (gl[q] - m.g_mean[i]) / m.g_scale[i]));
    const W0 = S["head.0.weight"], b0 = S["head.0.bias"], W2 = S["head.2.weight"], b2 = S["head.2.bias"];
    let out = b2.d[0];
    for (let a = 0; a < W0.shape[0]; a++) { let s = b0.d[a]; for (let q = 0; q < W0.shape[1]; q++) s += W0.d[a * W0.shape[1] + q] * z[q]; if (s > 0) out += W2.d[a] * s; }
    return Math.expm1(out * m.y_scale + m.y_mean);
  }
  const gnn = (target, G, p) => MODELS.gnn[target].map(m => gnnOne(m, G, p));

  // ------------------------------------------------------------------ plane-stress FE with holes (graded mesh)
  function sizeField(p, holes, h0) {
    const { t, r } = p;
    const hh = holes.map(([x, y, a]) => { const lig = Math.max(0.05, Math.min(distOuter(x, y, p.L, p.H, t, r) - a, ...holes.filter(q => q[0] !== x || q[1] !== y).map(q => Math.hypot(q[0] - x, q[1] - y) - a - q[2]))); return Math.max(0.06, Math.min(2 * Math.PI * a / 28, lig / 3)); });
    const hf = Math.min(h0, Math.PI * r / 2 / 10);
    return (x, y) => {
      let h = h0;
      holes.forEach(([cx, cy, a], i) => { h = Math.min(h, hh[i] + 0.35 * Math.max(0, Math.hypot(x - cx, y - cy) - a)); });
      h = Math.min(h, hf + 0.35 * Math.max(0, Math.hypot(x - t - r, y - t - r) - r));
      return h;
    };
  }
  function buildMesh(p, holes, h0) {
    const { L, H, t, r } = p, hf = sizeField(p, holes, h0), B = [];
    const walk = (ax, ay, bx, by) => { const len = Math.hypot(bx - ax, by - ay); let s = 0; while (s < len - 1e-9) { const x = ax + (bx - ax) * s / len, y = ay + (by - ay) * s / len; B.push([x, y]); s += Math.min(0.5 * hf(x, y), len); }
      const last = B[B.length - 1]; if (len - Math.hypot(last[0] - ax, last[1] - ay) < 0.15 * hf(bx, by)) B.pop(); };
    walk(0, 0, L, 0); walk(L, 0, L, t); walk(L, t, t + r, t);
    { const na = Math.max(8, Math.ceil(Math.PI * r / hf(t + r - r * Math.SQRT1_2, t + r - r * Math.SQRT1_2)));
      for (let i = 0; i < na; i++) { const a = -Math.PI / 2 - (Math.PI / 2) * i / na; B.push([t + r + r * Math.cos(a), t + r + r * Math.sin(a)]); } }
    walk(t, t + r, t, H); walk(t, H, 0, H); walk(0, H, 0, 0);
    const holeB = [];
    holes.forEach(([cx, cy, a]) => { const nh = Math.max(24, Math.ceil(4 * Math.PI * a / hf(cx + a, cy))); for (let i = 0; i < nh; i++) { const th = 2 * Math.PI * i / nh; holeB.push([cx + a * Math.cos(th), cy + a * Math.sin(th)]); } });
    const bnd = B.concat(holeB);
    // interior: quadtree leaves, refined until the cell is no larger than the local size
    const I = [], M = Math.max(L, H);
    const rec = (x0, y0, s) => {
      if (x0 > L || y0 > H) return;
      if (x0 > t + r && y0 > t) return; if (y0 > t + r && x0 > t) return;      // cell entirely in the cut-out
      const cx = x0 + s / 2, cy = y0 + s / 2;
      if (s > hf(cx, cy) * 1.05 && s > 0.05) { const q = s / 2; rec(x0, y0, q); rec(x0 + q, y0, q); rec(x0, y0 + q, q); rec(x0 + q, y0 + q, q); return; }
      if (inMat(cx, cy, p, holes, 0)) I.push([cx, cy, s]);
    };
    const root = Math.pow(2, Math.ceil(Math.log2(M / h0))) * h0; rec(0, 0, root);
    // drop interior points too close to the boundary
    const cell = Math.max(0.05, 0.6 * Math.min(...bnd.map(q => hf(q[0], q[1])))), grid = new Map(), key = (i, j) => i * 100003 + j;
    bnd.forEach((q, i) => { const k = key(Math.floor(q[0] / cell), Math.floor(q[1] / cell)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
    const far = (x, y, s) => { const R = 0.6 * s, ci = Math.floor(x / cell), cj = Math.floor(y / cell), w = Math.ceil(R / cell);
      for (let di = -w; di <= w; di++) for (let dj = -w; dj <= w; dj++) for (const i of grid.get(key(ci + di, cj + dj)) || []) if (Math.hypot(bnd[i][0] - x, bnd[i][1] - y) < R) return false;
      return true; };
    const P = bnd.concat(I.filter(q => far(q[0], q[1], q[2])).map(q => [q[0], q[1]]));
    const coords = new Float64Array(2 * P.length); P.forEach((q, i) => { coords[2 * i] = q[0]; coords[2 * i + 1] = q[1]; });
    const D = new Delaunator(coords), tri = [];
    for (let e = 0; e < D.triangles.length; e += 3) {
      let a = D.triangles[e], b = D.triangles[e + 1], c = D.triangles[e + 2];
      const gx = (P[a][0] + P[b][0] + P[c][0]) / 3, gy = (P[a][1] + P[b][1] + P[c][1]) / 3;
      if (!inMat(gx, gy, p, holes, -1e-9)) continue;
      const ar = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[c][0] - P[a][0]) * (P[b][1] - P[a][1]);
      if (Math.abs(ar) < 1e-12) continue;
      tri.push(ar > 0 ? [a, b, c] : [a, c, b]);
    }
    const used = new Int32Array(P.length).fill(-1), nodes = [];
    tri.forEach(v => v.forEach(i => { if (used[i] < 0) { used[i] = nodes.length; nodes.push(P[i]); } }));
    return { nodes, tris: tri.map(v => v.map(i => used[i])) };
  }
  function rcm(n, tris) {
    const adj = Array.from({ length: n }, () => []);
    tris.forEach(([a, b, c]) => { adj[a].push(b, c); adj[b].push(a, c); adj[c].push(a, b); });
    const nbr = adj.map(l => Array.from(new Set(l))), deg = nbr.map(l => l.length), seen = new Uint8Array(n), out = [];
    while (out.length < n) {
      let s = -1; for (let i = 0; i < n; i++) if (!seen[i] && (s < 0 || deg[i] < deg[s])) s = i;
      const q = [s]; seen[s] = 1; let h = 0;
      while (h < q.length) { const v = q[h++]; out.push(v); nbr[v].filter(w => !seen[w]).sort((a, b) => deg[a] - deg[b]).forEach(w => { seen[w] = 1; q.push(w); }); }
    }
    return out.reverse();
  }
  function solve(p, holes, h0) {
    const { L, t, b, F } = p, { nodes: X, tris } = buildMesh(p, holes, h0), n = X.length, ne = tris.length;
    const c0 = E_AL / (1 - NU * NU), D = [[c0, c0 * NU, 0], [c0 * NU, c0, 0], [0, 0, c0 * (1 - NU) / 2]];
    const perm = rcm(n, tris), fixed = new Uint8Array(n); for (let i = 0; i < n; i++) if (Math.abs(X[i][0]) <= 1e-9) fixed[i] = 1;
    const eq = new Int32Array(2 * n).fill(-1); let neq = 0; for (const v of perm) if (!fixed[v]) { eq[2 * v] = neq++; eq[2 * v + 1] = neq++; }
    const first = new Int32Array(neq); for (let i = 0; i < neq; i++) first[i] = i;
    tris.forEach(v => { const ds = []; v.forEach(a => { if (eq[2 * a] >= 0) ds.push(eq[2 * a], eq[2 * a + 1]); }); if (!ds.length) return; const m = Math.min(...ds); ds.forEach(d => { if (m < first[d]) first[d] = m; }); });
    const ptr = new Int32Array(neq + 1); for (let i = 0; i < neq; i++) ptr[i + 1] = ptr[i] + (i - first[i] + 1);
    const K = new Float64Array(ptr[neq]), at = (i, j) => ptr[i] + (j - first[i]);
    const Bs = new Float64Array(ne * 18), As = new Float64Array(ne);
    for (let e = 0; e < ne; e++) {
      const [i0, i1, i2] = tris[e], x = [X[i0][0], X[i1][0], X[i2][0]], y = [X[i0][1], X[i1][1], X[i2][1]];
      const be = [y[1] - y[2], y[2] - y[0], y[0] - y[1]], ga = [x[2] - x[1], x[0] - x[2], x[1] - x[0]];
      const A = 0.5 * ((x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])); As[e] = A;
      const B = Bs.subarray(18 * e, 18 * e + 18);
      for (let k = 0; k < 3; k++) { B[2 * k] = be[k] / (2 * A); B[6 + 2 * k + 1] = ga[k] / (2 * A); B[12 + 2 * k] = ga[k] / (2 * A); B[12 + 2 * k + 1] = be[k] / (2 * A); }
      const dofs = [2 * i0, 2 * i0 + 1, 2 * i1, 2 * i1 + 1, 2 * i2, 2 * i2 + 1];
      for (let a = 0; a < 6; a++) { const ea = eq[dofs[a]]; if (ea < 0) continue;
        const Ba = [B[a], B[6 + a], B[12 + a]], DBa = [0, 1, 2].map(r => D[r][0] * Ba[0] + D[r][1] * Ba[1] + D[r][2] * Ba[2]);
        for (let c = 0; c < 6; c++) { const ec = eq[dofs[c]]; if (ec < 0 || ec > ea) continue;
          K[at(ea, ec)] += b * A * (DBa[0] * B[c] + DBa[1] * B[6 + c] + DBa[2] * B[12 + c]); } }
    }
    const f = new Float64Array(2 * n), end = []; for (let i = 0; i < n; i++) if (Math.abs(X[i][0] - L) <= 1e-9) end.push(i);
    end.sort((a, c) => X[a][1] - X[c][1]);
    for (let q = 0; q + 1 < end.length; q++) { const a = end[q], c = end[q + 1], le = X[c][1] - X[a][1]; f[2 * a + 1] -= F / t * le / 2; f[2 * c + 1] -= F / t * le / 2; }
    const z = new Float64Array(neq); for (let d = 0; d < 2 * n; d++) if (eq[d] >= 0) z[eq[d]] = f[d];
    for (let i = 0; i < neq; i++) {
      const fi = first[i], pi = ptr[i] - fi;
      for (let j = fi; j <= i; j++) {
        const fj = first[j], pj = ptr[j] - fj; let s = K[pi + j];
        for (let k = Math.max(fi, fj); k < j; k++) s -= K[pi + k] * K[pj + k];
        if (j < i) K[pi + j] = s / K[pj + j]; else { if (!(s > 0)) throw new Error("The stiffness matrix is not positive definite (check the geometry)."); K[pi + i] = Math.sqrt(s); }
      }
    }
    for (let i = 0; i < neq; i++) { const pi = ptr[i] - first[i]; let s = z[i]; for (let k = first[i]; k < i; k++) s -= K[pi + k] * z[k]; z[i] = s / K[pi + i]; }
    for (let i = neq - 1; i >= 0; i--) { const pi = ptr[i] - first[i]; z[i] /= K[pi + i]; const zi = z[i]; for (let k = first[i]; k < i; k++) z[k] -= K[pi + k] * zi; }
    const u = new Float64Array(2 * n); for (let d = 0; d < 2 * n; d++) if (eq[d] >= 0) u[d] = z[eq[d]];
    const vm = new Float64Array(ne); let area = 0;
    for (let e = 0; e < ne; e++) {
      const [i0, i1, i2] = tris[e], ue = [u[2 * i0], u[2 * i0 + 1], u[2 * i1], u[2 * i1 + 1], u[2 * i2], u[2 * i2 + 1]], B = Bs.subarray(18 * e, 18 * e + 18);
      const ex = [0, 1, 2].map(r => { let s = 0; for (let j = 0; j < 6; j++) s += B[6 * r + j] * ue[j]; return s; });
      const s0 = D[0][0] * ex[0] + D[0][1] * ex[1], s1 = D[1][0] * ex[0] + D[1][1] * ex[1], s2 = D[2][2] * ex[2];
      vm[e] = Math.sqrt(s0 * s0 - s0 * s1 + s1 * s1 + 3 * s2 * s2); area += As[e];
    }
    let umax = 0; for (let i = 0; i < n; i++) umax = Math.max(umax, Math.hypot(u[2 * i], u[2 * i + 1]));
    const order = Array.from(vm.keys()).sort((a, c) => vm[a] - vm[c]); let cum = 0, p95a = vm[order[ne - 1]];
    for (const e of order) { cum += As[e]; if (cum >= 0.95 * area) { p95a = vm[e]; break; } }
    const sv = Float64Array.from(vm).sort(), pos = (ne - 1) * 0.95, lo = Math.floor(pos), p95c = sv[lo] + (sv[Math.ceil(pos)] - sv[lo]) * (pos - lo);
    return { nodes: X, tris, u: Array.from({ length: n }, (_, i) => [u[2 * i], u[2 * i + 1]]), vm: Array.from(vm), area,
      max_disp: umax, p95_vm_area_weighted: p95a, p95_vm_element_count: p95c, max_vm: sv[ne - 1], n_nodes: n, n_elements: ne };
  }

  const api = { measure, domain, descriptors, load, mlp, mlpOne, pointGraph, gnn, gnnOne, buildMesh, solve, inMat, distOuter, sortHoles, allocate, YIELD, BASE, models: () => MODELS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (typeof self !== "undefined" ? self : window).LBGNN = api;
})();
