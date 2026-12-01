import Link from 'next/link'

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
      <g className="text-base-content/70 transition-colors duration-150 group-hover:text-primary group-focus-visible:text-primary">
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

//Liquid level line with the drafting ▽ symbol
const Level = ({ x1, x2, y, markerX }: { x1: number; x2: number; y: number; markerX: number }) => (
  <g>
    <path d={`M${x1} ${y} H${x2}`} strokeDasharray="6 5" strokeWidth={1.25} />
    <path d={`M${markerX - 6} ${y - 9} H${markerX + 6} L${markerX} ${y - 1} Z`} fill="currentColor" stroke="none" />
  </g>
)

export const PlantDiagram = () => {
  return (
    <svg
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
      <g className="text-primary" strokeWidth={3} strokeLinecap="butt">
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
        <Level x1={66} x2={154} y={164} markerX={130} />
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
        <path d="M700 62 V222" />
        <path d="M682 170 H718 M680 222 H720" />
        <rect x={676} y={164} width={8} height={12} fill="currentColor" />
        <rect x={716} y={164} width={8} height={12} fill="currentColor" />
        <rect x={674} y={216} width={8} height={12} fill="currentColor" />
        <rect x={718} y={216} width={8} height={12} fill="currentColor" />
        <Level x1={646} x2={754} y={132} markerX={742} />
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
