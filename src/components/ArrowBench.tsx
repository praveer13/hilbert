import { motion } from 'framer-motion'
import { cn } from '@/kit/lib'
import { kitSettings } from '@/kit/lib'
import { GRIDVERSE_BASE } from '@/kit'
import { cabs, type State } from '@/game/hilbert'

const palette = GRIDVERSE_BASE.palette

function polar(cx: number, cy: number, r: number, theta: number) {
  return { x: cx + r * Math.cos(theta), y: cy + r * Math.sin(theta) }
}

function headPoints(x2: number, y2: number, angle: number, size: number): string {
  const tip = polar(x2, y2, size * 1.4, angle)
  const base = polar(x2, y2, -size * 0.5, angle)
  const left = polar(base.x, base.y, size * 0.55, angle + Math.PI / 2)
  const right = polar(base.x, base.y, size * 0.55, angle - Math.PI / 2)
  return `${tip.x},${tip.y} ${left.x},${left.y} ${right.x},${right.y}`
}

function DiskArrows({
  components,
  labels,
  size,
  ghost,
}: {
  components: State
  labels?: string[]
  size: number
  ghost?: boolean
}) {
  const reduce = kitSettings().reduceMotion
  const cx = size / 2
  const cy = size / 2
  const r = size * 0.42
  const headSize = Math.max(4, size * 0.055)
  const isGhost = ghost ?? false

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="touch-none"
      aria-label="unit-disk arrow bench"
    >
      {/* faint axes */}
      <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke={palette.line} strokeWidth={1} opacity={0.4} />
      <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke={palette.line} strokeWidth={1} opacity={0.4} />
      {/* rim */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={palette.line} strokeWidth={1.5} opacity={0.7} />
      {components.map((c, i) => {
        const mag = cabs(c)
        const angle = Math.atan2(c.im, c.re)
        const tip = polar(cx, cy, mag * r, angle)
        const isZeroArrow = i % 2 === 0
        const color = isZeroArrow ? palette.mint : palette.violet
        const lineAnim = reduce ? {} : { x2: tip.x, y2: tip.y }
        const headAnim = reduce ? {} : { points: headPoints(tip.x, tip.y, angle, headSize) }
        return (
          <g key={i} opacity={isGhost ? 0.55 : 1}>
            <motion.line
              x1={cx}
              y1={cy}
              x2={tip.x}
              y2={tip.y}
              stroke={color}
              strokeWidth={isGhost ? 2 : 3}
              strokeDasharray={isGhost ? '4 3' : undefined}
              strokeLinecap="round"
              animate={lineAnim}
              transition={{ duration: reduce ? 0 : 0.42, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.polygon
              points={headPoints(tip.x, tip.y, angle, headSize)}
              fill={isZeroArrow ? color : 'transparent'}
              stroke={color}
              strokeWidth={2}
              strokeDasharray={isGhost ? '3 2' : undefined}
              animate={headAnim}
              transition={{ duration: reduce ? 0 : 0.42, ease: [0.16, 1, 0.3, 1] }}
            />
          </g>
        )
      })}
      {labels && (
        <g>
          {labels.map((label, i) => (
            <text
              key={i}
              x={cx + (i === 0 ? -r * 0.62 : r * 0.62)}
              y={cy + r * 0.72}
              fill={palette.mid}
              fontSize={size * 0.12}
              textAnchor="middle"
              className="font-mono font-bold"
            >
              {label}
            </text>
          ))}
        </g>
      )}
    </svg>
  )
}

export interface ArrowBenchProps {
  state: State
  target?: State
  ghost?: boolean
  labels?: string[]
  size?: number
  className?: string
  stageName?: string
}

export default function ArrowBench({
  state,
  target,
  ghost,
  labels,
  size = 220,
  className,
  stageName,
}: ArrowBenchProps) {
  const d = state.length
  const diskSize = d > 2 ? Math.round(size * 0.55) : size

  if (d === 2) {
    return (
      <div className={cn('relative flex flex-col items-center', className)}>
        <DiskArrows components={state} labels={labels ?? ['0', '1']} size={diskSize} ghost={ghost} />
        {target && target.length === 2 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <DiskArrows components={target} labels={labels ?? ['0', '1']} size={diskSize} ghost />
          </div>
        )}
        {stageName && <span className="mt-1 text-caption font-bold uppercase text-mid">{stageName}</span>}
      </div>
    )
  }

  if (d === 4) {
    const left: State = [state[0]!, state[1]!]
    const right: State = [state[2]!, state[3]!]
    return (
      <div className={cn('relative flex flex-col items-center', className)}>
        <div className="grid grid-cols-2 gap-2">
          <DiskArrows components={left} labels={labels ?? ['00', '01']} size={diskSize} ghost={ghost} />
          <DiskArrows components={right} labels={labels ?? ['10', '11']} size={diskSize} ghost={ghost} />
        </div>
        {target && target.length === 4 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="grid grid-cols-2 gap-2">
              <DiskArrows components={[target[0]!, target[1]!]} labels={labels ?? ['00', '01']} size={diskSize} ghost />
              <DiskArrows components={[target[2]!, target[3]!]} labels={labels ?? ['10', '11']} size={diskSize} ghost />
            </div>
          </div>
        )}
        {stageName && <span className="mt-1 text-caption font-bold uppercase text-mid">{stageName}</span>}
      </div>
    )
  }

  // Fallback: just render the first two components on one disk
  return (
    <div className={cn('flex flex-col items-center', className)}>
      <DiskArrows components={state.slice(0, 2)} labels={labels} ghost={ghost} size={diskSize} />
    </div>
  )
}
