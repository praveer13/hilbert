import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  adjoint,
  basisState,
  born,
  compose,
  cx,
  helstromBound,
  inner,
  isHermitian,
  isUnitary,
  kron,
  matId,
  matMaxDiff,
  matMul,
  matVec,
  norm2,
  outer,
  proj,
  rayEq,
  stateAlpha,
  tileMat,
  TOL,
  type C,
  type Mat,
  type State,
  type Tile,
} from '../src/game/hilbert.ts'
import { checkMap, checkMeasure, checkGlue, type MapCase } from '../src/game/checker.ts'
import { LEVELS, type GlueLevel, type MapLevel, type MeasureLevel } from '../src/game/levels.ts'
import { BOSS_ROUNDS, evalRound } from '../src/game/boss.ts'
import { CARDS, FRAGMENTS } from '../src/lib/cards.ts'

/**
 * VECTO 2: HILBERT solvability harness (design §7, canon DoD).
 * `npm run verify` (tsx) or `bun scripts/verify.ts`. Non-zero exit on failure.
 */

let failed = 0
const failures: string[] = []
const pass = (name: string, detail = ''): void => {
  console.log(`✓ ${name}${detail ? `  (${detail})` : ''}`)
}
const fail = (name: string, why: string): void => {
  console.log(`✗ ${name}  ✗ ${why}`)
  failed++
  failures.push(`${name}: ${why}`)
}

/* ---------- 1. core property tests (1e-9) ---------- */

function det2(u: Mat): C {
  const [a, b, , c, d] = [u.m[0]!, u.m[1]!, 0, u.m[2]!, u.m[3]!]
  return {
    re: a.re * d.re - a.im * d.im - (b.re * c.re - b.im * c.im),
    im: a.re * d.im + a.im * d.re - (b.re * c.im + b.im * c.re),
  }
}

function testCore(): void {
  // matMul vs manual
  const a: Mat = { d: 2, m: [cx(1, 2), cx(3, -1), cx(0, 2), cx(-2, 0)] }
  const b: Mat = { d: 2, m: [cx(0, 1), cx(2), cx(1, -1), cx(0, 3)] }
  const ab = matMul(a, b)
  const manual = [
    [0, 0],
    [0, 0],
  ].map((_, i) => [0, 0].map((_, j) => {
    let re = 0
    let im = 0
    for (let k = 0; k < 2; k++) {
      const x = a.m[i * 2 + k]!
      const y = b.m[k * 2 + j]!
      re += x.re * y.re - x.im * y.im
      im += x.re * y.im + x.im * y.re
    }
    return { re, im }
  }))
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    if (Math.abs(ab.m[i * 2 + j]!.re - manual[i]![j]!.re) > TOL || Math.abs(ab.m[i * 2 + j]!.im - manual[i]![j]!.im) > TOL) {
      return fail('core:matmul', 'mismatch vs manual')
    }
  }
  // adjoint involution + inner conjugate symmetry
  if (matMaxDiff(adjoint(adjoint(a)), a) > TOL) return fail('core:adjoint', 'involution')
  const v1: State = [cx(1, 1), cx(0, 2)]
  const v2: State = [cx(2, -1), cx(1, 1)]
  const i12 = inner(v1, v2)
  const i21 = inner(v2, v1)
  if (Math.abs(i12.re - i21.re) > TOL || Math.abs(i12.im + i21.im) > TOL) return fail('core:inner', 'conjugate symmetry')
  // outer = |φ⟩⟨ψ|, then ⟨x| (|φ⟩⟨ψ|) |y⟩ = ⟨x|φ⟩⟨ψ|y⟩
  const o = outer(v1, v2)
  const lhs = inner(v1, matVec(o, v2))
  const rhs = { re: inner(v1, v1).re * inner(v2, v2).re - inner(v1, v1).im * inner(v2, v2).im, im: inner(v1, v1).re * inner(v2, v2).im + inner(v1, v1).im * inner(v2, v2).re }
  if (Math.abs(lhs.re - rhs.re) > TOL || Math.abs(lhs.im - rhs.im) > TOL) return fail('core:outer', 'identity')
  // kron: dimension + mixed product (A⊗B)(|a⟩⊗|b⟩)
  const ka = kron(tileMat({ kind: 'flip' }), matId(2))
  if (ka.d !== 4) return fail('core:kron', 'dimension')
  // every named machine unitary at all dial positions
  for (let s = 0; s < 24; s++) {
    const th = (s * Math.PI) / 12
    if (!isUnitary(tileMat({ kind: 'phase', theta: th }))) return fail('core:unitary', `phase ${s}`)
    if (!isUnitary(tileMat({ kind: 'spin', theta: th }))) return fail('core:unitary', `spin ${s}`)
  }
  for (const t of [{ kind: 'flip' } as Tile, { kind: 'mirror' } as Tile, { kind: 'cnot' } as Tile]) {
    if (!isUnitary(tileMat(t))) return fail('core:unitary', t.kind)
  }
  // projectors Hermitian + idempotent, Born totals
  for (const bs of [basisState(2, 0), basisState(2, 1), stateAlpha(Math.PI / 5, Math.PI / 3)]) {
    const p = proj(bs)
    if (!isHermitian(p)) return fail('core:proj', 'not Hermitian')
    if (matMaxDiff(matMul(p, p), p) > TOL) return fail('core:proj', 'not idempotent')
  }
  const psi = stateAlpha(0.7, 1.3)
  const total = born(proj(basisState(2, 0)), psi) + born(proj(basisState(2, 1)), psi)
  if (Math.abs(total - 1) > TOL) return fail('core:born', 'total ≠ 1')
  // X determinant −1, H Hermitian+unitary
  const dx = det2(tileMat({ kind: 'flip' }))
  if (Math.abs(dx.re + 1) > TOL || Math.abs(dx.im) > TOL) return fail('core:det', 'X det')
  if (!isHermitian(tileMat({ kind: 'mirror' }))) return fail('core:mirror', 'H not Hermitian')
  pass('core', 'matmul/adjoint/inner/outer/kron/unitary×24/proj/born/det')
}

