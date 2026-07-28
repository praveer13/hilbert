import type { Tile } from './hilbert'
import type { MachineKind, MapCase, MeasureCase } from './checker'
export type { Tile } from './hilbert'

/**
 * VECTO 2: HILBERT level contracts (design §4).
 * Every level ships a canonical `solution` the harness simulates to pass
 * all cases within 1e-9, plus 3★ minimality by brute-force search.
 */

export interface BaseLevel {
  id: string
  zone: 1 | 2 | 3 | 4 | 5 | 6
  name: string
  goal: string
  /** coach mark, ≤ 6 words (harness lints) */
  coach: string
  finale?: boolean
  cardId?: string
  par: number
  min: number
}

export interface MapLevel extends BaseLevel {
  kind: 'map'
  palette: MachineKind[]
  cases: MapCase[]
  solution: Tile[]
}

export interface MeasureLevel extends BaseLevel {
  kind: 'measure'
  palette: MachineKind[]
  cases: MeasureCase[]
  solution: Tile[]
}

export interface GlueLevel extends BaseLevel {
  kind: 'glue'
  palette: MachineKind[]
  cases: MapCase[]
  solution: { left: Tile[]; right: Tile[]; entanglers: Tile[] }
}

export type HLevel = MapLevel | MeasureLevel | GlueLevel

/** compact complex literal for level tables */
const c = (re: number, im = 0): { re: number; im: number } => ({ re, im })

export const LEVELS: Record<string, HLevel> = {
  '1-1': {
    id: '1-1', zone: 1, name: 'Two Arrows', cardId: 'z1-1',
    goal: 'Swap the two arrows.', coach: 'One tile swaps arrows.',
    kind: 'map',
    palette: ['flip'],
    cases: [{ in: [c(1), c(0)], out: [c(0), c(1)] }],
    par: 1, min: 1,
    solution: [{ kind: 'flip' }],
  },
}
