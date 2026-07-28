import { useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { X, GripVertical } from 'lucide-react'
import { cn } from '@/kit/lib'
import { haptics } from '@/kit/lib'
import { sfx } from '@/kit/lib'
import { DIAL_STEPS, type Tile } from '@/game/hilbert'
import { GRIDVERSE_BASE } from '@/kit'

const palette = GRIDVERSE_BASE.palette

const GLYPHS: Record<Tile['kind'], string> = {
  flip: 'X',
  mirror: '◐',
  phase: '↻',
  spin: '⟲',
  meter0: '▣',
  meter1: '▣',
  cnot: '⊠',
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b]
  return a
}

const STEP = (2 * Math.PI) / DIAL_STEPS // π/12 — design §2 dial quantum

function thetaLabel(theta: number): string {
  const k = Math.round(theta / STEP)
  const n = ((k % DIAL_STEPS) + DIAL_STEPS) % DIAL_STEPS
  if (n === 0) return '0'
  if (n === DIAL_STEPS / 2) return 'π'
  const g = gcd(n, DIAL_STEPS)
  const num = n / g
  const den = DIAL_STEPS / g
  const sign = k < 0 ? '-' : ''
  return `${sign}${num === 1 ? '' : num}π/${den}`
}

function quantize(theta: number): number {
  let k = Math.round(theta / STEP)
  k = ((k % DIAL_STEPS) + DIAL_STEPS) % DIAL_STEPS
  if (k > DIAL_STEPS / 2) k -= DIAL_STEPS
  return k * STEP
}

export interface MachineTileProps {
  tile: Tile
  mode: 'tray' | 'pipeline'
  size?: number
  index?: number
  onTap?: () => void
  onRemove?: () => void
  onTheta?: (theta: number) => void
  onDragStart?: (e: React.PointerEvent, tile: Tile, index: number) => void
  ghost?: boolean
  className?: string
  ariaLabel?: string
}

