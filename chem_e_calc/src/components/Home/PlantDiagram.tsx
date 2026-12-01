import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

/**
 * Home page hero: a small process flow diagram drawn with P&ID conventions.
 * Feed tank → pump → pipe run (flow loop + control valve) → bioreactor → product.
 * Each piece of equipment links to the calculator that sizes or checks it.
 */

type EquipmentLinkProps = {
  href: string
  label: string
  focusBox: { x: number; y: number; width: number; height: number }
  children: React.ReactNode
}

//Wraps a piece of equipment: highlights on hover, and shows a dashed drafting box on keyboard focus
const EquipmentLink = ({ href, label, focusBox, children }: EquipmentLinkProps) => (
  <Link href={href} passHref>
    <a aria-label={label} className="group cursor-pointer outline-none">
      <g className="text-base-content/70 transition-colors duration-150 group-hover:text-secondary group-focus-visible:text-secondary dark:group-hover:text-primary dark:group-focus-visible:text-primary">
        <rect {...focusBox} fill="transparent" stroke="none" />
        <rect
          {...focusBox}
          rx={6}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 4"
          className="opacity-0 group-focus-visible:opacity-100"
        />
        {children}
      </g>
    </a>
  </Link>
)

type CaptionProps = { x: number; y: number; name: string; tag: string; anchor?: 'start' | 'middle' }

//Calculator name with the equipment tag underneath, lettered like a drawing callout
const Caption = ({ x, y, name, tag, anchor = 'middle' }: CaptionProps) => (
  <text x={x} y={y} textAnchor={anchor} fill="currentColor" stroke="none" className="font-drawing">
    <tspan fontSize={18} fontWeight={600}>
      {name}
    </tspan>
    <tspan x={x} dy={17} fontSize={13} fontWeight={500} className="opacity-70">
      {tag}
    </tspan>
  </text>
)

const Bubble = ({ cx, cy, text }: { cx: number; cy: number; text: string }) => (
  <g>
    <circle cx={cx} cy={cy} r={16} className="fill-base-100" stroke="currentColor" />
    <text
      x={cx}
      y={cy + 4}
      textAnchor="middle"
      fontSize={11}
      fontWeight={600}
      fill="currentColor"
      stroke="none"
      className="font-drawing"
    >
      {text}
    </text>
  </g>
)

//Rounded so server and browser render identical SVG (avoids hydration mismatches)
const round = (value: number) => Math.round(value * 100) / 100

/**
 * Seconds since the drawing came into view. Runs only while the drawing is on screen, and stays at 0
 * (a still frame) when the user prefers reduced motion.
 */
const useDiagramClock = (target: React.RefObject<SVGSVGElement>) => {
  const [time, setTime] = useState(0)

  useEffect(() => {
    const element = target.current
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame: number | null = null
    let last: number | null = null
    const step = (now: number) => {
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05)
      last = now
      setTime(previous => previous + dt)
      frame = window.requestAnimationFrame(step)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && frame === null) {
        last = null
        frame = window.requestAnimationFrame(step)
      } else if (!entry?.isIntersecting && frame !== null) {
        window.cancelAnimationFrame(frame)
        frame = null
      }
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      if (frame !== null) window.cancelAnimationFrame(frame)
    }
  }, [target])

  return time
}

type LiquidProps = {
  id: string
  vesselOutline: string //closed path of the vessel interior, used to clip the liquid
  left: number
  right: number
  restLevel: number //surface height at rest (SVG y)
  markerX: number
  surfaceAt: (xn: number) => number //surface offset in px at normalised position -1 (left wall) to 1 (right wall)
}

