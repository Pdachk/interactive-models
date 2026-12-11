/* ScienceMorphiX embeddable paper page — renderer (no dependencies). Builds the header, tabs, live explorers, claims, checks and credits
   from a page config. Everything runs in the visitor's browser; nothing is sent anywhere. */
(function () {
  "use strict";
  const { fmt, esc, linePlot } = window.SRPlot;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const Q = new URLSearchParams(location.search);
  const STATUS = { reproduced: ["Reproduced", ""], pending: ["Needs author data", "amber"], not_reproduced: ["Not reproduced", "red"] };
  const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };

  // ------------------------------------------------------------------ small view renderers
  const SUBMAP = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9" };
  function mathHTML(t) {
    let h = esc(t == null ? "" : String(t));
    h = h.replace(/[₀-₉]+/g, m => `<sub>${[...m].map(c => SUBMAP[c]).join("")}</sub>`);
    return h.replace(/_([A-Za-z0-9]+)/g, "<sub>$1</sub>").replace(/\^([A-Za-z0-9+\-−]+)/g, "<sup>$1</sup>");
  }
  const val = v => typeof v === "number" ? fmt(v) : esc(v);
  const metricsHTML = v => v.items.map(i => `<div class="xm ${i.status || ""}"><span>${esc(i.label)}</span><b>${val(i.value)}<small> ${esc(i.unit || "")}</small></b>${i.note ? `<em>${esc(i.note)}</em>` : ""}</div>`).join("");
  const tableHTML = v => `<div class="plot">${v.title ? `<div class="plot-title">${esc(v.title)}</div>` : ""}<div class="tablewrap"><table class="t"><thead><tr>${v.columns.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${v.rows.map(r => `<tr>${r.map(c => `<td class="${typeof c === "number" ? "num" : ""}">${val(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${v.caption ? `<div class="caption">${esc(v.caption)}</div>` : ""}</div>`;
  const eqHTML = v => `<div class="plot eqs">${v.title ? `<div class="plot-title">${esc(v.title)}</div>` : ""}${v.items.map(e => `<div class="eq"><span>${esc(e.label)}</span><code>${mathHTML(e.expr)}</code></div>`).join("")}</div>`;
  const verdictHTML = v => `<div class="verdict ${v.holds ? "ok" : "bad"}"><div><b>${v.holds ? "Claim holds" : "Claim fails"} under your settings</b> <span class="m">(${esc(v.criterion)})</span><div class="v">${esc(v.value)}</div><div class="m">${esc(v.message)}</div></div></div>`;

  // line / scatter plot with hover read-out and click-to-hide legend; hidden state kept per plot key
  const HIDDEN = {};
  function plotInto(el, v, key) {
    const hid = HIDDEN[key] || (HIDDEN[key] = new Set());
    const series = v.series.map(s => ({ ...s, hidden: hid.has(s.name) }));
    el.innerHTML = `<div class="plot">${v.title ? `<div class="plot-title">${esc(v.title)}</div>` : ""}${linePlot({ ...v, series, height: v.height || (v.square ? 330 : 250) })}<div class="hint">Hover or tap for values${v.series.length > 1 ? " · click a legend entry to show / hide it" : ""}</div></div>`;
    $$(".lgb", el).forEach(b => b.addEventListener("click", () => { const n = v.series[+b.dataset.i].name; hid.has(n) ? hid.delete(n) : hid.add(n); plotInto(el, v, key); }));
  }
  // heatmap with hover read-out
  function heatInto(el, v) {
    const W = 560, H = 420, m = { l: 62, r: 72, t: 8, b: 40 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    let lo = Infinity, hi = -Infinity; v.z.forEach(r => r.forEach(q => { if (q !== null) { lo = Math.min(lo, q); hi = Math.max(hi, q); } }));
    if (v.zmin !== undefined) lo = v.zmin; if (v.zmax !== undefined) hi = v.zmax;
    const nx = v.x.length, ny = v.y.length, cw = pw / nx, ch = ph / ny, col = t => `rgb(${GL3D.cmap(t).map(a => Math.round(a * 255)).join(",")})`;
    const sx = x => m.l + (x - v.x[0]) / (v.x[nx - 1] - v.x[0]) * pw, sy = y => m.t + ph - (y - v.y[0]) / (v.y[ny - 1] - v.y[0]) * ph;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%">`;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = v.z[j][i]; if (q === null) continue; s += `<rect x="${(m.l + i * cw).toFixed(1)}" y="${(m.t + (ny - 1 - j) * ch).toFixed(1)}" width="${(cw + .7).toFixed(1)}" height="${(ch + .7).toFixed(1)}" fill="${col((q - lo) / ((hi - lo) || 1))}"/>`; }
    s += `<rect x="${m.l}" y="${m.t}" width="${pw}" height="${ph}" fill="none" stroke="#cfcfcf"/>`;
    for (let k = 0; k <= 4; k++) { const xv = v.x[0] + k / 4 * (v.x[nx - 1] - v.x[0]), yv = v.y[0] + k / 4 * (v.y[ny - 1] - v.y[0]); s += `<text x="${sx(xv)}" y="${H - m.b + 16}" font-size="11" text-anchor="middle" fill="#4b4b4d">${fmt(+xv.toFixed(3))}</text><text x="${m.l - 6}" y="${sy(yv) + 4}" font-size="11" text-anchor="end" fill="#4b4b4d">${fmt(+yv.toFixed(3))}</text>`; }
    s += `<text x="${m.l + pw / 2}" y="${H - 6}" font-size="11.5" text-anchor="middle" fill="#4b4b4d">${esc(v.xlabel)}</text><text transform="translate(13 ${m.t + ph / 2}) rotate(-90)" font-size="11.5" text-anchor="middle" fill="#4b4b4d">${esc(v.ylabel)}</text>`;
    for (let k = 0; k < 40; k++) s += `<rect x="${W - m.r + 14}" y="${(m.t + ph - (k + 1) * ph / 40).toFixed(1)}" width="12" height="${(ph / 40 + .6).toFixed(1)}" fill="${col(k / 39)}"/>`;
    s += `<text x="${W - m.r + 30}" y="${m.t + 10}" font-size="10.5" fill="#4b4b4d">${fmt(hi)}</text><text x="${W - m.r + 30}" y="${m.t + ph}" font-size="10.5" fill="#4b4b4d">${fmt(lo)}</text><text x="${W - m.r + 30}" y="${m.t + ph / 2}" font-size="10.5" fill="#4b4b4d">${esc(v.unit || "")}</text>`;
    el.innerHTML = `<div class="plot heat">${v.title ? `<div class="plot-title">${esc(v.title)}</div>` : ""}${s}</svg><div class="tip"></div><div class="hint">Hover or tap a cell for its value · blank = not reachable${v.markerLabel ? " · " + esc(v.markerLabel) : ""}</div></div>`;
    const svg = $("svg", el), tip = $(".tip", el), box = $(".heat", el);
    const move = e => {
      const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse());
      const i = Math.floor((q.x - m.l) / cw), j = ny - 1 - Math.floor((q.y - m.t) / ch);
      if (i < 0 || i >= nx || j < 0 || j >= ny || v.z[j][i] === null) { tip.style.display = "none"; return; }
      tip.innerHTML = `${esc(v.xlabel)} ${fmt(v.x[i])}, ${esc(v.ylabel)} ${fmt(v.y[j])}: <b>${fmt(v.z[j][i])}</b> ${esc(v.unit || "")}`;
      const r = box.getBoundingClientRect(); tip.style.display = "block"; tip.style.left = Math.min(e.clientX - r.left + 12, r.width - tip.offsetWidth - 4) + "px"; tip.style.top = (e.clientY - r.top + 12) + "px";
    };
    el._mark = (x, y) => { let c = svg.querySelector(".mk"); if (!c) { svg.insertAdjacentHTML("beforeend", `<circle class="mk" r="7" fill="none" stroke="#ff5b1e" stroke-width="3"/><circle class="mk2" r="2.5" fill="#ff5b1e"/>`); c = svg.querySelector(".mk"); } const X = sx(x), Y = sy(y), on = X >= m.l && X <= m.l + pw && Y >= m.t && Y <= m.t + ph; [c, svg.querySelector(".mk2")].forEach(q => { q.setAttribute("cx", X); q.setAttribute("cy", Y); q.style.display = on ? "" : "none"; }); };
    svg.addEventListener("mousemove", move); svg.addEventListener("mouseleave", () => tip.style.display = "none");
    svg.addEventListener("touchstart", e => { const t = e.touches[0]; if (t) move(t); }, { passive: true });
  }
  function extrudedMesh(v, k) {
    const N = v.nodes, T = v.tris, F = v.field, U = v.u, b = v.b, lo = v.fmin, hi = v.fmax;
    const P = i => [N[i][0] + k * U[i][0], N[i][1] + k * U[i][1]], pos = [], col = [], edge = new Map();
    const tri = (a, bb, c, cc) => { pos.push(...a, ...bb, ...c); for (let q = 0; q < 3; q++) col.push(...cc); };
    T.forEach((t, e) => {
      const cc = GL3D.cmap((F[e] - lo) / ((hi - lo) || 1)), [p0, p1, p2] = t.map(P);
      tri([p0[0], p0[1], 0], [p1[0], p1[1], 0], [p2[0], p2[1], 0], cc); tri([p0[0], p0[1], b], [p2[0], p2[1], b], [p1[0], p1[1], b], cc);
      [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].forEach(([a, c]) => { const key = a < c ? a + "_" + c : c + "_" + a; edge.set(key, edge.has(key) ? null : [a, c, cc]); });
    });
    edge.forEach(q => { if (!q) return; const [a, c, cc] = q, pa = P(a), pc = P(c); tri([pa[0], pa[1], 0], [pc[0], pc[1], 0], [pc[0], pc[1], b], cc); tri([pa[0], pa[1], 0], [pc[0], pc[1], b], [pa[0], pa[1], b], cc); });
    return { pos: new Float32Array(pos), col: new Float32Array(col) };
  }

  // ------------------------------------------------------------------ explorers
  function fieldHTML(inp, id) {
    return `<div class="fld"><label for="${id}"><span>${esc(inp.label)}</span><span class="row"><input type="number" id="${id}" min="${inp.min}" max="${inp.max}" step="${inp.step}" value="${inp.default}"><span class="u">${esc(inp.unit || "")}</span></span></label>
      <input type="range" min="${inp.min}" max="${inp.max}" step="${inp.step}" value="${inp.default}" aria-label="${esc(inp.label)}"></div>`;
  }
  function mountExplorer(root, sp, cfg, registry) {
    const P = {}; sp.inputs.forEach(i => P[i.key] = i.default);
    root.innerHTML = `<div class="xhead"><h2>${esc(sp.title)}</h2><span class="xtime"></span></div>${sp.description ? `<p class="xdesc">${esc(sp.description)}</p>` : ""}
      <div class="xgrid"><div class="card xform">${sp.inputs.map((inp, k) => fieldHTML(inp, `f-${sp.id}-${k}`)).join("")}<div class="xbtns"><button class="btn" data-reset>Reset</button></div></div><div class="xviews"></div></div>`;
    const viewsEl = $(".xviews", root), st = { gl: {}, built: false, last: null };
    const draw3d = async (el, k, v) => {
      if (!st.gl[k]) {
        el.innerHTML = `<div class="plot"><div class="plot-title">${esc(v.title || "")}</div><div class="gl-wrap"><canvas class="gl"></canvas><div class="gl-hint">drag to rotate · shift-drag or right-drag to pan · Ctrl/⌘ + scroll or pinch to zoom · double-click to reset</div><div class="gl-zoom"><button title="zoom in" data-z="0.83">+</button><button title="zoom out" data-z="1.2">−</button><button title="reset view" data-z="0">⟲</button></div>${v.type === "robot3d" ? `<div class="gl-load">Unpacking the 3D model…</div>` : ""}</div><div class="gl-legend"></div>${v.type === "mesh3d" ? `<label class="gl-ctl">Exaggerate deflection<input type="range" min="0" max="1" step="0.01" value="0.5"><span></span></label>` : ""}</div>`;
        const view = GL3D.create($("canvas", el), { up: v.up || [0, 0, 1], yaw: v.yaw, pitch: v.pitch });
        st.gl[k] = { view, framed: false, scale: 0.5 };
        $$(".gl-zoom button", el).forEach(b => b.addEventListener("click", () => +b.dataset.z ? view.zoom(+b.dataset.z) : view.reset()));
        const rg = $(".gl-ctl input", el); if (rg) rg.addEventListener("input", () => { st.gl[k].scale = +rg.value; draw3d(el, k, st.gl[k].v); });
      }
      const g = st.gl[k]; g.v = v; if (!g.view) return;
      if (v.type === "mesh3d") {
        let maxU = 0, span = 0; v.u.forEach(q => maxU = Math.max(maxU, Math.hypot(q[0], q[1]))); v.nodes.forEach(q => span = Math.max(span, q[0], q[1]));
        const amp = maxU > 0 ? g.scale * 0.15 * span / maxU : 0;
        $(".gl-ctl span", el).textContent = maxU > 0 ? ` deflection shown ×${fmt(amp)}` : "";
        g.view.setMeshes([extrudedMesh(v, amp)]);
        $(".gl-legend", el).innerHTML = `<span>${esc(v.field_label)}</span><i class="cbar"></i><span>${fmt(v.fmin)} – ${fmt(v.fmax)} ${esc(v.unit || "")}</span><span style="color:var(--faint)">${esc(v.legend_note || "")}</span>`;
        if (!g.framed) { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; v.nodes.forEach(q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); g.view.frame([(x0 + x1) / 2, (y0 + y1) / 2, v.b / 2], Math.max(x1 - x0, y1 - y0) * 0.78); g.framed = true; }
      } else {
        const parts = await cfg.parts();
        const ld = $(".gl-load", el); if (ld) ld.remove();
        if (!g.meshes) {
          g.meshes = v.parts.map((pt, j) => { const pos = parts[pt.name], c = new Float32Array(pos.length); for (let q = 0; q < c.length; q += 3) c.set(pt.color, q); return { pos, col: c, mat: v.transforms[j] }; });
          g.view.setMeshes(g.meshes);
          $(".gl-legend", el).innerHTML = v.legend.map(L => `<span class="lg"><i style="background:rgb(${L.color.map(c => Math.round(c * 255)).join(",")})"></i>${esc(L.label)}</span>`).join("");
        } else { g.view.meshes().forEach((mm, j) => mm.mat = v.transforms[j]); g.view.draw(); }
        if (!g.framed) { g.view.frame(v.frame.center, v.frame.radius); g.framed = true; }
      }
    };
    const KEEP = new Set(['metrics', 'plot', 'heatmap', 'mesh3d', 'robot3d']);
    const render = r0 => {
      const r = { ...r0, views: r0.views.filter(v => KEEP.has(v.type)) };
      if (!st.built) { viewsEl.innerHTML = r.views.map((v, k) => `<div class="xv xv-${v.type} ${v.wide ? "wide" : ""}" data-k="${k}"></div>`).join(""); st.built = r.views.map(v => v.type).join(","); }
      else if (st.built !== r.views.map(v => v.type).join(",")) { st.built = false; st.gl = {}; return render(r); }
      r.views.forEach((v, k) => {
        const el = $(`.xv[data-k="${k}"]`, viewsEl);
        if (v.type === "metrics") el.innerHTML = metricsHTML(v);
        else if (v.type === "table") el.innerHTML = tableHTML(v);
        else if (v.type === "equations") el.innerHTML = eqHTML(v);
        else if (v.type === "note") el.innerHTML = `<div class="note">${esc(v.text)}</div>`;
        else if (v.type === "verdict") el.innerHTML = verdictHTML(v);
        else if (v.type === "plot") plotInto(el, v, sp.id + ":" + k);
        else if (v.type === "heatmap") heatInto(el, v);
        else if (v.type === "mesh3d" || v.type === "robot3d") draw3d(el, k, v).catch(e => el.innerHTML = `<div class="err">${esc(e.message)}</div>`);
      });
    };
    const go = () => {
      const t0 = performance.now();
      try { const r = sp.fn({ ...P }); st.last = r; render(r); $(".xtime", root).textContent = `computed in your browser in ${fmt(Math.max(1, Math.round(performance.now() - t0)))} ms`; }
      catch (e) { viewsEl.innerHTML = `<div class="err">${esc(e.message)}</div>`; st.built = false; st.gl = {}; }
      (api.after || []).forEach(f => f(st.last));
      requestAnimationFrame(postHeight);
    };
    const live = debounce(go, sp.debounce ?? 30);
    const setters = {};
    sp.inputs.forEach((inp, k) => {
      const num = $(`#f-${sp.id}-${k}`, root), rng = num.closest(".fld").querySelector("input[type=range]");
      const set = (v, from) => { v = Math.min(inp.max, Math.max(inp.min, +v)); if (!Number.isFinite(v)) return; P[inp.key] = v; if (from !== num) num.value = +v.toFixed(Math.min(4, (String(inp.step).split(".")[1] || "").length)); if (from !== rng) rng.value = v; };
      setters[inp.key] = v => set(v);
      rng.addEventListener("input", () => { set(rng.value, rng); live(); });
      num.addEventListener("change", () => { set(num.value, num); live(); });
    });
    $("[data-reset]", root).addEventListener("click", () => { sp.inputs.forEach(i => setters[i.key](i.default)); go(); });
    var api = { after: [], P, set(obj) { Object.entries(obj).forEach(([k, v]) => setters[k] && setters[k](v)); go(); }, go, root, form: $(".xform", root), last: () => st.last };
    registry[sp.id] = api;
    return api;
  }

  // ------------------------------------------------------------------ widget page: stacked live sections, no tabs
  let postHeight = () => {};
  function mount(cfg) {
    const embedded = window.self !== window.top;
    if (embedded) document.body.classList.add("embedded");
    const app = document.getElementById("app");
    app.innerHTML = `<div class="wrap"><header class="whead"><h1>${esc(cfg.title)}</h1><p>${esc(cfg.subtitle)}</p></header>${cfg.explore.map(e => `<section class="sec" data-x="${e.id}"></section>`).join("")}<footer class="foot">${cfg.footer}</footer></div>`;
    const registry = {};
    cfg.explore.forEach(sp => { const api = mountExplorer(app.querySelector(`.sec[data-x="${sp.id}"]`), sp, cfg, registry); if (cfg.extras && cfg.extras[sp.id]) cfg.extras[sp.id](api, registry, cfg); });
    cfg.explore.forEach(sp => registry[sp.id].go());
    if (cfg.ready) cfg.ready(registry);
    postHeight = () => { if (embedded) parent.postMessage({ smx: "height", page: cfg.id, h: Math.ceil((document.querySelector(".wrap") || document.body).getBoundingClientRect().height) }, "*"); };
    new ResizeObserver(() => postHeight()).observe(document.body);
  }
  window.SMX = { mount };
})();
