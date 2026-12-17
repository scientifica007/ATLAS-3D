# Validation · AWE-001-C01 · v0.3.0

13 December 2026. The results concern this virtual cell only. No physical machine or owner laptop was involved.

| Scope | Result | Evidence |
|---|---|---|
| Line tests, Node 24.24.0 | PASS | [14 of 14](evidence/simulation.txt). Cold start, endpoint, identity, fault/recovery at each of five stations, strict vs loose threshold, pause latch and combined isolation/fault |
| Accounting under disturbance | PASS | Two simulated hours. Deterministic fault/isolation toggles and speed changes. Sampled every 13 ticks for conservation, ordering, spacing, unique active IDs, pool capacity and trace shape. Verified output after restoration |
| Fixed timestep | PASS | Equal serialized state after 180 s partitioned into 15, 30, 60 and 144 callbacks/s. This tests the accumulator independently of the GPU |
| Decision lab | PASS | Source state unchanged, alternative equals actual replay of repair, identical alternatives agree, emergency respected |
| Robot geometry | PARTIALLY VERIFIED | Sampled wrist distances and base clearance at 501 progress values per path. No comprehensive interference, load or dynamics study |
| Firefox 153.0, Linux, virtual display and software GL | PASS | [18 checks](evidence/firefox.txt) |
| Chromium 138.0.7204.0, Linux headless, SwiftShader | PASS | [18 checks](evidence/chromium.txt) |
| Standalone Firefox headless without display | FAIL | WebGL context creation exhausted available drivers. Retested in windowed Firefox on Xvfb successfully |
| Camera and visual review | PARTIALLY VERIFIED | Inspected real overview, walking, station, tracking, day and night views. No exhaustive angle, collision, resolution or accessibility matrix |
| Target HP, Edge, native Ubuntu performance | NOT TESTED | No target hardware or Edge in this run |
| Automatic browser launch from a graphical Ubuntu desktop | NOT TESTED | Automated browser runs used the local server with NO_BROWSER=1 |

Browser checks use a mix of DOM activation, keyboard input, canvas mouse picking, downloads and state assertions. They include local-only subresource URLs, UI pause and emergency lock, station failure and repair, isolation, experiment panel, speed, tracking ID, shift reset, keyboard pause, benchmark export, conservation in the JSON and absence of uncaught page errors. The same test also captures views without pixel-based assertions.

## Timing sample

One 10 s callback sample per browser at 1120 × 680, balanced mode, open settings panel and running overview. These VMs used different software rendering paths. Do not generalize these values to native graphics or rank the browsers by them.

| Rendering path | Mean FPS | Frame interval p95 |
|---|---:|---:|
| Firefox with software GL | 17.5 | 84.9 ms |
| Chromium with SwiftShader | 3.2 | 350 ms |

Software rendering was particularly slow in Chromium. The economy preset disables directional shadow maps and reduces drawing resolution. No target-device FPS claim is made. A 12 s silent MP4 was rendered from the actual WebGL canvas at controlled frame times (216 images at 18 fps). It is an offline illustration of the animation. It does not measure live playback speed.

## Reproduction

Run `node --test test.mjs` from the project root with modern Node. For optional UI checks, start `NO_BROWSER=1 PORT=8765 bash start.sh` and use another terminal with Python Playwright and matching test browsers installed. Run `python3 browser_test.py` or `ENGINE=firefox python3 browser_test.py` with a graphical display. Set BROWSER_PATH for a custom executable and SHOTS for the screenshot directory. Only Python 3 and a WebGL 2 browser are required for ordinary use.

## Issues found and actions

- A carrier initially stopped a few floating-point units short of the unloading condition. The endpoint now accepts a numerical tolerance. A cold-start regression checks first delivery.
- A foreground runway and later a pipe run crossed the opening view. Close walls and overhead structures are selectively hidden. Details may still occlude the camera during manual flight.
- The first station panel could hide the manipulator. Off-axis projection now reserves panel space. Some narrow windows still require scrolling or closing a panel.
- A synthetic key dispatched directly on the window by a capture script exposed a missing event-target guard. Added the guard and reran browser checks with actual keyboard input.
- Station absorption and dispatch are simplified, sensors use synthetic deviations and rack capacity is not simulated. The animated port receives units following a logical hand-off. A production pause freezes operating motion but the shift clock keeps counting.

# AWE-001-C02 · v0.4.0 · 2026-12-13

| Scope | Status | Evidence |
|---|---|---|
| Original line and session logic | PASS | [21 checks](evidence/C02-node.txt), including timing separation, segmentation, retention, repeat exports, lab replay and detection of changed output |
| Firefox 153, windowed on virtual display | PASS | [39 assertions](evidence/C02-firefox.txt) |
| Chromium 138, headless software GL | PASS | [39 assertions](evidence/C02-chromium.txt) |
| Actual movement, marker and route overlay | PARTIALLY VERIFIED | Inspected representative desktop views and segments without exhaustive geometry or visual regression testing |
| Owner hardware and Edge for v0.4.0 | NOT TESTED | Earlier owner feedback concerns v0.3.0 |

