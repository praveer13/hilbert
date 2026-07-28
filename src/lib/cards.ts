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
  C(1, 2, 'Turning BOTH arrows the same amount changes nothing you can measure.', 'The Shadow-Angle', 'global phase: |ψ⟩ ≡ e^{iθ}|ψ⟩ (same ray).', '1-4', 'Level 1-4'),
  C(1, 3, 'Only the angle BETWEEN the arrows is real.', 'Relative Turns', 'relative phase is physically meaningful.', '1-9', 'Two Arrows finale'),
]

export interface FragmentMeta {
  id: string
  title: string
  source: string
  quote: string
  prompt: string
  answer: string
}

export const FRAGMENTS: FragmentMeta[] = []
