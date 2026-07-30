import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Lightbulb, X } from 'lucide-react'
import { cn } from '@/kit/lib'
import { haptics } from '@/kit/lib'
import { sfx } from '@/kit/lib'
import { applyThemeToDom, GRIDVERSE_BASE } from '@/kit'
import { NeonButton, TopBar, Chip, Toast } from '@/kit/ui'
import { useGameStore } from '@/store'
import { LEVELS, type HLevel, type MapLevel, type MeasureLevel, type GlueLevel } from '@/game/levels'
import { ZONES } from '@/lib/content'
import { saveResult, type ResultPayload } from '@/lib/results'
import {
  checkMap,
  checkMeasure,
  checkGlue,
  type CaseResult,
  type MachineKind,
} from '@/game/checker'
import { BOSS_ROUNDS, evalRound, bossStars, type BossResult } from '@/game/boss'
import {
  cabs,
  compose,
  composeLeft,
  composeRight,
  DIAL_STEPS,
  inner,
  matMul,
  matVec,
  norm2,
  tileMat,
  type State,
  type Tile,
} from '@/game/hilbert'
import ArrowBench from '@/components/ArrowBench.tsx'
import MachineTile from '@/components/MachineTile.tsx'
import OnboardCoach, { coachSeen, markCoachSeen } from '@/components/OnboardCoach.tsx'

const SOLUTIONS_KEY = 'hilbert-solutions-v1'

const BENCH_STEPS = [
  { text: 'Tap a machine to add.', selector: '[data-coach="tray"]' },
  { text: 'Watch the arrows change.', selector: '[data-coach="bench"]' },
  { text: 'Then Submit.', selector: '[data-coach="submit"]' },
]

function saveSolution(levelId: string, tiles: Tile[]) {
  try {
    const raw = localStorage.getItem(SOLUTIONS_KEY) ?? '{}'
    const map = JSON.parse(raw) as Record<string, string[]>
    map[levelId] = tiles.map((t) => JSON.stringify(t))
    localStorage.setItem(SOLUTIONS_KEY, JSON.stringify(map))
  } catch {
    /* private mode */
  }
}

const GLYPHS: Record<MachineKind, string> = {
  flip: 'X',
  mirror: '◐',
  phase: '↻',
  spin: '⟲',
  meter0: '▣',
  meter1: '▣',
  cnot: '⊠',
}

function tileFromKind(kind: MachineKind): Tile {
  if (kind === 'phase' || kind === 'spin') return { kind, theta: 0 }
  return { kind }
}

function noMeter(t: Tile): boolean {
  return t.kind !== 'meter0' && t.kind !== 'meter1'
}

function quantize(theta: number): number {
  const step = (2 * Math.PI) / DIAL_STEPS
  let k = Math.round(theta / step)
  k = ((k % DIAL_STEPS) + DIAL_STEPS) % DIAL_STEPS
  if (k > DIAL_STEPS / 2) k -= DIAL_STEPS
  return k * step
}

function nextLevelId(levelId: string): string | null {
  if (levelId === 'boss') return null
  const [zs, ns] = levelId.split('-')
  const z = Number(zs)
  const n = Number(ns)
  if (!z || !n) return null
  if (n < 9) return `${z}-${n + 1}`
  if (z < 6) return `${z + 1}-1`
  return 'boss'
}

function zoneAccent(levelId: string): string {
  if (levelId === 'boss') return '#FFD166'
  const z = Number(levelId.split('-')[0])
  return ZONES.find((x) => x.id === z)?.accent ?? GRIDVERSE_BASE.accent
}

function stageStatesFor(
  level: HLevel | null,
  pipeline: Tile[],
  lanes: { left: Tile[]; right: Tile[]; entanglers: Tile[] },
  input: State,
): State[] {
  if (!level) return [input]
  if (level.kind === 'glue') {
    let u = matMul(composeLeft(lanes.left.filter(noMeter)), composeRight(lanes.right.filter(noMeter)))
    for (const e of lanes.entanglers.filter(noMeter)) u = matMul(compose([e]), u)
    return [input, matVec(u, input)]
  }
  const ops = pipeline.filter(noMeter)
  const states: State[] = [input]
  let acc = input
  for (const t of ops) {
    acc = matVec(tileMat(t), acc)
    states.push(acc)
  }
  return states
}

