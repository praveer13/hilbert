import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { motion, AnimatePresence } from 'framer-motion'
import { Lock, RotateCcw, BookOpen, Star } from 'lucide-react'
import { TopBar, Chip } from '@/kit/ui'
import { cn } from '@/kit/lib'
import { useGameStore, selectPlayerLevel } from '@/store'
import { CARDS, FRAGMENTS } from '@/lib/cards'
import { ZONES } from '@/lib/content'
import { LEVELS } from '@/game/levels'

const pop = { type: 'spring', stiffness: 420, damping: 24 } as const
const SOLUTIONS_KEY = 'hilbert-solutions-v1'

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

function ConceptCard({
  card,
  progress,
}: {
  card: (typeof CARDS)[number]
  progress: Record<string, { completed?: boolean } | undefined>
}) {
  const [flipped, setFlipped] = useState(false)
  const unlocked = !!progress[card.foundIn]?.completed

  return (
    <motion.button
      type="button"
      onClick={() => unlocked && setFlipped((f) => !f)}
      className={cn(
        'relative h-40 w-full rounded-xl border border-line bg-night-2 p-4 text-left',
        !unlocked && 'cursor-default opacity-70',
      )}
      style={{ perspective: '1000px' }}
      whileTap={unlocked ? { scale: 0.98 } : undefined}
    >
      <AnimatePresence mode="wait" initial={false}>
        {flipped ? (
          <motion.div
            key="back"
            initial={{ rotateY: 90 }}
            animate={{ rotateY: 0 }}
            exit={{ rotateY: -90 }}
            transition={pop}
            className="flex h-full flex-col"
          >
            <Chip tone="gold" className="mb-2 w-fit">
              {card.term}
            </Chip>
            <p className="text-body text-mid">{card.note}</p>
            <p className="mt-auto text-caption text-low">Tap to flip back</p>
          </motion.div>
        ) : (
          <motion.div
            key="front"
            initial={{ rotateY: -90 }}
            animate={{ rotateY: 0 }}
            exit={{ rotateY: 90 }}
            transition={pop}
            className="flex h-full flex-col"
          >
            <div className="flex items-start justify-between">
              <span className="font-display text-hi">{card.front}</span>
              {!unlocked && <Lock className="h-4 w-4 text-low" />}
              {unlocked && <RotateCcw className="h-4 w-4 text-low" />}
            </div>
            <p className="mt-2 text-body text-mid">{card.front}</p>
            <p className="mt-auto text-caption text-low">Found in {card.foundLabel}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

function FragmentCard({ fragment }: { fragment: (typeof FRAGMENTS)[number] }) {
  const [flipped, setFlipped] = useState(false)

  return (
    <motion.button
      type="button"
      onClick={() => setFlipped((f) => !f)}
      className="relative h-48 w-full rounded-xl border border-line bg-night-2 p-4 text-left"
      style={{ perspective: '1000px' }}
      whileTap={{ scale: 0.98 }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {flipped ? (
          <motion.div
            key="back"
            initial={{ rotateY: 90 }}
            animate={{ rotateY: 0 }}
            exit={{ rotateY: -90 }}
            transition={pop}
            className="flex h-full flex-col"
          >
            <Chip tone="gold" className="mb-2 w-fit">Answer</Chip>
            <p className="text-body text-mid">{fragment.answer}</p>
            <p className="mt-auto text-caption text-low">Tap to flip back</p>
          </motion.div>
        ) : (
          <motion.div
            key="front"
            initial={{ rotateY: -90 }}
            animate={{ rotateY: 0 }}
            exit={{ rotateY: 90 }}
            transition={pop}
            className="flex h-full flex-col"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-display text-hi">{fragment.title}</span>
              <RotateCcw className="h-4 w-4 shrink-0 text-low" />
            </div>
            <blockquote className="mt-2 border-l-2 border-gold pl-2 text-body text-mid italic">
              “{fragment.quote}”
            </blockquote>
            <p className="mt-2 text-caption text-low">{fragment.source}</p>
            <div className="mt-auto rounded-md border border-line bg-night-1 p-2 text-caption text-mid">
              {fragment.prompt}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

export default function Codex() {
  const navigate = useNavigate()
  const xp = useGameStore((s) => s.xp)
  const gears = useGameStore((s) => s.gears)
  const progress = useGameStore((s) => s.levels)
  const level = selectPlayerLevel(xp)
  const found = CARDS.filter((c) => progress[c.foundIn]?.completed).length

  const [solutions, setSolutions] = useState<Record<string, string[]>>({})
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SOLUTIONS_KEY)
      setSolutions(raw ? (JSON.parse(raw) as Record<string, string[]>) : {})
    } catch {
      setSolutions({})
    }
  }, [])

  const solved = useMemo(() => {
    return Object.entries(progress)
      .filter(([, p]) => p?.completed)
      .map(([id]) => id)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  }, [progress])

  return (
    <div className="flex min-h-full flex-col">
      <TopBar
        title="Codex"
        gears={gears}
        level={level}
        onSettings={() => navigate('/settings')}
      />

      <main className="flex flex-1 flex-col gap-6 px-4 pb-6 pt-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-h2 text-hi">The Notebook</h2>
          <Chip tone="gold">
            {found}/{CARDS.length} found
          </Chip>
        </div>

        {ZONES.map((zone) => {
          const zoneCards = CARDS.filter((c) => c.zone === zone.id)
          if (zoneCards.length === 0) return null
          return (
            <section key={zone.id}>
              <h3 className="mb-2 px-1 font-display text-lg" style={{ color: zone.accent }}>
                {zone.name}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {zoneCards.map((card) => (
                  <ConceptCard key={card.id} card={card} progress={progress} />
                ))}
              </div>
            </section>
          )
        })}

        {FRAGMENTS.length > 0 && (
          <section>
            <h3 className="mb-2 px-1 font-display text-lg text-gold">Founders' Archive</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FRAGMENTS.map((fragment) => (
                <FragmentCard key={fragment.id} fragment={fragment} />
              ))}
            </div>
          </section>
        )}

        {FRAGMENTS.length === 0 && (
          <section className="rounded-xl border border-line bg-night-2 p-4 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-low" />
            <p className="mt-2 text-body text-mid">
              Archive fragments are gathering in the wings.
            </p>
          </section>
        )}

        <section className="rounded-2xl border border-line bg-night-2 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-cyan" />
              <h3 className="font-display text-lg text-hi">Solved Machines</h3>
            </div>
            <Chip tone="neutral">
              <Star className="h-3 w-3 text-gold" fill="currentColor" />
              {solved.length}/{Object.keys(LEVELS).length}
            </Chip>
          </div>

          {solved.length === 0 && (
            <p className="text-body text-mid">
              Clear a level to see its Dirac string here.
            </p>
          )}

          <div className="space-y-2">
            {solved.map((id) => {
              const lvl = LEVELS[id]
              const tiles = solutions[id]
              return (
                <div key={id} className="rounded-xl border border-line bg-night-1 p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-display text-title text-hi">
                      {lvl ? `${id} · ${lvl.name}` : id}
                    </span>
                    <span className="font-mono text-mono-s text-low">
                      {tiles ? `${tiles.length} tiles` : 'no record'}
                    </span>
                  </div>
                  <div className="font-mono text-mono-s text-mid break-words">
                    {tiles ? tilesToDirac(tiles) : '—'}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </main>
    </div>
  )
}
