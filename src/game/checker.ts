import {
  compose,
  composeLeft,
  composeRight,
  matMul,
  matVec,
  rayEq,
  born,
  basisState,
  isUnitary,
  proj,
  TOL,
  type C,
  type State,
  type Tile,
} from './hilbert.js'

/**
 * VECTO 2: HILBERT — the Zachtronics machine-checker (design §4).
 * Runs player-built operators against level test cases, exact, 1e-9.
 */

export type MachineKind = 'flip' | 'mirror' | 'phase' | 'spin' | 'meter0' | 'meter1' | 'cnot'

export interface MachineSpec {
  kind: MachineKind
  /** dial range for phase/spin tiles (radians, multiples of π/12) */
  range?: [number, number]
}

export interface MapCase {
  in: State
  out: State
}

export interface MeasureCase {
  in: State
  p: number
}

export interface CaseResult {
  idx: number
  pass: boolean
  expected: string
  actual: string
}

const noMeter = (t: Tile): boolean => t.kind !== 'meter0' && t.kind !== 'meter1'

/** map level: U|ψᵢ⟩ must ray-match each target, 1e-9 */
export function checkMap(tiles: readonly Tile[], cases: readonly MapCase[]): CaseResult[] {
  const u = compose(tiles.filter(noMeter))
  return cases.map((c, idx) => {
    const got = matVec(u, c.in)
    return { idx, pass: rayEq(got, c.out), expected: fmtState(c.out), actual: fmtState(got) }
  })
}

/** measure level: pipeline + meter must reproduce probabilities, 1e-9 */
export function checkMeasure(tiles: readonly Tile[], cases: readonly MeasureCase[]): CaseResult[] {
  const meter = tiles.find((t) => t.kind === 'meter0' || t.kind === 'meter1')
  if (!meter) {
    return cases.map((c, idx) => ({ idx, pass: false, expected: c.p.toFixed(4), actual: 'no meter' }))
  }
  const u = compose(tiles.filter(noMeter))
  const m = meter.kind === 'meter0' ? proj(basisState(2, 0)) : proj(basisState(2, 1))
  return cases.map((c, idx) => {
    const p = born(m, matVec(u, c.in))
    return { idx, pass: Math.abs(p - c.p) < TOL, expected: c.p.toFixed(4), actual: p.toFixed(4) }
  })
}

/** glue level: left/right pipelines + entangler tiles on 4-dim states */
export function checkGlue(
  left: readonly Tile[],
  right: readonly Tile[],
  entanglers: readonly Tile[],
  cases: readonly MapCase[],
): CaseResult[] {
  let u = matMul(composeLeft(left), composeRight(right))
  for (const e of entanglers) u = matMul(compose([e]), u)
  return cases.map((c, idx) => {
    const got = matVec(u, c.in)
    return { idx, pass: rayEq(got, c.out), expected: fmtState(c.out), actual: fmtState(got) }
  })
}

/** display helper: state as compact (α, β, …) */
export function fmtState(v: State): string {
  const f = (c: C) => {
    const r = Math.round(c.re * 1000) / 1000
    const i = Math.round(c.im * 1000) / 1000
    if (i === 0) return `${r}`
    if (r === 0) return `${i}i`
    return `${r}${i >= 0 ? '+' : ''}${i}i`
  }
  return `(${v.map(f).join(', ')})`
}

/** map-level unitarity gate (Z4+: the hard constraint, design §3) */
export function pipelineIsUnitary(tiles: readonly Tile[]): boolean {
  return isUnitary(compose(tiles.filter(noMeter)))
}