export default function Bench() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const rawLevelId = params.get('level') ?? useGameStore.getState().currentLevel

  const storeLevels = useGameStore((s) => s.levels)
  const gears = useGameStore((s) => s.gears)
  const xp = useGameStore((s) => s.xp)
  const completeLevel = useGameStore((s) => s.completeLevel)
  const unlockCard = useGameStore((s) => s.unlockCard)
  const setCurrentLevel = useGameStore((s) => s.setCurrentLevel)

  const levelId = rawLevelId === 'boss' || LEVELS[rawLevelId] ? rawLevelId : null
  const isBoss = levelId === 'boss'
  const level = useMemo(() => (isBoss ? null : LEVELS[levelId ?? '']), [isBoss, levelId])

  const [pipeline, setPipeline] = useState<Tile[]>([])
  const [coachDone, setCoachDone] = useState(() => coachSeen())
  const [left, setLeft] = useState<Tile[]>([])
  const [right, setRight] = useState<Tile[]>([])
  const [entanglers, setEntanglers] = useState<Tile[]>([])
  const [activeLane, setActiveLane] = useState<'left' | 'right' | 'entanglers'>('left')

  const [selectedCase, setSelectedCase] = useState(0)
  const [selectedStage, setSelectedStage] = useState(0)
  const [results, setResults] = useState<CaseResult[] | null>(null)
  const [failCount, setFailCount] = useState(0)
  const [showGhost, setShowGhost] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [bossRoundIndex, setBossRoundIndex] = useState(0)
  const [bossRoundResults, setBossRoundResults] = useState<BossResult[]>([])
  const [showDoor, setShowDoor] = useState(false)

  const [reorder, setReorder] = useState<{
    tile: Tile
    idx: number
    lane: 'pipeline' | 'left' | 'right' | 'entanglers'
    x: number
    y: number
  } | null>(null)

  const pipelineRef = useRef<HTMLDivElement>(null)

  // Validate and reset on level change.
  useEffect(() => {
    if (!levelId) {
      navigate('/map', { replace: true })
      return
    }
    setCurrentLevel(levelId)
    applyThemeToDom({ ...GRIDVERSE_BASE, accent: zoneAccent(levelId) })
    setPipeline([])
    setLeft([])
    setRight([])
    setEntanglers([])
    setActiveLane('left')
    setSelectedCase(0)
    setSelectedStage(0)
    setResults(null)
    setFailCount(0)
    setShowGhost(false)
    setBossRoundIndex(0)
    setBossRoundResults([])
    setShowDoor(false)
  }, [levelId, navigate, setCurrentLevel])

  // Keep stage scrubber on the final stage when pipeline changes.
  useEffect(() => {
    const input = firstInput()
    const states = level ? stageStatesFor(level, pipeline, { left, right, entanglers }, input) : [input]
    setSelectedStage((s) => Math.min(s, states.length - 1))
  }, [pipeline, left, right, entanglers, level, bossRoundIndex, selectedCase])

  function activePipeline(): Tile[] {
    if (level?.kind === 'glue') return [...left, ...right, ...entanglers]
    return pipeline
  }

  function firstInput(): State {
    if (isBoss) return BOSS_ROUNDS[bossRoundIndex]?.phi0 ?? []
    if (!level || !level.cases[selectedCase]) return []
    return level.cases[selectedCase].in
  }

  const stageStates = useMemo(() => {
    const input = firstInput()
    if (!level) return [input]
    return stageStatesFor(level, pipeline, { left, right, entanglers }, input)
  }, [level, pipeline, left, right, entanglers, selectedCase, bossRoundIndex])

  const currentOutput = stageStates[selectedStage] ?? stageStates[stageStates.length - 1] ?? firstInput()

  const targetState: State | null = useMemo(() => {
    if (!level) return null
    if (level.kind === 'measure') return null
    return level.cases[selectedCase]?.out ?? null
  }, [level, selectedCase])

  const targetP: number | null = useMemo(() => {
    if (level?.kind === 'measure') return level.cases[selectedCase]?.p ?? null
    return null
  }, [level, selectedCase])

  const budget = norm2(currentOutput)
  const alignment = targetState ? cabs(inner(currentOutput, targetState)) : null

  function adjustTheta(lane: 'pipeline' | 'left' | 'right' | 'entanglers', idx: number, theta: number) {
    const q = quantize(theta)
    if (lane === 'pipeline') {
      setPipeline((p) =>
        p.map((t, i) => (i === idx && (t.kind === 'phase' || t.kind === 'spin') ? { ...t, theta: q } : t)),
      )
    } else if (lane === 'left') {
      setLeft((p) =>
        p.map((t, i) => (i === idx && (t.kind === 'phase' || t.kind === 'spin') ? { ...t, theta: q } : t)),
      )
    } else if (lane === 'right') {
      setRight((p) =>
        p.map((t, i) => (i === idx && (t.kind === 'phase' || t.kind === 'spin') ? { ...t, theta: q } : t)),
      )
    } else {
      setEntanglers((p) =>
        p.map((t, i) => (i === idx && (t.kind === 'phase' || t.kind === 'spin') ? { ...t, theta: q } : t)),
      )
    }
  }

  function appendTile(kind: MachineKind) {
    if (isBoss) {
      setPipeline((p) => [...p, tileFromKind(kind)])
      sfx.pluck()
      haptics.tick()
      return
    }
    if (!level) return
    if (level.kind === 'glue') {
      if (kind === 'cnot') {
        setEntanglers((p) => [...p, tileFromKind(kind)])
      } else if (activeLane === 'left') {
        setLeft((p) => [...p, tileFromKind(kind)])
      } else if (activeLane === 'right') {
        setRight((p) => [...p, tileFromKind(kind)])
      } else {
        setEntanglers((p) => [...p, tileFromKind(kind)])
      }
    } else {
      setPipeline((p) => [...p, tileFromKind(kind)])
    }
    sfx.pluck()
    haptics.tick()
  }

  function removeTile(lane: 'pipeline' | 'left' | 'right' | 'entanglers', idx: number) {
    if (lane === 'pipeline') setPipeline((p) => p.filter((_, i) => i !== idx))
    if (lane === 'left') setLeft((p) => p.filter((_, i) => i !== idx))
    if (lane === 'right') setRight((p) => p.filter((_, i) => i !== idx))
    if (lane === 'entanglers') setEntanglers((p) => p.filter((_, i) => i !== idx))
    sfx.tick()
    haptics.tick()
  }

  function getLaneSetter(lane: 'pipeline' | 'left' | 'right' | 'entanglers') {
    return lane === 'pipeline'
      ? setPipeline
      : lane === 'left'
        ? setLeft
        : lane === 'right'
          ? setRight
          : setEntanglers
  }

  function handleDragStart(e: React.PointerEvent, tile: Tile, idx: number, lane: 'pipeline' | 'left' | 'right' | 'entanglers') {
    e.preventDefault()
    e.stopPropagation()
    setReorder({ tile, idx, x: e.clientX, y: e.clientY, lane })
    const el = e.currentTarget as Element
    if ('setPointerCapture' in el) el.setPointerCapture(e.pointerId)
  }

  function handleDragMove(e: React.PointerEvent) {
    if (!reorder) return
    setReorder({ ...reorder, x: e.clientX, y: e.clientY })
  }

  function handleDragEnd() {
    if (!reorder || !pipelineRef.current) {
      setReorder(null)
      return
    }
    const { x, y, idx, lane } = reorder
    const slots = Array.from(pipelineRef.current.querySelectorAll<HTMLElement>('[data-idx]'))
    let best: { idx: number; dist: number } | null = null
    for (const slot of slots) {
      const rect = slot.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dist = Math.hypot(x - cx, y - cy)
      const i = Number(slot.dataset.idx)
      if (!Number.isNaN(i) && (!best || dist < best.dist)) best = { idx: i, dist }
    }
    if (best) {
      const setter = getLaneSetter(lane)
      setter((arr) => {
        if (best.idx === idx) return arr
        const next = [...arr]
        const moved = next.splice(idx, 1)[0]
        const insert = best.idx > idx ? best.idx : best.idx
        next.splice(insert, 0, moved!)
        return next
      })
      sfx.snap()
      haptics.release()
    }
    setReorder(null)
  }

  function runSubmit() {
    if (isBoss) {
      const round = BOSS_ROUNDS[bossRoundIndex]
      if (!round) return
      const r = evalRound(pipeline, round)
      if (r.pass1) {
        const nextResults = [...bossRoundResults, r]
        sfx.win()
        haptics.star()
        if (bossRoundIndex < 2) {
          setBossRoundResults(nextResults)
          setBossRoundIndex((i) => i + 1)
          setPipeline([])
        } else {
          const stars = bossStars(nextResults)
          finishBoss(stars, nextResults)
        }
      } else {
        setFailCount((c) => c + 1)
        sfx.error()
        haptics.error()
        setToast(`Round ${bossRoundIndex + 1}: p ${r.p.toFixed(3)} < bound ${r.bound.toFixed(3)}`)
      }
      return
    }

    if (!level) return
    let res: CaseResult[] = []
    if (level.kind === 'map') res = checkMap(pipeline, (level as MapLevel).cases)
    else if (level.kind === 'measure') res = checkMeasure(pipeline, (level as MeasureLevel).cases)
    else if (level.kind === 'glue') res = checkGlue(left, right, entanglers, (level as GlueLevel).cases)

    const allPass = res.every((r) => r.pass)
    if (allPass) {
      const len = activePipeline().length
      const stars = len <= level.min ? 3 : len <= level.par ? 2 : 1
      finishLevel(stars)
    } else {
      setResults(res)
      setFailCount((c) => c + 1)
      sfx.error()
      haptics.error()
    }
  }

  function finishLevel(stars: number) {
    if (!level || !levelId) return
    const firstClear = !storeLevels[levelId]?.completed
    const gearsEarned = level.finale ? 60 : 10
    const xpEarned = level.finale ? 175 : 75
    const cardId = level.cardId
    if (cardId && firstClear) unlockCard(cardId)
    completeLevel(levelId, stars, gearsEarned, xpEarned)
    saveSolution(levelId, activePipeline())

    const payload: ResultPayload = {
      levelId,
      levelName: level.name,
      zone: level.zone,
      stars,
      gearsEarned,
      xpEarned,
      firstClear,
      cardId,
      cardDuplicate: !!cardId && !firstClear,
      chapterComplete: level.id.endsWith('-9') || level.finale || false,
      nextLevelId: nextLevelId(levelId),
      tryAgain: false,
      coachLine: level.coach,
      xpBefore: xp,
      xpAfter: xp + xpEarned,
      solutionTiles: activePipeline().map((t) => JSON.stringify(t)),
    }
    saveResult(payload)
    sfx.win()
    haptics.star()
    navigate('/results', { replace: true })
  }

  function finishBoss(stars: number, rounds: BossResult[]) {
    if (!levelId) return
    const firstClear = !storeLevels[levelId]?.completed
    completeLevel(levelId, stars, 150, 200)
    saveSolution(levelId, pipeline)

    const payload: ResultPayload = {
      levelId,
      levelName: 'The Helstrom Door',
      zone: 7,
      stars,
      gearsEarned: 150,
      xpEarned: 200,
      firstClear,
      chapterComplete: true,
      nextLevelId: null,
      boss: true,
      tryAgain: false,
      coachLine: 'The best guess is never certain.',
      xpBefore: xp,
      xpAfter: xp + 200,
      solutionTiles: pipeline.map((t) => JSON.stringify(t)),
      rounds: rounds.map((r, i) => ({
        name: BOSS_ROUNDS[i]?.name ?? `Round ${i + 1}`,
        p: r.p,
        bound: r.bound,
      })),
    }
    saveResult(payload)
    setShowDoor(true)
    setTimeout(() => navigate('/results', { replace: true }), 1400)
  }

  function renderPipelineLane(
    lane: 'pipeline' | 'left' | 'right' | 'entanglers',
    tiles: Tile[],
    label?: string,
  ) {
    const active = level?.kind === 'glue' ? activeLane === lane : true
    return (
      <div
        className={cn(
          'flex flex-col gap-2 rounded-xl border bg-night-2/50 p-2',
          !active && 'opacity-60',
        )}
        style={{ borderColor: `${zoneAccent(levelId ?? '')}44` }}
      >
        {label && (
          <button
            type="button"
            onClick={() => level?.kind === 'glue' && setActiveLane(lane as 'left' | 'right' | 'entanglers')}
            className="text-left text-caption font-bold uppercase text-mid"
          >
            {label} <span className="font-mono text-low">{tiles.length}</span>
          </button>
        )}
        <div ref={lane === 'pipeline' ? pipelineRef : undefined} className="flex min-h-[76px] flex-wrap gap-2">
          {tiles.map((t, i) => (
            <div key={`${lane}-${i}`} data-idx={i}>
              <MachineTile
                tile={t}
                mode="pipeline"
                index={i}
                onRemove={() => removeTile(lane, i)}
                onTheta={(theta) => adjustTheta(lane, i, theta)}
                onDragStart={(e, tile, idx) => handleDragStart(e, tile, idx, lane)}
              />
            </div>
          ))}
          {tiles.length === 0 && (
            <div className="flex h-16 flex-1 items-center justify-center rounded-lg border border-dashed border-line text-caption text-low">
              tap a tile
            </div>
          )}
        </div>
      </div>
    )
  }

  function renderTray() {
    const palette = level?.palette ?? []
    return (
      <div className="flex flex-col gap-2" data-coach="tray">
        <span className="text-caption font-bold uppercase text-mid">machines</span>
        <div className="flex flex-wrap gap-3 rounded-xl bg-night-3/50 p-3">
          {palette.map((kind, i) => (
            <MachineTile
              key={`${kind}-${i}`}
              tile={tileFromKind(kind)}
              mode="tray"
              onTap={() => appendTile(kind)}
            />
          ))}
          {palette.length === 0 && isBoss && (
            <>
              {(['phase', 'spin', 'meter0', 'meter1'] as MachineKind[]).map((kind) => (
                <MachineTile key={kind} tile={tileFromKind(kind)} mode="tray" onTap={() => appendTile(kind)} />
              ))}
            </>
          )}
        </div>
      </div>
    )
  }

  function renderCaseRow() {
    if (isBoss || !level) return null
    return (
      <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
        {level.cases.map((c, i) => {
          const isSelected = i === selectedCase
          return (
            <button
              key={i}
              type="button"
              onClick={() => {
                setSelectedCase(i)
                setSelectedStage(0)
                sfx.tick()
                haptics.tick()
              }}
              className={cn(
                'flex shrink-0 flex-col items-center gap-1 rounded-xl border p-2 transition-colors',
                isSelected ? 'bg-night-2' : 'bg-night-2/40',
              )}
              style={{ borderColor: isSelected ? `${zoneAccent(levelId ?? '')}88` : undefined }}
            >
              <span className="text-caption font-bold uppercase text-low">case {i + 1}</span>
              <div className="flex items-center gap-1">
                <ArrowBench state={c.in} size={72} />
                <span className="text-mid">→</span>
                {level.kind === 'measure' ? (
                  <Chip tone="mint">p = {(c as MeasureLevel['cases'][number]).p.toFixed(3)}</Chip>
                ) : (
                  <ArrowBench state={(c as MapLevel['cases'][number]).out} size={72} ghost />
                )}
              </div>
            </button>
          )
        })}
      </div>
    )
  }

  function renderStageScrubber() {
    if (!level || level.kind === 'glue' || stageStates.length <= 1) return null
    const ops = pipeline.filter(noMeter)
    return (
      <div className="flex items-center justify-center gap-1 overflow-x-auto py-1">
        {stageStates.map((_, i) => {
          const name = i === 0 ? 'in' : GLYPHS[ops[i - 1]?.kind ?? 'flip']
          return (
            <button
              key={i}
              type="button"
              onClick={() => {
                setSelectedStage(i)
                sfx.tick()
              }}
              className={cn(
                'flex h-8 min-w-[2rem] items-center justify-center rounded-md border px-2 text-caption font-bold',
                selectedStage === i ? 'border-mint bg-mint/10 text-mint' : 'border-line bg-night-2 text-mid',
              )}
            >
              {name}
            </button>
          )
        })}
      </div>
    )
  }

  function renderMeters() {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-line bg-night-2/50 p-3">
        <div>
          <div className="mb-1 flex justify-between text-caption uppercase text-mid">
            <span>budget</span>
            <span className="font-mono font-bold text-hi">{budget.toFixed(3)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-pill bg-night-3">
            <motion.div
              className="h-full rounded-pill bg-mint"
              animate={{ width: `${Math.min(100, budget * 100)}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
        {alignment !== null && (
          <Chip tone="cyan" className="self-start">
            |⟨out|target⟩| = {alignment.toFixed(3)}
          </Chip>
        )}
        {targetP !== null && <Chip tone="violet">target p = {targetP.toFixed(3)}</Chip>}
      </div>
    )
  }

  function renderResultPanel() {
    if (!results) return null
    if (results.every((r) => r.pass)) return null
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-danger/40 bg-night-2/80 p-3">
        <div className="flex items-center justify-between">
          <span className="text-caption font-bold uppercase text-danger">mismatch</span>
          <button
            type="button"
            onClick={() => setResults(null)}
            className="text-low"
            aria-label="dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid gap-2">
          {results.map((r) => (
            <div key={r.idx} className="flex items-center justify-between rounded-lg bg-night-3/50 p-2">
              <span className={cn('text-caption font-bold uppercase', r.pass ? 'text-mint' : 'text-danger')}>
                case {r.idx + 1} {r.pass ? 'ok' : 'fail'}
              </span>
              <span className="font-mono text-mono-s text-mid">
                {r.actual} / {r.expected}
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  function renderGhostHint() {
    if (!level || failCount < 3 || showGhost || results?.every((r) => r.pass)) return null
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-amber/40 bg-night-2/80 p-3">
        <div className="flex items-center gap-2 text-body text-mid">
          <Lightbulb className="h-4 w-4 text-amber" />
          <span>Show the hand-built solution?</span>
        </div>
        <NeonButton
          variant="secondary"
          className="h-9 px-4 text-caption"
          onClick={() => {
            setShowGhost(true)
            sfx.tick()
          }}
        >
          show
        </NeonButton>
      </div>
    )
  }

  function renderGhostPipeline() {
    if (!showGhost || !level) return null
    let ghostTiles: Tile[] = []
    if (level.kind === 'glue') {
      const s = level.solution as { left: Tile[]; right: Tile[]; entanglers: Tile[] }
      ghostTiles = [...s.left, ...s.right, ...s.entanglers]
    } else {
      ghostTiles = level.solution as Tile[]
    }
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-amber/30 bg-amber/5 p-3">
        <div className="flex items-center justify-between">
          <span className="text-caption font-bold uppercase text-amber">ghost solution</span>
          <button type="button" onClick={() => setShowGhost(false)} className="text-low" aria-label="hide ghost">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-wrap gap-2 opacity-70">
          {ghostTiles.map((t, i) => (
            <MachineTile key={i} tile={t} mode="pipeline" index={i} ghost />
          ))}
        </div>
      </div>
    )
  }

  function renderBossRound() {
    const round = BOSS_ROUNDS[bossRoundIndex]
    if (!round) return null
    return (
      <div
        className="flex flex-col gap-3 rounded-2xl border bg-night-2 p-4 shadow-panel"
        style={{ borderColor: `${zoneAccent('boss')}44` }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-h2 text-hi">{round.name}</h2>
          <Chip tone="gold">round {bossRoundIndex + 1}/3</Chip>
        </div>
        {bossRoundIndex === 2 && <Chip tone="violet">{round.coach}</Chip>}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col items-center gap-1">
            <span className="text-caption font-bold uppercase text-mid">horn A</span>
            <ArrowBench state={round.phi0} size={130} />
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-caption font-bold uppercase text-mid">horn B</span>
            <ArrowBench state={round.phi1} size={130} />
          </div>
        </div>
        <div className="text-center text-caption text-mid">
          bound <span className="font-mono font-bold text-hi">{round.bound.toFixed(3)}</span>
        </div>
      </div>
    )
  }

  function renderBossProgress() {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-line bg-night-2/50 p-3">
        <span className="text-caption font-bold uppercase text-mid">rounds</span>
        <div className="grid grid-cols-3 gap-2">
          {BOSS_ROUNDS.map((r, i) => {
            const res = bossRoundResults[i]
            return (
              <div key={i} className="flex flex-col items-center gap-1 rounded-lg bg-night-3/50 p-2">
                <span className="text-caption font-bold text-mid">{r.name}</span>
                {res ? (
                  <>
                    <Chip tone={res.pass3 ? 'gold' : res.pass2 ? 'mint' : 'amber'}>
                      p {res.p.toFixed(2)}
                    </Chip>
                    <span className="text-[10px] text-low">bound {res.bound.toFixed(2)}</span>
                  </>
                ) : (
                  <span className="text-caption text-low">—</span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  if (!levelId) {
    return (
      <div className="flex min-h-full items-center justify-center">
        <span className="text-mid">Unknown level</span>
      </div>
    )
  }

  return (
    <div
      className="flex min-h-full flex-col"
      style={{ touchAction: 'pan-y' }}
      onPointerMove={handleDragMove}
      onPointerUp={handleDragEnd}
      onPointerCancel={handleDragEnd}
    >
      <TopBar
        title={isBoss ? 'Helstrom Door' : level?.name ?? 'Bench'}
        gears={gears}
        onSettings={() => navigate('/settings')}
      />

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-6 pt-3">
        {/* Back + coach */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('/map')}
            className="flex items-center gap-1 text-caption font-bold uppercase text-mid"
          >
            <ArrowLeft className="h-4 w-4" /> map
          </button>
          {level && <Chip tone="mint">{level.coach}</Chip>}
        </div>

        {isBoss ? (
          <>
            {renderBossRound()}
            {renderBossProgress()}
          </>
        ) : (
          <>
            {renderCaseRow()}
            {renderStageScrubber()}
            <div data-coach="bench">
              <ArrowBench
                state={currentOutput.length ? currentOutput : [{ re: 1, im: 0 }, { re: 0, im: 0 }]}
                target={targetState ?? undefined}
                size={level?.kind === 'glue' ? 280 : 240}
              />
            </div>
            {renderMeters()}
          </>
        )}

        {level?.kind === 'glue' && (
          <div className="grid gap-2">
            {renderPipelineLane('left', left, 'left grid')}
            {renderPipelineLane('right', right, 'right grid')}
            {renderPipelineLane('entanglers', entanglers, 'entanglers')}
          </div>
        )}
        {(isBoss || level?.kind !== 'glue') && renderPipelineLane('pipeline', pipeline)}

        {renderGhostHint()}
        {renderGhostPipeline()}
        {renderResultPanel()}
        {renderTray()}

        <div className="mt-auto pt-2" data-coach="submit">
          <NeonButton onClick={runSubmit} ariaLabel={isBoss ? 'submit round' : 'submit pipeline'}>
            {isBoss ? `Submit Round ${bossRoundIndex + 1}` : 'Submit'}
          </NeonButton>
        </div>
      </div>

      {/* Dragged tile overlay */}
      <AnimatePresence>
        {reorder && (
          <motion.div
            initial={{ scale: 1.05, opacity: 0.9 }}
            animate={{ x: reorder.x, y: reorder.y, scale: 1.05, opacity: 0.9 }}
            exit={{ scale: 1, opacity: 0 }}
            className="pointer-events-none fixed left-0 top-0 z-50"
            style={{ transform: 'translate(-50%, -50%)' }}
          >
            <MachineTile tile={reorder.tile} mode="pipeline" index={reorder.idx} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Boss door opening animation */}
      <AnimatePresence>
        {showDoor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-night-0/90"
          >
            <div className="relative h-64 w-64">
              <motion.div
                initial={{ x: 0 }}
                animate={{ x: '-100%' }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-y-0 left-0 w-1/2 border-r border-gold/40 bg-gold/10"
              />
              <motion.div
                initial={{ x: 0 }}
                animate={{ x: '100%' }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-y-0 right-0 w-1/2 border-l border-gold/40 bg-gold/10"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-display text-display-l text-gold text-glow-gold">OPEN</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Toast message={toast} onDone={() => setToast(null)} />

      {/* first-run ghost coach: the bench loop, level 1-1 only */}
      {!coachDone && !isBoss && levelId === '1-1' && (
        <OnboardCoach
          steps={BENCH_STEPS}
          onDone={() => {
            markCoachSeen()
            setCoachDone(true)
          }}
        />
      )}
    </div>
  )
}
