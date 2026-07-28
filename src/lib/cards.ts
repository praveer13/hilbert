/**
 * VECTO 2: HILBERT codex cards + archive fragments (design §10).
 * Nerd Notes carry FULL formal definitions — keystone rule.
 */

export interface CardMeta {
  id: string
  zone: number
  front: string
  term: string
  note: string
  foundIn: string
  foundLabel: string
}

const C = (
  zone: number,
  n: 1 | 2 | 3,
  front: string,
  term: string,
  note: string,
  foundIn: string,
  foundLabel: string,
): CardMeta => ({ id: `z${zone}-${n}`, zone, front, term, note, foundIn, foundLabel })

export const CARDS: CardMeta[] = [
  C(1, 1, 'A state is two arrows: one for |0⟩, one for |1⟩.', 'Two Arrows', '|ψ⟩ = α|0⟩ + β|1⟩, α,β ∈ ℂ, |α|² + |β|² = 1.', '1-1', 'Level 1-1'),
  C(1, 2, 'Turning both arrows together changes nothing you can measure.', 'The Shadow-Angle', 'global phase: |ψ⟩ ≡ e^{iθ}|ψ⟩ (same ray).', '1-2', 'Level 1-2'),
  C(1, 3, 'Only the angle between the arrows is real.', 'Relative Turns', 'relative phase arg(β/α) is physically meaningful.', '1-9', 'Shadow Dance finale'),

  C(2, 1, 'The meter reads how parallel two states are.', 'The Alignment Meter', '⟨φ|ψ⟩ = Σ_i φ_i* ψ_i; |⟨φ|ψ⟩|² = overlap probability.', '2-1', 'Level 2-1'),
  C(2, 2, 'Parallel arrows read one on the alignment meter.', 'Perfectly Parallel', 'rayEq(φ,ψ) iff |⟨φ|ψ⟩|² = 1 iff ψ = e^{iθ}φ.', '2-2', 'Level 2-2'),
  C(2, 3, 'Orthogonal arrows read zero on the alignment meter.', 'At Right Angles', '⟨φ|ψ⟩ = 0 defines orthogonal rays; an orthonormal basis has ⟨i|j⟩ = δ_{ij}.', '2-9', 'Mirror Sandwich finale'),

  C(3, 1, 'The game writes every state you build in its own shorthand.', 'The Notebook', 'ket |ψ⟩ ∈ ℂ²; save strings are tile sequences rendered as Dirac notation.', '3-1', 'Level 3-1'),
  C(3, 2, 'A bra ⟨φ| is the mirror image of a ket |φ⟩.', 'Mirror Kets', '⟨φ| = |φ⟩†; ⟨φ|ψ⟩ = inner product.', '3-5', 'Level 3-5'),
  C(3, 3, 'Machines are written as sums of ket-bra pairs.', 'Ket-Bra Sums', 'linear operator A = Σ_{ij} A_{ij} |i⟩⟨j|; matrix entries A_{ij} = ⟨i|A|j⟩.', '3-9', 'Phase Mirror Path finale'),

  C(4, 1, 'A unitary machine never stretches or shrinks the arrows.', 'Length-Keepers', 'U unitary ⇔ U†U = I; preserves ⟨ψ|ψ⟩ and ||U|ψ⟩|| = |||ψ⟩||.', '4-1', 'Level 4-1'),
  C(4, 2, 'The budget bar stays full because the machine is unitary.', 'The Constraint', '∀ψ: ⟨Uψ|Uψ⟩ = ⟨ψ|U†U|ψ⟩ = ⟨ψ|ψ⟩.', '4-5', 'Level 4-5'),
  C(4, 3, 'Every unitary has an inverse that returns the arrows.', 'Undo Exists', 'U† = U^{-1} for unitary U; UU† = U†U = I.', '4-9', 'Three Shadow Keeper finale'),

  C(5, 1, 'A meter shows a real probability, never a complex one.', 'Real Readings', 'observables are Hermitian: H† = H; eigenvalues are real.', '5-1', 'Level 5-1'),
  C(5, 2, 'The meter tile is a projector onto |0⟩ or |1⟩.', 'The Meter', 'projector P_b = |b⟩⟨b|; P_b² = P_b = P_b†.', '5-5', 'Level 5-5'),
  C(5, 3, 'The probability is the squared length after projection.', 'The Reading Itself', 'Born rule: p(b) = ‖P_b|ψ⟩‖² = ⟨ψ|P_b|ψ⟩ = |⟨b|ψ⟩|².', '5-9', 'Mirror Meter finale'),

  C(6, 1, 'Two disks side-by-side make one four-arrow state.', 'Two Grids', 'ℂ² ⊗ ℂ² ≅ ℂ⁴; basis |00⟩,|01⟩,|10⟩,|11⟩.', '6-1', 'Level 6-1'),
  C(6, 2, 'The two-grid machine acts on the left or right disk.', 'Glued Arrows', 'U ⊗ V on |a⟩⊗|b⟩ = U|a⟩ ⊗ V|b⟩.', '6-5', 'Level 6-5'),
  C(6, 3, 'The boss asks how well you can tell two arrows apart.', 'The Door', 'Helstrom bound for equal priors: P* = ½(1 + √(1 − |⟨φ₀|φ₁⟩|²)).', 'boss', 'The Helstrom Door'),
]