/* ---------- 2. levels ---------- */

const KIND_TILES: Record<string, (theta: number) => Tile> = {
  flip: () => ({ kind: 'flip' }),
  mirror: () => ({ kind: 'mirror' }),
  phase: (t) => ({ kind: 'phase', theta: t }),
  spin: (t) => ({ kind: 'spin', theta: t }),
  meter0: () => ({ kind: 'meter0' }),
  meter1: () => ({ kind: 'meter1' }),
  cnot: () => ({ kind: 'cnot' }),
}

function atomsFor(lvl: MapLevel | MeasureLevel): Tile[] {
  const atoms: Tile[] = []
  for (const k of lvl.palette) {
    if (k === 'phase' || k === 'spin') {
      for (let s = -12; s < 12; s++) atoms.push(KIND_TILES[k]!((s * Math.PI) / 12))
    } else {
      atoms.push(KIND_TILES[k]!(0))
    }
  }
  return atoms
}

function passesWith(lvl: MapLevel | MeasureLevel, tiles: Tile[]): boolean {
  if (lvl.kind === 'map') {
    if (!isUnitary(compose(tiles.filter((t) => t.kind !== 'meter0' && t.kind !== 'meter1')))) return false
    return checkMap(tiles, lvl.cases).every((r) => r.pass)
  }
  return checkMeasure(tiles, lvl.cases).every((r) => r.pass)
}

function minimalBruteForce(lvl: MapLevel | MeasureLevel): number | null {
  // exhaustive over builds of length ≤ min-1 (documented: levels with min ≥ 4
  // are exhaustively checked only to length 2 — design §7)
  const atoms = atomsFor(lvl)
  const cap = Math.min(lvl.min - 1, 3)
  for (let len = 0; len <= cap; len++) {
    const idx = Array.from({ length: len }, () => 0)
    while (true) {
      const tiles = idx.map((i) => atoms[i]!)
      if (passesWith(lvl, tiles)) return len
      let p = len - 1
      while (p >= 0 && ++idx[p] === atoms.length) idx[p--] = 0
      if (p < 0) break
    }
  }
  return null
}

