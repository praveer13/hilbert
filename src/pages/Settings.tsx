import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronLeft,
  Music,
  Volume2,
  VolumeX,
  Vibrate,
  Sparkles,
  Eye,
  Grid3x3,
  Gamepad2,
  Check,
} from 'lucide-react'
import { IconButton, NeonButton, Toast } from '@/kit/ui'
import { useGameStore } from '@/store'
import { haptics, sfx, cn } from '@/kit/lib'
import type { KitSettings, ColorblindMode, SnapStrength } from '@/kit/lib'

const outExpo = [0.16, 1, 0.3, 1] as [number, number, number, number]

function useSettingsWriter() {
  const updateSettings = useGameStore((s) => s.updateSettings)
  const timer = useRef<number | undefined>(undefined)
  const pending = useRef<Partial<KitSettings>>({})
  useEffect(() => {
    return () => {
      clearTimeout(timer.current)
      useGameStore.getState().updateSettings(pending.current)
    }
  }, [])
  return useCallback(
    (patch: Partial<KitSettings>, debounce = false) => {
      if (!debounce) {
        updateSettings(patch)
        return
      }
      pending.current = { ...pending.current, ...patch }
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        useGameStore.getState().updateSettings(pending.current)
        pending.current = {}
        timer.current = undefined
      }, 150)
    },
    [updateSettings],
  )
}

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
}
const sectionItem = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: outExpo } },
}

function Section({ title, children, danger = false }: { title: string; children: ReactNode; danger?: boolean }) {
  return (
    <motion.section
      variants={sectionItem}
      className={cn(
        'rounded-lg border bg-night-2',
        danger ? 'border-danger/40' : 'border-line',
      )}
    >
      <h2 className="px-4 pt-3 text-caption font-extrabold uppercase text-low">{title}</h2>
      <div className="mt-1 flex flex-col divide-y divide-line/60">{children}</div>
    </motion.section>
  )
}

function Row({
  icon: Icon,
  label,
  sub,
  right,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  sub?: string
  right?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="px-4 py-2">
      <div className="flex min-h-[56px] items-center gap-3">
        <Icon className="h-5 w-5 shrink-0 text-mid" />
        <div className="min-w-0 flex-1">
          <div className="text-title font-extrabold text-hi">{label}</div>
          {sub && <div className="text-[12px] font-bold leading-snug text-low">{sub}</div>}
        </div>
        {right}
      </div>
      {children}
    </div>
  )
}

function NeonSwitch({
  checked,
  onChange,
  ariaLabel,
  danger = false,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  ariaLabel: string
  danger?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => {
        haptics.tick()
        onChange(!checked)
      }}
      className={cn(
        'relative h-6 w-11 rounded-full border transition-colors',
        checked
          ? danger
            ? 'border-danger bg-danger'
            : 'border-mint bg-mint'
          : 'border-line bg-night-3',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-5 w-5 rounded-full bg-hi transition-all',
          checked ? 'left-[22px]' : 'left-0.5',
        )}
      />
    </button>
  )
}

function NeonSlider({
  value,
  onChange,
  onCommit,
  ariaLabel,
  accent = 'mint',
}: {
  value: number
  onChange: (v: number) => void
  onCommit?: (v: number) => void
  ariaLabel: string
  accent?: 'mint' | 'cyan' | 'amber'
}) {
  const bucket = useRef(Math.round(value / 10))
  const range = accent === 'mint' ? 'accent-mint' : accent === 'cyan' ? 'accent-cyan' : 'accent-amber'
  const step = (d: number) => {
    const v = Math.min(100, Math.max(0, Math.round(value + d)))
    haptics.tick()
    sfx.tick()
    onChange(v)
    onCommit?.(v)
  }
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={`${ariaLabel} down`}
        onClick={() => step(-5)}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-night-1 text-mid active:scale-90"
      >
        −
      </button>
      <div className="flex min-h-[44px] flex-1 items-center">
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          aria-label={ariaLabel}
          onChange={(e) => {
            const v = Number(e.target.value)
            const b = Math.round(v / 10)
            if (b !== bucket.current) {
              bucket.current = b
              haptics.tick()
            }
            onChange(v)
          }}
          onPointerUp={() => onCommit?.(value)}
          className={cn(
            'h-2 w-full cursor-pointer appearance-none rounded-full bg-night-3',
            '[&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-line [&::-webkit-slider-thumb]:bg-night-2 [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:active:scale-125',
            range,
          )}
        />
      </div>
      <button
        type="button"
        aria-label={`${ariaLabel} up`}
        onClick={() => step(5)}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-night-1 text-mid active:scale-90"
      >
        +
      </button>
      <span className="w-9 shrink-0 text-right font-mono text-mono-s font-bold text-mid">{value}</span>
    </div>
  )
}

