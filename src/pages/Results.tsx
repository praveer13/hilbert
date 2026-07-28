import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, Map as MapIcon, RotateCcw, Sparkles } from 'lucide-react'
import { Chip, NeonButton, StarMeter, XpBar, EquationChip } from '@/kit/ui'
import { cn, sfx } from '@/kit/lib'
import {
  useGameStore,
  selectPlayerLevel,
  selectXpIntoLevel,
  chapterName,
} from '@/store'
import { loadResult, type ResultPayload } from '@/lib/results'
import { CARDS } from '@/lib/cards'
import { ZONES } from '@/lib/content'

const pop = { type: 'spring', stiffness: 420, damping: 24 } as const
const gentle = { type: 'spring', stiffness: 180, damping: 22 } as const

function CountUp({ to, duration = 0.7, delay = 0 }: { to: number; duration?: number; delay?: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const start = performance.now()
    let raf = 0
    const step = (t: number) => {
      const p = Math.min(1, (t - start - delay * 1000) / (duration * 1000))
      if (p <= 0) {
        raf = requestAnimationFrame(step)
        return
      }
      const eased = 1 - Math.pow(1 - p, 3)
      setN(Math.round(to * eased))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to, duration, delay])
  return <>{n}</>
}

function formatTheta(theta: number): string {
  const step = Math.round(theta / (Math.PI / 12))
  const n = ((step % 24) + 24) % 24
  if (n === 0 || n === 24) return '0'
  if (n === 12) return 'π'
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
  const g = gcd(n, 12)
  const num = n / g
  const den = 12 / g
  if (den === 1) return `${num}π`
  if (num === 1) return `π/${den}`
  return `${num}π/${den}`
}

function tileToDirac(raw: string): string {
  try {
    const tile = JSON.parse(raw) as { kind: string; theta?: number }
    switch (tile.kind) {
      case 'flip':
        return 'X'
      case 'mirror':
        return 'H'
      case 'phase':
        return `P(${formatTheta(tile.theta ?? 0)})`
      case 'spin':
        return `S(${formatTheta(tile.theta ?? 0)})`
      case 'meter0':
        return '|0⟩⟨0|'
      case 'meter1':
        return '|1⟩⟨1|'
      case 'cnot':
        return 'CNOT'
      default:
        return tile.kind
    }
  } catch {
    return raw
  }
}

function tilesToDirac(tiles: string[]): string {
  return tiles.map(tileToDirac).join(' · ')
}

export default function Results() {
  const navigate = useNavigate()
  const payload = useMemo(() => loadResult(), [])
  const [phase, setPhase] = useState(0)
  const reduceMotion = useGameStore((s) => s.settings.reduceMotion)

  useEffect(() => {
    if (!payload) return
    const steps = [500, 1300, 1900, 2500]
    const timers = steps.map((ms, i) =>
      window.setTimeout(() => setPhase(i + 1), reduceMotion ? ms * 0.4 : ms),
    )
    return () => timers.forEach(clearTimeout)
  }, [payload, reduceMotion])

  useEffect(() => {
    if (payload) sfx.win()
  }, [payload])

  if (!payload) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
        <p className="text-body font-semibold text-mid">No result to show — the bench is waiting.</p>
        <NeonButton onClick={() => navigate('/map')}>To the map</NeonButton>
      </div>
    )
  }

  return <ResultsBody payload={payload} phase={phase} setPhase={setPhase} />
}

