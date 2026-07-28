# VECTO 2: HILBERT — Design v1
*Game 5 of the Quantum Path series — the keystone. The quantum formalism IS
this game wearing physics clothes. Series canon AGENTS.md applies. Engine note
(series decision): independently delightful — no canvas physics engine; the
bench is SVG (arrows + framer-motion), chrome is DOM; kit UI/lib/store/shell
vendored only where they earn their place.*

---

## 1. Concept

Vex returns to the grid — but arrows now point **through** it. A state is a
pair of arrows with magnitude AND phase. A machine is something you build
that turns arrows into other arrows. And the game keeps its own notebook:
every state you make, every machine you build, it writes down in the
shorthand of the Gridverse — `|0⟩`, `|1⟩`, `⟨φ|ψ⟩` — because that shorthand
**is** the save format. Nobody says "Dirac" until the Nerd Notes.

**Genre:** grid puzzles + Zachtronics machines. Most levels: **build an
operator that maps these input states to these output states — test cases
run on submit — stars for minimal construction.**

**The loop (active, one decision every few seconds):**
1. **Read the cases.** Each level shows 1–3 test cases: input arrows in,
   ghost target arrows out.
2. **Build.** Drag machine tiles from the tray into a pipeline. Angle
   machines carry a dial — drag around the tile to set θ (quantized π/12).
3. **Watch the bench.** The input's two arrows flow stage by stage —
   rotating, stretching, splitting — rendered live.
4. **Submit.** Every test case runs. Pass = 1★. Pass under par = 2★.
   Pass at the level's minimum = 3★. No timers, no lives; failing cases
   show the exact arrow mismatch, never a fail screen.

**Stealth contract (keystone version):** the game is *playable* by
arrow-feel alone — but every symbol it shows is the real one. The alignment
meter IS `⟨φ|ψ⟩`. The length constraint IS unitarity. The real-readings
constraint IS Hermiticity. The probability readout IS the Born rule. By the
boss, the player has used the actual formalism for 50 levels; the Nerd
Notes just name it.

## 2. The bench (how states and machines look)

**States** `|ψ⟩ = α|0⟩ + β|1⟩` (α, β ∈ ℂ): two arrows on a unit disk —
the **0-arrow** (zone mint) and the **1-arrow** (violet). Length =
magnitude, direction = phase. The norm `|α|² + |β|² = 1` is the arrow
budget, always visible as the budget bar.

**Machines** are tiles in a pipeline, left→right. Exact matrices:

| tile | name | matrix | verb |
|---|---|---|---|
| FLIP | X | `[[0,1],[1,0]]` = `|0⟩⟨1|+|1⟩⟨0|` | swaps the arrows |
| PHASE(θ) | phase dial | `diag(1, e^{iθ})` = `|0⟩⟨0|+e^{iθ}|1⟩⟨1|` | turns only the 1-arrow |
| SPIN(θ) | spin dial | `[[cosθ,−sinθ],[sinθ,cosθ]]` (R_y) | pours magnitude between arrows |
| MIRROR | H | `(1/√2)[[1,1],[1,−1]]` | splits an arrow in two, one flips |
| METER | projector | `|0⟩⟨0|` or `|1⟩⟨1|` (measurement levels) | reads a probability, ends the line |

{FLIP, PHASE(θ), SPIN(θ), MIRROR} is universal for single-qubit unitaries —
the game never asks for an operator the palette can't build, and the
harness proves it per level with the canonical solution.

**Dials:** θ quantized to π/12 (24 positions), set by dragging around the
tile; current θ shown as fraction of π (mathLabels: `e^{iπ/4}`).

**Measurement levels (Z5+):** the pipeline feeds a METER; output = Born
probability `‖P U|ψ⟩‖²` per case; targets are exact probabilities (1e-9).

**Glue levels (Z6):** two disks side by side = two grids; the state is four
arrows (00, 01, 10, 11). Machines apply to the left grid, the right grid,
or both (ENTANGLE = CNOT `|00⟩⟨00|+|01⟩⟨01|+|10⟩⟨11|+|11⟩⟨10|`). Tensor
notation `⊗` appears in the notebook here.

## 3. Curriculum arc & zones

54 levels = 6 zones × (8 + finale). Economy: series-identical (75/15 XP,
10/2 gears, finale +50/+100, boss 150/200). Stars: pass / under par /
minimal (no timers).

