/* Portfolio cards for studio.pandamorphix.com — featured interactive projects, a grid, filters and a full-screen panel per project.
   Loaded by a small Hidden embed in Carrd. It reads the Portfolio section as it is (items separated by dividers),
   so the content is still edited in Carrd. Pancho Dachkinov, 2026. */
(function () {
  if (!document.getElementById("pmx-pf-css")) { var st = document.createElement("style"); st.id = "pmx-pf-css"; st.textContent = "#pmx-pf{--k:#fff;--l:#e2e2e3;--t:#1e1e1f;--m:#4b4b4d;--f:#8c8c8f;--a:#ff5b1e;font-family:\"Work Sans\",-apple-system,\"Segoe UI\",Roboto,Arial,sans-serif;color:var(--m);max-width:1100px;margin:28px auto 36px;padding:0 20px;text-align:left}\nhtml.pmx-dark #pmx-pf,html.pmx-dark #pmx-pfm{--k:#1b1b1e;--l:#3a3a3e;--t:#f2f2f2;--m:#c4c4c8;--f:#8f8f94}\n#pmx-pf *,#pmx-pfm *{box-sizing:border-box}\n#pmx-pf .fl{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:22px}\n#pmx-pf .fl button,#pmx-pfm .nav button{font-family:inherit;font-weight:500;font-size:12px;line-height:1;letter-spacing:.7px;text-transform:uppercase;padding:8px 14px;border:1px solid var(--l);background:var(--k);color:var(--m);cursor:pointer;transition:all .2s}\n#pmx-pf .fl button:hover,#pmx-pfm .nav button:hover{border-color:var(--t);color:var(--t)}\n#pmx-pf .fl button.on{background:var(--a);border-color:var(--a);color:#fff}\n#pmx-pf .ft,#pmx-pf .gr{display:grid;gap:18px;margin-bottom:18px}\n#pmx-pf .ft{grid-template-columns:repeat(3,1fr)}\n#pmx-pf .gr{grid-template-columns:repeat(3,1fr)}\n#pmx-pf .cd{position:relative;display:flex;flex-direction:column;background:var(--k);border:1px solid var(--l);cursor:pointer;overflow:hidden;transition:transform .3s,box-shadow .3s,border-color .3s;text-align:left;padding:0;font:inherit;color:inherit}\n#pmx-pf .cd:hover,#pmx-pf .cd:focus-visible{transform:translateY(-4px);box-shadow:0 14px 34px rgba(0,0,0,.12);border-color:var(--a);outline:0}\n#pmx-pf .cv{position:relative;aspect-ratio:4/3;background:#2a2a2e;overflow:hidden}\n#pmx-pf .ft .cv{aspect-ratio:16/11}\n#pmx-pf .cv img,#pmx-pf .cv video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .6s}\n#pmx-pf .cd:hover .cv img{transform:scale(1.05)}\n#pmx-pf .cv .gen{position:absolute;inset:0;display:flex;align-items:flex-end;padding:16px;background:linear-gradient(135deg,#ff5b1e,#1e1e1f 75%);color:#fff;font:400 26px/1 \"Anton\",Impact,sans-serif;text-transform:uppercase}\n#pmx-pf .bd{position:absolute;right:10px;bottom:10px;background:rgba(30,30,31,.82);color:#fff;font-size:11.5px;font-weight:500;padding:4px 9px}\n#pmx-pf .tx{padding:14px 16px 16px;display:flex;flex-direction:column;gap:8px;flex:1}\n#pmx-pf .tx b{font:400 17px/1.2 \"Anton\",Impact,\"Arial Narrow\",sans-serif;letter-spacing:.3px;text-transform:uppercase;color:var(--t);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}\n#pmx-pf .ft .tx b{font-size:21px}\n#pmx-pf .tx p{margin:0;font-size:13.5px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}\n#pmx-pf .kw,#pmx-pfm .kw{display:flex;flex-wrap:wrap;gap:5px;margin-top:auto}\n#pmx-pf .kw span,#pmx-pfm .kw span{font-size:11px;font-weight:500;color:var(--m);border:1px solid var(--l);padding:2px 8px}\n#pmx-pf .go{font-size:12px;font-weight:600;letter-spacing:.6px;text-transform:uppercase;color:var(--a)}\n#pmx-pf .hide{display:none}\n#pmx-pfm{position:fixed;inset:0;z-index:9000;background:rgba(10,10,12,.72);backdrop-filter:blur(4px);display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:28px 14px;opacity:0;transition:opacity .25s;font-family:\"Work Sans\",-apple-system,\"Segoe UI\",Roboto,Arial,sans-serif;--k:#fff;--l:#e2e2e3;--t:#1e1e1f;--m:#4b4b4d;--f:#8c8c8f;--a:#ff5b1e}\n#pmx-pfm.in{opacity:1}\n#pmx-pfm .pn{position:relative;width:100%;max-width:1100px;background:var(--k);color:var(--m);border-top:4px solid var(--a);transform:translateY(18px);transition:transform .3s;text-align:left}\n#pmx-pfm.in .pn{transform:none}\n#pmx-pfm .hd{position:sticky;top:-28px;z-index:2;display:flex;align-items:center;gap:12px;padding:16px 20px;background:var(--k);border-bottom:1px solid var(--l)}\n#pmx-pfm h3{flex:1;margin:0;font:400 24px/1.15 \"Anton\",Impact,sans-serif;letter-spacing:.3px;text-transform:uppercase;color:var(--t)}\n#pmx-pfm .nav{display:flex;gap:6px}\n#pmx-pfm .nav button{padding:8px 11px}\n#pmx-pfm .ct{padding:20px}\n#pmx-pfm iframe{display:block;width:100%;border:0;background:transparent;min-height:400px}\n#pmx-pfm .gl{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;margin-bottom:18px}\n#pmx-pfm .gl img{width:100%;aspect-ratio:4/3;object-fit:cover;cursor:zoom-in;display:block;transition:opacity .2s}\n#pmx-pfm .gl img:hover{opacity:.85}\n#pmx-pfm .gl.one{grid-template-columns:1fr}#pmx-pfm .gl.one img{aspect-ratio:auto;max-height:70vh;object-fit:contain;background:#f1f1f2}\n#pmx-pfm .ab p{margin:0 0 12px;font-size:15px;line-height:1.65;max-width:820px}\n#pmx-pfm .lk{display:inline-block;margin:6px 8px 0 0;padding:9px 16px;background:var(--a);color:#fff;text-decoration:none;font-size:12px;font-weight:600;letter-spacing:.7px;text-transform:uppercase}\n#pmx-pfm h4{margin:26px 0 12px;font:400 19px/1.2 \"Anton\",Impact,sans-serif;letter-spacing:.3px;text-transform:uppercase;color:var(--t);border-top:1px solid var(--l);padding-top:18px}\n#pmx-pfm h4:first-child{margin-top:0;border-top:0;padding-top:0}\n#pmx-pfm h4.demo{color:var(--a)}\n#pmx-pfm .vw{position:relative;margin-bottom:16px}\n#pmx-pfm .vw video,#pmx-pfm .vw iframe{display:block;width:100%;max-height:70vh;margin:0;background:#000}\n#pmx-pfm .vw iframe{aspect-ratio:16/9;height:auto;min-height:0}\n#pmx-pfm .xp{position:absolute;top:10px;right:10px;z-index:1;width:36px;height:36px;border:0;background:rgba(30,30,31,.82);color:#fff;font-size:18px;line-height:1;cursor:pointer}\n#pmx-pfm .xp:hover{background:var(--a)}\n#pmx-lb{position:fixed;inset:0;z-index:9500;background:rgba(8,8,10,.94);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s;font-family:\"Work Sans\",-apple-system,\"Segoe UI\",Roboto,Arial,sans-serif;touch-action:pan-y}\n#pmx-lb *{box-sizing:border-box}\n#pmx-lb.in{opacity:1}\n#pmx-lb .st{display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:56px 70px}\n#pmx-lb img,#pmx-lb video{max-width:100%;max-height:100%;display:block;background:#000}\n#pmx-lb iframe{width:min(100%,1200px);aspect-ratio:16/9;border:0;background:#000}\n#pmx-lb button{position:absolute;border:0;background:rgba(255,255,255,.1);color:#fff;cursor:pointer;font-size:22px;line-height:1;width:46px;height:46px;transition:background .2s}\n#pmx-lb button:hover{background:#ff5b1e}\n#pmx-lb .pv{left:12px;top:50%;margin-top:-23px}\n#pmx-lb .nx{right:12px;top:50%;margin-top:-23px}\n#pmx-lb .cl{right:12px;top:10px}\n#pmx-lb .cn{position:absolute;left:16px;top:20px;color:#d0d0d4;font-size:13px;letter-spacing:.5px;max-width:calc(100% - 90px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n@media (max-width:900px){#pmx-pf .ft,#pmx-pf .gr{grid-template-columns:1fr 1fr}}\n@media (max-width:600px){#pmx-lb .st{padding:56px 8px}#pmx-lb .pv,#pmx-lb .nx{top:auto;bottom:12px;margin:0}#pmx-pf .ft,#pmx-pf .gr{grid-template-columns:1fr}#pmx-pfm h3{font-size:19px}#pmx-pfm{padding:0}#pmx-pfm .hd{top:0}}\n@media (prefers-reduced-motion:reduce){#pmx-pf *,#pmx-pfm,#pmx-pfm *,#pmx-lb{transition:none!important}}"; document.head.appendChild(st); }
})();
(function () {
  /* DOM calls only, no HTML strings. */

  /* Cards to merge into one. List the Carrd titles exactly (case does not matter); the merged card sits where the first listed item is.
     To merge others later, add a line here. */
  var MERGE = [
    { en: "Cheetah Robot, Mechanisms & Topology Optimisation", bg: "Робот Cheetah, механизми и топологична оптимизация",
      titles: ["Cheetah Robot", "Mechanisms", "Topology Optimisation"] }
  ];

  var BG = { all: "Всички", rob: "Роботика", sim: "Симулации и ИИ", des: "3D печат и дизайн", int: "Интерактивни", ph: "снимки", ph1: "снимка", vd: "видеа", vd1: "видео",
    model: "Отвори интерактивния модел", full: "Пълен текст", close: "Затвори", prev: "Предишен", next: "Следващ", big: "Цял екран", demo: "Интерактивна демонстрация" };
  var EN = { all: "All", rob: "Robotics", sim: "Simulation & AI", des: "3D printing & design", int: "Interactive", ph: "photos", ph1: "photo", vd: "videos", vd1: "video",
    model: "Open interactive model", full: "Full text", close: "Close", prev: "Previous", next: "Next", big: "Full screen", demo: "Interactive demo" };
  function isBG() { return document.documentElement.lang === "bg"; }
  function L() { return isBG() ? BG : EN; }
  function el(t, c, x, p) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (p) p.appendChild(e); return e; }
  function has(e, c) { return e.classList && e.classList.contains(c); }
  var KW = [["MuJoCo", /mujoco/i], ["Graph neural networks", /graph neural|\bGNN/i], ["Finite element analysis", /finite[- ]element|\bFEA\b/i], ["Surrogate models", /surrogate/i], ["Shape memory alloys", /shape memory|\bSMA\b/i],
    ["Kinematics", /kinematic/i], ["Multibody dynamics", /multibody/i], ["Parallel mechanism", /gough|stewart|parallel mechanism/i], ["Topology optimisation", /topology/i], ["3D printing", /3d[- ]print|additive|rapid prototyp/i],
    ["Open source", /open[- ]source/i], ["Robot learning", /vision-language|\bVLA\b|reinforcement/i], ["In-pipe inspection", /in-pipe|inspection robot/i], ["Orthosis", /orthos|orthotic|knee/i],
    ["Human–robot interaction", /emotion|non-verbal/i], ["Disassembly", /disassembl|takes a product apart/i], ["Assistive design", /assistive|stroke/i], ["Material testing", /infill|elastic properties/i], ["Technical drawing", /drawing/i], ["Mechanisms", /mechanism/i]];
  var CAT = { rob: /robot|manipulator|kinematic|mechanism|cheetah|gripper/i, sim: /simulat|neural|surrogate|finite[- ]element|mujoco|multibody|learning|topology/i,
    des: /3d[- ]print|additive|topology|drawing|orthos|orthotic|assistive|infill|rapid prototyp|cad\b/i };
  var COMP = /^(text|image|gallery|video|embed|links|divider)-component$/;
  var VIDHOST = /youtube\.com|youtu\.be|vimeo\.com|player\.|\.mp4|\.webm/i;   /* iframes that are videos, not interactive models */
  function kind(e) { for (var i = 0; i !== e.classList.length; i++) if (COMP.test(e.classList[i])) return e.classList[i].split("-")[0]; return null; }
  function norm(t) { return t.toLowerCase().replace(/\s+/g, " ").trim(); }

  /* Carrd click-to-play videos: new VideoThumbnail('video07', 'video', {"src": "assets/videos/video07.mp4", ...}) in an inline script */
  var THUMBS = {};
  function readThumbs() {
    var re = /VideoThumbnail\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*(\{[\s\S]*?\})\s*\)/g;
    [].forEach.call(document.querySelectorAll("script:not([src])"), function (sc) {
      var t = sc.textContent, m; if (t.indexOf("VideoThumbnail(") < 0) return;
      while ((m = re.exec(t))) { try { var o = JSON.parse(m[3].replace(/,\s*\}$/, "}")); THUMBS[m[1]] = { type: m[2], src: o.src || o["data-src"] || "" }; } catch (x) {} }
    });
  }
  function collect(sec) {
    readThumbs();
    var head = null, seq = [], hidden = [], stop = false;
    [].forEach.call(sec.children, function (c) {
      if (stop) return;
      if (has(c, "buttons-component")) { stop = true; return; }
      if (has(c, "container-component")) {
        if (!head) { head = c; return; }
        var inn = c.querySelector(".inner") || c; [].forEach.call(inn.children, function (x) { if (kind(x)) seq.push(x); }); hidden.push(c); return;
      }
      if (kind(c)) { seq.push(c); hidden.push(c); }
    });
    var raw = [], cur = null;
    seq.forEach(function (e) {
      var k = kind(e);
      if (k === "divider") { cur = null; return; }
      if (!cur) { cur = { title: "", paras: [], imgs: [], vids: [], embed: null, links: [] }; raw.push(cur); }
      if (k === "text") {
        var t = e.textContent.replace(/\s+/g, " ").trim(); if (!t) return;
        if (!cur.title && t.length < 170) { cur.title = t; return; }
        var sp = e.querySelectorAll("span.p"); (sp.length ? [].map.call(sp, function (s) { return s.textContent.trim(); }) : [t]).forEach(function (x) { if (x) cur.paras.push(x); });
      } else if (k === "image") { var im = e.querySelector("img"); if (im) { var s = im.getAttribute("data-src") || im.getAttribute("src"); var a = e.querySelector("a[href]");
          if (s) cur.imgs.push({ t: "img", s: s, f: a && /\.(jpe?g|png|webp|gif)(\?|$)/i.test(a.getAttribute("href")) ? a.getAttribute("href") : s }); } }
      else if (k === "gallery") { [].forEach.call(e.querySelectorAll("a"), function (a) { var im = a.querySelector("img"), s = im && (im.getAttribute("data-src") || im.getAttribute("src")); if (s) cur.imgs.push({ t: "img", s: s, f: a.getAttribute("href") || s }); }); }
      else if (k === "video") {   /* every video in the item, Carrd video files and YouTube / Vimeo */
        if (!e.querySelector("video,iframe")) {   /* click-to-play video: Carrd shows a thumbnail and keeps the file address in its own script */
          var th = e.querySelector("img"), cfg = THUMBS[e.id];
          if (cfg && cfg.src) cur.vids.push(cfg.type === "video" ? { t: "vid", s: cfg.src, p: th ? th.getAttribute("src") : "" } : { t: "ifr", s: cfg.src, p: "" });
          else if (th && /_thumbnail\.(jpe?g|png|webp)/i.test(th.getAttribute("src") || "")) cur.vids.push({ t: "vid", s: th.getAttribute("src").replace(/_thumbnail\.(jpe?g|png|webp)/i, ".mp4"), p: th.getAttribute("src") });
        }
        [].forEach.call(e.querySelectorAll("video"), function (v) { var s = v.getAttribute("src") || v.getAttribute("data-src") || v.getAttribute("data-pmx-src") || (v.querySelector("source") && v.querySelector("source").getAttribute("src"));
          if (s) v.setAttribute("data-pmx-src", s);
          if (s) cur.vids.push({ t: "vid", s: s, p: v.getAttribute("poster") || "" });
          v.pause(); v.removeAttribute("autoplay"); v.preload = "none"; v.removeAttribute("src"); try { v.load(); } catch (x) {} });   /* hidden original: stop it downloading */
        [].forEach.call(e.querySelectorAll("iframe"), function (f) { var s = f.getAttribute("src") || f.getAttribute("data-src"); if (s) cur.vids.push({ t: "ifr", s: s, p: "" }); });
      }
      else if (k === "embed") { var f = e.querySelector("iframe"); if (f) { var s2 = f.getAttribute("src") || f.getAttribute("data-src") || "";
          if (VIDHOST.test(s2)) cur.vids.push({ t: "ifr", s: s2, p: "" }); else if (!cur.embed) cur.embed = { s: s2, t: f.getAttribute("title") || "" }; } }
      else if (k === "links") { [].forEach.call(e.querySelectorAll("a"), function (a) { cur.links.push(a.getAttribute("href")); }); }
    });
    raw = raw.filter(function (it) { return it.title || it.paras.length || it.imgs.length || it.vids.length || it.embed; });

    /* items: one or more parts each (parts > 1 only for merged cards) */
    var items = [], used = {};
    raw.forEach(function (r, i) {
      if (used[i]) return;
      var g = null; MERGE.forEach(function (m) { if (!g && m.titles.some(function (t) { return norm(t) === norm(r.title); })) g = m; });
      var parts = [r];
      if (g) { parts = []; g.titles.forEach(function (t) { raw.forEach(function (q, j) { if (!used[j] && norm(q.title) === norm(t)) { used[j] = 1; parts.push(q); } }); }); if (!parts.length) parts = [r]; }
      used[i] = 1; items.push({ parts: parts, merge: parts.length > 1 ? g : null });
    });
    items.forEach(function (it) {
      var P = it.parts;
      it.title = it.merge ? it.merge.en : P[0].title;
      it.paras = [].concat.apply([], P.map(function (p) { return p.paras; }));
      it.imgs = [].concat.apply([], P.map(function (p) { return p.imgs; }));
      it.vids = [].concat.apply([], P.map(function (p) { return p.vids; }));
      it.links = [].concat.apply([], P.map(function (p) { return p.links; }));
      it.embed = null; P.forEach(function (p) { if (!it.embed && p.embed) it.embed = p.embed; });
      it.media = []; P.forEach(function (p) { p.media = p.vids.concat(p.imgs); it.media = it.media.concat(p.media); });
      var all = P.map(function (p) { return p.title; }).join(" ") + " " + it.paras.join(" ");
      it.kw = KW.filter(function (k) { return k[1].test(all); }).slice(0, 3).map(function (k) { return k[0]; });
      it.cat = { int: !!it.embed }; for (var c in CAT) it.cat[c] = CAT[c].test(all);
      var p0 = it.paras[0] || "", m = p0.match(/^.{20,}?[.!?](\s|$)/); it.lead = (m ? m[0] : p0).trim(); if (it.lead.length > 190) it.lead = it.lead.slice(0, 185).replace(/\s+\S*$/, "") + "…";
      if (it.merge && !it.lead) it.lead = P.map(function (p) { return p.title; }).join(" · ");
    });
    return { head: head, items: items, hidden: hidden };
  }

  function cover(it, box) {
    var v0 = it.vids.filter(function (v) { return v.p; })[0];
    var src = it.imgs.length ? it.imgs[0].s : v0 ? v0.p : it.embed ? it.embed.s.replace(/\.html(\?.*)?$/, "-poster.jpg") : null;
    function gen() { box.textContent = ""; el("div", "gen", it.title.split(/[:—-]/)[0], box); }
    if (!src) return gen();
    var im = el("img", null, null, box); im.loading = "lazy"; im.alt = ""; im.src = src; im.onerror = gen;
  }

  function card(it, i, featured, open) {
    var c = el("button", "cd"); c.type = "button"; c.setAttribute("aria-haspopup", "dialog");
    var cv = el("div", "cv", null, c); cover(it, cv);
    var nv = it.vids.length, ni = it.imgs.length - (it.imgs.length ? 1 : 0);
    if (ni > 0 || nv > 0) { var bd = el("span", "bd", null, cv); bd.dataset.ni = ni; bd.dataset.nv = nv; }
    var fv = it.vids.filter(function (v) { return v.t === "vid"; })[0];
    if (fv) {   /* muted preview while the pointer is over the card */
      var v = null;
      c.addEventListener("mouseenter", function () { if (!v) { v = el("video", null, null, cv); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none"; v.src = fv.s; } v.style.display = ""; v.play().catch(function () {}); });
      c.addEventListener("mouseleave", function () { if (v) { v.pause(); v.style.display = "none"; } });
    }
    var tx = el("div", "tx", null, c); el("b", "tt", it.title, tx); if (it.lead) el("p", null, it.lead, tx);
    if (it.kw.length) { var kw = el("div", "kw", null, tx); it.kw.forEach(function (k) { el("span", null, k, kw); }); }
    if (featured) el("span", "go", null, tx).dataset.g = "model";
    c.onclick = function () { open(i); };
    return c;
  }

  /* full-screen viewer for photos and videos; sits above the project panel, closing it returns to the same panel */
  var LB = null;
  function viewer(list, start, caption) {
    var l = L(), k = start;
    if (LB) LB.remove();
    LB = el("div", null, null, document.body); LB.id = "pmx-lb"; LB.setAttribute("role", "dialog"); LB.setAttribute("aria-modal", "true");
    var stg = el("div", "st", null, LB), cn = el("div", "cn", null, LB);
    var pv = el("button", "pv", "←", LB), nx = el("button", "nx", "→", LB), cl = el("button", "cl", "✕", LB);
    pv.type = nx.type = cl.type = "button"; pv.title = pv.ariaLabel = l.prev; nx.title = nx.ariaLabel = l.next; cl.title = cl.ariaLabel = l.close;
    if (list.length < 2) { pv.style.display = nx.style.display = "none"; }
    function show() {
      stg.textContent = ""; var m = list[k];
      if (m.t === "img") { var im = el("img", null, null, stg); im.alt = ""; im.src = m.f || m.s; }
      else if (m.t === "vid") { var vd = el("video", null, null, stg); vd.controls = true; vd.autoplay = true; vd.loop = true; vd.playsInline = true; vd.muted = true; if (m.p) vd.poster = m.p; vd.src = m.s; }
      else { var f = el("iframe", null, null, stg); f.allow = "autoplay; fullscreen; picture-in-picture"; f.allowFullscreen = true; f.src = m.s; }
      cn.textContent = (list.length > 1 ? (k + 1) + " / " + list.length + "  ·  " : "") + caption;
    }
    function go(d) { k = (k + d + list.length) % list.length; show(); }
    pv.onclick = function (e) { e.stopPropagation(); go(-1); }; nx.onclick = function (e) { e.stopPropagation(); go(1); };
    cl.onclick = function (e) { e.stopPropagation(); closeLB(); };
    stg.onclick = function (e) { if (e.target === stg) closeLB(); };
    var x0 = null;
    LB.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    LB.addEventListener("touchend", function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50 && list.length > 1) go(dx < 0 ? 1 : -1); });
    LB.go = go; show();
    var pm = document.getElementById("pmx-pfm"); if (pm) [].forEach.call(pm.querySelectorAll("video"), function (v) { v.pause(); });
    requestAnimationFrame(function () { if (LB) LB.classList.add("in"); }); cl.focus();
  }
  function closeLB() { if (!LB) return; var b = LB; LB = null; b.classList.remove("in"); [].forEach.call(b.querySelectorAll("video"), function (v) { v.pause(); });
    setTimeout(function () { b.remove(); }, 200);
    var pm = document.getElementById("pmx-pfm"); if (pm) { var v = pm.querySelector(".vw video"); if (v) v.play().catch(function () {}); } }

  function build() {
    if (document.getElementById("pmx-pf")) return;
    var hs = document.querySelectorAll("h1,h2"), sec = null;
    for (var i = 0; i !== hs.length; i++) if (/^portfolio$/i.test(hs[i].textContent.trim())) {   /* the Portfolio section: the one with this heading and dividers */
      var s = hs[i].closest("section"); if (s && s.querySelector(".divider-component")) { sec = s; break; } }
    if (!sec) return;
    var D = collect(sec); if (D.items.length < 2) return;
    D.hidden.forEach(function (e) { e.style.display = "none"; });
    var root = el("div"); root.id = "pmx-pf"; D.head.parentNode.insertBefore(root, D.head.nextSibling);
    var fl = el("div", "fl", null, root), ft = el("div", "ft", null, root), gr = el("div", "gr", null, root), cards = [];
    ["all", "rob", "sim", "des", "int"].forEach(function (k) {
      if (k !== "all" && !D.items.some(function (it) { return it.cat[k]; })) return;
      var b = el("button", k === "all" ? "on" : "", null, fl); b.type = "button"; b.dataset.k = k;
      b.onclick = function () { [].forEach.call(fl.children, function (x) { x.classList.toggle("on", x === b); }); cards.forEach(function (c, j) { c.classList.toggle("hide", k !== "all" && !D.items[j].cat[k]); }); };
    });
    D.items.forEach(function (it, j) { var f = !!it.embed; cards.push(card(it, j, f, open)); (f ? ft : gr).appendChild(cards[j]); });
    if (!ft.children.length) ft.remove();

    var M = null, cur = -1, last = null;
    function title(it) { return it.merge ? (isBG() ? it.merge.bg : it.merge.en) : it.title; }
    function visible() { return D.items.map(function (_, j) { return j; }).filter(function (j) { return !cards[j].classList.contains("hide"); }); }
    function open(j) {
      cur = j; var it = D.items[j], l = L();
      if (!M) {
        last = document.activeElement; M = el("div", null, null, document.body); M.id = "pmx-pfm"; M.setAttribute("role", "dialog"); M.setAttribute("aria-modal", "true");
        M.onclick = function (e) { if (e.target === M) close(); };
        document.documentElement.style.overflow = "hidden"; requestAnimationFrame(function () { M.classList.add("in"); });
      }
      M.textContent = "";
      var pn = el("div", "pn", null, M), hd = el("div", "hd", null, pn); el("h3", null, title(it), hd);
      var nav = el("div", "nav", null, hd), v = visible(), k = v.indexOf(j);
      [["←", l.prev, -1], ["→", l.next, 1], ["✕", l.close, 0]].forEach(function (x) { var b = el("button", null, x[0], nav); b.type = "button"; b.title = b.ariaLabel = x[1];
        b.onclick = function () { if (!x[2]) return close(); open(v[(k + x[2] + v.length) % v.length]); }; });
      var ct = el("div", "ct", null, pn), first = true;
      function zoom(m) { viewer(it.media, Math.max(0, it.media.indexOf(m)), title(it)); }
      function videos(p) { p.vids.forEach(function (m) {
          var w = el("div", "vw", null, ct);
          if (m.t === "vid") { var vd = el("video", null, null, w); vd.controls = true; vd.muted = true; vd.loop = true; vd.playsInline = true; vd.preload = first ? "auto" : "metadata"; if (first) vd.autoplay = true; if (m.p) vd.poster = m.p; vd.src = m.s; first = false; }
          else { var f = el("iframe", null, null, w); f.allow = "autoplay; fullscreen; picture-in-picture"; f.allowFullscreen = true; f.src = m.s; }
          var b = el("button", "xp", "⤢", w); b.type = "button"; b.title = b.ariaLabel = l.big; b.onclick = function () { zoom(m); }; }); }
      function gallery(p) { if (!p.imgs.length) return; var gl = el("div", "gl" + (p.imgs.length === 1 ? " one" : ""), null, ct);
        p.imgs.forEach(function (m) { var im = el("img", null, null, gl); im.loading = "lazy"; im.alt = ""; im.src = p.imgs.length === 1 ? m.f : m.s; im.onclick = function () { zoom(m); }; }); }
      function text(p) { if (p.paras.length) { var ab = el("div", "ab", null, ct); p.paras.forEach(function (x) { el("p", null, x, ab); }); } }
      function extra() { if (it.kw.length) { var kw = el("div", "kw", null, ct); it.kw.forEach(function (x) { el("span", null, x, kw); }); }
        if (it.links.length) { var lw = el("div", null, null, ct); lw.style.margin = "14px 0 18px"; it.links.forEach(function (u) { var a = el("a", "lk", l.full + " ↗", lw); a.href = u; a.target = "_blank"; a.rel = "noopener"; }); } }
      /* every card: title (header), video, description, images and figures, keywords and links, then the interactive demo */
      it.parts.forEach(function (p) { if (it.parts.length > 1) el("h4", null, p.title, ct); videos(p); text(p); gallery(p); }); extra();
      if (it.embed) {
        var dh = el("h4", "demo", L().demo, ct);
        var f = el("iframe", null, null, ct); f.setAttribute("data-smx", ""); f.title = it.embed.t; f.allow = "fullscreen"; f.style.height = "820px"; f.src = it.embed.s;
      }
      M.scrollTop = 0; nav.lastChild.focus();
    }
    function close() { if (!M) return; closeLB(); var m = M; M = null; m.classList.remove("in"); document.documentElement.style.overflow = ""; setTimeout(function () { m.remove(); }, 250); if (last && last.focus) last.focus(); }
    document.addEventListener("keydown", function (e) {
      if (LB) { if (e.key === "Escape") closeLB(); else if (e.key === "ArrowRight") LB.go(1); else if (e.key === "ArrowLeft") LB.go(-1); else return; e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (!M) return; if (e.key === "Escape") close();
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { var v = visible(), k = v.indexOf(cur); open(v[(k + (e.key === "ArrowRight" ? 1 : -1) + v.length) % v.length]); } }, true);
    function label() { var l = L(); [].forEach.call(fl.children, function (b) { b.textContent = l[b.dataset.k]; });
      [].forEach.call(root.querySelectorAll(".bd"), function (b) { var ni = +b.dataset.ni, nv = +b.dataset.nv, t = [];
        if (ni) t.push("+" + ni + " " + (ni === 1 ? l.ph1 : l.ph)); if (nv) t.push("▶ " + nv + " " + (nv === 1 ? l.vd1 : l.vd)); b.textContent = t.join("  ·  "); });
      [].forEach.call(root.querySelectorAll(".go"), function (b) { b.textContent = l.model + " →"; });
      D.items.forEach(function (it, j) { if (it.merge) cards[j].querySelector(".tt").textContent = title(it); }); }
    label(); new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  /* the panel's interactive models follow the site's light / dark mode and set their own height (same as the model embeds) */
  (function () { if (window.__pmxFrames) return; window.__pmxFrames = 1; var H = document.documentElement;
    function send(w) { try { w.postMessage({ pmx: "theme", dark: H.classList.contains("pmx-dark") }, "*"); } catch (x) {} }
    function frames() { return document.querySelectorAll("iframe[data-smx]"); }
    window.addEventListener("message", function (e) { var d = e.data; if (!d || !d.smx) return; var f = frames();
      for (var i = 0; f.length > i; i++) if (f[i].contentWindow === e.source) { if (d.smx === "height" && typeof d.h === "number") f[i].style.height = Math.min(Math.max(d.h, 300), 20000) + "px"; send(e.source); } });
    new MutationObserver(function () { var f = frames(); for (var i = 0; f.length > i; i++) if (f[i].contentWindow) send(f[i].contentWindow); }).observe(H, { attributes: true, attributeFilter: ["class"] }); })();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
