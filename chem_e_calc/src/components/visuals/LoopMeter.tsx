import { useEffect, useRef, useState } from 'react'
import { formatNumber } from '../../utils/units'
import { prefersReducedMotion } from './useThemeColors'

const SCALE_MIN = 0 //mA
const SCALE_MAX = 24 //mA
const START_ANGLE = 150 //degrees, clockwise from +x (SVG), where 0 mA sits
const SWEEP = 240 //degrees from 0 mA to 24 mA
const CENTRE = { x: 160, y: 150 }
const RADIUS = 120

//NAMUR NE 43 signal levels
const FAILURE_LOW = 3.6
const FAILURE_HIGH = 21
const SPAN_LOW = 4
const SPAN_HIGH = 20

const angleFor = (mA: number) => {
  const clamped = Math.max(SCALE_MIN, Math.min(SCALE_MAX, mA))
  return START_ANGLE + ((clamped - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * SWEEP
}

const pointAt = (angle: number, radius: number) => {
  const radians = (angle * Math.PI) / 180
  //Rounded so server and browser render identical SVG (avoids hydration mismatches)
  return {
    x: Math.round((CENTRE.x + radius * Math.cos(radians)) * 100) / 100,
    y: Math.round((CENTRE.y + radius * Math.sin(radians)) * 100) / 100,
  }
}

const arcPath = (fromMA: number, toMA: number, radius: number) => {
  const start = pointAt(angleFor(fromMA), radius)
  const end = pointAt(angleFor(toMA), radius)
  const largeArc = angleFor(toMA) - angleFor(fromMA) > 180 ? 1 : 0
  return `M${start.x} ${start.y} A${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`
}

export const signalStatus = (mA: number) => {
  if (!Number.isFinite(mA)) return { tone: 'muted', text: 'Enter a signal value.' }
  if (mA <= FAILURE_LOW) return { tone: 'error', text: 'Fault: at or below 3.6 mA (NAMUR NE 43 failure, low).' }
  if (mA >= FAILURE_HIGH) return { tone: 'error', text: 'Fault: at or above 21 mA (NAMUR NE 43 failure, high).' }
  if (mA < SPAN_LOW) return { tone: 'warning', text: 'Below span: the process value is under the lower range limit.' }
  if (mA > SPAN_HIGH) return { tone: 'warning', text: 'Above span: the process value is over the upper range limit.' }
  return {
    tone: 'ok',
    text: `In span: ${formatNumber(((mA - SPAN_LOW) / (SPAN_HIGH - SPAN_LOW)) * 100, 3)}% of range.`,
  }
}

type LoopMeterProps = {
  milliAmps: number
  onChange: (milliAmps: number) => void
}

/**
 * Analog loop meter: 0–24 mA scale with NAMUR NE 43 fault and out-of-span bands.
 * Drag the needle (or use the arrow keys) to set the signal; the needle swings to new values with a little damping.
 */
export const LoopMeter = ({ milliAmps, onChange }: LoopMeterProps) => {
  const svgRef = useRef<SVGSVGElement>(null)
  const [needle, setNeedle] = useState(milliAmps)
  const needleRef = useRef({ position: milliAmps, velocity: 0 })
  const targetRef = useRef(milliAmps)
  const draggingRef = useRef(false)
  targetRef.current = Number.isFinite(milliAmps) ? milliAmps : 0

  //Damped needle movement, like a moving-coil meter
  useEffect(() => {
    if (prefersReducedMotion() || draggingRef.current) {
      needleRef.current = { position: targetRef.current, velocity: 0 }
      setNeedle(targetRef.current)
      return
    }
    let frame: number
    let last: number | null = null
    const step = (time: number) => {
      const dt = last === null ? 1 / 60 : Math.min((time - last) / 1000, 0.05)
      last = time
      const state = needleRef.current
      const offset = targetRef.current - state.position
      state.velocity += (120 * offset - 2 * 0.45 * Math.sqrt(120) * state.velocity) * dt
      state.position += state.velocity * dt
      setNeedle(state.position)
      if (Math.abs(offset) < 0.001 && Math.abs(state.velocity) < 0.01) {
        state.position = targetRef.current
        setNeedle(state.position)
        return
      }
      frame = window.requestAnimationFrame(step)
    }
    frame = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frame)
  }, [milliAmps])

  const milliAmpsFromPointer = (event: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return milliAmps
    const rect = svg.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 320 - CENTRE.x
    const y = ((event.clientY - rect.top) / rect.height) * 230 - CENTRE.y
    let angle = (Math.atan2(y, x) * 180) / Math.PI
    if (angle < START_ANGLE - 60) angle += 360 //unwrap so the scale runs continuously from 150° to 390°
    const fraction = (angle - START_ANGLE) / SWEEP
    return Math.round(Math.max(0, Math.min(1, fraction)) * (SCALE_MAX - SCALE_MIN) * 10) / 10 + SCALE_MIN
  }

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    draggingRef.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    onChange(milliAmpsFromPointer(event))
  }
  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (draggingRef.current) onChange(milliAmpsFromPointer(event))
  }
  const handlePointerUp = (event: React.PointerEvent<SVGSVGElement>) => {
    draggingRef.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
  }
  const handleKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    const step = event.shiftKey ? 1 : 0.1
    const current = Number.isFinite(milliAmps) ? milliAmps : 12
    if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
      event.preventDefault()
      onChange(Math.min(SCALE_MAX, Math.round((current + step) * 10) / 10))
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
      event.preventDefault()
      onChange(Math.max(SCALE_MIN, Math.round((current - step) * 10) / 10))
    }
  }

  const status = signalStatus(milliAmps)
  const needleTip = pointAt(angleFor(needle), RADIUS - 14)
  const ticks = Array.from({ length: SCALE_MAX - SCALE_MIN + 1 }, (_, i) => SCALE_MIN + i)

  return (
    <div className="w-full">
      <svg
        ref={svgRef}
        viewBox="0 0 320 230"
        className="mx-auto block w-full max-w-sm cursor-grab touch-none select-none rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary active:cursor-grabbing"
        role="slider"
        tabIndex={0}
        aria-label="Loop current"
        aria-valuemin={SCALE_MIN}
        aria-valuemax={SCALE_MAX}
        aria-valuenow={Number.isFinite(milliAmps) ? milliAmps : undefined}
        aria-valuetext={`${formatNumber(milliAmps, 3)} mA. ${status.text}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
      >
        {/* Signal bands: failure (NE 43), outside span, and the 4–20 mA measuring span */}
        <path d={arcPath(SCALE_MIN, FAILURE_LOW, RADIUS)} className="stroke-error" strokeWidth={10} fill="none" />
        <path d={arcPath(FAILURE_LOW, SPAN_LOW, RADIUS)} className="stroke-warning" strokeWidth={10} fill="none" />
        <path d={arcPath(SPAN_LOW, SPAN_HIGH, RADIUS)} className="stroke-success" strokeWidth={10} fill="none" />
        <path d={arcPath(SPAN_HIGH, FAILURE_HIGH, RADIUS)} className="stroke-warning" strokeWidth={10} fill="none" />
        <path d={arcPath(FAILURE_HIGH, SCALE_MAX, RADIUS)} className="stroke-error" strokeWidth={10} fill="none" />

        {ticks.map(mA => {
          const major = mA % 4 === 0
          const outer = pointAt(angleFor(mA), RADIUS - 8)
          const inner = pointAt(angleFor(mA), RADIUS - (major ? 22 : 15))
          const label = pointAt(angleFor(mA), RADIUS - 36)
          return (
            <g key={mA}>
              <line
                x1={outer.x}
                y1={outer.y}
                x2={inner.x}
                y2={inner.y}
                className="stroke-base-content"
                strokeWidth={major ? 2 : 1}
              />
              {major && (
                <text
                  x={label.x}
                  y={label.y + 4}
                  textAnchor="middle"
                  className="fill-base-content font-drawing"
                  fontSize={14}
                  fontWeight={600}
                >
                  {mA}
                </text>
              )}
            </g>
          )
        })}

        <text
          x={CENTRE.x}
          y={CENTRE.y + 44}
          textAnchor="middle"
          className="fill-base-content font-drawing"
          fontSize={26}
          fontWeight={600}
        >
          {formatNumber(milliAmps, 3)} mA
        </text>

        <line
          x1={CENTRE.x}
          y1={CENTRE.y}
          x2={needleTip.x}
          y2={needleTip.y}
          className="stroke-primary"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <circle cx={CENTRE.x} cy={CENTRE.y} r={7} className="fill-primary" />
      </svg>
      <p
        className={`mt-2 text-center text-sm ${
          status.tone === 'error' ? 'text-error' : status.tone === 'warning' ? 'text-warning' : 'opacity-80'
        }`}
        aria-live="polite"
      >
        {status.text}
      </p>
    </div>
  )
}
