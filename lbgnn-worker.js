/* Background worker: runs the descriptor MLPs, the point GNNs and the finite-element solve off the page's main thread. */
importScripts("delaunator.min.js", "lbgnn.js");
let ready = null;
function loadModels() {
  if (!ready) ready = fetch("lbgnn-models.json").then(r => { if (!r.ok) throw new Error("lbgnn-models.json: HTTP " + r.status); return r.json(); }).then(j => LBGNN.load(j));
  return ready;
}
loadModels().catch(() => {});
const ms = t0 => Math.round((performance.now() - t0) * 10) / 10;
onmessage = async e => {
  const { id, p, holes, fe } = e.data;
  try {
    await loadModels();
    const out = { id };
    const m = LBGNN.measure(p.L, p.H, p.t, p.r, holes);
    out.measures = m; out.domain = LBGNN.domain(p, holes, m);
    if (m.error) return postMessage(out);
    let t0 = performance.now();
    const row = LBGNN.descriptors(p, holes, m);
    out.mlp = { max_disp: LBGNN.mlp("max_disp", row), p95: LBGNN.mlp("p95_vm_area_weighted", row) };
    out.t_mlp = ms(t0);
    t0 = performance.now();
    const G = LBGNN.pointGraph(p, holes, m, 512, 12);
    out.t_graph = ms(t0); t0 = performance.now();
    out.gnn = { max_disp: LBGNN.gnn("max_disp", G, p), p95: LBGNN.gnn("p95_vm_area_weighted", G, p) };
    out.t_gnn = ms(t0);
    out.graph = { pos: G.pos, x: G.x, nb: G.nb };
    postMessage(out);
    if (fe) {
      t0 = performance.now();
      const s = LBGNN.solve(p, holes, Math.min(0.45, p.t / 22));
      postMessage({ id, fe: s, t_fe: ms(t0) });
    }
  } catch (err) { postMessage({ id, error: err.message || String(err) }); }
};