Both browser suites downloaded and decoded the legacy shift export and the new experience report. Tested actual fullscreen transitions, emergency/clear/resume, camera selection and movement, quality change, alternative speed, markers and editable notes, repeated exports and two shifts. Replayed the first experience download and checked the second download again separately. Performance readings in the logs are incidental software-renderer observations during functional testing, not comparative benchmarks. No owner sessions were committed.

# AWE-001-C03 · v0.5.0 · 2026-12-13

| Scope | Result | Evidence |
|---|---|---|
| Simulation, session and tour | PASS | [24 tests](evidence/C03-node.txt), including former-version replay, changed carrier detection, lighting groups and sampled camera paths |
| Firefox 153, software GL on Xvfb | PASS | [50 assertions](evidence/C03-firefox.txt) |
| Chromium 138, headless SwiftShader | PASS | [50 assertions](evidence/C03-chromium.txt) |
| Visual checks | PARTIAL | Reviewed actual frames from all nine shots and all lighting states. Adjusted arm and wall framing. No exhaustive visual or collision check |
| Hardware and browser coverage | OPEN | No native GPU, owner-device or Edge runs for C03 |

The suite exercises full screen, selection, emergency latch, faults, alternate settings, threshold ceiling notice, all nine shot selections and wrapping, hold and exit, lighting, reflection controls, bookmarks and local downloads. Both browser reports replayed successfully against their earlier shift exports, including second downloads checked separately. Only synthetic test sessions were used in public evidence.

The first attempt to start the Firefox suite could not connect to its virtual display. Retrying with another authenticated display succeeded. An initial WebGL mipmap lazy-initialization warning appeared on Firefox during high-quality previews. No uncaught page exception was detected. Tests used software graphics under changing concurrent load. The timing samples in the logs are unsuitable for target-device comparisons. The preview used 486 frames captured from the live WebGL canvas with controlled callback timestamps and manual cuts every three seconds. Its encoded 18 fps cadence is independent of interactive performance.

Run `node --test test.mjs *.test.mjs` for all non-browser checks. Use the original browser procedure above with the current browser_test.py.

# AWE-001-C04 · v0.6.0 · 2026-12-17

## Site and motion

- [28 automated checks](evidence/C04-node.txt) include the original simulation, tour and session tests, both portal apertures, packing balance for one simulated hour with threshold changes, paused transfer and detection of modified packing totals. Sample replays of the earlier C02 and C03 formats also passed. No owner data are included.
- [Firefox crossing test](evidence/C04-crossing.txt) holds Shift+W through each gateway for 7.6 virtual seconds in each direction. The actual key handlers drove two 45.6 m walks. The recorded sequence was assembly → yard → packing and packing → yard → assembly. The test verifies both markers, two segments and the downloaded report. An additional 70 ms press wholly between frames produced 0.21 m of displacement.
- The first Chromium software-rendered run missed a walk press between callbacks. The exported session measured 0 m walking despite the input. The fix integrates pending motion before key transitions, then advances remaining free-camera movement in steps of at most 80 ms. Long unattended intervals are capped at one second, and hidden pages clear held keys. The original 700 ms movement test remains in the suite.
- Browser checks include the five locations, daytime and night captures, packing panel, clearing the warehouse, shortcut history, route distance and original line features. Run `python3 crossing_test.py` on a graphical Firefox Playwright installation with the same local server as browser_test.py. The test controls callback timestamps only in its own page.
- Visual review included views from the two entrances, the upper view, packaging and three sky states. The second hall received different framing and the solar glare was reduced after this review. The preview is a silent sequence of 504 captured WebGL frames at 1280 × 720 and 18 fps. The frames use controlled time and cuts between viewpoints. They are visual evidence, not an FPS benchmark. A separate movement check continued past the last filmed frame to the first hall.
- No native GPU, target Ubuntu hardware, Edge, complete collision audit or photometric calibration was available. The two test browsers use software rendering and shared CPU time. Frame-rate observations in these logs should not be used to predict the owner's performance.
- Firefox 153 on an authenticated virtual display passed [55 browser assertions](evidence/C04-firefox.txt) after the motion fix.
- Chromium 138 with SwiftShader passed [55 browser assertions](evidence/C04-chromium.txt) after the motion fix, including measured walking and flight and matching JSON downloads. The second downloads also replayed against the shift files in both browsers.

# AWE-001-C05 · v0.6.1 · 2026-12-17

- [31 automated tests](evidence/C05-node.txt) cover repeated export after deletion, undo with original notes and timing, marker identity across shifts, changed report detection and bounded retention. The line, packing, tour and movement model tests remain in place.
- [Firefox 153](evidence/C05-firefox.txt) passed 62 assertions. An initial map assertion also counted route endpoints. The corrected check targets the white marker symbols independently and verifies removal and restoration. A separate virtual display launch was retried on another authenticated display.
- The browser suite creates a second annotation, removes both markers, closes and reopens the panel, restores both, deletes one and verifies that the exported file excludes its text and event. The paired operational report still matches. No personal sessions are included.
- [Chromium 138](evidence/C05-chromium.txt) passed 62 assertions. After a preview revealed that the save message could outlive a deletion, the notification was cleared on removal. Firefox ran the suite again and [Chromium](evidence/C05-toast.txt) verified immediate double deletion, undo, zero-marker export and replay.
