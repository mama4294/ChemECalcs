import { useEffect, useRef } from 'react'
import { formatNumber } from '../../utils/units'
import { prefersReducedMotion, useThemeColors, withAlpha } from './useThemeColors'

type AeratedReactorProps = {
  vvm: number //gas volumes per liquid volume per minute
  oxygenOut: number //% v/v in the off-gas
  carbonDioxideOut: number //% v/v in the off-gas
}

type Bubble = { x: number; y: number; radius: number; speed: number; phase: number }

const HEIGHT = 260
const VESSEL_WIDTH = 150
const LIQUID_TOP = 70
const VESSEL_BOTTOM = 230

/**
 * Bioreactor with air bubbles rising from the sparger. Bubble rate follows the aeration rate (vvm), and the
 * off-gas line is labelled with the analyzer readings.
 */
export const AeratedReactor = ({ vvm, oxygenOut, carbonDioxideOut }: AeratedReactorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const colors = useThemeColors()
  const propsRef = useRef({ vvm, oxygenOut, carbonDioxideOut, colors })
  propsRef.current = { vvm, oxygenOut, carbonDioxideOut, colors }

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    let width = 0
    const resize = () => {
      const ratio = window.devicePixelRatio || 1
      width = canvas.parentElement?.clientWidth || 400
      canvas.width = width * ratio
      canvas.height = HEIGHT * ratio
      canvas.style.width = `${width}px`
      canvas.style.height = `${HEIGHT}px`
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    resize()

    const bubbles: Bubble[] = []
    let spawnDebt = 0
    let frame: number | null = null
    let last: number | null = null
    let visible = true

    const draw = (dt: number) => {
      const { vvm: rate, oxygenOut: o2, carbonDioxideOut: co2, colors: c } = propsRef.current
      const left = Math.min(40, width * 0.08)
      const right = left + VESSEL_WIDTH
      const centre = (left + right) / 2

      //Spawn bubbles in proportion to aeration (clamped so 0.1 vvm still bubbles and 3 vvm doesn't flood)
      const bubblesPerSecond = Number.isFinite(rate) && rate > 0 ? Math.min(90, Math.max(3, rate * 45)) : 0
      spawnDebt += bubblesPerSecond * dt
      while (spawnDebt >= 1) {
        spawnDebt -= 1
        bubbles.push({
          x: centre + (Math.random() - 0.5) * 70,
          y: VESSEL_BOTTOM - 14,
          radius: 2 + Math.random() * 3,
          speed: 45 + Math.random() * 35,
          phase: Math.random() * Math.PI * 2,
        })
      }

      ctx.clearRect(0, 0, width, HEIGHT)

      //Liquid
      ctx.fillStyle = withAlpha(c.primary, 0.18)
      ctx.fillRect(left, LIQUID_TOP, VESSEL_WIDTH, VESSEL_BOTTOM - LIQUID_TOP)

      //Bubbles
      ctx.strokeStyle = withAlpha(c.content, 0.75)
      ctx.lineWidth = 1.2
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const bubble = bubbles[i]
        if (!bubble) continue
        bubble.y -= bubble.speed * dt
        bubble.phase += dt * 6
        const x = bubble.x + Math.sin(bubble.phase) * 2.5
        if (bubble.y < LIQUID_TOP + bubble.radius) {
          bubbles.splice(i, 1) //bursts at the surface
          continue
        }
        ctx.beginPath()
        ctx.arc(x, bubble.y, bubble.radius, 0, Math.PI * 2)
        ctx.stroke()
      }

      //Vessel, sparger ring and off-gas line
      ctx.strokeStyle = c.content
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(left, 30)
      ctx.lineTo(left, VESSEL_BOTTOM)
      ctx.quadraticCurveTo(centre, VESSEL_BOTTOM + 24, right, VESSEL_BOTTOM)
      ctx.lineTo(right, 30)
      ctx.quadraticCurveTo(centre, 6, left, 30)
      ctx.stroke()

      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(centre - 40, VESSEL_BOTTOM - 10)
      ctx.lineTo(centre + 40, VESSEL_BOTTOM - 10)
      ctx.moveTo(centre - 40, VESSEL_BOTTOM - 10)
      ctx.lineTo(left - 20, VESSEL_BOTTOM - 10)
      ctx.stroke()

      const ventX = right - 30
      ctx.strokeStyle = withAlpha(c.content, 0.8)
      ctx.beginPath()
      ctx.moveTo(ventX, 18)
      ctx.lineTo(ventX, 4)
      ctx.lineTo(Math.min(width - 150, right + 60), 4)
      ctx.stroke()

      //Labels
      ctx.fillStyle = c.content
      ctx.font = '13px ui-sans-serif, system-ui, sans-serif'
      ctx.textBaseline = 'middle'
      const labelX = right + 24
      ctx.fillText('Air in', 2, VESSEL_BOTTOM + 8)
      ctx.fillText(Number.isFinite(rate) ? `${formatNumber(rate, 3)} vvm` : '—', labelX, VESSEL_BOTTOM - 30)
      ctx.fillStyle = withAlpha(c.content, 0.7)
      ctx.fillText('aeration rate', labelX, VESSEL_BOTTOM - 12)
      ctx.fillStyle = c.content
      ctx.fillText(`Off-gas O₂ ${formatNumber(o2, 3)}%`, labelX, 40)
      ctx.fillText(`Off-gas CO₂ ${formatNumber(co2, 3)}%`, labelX, 60)
    }

    const step = (time: number) => {
      const dt = last === null ? 0 : Math.min((time - last) / 1000, 0.05)
      last = time
      draw(dt)
      frame = visible ? window.requestAnimationFrame(step) : null
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      if (visible && frame === null && !prefersReducedMotion()) {
        last = null
        frame = window.requestAnimationFrame(step)
      }
    })
    observer.observe(canvas)

    const reducedMotion = prefersReducedMotion()
    if (reducedMotion) {
      //A still frame with a few bubbles placed through the liquid
      for (let i = 0; i < 25; i++) draw(0.1)
    } else {
      draw(0)
      frame = window.requestAnimationFrame(step)
    }

    const onResize = () => {
      resize()
      draw(0)
    }
    const onRedraw = () => draw(0)
    window.addEventListener('resize', onResize)
    canvas.addEventListener('redraw', onRedraw)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', onResize)
      canvas.removeEventListener('redraw', onRedraw)
      if (frame !== null) window.cancelAnimationFrame(frame)
    }
  }, [])

  //Without animation, redraw when the readings change
  useEffect(() => {
    if (prefersReducedMotion()) canvasRef.current?.dispatchEvent(new Event('redraw'))
  }, [vvm, oxygenOut, carbonDioxideOut, colors])

  return (
    <div className="w-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Aerated bioreactor at ${formatNumber(vvm, 3)} vvm; off-gas ${formatNumber(
          oxygenOut,
          3
        )}% oxygen and ${formatNumber(carbonDioxideOut, 3)}% carbon dioxide`}
      />
    </div>
  )
}
