import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { motion } from 'framer-motion'
import { BookOpen, Star, Trophy, Zap, Trash2, Lock } from 'lucide-react'
import {
  TopBar,
  Chip,
  GearCounter,
  XpBar,
  NeonButton,
  BottomSheet,
} from '@/kit/ui'
import { useGameStore, selectPlayerLevel, selectXpIntoLevel, selectPlayerTitle,
  selectTotalStars,
} from '@/store'
import { ZONES, TOTAL_STARS } from '@/lib/content'
import { LEVELS } from '@/game/levels'
import type { MachineKind } from '@/game/checker'

const pop = { type: 'spring', stiffness: 420, damping: 24 } as const
const SOLUTIONS_KEY = 'hilbert-solutions-v1'
const RESULT_KEY = 'hilbert-result-v1'

function MachinePill({ kind }: { kind: MachineKind }) {
  const labels: Record<MachineKind, string> = {
    flip: 'FLIP',
    mirror: 'MIRROR',
    phase: 'PHASE',
    spin: 'SPIN',
    meter0: 'METER 0',
    meter1: 'METER 1',
    cnot: 'CNOT',
  }
  const colors: Record<MachineKind, string> = {
    flip: '#3DFFA2',
    mirror: '#8B5CF6',
    phase: '#22D3EE',
    spin: '#FFB020',
    meter0: '#FF2E93',
    meter1: '#FF2E93',
    cnot: '#FF6B4A',
  }
  return (
    <span
      className="inline-flex items-center rounded-pill border border-line bg-night-1 px-2 py-1 text-caption font-extrabold"
      style={{ color: colors[kind], borderColor: `${colors[kind]}40` }}
    >
      {labels[kind]}
    </span>
  )
}

function StatTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-line bg-night-2 p-4">
      {icon}
      <span className="font-display text-2xl text-hi">{value}</span>
      <span className="text-caption uppercase text-mid">{label}</span>
    </div>
  )
}

export default function Profile() {
  const navigate = useNavigate()
  const xp = useGameStore((s) => s.xp)
  const gears = useGameStore((s) => s.gears)
  const progress = useGameStore((s) => s.levels)
  const totalStars = useGameStore(selectTotalStars)
  const level = selectPlayerLevel(xp)
  const into = selectXpIntoLevel(xp)
  const title = selectPlayerTitle(level)
  const [confirmReset, setConfirmReset] = useState(false)

  const cleared = Object.values(progress).filter((p) => p?.completed).length
  const perfect = Object.values(progress).filter((p) => p?.stars === 3).length
  const minimalRate = cleared > 0 ? Math.round((perfect / cleared) * 100) : 0

  const machinesByZone = useMemo(() => {
    const map = new Map<number, Set<MachineKind>>()
    ZONES.forEach((z) => map.set(z.id, new Set()))
    for (const [id, p] of Object.entries(progress)) {
      if (!p?.completed) continue
      const lvl = LEVELS[id]
      if (!lvl) continue
      const zone = lvl.zone
      const set = map.get(zone)
      if (!set) continue
      for (const kind of lvl.palette) {
        set.add(kind)
      }
    }
    return map
  }, [progress])

  const reset = () => {
    useGameStore.getState().resetAll()
    try {
      localStorage.removeItem(SOLUTIONS_KEY)
      sessionStorage.removeItem(RESULT_KEY)
    } catch {
      /* private mode */
    }
    setConfirmReset(false)
  }

  return (
    <div className="flex min-h-full flex-col">
      <TopBar
        title="Profile"
        gears={gears}
        level={level}
        onSettings={() => navigate('/settings')}
      />

      <main className="flex flex-1 flex-col gap-4 px-4 pb-6 pt-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={pop}
          className="rounded-2xl border border-line bg-night-2 p-6 text-center"
        >
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-gold shadow-glow-gold">
            <span className="font-display text-3xl text-gold">{level}</span>
          </div>
          <h2 className="mt-3 font-display text-2xl text-hi">{title}</h2>
          <Chip tone="gold" className="mt-2">
            Vecto 2
          </Chip>
        </motion.div>

        <XpBar ratio={into / 100} />

        <div className="grid grid-cols-2 gap-3">
          <StatTile
            icon={<Star className="h-5 w-5 text-gold" fill="currentColor" />}
            label="Stars"
            value={`${totalStars}/${TOTAL_STARS}`}
          />
          <StatTile
            icon={<Trophy className="h-5 w-5 text-cyan" />}
            label="Cleared"
            value={cleared}
          />
          <StatTile
            icon={<Zap className="h-5 w-5 text-amber" />}
            label="Level"
            value={level}
          />
          <StatTile
            icon={<BookOpen className="h-5 w-5 text-violet" />}
            label="Minimal rate"
            value={`${minimalRate}%`}
          />
        </div>

        <GearCounter count={gears} className="self-center text-lg" />

        <section className="rounded-2xl border border-line bg-night-2 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg text-hi">Machine Collection</h3>
            <Chip tone="neutral">
              {Array.from(machinesByZone.values()).reduce((n, s) => n + s.size, 0)}/
              7 types
            </Chip>
          </div>

          <div className="space-y-3">
            {ZONES.map((zone) => {
              const set = machinesByZone.get(zone.id) ?? new Set()
              if (set.size === 0) return null
              return (
                <div key={zone.id}>
                  <h4 className="mb-2 font-display text-body" style={{ color: zone.accent }}>
                    {zone.name}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(set).map((kind) => (
                      <MachinePill key={kind} kind={kind} />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          {Array.from(machinesByZone.values()).every((s) => s.size === 0) && (
            <div className="flex items-center gap-2 rounded-xl border border-line bg-night-1 p-3 text-body text-mid">
              <Lock className="h-4 w-4 text-low" />
              Clear levels to discover machines.
            </div>
          )}
        </section>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          onClick={() => setConfirmReset(true)}
          className="flex items-center justify-center gap-2 rounded-xl border border-danger/40 bg-danger/10 py-3 text-title font-extrabold text-danger transition-transform active:scale-[0.98]"
        >
          <Trash2 className="h-5 w-5" />
          Reset save data
        </motion.button>
      </main>

      <BottomSheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        ariaLabel="Reset confirmation"
      >
        <div className="space-y-4 pb-2">
          <h3 className="font-display text-h2 text-hi">Reset everything?</h3>
          <p className="text-body text-mid">
            This clears your level progress, gears, XP, and recorded solutions. It cannot be undone.
          </p>
          <div className="flex flex-col gap-2">
            <NeonButton variant="primary" onClick={reset}>
              Yes, reset
            </NeonButton>
            <NeonButton variant="ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </NeonButton>
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}
