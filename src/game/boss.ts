import {
  basisState,
  born,
  compose,
  helstromBound,
  matVec,
  proj,
  stateAlpha,
  type State,
  type Tile,
} from './hilbert.js'

/**
 * VECTO 2: HILBERT — The Helstrom Door (design §6).
 * Discriminate two non-orthogonal states with best-possible probability.
 * Three rounds of escalating insight: wide angle → tight angle → phase
 * twist. Bounds and canonical solutions are exact and dial-quantized.
 */

export interface BossRound {
  name: string
  phi0: State
  phi1: State
  /** the exact Helstrom bound for this round */
  bound: number
  /** canonical optimal measurement (harness witness) */
  solution: Tile[]
  coach: string
}

const round = (name: string, alpha: number, twist: number, solution: Tile[], coach: string): BossRound => {
  const phi0 = basisState(2, 0)
  const phi1 = stateAlpha(alpha, twist)
  return { name, phi0, phi1, bound: helstromBound(phi0, phi1), solution, coach }
}

export const BOSS_ROUNDS: BossRound[] = [
  round('Wide Horns', Math.PI / 3, 0, [{ kind: 'spin', theta: Math.PI / 12 }, { kind: 'meter0' }], 'Far apart is easy to tell.'),
  round('Tight Horns', Math.PI / 6, 0, [{ kind: 'spin', theta: Math.PI / 6 }, { kind: 'meter0' }], 'Closer horns, careful aim.'),
  round('The Twist', Math.PI / 6, Math.PI / 4, [{ kind: 'phase', theta: -Math.PI / 4 }, { kind: 'spin', theta: Math.PI / 6 }, { kind: 'meter0' }], 'One horn casts a shadow.'),
]

export interface BossResult {
  p: number
  bound: number
  pass1: boolean
  pass2: boolean
  pass3: boolean
}

/** exact success probability of the player's measurement on one round */
export function evalRound(tiles: readonly Tile[], r: BossRound): BossResult {
  const meter = tiles.find((t) => t.kind === 'meter0' || t.kind === 'meter1')
  if (!meter) {
    return { p: 0, bound: r.bound, pass1: false, pass2: false, pass3: false }
  }
  const u = compose(tiles.filter((t) => t.kind !== 'meter0' && t.kind !== 'meter1'))
  // guess rule: meter0 fires → guess φ₀; meter1 → guess φ₁
  const mGuess0 = meter.kind === 'meter0' ? proj(basisState(2, 0)) : proj(basisState(2, 1))
  const mGuess1 = meter.kind === 'meter0' ? proj(basisState(2, 1)) : proj(basisState(2, 0))
  const p = 0.5 * born(mGuess0, matVec(u, r.phi0)) + 0.5 * born(mGuess1, matVec(u, r.phi1))
  return {
    p,
    bound: r.bound,
    pass1: p > 0.5 + 0.01,
    pass2: p >= r.bound - 0.02,
    pass3: p >= r.bound - 2e-3,
  }
}

/** stars from per-round results (design §6) */
export function bossStars(results: readonly BossResult[]): number {
  if (results.every((r) => r.pass3)) return 3
  if (results.every((r) => r.pass2)) return 2
  if (results.every((r) => r.pass1)) return 1
  return 0
}
