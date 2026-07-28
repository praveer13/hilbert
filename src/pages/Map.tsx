import { useNavigate } from 'react-router'
import { motion } from 'framer-motion'
import { Lock, Crown, Star } from 'lucide-react'
import { TopBar, StarMeter, Chip } from '@/kit/ui'
import { cn } from '@/kit/lib'
import { useGameStore, selectPlayerLevel, selectTotalStars } from '@/store'
import {
  ZONES,
  isLevelUnlocked,
  isBossOpen,
  isZoneOpen,
  zoneStars,
  TOTAL_STARS,
} from '@/lib/content'

const pop = { type: 'spring', stiffness: 420, damping: 24 } as const

function LevelNode({
  id,
  index,
  zoneAccent,
  progress,
  onTap,
}: {
  id: string
  index: number
  zoneAccent: string
  progress: Record<string, { stars: number; completed: boolean } | undefined>
  onTap: (id: string) => void
}) {
  const unlocked = isLevelUnlocked(id, progress)
  const p = progress[id]
  const completed = p?.completed ?? false
  const stars = p?.stars ?? 0

  return (
    <motion.button
      type="button"
      disabled={!unlocked}
      whileTap={unlocked ? { scale: 0.92 } : undefined}
      transition={pop}
      onClick={() => unlocked && onTap(id)}
      className={cn(
        'relative flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border p-2 transition-colors',
        completed
          ? 'bg-night-2'
          : unlocked
            ? 'bg-night-2'
            : 'border-line bg-night-2/60 opacity-60',
      )}
      style={completed ? { borderColor: zoneAccent, color: zoneAccent } : undefined}
    >
      {!unlocked && (
        <Lock className="absolute right-1 top-1 h-3 w-3 text-low" />
      )}
      <span className="font-display text-title text-hi">{index}</span>
      <StarMeter stars={stars} size={12} />
    </motion.button>
  )
}

function ZoneSection({
  zone,
  progress,
  onLevel,
}: {
  zone: (typeof ZONES)[number]
  progress: Record<string, { stars: number; completed: boolean } | undefined>
  onLevel: (id: string) => void
}) {
  const open = isZoneOpen(zone.id, progress)
  const stars = zoneStars(zone.id, progress)

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={pop}
      className="rounded-2xl border border-line bg-night-2 p-4"
      style={{
        backgroundImage: `linear-gradient(135deg, ${zone.accent}08, transparent)`,
      }}
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg" style={{ color: zone.accent }}>
            {zone.name}
          </h3>
          <p className="text-caption text-mid">{zone.tagline}</p>
        </div>
        <Chip tone="neutral">
          <Star className="h-3 w-3 text-gold" fill="currentColor" />
          {stars}/27
        </Chip>
      </div>

      {!open && (
        <div className="mb-3 rounded-xl border border-line bg-night-1 p-3 text-center text-caption text-mid">
          <Lock className="mx-auto mb-1 h-4 w-4 text-low" />
          {zone.gateLabel}
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 9 }, (_, i) => i + 1).map((i) => {
          const id = `${zone.id}-${i}`
          return (
            <LevelNode
              key={id}
              id={id}
              index={i}
              zoneAccent={zone.accent}
              progress={progress}
              onTap={onLevel}
            />
          )
        })}
      </div>
    </motion.section>
  )
}

export default function Map() {
  const navigate = useNavigate()
  const xp = useGameStore((s) => s.xp)
  const gears = useGameStore((s) => s.gears)
  const progress = useGameStore((s) => s.levels)
  const level = selectPlayerLevel(xp)
  const totalStars = useGameStore(selectTotalStars)
  const bossOpen = isBossOpen(progress)
  const bossProgress = progress['boss']

  const handleLevel = (id: string) => {
    navigate(`/bench?level=${encodeURIComponent(id)}`)
  }

  return (
    <div className="flex min-h-full flex-col">
      <TopBar
        title="Map"
        gears={gears}
        level={level}
        onSettings={() => navigate('/settings')}
      />

      <header className="sticky top-14 z-20 border-b border-line/60 bg-night-1/90 px-4 py-3 backdrop-blur-[12px]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg text-hi">Choose a path</h2>
          <Chip tone="gold">
            {totalStars} / {TOTAL_STARS} ★
          </Chip>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6 px-4 pb-6 pt-4">
        {ZONES.map((zone) => (
          <ZoneSection
            key={zone.id}
            zone={zone}
            progress={progress}
            onLevel={handleLevel}
          />
        ))}

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, ...pop }}
          className={cn(
            'rounded-2xl border border-line bg-night-2 p-4',
            bossOpen ? 'text-gold' : 'opacity-60',
          )}
          style={bossOpen ? { backgroundImage: 'linear-gradient(135deg, #FFD16610, transparent)' } : undefined}
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-night-1">
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg text-hi">The Helstrom Door</h3>
                <p className="text-caption text-mid">
                  {bossOpen ? 'Find the best measurement.' : 'Locked until all zone finales are cleared.'}
                </p>
              </div>
            </div>
            <Chip tone="neutral">
              <Star className="h-3 w-3 text-gold" fill="currentColor" />
              {bossProgress?.stars ?? 0}/3
            </Chip>
          </div>

          <motion.button
            type="button"
            disabled={!bossOpen}
            whileTap={bossOpen ? { scale: 0.96 } : undefined}
            transition={pop}
            onClick={() => bossOpen && navigate('/bench?level=boss')}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-title font-extrabold transition-colors active:scale-[0.98] disabled:cursor-not-allowed',
              bossOpen
                ? 'border-gold bg-gold/10 text-gold'
                : 'border-line bg-night-1 text-low',
            )}
          >
            <Crown className="h-5 w-5" />
            {bossOpen ? 'Enter the Door' : 'Locked'}
          </motion.button>
        </motion.section>
      </main>
    </div>
  )
}
