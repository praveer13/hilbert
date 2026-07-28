# Project: VECTO 2: HILBERT — part of the Quantum Path series (the keystone)
## Non-negotiables (the series canon)
1. Game first, math stealth. Math vocabulary never gates progress; real terms live only in opt-in "Nerd Notes" (which here carry FULL formal definitions — keystone rule).
2. Neurodivergent-friendly: NO timers, lives, energy, or fail screens. Struggle → ghost-hand hint, never punishment. Every interaction has immediate juicy feedback. Coach marks ≤ 6 words.
3. Mobile-first: portrait, one-thumb, single-finger drag/tap only, touch targets ≥44px, safe-area aware. 360×640 → 480×1024 must be playable.
4. Tech: Vite 7 + React 19 + TypeScript + Tailwind 3.4 + zustand (persist to localStorage) + framer-motion. SVG bench (arrows), DOM chrome. NO backend, NO accounts, NO tracking. PWA.
5. Static deploy to GitHub Pages. `npx vite build --base=/hilbert/` must pass; tsc clean.
6. Full sensory control in Settings: haptics/SFX/music/motion/grid intensity, colorblind palettes (Okabe-Ito), reduce-motion (also honor prefers-reduced-motion).
7. Definition of done includes the solvability harness: `npm run verify` — core property tests (1e-9), every level's canonical solution + 3★ minimality (brute force), Helstrom boss binds, lints. Run before commit.
8. The Paper Test: 3 Archive Fragments (Dirac 1930, an arXiv quantum-info abstract, a Born-rule textbook excerpt), verified verbatim with sources.

## The keystone contract
- The quantum formalism IS the game: alignment meter = ⟨φ|ψ⟩; length constraint = unitarity (U†U = I); real readings = Hermiticity; readouts = Born rule; the notebook's save format IS Dirac notation (intro map: design §3).
- src/game/hilbert.ts is EXACT (float64, 1e-9): no approximations in game logic; dials quantize input only (π/12).
- Machine vocabulary is universal for single-qubit unitaries: FLIP, PHASE(θ), SPIN(θ), MIRROR (+ METER for measurement, CNOT for glue).
- MemoryRouter (nav never touches window.history). Global no-select (long-press is a game input).
- Save: localStorage `hilbert-save-v1`; solutions recorded as tile sequences, rendered as Dirac strings in the notebook.
