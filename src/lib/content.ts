/**
 * HILBERT content catalog — zone metadata + level helpers.
 * Level ids 'z-n' (6 zones × 9) + 'boss'.
 */

export interface ZoneMeta {
  id: number
  name: string
  accent: string
  tagline: string
  gateLabel: string | null
}

export const ZONES: ZoneMeta[] = [
  { id: 1, name: 'Two Arrows', accent: '#3DFFA2', tagline: 'Arrows have a shadow-angle too.', gateLabel: null },
  { id: 2, name: 'Alignment', accent: '#22D3EE', tagline: 'The meter says how parallel.', gateLabel: 'Clear Two Arrows to open' },
  { id: 3, name: 'The Notebook', accent: '#8B5CF6', tagline: 'The game writes your moves.', gateLabel: 'Clear Alignment to open' },
  { id: 4, name: 'Length-Keepers', accent: '#FFB020', tagline: 'The budget never changes.', gateLabel: 'Clear The Notebook to open' },
  { id: 5, name: 'Real Readings', accent: '#FF2E93', tagline: 'Meters read only real numbers.', gateLabel: 'Clear Length-Keepers to open' },
  { id: 6, name: 'Two Grids', accent: '#FF6B4A', tagline: 'Glue two disks into four arrows.', gateLabel: 'Clear Real Readings to open' },
]

export interface LevelStateLike {
  stars: number
  completed: boolean
}

type LevelsLike = Record<string, LevelStateLike | undefined>

const cleared = (id: string, levels: LevelsLike): boolean => !!levels[id]?.completed

export const zoneOf = (levelId: string): number => parseInt(levelId.split('-')[0] ?? '1', 10)

export const isZoneOpen = (zone: number, levels: LevelsLike): boolean =>
  zone <= 1 || cleared(`${zone - 1}-9`, levels)

export const isBossOpen = (levels: LevelsLike): boolean =>
  [1, 2, 3, 4, 5, 6].every((z) => cleared(`${z}-9`, levels))

export const isLevelUnlocked = (id: string, levels: LevelsLike): boolean => {
  if (id === 'boss') return isBossOpen(levels)
  const [zs, ns] = id.split('-')
  const z = Number(zs)
  const n = Number(ns)
  if (!z || !n || z < 1 || z > 6 || n < 1 || n > 9) return false
  if (!isZoneOpen(z, levels)) return false
  if (n === 9) return [1, 2, 3, 4, 5, 6, 7, 8].every((i) => cleared(`${z}-${i}`, levels))
  if (n === 1) return true
  return cleared(`${z}-${n - 1}`, levels)
}

export const zoneStars = (zone: number, levels: LevelsLike): number =>
  [1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((s, i) => s + (levels[`${zone}-${i}`]?.stars ?? 0), 0)

export const TOTAL_STARS = 54 * 3 + 3

export const countStars = (levels: LevelsLike): number =>
  Object.values(levels).reduce((n, l) => n + (l?.stars ?? 0), 0)
