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
    id: '1-1', zone: 1, name: 'Two Arrows',
  cardId: 'z1-1',
    goal: 'Swap the two arrows.',
    coach: 'One tile swaps arrows.',
    kind: 'map',
    palette: ['flip'],
    cases: [
      { in: [c(1), c(0)], out: [c(0), c(1)] },
      { in: [c(0), c(1)], out: [c(1), c(0)] }
    ],
    par: 2, min: 1,
    solution: [{ kind: 'flip' }],
  },
  '1-2': {
    id: '1-2', zone: 1, name: 'Shadow Tick',
    goal: 'Turn the second arrow a quarter turn.',
    coach: 'Phase changes the shadow-angle.',
    kind: 'map',
    palette: ['phase'],
    cases: [
      { in: [c(1), c(0)], out: [c(1), c(0)] },
      { in: [c(0.707106781187), c(0,0.707106781187)], out: [c(0.707106781187), c(-0.707106781187)] }
    ],
    par: 2, min: 1,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }],
  },
  '1-3': {
    id: '1-3', zone: 1, name: 'Pour',
    goal: 'Pour half the first arrow into the second.',
    coach: 'Spin pours between arrows.',
    kind: 'map',
    palette: ['spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0.707106781187)] }
    ],
    par: 2, min: 1,
    solution: [{ kind: 'spin', theta: Math.PI / 4 }],
  },
  '1-4': {
    id: '1-4', zone: 1, name: 'Mirror',
  cardId: 'z1-2',
    goal: 'Split the arrow into two.',
    coach: 'Mirror splits one arrow.',
    kind: 'map',
    palette: ['mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0.707106781187)] }
    ],
    par: 2, min: 1,
    solution: [{ kind: 'mirror' }],
  },
  '1-5': {
    id: '1-5', zone: 1, name: 'Mirror Shadow',
    goal: 'Give the mirror a shadow-turn.',
    coach: 'Mirror, then phase.',
    kind: 'map',
    palette: ['mirror', 'phase'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '1-6': {
    id: '1-6', zone: 1, name: 'Spin Shadow',
    goal: 'Pour, then turn the shadow.',
    coach: 'Spin, then phase.',
    kind: 'map',
    palette: ['spin', 'phase'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'spin', theta: Math.PI / 4 }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '1-7': {
    id: '1-7', zone: 1, name: 'Quarter Shadow',
    goal: 'Tilt the shadow by a quarter.',
    coach: 'Mirror, then phase.',
    kind: 'map',
    palette: ['mirror', 'phase'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0.5,0.5)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 4 }],
  },
  '1-8': {
    id: '1-8', zone: 1, name: 'Mirror Shadow Pair',
    goal: 'Mirror then phase two arrows.',
    coach: 'Mirror, then phase.',
    kind: 'map',
    palette: ['mirror', 'phase'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(1), c(0)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '1-9': {
    id: '1-9', zone: 1, name: 'Shadow Dance',
  cardId: 'z1-3',
    goal: 'Two shadows, two spins.',
    coach: 'Phase, spin, phase.',
    kind: 'map',
    palette: ['phase', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.5,-0.5), c(-0.5,0.5)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }, { kind: 'spin', theta: Math.PI / 4 }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '2-1': {
    id: '2-1', zone: 2, name: 'Alignment Flip',
  cardId: 'z2-1',
    goal: 'Make the arrows point opposite.',
    coach: 'Phase flips the alignment.',
    kind: 'map',
    palette: ['phase'],
    cases: [
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.707106781187), c(-0.707106781187)] }
    ],
    par: 2, min: 1,
    solution: [{ kind: 'phase', theta: Math.PI }],
  },
  '2-2': {
    id: '2-2', zone: 2, name: 'Mirror Shadow Pair',
    goal: 'Mirror then phase two arrows.',
    coach: 'Mirror, then phase.',
    kind: 'map',
    palette: ['mirror', 'phase'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(1), c(0)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '2-3': {
    id: '2-3', zone: 2, name: 'Mirror Shadow',
    goal: 'Give the mirror a shadow-turn.',
    coach: 'Mirror, then phase.',
    kind: 'map',
    palette: ['mirror', 'phase'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '2-4': {
    id: '2-4', zone: 2, name: 'Spin Mirror',
    goal: 'Tip |+⟩ to |−⟩ while |0⟩ stays.',
    coach: 'Spin, then mirror.',
    kind: 'map',
    palette: ['spin', 'mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(1), c(0)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.707106781187), c(-0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'spin', theta: Math.PI / 4 }, { kind: 'mirror' }],
  },
  '2-5': {
    id: '2-5', zone: 2, name: 'Mirror Spin',
    goal: 'Mirror |0⟩ to |+⟩, keep |+⟩.',
    coach: 'Mirror, then spin.',
    kind: 'map',
    palette: ['mirror', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0), c(1)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.707106781187), c(0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'spin', theta: Math.PI / 4 }],
  },
  '2-6': {
    id: '2-6', zone: 2, name: 'Mirror Spin 2',
    goal: 'Mirror then spin two arrows.',
    coach: 'Mirror, then spin.',
    kind: 'map',
    palette: ['mirror', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(-1), c(0)] },
      { in: [c(0.707106781187), c(-0.707106781187)], out: [c(-0.707106781187), c(-0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'spin', theta: 3 * Math.PI / 4 }],
  },
  '2-7': {
    id: '2-7', zone: 2, name: 'Triple Turn',
  cardId: 'z2-2',
    goal: 'Three dials line two arrows up.',
    coach: 'Phase, spin, phase.',
    kind: 'map',
    palette: ['phase', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.866025403784), c(0,0.5)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.612372435696,-0.353553390593), c(-0.612372435696,0.353553390593)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }, { kind: 'spin', theta: Math.PI / 6 }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '2-8': {
    id: '2-8', zone: 2, name: 'Tilted Triple',
    goal: 'Three dials tilt the alignment.',
    coach: 'Phase, spin, phase.',
    kind: 'map',
    palette: ['phase', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0.353553390593,0.612372435696)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.25,-0.433012701892), c(0,0.866025403784)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 3 }, { kind: 'spin', theta: Math.PI / 4 }, { kind: 'phase', theta: Math.PI / 3 }],
  },
  '2-9': {
    id: '2-9', zone: 2, name: 'Mirror Sandwich',
  cardId: 'z2-3',
    goal: 'Mirror the alignment twice.',
    coach: 'Phase, mirror, phase.',
    kind: 'map',
    palette: ['phase', 'mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.5,0.5), c(0.5,0.5)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }, { kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '3-1': {
    id: '3-1', zone: 3, name: 'Your State',
  cardId: 'z3-1',
    goal: 'Write your state after spin and phase.',
    coach: 'Spin, then phase.',
    kind: 'map',
    palette: ['spin', 'phase'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'spin', theta: Math.PI / 4 }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '3-2': {
    id: '3-2', zone: 3, name: 'Mirror State',
    goal: 'Write your state after mirror and phase.',
    coach: 'Mirror, then phase.',
    kind: 'map',
    palette: ['mirror', 'phase'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '3-3': {
    id: '3-3', zone: 3, name: 'Mirror Shadow Pair',
    goal: 'Mirror then phase two arrows.',
    coach: 'Mirror, then phase.',
    kind: 'map',
    palette: ['mirror', 'phase'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(1), c(0)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '3-4': {
    id: '3-4', zone: 3, name: 'Three Moves',
  cardId: 'z3-2',
    goal: 'Write a three-move state.',
    coach: 'Phase, spin, phase.',
    kind: 'map',
    palette: ['phase', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.5,-0.5), c(-0.5,0.5)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }, { kind: 'spin', theta: Math.PI / 4 }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '3-5': {
    id: '3-5', zone: 3, name: 'Bra Mirror',
    goal: 'Mirror the ket, turn it, mirror back.',
    coach: 'Bra is the mirror ket.',
    kind: 'map',
    palette: ['phase', 'mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.5,0.5), c(0.5,-0.5)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.707106781187), c(0.707106781187)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }, { kind: 'mirror' }],
  },
  '3-6': {
    id: '3-6', zone: 3, name: 'Spin Mirror Path',
    goal: 'Spin then mirror across two paths.',
    coach: 'Spin, then mirror.',
    kind: 'map',
    palette: ['spin', 'mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(1), c(0)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.707106781187), c(-0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'spin', theta: Math.PI / 4 }, { kind: 'mirror' }],
  },
  '3-7': {
    id: '3-7', zone: 3, name: 'Mirror Spin Path',
    goal: 'Mirror then spin across two paths.',
    coach: 'Mirror, then spin.',
    kind: 'map',
    palette: ['mirror', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0), c(1)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.707106781187), c(0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'spin', theta: Math.PI / 4 }],
  },
  '3-8': {
    id: '3-8', zone: 3, name: 'Phase Spin Path',
    goal: 'Phase then spin across two paths.',
    coach: 'Phase, then spin.',
    kind: 'map',
    palette: ['phase', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.5,-0.5), c(0.5,0.5)] }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }, { kind: 'spin', theta: Math.PI / 4 }],
  },
  '3-9': {
    id: '3-9', zone: 3, name: 'Phase Mirror Path',
  cardId: 'z3-3',
    goal: 'Phase, mirror, phase across two paths.',
    coach: 'Phase, mirror, phase.',
    kind: 'map',
    palette: ['phase', 'mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.5,0.5), c(0.5,0.5)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }, { kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '4-1': {
    id: '4-1', zone: 4, name: 'Keep Length',
  cardId: 'z4-1',
    goal: 'Do not change the arrow budget.',
    coach: 'Phase, mirror, phase.',
    kind: 'map',
    palette: ['phase', 'mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.5,0.5), c(0.5,0.5)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }, { kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '4-2': {
    id: '4-2', zone: 4, name: 'Bra-Sum Keeper',
    goal: 'A ket-bra machine keeps length.',
    coach: 'Mirror, phase, mirror.',
    kind: 'map',
    palette: ['phase', 'mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.5,0.5), c(0.5,-0.5)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.707106781187), c(0.707106781187)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }, { kind: 'mirror' }],
  },
  '4-3': {
    id: '4-3', zone: 4, name: 'Z-Y-Z Keeper',
    goal: 'Three dials keep the budget.',
    coach: 'Phase, spin, phase.',
    kind: 'map',
    palette: ['phase', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.5,-0.5), c(-0.5,0.5)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }, { kind: 'spin', theta: Math.PI / 4 }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '4-4': {
    id: '4-4', zone: 4, name: 'Tilted Keeper',
    goal: 'Three dials keep the budget.',
    coach: 'Phase, spin, phase.',
    kind: 'map',
    palette: ['phase', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0.353553390593,0.612372435696)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.25,-0.433012701892), c(0,0.866025403784)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 3 }, { kind: 'spin', theta: Math.PI / 4 }, { kind: 'phase', theta: Math.PI / 3 }],
  },
  '4-5': {
    id: '4-5', zone: 4, name: 'Mirror Sandwich Keeper',
  cardId: 'z4-2',
    goal: 'Mirror sandwich keeps length.',
    coach: 'Mirror, phase, mirror.',
    kind: 'map',
    palette: ['phase', 'mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.853553390593,0.353553390593), c(0.146446609407,-0.353553390593)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.707106781187), c(0.707106781187)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 4 }, { kind: 'mirror' }],
  },
  '4-6': {
    id: '4-6', zone: 4, name: 'Offset Keeper',
    goal: 'Phase, mirror, phase keep length.',
    coach: 'Phase, mirror, phase.',
    kind: 'map',
    palette: ['phase', 'mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.853553390593,0.353553390593), c(0.353553390593,0.146446609407)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 4 }, { kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '4-7': {
    id: '4-7', zone: 4, name: 'Mixed Keeper',
    goal: 'Mirror, phase, spin keep length.',
    coach: 'Mirror, phase, spin.',
    kind: 'map',
    palette: ['mirror', 'phase', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.5,-0.5), c(0.5,0.5)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.707106781187), c(0.707106781187)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }, { kind: 'spin', theta: Math.PI / 4 }],
  },
  '4-8': {
    id: '4-8', zone: 4, name: 'Three Inputs',
  cardId: 'z4-3',
    goal: 'Keep length across three arrows.',
    coach: 'Phase, mirror, phase.',
    kind: 'map',
    palette: ['phase', 'mirror', 'spin'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.5,0.5), c(0.5,0.5)] },
      { in: [c(0.707106781187), c(-0.707106781187)], out: [c(0.5,-0.5), c(-0.5,0.5)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }, { kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '4-9': {
    id: '4-9', zone: 4, name: 'Three Shadow Keeper',
    goal: 'Three dials keep three budgets.',
    coach: 'Phase, mirror, phase.',
    kind: 'map',
    palette: ['phase', 'mirror'],
    cases: [
      { in: [c(1), c(0)], out: [c(0.707106781187), c(0,0.707106781187)] },
      { in: [c(0.707106781187), c(0.707106781187)], out: [c(0.5,0.5), c(0.5,0.5)] },
      { in: [c(0.707106781187), c(0,0.707106781187)], out: [c(0), c(0,1)] }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 2 }, { kind: 'mirror' }, { kind: 'phase', theta: Math.PI / 2 }],
  },
  '5-1': {
    id: '5-1', zone: 5, name: 'Meter Zero',
  cardId: 'z5-1',
    goal: 'Read the probability at |0⟩.',
    coach: 'Mirror, then meter.',
    kind: 'measure',
    palette: ['mirror', 'meter0'],
    cases: [
      { in: [c(1), c(0)], p: 0.5 }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'meter0' }],
  },
  '5-2': {
    id: '5-2', zone: 5, name: 'Spin Meter',
    goal: 'Spin then read |0⟩.',
    coach: 'Spin, then meter.',
    kind: 'measure',
    palette: ['spin', 'meter0'],
    cases: [
      { in: [c(1), c(0)], p: 0.5 }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'spin', theta: Math.PI / 4 }, { kind: 'meter0' }],
  },
  '5-3': {
    id: '5-3', zone: 5, name: 'Meter One',
  cardId: 'z5-2',
    goal: 'Read the probability at |1⟩.',
    coach: 'Mirror, then meter.',
    kind: 'measure',
    palette: ['mirror', 'meter1'],
    cases: [
      { in: [c(1), c(0)], p: 0.5 }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'mirror' }, { kind: 'meter1' }],
  },
  '5-4': {
    id: '5-4', zone: 5, name: 'Spin Meter One',
    goal: 'Spin then read |1⟩.',
    coach: 'Spin, then meter.',
    kind: 'measure',
    palette: ['spin', 'meter1'],
    cases: [
      { in: [c(1), c(0)], p: 0.5 }
    ],
    par: 3, min: 2,
    solution: [{ kind: 'spin', theta: Math.PI / 4 }, { kind: 'meter1' }],
  },
  '5-5': {
    id: '5-5', zone: 5, name: 'Two-Case Meter',
  cardId: 'z5-3',
    goal: 'Two inputs, one meter read.',
    coach: 'Spin, phase, meter.',
    kind: 'measure',
    palette: ['spin', 'phase', 'meter0'],
    cases: [
      { in: [c(1), c(0)], p: 0.5 },
      { in: [c(0.707106781187), c(0,0.707106781187)], p: 0.25 }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: -Math.PI / 6 }, { kind: 'spin', theta: Math.PI / 4 }, { kind: 'meter0' }],
  },
  '5-6': {
    id: '5-6', zone: 5, name: 'Two-Case One',
    goal: 'Two inputs, meter at |1⟩.',
    coach: 'Spin, phase, meter.',
    kind: 'measure',
    palette: ['spin', 'phase', 'meter1'],
    cases: [
      { in: [c(1), c(0)], p: 0.5 },
      { in: [c(0.707106781187), c(0,0.707106781187)], p: 0.25 }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 6 }, { kind: 'spin', theta: Math.PI / 4 }, { kind: 'meter1' }],
  },
  '5-7': {
    id: '5-7', zone: 5, name: 'Three-Case Meter',
    goal: 'Three inputs, one meter read.',
    coach: 'Spin, phase, meter.',
    kind: 'measure',
    palette: ['spin', 'phase', 'meter0'],
    cases: [
      { in: [c(1), c(0)], p: 0.5 },
      { in: [c(0.707106781187), c(0.707106781187)], p: 0.0669872981077806 },
      { in: [c(0.707106781187), c(0,0.707106781187)], p: 0.25 }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: -Math.PI / 6 }, { kind: 'spin', theta: Math.PI / 4 }, { kind: 'meter0' }],
  },
  '5-8': {
    id: '5-8', zone: 5, name: 'Three-Case One',
    goal: 'Three inputs, meter at |1⟩.',
    coach: 'Spin, phase, meter.',
    kind: 'measure',
    palette: ['spin', 'phase', 'meter1'],
    cases: [
      { in: [c(1), c(0)], p: 0.5 },
      { in: [c(0.707106781187), c(0.707106781187)], p: 0.933012701892219 },
      { in: [c(0.707106781187), c(0,0.707106781187)], p: 0.25 }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 6 }, { kind: 'spin', theta: Math.PI / 4 }, { kind: 'meter1' }],
  },
  '5-9': {
    id: '5-9', zone: 5, name: 'Mirror Meter',
    goal: 'Mirror then meter three inputs.',
    coach: 'Mirror, spin, meter.',
    kind: 'measure',
    palette: ['phase', 'spin', 'meter0'],
    cases: [
      { in: [c(1), c(0)], p: 0.5 },
      { in: [c(0.707106781187), c(0.707106781187)], p: 0.146446609406726 },
      { in: [c(0.707106781187), c(0,0.707106781187)], p: 0.853553390593274 }
    ],
    par: 4, min: 3,
    solution: [{ kind: 'phase', theta: Math.PI / 4 }, { kind: 'spin', theta: Math.PI / 4 }, { kind: 'meter0' }],
  },
  '6-1': {
    id: '6-1', zone: 6, name: 'Entangler',
  cardId: 'z6-1',
    goal: 'Entangle two grids.',
    coach: 'CNOT swaps |10⟩ and |11⟩.',
    kind: 'glue',
    palette: ['cnot'],
    cases: [
      { in: [c(0), c(0), c(1), c(0)], out: [c(0), c(0), c(0), c(1)] }
    ],
    par: 2, min: 1,
    solution: { left: [], right: [], entanglers: [{ kind: 'cnot' }] },
  },
  '6-2': {
    id: '6-2', zone: 6, name: 'Flip Control',
    goal: 'Flip the left grid before CNOT.',
    coach: 'Flip left, then CNOT.',
    kind: 'glue',
    palette: ['flip', 'cnot'],
    cases: [
      { in: [c(0), c(0), c(1), c(0)], out: [c(1), c(0), c(0), c(0)] }
    ],
    par: 3, min: 2,
    solution: { left: [{ kind: 'flip' }], right: [], entanglers: [{ kind: 'cnot' }] },
  },
  '6-3': {
    id: '6-3', zone: 6, name: 'Phase Control',
    goal: 'Phase the left grid before CNOT.',
    coach: 'Phase left, then CNOT.',
    kind: 'glue',
    palette: ['phase', 'cnot'],
    cases: [
      { in: [c(0), c(0), c(1), c(0)], out: [c(0), c(0), c(0), c(0,1)] }
    ],
    par: 3, min: 2,
    solution: { left: [{ kind: 'phase', theta: Math.PI / 2 }], right: [], entanglers: [{ kind: 'cnot' }] },
  },
  '6-4': {
    id: '6-4', zone: 6, name: 'Mirror Control',
    goal: 'Mirror the left grid before CNOT.',
    coach: 'Mirror left, then CNOT.',
    kind: 'glue',
    palette: ['mirror', 'cnot'],
    cases: [
      { in: [c(1), c(0), c(0), c(0)], out: [c(0.707106781187), c(0), c(0), c(0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: { left: [{ kind: 'mirror' }], right: [], entanglers: [{ kind: 'cnot' }] },
  },
  '6-5': {
    id: '6-5', zone: 6, name: 'Flip Target',
  cardId: 'z6-2',
    goal: 'Flip the right grid around CNOT.',
    coach: 'Flip right with CNOT.',
    kind: 'glue',
    palette: ['flip', 'cnot'],
    cases: [
      { in: [c(1), c(0), c(0), c(0)], out: [c(0), c(1), c(0), c(0)] },
      { in: [c(0), c(0), c(1), c(0)], out: [c(0), c(0), c(1), c(0)] }
    ],
    par: 3, min: 2,
    solution: { left: [], right: [{ kind: 'flip' }], entanglers: [{ kind: 'cnot' }] },
  },
  '6-6': {
    id: '6-6', zone: 6, name: 'Two CNOTs',
    goal: 'Two CNOTs undo each other.',
    coach: 'CNOT, then CNOT.',
    kind: 'glue',
    palette: ['cnot'],
    cases: [
      { in: [c(0), c(0), c(1), c(0)], out: [c(0), c(0), c(1), c(0)] }
    ],
    par: 3, min: 2,
    solution: { left: [], right: [], entanglers: [{ kind: 'cnot' }, { kind: 'cnot' }] },
  },
  '6-7': {
    id: '6-7', zone: 6, name: 'Mirror Target',
  cardId: 'z6-3',
    goal: 'Mirror the right grid around CNOT.',
    coach: 'Mirror right with CNOT.',
    kind: 'glue',
    palette: ['mirror', 'cnot'],
    cases: [
      { in: [c(1), c(0), c(0), c(0)], out: [c(0.707106781187), c(0.707106781187), c(0), c(0)] },
      { in: [c(0), c(0), c(1), c(0)], out: [c(0), c(0), c(0.707106781187), c(0.707106781187)] }
    ],
    par: 3, min: 2,
    solution: { left: [], right: [{ kind: 'mirror' }], entanglers: [{ kind: 'cnot' }] },
  },
  '6-8': {
    id: '6-8', zone: 6, name: 'Mirror Both',
    goal: 'Mirror both grids before CNOT.',
    coach: 'Mirror both, then CNOT.',
    kind: 'glue',
    palette: ['mirror', 'cnot'],
    cases: [
      { in: [c(1), c(0), c(0), c(0)], out: [c(0.5), c(0.5), c(0.5), c(0.5)] },
      { in: [c(0), c(0), c(1), c(0)], out: [c(0.5), c(0.5), c(-0.5), c(-0.5)] }
    ],
    par: 4, min: 3,
    solution: { left: [{ kind: 'mirror' }], right: [{ kind: 'mirror' }], entanglers: [{ kind: 'cnot' }] },
  },
  '6-9': {
    id: '6-9', zone: 6, name: 'Phase Both',
    goal: 'Phase both grids before CNOT.',
    coach: 'Phase both, then CNOT.',
    kind: 'glue',
    palette: ['phase', 'cnot'],
    cases: [
      { in: [c(1), c(0), c(0), c(0)], out: [c(1), c(0), c(0), c(0)] },
      { in: [c(0), c(0), c(1), c(0)], out: [c(0), c(0), c(0), c(0,1)] }
    ],
    par: 4, min: 3,
    solution: { left: [{ kind: 'phase', theta: Math.PI / 2 }], right: [{ kind: 'phase', theta: Math.PI / 2 }], entanglers: [{ kind: 'cnot' }] },
  },
}