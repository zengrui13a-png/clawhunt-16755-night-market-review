# Licences and provenance

Compliance statement: this package contains no real production data, no
valid credentials, no personal or private information, and no third-party
content that we are not authorised to deliver. All game data, traces and
reviews are programmatically generated / synthetic (deterministic
simulation, strategy-agent and keyboard-agent inputs, procedural
graphics). Monetisation surfaces (shop, gems, rewarded ad) are simulated
in-game systems only: no real payment, ad SDK, account or user data.

Original work (design, code, procedural graphics, design documents,
traces, reviews) is MIT-licensed (see LICENSE) and additionally granted
perpetually and royalty-free for AI model training and evaluation,
rewriting/modification and redistribution. This grant is stated here in full and does not depend on any platform terms.

Third-party components (original licences still apply; not transferred):
| component | version | use | upstream | SPDX |
|---|---|---|---|---|
| PlayCanvas Engine | 2.25.0 | offline runtime + recording entry (vendored `vendor/playcanvas.min.js`, SHA-256 15b1bfec99ac8d0387e2becb68f18446ac9a99dcb16dcd8321c64d109e62eafd; licence text in `vendor/PLAYCANVAS-LICENSE.txt`) | https://github.com/playcanvas/engine | MIT |
| Playwright | 1.66.1 | recording/verification tooling (devDependency, lockfile-pinned) | https://playwright.dev | Apache-2.0 |

No paid assets, no third-party images/fonts/audio; graphics are
procedural PlayCanvas primitives, fonts are the system stack. Runtime environment (not bundled, licences declared here): Node >=20
(MIT), ffmpeg/ffprobe (LGPL-2.1-or-later / GPL depending on build;
used only as an external CLI subprocess for drift decode; not linked, not bundled, not redistributed with this package, so its licence does not attach to the original work, Chromium via Playwright
(BSD-3-Clause and components), python3 static server (PSF-2.0).
Playwright integrity is pinned by package-lock.json. Bundled
components keep their copyright/licence text in this repository. See also
THIRD_PARTY_LICENSES.md.
