/**
 * Result payload shared by Bench (producer) and Results page (consumer).
 * Series shape, sessionStorage handoff.
 */

export interface ResultPayload {
  levelId: string
  levelName: string
  zone: number
  stars: number
  gearsEarned: number
  xpEarned: number
  firstClear: boolean
  cardId?: string
  cardDuplicate?: boolean
  chapterComplete?: boolean
  nextLevelId: string | null
  boss?: boolean
  tryAgain?: boolean
  coachLine?: string
  xpBefore: number
  xpAfter: number
  /** the winning build as tile kind strings (notebook receipt, design §8) */
  solutionTiles: string[]
  /** boss rounds detail (boss only): p vs bound per round */
  rounds?: { name: string; p: number; bound: number }[]
}

const RESULT_KEY = 'hilbert-result-v1'

export function saveResult(p: ResultPayload): void {
  try {
    sessionStorage.setItem(RESULT_KEY, JSON.stringify(p))
  } catch {
    /* private mode */
  }
}

export function loadResult(): ResultPayload | null {
  try {
    const raw = sessionStorage.getItem(RESULT_KEY)
    if (!raw) return null
    return JSON.parse(raw) as ResultPayload
  } catch {
    return null
  }
}
