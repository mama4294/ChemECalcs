import React, { useRef, useEffect } from 'react'
import { calculateHeadHeight, State } from '../pages/geometry/tank'
import { tankHeadParameters } from '../constants/ASME'
import { useThemeName } from '../components/visuals/useThemeColors'

type VolumeTick = { percent: number; label: string }

type CanvasProps = {
  state: State
  volumeTicks?: VolumeTick[] //volume scale marks on the tank wall
  onLevelChange?: (percent: number) => void //called while the liquid surface is dragged
}

const Canvas = ({ state, volumeTicks = [], onLevelChange }: CanvasProps) => {
  const themeName = useThemeName() //re-render (and redraw) in the new colors when the theme changes
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [canvasDimention, setCanvasDimention] = React.useState({
    width: containerRef.current?.clientWidth || 500,
    height: containerRef.current?.clientHeight || 500,
  })

  const limitingDimension = Math.min(canvasDimention.width, canvasDimention.height)

  //Determine max head dimensions for scaling
  const topHeadHeight = calculateHeadHeight({
    type: state.head,
    diameter: state.diameter.calculatedValue.value,
    angle: state.topConeAngle.calculatedValue.value,
  })
  const bottomHeadHeight = calculateHeadHeight({
    type: state.bottom,
    diameter: state.diameter.calculatedValue.value,
    angle: state.bottomConeAngle.calculatedValue.value,
  })

  //Calculate scale factor
  const longestWidth = state.diameter.calculatedValue.value
  const longestHeight = state.height.calculatedValue.value + topHeadHeight + bottomHeadHeight
  const maxLength = Math.max(longestWidth, longestHeight)
  const scaleFactor = limitingDimension / maxLength

  //Calculate scaled body dimensions
  const tankDiameter = state.diameter.calculatedValue.value * scaleFactor
  const tankHeight = state.height.calculatedValue.value * scaleFactor

  //center tank
  const tankTopLeft = { x: canvasDimention.width / 2 - tankDiameter / 2, y: topHeadHeight * scaleFactor }
  const tankTopMiddle = { x: tankTopLeft.x + tankDiameter / 2, y: tankTopLeft.y }
  const tankBottomMiddle = { x: tankTopLeft.x + tankDiameter / 2, y: tankTopLeft.y + tankHeight }

  const totalTankHeight = (topHeadHeight + state.height.calculatedValue.value + bottomHeadHeight) * scaleFactor
  const tankCenterX = canvasDimention.width / 2

  //Liquid animation state. The displayed level chases the input level on a damped spring (so it overshoots
  //and bobs), and the surface sloshes with a decaying standing wave that is kicked by each level change.
  const displayedPercentRef = useRef(state.liquidPercent)
  const levelVelocityRef = useRef(0) //percent per second
  const sloshRef = useRef({ amplitude: 0, phase: 0 }) //amplitude as a fraction of the tank diameter
  const targetPercentRef = useRef(state.liquidPercent)
  const animationFrameRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number | null>(null)

  //Liquid surface height (canvas y) at canvas x, including the slosh
  const surfaceY = (x: number) => {
    const baseY = totalTankHeight * (1 - displayedPercentRef.current / 100)
    const { amplitude, phase } = sloshRef.current
    if (amplitude === 0 || tankDiameter === 0) return baseY
    const xn = Math.max(-1, Math.min(1, (x - tankCenterX) / (tankDiameter / 2))) //-1 at left wall, 1 at right wall
    const tilt = Math.sin(phase) * xn //first sloshing mode: the surface rocks side to side
    const ripple = 0.4 * Math.sin(1.9 * phase + 1.3) * Math.cos(Math.PI * xn) //second mode: centre rises and falls
    return baseY + amplitude * tankDiameter * (tilt + ripple)
  }

  //Find colors
  let tankOutline = containerRef.current ? window.getComputedStyle(containerRef.current).stroke : 'black'
  let tankFill = containerRef.current ? window.getComputedStyle(containerRef.current).fill : 'black'

  useEffect(() => {
    if (containerRef.current) {
      tankOutline = window.getComputedStyle(containerRef.current).stroke
      tankFill = window.getComputedStyle(containerRef.current).fill
    }
  }, [])

  const draw = (ctx: CanvasRenderingContext2D) => {
    //clear canvas
    ctx.save()
    ctx.clearRect(0, 0, canvasDimention.width, canvasDimention.height)

    const clipPath = new Path2D()

    drawHead({
      ctx: clipPath,
      top: false,
      center: tankBottomMiddle,
      diameter: tankDiameter,
      type: state.bottom,
      angle: state.bottomConeAngle.calculatedValue.value,
    }) //bottom head
    clipPath.rect(tankTopLeft.x, tankTopLeft.y, tankDiameter, tankHeight) //draw tank body
    drawHead({
      ctx: clipPath,
      top: true,
      center: tankTopMiddle,
      diameter: tankDiameter,
      type: state.head,
      angle: state.topConeAngle.calculatedValue.value,
    }) //top head

    ctx.clip(clipPath)

    //draw liquid with its (possibly sloshing) surface
    ctx.fillStyle = `${tankFill}`
    ctx.beginPath()
    ctx.moveTo(0, surfaceY(0))
    for (let x = 4; x <= canvasDimention.width; x += 4) ctx.lineTo(x, surfaceY(x))
    ctx.lineTo(canvasDimention.width, canvasDimention.height)
    ctx.lineTo(0, canvasDimention.height)
    ctx.closePath()
    ctx.fill()

    //draw tank
    ctx.lineWidth = 5
    ctx.strokeStyle = tankOutline
    ctx.beginPath()
    drawHead({
      ctx: ctx,
      top: false,
      center: tankBottomMiddle,
      diameter: tankDiameter,
      type: state.bottom,
      angle: state.bottomConeAngle.calculatedValue.value,
    }) //bottom head
    ctx.rect(tankTopLeft.x, tankTopLeft.y, tankDiameter, tankHeight) //draw tank body
    drawHead({
      ctx: ctx,
      top: true,
      center: tankTopMiddle,
      diameter: tankDiameter,
      type: state.head,
      angle: state.topConeAngle.calculatedValue.value,
    }) //top head
    ctx.stroke()
    ctx.restore()

    //Volume scale: tick marks on the right wall, labelled outside the tank when there is room
    const rightWall = tankTopLeft.x + tankDiameter
    const labelsOutside = canvasDimention.width - rightWall > 70
    ctx.save()
    ctx.strokeStyle = tankOutline
    ctx.fillStyle = tankOutline
    ctx.globalAlpha = 0.75
    ctx.lineWidth = 1.5
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif'
    ctx.textBaseline = 'middle'
    ctx.textAlign = labelsOutside ? 'left' : 'right'
    for (const tick of volumeTicks) {
      const y = totalTankHeight * (1 - tick.percent / 100)
      ctx.beginPath()
      ctx.moveTo(rightWall - 10, y)
      ctx.lineTo(rightWall, y)
      ctx.stroke()
      ctx.fillText(tick.label, labelsOutside ? rightWall + 8 : rightWall - 14, y)
    }
    ctx.restore()
  }

  //Dragging the liquid surface sets the level
  const draggingRef = useRef(false)
  const levelFromPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const y = ((event.clientY - rect.top) / rect.height) * canvasDimention.height
    return Math.max(0, Math.min(100, (1 - y / totalTankHeight) * 100))
  }
  const isOverTank = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * canvasDimention.width
    return x >= tankTopLeft.x && x <= tankTopLeft.x + tankDiameter
  }
  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onLevelChange || !isOverTank(event)) return
    draggingRef.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    onLevelChange(levelFromPointer(event))
  }
  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onLevelChange) return
    event.currentTarget.style.cursor = draggingRef.current || isOverTank(event) ? 'ns-resize' : 'default'
    if (draggingRef.current) onLevelChange(levelFromPointer(event))
  }
  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
  }

  interface HeadCtx {
    ctx: CanvasRenderingContext2D | Path2D
    top: boolean
    center: { x: number; y: number }
    diameter: number
    type: string
    angle: number
  }

  const drawHead = ({ ctx, top, center, diameter, type, angle }: HeadCtx) => {
    if (type == 'hemisphere') {
      drawHemisphere({ ctx: ctx, top: top, center: center, diameter: diameter, type: type, angle: angle })
    } else if (type == 'cone') {
      drawCone({ ctx: ctx, top: top, center: center, diameter: diameter, type: type, angle: angle })
    } else if (
      type == 'ellipsoidal (2:1)' ||
      type == 'ASME F&D' ||
      type == 'ASME 80/10 F&D' ||
      type == 'ASME 80/6 F&D'
    ) {
      drawASMEHead({ ctx: ctx, top: top, center: center, diameter: diameter, type: type, angle: angle })
    }
  }

  const drawHemisphere = ({ ctx, top, center, diameter }: HeadCtx) => {
    ctx.arc(center.x, center.y, diameter / 2, top ? Math.PI : 0, top ? 0 : Math.PI)
  }

  const drawASMEHead = ({ ctx, top, center, diameter, type }: HeadCtx) => {
    const CR = tankHeadParameters[type as keyof typeof tankHeadParameters]?.CR
    const KR = tankHeadParameters[type as keyof typeof tankHeadParameters]?.KR

    if (!CR || !KR) {
      console.error('Error: CR or KR is undefined')
      return undefined
    }

    const crownRadus = diameter * CR
    const knuckleRadius = diameter * KR

    const crownAngle = Math.asin((diameter / 2 - knuckleRadius) / (crownRadus - knuckleRadius)) //radians
    const knuckleAngle = Math.PI / 2 - crownAngle // radians

    const knuckleCenter = { x: diameter / 2 - knuckleRadius, y: 0 }
    const crownCenter = { x: 0, y: (diameter / 2 - knuckleRadius) / Math.tan(crownAngle) }

    if (top) {
      ctx.arc(center.x - knuckleCenter.x, center.y, knuckleRadius, Math.PI, Math.PI + knuckleAngle, false) //knuckle
      ctx.arc(
        center.x,
        center.y + crownCenter.y,
        crownRadus,
        Math.PI * (3 / 2) - crownAngle,
        Math.PI * (3 / 2) + crownAngle,
        false
      ) //crown
      ctx.arc(center.x + knuckleCenter.x, center.y, knuckleRadius, 0 - knuckleAngle, 0, false) //knuckle
    } else {
      ctx.arc(center.x - knuckleCenter.x, center.y, knuckleRadius, Math.PI, Math.PI - knuckleAngle, true) //knuckle
      ctx.arc(center.x, center.y - crownCenter.y, crownRadus, Math.PI / 2 + crownAngle, Math.PI / 2 - crownAngle, true) //crown
      ctx.arc(center.x + knuckleCenter.x, center.y, knuckleRadius, 0 + knuckleAngle, 0, true) //knuckle
    }
  }

  const drawCone = ({ ctx, top, center, diameter, angle }: HeadCtx) => {
    const radius = diameter / 2
    const height = radius / Math.tan(((90 - angle) * Math.PI) / 180)

    if (top) {
      ctx.moveTo(center.x + radius, center.y)
      ctx.lineTo(center.x, center.y - height)
      ctx.lineTo(center.x - radius, center.y)
    } else {
      ctx.moveTo(center.x - radius, center.y)
      ctx.lineTo(center.x, center.y + height)
      ctx.lineTo(center.x + radius, center.y)
    }
  }

  //Fit the drawing to its card: full card width, up to 500 px tall
  useEffect(() => {
    const handleResize = () => {
      const width = containerRef.current?.clientWidth || 500
      setCanvasDimention({ width, height: 500 })
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const redraw = () => {
    const context = canvasRef.current?.getContext('2d')
    if (context) draw(context)
  }

  //Keep the latest draw function for the animation loop (it closes over the current tank geometry)
  const redrawRef = useRef(redraw)
  redrawRef.current = redraw

  //Redraw for any input change; level changes are animated by the loop below
  useEffect(() => {
    if (animationFrameRef.current === null) redraw()
  }, [state, canvasDimention.width, canvasDimention.height, volumeTicks.map(tick => tick.label).join(), themeName]) //resizing clears the canvas, so redraw

  //Kick the liquid when the level changes
  useEffect(() => {
    const newPercent = state.liquidPercent
    const change = newPercent - targetPercentRef.current
    targetPercentRef.current = newPercent
    if (change === 0) return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) {
      displayedPercentRef.current = newPercent
      levelVelocityRef.current = 0
      sloshRef.current = { amplitude: 0, phase: 0 }
      redrawRef.current()
      return
    }

    //Bigger level changes slosh harder, capped so the surface never leaves the tank
    const MAX_AMPLITUDE = 0.07
    const kick = Math.min(Math.abs(change) / 100, 1) * 0.12 + 0.01
    sloshRef.current.amplitude = Math.min(sloshRef.current.amplitude + kick, MAX_AMPLITUDE)

    if (animationFrameRef.current !== null) return //already animating; the new target is picked up

    const SPRING_STIFFNESS = 60 //1/s²: how quickly the level chases the new value
    const SPRING_DAMPING = 0.55 //below 1, so the level overshoots slightly and bobs
    const SLOSH_FREQUENCY = 9 //rad/s
    const SLOSH_DECAY_TIME = 0.7 //s

    const step = (time: number) => {
      const dt = lastFrameTimeRef.current === null ? 1 / 60 : Math.min((time - lastFrameTimeRef.current) / 1000, 0.05)
      lastFrameTimeRef.current = time

      const target = targetPercentRef.current
      const offset = target - displayedPercentRef.current
      const acceleration =
        SPRING_STIFFNESS * offset - 2 * SPRING_DAMPING * Math.sqrt(SPRING_STIFFNESS) * levelVelocityRef.current
      levelVelocityRef.current += acceleration * dt
      displayedPercentRef.current = Math.max(
        0,
        Math.min(100, displayedPercentRef.current + levelVelocityRef.current * dt)
      )

      sloshRef.current.amplitude *= Math.exp(-dt / SLOSH_DECAY_TIME)
      sloshRef.current.phase += SLOSH_FREQUENCY * dt

      const settled =
        Math.abs(offset) < 0.01 && Math.abs(levelVelocityRef.current) < 0.05 && sloshRef.current.amplitude < 0.001
      if (settled) {
        displayedPercentRef.current = target
        levelVelocityRef.current = 0
        sloshRef.current = { amplitude: 0, phase: 0 }
        animationFrameRef.current = null
        lastFrameTimeRef.current = null
        redrawRef.current()
        return
      }

      redrawRef.current()
      animationFrameRef.current = window.requestAnimationFrame(step)
    }
    animationFrameRef.current = window.requestAnimationFrame(step)
  }, [state.liquidPercent])

  //Stop the animation if the page is left mid-slosh
  useEffect(() => {
    return () => {
      if (animationFrameRef.current !== null) window.cancelAnimationFrame(animationFrameRef.current)
    }
  }, [])

  return (
    <div className="h-full w-full fill-secondary stroke-base-content" ref={containerRef}>
      <canvas
        ref={canvasRef}
        width={canvasDimention.width}
        height={canvasDimention.height}
        className="touch-none"
        role="img"
        aria-label={`Tank drawing, ${Math.round(state.liquidPercent)}% full`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
    </div>
  )
}

export default Canvas
