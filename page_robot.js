(async function () {
  "use strict";
  const fail = e => { document.getElementById("app").innerHTML = `<div class="wrap"><div class="err">Could not load the model files (${SRPlot.esc(e.message)}). ${location.protocol === "file:" ? "Open the page from its web address, or run <code>python3 -m http.server</code> in this folder and open http://localhost:8000." : "Check that all files were uploaded next to this page."}</div></div>`; };
  const get = async (u, bin) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ": HTTP " + r.status); return bin ? r.arrayBuffer() : r.json(); };
  let D; try { D = await get("robot-data.json"); } catch (e) { return fail(e); }
  let partsP = null;   // CAD parts (decimated triangle lists, float32, mm), loaded once
  const parts = () => partsP || (partsP = Promise.all(Object.entries(D.parts_files).map(async ([n, f]) => [n, new Float32Array(await get(f, true))])).then(Object.fromEntries)).catch(e => { fail(e); throw e; });
  const TXT = {
    robot3d: ["3D model", "Move the joints and the payload. Joint pivots are estimated from the CAD parts, so the motion is a visual guide, not a simulation."],
    workspace: ["Working area", "Reachable area in the arm's vertical plane, coloured by shoulder (J2) torque and by manipulability. Change the link lengths and payload; the orange ring follows the 3D model's pose."],
    torque: ["Motor loading", "Holding torque with the arm straight, versus its angle from vertical. Default masses are an estimate from vendor data and assumptions, not measured values."],
    trajectory: ["Trajectory", "Smooth fifth-order move between two poses (zero speed and acceleration at both ends). Press “Play” in the 3D model to run it on the robot."],
  };
  const explore = Robot.EXPLORE.map(e => ({ ...e, title: TXT[e.id][0], description: TXT[e.id][1] }));
  const r3 = explore.find(e => e.id === "robot3d"), r3Fn = r3.fn;
  r3.fn = p => { const r = r3Fn(p); r.views[0].title = "CAD model — drag to rotate"; r.views[0].frame = { center: [-160, 360, 0], radius: 610 }; return r; };
  const tj = explore.find(e => e.id === "trajectory"), tjFn = tj.fn;
  tj.fn = p => { const r = tjFn(p); r.views.forEach(v => { if (v.type === "plot") v.wide = true; }); return r; };
  const ws = explore.find(e => e.id === "workspace"), wsFn = ws.fn;
  ws.fn = p => { const r = wsFn(p); r.views.forEach((v, i) => { if (v.type === "heatmap") { v.markerLabel = "orange ring = current pose of the 3D model"; v.title = i === 2 ? `Working area coloured by J2 torque (${p.payload.toFixed(2)} kg payload)` : "Working area coloured by manipulability (wrist centre)"; } }); return r; };
  let reg = null, playing = null;
  const mark = () => {
    if (!reg || !reg.workspace || !reg.robot3d) return;
    const w = reg.workspace.P, q = reg.robot3d.P, a2 = w.a2 / 1000, a3 = w.a3 / 1000, d6 = w.d6 / 1000;
    const [, , xw, zw] = Robot.planarPoints(q.j2, q.j3, a2, a3), s = Math.sin((q.j2 + q.j3) * Math.PI / 180), c = Math.cos((q.j2 + q.j3) * Math.PI / 180);
    const hm = reg.workspace.root.querySelectorAll(".xv-heatmap");
    if (hm[0] && hm[0]._mark) hm[0]._mark(xw + d6 * s, zw + d6 * c);
    if (hm[1] && hm[1]._mark) hm[1]._mark(xw, zw);
  };
  SMX.mount({
    id: "robot", explore, parts,
    title: "Open-source robot arm — interactive model",
    subtitle: "Six-joint arm for robot-learning data collection and teaching. Move the sliders: the 3D model, values and plots update live in your browser.",
    footer: "Robot design, CAD and paper: Pancho Dachkinov. Everything is computed in your browser.",
    extras: {
      robot3d(api, r) {
        api.after.push(mark);
        const box = document.createElement("div"); box.className = "xbtns";
        box.innerHTML = `<button class="btn primary" data-play>▶ Play</button>`;
        api.form.appendChild(box);
        const b = box.querySelector("[data-play]");
        b.addEventListener("click", () => {
          if (playing) { cancelAnimationFrame(playing); playing = null; b.textContent = "▶ Play"; return; }
          const tp = r.trajectory ? r.trajectory.P : { T: 3, d1: 90, d2: 90, d3: -90 };
          const q0 = [0, -60, 30, 0, 0, 0], q1 = q0.map((q, i) => q + [tp.d1, tp.d2, tp.d3, 45, 90, 90][i]), T = tp.T, t0 = performance.now();
          b.textContent = "■ Stop";
          const step = now => {
            const t = Math.min((now - t0) / 1000, T), s = t / T, P = 10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5, q = q0.map((a, i) => a + (q1[i] - a) * P);
            api.set({ j1: q[0], j2: q[1], j3: q[2], j4: q[3], j5: q[4], j6: q[5] });
            if (t < T) playing = requestAnimationFrame(step); else { playing = null; b.textContent = "▶ Play again"; }
          };
          playing = requestAnimationFrame(step);
        });
      },
      workspace(api) { api.after.push(mark); },
    },
    ready(r) { reg = r; mark(); },
  });
})();
