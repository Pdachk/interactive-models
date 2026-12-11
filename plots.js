/* Minimal SVG plotting helpers — no external libraries. */
(function () {
  const PALETTE = ["#ff5b1e", "#1e1e1f", "#1270c7", "#8c8c8f", "#2a9d8f"];
  const AXIS = "#9b9b9e", GRID = "#ececec", LABEL = "#4b4b4d";

  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  function fmt(v) {
    if (v === null || v === undefined || Number.isNaN(v)) return "—";
    if (typeof v !== "number") return String(v);
    const a = Math.abs(v);
    if (a === 0) return "0";
    if (a >= 1e5 || a < 1e-3) return v.toExponential(2).replace("e+", "e");
    if (Number.isInteger(v)) return String(v);
    if (a >= 100) return v.toFixed(a >= 1000 ? 0 : 1);
    if (a >= 1) return v.toFixed(3).replace(/\.?0+$/, "") || "0";
    return v.toPrecision(3);
  }

  function niceTicks(min, max, n = 5) {
    if (min === max) { min -= 1; max += 1; }
    const span = max - min, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const err = step0 / mag, step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
    const t = [];
    for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) t.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    return t;
  }

  function logTicks(min, max) {
    const t = [];
    for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) {
      const v = Math.pow(10, e);
      if (v >= min * 0.999 && v <= max * 1.001) t.push(v);
    }
    if (t.length < 3) { for (const m of [2, 5]) for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) { const v = m * Math.pow(10, e); if (v >= min && v <= max) t.push(v); } }
    return t.sort((a, b) => a - b);
  }

  function scale(d0, d1, r0, r1, log) {
    if (log) { const l0 = Math.log10(d0), l1 = Math.log10(d1); return v => r0 + (Math.log10(v) - l0) / (l1 - l0 || 1) * (r1 - r0); }
    return v => r0 + (v - d0) / (d1 - d0 || 1) * (r1 - r0);
  }

  function extent(arrs, log) {
    let lo = Infinity, hi = -Infinity;
    arrs.forEach(a => a.forEach(v => { if (v === null || !Number.isFinite(v) || (log && v <= 0)) return; lo = Math.min(lo, v); hi = Math.max(hi, v); }));
    if (!Number.isFinite(lo)) { lo = 0; hi = 1; }
    if (lo === hi) { const d = log ? lo * 0.5 : Math.abs(lo) * 0.1 || 1; lo -= d; hi += d; }
    return [lo, hi];
  }

  /** Line plot. opts: {series:[{name,x,y,dash,points,color}], xlabel, ylabel, logx, logy, hline:{y,label}, vline:{x,label}, height} */
  function linePlot(opts) {
    const W = 640, H = opts.height || 250, m = { l: 58, r: 16, t: 12, b: 40 };
    const series = opts.series || [];
    const vis = series.filter(s => !s.hidden).length ? series.filter(s => !s.hidden) : series;
    let [x0, x1] = extent(vis.map(s => s.x), opts.logx);
    let [y0, y1] = extent(vis.map(s => s.y).concat(opts.hline ? [[opts.hline.y]] : []), opts.logy);
    if (!opts.logy) { const pad = (y1 - y0) * 0.08; y0 -= y0 === 0 ? 0 : pad; y1 += pad; if (y0 > 0 && y0 < (y1 - y0) * 0.3) y0 = 0; }
    else { y0 /= 1.4; y1 *= 1.4; }
    const sx = scale(x0, x1, m.l, W - m.r, opts.logx), sy = scale(y0, y1, H - m.b, m.t, opts.logy);
    const xt = opts.logx ? logTicks(x0, x1) : niceTicks(x0, x1, 6), yt = opts.logy ? logTicks(y0, y1) : niceTicks(y0, y1, 5);
    const hov = { m, W, H, x0, x1, y0, y1, lx: !!opts.logx, ly: !!opts.logy, xl: opts.xlabel || "x", s: series.filter(se => !se.hidden).map(se => ({ n: se.name || "", c: se.color || PALETTE[series.indexOf(se) % PALETTE.length], p: !!se.points, ids: se.ids || null, x: Array.from(se.x).map(Number), y: Array.from(se.y).map(v => v === null ? null : Number(v)) })) };
    let s = `<svg class="srplot" viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMid meet" data-hov='${esc(JSON.stringify(hov))}'>`;
    yt.forEach(v => { const y = sy(v); if (y < m.t - 1 || y > H - m.b + 1) return; s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" stroke="${GRID}"/><text x="${m.l - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="${LABEL}">${fmt(v)}</text>`; });
    xt.forEach(v => { const x = sx(v); if (x < m.l - 1 || x > W - m.r + 1) return; s += `<line x1="${x}" x2="${x}" y1="${m.t}" y2="${H - m.b}" stroke="${GRID}"/><text x="${x}" y="${H - m.b + 16}" text-anchor="middle" font-size="11" fill="${LABEL}">${fmt(v)}</text>`; });
    s += `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" stroke="${AXIS}"/><line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}" stroke="${AXIS}"/>`;
    if (opts.xlabel) s += `<text x="${(m.l + W - m.r) / 2}" y="${H - 6}" text-anchor="middle" font-size="11.5" fill="${LABEL}">${esc(opts.xlabel)}</text>`;
    if (opts.ylabel) s += `<text transform="translate(13 ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle" font-size="11.5" fill="${LABEL}">${esc(opts.ylabel)}</text>`;
    if (opts.hline) { const y = sy(opts.hline.y); s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" stroke="#1e1e1f" stroke-dasharray="5 4" stroke-width="1.3"/><text x="${W - m.r - 4}" y="${y - 6}" text-anchor="end" font-size="11" fill="#1e1e1f">${esc(opts.hline.label || "")}</text>`; }
    if (opts.vline && Number.isFinite(opts.vline.x)) { const x = Math.max(m.l, Math.min(W - m.r, sx(opts.vline.x))); s += `<line x1="${x}" x2="${x}" y1="${m.t}" y2="${H - m.b}" stroke="#7a7a7d" stroke-dasharray="3 3"/><text x="${x + 5}" y="${m.t + 12}" font-size="11" fill="#7a7a7d">${esc(opts.vline.label || "")}</text>`; }
    series.forEach((se, i) => {
      if (se.hidden) return;
      const c = se.color || PALETTE[i % PALETTE.length];
      const pts = se.x.map((xv, k) => [xv, se.y[k]]).filter(p => p[1] !== null && Number.isFinite(p[1]) && (!opts.logy || p[1] > 0));
      if (se.points) pts.forEach(p => { s += `<circle cx="${sx(p[0])}" cy="${sy(p[1])}" r="3.6" fill="${c}" stroke="#ffffff" stroke-width="1.2"/>`; });
      else s += `<polyline fill="none" stroke="${c}" stroke-width="2" ${se.dash ? 'stroke-dasharray="6 4"' : ""} stroke-linejoin="round" points="${pts.map(p => sx(p[0]).toFixed(1) + "," + sy(p[1]).toFixed(1)).join(" ")}"/>`;
    });
    s += "</svg>";
    if (series.length > 1) s += `<div class="legend">${series.map((se, i) => `<button type="button" class="lgb${se.hidden ? " off" : ""}" data-i="${i}" title="show / hide"><i style="background:${se.color || PALETTE[i % PALETTE.length]}${se.dash ? ";background-image:repeating-linear-gradient(90deg,transparent 0 3px,#ffffff 3px 5px)" : ""}"></i>${esc(se.name)}</button>`).join("")}</div>`;
    return s;
  }

  /** Grouped bars. series: [{name, values, reference}] — reference series drawn as tick marks. */
  function barPlot(groups, series, ylabel) {
    const W = 640, H = 260, m = { l: 64, r: 14, t: 12, b: 34 };
    const all = series.flatMap(s => Array.from(s.values));
    const y0 = Math.min(0, ...all), y1 = Math.max(0.05, ...all) * 1.12;
    const sy = scale(y0, y1, H - m.b, m.t, false);
    const bars = series.filter(s => !s.reference), refs = series.filter(s => s.reference);
    const gw = (W - m.l - m.r) / groups.length, bw = Math.min(34, gw * 0.7 / bars.length);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%">`;
    niceTicks(y0, y1, 5).forEach(v => { const y = sy(v); s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" stroke="${GRID}"/><text x="${m.l - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="${LABEL}">${fmt(v)}</text>`; });
    groups.forEach((g, gi) => {
      const cx = m.l + gw * (gi + 0.5), start = cx - bars.length * bw / 2;
      bars.forEach((se, si) => {
        const v = se.values[gi], y = sy(Math.max(v, 0)), yb = sy(Math.min(v, 0));
        s += `<rect x="${start + si * bw + 2}" y="${y}" width="${bw - 4}" height="${Math.max(1, yb - y)}" rx="3" fill="${PALETTE[si]}" opacity="0.9"><title>${esc(se.name)}: ${fmt(v)}</title></rect>`;
      });
      refs.forEach(se => { const y = sy(se.values[gi]); s += `<line x1="${start - 4}" x2="${start + bars.length * bw + 4}" y1="${y}" y2="${y}" stroke="#7a7a7d" stroke-width="2" stroke-dasharray="4 3"/>`; });
      s += `<text x="${cx}" y="${H - m.b + 18}" text-anchor="middle" font-size="13" fill="#cfd8e3" font-family="serif" font-style="italic">${esc(g)}</text>`;
    });
    s += `<line x1="${m.l}" x2="${W - m.r}" y1="${sy(0)}" y2="${sy(0)}" stroke="${AXIS}"/>`;
    if (ylabel) s += `<text transform="translate(13 ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle" font-size="11.5" fill="${LABEL}">${esc(ylabel)}</text>`;
    s += "</svg>";
    s += `<div class="legend">${bars.map((se, i) => `<span><i style="background:${PALETTE[i]}"></i>${esc(se.name)}</span>`).join("")}${refs.map(se => `<span><i style="background:#7a7a7d"></i>${esc(se.name)} (dashed)</span>`).join("")}</div>`;
    return s;
  }

  // Semantic colour scale: good (teal) → threshold (amber) → bad (red)
  const STOPS = [[0, [53, 208, 189]], [0.32, [120, 200, 140]], [0.5, [240, 180, 76]], [1, [240, 114, 122]]];
  function semantic(t) {
    t = Math.max(0, Math.min(1, t));
    for (let i = 1; i < STOPS.length; i++) {
      if (t <= STOPS[i][0]) {
        const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], f = (t - a) / (b - a);
        return `rgb(${ca.map((c, k) => Math.round(c + f * (cb[k] - c))).join(",")})`;
      }
    }
    return "rgb(240,114,122)";
  }

  function badness(v, thr, better) {
    if (better === "higher") return Math.max(0, 1 - v / (2 * thr));
    return v / (2 * thr);
  }

  function fracIndex(values, v) {
    const n = values.length;
    if (v <= values[0]) return { f: 0, clamped: v < values[0] };
    if (v >= values[n - 1]) return { f: n - 1, clamped: v > values[n - 1] };
    for (let i = 1; i < n; i++) if (v <= values[i]) return { f: i - 1 + (v - values[i - 1]) / (values[i] - values[i - 1]), clamped: false };
    return { f: n - 1, clamped: false };
  }

  /** Validity-envelope heatmap with hatched 'outside' region and the user's input marker. */
  function heatmap(env, marker, thr) {
    thr = thr ?? env.threshold;
    const xs = env.x.values, ys = env.y.values, nx = xs.length, ny = ys.length;
    const square = !!env.square;
    const W = 640, H = square ? 560 : 340, m = { l: 58, r: 14, t: 10, b: 44 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const cw = pw / nx, ch = ph / ny;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%"><defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#ffffff" stroke-width="2.2" opacity=".55"/></pattern></defs>`;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = env.z[j][i];
      if (v === null || v === undefined) continue;
      const x = m.l + i * cw, y = m.t + (ny - 1 - j) * ch;
      const bad = env.better === "higher" ? v < thr : v > thr;
      s += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(cw + 0.6).toFixed(2)}" height="${(ch + 0.6).toFixed(2)}" fill="${semantic(badness(v, thr, env.better))}" opacity="${bad ? 0.55 : 0.9}"/>`;
      if (bad) s += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(cw + 0.6).toFixed(2)}" height="${(ch + 0.6).toFixed(2)}" fill="url(#hatch)"/>`;
    }
    // axes
    const pick = (vals, n) => { const out = []; const step = Math.max(1, Math.round((vals.length - 1) / n)); for (let i = 0; i < vals.length; i += step) out.push(i); return out; };
    const xTicks = env.x.log ? logTicks(xs[0], xs[nx - 1]).concat([2, 3, 5, 20].filter(v => v > xs[0] && v < xs[nx - 1])).map(v => [fracIndex(xs, v).f, v]) : pick(xs, 6).map(i => [i, xs[i]]);
    xTicks.forEach(([f, v]) => { const x = m.l + (f + 0.5) * cw; s += `<line x1="${x}" x2="${x}" y1="${H - m.b}" y2="${H - m.b + 4}" stroke="${AXIS}"/><text x="${x}" y="${H - m.b + 17}" text-anchor="middle" font-size="11" fill="${LABEL}">${fmt(+v)}</text>`; });
    pick(ys, 5).forEach(i => { const y = m.t + (ny - 1 - i + 0.5) * ch; s += `<text x="${m.l - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="${LABEL}">${fmt(ys[i])}</text>`; });
    s += `<rect x="${m.l}" y="${m.t}" width="${pw}" height="${ph}" fill="none" stroke="${AXIS}"/>`;
    s += `<text x="${(m.l + W - m.r) / 2}" y="${H - 8}" text-anchor="middle" font-size="11.5" fill="${LABEL}">${esc(env.x.label)}</text>`;
    s += `<text transform="translate(13 ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle" font-size="11.5" fill="${LABEL}">${esc(env.y.label)}</text>`;
    if (marker && Number.isFinite(marker.x) && Number.isFinite(marker.y)) {
      const fx = fracIndex(xs, marker.x), fy = fracIndex(ys, marker.y);
      const x = m.l + (fx.f + 0.5) * cw, y = m.t + (ny - 1 - fy.f + 0.5) * ch;
      s += `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="#fff" stroke-width="2.2"/><circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`;
      const right = x < W - 140;
      s += `<text x="${right ? x + 14 : x - 14}" y="${y - 10}" text-anchor="${right ? "start" : "end"}" font-size="12" font-weight="600" fill="#fff">your input${fx.clamped || fy.clamped ? " (off-chart)" : ""}</text>`;
    }
    return s + "</svg>";
  }

  function colorbar(env, thr) {
    thr = thr ?? env.threshold;
    const W = 260, H = 46, n = 60;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%">`;
    const max = 2 * thr;
    for (let i = 0; i < n; i++) {
      const v = (i / (n - 1)) * max;
      s += `<rect x="${10 + i * (W - 20) / n}" y="6" width="${(W - 20) / n + 0.5}" height="12" fill="${semantic(badness(v, thr, env.better))}"/>`;
    }
    const tx = 10 + (W - 20) / 2;
    s += `<line x1="${tx}" x2="${tx}" y1="2" y2="22" stroke="#fff" stroke-width="2"/>`;
    s += `<text x="10" y="36" font-size="11" fill="${LABEL}">0</text><text x="${tx}" y="36" font-size="11" text-anchor="middle" fill="#fff">tolerance ${fmt(thr)}</text><text x="${W - 10}" y="36" font-size="11" text-anchor="end" fill="${LABEL}">${fmt(max)}${env.better === "higher" ? "+" : "+"}</text>`;
    return s + "</svg>";
  }

  // hover read-out for every line/scatter plot (delegated, works for plots drawn at any time)
  function hoverMove(e) {
    const svg = e.target.closest && e.target.closest("svg.srplot");
    document.querySelectorAll("svg.srplot .hov").forEach(g => { if (g.ownerSVGElement !== svg) g.remove(); });
    if (!svg) return;
    let H; try { H = svg._hov || (svg._hov = JSON.parse(svg.dataset.hov)); } catch (er) { return; }
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const ctm = svg.getScreenCTM(); if (!ctm) return; const q = pt.matrixTransform(ctm.inverse());
    const { m, W } = H; if (q.x < m.l || q.x > W - m.r || q.y < m.t || q.y > H.H - m.b) { const g = svg.querySelector(".hov"); if (g) g.remove(); return; }
    const sx = scale(H.x0, H.x1, m.l, W - m.r, H.lx), sy = scale(H.y0, H.y1, H.H - m.b, m.t, H.ly);
    let rows = [], vx = null, best = null;
    H.s.forEach(se => {
      let k = -1, bd = Infinity;
      se.x.forEach((xv, i) => { if (se.y[i] === null || !Number.isFinite(se.y[i])) return; const d = se.p ? Math.hypot(sx(xv) - q.x, sy(se.y[i]) - q.y) : Math.abs(sx(xv) - q.x); if (d < bd) { bd = d; k = i; } });
      if (k < 0 || (se.p && bd > 14)) return;
      rows.push([se, se.x[k], se.y[k]]); if (!best || bd < best) { best = bd; vx = se.x[k]; }
    });
    let g = svg.querySelector(".hov"); if (!g) { g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "hov"); g.style.pointerEvents = "none"; svg.appendChild(g); }
    if (!rows.length) { g.innerHTML = ""; return; }
    const X = sx(vx), lines = [`${H.xl}: ${fmt(vx)}`].concat(rows.map(([se, xv, yv]) => { const flat = se.y.length > 1 && se.y.every(v => v === se.y[0]), nm = se.n || ""; return flat && nm.includes(fmt(yv)) ? nm : `${nm ? nm + ": " : ""}${fmt(yv)}${se.p ? "  (x " + fmt(xv) + ")" : ""}${se.p && se.ids ? "  " + se.ids[se.x.indexOf(xv)] : ""}`; }));
    const bw = Math.max(...lines.map(t => t.length)) * 6.6 + 16, bh = lines.length * 15 + 8, bx = X + 12 + bw > W - m.r ? X - 12 - bw : X + 12, by = m.t + 4;
    g.innerHTML = `<line x1="${X}" x2="${X}" y1="${m.t}" y2="${H.H - m.b}" stroke="#7a7a7d" stroke-opacity=".45"/>` + rows.map(([se, xv, yv]) => `<circle cx="${sx(xv)}" cy="${sy(yv)}" r="4.5" fill="${se.c}" stroke="#ffffff" stroke-width="1.5"/>`).join("") +
      `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="#ffffff" fill-opacity=".96" stroke="#cfcfcf"/>` + lines.map((t, i) => `<text x="${bx + 8}" y="${by + 17 + i * 15}" font-size="11.5" fill="${i === 0 ? "#7a7a7d" : "#1e1e1f"}">${esc(t)}</text>`).join("");
  }
  document.addEventListener("mousemove", hoverMove);
  document.addEventListener("touchstart", e => { const t = e.touches[0]; if (t) hoverMove({ target: t.target, clientX: t.clientX, clientY: t.clientY }); }, { passive: true });
  document.addEventListener("mouseleave", () => document.querySelectorAll("svg.srplot .hov").forEach(g => g.remove()));

  window.SRPlot = { linePlot, barPlot, heatmap, colorbar, fmt, esc, PALETTE };
})();
