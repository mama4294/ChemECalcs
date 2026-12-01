import { useEffect, useRef } from 'react'
import { formatNumber } from '../../utils/units'
import { prefersReducedMotion, useThemeColors, withAlpha } from './useThemeColors'

type PipeFlowProps = {
  reynoldsNumber: number
  velocity: number //mean velocity, m/s
}

const PARTICLE_COUNT = 140
const PIPE_HEIGHT = 120 //px, inner diameter on screen
const PROFILE_WIDTH = 70 //px, length of the centreline arrow in the velocity profile sketch
const SEVENTH_POWER_PEAK = 1 / 0.8167 //u_max / u_mean for the 1/7 power-law turbulent profile

//Turbulence intermittency: 0 for laminar, 1 for fully turbulent, ramping across the transition zone
const turbulenceFraction = (re: number) => Math.max(0, Math.min(1, (re - 2000) / 2000))

//Local velocity as a multiple of the mean velocity at radial position r (-1 to 1, 0 = centreline)
const velocityRatio = (r: number, turbulence: number) => {
  const laminar = 2 * (1 - r * r) //parabolic, peak = 2 × mean
  const turbulent = SEVENTH_POWER_PEAK * Math.pow(Math.max(0, 1 - Math.abs(r)), 1 / 7) //flat, peak ≈ 1.22 × mean
  return laminar * (1 - turbulence) + turbulent * turbulence
}

type Particle = { x: number; r: number; phase: number }

/**
 * Longitudinal section of the pipe with tracer particles moving at the local velocity, and a sketch of the
 * velocity profile. Laminar flow shows the parabolic profile with straight streamlines; turbulent flow shows
 * the flatter profile with eddies mixing the particles across the pipe; transitional flow does both in bursts.
 */