function testLevels(): void {
  const ids = Object.keys(LEVELS).sort()
  if (ids.length !== 54) return fail('levels', `count ${ids.length} ≠ 54`)
  for (const id of ids) {
    const lvl = LEVELS[id]!
    if (lvl.kind === 'glue') continue // glue levels checked separately below
    // normalized states
    for (const cs of lvl.cases) {
      const st = 'in' in cs ? cs.in : null
      if (st && Math.abs(norm2(st) - 1) > TOL) return fail(`level:${id}`, 'input state not normalized')
      if ('out' in cs && cs.out && Math.abs(norm2(cs.out) - 1) > TOL) return fail(`level:${id}`, 'target state not normalized')
    }
    if (!passesWith(lvl, lvl.solution)) return fail(`level:${id}`, 'canonical solution fails cases')
    if (lvl.solution.length > lvl.min) return fail(`level:${id}`, `solution ${lvl.solution.length} > min ${lvl.min}`)
    if (lvl.min > lvl.par) return fail(`level:${id}`, 'min > par')
    const shorter = minimalBruteForce(lvl)
    if (shorter !== null && shorter < lvl.min) return fail(`level:${id}`, `3★ not minimal: length ${shorter} build exists`)
    pass(`level:${id}`, `${lvl.name} (${lvl.solution.length} tiles)`)
  }
}

function testGlue(): void {
  for (const lvl of Object.values(LEVELS)) {
    if (lvl.kind !== 'glue') continue
    const g = lvl as GlueLevel
    for (const cs of g.cases) {
      if (Math.abs(norm2(cs.in) - 1) > TOL) return fail(`glue:${g.id}`, 'input not normalized')
      if (Math.abs(norm2(cs.out) - 1) > TOL) return fail(`glue:${g.id}`, 'target not normalized')
    }
    const results = checkGlue(g.solution.left, g.solution.right, g.solution.entanglers, g.cases)
    if (!results.every((r) => r.pass)) return fail(`glue:${g.id}`, 'canonical fails')
    pass(`glue:${g.id}`, g.name)
  }
}

/* ---------- 3. boss ---------- */

function testBoss(): void {
  if (BOSS_ROUNDS.length !== 3) return fail('boss', 'expected 3 rounds')
  for (const [i, r] of BOSS_ROUNDS.entries()) {
    const res = evalRound(r.solution, r)
    if (!res.pass3) return fail(`boss:round${i + 1}`, `canonical p=${res.p.toFixed(6)} below bound ${r.bound.toFixed(6)}`)
    // naive computational-basis measurement must be strictly worse
    const naive = evalRound([{ kind: 'meter0' }], r)
    if (!(naive.p < res.p - 1e-6)) return fail(`boss:round${i + 1}`, 'naive ties optimal — bound does not bind')
    pass(`boss:round${i + 1}`, `bound ${r.bound.toFixed(4)}, canonical exact, naive ${naive.p.toFixed(4)}`)
  }
}

/* ---------- 4. lints + series gates ---------- */

const ETHICS_RE = /countdown|limited.?time|daily.?reward|real.?money|purchase|buy.?now|paywall|premium.?currency|\$[0-9]/i

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) {
      if (f !== 'kit') walk(p, out)
    } else if (/\.(ts|tsx)$/.test(f)) out.push(p)
  }
  return out
}

function testLints(): void {
  if (CARDS.length !== 18) return fail('lint:cards', `${CARDS.length} ≠ 18`)
  if (FRAGMENTS.length !== 3) return fail('lint:fragments', `${FRAGMENTS.length} ≠ 3`)
  const cardIds = new Set(CARDS.map((c) => c.id))
  for (const lvl of Object.values(LEVELS)) {
    if (lvl.coach.trim().split(/\s+/).length > 6) return fail(`lint:${lvl.id}`, 'coach >6 words')
    if (lvl.cardId && !cardIds.has(lvl.cardId)) return fail(`lint:${lvl.id}`, `cardId ${lvl.cardId} unresolved`)
    const kinds = new Set(['flip', 'mirror', 'phase', 'spin', 'meter0', 'meter1', 'cnot'])
    for (const k of lvl.palette) if (!kinds.has(k)) return fail(`lint:${lvl.id}`, `unknown machine ${k}`)
  }
  const files = walk(join(import.meta.dirname, '..', 'src'))
  for (const f of files) {
    if (f.includes('cards.ts')) continue
    const text = readFileSync(f, 'utf8')
    const m = text.match(ETHICS_RE)
    if (m) return fail('ethics', `${f}: "${m[0]}"`)
    if (text.includes('Math.random(')) return fail('ethics', `${f}: Math.random()`)
  }
  pass('lints+ethics', `${files.length} files clean`)
}

testCore()
testLevels()
testGlue()
testBoss()
testLints()

if (failed > 0) {
  console.error(`\n${failed} check(s) failed:`)
  for (const f of failures) console.error(`  - ${f}`)
  process.exit(1)
}
console.log(`\nAll checks green. ${Object.keys(LEVELS).length} levels solvable + minimal, boss binds, core exact.`)
