(async function () {
  "use strict";
  const fail = e => { document.getElementById("app").innerHTML = `<div class="wrap"><div class="err">Could not load the model files (${SRPlot.esc(e.message)}). ${location.protocol === "file:" ? "Open the page from its web address, or run <code>python3 -m http.server</code> in this folder and open http://localhost:8000." : "Check that all files were uploaded next to this page."}</div></div>`; };
  let D; try { const r = await fetch("lbracket-data.json"); if (!r.ok) throw new Error("lbracket-data.json: HTTP " + r.status); D = await r.json(); } catch (e) { return fail(e); }
  GNN.init(D, LBFE);
  const COLORS = { pass: "#2a9d8f", fail: "#d62f2f", "defer to FEA": "#ff5b1e" };
  const explore = GNN.EXPLORE.map(e => ({ ...e }));
  const b3 = explore.find(e => e.id === "bracket3d");
  b3.title = "3D finite-element model";
  b3.description = "Change the geometry and the load. The bracket is solved live in your browser: colours show von Mises stress, and the deflection is exaggerated. The decision uses a surrogate model with a 95% safety margin.";
  const st = explore.find(e => e.id === "stress"), stFn = st.fn;
  st.title = "Screening policy";
  st.description = "Pass / fail / defer rule applied to 271 test designs (saved GNN predictions vs FEA). Move the safety margin and the limits; each point is one design.";
  st.fn = p => {
    const r = GNN.screen(p.percentile, p.yield, p.disp_frac), plots = stFn(p).views.filter(v => v.type === "plot");
    plots.forEach(v => v.series = v.series.map(s => ({ ...s, color: COLORS[s.name] || s.color })));
    return { views: [{ type: "metrics", items: [
      { label: "Pass", value: r.pass, unit: "designs", status: "ok" }, { label: "Fail", value: r.fail, unit: "designs" }, { label: "Defer to FEA", value: r.defer, unit: "designs", status: "warn" },
      { label: "Decided automatically", value: (100 * r.automated_rate).toFixed(1), unit: "%" },
      { label: "False-safe (wrongly passed)", value: r.false_safe, unit: "", status: r.false_safe <= p.max_false_safe ? "ok" : "bad", note: `accepted ≤ ${p.max_false_safe}` },
      { label: "False-fail", value: r.false_fail, unit: "" }] }, ...plots] };
  };
  SMX.mount({
    id: "lbracket", explore,
    title: "L-bracket design screening — interactive model",
    subtitle: "Aluminium L-bracket (Al 6061-T6) under an end load. Move the sliders: the 3D finite-element model, values and plots update live in your browser.",
    footer: "Paper, FEA dataset and GNN predictions: Pancho Dachkinov. Everything is computed in your browser.",
  });
})();