export const PipeFlow = ({ reynoldsNumber, velocity }: PipeFlowProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const colors = useThemeColors()
  const propsRef = useRef({ reynoldsNumber, velocity, colors })
  propsRef.current = { reynoldsNumber, velocity, colors }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    const height = PIPE_HEIGHT + 40
    const resize = () => {
      const ratio = window.devicePixelRatio || 1
      width = canvas.parentElement?.clientWidth || 600
      canvas.width = width * ratio
      canvas.height = height * ratio
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    resize()

    const pipeTop = 20
    const centreY = pipeTop + PIPE_HEIGHT / 2
    const flowStart = PROFILE_WIDTH + 40

    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: flowStart + Math.random() * (width - flowStart),
      r: Math.random() * 1.9 - 0.95,
      phase: Math.random() * Math.PI * 2,
    }))

    let frame: number | null = null
    let last: number | null = null
    let elapsed = 0
    let visible = true

    const draw = (dt: number) => {
      const { reynoldsNumber: re, velocity: meanVelocity, colors: c } = propsRef.current
      const validFlow = Number.isFinite(re) && re > 0 && Number.isFinite(meanVelocity)
      const baseTurbulence = validFlow ? turbulenceFraction(re) : 0
      //Transitional flow alternates between laminar stretches and turbulent puffs
      const turbulence =
        baseTurbulence > 0 && baseTurbulence < 1
          ? Math.min(
              1,
              baseTurbulence * (0.6 + 0.8 * Math.max(0, Math.sin(elapsed * 1.3) * Math.sin(elapsed * 0.7 + 1)))
            )
          : baseTurbulence
      //Screen speed grows with the real velocity on a log scale so slow and fast flows both read clearly
      const screenSpeed = validFlow ? 25 + 45 * Math.log10(1 + Math.abs(meanVelocity) * 10) : 0 //px/s at mean velocity

      ctx.clearRect(0, 0, width, height)

      //Pipe walls
      ctx.strokeStyle = c.content
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, pipeTop)
      ctx.lineTo(width, pipeTop)
      ctx.moveTo(0, pipeTop + PIPE_HEIGHT)
      ctx.lineTo(width, pipeTop + PIPE_HEIGHT)
      ctx.stroke()

      //Velocity profile sketch: arrows proportional to local velocity
      const profileX = 24
      const peak = velocityRatio(0, turbulence)
      ctx.strokeStyle = withAlpha(c.content, 0.6)
      ctx.fillStyle = withAlpha(c.content, 0.6)
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(profileX, pipeTop)
      ctx.lineTo(profileX, pipeTop + PIPE_HEIGHT)
      ctx.stroke()
      for (let r = -0.85; r <= 0.86; r += 0.17) {
        const length = (velocityRatio(r, turbulence) / peak) * PROFILE_WIDTH
        const y = centreY + r * (PIPE_HEIGHT / 2)
        ctx.beginPath()
        ctx.moveTo(profileX, y)
        ctx.lineTo(profileX + length, y)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(profileX + length, y)
        ctx.lineTo(profileX + length - 5, y - 3)
        ctx.lineTo(profileX + length - 5, y + 3)
        ctx.closePath()
        ctx.fill()
      }
      ctx.strokeStyle = c.primary
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let i = 0; i <= 40; i++) {
        const r = -1 + (2 * i) / 40
        const x = profileX + (velocityRatio(r, turbulence) / peak) * PROFILE_WIDTH
        const y = centreY + r * (PIPE_HEIGHT / 2)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()

      //Tracer particles
      ctx.fillStyle = c.primary
      for (const p of particles) {
        if (dt > 0) {
          p.x += velocityRatio(p.r, turbulence) * screenSpeed * dt
          //Eddies: turbulent particles wander across the pipe
          p.phase += dt * (2 + 4 * turbulence)
          p.r += turbulence * dt * (Math.sin(p.phase) * 1.2 + (Math.random() - 0.5) * 2.5)
          p.r = Math.max(-0.95, Math.min(0.95, p.r))
          if (p.x > width) {
            p.x = flowStart + Math.random() * 20
            p.r = Math.random() * 1.9 - 0.95
          }
        }
        if (p.x < flowStart) continue
        ctx.beginPath()
        ctx.arc(p.x, centreY + p.r * (PIPE_HEIGHT / 2 - 3), 2.2, 0, Math.PI * 2)
        ctx.fill()
      }

      //Caption
      ctx.fillStyle = withAlpha(c.content, 0.7)
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif'
      ctx.textBaseline = 'bottom'
      ctx.fillText(
        validFlow
          ? `Centreline velocity ≈ ${formatNumber(peak * meanVelocity, 3)} m/s (${formatNumber(peak, 2)} × mean)`
          : 'Enter valid inputs to see the flow',
        flowStart,
        height - 2
      )
    }

    const step = (time: number) => {
      const dt = last === null ? 0 : Math.min((time - last) / 1000, 0.05)
      last = time
      elapsed += dt
      draw(dt)
      frame = visible ? window.requestAnimationFrame(step) : null
    }

    //Only animate while the drawing is on screen
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      if (visible && frame === null && !prefersReducedMotion()) {
        last = null
        frame = window.requestAnimationFrame(step)
      }
    })
    observer.observe(canvas)

    draw(0)
    if (!prefersReducedMotion()) frame = window.requestAnimationFrame(step)

    const onResize = () => {
      resize()
      draw(0)
    }
    window.addEventListener('resize', onResize)
    const onRedraw = () => draw(0)
    canvas.addEventListener('redraw', onRedraw)
    return () => {
      canvas.removeEventListener('redraw', onRedraw)
      observer.disconnect()
      window.removeEventListener('resize', onResize)
      if (frame !== null) window.cancelAnimationFrame(frame)
    }
  }, [])

  //Redraw immediately when inputs change (covers reduced motion, where there is no animation loop)
  useEffect(() => {
    if (prefersReducedMotion()) {
      const canvas = canvasRef.current
      canvas?.dispatchEvent(new Event('redraw'))
    }
  }, [reynoldsNumber, velocity, colors])

  return (
    <div className="w-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Animated pipe flow at Reynolds number ${formatNumber(reynoldsNumber)}`}
      />
    </div>
  )
}
