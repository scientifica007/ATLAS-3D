# Engineering notes · AWE-001-C01

## Boundaries

- `line.mjs` is the single source of truth. A 60 Hz accumulator steps a deterministic line without a renderer. Positions use metres, durations use simulated seconds and only inspection deviations use millimetres. The browser drops time beyond 1 s per animation callback and resets its time reference on visibility changes. Simulation time can diverge from wall time under heavy load or background throttling.
- `world.mjs` builds the factory from parametric components. The renderer batches static meshes by material per assembly, pools workpieces and uses environment reflections, directional shadows, procedural floor shading, contact decals and additive indicators. Low quality scales resolution to 68% and disables shadow mapping. The scene is designed primarily for desktop landscape use.
- `app.mjs` handles pick rays, camera controls, HUD, diagnostics, benchmark and JSON export. `icons.mjs` contains vector paths. The browser has no network dependency beyond the local static server.
- `test.mjs` runs with Node's built-in test runner. `browser_test.py` is an optional Playwright check. Neither is required to operate the line.

## Cell model

| Code | Action | Constraints |
|---|---|---|
| R01 | Introduce one board on demand and place it at x = −6 | Feed blocked until last carrier has 1.18 m clearance |
| C01 | Transfer on a zoned belt | Speed 0.4–1.6 m/s. Iterate downstream first, clamp to next stop and preceding carrier |
| M01 | Fit enclosure at x = −1.35 | One workpiece, 2.7 s |
| Q01 | Assess synthetic offset at x = 2.25 | One workpiece, 1.8 s. Compare once with threshold at completion |
| R02 | Pick at x = 6, place in accepted or hold port | 3.6 s nominal arm cycle, release at 68% before the return stroke |

Both manipulators follow a smooth lift, transfer, lower and return sequence. Base yaw, shoulder and elbow are solved analytically for two links (1.76 and 1.61 m). The reject path adds a lateral arc to clear the base. Geometry follows the simulated load phase. Grip is an attachment rule. There is no dynamic rigid-body solver, mass model, torque control, structural validation or exhaustive self-collision check. Walk mode uses conservative rectangular exclusion areas. Free flight and orbital inspection can cross objects. Overhead structures and near walls are selectively hidden. X is a visibility cutaway.

Each workpiece receives a unique sequence number per shift. Trace timestamps follow the exported stage array. The incoming supply and dispatch sinks have unlimited logical capacity. Goods count at release, then withdraw visually through a port. Shelf boxes are scenery. The test signal `((73 × id + 29) mod 211) / 1000` is reproducible and has no empirical calibration. No image classifier or real instrument is involved.

## Accounting and decisions

- Created = live + stored + held. Quality = stored / (stored + held), undefined before first delivery. Rate counts both outcomes in the preceding 60 simulated seconds, without extrapolation.
- Utilisation = seconds actively moving or processing / running seconds. Running time excludes global suspension and emergency stop. A local fault may eventually stop all output while running time still accumulates. Downtime displayed in the HUD covers global stops. The jam timer counts consecutive running seconds when a moving-stage job is blocked by its predecessor. This is a queue indicator, not a diagnosis of a malfunction.
- Emergency trip latches pause. Clearing it leaves the system paused. Fault and isolation are independent local inhibits. Local repair can resume an enabled machine if the global line is live.
- The decision lab clones the same snapshot twice, runs each branch for 7,200 ticks, and samples accepted output every 10 s. The alternative can change speed and tolerance or clear faults. It preserves isolation and global stops. Results are conditional simulations. The experiment never writes back to the live line.
- The benchmark uses animation callback intervals, recording mean callback frequency and the nearest-rank 95th percentile of interval duration. It does not measure GPU-only time or certify real-time operation.

## C03 rendering and camera

- The tour module evaluates eight authored moving viewpoints and the original orbit on a 76 s loop. Camera time advances with visible animation callbacks, separately from the simulated clock and the speed multiplier. P holds only the current pose. Manual shot selection resets local time and retains hold. The camera restores its 48 degree field of view on exit.
- The high preset can add a second scene pass to a 512 × 320 mipmapped target. A mirrored camera projects the floor reflection. The floor is hidden during this pass and shadow maps are reused. This is an approximate surface effect. Shadow updates can trail by a frame, small details blur and visibility changes can be noticeable near cutaways. The other presets skip this pass.
- The live wall refreshes a reused canvas texture on counter and machine status changes. Its five indicators use the order R01, C01, M01, Q01 and R02. Active, idle, paused or isolated, and fault or emergency map to mint, muted blue, amber and red. Decorative board traces and chip graphics share procedural textures across carriers. They do not represent electrical functionality.
- Q01 offsets have a maximum of 0.210 mm. The laboratory warns when the proposed threshold covers this entire range. A wider acceptance rule cannot change the deviations already generated or reclassify earlier results.

## C04 site, sky and transfer

- Coordinates are in metres. Assembly extends from x = −18 to 18 and packing from x = 50 to 80. Both thresholds have a 4 m opening centred on z = 6. The crossing is continuous. The walk mask in site.mjs subtracts equipment and obstacles with 0.32 m clearance. Free flight uses a larger bounding volume with a 36 m ceiling. Waypoints start a new route segment. The interface reports the camera footprint and keeps the original production controls available.
- The skydome uses viewing direction, a seeded noise texture and the light direction. Sparse moving clouds, a solar disc, a procedural star field and a crescent from two angular discs share the same environment. Their positions are artistic. Cloud motion uses simulation time. Geometry and fog provide parallax from palm trees and street furniture to warehouses, residential buildings and three terrain meshes. Facade detail uses local textures, including night windows. Buildings beyond the two halls have no playable interiors.
- A single shadow map follows the free camera. Its resolution and snapped position can produce small changes in penumbra during travel. The original reflection pass is restricted to the first floor and nearby cameras. The lamp glow uses blended sprites and pools. Static geometry is grouped by material and stored cartons use instancing.
- The original line remains the source of truth. Each fourth accepted module makes a carton available at P01. Cumulative accepted = 4 × (stored cartons + active carton) + loose modules. The worker-visible output of line 01 still counts individual accepted modules, including ones now packed. The start time of the last quartet comes from the accepted delivery archive and the line running clock. The earliest new quartet arrives after 14.4 running seconds, allowing one 12 s automated transfer at a time. Rack positions are illustrative and saturate at 32. There is no truck traffic model, finite-capacity blocking, independent packaging failure model or electrical simulation. The bulk of the building stock is scenery.

## C05 editable session markers

The in-memory session assigns increasing marker IDs. Removal moves an entry to a bounded last-in-first-out undo list. Restoration reinserts the original object in ID order. Removed entries share the 100-marker capacity with live entries and are evicted first. No removed note or undo entry is copied into a report. The visible event projection omits marker events whose snapshot is absent and produces contiguous public sequence numbers while preserving the dropped-event offset. Truncated action histories remain ineligible for replay. The verifier checks marker counts, unique IDs and matching event order, shift, tick and elapsed time for 0.6.1, and retains the earlier verification rules for older versions.