function SliderWell({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: outExpo }}
          className="overflow-hidden"
        >
          <div className="pb-3 pl-8 pr-1 pt-1">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function SelectRow<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { id: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => {
            haptics.tick()
            onChange(o.id)
          }}
          className={cn(
            'flex items-center gap-1 rounded-pill border px-3 py-1 text-caption font-extrabold transition-colors',
            value === o.id
              ? 'border-mint bg-mint/10 text-mint'
              : 'border-line bg-night-1 text-mid',
          )}
        >
          {value === o.id && <Check className="h-3.5 w-3.5" />}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default function Settings() {
  const navigate = useNavigate()
  const settings = useGameStore((s) => s.settings)
  const write = useSettingsWriter()
  const [toast, setToast] = useState<string | null>(null)

  const v = (key: keyof KitSettings) => settings[key] as number
  const b = (key: keyof KitSettings) => settings[key] as boolean

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-line/60 bg-night-1/90 px-4 backdrop-blur-[12px]"
      >
        <IconButton ariaLabel="Back" onClick={() => navigate(-1)}>
          <ChevronLeft className="h-5 w-5" />
        </IconButton>
        <h1 className="font-display text-h1 text-hi">Settings</h1>
        <div className="w-11" />
      </header>

      <motion.main
        variants={container}
        initial="hidden"
        animate="show"
        className="flex flex-1 flex-col gap-4 px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4"
      >
        <Section title="Audio">
          <Row
            icon={Music}
            label="Music"
            sub={b('musicOn') ? 'Background synth active' : 'Muted'}
            right={
              <NeonSwitch
                ariaLabel="Toggle music"
                checked={b('musicOn')}
                onChange={(val) => write({ musicOn: val })}
              />
            }
          />
          <SliderWell open={b('musicOn')}>
            <NeonSlider
              ariaLabel="Music volume"
              accent="cyan"
              value={Math.round(v('musicVolume') * 100)}
              onChange={(val) => write({ musicVolume: val / 100 })}
              onCommit={() => setToast('Music volume set')}
            />
          </SliderWell>

          <Row
            icon={b('sfxOn') ? Volume2 : VolumeX}
            label="Sound effects"
            sub={b('sfxOn') ? 'UI sounds active' : 'Muted'}
            right={
              <NeonSwitch
                ariaLabel="Toggle sound effects"
                checked={b('sfxOn')}
                onChange={(val) => write({ sfxOn: val })}
              />
            }
          />
          <SliderWell open={b('sfxOn')}>
            <NeonSlider
              ariaLabel="SFX volume"
              accent="amber"
              value={Math.round(v('sfxVolume') * 100)}
              onChange={(val) => write({ sfxVolume: val / 100 })}
              onCommit={() => {
                sfx.tick()
                setToast('SFX volume set')
              }}
            />
          </SliderWell>
        </Section>

        <Section title="Feel">
          <Row
            icon={Vibrate}
            label="Haptics"
            sub="Short ticks on taps and snaps"
            right={
              <NeonSwitch
                ariaLabel="Toggle haptics"
                checked={b('hapticsOn')}
                onChange={(val) => write({ hapticsOn: val })}
              />
            }
          />
          <Row
            icon={Sparkles}
            label="Reduce motion"
            sub="Respect prefers-reduced-motion too"
            right={
              <NeonSwitch
                ariaLabel="Toggle reduced motion"
                checked={b('reduceMotion')}
                onChange={(val) => write({ reduceMotion: val })}
              />
            }
          />
          <Row
            icon={Grid3x3}
            label="Drag snap strength"
            sub="How strongly slots pull tiles"
          >
            <SelectRow
              value={settings.snapStrength}
              options={[
                { id: 'gentle', label: 'Gentle' },
                { id: 'normal', label: 'Normal' },
                { id: 'sticky', label: 'Sticky' },
              ]}
              onChange={(val) => write({ snapStrength: val as SnapStrength })}
            />
          </Row>
        </Section>

        <Section title="Display & access">
          <Row
            icon={Eye}
            label="Math labels"
            sub="Show real terms (Dirac, Born, Helstrom)"
            right={
              <NeonSwitch
                ariaLabel="Toggle math labels"
                checked={b('mathLabels')}
                onChange={(val) => write({ mathLabels: val })}
              />
            }
          />
          <Row
            icon={Gamepad2}
            label="Ghost hints"
            sub="Suggest moves without forcing them"
            right={
              <NeonSwitch
                ariaLabel="Toggle ghost hints"
                checked={b('ghostHints')}
                onChange={(val) => write({ ghostHints: val })}
              />
            }
          />
          <Row
            icon={Grid3x3}
            label="Colorblind palette"
            sub="Okabe-Ito friendly arrows"
          >
            <SelectRow
              value={settings.colorblind}
              options={[
                { id: 'off', label: 'Off' },
                { id: 'protan', label: 'Protan' },
                { id: 'deutan', label: 'Deutan' },
                { id: 'tritan', label: 'Tritan' },
              ]}
              onChange={(val) => write({ colorblind: val as ColorblindMode })}
            />
          </Row>
          <Row
            icon={Grid3x3}
            label="Grid intensity"
            sub="Bench grid and arrow glow"
          >
            <NeonSlider
              ariaLabel="Grid intensity"
              accent="mint"
              value={Math.round(v('gridIntensity') * 100)}
              onChange={(val) => write({ gridIntensity: val / 100 })}
              onCommit={() => setToast('Grid intensity set')}
            />
          </Row>
        </Section>

        <Section title="Master">
          <Row
            icon={Volume2}
            label="Master volume"
            sub="Scales music and SFX together"
          >
            <NeonSlider
              ariaLabel="Master volume"
              accent="mint"
              value={Math.round(v('masterVolume') * 100)}
              onChange={(val) => write({ masterVolume: val / 100 })}
              onCommit={() => setToast('Master volume set')}
            />
          </Row>
        </Section>

        <Section title="Data" danger>
          <div className="px-4 py-3">
            <NeonButton
              variant="secondary"
              onClick={() => {
                useGameStore.getState().updateSettings({
                  masterVolume: 0.8,
                  musicVolume: 0.7,
                  sfxVolume: 0.9,
                  musicOn: true,
                  sfxOn: true,
                  hapticsOn: true,
                  gridIntensity: 0.8,
                  reduceMotion: false,
                  colorblind: 'off',
                  mathLabels: false,
                  ghostHints: true,
                  snapStrength: 'normal',
                })
                setToast('All settings reset to defaults')
              }}
            >
              Reset settings to defaults
            </NeonButton>
          </div>
        </Section>
      </motion.main>

      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  )
}
