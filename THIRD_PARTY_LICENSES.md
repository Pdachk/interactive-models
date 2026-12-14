# Third-party software and models

| Component | Use | Licence |
|---|---|---|
| MuJoCo (Google DeepMind) | panda.html: the physics run was computed with MuJoCo 4.1; the page only plays it back | Apache-2.0 (`LICENSE-Apache-2.0.txt`) |
| three.js r160 and OrbitControls (`three.module.js`, `OrbitControls.js`) | 3D view | MIT (`LICENSE-three.js-MIT.txt`) |
| Franka Emika Panda and Franka Hand: kinematics and meshes from robosuite 1.5.2 | robot model in `panda-run.js` | MIT (`LICENSE-robosuite-MIT.txt`) |
| Panda link inertial parameters from MuJoCo Menagerie `franka_emika_panda` (from Franka's franka_description) | robot model | Apache-2.0 (`LICENSE-Apache-2.0.txt`) |
| Box, screws, lid, inserts, tools and bins | the cell (panda.html) | Pancho Dachkinov's own design |
| Delaunator 5.1.0 (Mapbox), with robust-predicates (Vladimir Agafonkin, Unlicense) bundled | mesh triangulation (lbracket-gnn.html) | ISC (`LICENSE-delaunator-ISC.txt`) |
| Fitted models, test data, CAD models and code ported in `lbgnn.js` | lbracket-gnn.html | the authors' own (P. Dachkinov, T. Tanev); paper CC BY 4.0, doi:10.1007/s42452-026-10128-8 |

Fonts: Work Sans and Anton from Google Fonts (SIL OFL 1.1).
