/**
 * VECTO 2: HILBERT — exact complex matrix core (design §5).
 * Complex as {re, im}; matrices as flat C[] (row-major) with dimension.
 * All game logic is exact float64; tolerances 1e-9. No approximations.
 */

export interface C {
  re: number
  im: number
}

export const cx = (re: number, im = 0): C => ({ re, im })
export const cadd = (a: C, b: C): C => ({ re: a.re + b.re, im: a.im + b.im })
export const csub = (a: C, b: C): C => ({ re: a.re - b.re, im: a.im - b.im })
export const cmul = (a: C, b: C): C => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
})
export const cconj = (a: C): C => ({ re: a.re, im: -a.im })
export const cabs2 = (a: C): number => a.re * a.re + a.im * a.im
export const cabs = (a: C): number => Math.sqrt(cabs2(a))
export const cscale = (a: C, s: number): C => ({ re: a.re * s, im: a.im * s })
export const cexp = (theta: number): C => ({ re: Math.cos(theta), im: Math.sin(theta) })

export const TOL = 1e-9

/** state vector in ℂ^d */
export type State = C[]
/** matrix d×d row-major */
export interface Mat {
  d: number
  m: C[]
}

export const matZero = (d: number): Mat => ({ d, m: Array.from({ length: d * d }, () => cx(0)) })
export const matId = (d: number): Mat => {
  const u = matZero(d)
  for (let i = 0; i < d; i++) u.m[i * d + i] = cx(1)
  return u
}

export function matMul(a: Mat, b: Mat): Mat {
  const d = a.d
  const out = matZero(d)
  for (let i = 0; i < d; i++) {
    for (let j = 0; j < d; j++) {
      let acc = cx(0)
      for (let k = 0; k < d; k++) acc = cadd(acc, cmul(a.m[i * d + k]!, b.m[k * d + j]!))
      out.m[i * d + j] = acc
    }
  }
  return out
}

export function adjoint(a: Mat): Mat {
  const d = a.d
  const out = matZero(d)
  for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) out.m[i * d + j] = cconj(a.m[j * d + i]!)
  return out
}

export function matVec(a: Mat, v: State): State {
  const d = a.d
  const out: State = Array.from({ length: d }, () => cx(0))
  for (let i = 0; i < d; i++) {
    let acc = cx(0)
    for (let k = 0; k < d; k++) acc = cadd(acc, cmul(a.m[i * d + k]!, v[k]!))
    out[i] = acc
  }
  return out
}

/** ⟨φ|ψ⟩ */
export function inner(phi: State, psi: State): C {
  let acc = cx(0)
  for (let i = 0; i < phi.length; i++) acc = cadd(acc, cmul(cconj(phi[i]!), psi[i]!))
  return acc
}

/** |φ⟩⟨ψ| as a matrix */
export function outer(phi: State, psi: State): Mat {
  const d = phi.length
  const out = matZero(d)
  for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) out.m[i * d + j] = cmul(phi[i]!, cconj(psi[j]!))
  return out
}

/** tensor product A ⊗ B */
export function kron(a: Mat, b: Mat): Mat {
  const d = a.d * b.d
  const out = matZero(d)
  for (let i = 0; i < a.d; i++) {
    for (let j = 0; j < a.d; j++) {
      for (let k = 0; k < b.d; k++) {
        for (let l = 0; l < b.d; l++) {
          out.m[(i * b.d + k) * d + (j * b.d + l)] = cmul(a.m[i * a.d + j]!, b.m[k * b.d + l]!)
        }
      }
    }
  }
  return out
}

export function norm2(v: State): number {
  let s = 0
  for (const c of v) s += cabs2(c)
  return s
}

/** max |entry| difference between two matrices */
export function matMaxDiff(a: Mat, b: Mat): number {
  let mx = 0
  for (let i = 0; i < a.m.length; i++) mx = Math.max(mx, cabs(csub(a.m[i]!, b.m[i]!)))
  return mx
}

export function isUnitary(u: Mat): boolean {
  return matMaxDiff(matMul(adjoint(u), u), matId(u.d)) < TOL
}

export function isHermitian(h: Mat): boolean {
  return matMaxDiff(h, adjoint(h)) < TOL
}

/** global-phase (ray) equivalence: |⟨φ|ψ⟩|² = 1 for normalized states */
export function rayEq(phi: State, psi: State): boolean {
  return cabs2(inner(phi, psi)) > 1 - TOL
}