//Liquid filling a vessel up to a moving surface, with the drafting ▽ level mark riding on it
const Liquid = ({ id, vesselOutline, left, right, restLevel, markerX, surfaceAt }: LiquidProps) => {
  const centre = (left + right) / 2
  const halfWidth = (right - left) / 2
  const yAt = (x: number) => round(restLevel + surfaceAt((x - centre) / halfWidth))
  const points = Array.from({ length: 25 }, (_, i) => left + ((right - left) * i) / 24)
  const surface = points.map((x, i) => `${i === 0 ? 'M' : 'L'}${round(x)} ${yAt(x)}`).join(' ')
  const markerY = yAt(markerX)
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={vesselOutline} />
        </clipPath>
      </defs>
      <path
        d={`${surface} L${right} 300 L${left} 300 Z`}
        clipPath={`url(#${id})`}
        className="fill-secondary/40 dark:fill-primary/30"
        stroke="none"
      />
      <path d={surface} clipPath={`url(#${id})`} strokeWidth={1.25} />
      <path
        d={`M${markerX - 6} ${round(markerY - 9)} H${markerX + 6} L${markerX} ${round(markerY - 1)} Z`}
        fill="currentColor"
        stroke="none"
      />
    </g>
  )
}

//Side view of a turbine impeller: blades sweep across the shaft as it turns; blades behind the shaft are dimmed
const Impeller = ({ y, radius, angle }: { y: number; radius: number; angle: number }) => (
  <g>
    <path d={`M${700 - radius + 2} ${y} H${700 + radius - 2}`} />
    {Array.from({ length: 4 }, (_, i) => {
      const theta = angle + (i * Math.PI) / 2
      const width = Math.max(2, 8 * Math.abs(Math.sin(theta)))
      return (
        <rect
          key={i}
          x={round(700 + Math.cos(theta) * radius - width / 2)}
          y={y - 6}
          width={round(width)}
          height={12}
          fill="currentColor"
          stroke="none"
          opacity={Math.sin(theta) < 0 ? 0.45 : 1}
        />
      )
    })}
  </g>
)