export default function MachineTile({
  tile,
  mode,
  size = 64,
  index = 0,
  onTap,
  onRemove,
  onTheta,
  onDragStart,
  ghost,
  className,
  ariaLabel,
}: MachineTileProps) {
  const dial = tile.kind === 'phase' || tile.kind === 'spin'
  const [dragging, setDragging] = useState(false)
  const lastK = useRef<number | null>(null)
  const startPos = useRef<{ x: number; y: number } | null>(null)
  const tileRef = useRef<HTMLDivElement>(null)

  const theta = 'theta' in tile ? tile.theta : 0
  const label = useMemo(() => thetaLabel(theta), [theta])
  /** current θ in a ref so rapid taps accumulate against stale props */
  const thetaRef = useRef(theta)
  thetaRef.current = theta

  const glyph = GLYPHS[tile.kind]
  const meterLabel = tile.kind === 'meter0' ? '0' : tile.kind === 'meter1' ? '1' : null

  const handleBodyPointerDown = (e: React.PointerEvent) => {
    if (mode === 'tray') return
    if (!dial || !tileRef.current) return
    startPos.current = { x: e.clientX, y: e.clientY }
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
    const rect = tileRef.current.getBoundingClientRect()
    const dx = e.clientX - (rect.left + rect.width / 2)
    const dy = e.clientY - (rect.top + rect.height / 2)
    lastK.current = Math.round(Math.atan2(dy, dx) / STEP)
  }

  const handleBodyPointerMove = (e: React.PointerEvent) => {
    if (!dragging || !tileRef.current) return
    const rect = tileRef.current.getBoundingClientRect()
    const dx = e.clientX - (rect.left + rect.width / 2)
    const dy = e.clientY - (rect.top + rect.height / 2)
    const t = quantize(Math.atan2(dy, dx))
    const k = Math.round(t / STEP)
    if (k !== lastK.current) {
      lastK.current = k
      thetaRef.current = t
      onTheta?.(t)
      haptics.tick()
      sfx.tick()
    }
  }

  const handleBodyPointerUp = (e: React.PointerEvent) => {
    if (!dragging) return
    setDragging(false)
    e.currentTarget.releasePointerCapture(e.pointerId)
    const start = startPos.current
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) {
      // tap = +1 step (from the ref, so rapid taps accumulate)
      thetaRef.current = quantize(thetaRef.current + STEP)
      onTheta?.(thetaRef.current)
      haptics.tick()
      sfx.tick()
    }
    startPos.current = null
  }

  return (
    <motion.div
      ref={tileRef}
      layout
      className={cn(
        'relative flex shrink-0 select-none flex-col items-center justify-center overflow-hidden rounded-xl border bg-night-2 shadow-panel',
        'touch-none',
        ghost ? 'opacity-50' : 'opacity-100',
        className,
      )}
      style={{ width: size, height: size, borderColor: `${GRIDVERSE_BASE.accent}55` }}
      aria-label={ariaLabel}
    >
      {/* drag handle for pipeline tiles */}
      {mode === 'pipeline' && onDragStart && (
        <button
          type="button"
          aria-label="drag to reorder"
          className="absolute left-1 top-1/2 z-10 -translate-y-1/2 p-1 text-low"
          onPointerDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onDragStart(e, tile, index)
          }}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      )}

      {/* remove button */}
      {mode === 'pipeline' && onRemove && (
        <button
          type="button"
          aria-label="remove tile"
          className="absolute right-1 top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-night-3/80 text-mid"
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
            sfx.tick()
            haptics.tick()
          }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {/* dial surface */}
      {mode === 'pipeline' && dial ? (
        <div
          className="absolute inset-0"
          onPointerDown={handleBodyPointerDown}
          onPointerMove={handleBodyPointerMove}
          onPointerUp={handleBodyPointerUp}
          onPointerCancel={() => setDragging(false)}
        />
      ) : (
        <button
          type="button"
          className="absolute inset-0"
          aria-label={mode === 'tray' ? `add ${tile.kind}` : `tile ${tile.kind}`}
          onClick={() => {
            sfx.snap()
            haptics.tick()
            onTap?.()
          }}
        />
      )}

      {/* dial ring */}
      {dial && (
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="pointer-events-none absolute inset-0 opacity-40"
          aria-hidden
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={size * 0.4}
            fill="none"
            stroke={palette.line}
            strokeWidth={2}
          />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * Math.PI) / 6
            const x1 = size / 2 + Math.cos(a) * size * 0.32
            const y1 = size / 2 + Math.sin(a) * size * 0.32
            const x2 = size / 2 + Math.cos(a) * size * 0.4
            const y2 = size / 2 + Math.sin(a) * size * 0.4
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={palette.line} strokeWidth={1.5} />
          })}
          {/* pointer */}
          <line
            x1={size / 2}
            y1={size / 2}
            x2={size / 2 + Math.cos(theta) * size * 0.34}
            y2={size / 2 + Math.sin(theta) * size * 0.34}
            stroke={GRIDVERSE_BASE.accent}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <circle
            cx={size / 2 + Math.cos(theta) * size * 0.34}
            cy={size / 2 + Math.sin(theta) * size * 0.34}
            r={size * 0.045}
            fill={GRIDVERSE_BASE.accent}
          />
        </svg>
      )}

      {/* glyph */}
      <span
        className={cn(
          'pointer-events-none relative z-0 font-display text-h1 leading-none',
          tile.kind === 'meter0' || tile.kind === 'meter1' ? 'text-mid' : 'text-hi',
        )}
        style={{ fontSize: size * 0.42 }}
      >
        {glyph}
      </span>
      {meterLabel && (
        <span className="pointer-events-none absolute bottom-1.5 right-2 font-mono text-[10px] font-bold text-low">
          {meterLabel}
        </span>
      )}
      {dial && (
        <span className="pointer-events-none absolute bottom-1 font-mono text-[10px] font-bold text-mid">
          {label}
        </span>
      )}
    </motion.div>
  )
}
