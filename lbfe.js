/* L-bracket plane-stress FE — JavaScript port of ScienceMorphiX's lbracket_fe.py (MIT), for in-browser use.
   Same model: 2D L-profile (L, H, t, inner fillet r), extruded by b; face x = 0 clamped; force F spread uniformly over the free-end face x = L;
   linear triangles (CST); Al 6061-T6 (E = 68 900 MPa, nu = 0.33). Mesh: boundary points + triangular point lattice, Delaunay (Bowyer–Watson).
   Linear solve: reverse Cuthill–McKee ordering + skyline Cholesky (exact, no iteration). */
(function () {
  "use strict";
  const E_AL = 68900, NU_AL = 0.33;
  function inside(x, y, L, H, t, r, eps) {
    eps = eps === undefined ? 1e-9 : eps;
    const inleg = (x >= -eps && x <= L + eps && y >= -eps && y <= t + eps) || (x >= -eps && x <= t + eps && y >= -eps && y <= H + eps);
    const fil = x > t && x < t + r && y > t && y < t + r && ((x - t - r) ** 2 + (y - t - r) ** 2 >= r * r - eps);
    return inleg || fil;
  }
  function boundary(L, H, t, r, h) {
    const pts = [];
    const seg = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / h)); for (let i = 0; i < n; i++) { const s = i / n; pts.push([a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])]); } };
    seg([0, 0], [L, 0]); seg([L, 0], [L, t]); seg([L, t], [t + r, t]);
    const na = Math.max(4, Math.ceil(0.5 * Math.PI * r / h));
    for (let i = 0; i < na; i++) { const a = -Math.PI / 2 + (-Math.PI / 2) * i / na; pts.push([t + r + r * Math.cos(a), t + r + r * Math.sin(a)]); }
    seg([t, t + r], [t, H]); seg([t, H], [0, H]); seg([0, H], [0, 0]);
    return pts;
  }
  // Bowyer–Watson Delaunay triangulation with a uniform grid to find the containing triangle quickly
  function delaunay(P) {
    const n = P.length; let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
    for (const p of P) { minx = Math.min(minx, p[0]); miny = Math.min(miny, p[1]); maxx = Math.max(maxx, p[0]); maxy = Math.max(maxy, p[1]); }
    const d = Math.max(maxx - minx, maxy - miny) * 20, cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
    const X = P.map(p => p[0]).concat([cx - d, cx + d, cx]), Y = P.map(p => p[1]).concat([cy - d, cy - d, cy + d]);
    // triangles: arrays a,b,c, circumcentre ux,uy, r2, alive
    let T = [];
    const circ = (a, b, c) => {
      const ax = X[a], ay = Y[a], bx = X[b], by = Y[b], cx_ = X[c], cy_ = Y[c];
      const D = 2 * (ax * (by - cy_) + bx * (cy_ - ay) + cx_ * (ay - by));
      const ux = ((ax * ax + ay * ay) * (by - cy_) + (bx * bx + by * by) * (cy_ - ay) + (cx_ * cx_ + cy_ * cy_) * (ay - by)) / D;
      const uy = ((ax * ax + ay * ay) * (cx_ - bx) + (bx * bx + by * by) * (ax - cx_) + (cx_ * cx_ + cy_ * cy_) * (bx - ax)) / D;
      return [ux, uy, (ax - ux) ** 2 + (ay - uy) ** 2];
    };
    const add = (a, b, c) => { const [ux, uy, r2] = circ(a, b, c); T.push({ v: [a, b, c], ux, uy, r2, alive: true }); };
    add(n, n + 1, n + 2);
    // insert points in a spatially coherent order (by grid cell, snake) to keep the candidate list short
    const order = [...Array(n).keys()].sort((i, j) => (Math.floor(Y[i] / 4) - Math.floor(Y[j] / 4)) || ((Math.floor(Y[i] / 4) % 2 ? -1 : 1) * (X[i] - X[j])));
    for (const p of order) {
      const px = X[p], py = Y[p];
      const bad = [];
      for (let k = 0; k < T.length; k++) { const tr = T[k]; if (!tr.alive) continue; const dx = px - tr.ux, dy = py - tr.uy; if (dx * dx + dy * dy < tr.r2 * (1 - 1e-12)) bad.push(k); }
      const edges = new Map();
      for (const k of bad) {
        const v = T[k].v; T[k].alive = false;
        for (const [a, b] of [[v[0], v[1]], [v[1], v[2]], [v[2], v[0]]]) { const key = a < b ? a + "," + b : b + "," + a; edges.set(key, edges.has(key) ? null : [a, b]); }
      }
      for (const e of edges.values()) if (e) add(e[0], e[1], p);
      if (T.length > 4 * n + 64) T = T.filter(tr => tr.alive);   // compact now and then
    }
    return T.filter(tr => tr.alive && tr.v.every(i => i < n)).map(tr => tr.v);
  }
  function mesh(L, H, t, r, h) {
    h = h || 1.0;
    const b = boundary(L, H, t, r, h);
    const dy = h * Math.sqrt(3) / 2, M = Math.max(L, H), g = [];
    const ny = Math.ceil((M - dy / 2) / dy);
    for (let k = 0; k < ny; k++) {
      const y = dy / 2 + k * dy, x0 = (h / 2) * (k % 2) + h / 2, nx = Math.ceil((M - x0) / h);   // same as numpy.arange
      for (let i = 0; i < nx; i++) { const x = x0 + i * h; if (inside(x, y, L, H, t, r)) g.push([x, y]); }
    }
    // keep lattice points away from the boundary (> 0.45 h from every boundary point)
    const cell = h, grid = new Map(), key = (i, j) => i + "," + j;
    b.forEach((p, i) => { const k = key(Math.floor(p[0] / cell), Math.floor(p[1] / cell)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
    const far = p => { const ci = Math.floor(p[0] / cell), cj = Math.floor(p[1] / cell);
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (const i of grid.get(key(ci + di, cj + dj)) || []) if (Math.hypot(b[i][0] - p[0], b[i][1] - p[1]) <= 0.45 * h) return false;
      return true; };
    const P = b.concat(g.filter(far));
    let tri = delaunay(P).filter(v => { const cx = (P[v[0]][0] + P[v[1]][0] + P[v[2]][0]) / 3, cy = (P[v[0]][1] + P[v[1]][1] + P[v[2]][1]) / 3; return inside(cx, cy, L, H, t, r, -1e-9); });
    tri = tri.map(v => { const [a, bb, c] = v; const ar = (P[bb][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[c][0] - P[a][0]) * (P[bb][1] - P[a][1]); return { v: ar < 0 ? [a, c, bb] : v, ar: Math.abs(ar) }; })
      .filter(q => q.ar > 1e-10).map(q => q.v);
    const used = new Int32Array(P.length).fill(-1); let nn = 0; const nodes = [];
    tri.forEach(v => v.forEach(i => { if (used[i] < 0) { used[i] = nn++; } }));
    // keep the original point order for the renumbering (like numpy unique)
    const ids = []; for (let i = 0; i < P.length; i++) if (used[i] >= 0) ids.push(i);
    const remap = new Int32Array(P.length).fill(-1); ids.forEach((i, k) => { remap[i] = k; nodes.push(P[i]); });
    return { nodes, tris: tri.map(v => v.map(i => remap[i])) };
  }
  // reverse Cuthill–McKee on the node graph
  function rcm(n, tris) {
    const adj = Array.from({ length: n }, () => new Set());
    tris.forEach(([a, b, c]) => { adj[a].add(b); adj[a].add(c); adj[b].add(a); adj[b].add(c); adj[c].add(a); adj[c].add(b); });
    const deg = adj.map(s => s.size), seen = new Uint8Array(n), out = [];
    while (out.length < n) {
      let s = -1; for (let i = 0; i < n; i++) if (!seen[i] && (s < 0 || deg[i] < deg[s])) s = i;
      const q = [s]; seen[s] = 1;
      while (q.length) { const v = q.shift(); out.push(v); [...adj[v]].filter(w => !seen[w]).sort((a, b) => deg[a] - deg[b]).forEach(w => { seen[w] = 1; q.push(w); }); }
    }
    return out.reverse();
  }
  function solve(L, H, t, b, r_i, F, h, E, nu) {
    E = E || E_AL; nu = nu === undefined ? NU_AL : nu; h = h || 1.0;
    const { nodes: p, tris } = mesh(L, H, t, r_i, h), n = p.length, ne = tris.length;
    const c0 = E / (1 - nu * nu), D = [[c0, c0 * nu, 0], [c0 * nu, c0, 0], [0, 0, c0 * (1 - nu) / 2]];
    const Bs = [], As = [];
    // node ordering for the solver
    const perm = rcm(n, tris), pos = new Int32Array(n); perm.forEach((v, k) => pos[v] = k);
    const isFixed = new Uint8Array(n); for (let i = 0; i < n; i++) if (Math.abs(p[i][0]) <= 1e-9) isFixed[i] = 1;
    // equation numbers (free dofs only), in RCM order
    const eq = new Int32Array(2 * n).fill(-1); let neq = 0;
    for (const v of perm) if (!isFixed[v]) { eq[2 * v] = neq++; eq[2 * v + 1] = neq++; }
    // skyline profile
    const first = new Int32Array(neq); for (let i = 0; i < neq; i++) first[i] = i;
    tris.forEach(v => { const ds = []; v.forEach(a => { if (eq[2 * a] >= 0) ds.push(eq[2 * a], eq[2 * a + 1]); }); const m = Math.min(...ds); ds.forEach(d => { if (m < first[d]) first[d] = m; }); });
    const ptr = new Int32Array(neq + 1); for (let i = 0; i < neq; i++) ptr[i + 1] = ptr[i] + (i - first[i] + 1);
    const K = new Float64Array(ptr[neq]);
    const at = (i, j) => ptr[i] + (j - first[i]);   // j <= i, j >= first[i]
    for (let e = 0; e < ne; e++) {
      const [i0, i1, i2] = tris[e], x = [p[i0][0], p[i1][0], p[i2][0]], y = [p[i0][1], p[i1][1], p[i2][1]];
      const beta = [y[1] - y[2], y[2] - y[0], y[0] - y[1]], gam = [x[2] - x[1], x[0] - x[2], x[1] - x[0]];
      const A = 0.5 * (x[1] * y[2] - x[2] * y[1] - x[0] * y[2] + x[2] * y[0] + x[0] * y[1] - x[1] * y[0]);
      const B = [new Array(6).fill(0), new Array(6).fill(0), new Array(6).fill(0)];
      for (let k = 0; k < 3; k++) { B[0][2 * k] = beta[k] / (2 * A); B[1][2 * k + 1] = gam[k] / (2 * A); B[2][2 * k] = gam[k] / (2 * A); B[2][2 * k + 1] = beta[k] / (2 * A); }
      Bs.push(B); As.push(A);
      const DB = D.map(row => [0, 1, 2, 3, 4, 5].map(j => row[0] * B[0][j] + row[1] * B[1][j] + row[2] * B[2][j]));
      const dofs = [2 * i0, 2 * i0 + 1, 2 * i1, 2 * i1 + 1, 2 * i2, 2 * i2 + 1];
      for (let a = 0; a < 6; a++) { const ea = eq[dofs[a]]; if (ea < 0) continue;
        for (let c = 0; c < 6; c++) { const ec = eq[dofs[c]]; if (ec < 0 || ec > ea) continue;
          K[at(ea, ec)] += b * A * (B[0][a] * DB[0][c] + B[1][a] * DB[1][c] + B[2][a] * DB[2][c]); } }
    }
    // load: uniform traction on the free-end face x = L
    const f = new Float64Array(2 * n);
    const end = []; for (let i = 0; i < n; i++) if (Math.abs(p[i][0] - L) <= 1e-9) end.push(i);
    end.sort((a, c) => p[a][1] - p[c][1]);
    for (let k = 0; k + 1 < end.length; k++) { const a = end[k], c = end[k + 1], le = p[c][1] - p[a][1]; f[2 * a + 1] -= F / t * le / 2; f[2 * c + 1] -= F / t * le / 2; }
    const rhs = new Float64Array(neq); for (let d = 0; d < 2 * n; d++) if (eq[d] >= 0) rhs[eq[d]] = f[d];
    // skyline Cholesky K = L L^T (in place, lower profile)
    for (let i = 0; i < neq; i++) {
      for (let j = first[i]; j <= i; j++) {
        let s = K[at(i, j)]; const k0 = Math.max(first[i], first[j]);
        for (let k = k0; k < j; k++) s -= K[at(i, k)] * K[at(j, k)];
        if (j < i) K[at(i, j)] = s / K[at(j, j)];
        else { if (s <= 0) throw new Error("Stiffness matrix not positive definite (check the dimensions)."); K[at(i, i)] = Math.sqrt(s); }
      }
    }
    const z = new Float64Array(neq);
    for (let i = 0; i < neq; i++) { let s = rhs[i]; for (let k = first[i]; k < i; k++) s -= K[at(i, k)] * z[k]; z[i] = s / K[at(i, i)]; }
    for (let i = neq - 1; i >= 0; i--) { z[i] /= K[at(i, i)]; const zi = z[i]; for (let k = first[i]; k < i; k++) z[k] -= K[at(i, k)] * zi; }
    const u = new Float64Array(2 * n); for (let d = 0; d < 2 * n; d++) if (eq[d] >= 0) u[d] = z[eq[d]];
    const vm = new Float64Array(ne);
    for (let e = 0; e < ne; e++) {
      const [i0, i1, i2] = tris[e], ue = [u[2 * i0], u[2 * i0 + 1], u[2 * i1], u[2 * i1 + 1], u[2 * i2], u[2 * i2 + 1]], B = Bs[e];
      const eps = [0, 1, 2].map(r => B[r].reduce((s, v, j) => s + v * ue[j], 0)), s = D.map(row => row[0] * eps[0] + row[1] * eps[1] + row[2] * eps[2]);
      vm[e] = Math.sqrt(s[0] * s[0] - s[0] * s[1] + s[1] * s[1] + 3 * s[2] * s[2]);
    }
    let umax = 0; for (let i = 0; i < n; i++) umax = Math.max(umax, Math.hypot(u[2 * i], u[2 * i + 1]));
    return { nodes: p, tris, u: Array.from({ length: n }, (_, i) => [u[2 * i], u[2 * i + 1]]), vm: Array.from(vm),
      max_displacement_mm: umax, p95_von_mises_MPa: percentile(Array.from(vm), 95), max_von_mises_MPa: Math.max(...vm), n_nodes: n, n_elements: ne };
  }
  function percentile(a, q) {   // numpy default (linear interpolation)
    const s = a.slice().sort((x, y) => x - y), pos = (s.length - 1) * q / 100, lo = Math.floor(pos), hi = Math.ceil(pos);
    return s[lo] + (s[hi] - s[lo]) * (pos - lo);
  }
  const api = { mesh, solve, percentile, inside };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else window.LBFE = api;
})();