function ResultsBody({
  payload,
  phase,
  setPhase,
}: {
  payload: ResultPayload
  phase: number
  setPhase: (p: number) => void
}) {
  const navigate = useNavigate()
  const accent = ZONES.find((z) => z.id === payload.zone)?.accent ?? '#FFD166'
  const zoneName = chapterName(payload.levelId)
  const lvlBefore = selectPlayerLevel(payload.xpBefore)
  const lvlAfter = selectPlayerLevel(payload.xpAfter)
  const leveledUp = lvlAfter > lvlBefore
  const ratioTo = selectXpIntoLevel(payload.xpAfter) / 100

  const card = payload.cardId ? CARDS.find((c) => c.id === payload.cardId) : undefined
  const dirac = tilesToDirac(payload.solutionTiles ?? [])

  const headline = payload.boss
    ? 'BOSS CLEARED!'
    : payload.chapterComplete
      ? `${zoneName.toUpperCase()} CLEARED!`
      : 'LEVEL CLEAR!'

  return (
    <div
      className="relative flex flex-1 flex-col items-center overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-10"
      onClick={() => setPhase(4)}
    >
      <div className="sr-only" aria-live="polite">
        {`${headline} ${zoneName}. ${payload.stars} of 3 stars. ${payload.xpEarned} XP and ${payload.gearsEarned} gears earned. ` +
          (card ? `Concept card ${card.front} unlocked.` : '')}
      </div>

      <div className="z-10 flex flex-wrap justify-center gap-x-2">
        {headline.split(' ').map((word, wi) => (
          <span key={wi} className="flex">
            {word.split('').map((ch, i) => (
              <motion.span
                key={i}
                initial={{ scale: 0, y: -30, rotate: -12 }}
                animate={{ scale: 1, y: 0, rotate: 0 }}
                transition={{ ...pop, delay: 0.05 * (wi * 6 + i) }}
                className={cn('font-display text-[32px] leading-none tracking-wide', 'text-gold')}
                style={{ textShadow: '0 0 16px rgba(255,209,102,.5)' }}
              >
                {ch}
              </motion.span>
            ))}
          </span>
        ))}
      </div>

      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={gentle}
        className="z-10 mt-4 flex h-28 w-28 items-center justify-center rounded-full border-2 border-line bg-night-2"
        style={{ borderColor: accent }}
      >
        <span className="font-display text-4xl" style={{ color: accent }}>
          {payload.stars}
        </span>
        <span className="text-caption font-extrabold text-low">/3</span>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="z-10 mt-1 text-center text-body font-semibold text-mid"
      >
        {payload.levelName} · {payload.xpEarned} XP · {payload.gearsEarned} gears
      </motion.p>

      <div className="z-10 mt-4 h-[60px]">
        {phase >= 1 && <StarMeter stars={payload.stars} size={48} animateEarn />}
      </div>

      <div className="z-10 mt-4 w-full max-w-[300px] space-y-2">
        {phase >= 2 && (
          <>
            <motion.div
              initial={{ x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="flex items-center justify-between rounded-md border border-line bg-night-2 px-3 py-2"
            >
              <span className="text-title font-extrabold text-mint">XP</span>
              <span className="font-mono text-mono-m font-bold text-mint">
                +<CountUp to={payload.xpEarned} />
              </span>
            </motion.div>
            <motion.div
              initial={{ x: 24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="flex items-center justify-between rounded-md border border-line bg-night-2 px-3 py-2"
            >
              <span className="text-title font-extrabold text-gold">GEARS</span>
              <span className="font-mono text-mono-m font-bold text-gold">
                +<CountUp to={payload.gearsEarned} delay={0.1} />
              </span>
            </motion.div>
            {!payload.firstClear && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-caption font-extrabold uppercase text-low"
              >
                repeat clears pay reduced rewards
              </motion.p>
            )}
          </>
        )}
      </div>

      {phase >= 3 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="z-10 mt-5 w-full max-w-[300px] space-y-3"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="rounded-lg border border-line bg-night-2 p-3">
            <div className="mb-1 flex items-center justify-between px-1">
              <span className="text-caption font-extrabold uppercase text-low">Your machine</span>
              <Chip tone="cyan" className="w-fit">
                {payload.solutionTiles.length} tiles
              </Chip>
            </div>
            <EquationChip text={dirac || 'No tiles recorded'} className="w-full" />
          </div>

          {card && (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-lg border border-line bg-night-2 p-3"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-gold" />
                <span className="text-title font-extrabold text-hi">
                  {payload.cardDuplicate ? 'Duplicate card' : 'Card unlocked'}
                </span>
              </div>
              <p className="mt-1 text-body text-mid">{card.front}</p>
            </motion.div>
          )}

          <XpBar ratio={ratioTo} shimmer={leveledUp} />
        </motion.div>
      )}

      <AnimatePresence>
        {leveledUp && phase >= 3 && phase < 4 && (
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.2, opacity: 0 }}
            transition={pop}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-night-0/80 backdrop-blur-sm"
            onClick={() => setPhase(4)}
          >
            <Sparkles size={32} className="mb-2 text-gold" />
            <p
              className="font-display text-[28px] text-gold"
              style={{ textShadow: '0 0 20px rgba(255,209,102,.6)' }}
            >
              LEVEL UP!
            </p>
            <p className="text-body font-bold text-hi">
              LV {lvlBefore} → {lvlAfter}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {phase >= 4 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={pop}
          className="z-10 mt-6 w-full max-w-[300px] space-y-2"
        >
          <NeonButton
            onClick={() =>
              navigate(
                payload.nextLevelId
                  ? `/bench?level=${encodeURIComponent(payload.nextLevelId)}`
                  : '/map',
              )
            }
          >
            <ChevronRight className="h-5 w-5" />
            {payload.nextLevelId ? 'Play next' : 'Back to map'}
          </NeonButton>

          <NeonButton
            variant="secondary"
            onClick={() =>
              navigate(`/bench?level=${encodeURIComponent(payload.levelId)}`)
            }
          >
            <RotateCcw className="h-5 w-5" />
            Replay
          </NeonButton>

          <NeonButton variant="ghost" onClick={() => navigate('/map')}>
            <MapIcon className="h-5 w-5" />
            Map
          </NeonButton>
        </motion.div>
      )}
    </div>
  )
}
