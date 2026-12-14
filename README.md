# Interactive models — Pancho Dachkinov

Live 3D models with sliders and plots, computed in the visitor's browser (no server).

- `robot.html` — open-source six-joint robot arm: 3D CAD model, working area, motor loading, trajectory
- `lbracket.html` — aluminium L-bracket: live 3D finite-element model and a pass / fail / defer screening policy
- `lbracket-gnn.html` — descriptor model vs graph neural network for L-brackets with 0–8 holes (Dachkinov & Tanev, Discover Applied Sciences 2026): choose one of the four bracket families, start from the authors' CAD model or a held-out test design, and compare the authors' fitted descriptor MLP and GNN with a finite-element model solved in the browser
- `panda.html` — Franka Panda taking apart a box (designed in Fusion 360, planned with RoboMorphiX): the recorded MuJoCo run, looping, with play / pause, timeline and step buttons; rotate, zoom and pan with the mouse
- `index.html` — overview page

## Files
| File | What it is |
|---|---|
| `robot.html`, `lbracket.html`, `index.html` | the pages |
| `widget.css`, `widget.js` | look and layout; sliders, live plots, 3D views |
| `portfolio.js`, `panda-poster.jpg` | portfolio cards on studio.pandamorphix.com (loaded by a Hidden embed in Carrd) and the Panda demo's card picture |
| `theme.js` | light / dark mode: follows studio.pandamorphix.com when embedded there; opened directly, follows the computer (or `?theme=dark`) |
| `gl3d.js`, `plots.js` | WebGL 3D viewer and SVG plots |
| `robot.js` | robot kinematics, torques, working area and trajectory (re-implementation of the paper's published equations) |
| `lbfe.js` | plane-stress finite-element solver for the L-bracket |
| `gnn.js` | screening policy and surrogate model for the L-bracket |
| `page_robot.js`, `page_gnn.js` | page texts and settings |
| `robot-data.json`, `lbracket-data.json` | model data; the L-bracket FEA table and saved GNN predictions |
| `robot-part-*.f32` | robot CAD parts (decimated, float32 triangle lists, mm) |
| `lbracket-gnn.html`, `page_lbgnn.js` | descriptor-vs-GNN L-bracket page and its texts |
| `lbgnn.js`, `lbgnn-worker.js` | geometry measures, descriptor features, MLP and GNN inference, point-graph sampling and the plane-stress FE solver with holes (ports of the paper's released code); the worker runs them off the main thread |
| `lbgnn-models.json` | the authors' fitted descriptor MLPs and point GNNs (5 seeds × 2 targets each), float32 |
| `lbgnn-data.json` | 1665 held-out test designs with FEA labels and saved predictions, and the paper's result tables |
| `lbracket-gnn-poster.jpg` | card picture for the portfolio |
| `delaunator.min.js`, `LICENSE-delaunator-ISC.txt` | Delaunator 5.1.0 triangulation (ISC) |
| `panda-run.js` | recorded MuJoCo run of the Panda (meshes and body poses at 20 frames/s) |
| `three.module.js`, `OrbitControls.js` | three.js r160 and its orbit controls (MIT) |
| `THIRD_PARTY_LICENSES.md`, `LICENSE-*.txt` | licences of the robot model and three.js |

Fonts: Work Sans and Anton from Google Fonts (same as studio.pandamorphix.com).

## Notes
- Robot torques use estimated masses (vendor data and assumptions), not measured values. Joint pivots of the 3D model are estimated from the CAD parts.
- Everything in a public repository can be downloaded by anyone, including the CAD parts, the FEA data and the meshes in `panda-run.js` (robot and box).
- The descriptor-vs-GNN page was checked against the paper's data: the MLP and GNN ports reproduce the saved predictions; graphs built in the browser give test MAE 0.0609 mm / 1.856 MPa vs the paper's 0.0606 mm / 1.851 MPa; the browser FE is within −0.9…−0.2% (displacement) and −1.1…+0.3% (p95 stress) of the paper's FEA on 129 test designs.
- The Panda demo is a simulation, not a run on a real robot.
- Opening the HTML files by double-click does not work (browsers block local data files); run `python3 -m http.server` here and open http://localhost:8000.

© Pancho Dachkinov. Licence: not chosen yet (add a LICENSE file in the repository when decided).
