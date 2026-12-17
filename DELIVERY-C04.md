# AWE-001-C04 · v0.6.0 · 17 December 2026

- Release [releases/awe-001-c04](https://github.com/scientifica007/ATLAS-3D/tree/releases/awe-001-c04) at `c9536757b183bae2511593d1974f84bc5ebdad37`. Git tree `2231cc7f1146a45f413c22967a17fcfd19eb1b2d`.
- Archive `ATLAS-3D-v0.6.0-C04.zip`, 335,157 bytes. SHA-256 `c6cf0d62601f67b1dc83386ca4340911bbc026b2160df0ed7a1309a45ca09c93`.
- ZIP integrity and comparison against the release tree passed. Only BUILD.txt was added. The launcher retained executable mode. No network service beyond the loopback HTTP server is required.
- Before packaging, the 28 logic tests, 55 Firefox assertions, 55 Chromium assertions and dedicated Firefox crossing check passed. See [test report](TEST_REPORT.md) for the discovered missed key press, correction and coverage limits.
- A silent 28 s H.264 preview decoded successfully. It shows both halls, an outbound walk, the packing line, day, sunset, night and the approach back to assembly. Capture preceded the between-frame input correction. The visible scene and lighting were unchanged by that fix.
- Main and C01 through C03 stayed intact. No user session files or feedback text were committed. The project remains open for evaluation.
- In the extracted package Node passed 28/28, and additional C02 and C03 replay checks passed. The initial graphical display was unavailable. Retrying on another authenticated virtual display succeeded with 55/55 Firefox assertions. Both keys-only walks and the 70 ms between-frame press passed, and both synthetic reports replayed correctly.
