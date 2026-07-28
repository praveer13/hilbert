import { useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router'
import { motion } from 'framer-motion'
import { Play, Sparkles, ArrowRight, ArrowLeft } from 'lucide-react'
import { TopBar, NeonButton, Chip, XpBar, GearCounter } from '@/kit/ui'
import {
  useGameStore,
  selectPlayerLevel,
  selectXpIntoLevel,
  selectTotalStars,
} from '@/store'
import { ZONES, isLevelUnlocked, isBossOpen } from '@/lib/content'
import { LEVELS } from '@/game/levels'

const pop = { type: 'spring', stiffness: 420, damping: 24 } as const

function TwoArrows() {
  return (
    <motion.svg
      viewBox="0 0 200 200"
      className="h-36 w-36"
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
    >
      <defs>
        <marker id="head-mint" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
          <polygon points="0 0, 10 5, 0 10" fill="#3DFFA2" />
        </marker>
        <marker id="head-violet" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
          <polygon points="0 0, 10 5, 0 10" fill="#8B5CF6" />
        </marker>
      </defs>
      <circle cx="100" cy="100" r="46" fill="#0B1628" stroke="#FFD166" strokeWidth="2" />
      <text
        x="100"
        y="108"
        textAnchor="middle"
        fill="#EAF2FF"
        fontSize="28"
        fontFamily="Bungee, cursive"
      >
        V
      </text>
      <motion.path
        d="M 18 100 L 82 100"
        stroke="#3DFFA2"
        strokeWidth="6"
        fill="none"
        markerEnd="url(#head-mint)"
        animate={{ x: [0, 4, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.path
        d="M 182 100 L 118 100"
        stroke="#8B5CF6"
        strokeWidth="6"
        fill="none"
        markerEnd="url(#head-violet)"
        animate={{ x: [0, -4, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
      />
    </motion.svg>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const xp = useGameStore((s) => s.xp)
  const gears = useGameStore((s) => s.gears)
  const progress = useGameStore((s) => s.levels)
  const currentLevel = useGameStore((s) => s.currentLevel)
  const level = selectPlayerLevel(xp)
  const into = selectXpIntoLevel(xp)
  const totalStars = useGameStore(selectTotalStars)
  const markVisited = useGameStore((s) => s.markVisited)

  useEffect(() => {
    markVisited()
  }, [markVisited])

  const nextLevelName = useMemo(() => {
    if (currentLevel === 'boss') return 'The Helstrom Door'
    const lvl = LEVELS[currentLevel]
    if (lvl) return lvl.name
    const z = ZONES.find((z) => String(z.id) === currentLevel.split('-')[0])
    return z ? `${z.name} ${currentLevel}` : currentLevel
  }, [currentLevel])

  const nextUnlocked =
    currentLevel === 'boss'
      ? isBossOpen(progress)
      : isLevelUnlocked(currentLevel, progress)

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden">
      <TopBar
        title="HILBERT"
        gears={gears}
        level={level}
        onProfile={() => navigate('/profile')}
        onSettings={() => navigate('/settings')}
      />

      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-50"
        style={{
          background: 'radial-gradient(circle at 50% 30%, #3DFFA218 0%, transparent 55%)',
        }}
      />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-8 pt-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={pop}
          className="relative flex items-center justify-center"
        >
          <div className="absolute inset-0 rounded-full bg-mint/10 blur-2xl" />
          <TwoArrows />
        </motion.div>

        <div className="space-y-1">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, ...pop }}
            className="font-display text-display-l text-hi"
          >
            Two arrows. One notebook.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-body text-mid"
          >
            Build the machine that turns the arrows into the target.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, ...pop }}
          className="w-full max-w-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <Chip tone="mint">LV {level}</Chip>
            <Chip tone="gold">{totalStars} ★</Chip>
          </div>
          <XpBar ratio={into / 100} />

          <div className="flex items-center justify-center gap-2 text-caption text-mid">
            <span className="rounded-sm border border-line bg-night-2 px-2 py-1">
              <GearCounter count={gears} className="text-caption" />
            </span>
            <span className="rounded-sm border border-line bg-night-2 px-2 py-1">
              Next: {currentLevel}
            </span>
          </div>

          {currentLevel && (
            <motion.button
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, ...pop }}
              onClick={() => nextUnlocked && navigate(`/bench?level=${encodeURIComponent(currentLevel)}`)}
              disabled={!nextUnlocked}
              className="flex w-full items-center justify-between rounded-xl border border-line bg-night-2 p-3 text-left transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint/15 text-mint">
                  <ArrowRight className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-title font-extrabold text-hi">Continue</div>
                  <div className="text-caption text-mid">
                    {nextLevelName}
                  </div>
                </div>
              </div>
              <Chip tone={nextUnlocked ? 'mint' : 'neutral'}>
                {nextUnlocked ? 'OPEN' : 'LOCKED'}
              </Chip>
            </motion.button>
          )}

          <NeonButton
            ariaLabel="Play"
            onClick={() => navigate('/map')}
          >
            <Play className="h-5 w-5" />
            Play
          </NeonButton>

          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            onClick={() => navigate('/codex')}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-night-2 py-3 text-title font-extrabold text-mid transition-transform active:scale-[0.98]"
          >
            <Sparkles className="h-5 w-5" />
            Collection peek
          </motion.button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex items-center gap-2 text-caption text-low"
        >
          <ArrowLeft className="h-3 w-3" />
          <span>Arrows point through the grid</span>
          <ArrowRight className="h-3 w-3" />
        </motion.div>
      </main>
    </div>
  )
}
