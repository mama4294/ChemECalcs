import { useEffect, useRef, useState } from 'react'
import { formatNumber } from '../../utils/units'
import { prefersReducedMotion } from './useThemeColors'

export type VesselGeometry = {
  label: string
  diameter: number //m
  liquidHeight: number //m
  impellerDiameter: number //m
  shaftSpeed: number //rpm
  tipSpeed: number //m/s
}

const DRAWING_HEIGHT = 260 //px available for the taller vessel
const BLADES = 6
//Screen rotation runs slower than real life (real impellers blur), but keeps the true speed ratio
const VISUAL_SPEED_FACTOR = 0.35
const MAX_VISUAL_REV_PER_S = 3

type Layout = { scale: number; gap: number }

//Rounded so server and browser render identical SVG (avoids hydration mismatches)
const round = (value: number) => Math.round(value * 100) / 100

const Vessel = ({ vessel, angle, x, layout }: { vessel: VesselGeometry; angle: number; x: number; layout: Layout }) => {
  const { scale } = layout
  const width = round(vessel.diameter * scale)
  const wallHeight = round(vessel.liquidHeight * scale * 1.2) //vessel drawn a little taller than the liquid
  const liquidTop = round(DRAWING_HEIGHT - vessel.liquidHeight * scale)
  const top = DRAWING_HEIGHT - wallHeight
  const impellerHalf = round((vessel.impellerDiameter * scale) / 2)
  const impellerY = round(DRAWING_HEIGHT - Math.max(vessel.impellerDiameter * scale, 6)) //clearance ≈ one impeller diameter
  const centre = round(x + width / 2)
  const bladeHeight = round(Math.max(impellerHalf * 0.5, 4))

  //Side view of a Rushton turbine: blades move across as they rotate; the ones behind the shaft are dimmed
  const blades = Array.from({ length: BLADES }, (_, i) => {
    const theta = angle + (i * 2 * Math.PI) / BLADES
    return {
      offset: round(Math.cos(theta) * impellerHalf),
      front: Math.sin(theta) > 0,
      edgeOn: round(Math.abs(Math.sin(theta))),
    }
  })

  return (
    <g>
      <path
        d={`M${x} ${top} V${DRAWING_HEIGHT} H${x + width} V${top}`}
        className="stroke-base-content"
        fill="none"
        strokeWidth={2}
      />
      <rect x={x + 1} y={liquidTop} width={width - 2} height={DRAWING_HEIGHT - liquidTop} className="fill-primary/20" />
      <line x1={centre} x2={centre} y1={top - 14} y2={impellerY} className="stroke-base-content" strokeWidth={2} />
      <rect x={centre - 7} y={top - 26} width={14} height={12} rx={2} className="fill-base-content" />
      <line
        x1={centre - impellerHalf * 0.3}
        x2={centre + impellerHalf * 0.3}
        y1={impellerY}
        y2={impellerY}
        className="stroke-base-content"
        strokeWidth={2}
      />
      {blades.map((blade, i) => (
        <rect
          key={i}
          x={round(centre + blade.offset - Math.max(1.5, impellerHalf * 0.12 * blade.edgeOn))}
          y={round(impellerY - bladeHeight / 2)}
          width={round(Math.max(3, impellerHalf * 0.24 * blade.edgeOn))}
          height={bladeHeight}
          className={blade.front ? 'fill-primary' : 'fill-primary/40'}
        />
      ))}
      <text x={centre} y={DRAWING_HEIGHT + 22} textAnchor="middle" className="fill-base-content text-sm font-semibold">
        {vessel.label}
      </text>
      <text x={centre} y={DRAWING_HEIGHT + 38} textAnchor="middle" className="fill-base-content text-xs opacity-70">
        {formatNumber(vessel.shaftSpeed, 3)} rpm
      </text>
      <text x={centre} y={DRAWING_HEIGHT + 53} textAnchor="middle" className="fill-base-content text-xs opacity-70">
        tip {formatNumber(vessel.tipSpeed, 3)} m/s
      </text>
    </g>
  )
}

/**
 * The base and scaled vessels drawn to the same scale, with impellers turning at the true ratio of shaft speeds.
 * Switching scale-up method shows how much the large impeller has to slow down (or speed up).
 */
export const AgitatedVessels = ({ base, scaled }: { base: VesselGeometry; scaled: VesselGeometry }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(560)
  const [angles, setAngles] = useState({ base: 0, scaled: 0 })
  const speedsRef = useRef({ base: base.shaftSpeed, scaled: scaled.shaftSpeed })
  speedsRef.current = { base: base.shaftSpeed, scaled: scaled.shaftSpeed }

  useEffect(() => {
    const measure = () => setWidth(containerRef.current?.clientWidth || 560)
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  useEffect(() => {
    if (prefersReducedMotion()) {
      setAngles({ base: 0.4, scaled: 0.4 })
      return
    }
    let frame: number
    let last: number | null = null
    const toRadPerS = (rpm: number) =>
      Math.min((Math.abs(rpm) / 60) * VISUAL_SPEED_FACTOR, MAX_VISUAL_REV_PER_S) * 2 * Math.PI || 0
    const step = (time: number) => {
      const dt = last === null ? 0 : Math.min((time - last) / 1000, 0.05)
      last = time
      setAngles(previous => ({
        base: previous.base + toRadPerS(speedsRef.current.base) * dt,
        scaled: previous.scaled + toRadPerS(speedsRef.current.scaled) * dt,
      }))
      frame = window.requestAnimationFrame(step)
    }
    frame = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const valid = [base, scaled].every(
    vessel => vessel.diameter > 0 && vessel.liquidHeight > 0 && Number.isFinite(vessel.shaftSpeed)
  )
  if (!valid) return <p className="text-sm opacity-70">Enter valid vessel dimensions to see the comparison.</p>

  //One scale for both vessels so their relative size is true
  const gap = 96
  const horizontalScale = (width - gap - 16) / (base.diameter + scaled.diameter)
  const verticalScale = (DRAWING_HEIGHT - 30) / (Math.max(base.liquidHeight, scaled.liquidHeight) * 1.2)
  const layout = { scale: Math.min(horizontalScale, verticalScale), gap }
  const baseWidth = base.diameter * layout.scale
  const scaledWidth = scaled.diameter * layout.scale
  const startX = round((width - baseWidth - gap - scaledWidth) / 2)

  return (
    <div ref={containerRef} className="w-full">
      <svg
        width={width}
        height={DRAWING_HEIGHT + 60}
        role="img"
        aria-label={`Base vessel at ${formatNumber(base.shaftSpeed, 3)} rpm and scaled vessel at ${formatNumber(
          scaled.shaftSpeed,
          3
        )} rpm, drawn to the same scale`}
      >
        <Vessel vessel={base} angle={angles.base} x={startX} layout={layout} />
        <Vessel vessel={scaled} angle={angles.scaled} x={startX + baseWidth + gap} layout={layout} />
      </svg>
    </div>
  )
}
