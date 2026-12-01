import { useEffect, useRef, useState } from 'react'
import { formatNumber } from '../../utils/units'
import { prefersReducedMotion } from './useThemeColors'

type Point = { x: number; y: number }

type RunScrubberProps = {
  cells: Point[] //g/L over time (h)
  substrate: Point[] //g/L over time (h)
  volume?: Point[] //L over time (h), fed-batch only
  time: number
  onTimeChange: (time: number) => void
}

const PLAY_DURATION = 6 //seconds of animation for the whole run

//Linear interpolation of a time series at time t
const valueAt = (series: Point[], t: number) => {
  if (series.length === 0) return NaN
  const first = series[0] as Point
  if (t <= first.x) return first.y
  for (let i = 1; i < series.length; i++) {
    const a = series[i - 1] as Point
    const b = series[i] as Point
    if (t <= b.x) return a.y + ((t - a.x) * (b.y - a.y)) / (b.x - a.x || 1)
  }
  return (series[series.length - 1] as Point).y
}

/**
 * Scrub (or play) through the run: the vessel fills with feed and clouds up as cells grow, and the readout
 * shows the model values at that moment. The chart draws a matching time marker.
 */
export const RunScrubber = ({ cells, substrate, volume, time, onTimeChange }: RunScrubberProps) => {
  const endTime = cells.length ? (cells[cells.length - 1] as Point).x : 0
  const [playing, setPlaying] = useState(false)
  const timeRef = useRef(time)
  timeRef.current = time

  useEffect(() => {
    if (!playing) return
    let frame: number
    let last: number | null = null
    const step = (now: number) => {
      const dt = last === null ? 0 : (now - last) / 1000
      last = now
      const next = timeRef.current + (dt / PLAY_DURATION) * endTime
      if (next >= endTime) {
        onTimeChange(endTime)
        setPlaying(false)
        return
      }
      onTimeChange(next)
      frame = window.requestAnimationFrame(step)
    }
    frame = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frame)
  }, [playing, endTime]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!(endTime > 0)) return null

  const cellsNow = valueAt(cells, time)
  const substrateNow = valueAt(substrate, time)
  const volumeNow = volume ? valueAt(volume, time) : NaN
  const maxCells = Math.max(...cells.map(point => point.y), 1e-9)
  const maxVolume = volume ? Math.max(...volume.map(point => point.y), 1e-9) : 1
  const fillFraction = volume ? volumeNow / maxVolume : 0.75
  const turbidity = Math.max(0.08, Math.min(0.9, cellsNow / maxCells)) //cloudier as cells grow

  const handlePlay = () => {
    if (prefersReducedMotion()) {
      onTimeChange(endTime)
      return
    }
    if (time >= endTime) onTimeChange(0)
    setPlaying(isPlaying => !isPlaying)
  }

  return (
    <div className="border-base-content/15 mt-4 flex items-center gap-5 border-t pt-4">
      <svg viewBox="0 0 70 110" className="h-28 w-16 shrink-0" aria-hidden="true">
        <defs>
          <clipPath id="run-scrubber-vessel">
            <path d="M8 18 V92 Q35 106 62 92 V18 Z" />
          </clipPath>
        </defs>
        <rect
          x={0}
          y={Math.round((92 - 74 * fillFraction) * 100) / 100}
          width={70}
          height={110}
          clipPath="url(#run-scrubber-vessel)"
          className="fill-warning"
          style={{ opacity: turbidity }}
        />
        <path d="M8 18 V92 Q35 106 62 92 V18" className="stroke-base-content" strokeWidth={2.5} fill="none" />
        <path d="M8 18 Q35 2 62 18" className="stroke-base-content" strokeWidth={2.5} fill="none" />
      </svg>

      <div className="w-full">
        <div className="flex items-center gap-3">
          <button type="button" className="btn btn-outline btn-sm w-20" onClick={handlePlay}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <input
            type="range"
            className="range range-sm"
            min={0}
            max={endTime}
            step={endTime / 500}
            value={Math.min(time, endTime)}
            onChange={event => {
              setPlaying(false)
              onTimeChange(Number(event.target.value))
            }}
            aria-label="Time in the run"
          />
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
          <div>
            <dt className="opacity-70">Time</dt>
            <dd className="font-semibold">{formatNumber(time, 3)} h</dd>
          </div>
          <div>
            <dt className="opacity-70">Cells</dt>
            <dd className="font-semibold">{formatNumber(cellsNow, 3)} g/L</dd>
          </div>
          <div>
            <dt className="opacity-70">Substrate</dt>
            <dd className="font-semibold">{formatNumber(substrateNow, 3)} g/L</dd>
          </div>
          {volume && (
            <div>
              <dt className="opacity-70">Volume</dt>
              <dd className="font-semibold">{formatNumber(volumeNow, 3)} L</dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  )
}