/** Born probability ‖Pψ‖² */
export function born(p: Mat, psi: State): number {
  return norm2(matVec(p, psi))
}

/** projector |b⟩⟨b| */
export function proj(b: State): Mat {
  return outer(b, b)
}

/* ---------- basis states ---------- */

export function basisState(d: number, i: number): State {
  return Array.from({ length: d }, (_, k) => cx(k === i ? 1 : 0))
}

/** |+⟩ = (|0⟩+|1⟩)/√2 */
export const plusState = (): State => [cx(Math.SQRT1_2), cx(Math.SQRT1_2)]
/** |−⟩ = (|0⟩−|1⟩)/√2 */
export const minusState = (): State => [cx(Math.SQRT1_2), cx(-Math.SQRT1_2)]

/** cos α |0⟩ + e^{iφ} sin α |1⟩ */
export function stateAlpha(alpha: number, phi = 0): State {
  return [cx(Math.cos(alpha)), cmul(cx(Math.sin(alpha)), cexp(phi))]
}

/* ---------- machine vocabulary (design §2) ---------- */

export type Tile =
  | { kind: 'flip' }
  | { kind: 'mirror' }
  | { kind: 'phase'; theta: number }
  | { kind: 'spin'; theta: number }
  | { kind: 'meter0' }
  | { kind: 'meter1' }
  | { kind: 'cnot' }

export const DIAL_STEPS = 24 // θ quantized to π/12 (design §2)

export function tileMat(t: Tile): Mat {
  switch (t.kind) {
    case 'flip':
      return { d: 2, m: [cx(0), cx(1), cx(1), cx(0)] }
    case 'mirror': {
      const s = cx(Math.SQRT1_2)
      return { d: 2, m: [s, s, s, cx(-Math.SQRT1_2)] }
    }
    case 'phase':
      return { d: 2, m: [cx(1), cx(0), cx(0), cexp(t.theta)] }
    case 'spin': {
      const c = Math.cos(t.theta)
      const s = Math.sin(t.theta)
      return { d: 2, m: [cx(c), cx(-s), cx(s), cx(c)] }
    }
    case 'meter0':
      return proj(basisState(2, 0))
    case 'meter1':
      return proj(basisState(2, 1))
    case 'cnot':
      return {
        d: 4,
        m: [
          cx(1), cx(0), cx(0), cx(0),
          cx(0), cx(1), cx(0), cx(0),
          cx(0), cx(0), cx(0), cx(1),
          cx(0), cx(0), cx(1), cx(0),
        ],
      }
  }
}

/** compose a pipeline: U = U_n ··· U_2 · U_1 (rightmost acts first) */
export function compose(tiles: readonly Tile[]): Mat {
  if (tiles.length === 0) return matId(2)
  return tiles.map(tileMat).reduce((acc, m) => matMul(m, acc))
}

/** glue-level compose: tiles act on the LEFT grid (A) of a 2-grid state */
export function composeLeft(tiles: readonly Tile[]): Mat {
  const u2 = compose(tiles)
  return kron(u2, matId(2))
}

/** glue-level compose: tiles act on the RIGHT grid (B) */
export function composeRight(tiles: readonly Tile[]): Mat {
  const u2 = compose(tiles)
  return kron(matId(2), u2)
}

/* ---------- Helstrom (design §6) ---------- */

/** optimal discrimination probability, equal priors, pure states */
export function helstromBound(phi0: State, phi1: State): number {
  const overlap = cabs2(inner(phi0, phi1))
  return 0.5 * (1 + Math.sqrt(Math.max(0, 1 - overlap)))
}

/**
 * The Helstrom measurement basis for real-amplitude symmetric states
 * |φ₀⟩ = |0⟩, |φ₁⟩ = cos α|0⟩ + sin α|1⟩:
 * the optimal b₀ sits at angle α/2 − π/4 from |0⟩ (bisector straddle).
 * SPIN(θ) = [[cosθ,−sinθ],[sinθ,cosθ]] maps |ψ(β)⟩ → |ψ(β+θ)⟩, so the
 * tile that rotates that basis onto the meter axes is SPIN(π/4 − α/2).
 */
export function helstromSpin(alpha: number): number {
  return Math.PI / 4 - alpha / 2
}