export const PlantDiagram = () => {
  const svgRef = useRef<SVGSVGElement>(null)
  const time = useDiagramClock(svgRef)

  //Feed tank: a gentle slosh that ebbs and flows
  const tankSwell = 4 * (0.6 + 0.4 * Math.sin(time * 0.45))
  const tankSurface = (xn: number) =>
    tankSwell * (Math.sin(time * 2.2) * xn + 0.35 * Math.sin(time * 4.1 + 1) * Math.cos(Math.PI * xn))

  //Bioreactor: the agitator keeps the surface choppy
  const reactorSurface = (xn: number) =>
    2.5 * Math.sin(time * 3.6) * xn + 1.4 * Math.sin(xn * 5 * Math.PI - time * 7) + 1.2 * Math.cos(Math.PI * xn)
  const impellerAngle = time * 2 * Math.PI * 1.1 //about 1 revolution per second

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1000 350"
      className="h-auto w-full min-w-[720px]"
      role="group"
      aria-label="Process flow diagram: select a piece of equipment to open its calculator"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Process stream, drawn once on page load (see .stream-draw in globals.css) */}
      <g className="text-secondary dark:text-primary" strokeWidth={3} strokeLinecap="butt">
        <path className="stream-draw" pathLength={1} d="M24 56 H110 V88" />
        <path className="stream-draw [animation-delay:250ms]" pathLength={1} d="M110 262 V280 H232" />
        <path className="stream-draw [animation-delay:500ms]" pathLength={1} d="M250 262 V150 H640" />
        <path className="stream-draw [animation-delay:900ms]" pathLength={1} d="M700 274 V304 H962" />
        <path d="M98 76 L110 90 L122 76" strokeWidth={2.5} />
        <path d="M318 143 L332 150 L318 157 Z" fill="currentColor" stroke="none" />
        <path d="M950 297 L964 304 L950 311 Z" fill="currentColor" stroke="none" />
      </g>

      {/* Pump: part of the drawing, no calculator of its own */}
      <g className="text-base-content/50">
        <circle cx={250} cy={280} r={18} className="fill-base-100" />
        <path d="M240 296 L234 306 H266 L260 296" />
      </g>

      <EquipmentLink href="/geometry/tank" label="Tank volume" focusBox={{ x: 44, y: 70, width: 132, height: 280 }}>
        <path d="M60 110 A50 22 0 0 1 160 110 M60 110 V240 M160 110 V240 M60 240 A50 22 0 0 0 160 240" />
        <path d="M72 256 V292 M148 256 V292" />
        <Liquid
          id="tank-liquid"
          vesselOutline="M60 110 A50 22 0 0 1 160 110 V240 A50 22 0 0 1 60 240 Z"
          left={60}
          right={160}
          restLevel={164}
          markerX={130}
          surfaceAt={tankSurface}
        />
        <Caption x={110} y={322} name="Tank volume" tag="TK-101" />
      </EquipmentLink>

      <EquipmentLink
        href="/fluids/pressuredrop"
        label="Pressure drop"
        focusBox={{ x: 284, y: 132, width: 140, height: 82 }}
      >
        <Caption x={354} y={180} name="Pressure drop" tag={'1½"-P-101'} />
      </EquipmentLink>

      <EquipmentLink href="/controls/mA" label="4–20 mA loop" focusBox={{ x: 424, y: 72, width: 196, height: 50 }}>
        {/* Orifice plate, flow transmitter, controller and the dashed electrical signal to the valve */}
        <path d="M440 138 V162 M446 138 V162 M443 138 V112" />
        <path d="M459 96 H504 M520 112 V118" strokeDasharray="5 4" strokeWidth={1.5} />
        <Bubble cx={443} cy={96} text="FT" />
        <Bubble cx={520} cy={96} text="FIC" />
        <Caption x={544} y={92} name="4–20 mA loop" tag="FIC-101" anchor="start" />
      </EquipmentLink>

      <EquipmentLink
        href="/fluids/valveSizing"
        label="Valve sizing"
        focusBox={{ x: 488, y: 114, width: 64, height: 98 }}
      >
        <path d="M506 128 A14 10 0 0 1 534 128 Z M520 128 V140" />
        <path d="M506 140 L534 160 V140 L506 160 Z" className="fill-base-100" />
        <Caption x={520} y={186} name="Valve sizing" tag="FV-101" />
      </EquipmentLink>

      <EquipmentLink
        href="/fermentation/scaleup"
        label="Agitation scale-up"
        focusBox={{ x: 624, y: 30, width: 152, height: 320 }}
      >
        <path d="M640 110 A60 24 0 0 1 760 110 M640 110 V250 M760 110 V250 M640 250 A60 24 0 0 0 760 250" />
        <path d="M652 266 V292 M748 266 V292" />
        <rect x={688} y={40} width={24} height={22} rx={2} />
        <text
          x={700}
          y={56}
          textAnchor="middle"
          fontSize={12}
          fontWeight={600}
          fill="currentColor"
          stroke="none"
          className="font-drawing"
        >
          M
        </text>
        <Liquid
          id="reactor-liquid"
          vesselOutline="M640 110 A60 24 0 0 1 760 110 V250 A60 24 0 0 1 640 250 Z"
          left={640}
          right={760}
          restLevel={132}
          markerX={742}
          surfaceAt={reactorSurface}
        />
        <path d="M700 62 V222" />
        <Impeller y={170} radius={20} angle={impellerAngle} />
        <Impeller y={222} radius={22} angle={impellerAngle + 0.4} />
        <Caption x={700} y={326} name="Agitation scale-up" tag="R-201" />
      </EquipmentLink>

      <EquipmentLink
        href="/fermentation/our"
        label="Respiration (OUR, CER, RQ)"
        focusBox={{ x: 732, y: 16, width: 256, height: 54 }}
      >
        {/* Off-gas vent to an O₂/CO₂ analyzer */}
        <path d="M740 92 V40 H850" strokeWidth={1.5} />
        <Bubble cx={866} cy={40} text="AT" />
        <Caption x={890} y={36} name="Off-gas OUR" tag="AT-201" anchor="start" />
      </EquipmentLink>
    </svg>
  )
}