export interface FragmentMeta {
  id: string
  title: string
  source: string
  quote: string
  prompt: string
  answer: string
}

export const FRAGMENTS: FragmentMeta[] = [
  {
    id: 'frag-1',
    title: 'Dirac, 1930 — Bra and Ket Vectors',
    source: 'P. A. M. Dirac, The Principles of Quantum Mechanics (Oxford University Press, 1930), §6 "Bra and Ket Vectors", pp. 18–19. Accessed 2026-07-27.',
    quote: 'We shall call them ket vectors, or simply kets, and denote a general one of them by a special symbol |⟩. If we want to specify a particular one of them by a label, A say, we insert it in the middle, thus |A⟩. We shall call the new vectors bra vectors, or simply bras, and denote a general one of them by the symbol ⟨|, the mirror image of the symbol for a ket vector. The scalar product of a bra vector ⟨B| and a ket vector |A⟩ will be written ⟨B|A⟩.',
    prompt: 'What does Dirac call the vector denoted by |A⟩, and what is the mirror-image symbol used for its dual?',
    answer: 'Dirac calls |A⟩ a ket vector (or simply a ket); its dual is a bra vector (or bra), denoted ⟨A|.',
  },
  {
    id: 'frag-2',
    title: 'Helstrom limit in quantum state discrimination',
    source: 'D. Qiu and L. Li, "Minimum-error discrimination of quantum states: New bounds and comparison," arXiv:0812.2378 [quant-ph] (2008). Accessed 2026-07-27.',
    quote: 'For the case of m = 2, the optimum detection problem has been completely solved by Helstrom [4], and the minimum attainable error probability, say QE, is by the Helstrom limit QE = 1/2(1 − Tr|p2ρ2 − p1ρ1|), where |A| = √(A†A) for any linear operator A, and A† denotes the conjugate transpose of A.',
    prompt: 'What is the Helstrom limit for the minimum error probability QE when discriminating two mixed states with prior probabilities p1 and p2?',
    answer: 'QE = ½(1 − Tr|p2ρ2 − p1ρ1|), where |A| = √(A†A).',
  },
  {
    id: 'frag-3',
    title: 'Born rule: probability amplitude',
    source: 'J. R. Busemeyer, "Introduction to Quantum Probability for Social and Behavioral Scientists," in Quantum Probability (Cambridge University Press, 2015), pp. 42–50; see p. 49. Accessed 2026-07-27.',
    quote: 'The projector Pxi projects any point |z⟩ in H into the subspace Lxi. It is constructed from the outer product |xi⟩⟨xi|; i.e., for all z, Pxi |z⟩ = (|xi⟩⟨xi|) |z⟩ = |xi⟩⟨xi|z⟩ = ⟨xi|z⟩|xi⟩, where ⟨xi|z⟩ is the inner product (or "bra-ket"). The inner product ⟨xi|z⟩, in turn, can be interpreted as the probability amplitude of transiting to state |xi⟩ from state |z⟩. The probability of any event Lxi equals the squared projection, ... = |⟨xi|z⟩|².',
    prompt: 'What does the inner product ⟨xi|z⟩ represent, and how is the probability of event Lxi computed from it?',
    answer: 'The inner product ⟨xi|z⟩ is the probability amplitude for transiting to |xi⟩ from |z⟩; the probability of Lxi is the squared magnitude |⟨xi|z⟩|² (Born rule).',
  },
]