| Zone | Name | Accent | Stealth idea | Real concept (Nerd Notes) |
|---|---|---|---|---|
| 1 | Two Arrows | mint | arrows have a shadow-angle too | ℂ² states, components, global vs relative phase |
| 2 | Alignment | cyan | the meter says how parallel | inner product ⟨φ\|ψ⟩, orthonormal bases |
| 3 | The Notebook | violet | the game writes your moves | Dirac notation: kets, bras, ket-bra ops |
| 4 | Length-Keepers | amber | your machine must not change the budget | unitary operators U†U = I |
| 5 | Real Readings | magenta | meters read only real numbers | Hermitian ops, projectors, Born rule |
| 6 | Two Grids | coral | glue two disks into four arrows | tensor products, entanglement |
| B | The Helstrom Door | gold | read two almost-same arrows apart | optimal state discrimination (Helstrom bound) |

**Dirac symbol introduction map (the plan's ask, exact levels):**
- `|0⟩`, `|1⟩` — level 1-1 (basis labels, always on the bench).
- `⟨φ|ψ⟩` — level 2-1 (the alignment meter's label).
- `|ψ⟩` — level 3-1 (the notebook names YOUR states; save strings start).
- `⟨φ|` — level 3-5 (bra = "the mirror ket", in Nerd Note + meter).
- `|a⟩⟨b|` — level 4-1 (the notebook writes machines as ket-bra sums).
- `P = |b⟩⟨b|` — level 5-1 (projector notation on meters).
- `⊗` — level 6-1 (glue symbol).
- Boss — the full Born-rule line `p = |⟨b|U|φ⟩|²` in the Nerd Note.

## 4. Level anatomy & harness contract

Each level in `src/game/levels.ts`:
```ts
{
  id: '2-3'; zone: 1..6; name; goal; coach (≤ 6 words); finale?; cardId
  kind: 'map' | 'measure' | 'glue'
  palette: MachineSpec[]        // subset of the vocabulary (θ machines note ranges)
  cases: { in: State; out: State }[]      // map: ray-equivalence 1e-9
              | { in: State; p: number }[] // measure: exact probability 1e-9
  par: number                   // 2★ at ≤ par tiles
  min: number                   // 3★ at ≤ min tiles (canonical solution length)
  solution: Tile[]              // canonical witness (harness simulates)
}
```
Authoring constraints (harness-enforced): every test state normalized
(‖ψ‖=1 within 1e-9); solutions compose and pass all cases within 1e-9;
`solution.length ≤ min`; 3★ minimal means no shorter solution exists among
palette combinations of ≤ min−1 tiles (harness brute-force searches);
norm conservation enforced on map levels: solutions must be unitary within
1e-9 (Z4+ it's a stated constraint; earlier, universality makes it free).
Coach ≤ 6 words. cardIds resolve.

## 5. Canonical math core (`src/game/hilbert.ts`, exact — float64, 1e-9)

Complex as `{re, im}`. Matrices 2×2 and 4×4 as flat `C[]` with dimension.
- `cadd/cmul/cabs/cconj`; `matMul`, `adjoint`, `matVec`, `inner(φ, ψ)`,
  `outer(φ, ψ)`, `kron` (tensor), `norm2`.
- Predicates: `isUnitary(U) = ‖U†U − I‖∞ < 1e-9`,
  `isHermitian(H) = ‖H − H†‖∞ < 1e-9`.
- `rayEq(φ, ψ) = |⟨φ|ψ⟩|² > 1 − 1e-9` (global-phase equivalence of rays).
- `born(P, ψ) = ‖Pψ‖²`; projector `proj(b) = |b⟩⟨b|`.
- Named machine matrices: `M_X`, `M_H`, `M_PHASE(θ)`, `M_SPIN(θ)`,
  `M_CNOT`, plus `applyLeft/applyRight` for glue levels.
- Helstrom: for equal priors and pure states `|φ₀⟩, |φ₁⟩`,
  `P* = ½(1 + √(1 − |⟨φ₀|φ₁⟩|²))`; the optimal measurement basis is the
  symmetric straddle of the two states (bisector construction, closed form).
- NO approximations in game logic; quantization only on dial input (π/12).

## 6. Boss — THE HELSTROM DOOR

A door with two keyholes that are *almost* the same arrow. Three rounds of
increasing overlap (α = π/6, π/4, π/3 between the states — the closer, the
harder). Each round: the door shows |φ₀⟩, |φ₁⟩ (equal priors); the player
builds a measurement (pipeline + METER) that says which state arrived.
Success probability computed exactly from the built operator.
- 1★: beat the floor `p > ½ + 0.01` on all three rounds.
- 2★: within 0.02 of the Helstrom bound on all three.
- 3★: within 2e-3 of the bound — i.e., FIND the optimal measurement.
The canonical solution (bisector straddle, closed form per round) is the
harness witness. The Nerd Note names it: Helstrom (1976). After the boss,
the notebook entry `p* = ½(1 + √(1 − |⟨φ₀|φ₁⟩|²))` is in the player's own
handwriting — the series' promise cashed.

## 7. Solvability harness (`scripts/verify.ts`, canon DoD)

1. **Core property tests (1e-9):** matMul vs manual on random matrices;
   adjoint involution; `inner` conjugate symmetry; `kron` dimension and
   mixed-product identity; every named machine unitary (FLIP/MIRROR/
   PHASE(θ)/SPIN(θ) at all 24 dial positions; CNOT); projector
   idempotent + Hermitian; Born totals = 1 on complete bases.
2. **Levels:** per level — test states normalized; canonical solution
   composes; passes every case (map: rayEq 1e-9; measure: probability 1e-9);
   unitary check on map solutions; `solution.length ≤ min`; 3★ minimality
   brute-force (no passing ≤ min−1 build).
3. **Boss:** canonical per-round build achieves P* within 1e-9; assert
   P* values match design table; assert naive X-basis measurement scores
   strictly worse (the bound binds).
4. **Lints:** 54 levels; coach ≤ 6 words; cardIds resolve; palette ids
   resolve; fragment ids resolve; every machine on a palette has a tile
   glyph defined.
5. **Ethics/series gate:** no timers/countdowns/paid patterns; no
   `Math.random(` in src (level geometry is deterministic data; only the
   die-roll theater may sample, seeded).
Output per check `✓ name`, non-zero exit with evidence on failure.

## 8. Screens

Series chrome (Home → Map → Bench → Results → Codex/Profile → Settings),
MemoryRouter, global no-select (canon). The **Notebook** lives in Codex:
every solved level's solution rendered in the current Dirac notation level
(it upgrades as you clear zones — numbers become kets become bras become
ket-bra sums; the save format is the notation).

- **Bench (gameplay):** test-case row on top (input → ghost target), the
  pipeline middle (machine tiles, dials draggable), bench SVG below
  (arrows per stage, animated transitions), budget bar, alignment meter
  (Z2+), Submit. Failure panel: per-case arrow overlay mismatch + exact
  numbers, never a fail screen; retry free.
- **Map:** zone cards + level nodes (pass/par/minimal stars per node).
- **Results:** stars, gears, XP, card unlock, your machine (the pipeline +
  its Dirac form — the receipt of your proof).
- **Codex:** 18 cards + 3 fragments + the Notebook. **Profile:** stats,
  collection, settings entry. **Settings:** kit panel + mathLabels.

## 9. Sensory & accessibility

- Arrow transitions tween with framer-motion (phase = rotation, magnitude =
  length; reduceMotion → instant). Stage flash on submit; mismatch arrows
  shake gently. Haptics: tile snap, dial tick per π/12, submit whoosh,
  pass chime rising with stars.
- SFX (kit synth): dial tick, tile pluck, stage whoosh, meter purr.
- Portrait 360×640 → 480×1024; every action drag or tap (dial drag, tile
  drag, tap-to-add at next slot as the tap alternative); targets ≥ 44px.
- Colorblind: 0/1 arrows are shape-coded (solid vs outlined heads) plus
  palette variants; phases also tick-marked on the dial.

## 10. Codex (18 cards) & Archive Fragments

Cards (front ≤ 30 words stealth + Nerd Note = FULL formal definition —
keystone rule: Nerd Notes here are the real textbook definitions):
1 Two Arrows, 2 The Shadow-Angle, 3 Relative Turns, 4 The Alignment Meter,
5 Perfectly Parallel, 6 At Right Angles, 7 The Notebook, 8 Mirror Kets,
9 Ket-Bra Sums, 10 Length-Keepers, 11 The Constraint, 12 Undo Exists,
13 Real Readings, 14 The Meter, 15 The Reading Itself, 16 Two Grids,
17 Glued Arrows, 18 The Door.

Fragments (Paper Test — verify verbatim, cite + access date 2026-07):
1. **P. A. M. Dirac**, *The Principles of Quantum Mechanics* (1930) — the
   bra/ket introduction passage (the notation naming itself).
2. **A real arXiv quantum-info abstract** — a state-discrimination or
   quantum info intro abstract quoting the Helstrom bound form.
3. **A QM textbook inner-product/Born-rule excerpt** — the alignment
   reading `⟨φ|ψ⟩` as probability amplitude (e.g., a lecture-note chapter).
Each with a comprehension micro-prompt; copy mathematically correct.

## 11. Build notes

- Repo `hilbert`, standalone: vendored kit (ui/lib/store/shell + theme/math
  leaves). SVG bench (no canvas). MemoryRouter. Save key `hilbert-save-v1`;
  level solutions recorded as tile sequences (the notebook renders them as
  Dirac strings).
- CI gate: `npx vite build --base=/hilbert/` + tsc + `npm run verify`.
- Deploy: gh-pages, base `/`, `hilbert.play.naigap.com` (wildcard DNS).
- Feel pass: screenshot the dial drag, a MIRROR split, a failing case's
  arrow mismatch, the boss door — iterate until each reads at a glance.
