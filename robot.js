/* Eu-Bot arm — JavaScript port of ScienceMorphiX's robot_model.py and the explorer functions of verify.py (MIT).
   This is ScienceMorphiX's own re-implementation of the paper's published equations (Table 1, pp. 2–5); it is NOT the author's code,
   and the author's code and MuJoCo model are not published. */
(function () {
  "use strict";
  const G = 9.81, D2R = Math.PI / 180;
  const DH = [["1 (Base)", 170.0, 0.0, 90.0, 0.93], ["2 (Shoulder)", 0.0, 290.0, 0.0, 0.95], ["3 (Elbow)", 0.0, 290.0, 90.0, 0.30],
    ["4 (Wrist 1)", 40.0, 0.0, -90.0, 0.12], ["5 (Wrist 2)", 0.0, 0.0, 90.0, 0.10], ["6 (TCP)", 74.0, 0.0, 0.0, 0.28]];
  const THETA2_OFFSET = -90.0, ALPHA1_USED = -90.0;
  const MASS_ESTIMATE = {
    tube2: [[0.040, 0.059, 0.075], "L2/2", "Al tube 20 mm OD, 250 mm, wall 1.0–2.0 mm (assumed), ρ = 2700 kg/m³"],
    motor3: [[0.66, 0.72, 0.82], "L2", "Elbow NEMA 17 + 50:1 planetary gearbox (17HS15-1584S-MG50): listed gross 0.67 kg, net assumed 0.60–0.67 kg; + printed elbow housing 0.06–0.15 kg (assumed)"],
    tube3: [[0.040, 0.059, 0.075], "L2 + L3/2", "Al tube 20 mm OD, 250 mm, wall 1.0–2.0 mm (assumed)"],
    wrist: [[0.15, 0.18, 0.21], "L2 + L3", "2 × Feetech STS3215 (55 g each) + printed wrist brackets 0.04–0.10 kg (assumed)"],
    gripper: [[0.215, 0.265, 0.315], "L2 + L3 + 0.04 m", "STS3215 (55 g) + NEMA 14 pancake 14HR07-1004VRN (80 g) + printed gripper, camera, magnets 0.08–0.18 kg (assumed)"],
  };
  const EST_L = { L2: 0.29, L3: 0.29, L4: 0.04, L5: 0.034 };
  const estimatedMasses = (lvl = 1) => Object.fromEntries(Object.entries(MASS_ESTIMATE).map(([k, v]) => [k, v[0][lvl]]));

  // 4x4 row-major helpers
  const mm = (A, B) => { const C = []; for (let i = 0; i < 4; i++) { C.push([0, 0, 0, 0]); for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) C[i][j] += A[i][k] * B[k][j]; } return C; };
  const I4 = () => [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  function dhMatrix(th, d, a, al) {
    const ct = Math.cos(th), st = Math.sin(th), ca = Math.cos(al), sa = Math.sin(al);
    return [[ct, -st * ca, st * sa, a * ct], [st, ct * ca, -ct * sa, a * st], [0, sa, ca, d], [0, 0, 0, 1]];
  }
  function fk(thetaDeg, a2 = 290, a3 = 290, d6 = 74) {
    const rows = DH.map(r => r.slice()); rows[1][2] = a2; rows[2][2] = a3; rows[5][1] = d6; rows[0][3] = ALPHA1_USED;
    let T = I4(); const frames = [T];
    rows.forEach((r, i) => { T = mm(T, dhMatrix((thetaDeg[i] + (i === 1 ? THETA2_OFFSET : 0)) * D2R, r[1], r[2], r[3] * D2R)); frames.push(T); });
    return frames;
  }
  const planarManipulability = (th3, a2 = 0.29, a3 = 0.29) => a2 * a3 * Math.abs(Math.sin(th3 * D2R));
  function planarPoints(th2, th3, a2 = 0.29, a3 = 0.29, d1 = 0.17) {
    const t2 = th2 * D2R, t3 = th3 * D2R, xe = a2 * Math.sin(t2), ze = d1 + a2 * Math.cos(t2);
    return [xe, ze, xe + a3 * Math.sin(t2 + t3), ze + a3 * Math.cos(t2 + t3)];
  }
  function staticTorques(th2, th3, m, L) {
    const t2 = th2 * D2R, t3 = th3 * D2R, s2 = Math.sin(t2), s23 = Math.sin(t2 + t3);
    const lev3 = { tube3: L.L3 / 2 * s23, wrist: L.L3 * s23, gripper: (L.L3 + L.L4) * s23, load: (L.L3 + L.L4 + L.L5) * s23 };
    let tau3 = 0, tau2 = m.tube2 * L.L2 / 2 * s2 + m.motor3 * L.L2 * s2;
    for (const k in lev3) { tau3 += m[k] * lev3[k]; tau2 += m[k] * (L.L2 * s2 + lev3[k]); }
    return [G * tau2, G * tau3];
  }
  function quintic(q0, q1, T, n = 121) {
    const t = [], pos = [], vel = [], acc = [];
    for (let i = 0; i < n; i++) {
      const ti = T * i / (n - 1), s = ti / T; t.push(ti);
      const P = 10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5, V = (30 * s ** 2 - 60 * s ** 3 + 30 * s ** 4) / T, A = (60 * s - 180 * s ** 2 + 120 * s ** 3) / T ** 2;
      pos.push(q0.map((q, k) => q + (q1[k] - q) * P)); vel.push(q0.map((q, k) => (q1[k] - q) * V)); acc.push(q0.map((q, k) => (q1[k] - q) * A));
    }
    return { t, pos, vel, acc };
  }
  // CAD part placement (pivots estimated from the parts' joint hubs; visual aid, not a simulation)
  const PARTS = ["base", "shoulder", "upperarm", "forearm", "wristpitch", "wristroll", "endeffector"];
  const PIVOT = { 1: [[0, 0, 0], [0, 1, 0]], 2: [[0, 205, 0], [0, 0, 1]], 3: [[-290, 204, 0], [0, 0, 1]], 4: [[-580, 204, 0], [0, 0, 1]], 5: [[0, 204, 0], [1, 0, 0]], 6: [[-654, 204, 0], [0, 1, 0]] };
  const PART_JOINT = { base: 0, shoulder: 1, upperarm: 2, forearm: 3, wristpitch: 4, wristroll: 5, endeffector: 6 };
  function about(p, ax, ang) {
    const [x, y, z] = ax, c = Math.cos(ang), s = Math.sin(ang), C = 1 - c;
    const R = [[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]];
    const T = I4(); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) T[i][j] = R[i][j]; T[i][3] = p[i] - (R[i][0] * p[0] + R[i][1] * p[1] + R[i][2] * p[2]); }
    return T;
  }
  function partTransforms(thetaDeg) {
    const chain = [I4()];
    for (let j = 1; j <= 6; j++) { const [piv, ax] = PIVOT[j]; chain.push(mm(chain[j - 1], about(piv, ax, thetaDeg[j - 1] * D2R * ([2, 3, 4].includes(j) ? -1 : 1)))); }
    return PARTS.map(p => { const T = chain[PART_JOINT[p]], o = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) o.push(T[i][j]); return o; });   // column-major
  }
  const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  const r4 = v => Math.round(v * 1e4) / 1e4;

  const COL = { base: [0.35, 0.37, 0.42], shoulder: [0.85, 0.47, 0.16], upperarm: [0.62, 0.66, 0.72], forearm: [0.70, 0.73, 0.78], wristpitch: [0.25, 0.27, 0.31], wristroll: [0.30, 0.32, 0.36], endeffector: [0.88, 0.90, 0.93] };
  const DEF_M = estimatedMasses(1), DEF_L = { ...EST_L };
  const viewerAngles = p => [p.j1, 90 - p.j2, -p.j3, -p.j4, p.j5, p.j6];

  function robot(p) {
    const tr = partTransforms(viewerAngles(p)), m = { ...DEF_M, load: p.payload };
    const [t2, t3] = staticTorques(p.j2, p.j3, m, DEF_L), [, , xt, zt] = planarPoints(p.j2, p.j3), w = planarManipulability(p.j3), lim = 15;
    return { views: [
      { type: "robot3d", title: "Eu-Bot — the author's CAD parts, moved joint by joint", up: [0, 1, 0], yaw: 1.35, pitch: 0.28, parts: PARTS.map(n => ({ name: n, color: COL[n] })), transforms: tr,
        frame: { center: [-280, 230, 0], radius: 360 },
        legend: [{ label: "3D-printed shoulder housing", color: COL.shoulder }, { label: "aluminium tubes", color: COL.upperarm }, { label: "wrist servos", color: COL.wristpitch }, { label: "gripper", color: COL.endeffector }] },
      { type: "metrics", items: [
        { label: "Shoulder torque J2", value: t2, unit: "N m", status: Math.abs(t2) < lim ? "ok" : "bad", note: `limit ${lim} N m · SF ${(lim / Math.max(Math.abs(t2), 1e-9)).toFixed(2)}` },
        { label: "Elbow torque J3", value: t3, unit: "N m", status: Math.abs(t3) < lim ? "ok" : "bad" },
        { label: "Wrist centre (x, z)", value: `${xt.toFixed(3)}, ${zt.toFixed(3)}`, unit: "m" },
        { label: "Wrist centre from shoulder", value: Math.hypot(xt, zt - 0.17), unit: "m", note: "max a2 + a3 = 0.58 m" },
        { label: "Manipulability w", value: w, unit: "m²", status: w > 0.04 ? "ok" : "warn", note: "0 = singular" }] },
      { type: "note", text: "Angles in the paper's convention: J2 from vertical (0° = up, 90° = horizontal), J3 relative to the upper arm. Torques use ScienceMorphiX's independent mass estimate (claim C2) — edit the masses under “Motor loading”. The parts are the author's CAD files, lightly decimated; joint pivots were located from the parts' hubs, so the motion is a visual aid, not a simulation." },
    ] };
  }
  function workspace(p) {
    const a2 = p.a2 / 1000, a3 = p.a3 / 1000, d6 = p.d6 / 1000, m = { ...DEF_M, load: p.payload };
    const L = { ...DEF_L, L2: a2, L3: a3, L5: Math.max(d6 - DEF_L.L4, 0) };
    const th2 = linspace(-135, 135, 181), th3 = linspace(-150, 150, 201), reach = a2 + a3 + d6, nb = 60;
    const gx = linspace(-reach, reach, nb), gz = linspace(0.17 - reach, 0.17 + reach, nb);
    const Zt = Array.from({ length: nb }, () => new Array(nb).fill(null)), Zw = Array.from({ length: nb }, () => new Array(nb).fill(null));
    const put = (Z, x, z, v) => {   // numpy round = half to even
      const rnd = q => { const f = Math.floor(q), d = q - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : (f % 2 === 0 ? f : f + 1); };
      const ix = Math.min(nb - 1, Math.max(0, rnd((x + reach) / (2 * reach) * (nb - 1)))), iz = Math.min(nb - 1, Math.max(0, rnd((z - (0.17 - reach)) / (2 * reach) * (nb - 1))));
      if (Z[iz][ix] === null || v > Z[iz][ix]) Z[iz][ix] = v;
    };
    let tmax = 0;
    for (const b of th3) for (const a of th2) {
      const [, , xw, zw] = planarPoints(a, b, a2, a3), s = Math.sin((a + b) * D2R), c = Math.cos((a + b) * D2R);
      const tau2 = Math.abs(staticTorques(a, b, m, L)[0]); tmax = Math.max(tmax, tau2);
      put(Zt, xw + d6 * s, zw + d6 * c, tau2); put(Zw, xw, zw, planarManipulability(b, a2, a3));
    }
    const rz = Z => Z.map(r => r.map(q => q === null ? null : r4(q)));
    const rows = DH.map((r, i) => [r[0], "θ" + (i + 1), i === 5 ? p.d6 : r[1], i === 1 ? p.a2 : i === 2 ? p.a3 : r[2], (r[3] >= 0 ? "+" : "−") + Math.abs(r[3]).toFixed(0) + "°", r[4]]);
    return { views: [
      { type: "table", title: "Denavit–Hartenberg parameters (Table 1; your edits in the sliders)", columns: ["Joint", "θ", "d [mm]", "a [mm]", "α", "mass [kg]"], rows, caption: "Read in the standard (distal) convention as printed. Lengths a2, a3 and d6 follow the sliders." },
      { type: "equations", title: "Equations used", items: [
        { label: "Forward kinematics (1)", expr: "T₆⁰ = T₁⁰(θ₁) T₂¹(θ₂) … T₆⁵(θ₆)" }, { label: "Wrist centre (2)", expr: "W_c = P_ee − d₆ R_target [0 0 1]ᵀ" },
        { label: "Elbow (4)–(5)", expr: "cos θ₃ = (D² − a₂² − a₃²) / (2 a₂ a₃),  θ₃ = atan2(±√(1 − cos²θ₃), cos θ₃)" },
        { label: "Shoulder (6)", expr: "θ₂ = atan2(s, r) − atan2(a₃ sin θ₃, a₂ + a₃ cos θ₃)" },
        { label: "Manipulability (9)", expr: "w = √det(J Jᵀ)  → planar J₂–J₃:  w = a₂ a₃ |sin θ₃|" }, { label: "Static torque (p. 4)", expr: "τ₂ = g Σ mᵢ · (horizontal lever arm of mass i from J₂)" }] },
      { type: "heatmap", title: `Workspace (X–Z) coloured by worst-case J2 torque, ${p.payload.toFixed(2)} kg payload`, x: gx.map(v => Math.round(v * 1e3) / 1e3), y: gz.map(v => Math.round(v * 1e3) / 1e3), z: rz(Zt), xlabel: "x [m]", ylabel: "z [m]", unit: "N m" },
      { type: "heatmap", title: "Manipulability w over the wrist-centre workspace", x: gx.map(v => Math.round(v * 1e3) / 1e3), y: gz.map(v => Math.round(v * 1e3) / 1e3), z: rz(Zw), xlabel: "x [m]", ylabel: "z [m]", unit: "m²", zmin: 0 },
      { type: "metrics", items: [
        { label: "Max TCP reach", value: reach, unit: "m", note: "a2 + a3 + d6" },
        { label: "Peak J2 torque in workspace", value: tmax, unit: "N m", status: tmax < 15 ? "ok" : "bad", note: `SF ${(15 / tmax).toFixed(2)} vs 15 N m` },
        { label: "Peak manipulability", value: a2 * a3, unit: "m²", note: "at θ3 = ±90°" }] },
    ] };
  }
  function torque(p) {
    const m = { tube2: p.tube2, motor3: p.motor3, tube3: p.tube3, wrist: p.wrist, gripper: p.gripper, load: p.load };
    const L = { ...DEF_L, L4: p.L4 / 1000, L5: p.L5 / 1000, L2: p.L2 / 1000, L3: p.L3 / 1000 };
    const ang = linspace(0, 90, 91), T = ang.map(a => staticTorques(a, 0, m, L)), t2 = T.map(q => q[0]), t3 = T.map(q => q[1]);
    const peak = t2[90], arm = L.L2 + L.L3 + L.L4 + L.L5;
    return { views: [
      { type: "plot", wide: true, title: "Static holding torque, straight arm (like Figure 2)", xlabel: "arm angle from vertical [deg]", ylabel: "N m",
        series: [{ name: "Shoulder J2", x: ang, y: t2.map(r4) }, { name: "Elbow J3", x: ang, y: t3.map(r4) }, { name: "paper: 9.63 N m", x: [0, 90], y: [9.63, 9.63], dash: true }],
        hline: { y: p.rating, label: `motor rating ${p.rating.toFixed(1)} N m` } },
      { type: "metrics", items: [
        { label: "Peak J2 (horizontal)", value: peak, unit: "N m", status: peak < p.rating ? "ok" : "bad" }, { label: "Peak J3 (horizontal)", value: t3[90], unit: "N m" },
        { label: "Safety factor", value: p.rating / Math.max(peak, 1e-9), unit: "", status: p.rating / Math.max(peak, 1e-9) >= 1.5 ? "ok" : "warn" },
        { label: "Max payload at SF 1.5", value: Math.max(0, (p.rating / 1.5 - (peak - p.load * G * arm)) / (G * arm)), unit: "kg" }] },
      { type: "note", text: "Defaults are ScienceMorphiX's independent mass estimate (vendor motor and servo masses, assumed tube walls and printed parts; see claim C2) — an estimate, not the author's measured masses. Set the motor rating to 10 N m to see the continuous limit of the 50:1 gearbox." },
    ] };
  }
  function trajectory(p) {
    const q0 = [0, -60, 30, 0, 0, 0], q1 = q0.map((q, i) => q + [p.d1, p.d2, p.d3, 45, 90, 90][i]);
    const { t, pos, vel, acc } = quintic(q0, q1, p.T), names = ["J1", "J2", "J3", "J4", "J5", "J6"];
    let vmax = 0, amax = 0; vel.forEach(r => r.forEach(v => vmax = Math.max(vmax, Math.abs(v)))); acc.forEach(r => r.forEach(v => amax = Math.max(amax, Math.abs(v))));
    const tt = t.map(v => Math.round(v * 1e3) / 1e3), r2 = v => Math.round(v * 100) / 100;
    return { traj: { t, pos }, views: [
      { type: "plot", title: "Joint angles", xlabel: "t [s]", ylabel: "deg", series: names.map((n, i) => ({ name: n, x: tt, y: pos.map(r => r2(r[i])) })) },
      { type: "plot", title: "Joint velocities", xlabel: "t [s]", ylabel: "deg/s", series: names.map((n, i) => ({ name: n, x: tt, y: vel.map(r => r2(r[i])) })), hline: { y: 50, label: "50 deg/s" } },
      { type: "metrics", items: [{ label: "Peak joint speed", value: vmax, unit: "deg/s", status: vmax <= 50 ? "ok" : "warn", note: "paper keeps < 50 deg/s" }, { label: "Peak acceleration", value: amax, unit: "deg/s²" }] },
    ] };
  }
  const EXPLORE = [
    { id: "robot3d", tab: "3D robot", title: "Explore the robot in 3D", description: "Move each joint and the payload: the author's CAD parts move in 3D, and the holding torques, reach and manipulability update live.", fn: robot,
      inputs: [["j1", "J1 base pan", "deg", -180, 180, 1, 30], ["j2", "J2 shoulder (from vertical)", "deg", -120, 120, 1, 60], ["j3", "J3 elbow", "deg", -150, 150, 1, 40], ["j4", "J4 wrist pitch", "deg", -120, 120, 1, 20],
        ["j5", "J5 wrist roll", "deg", -180, 180, 1, 0], ["j6", "J6 flange", "deg", -180, 180, 1, 0], ["payload", "Payload", "kg", 0, 2, 0.05, 0.5]] },
    { id: "workspace", tab: "Workspace", title: "Kinematics, workspace and manipulability", description: "The DH table and equations from the paper, with the reachable workspace coloured by shoulder torque (Figure 3) and by manipulability (Figure 4). Change the link lengths and payload.", fn: workspace,
      inputs: [["a2", "Upper arm a2", "mm", 150, 400, 5, 290], ["a3", "Forearm a3", "mm", 150, 400, 5, 290], ["d6", "Tool offset d6", "mm", 0, 200, 2, 74], ["payload", "Payload", "kg", 0, 2, 0.05, 0.5]] },
    { id: "torque", tab: "Motor loading", title: "Motor loading: change masses, lengths and payload", description: "The paper's p. 4 point-mass model (Figure 2). Every mass and length is editable, so you can test motor choices and payloads.", fn: torque,
      inputs: [["load", "Payload", "kg", 0, 3, 0.05, 0.5], ["L2", "Upper arm L2", "mm", 150, 450, 5, 290], ["L3", "Forearm L3", "mm", 150, 450, 5, 290], ["L4", "Wrist to gripper centre L4", "mm", 0, 200, 2, 40],
        ["L5", "Gripper centre to load L5", "mm", 0, 200, 2, 34], ["tube2", "Upper-arm tube", "kg", 0, 1.5, 0.01, 0.059], ["motor3", "Elbow motor (at L2)", "kg", 0, 1.5, 0.01, 0.72], ["tube3", "Forearm tube", "kg", 0, 1.5, 0.01, 0.059],
        ["wrist", "Wrist assembly", "kg", 0, 1.5, 0.01, 0.18], ["gripper", "Gripper", "kg", 0, 1.5, 0.01, 0.265], ["rating", "Motor rating", "N m", 2, 40, 0.5, 15]] },
    { id: "trajectory", tab: "Trajectory", title: "Quintic pick-and-place trajectory", description: "Figure 5's method: a fifth-order profile with zero velocity and acceleration at both ends. Change the duration and the joint moves; the paper keeps joint speeds below 50 deg/s.", fn: trajectory,
      inputs: [["T", "Duration T", "s", 0.5, 8, 0.1, 3], ["d1", "J1 move", "deg", -180, 180, 1, 90], ["d2", "J2 move", "deg", -150, 150, 1, 90], ["d3", "J3 move", "deg", -150, 150, 1, -90]] },
  ].map(e => ({ ...e, inputs: e.inputs.map(([key, label, unit, min, max, step, def]) => ({ key, label, unit, min, max, step, default: def })) }));

  // ---------------------------------------------------------------- browser re-computation of the claims (same method as verify.py)
  function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function recompute() {
    const out = {};
    const f = fk([0, 90, 0, 0, 90, 0]), wc = Math.hypot(f[4][0][3], f[4][1][3], f[4][2][3] - 170) / 1000, rnd = mulberry32(1);
    let best = 0; for (let i = 0; i < 4000; i++) { const T = fk(Array.from({ length: 6 }, () => -180 + 360 * rnd()))[6]; best = Math.max(best, Math.hypot(T[0][3], T[1][3], T[2][3] - 170)); }
    out.C1 = { value: `wrist centre ${wc.toFixed(3)} m; TCP ${((290 + 290 + 74) / 1000).toFixed(3)} m along the arm, ${(best / 1000).toFixed(3)} m max over 4000 random poses`, ok: Math.max(Math.abs(wc - 0.58) / 0.58, Math.abs(best / 1000 - 0.654) / 0.654) <= 0.01,
      note: "Random poses use the browser's own seeded generator, not NumPy's, so the last digit of the random-pose maximum can differ from the stored value." };
    const [tl, tc, th] = [0, 1, 2].map(k => staticTorques(90, 0, { ...estimatedMasses(k), load: 0.5 }, EST_L)[0]);
    out.C2 = { value: `estimate ${tc.toFixed(2)} N m (range ${tl.toFixed(2)}–${th.toFixed(2)})`, ok: null, note: "Still an estimate: the paper's point masses are not listed (needs the author's masses)." };
    out.C3 = { value: (15 / 9.63).toFixed(3), ok: Math.abs(Math.round(15 / 9.63 * 100) / 100 - 1.56) < 1e-9 };
    let wmax = 0, kmax = 0; for (let i = 0; i < 3601; i++) { const a = -180 + i * 0.1, w = planarManipulability(a); if (w > wmax + 1e-15) { wmax = w; kmax = a; } }
    out.C4 = { value: `peak w = ${wmax.toFixed(4)} m² at θ3 = ${kmax.toFixed(0)}°; w = ${planarManipulability(0).toFixed(4)} at θ3 = 0°`, ok: wmax > 0.08 };
    out.C5 = { value: "not re-computed in the browser", ok: null, note: "Needs MuJoCo; the page shows ScienceMorphiX's stored MuJoCo 4.0.1 run of 2026-11-29." };
    const q = quintic([0], [90], 3.0, 301), v = q.vel.map(r => r[0]), a = q.acc.map(r => r[0]), vm = Math.max(...v);
    out.C6 = { value: `v(0) = v(T) = 0, a(0) = a(T) = 0, single velocity peak at T/2 (${vm.toFixed(1)} deg/s for Δθ = 90°)`, ok: Math.abs(v[0]) < 1e-12 && Math.abs(v[300]) < 1e-9 && Math.abs(a[0]) < 1e-12 && Math.abs(a[300]) < 1e-9 && v.indexOf(vm) === 150 };
    return out;
  }
  const api = { DH, fk, planarPoints, planarManipulability, staticTorques, quintic, partTransforms, estimatedMasses, viewerAngles, EXPLORE, recompute, MASS_ESTIMATE, PARTS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else window.Robot = api;
})();
