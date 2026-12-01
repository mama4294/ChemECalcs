import { useState } from 'react'
import { formatNumber } from '../../utils/units'

type Characteristic = 'linear' | 'equalPercentage'

const RANGEABILITY = 50 //typical inherent rangeability for an equal-percentage trim
const GOOD_MIN = 20 //% open: common sizing guideline
const GOOD_MAX = 80

//Valve travel (% open) needed to pass the required Cv, from the inherent characteristic
const percentOpen = (requiredCv: number, ratedCv: number, characteristic: Characteristic) => {
  const fraction = requiredCv / ratedCv
  if (!(fraction > 0)) return 0
  if (characteristic === 'linear') return fraction * 100
  return (1 + Math.log(fraction) / Math.log(RANGEABILITY)) * 100 //Cv/Cvmax = R^(x − 1)
}

const assessment = (opening: number) => {
  if (opening > 100)
    return { tone: 'error', text: 'The valve cannot pass this flow even fully open. Choose a larger valve.' }
  if (opening > GOOD_MAX) return { tone: 'warning', text: 'Undersized: little travel left to increase flow.' }
  if (opening < GOOD_MIN) return { tone: 'warning', text: 'Oversized: control will be poor this close to the seat.' }
  return { tone: 'ok', text: 'Well sized: within the 20–80% open guideline.' }
}

/**
 * Shows how far open a chosen valve would be at the required Cv, with the usual 20–80% sizing band.
 * The plug in the valve sketch lifts to match.
 */
export const ValveOpening = ({ requiredCv }: { requiredCv: number }) => {
  const [ratedCv, setRatedCv] = useState('10')
  const [characteristic, setCharacteristic] = useState<Characteristic>('equalPercentage')

  const rated = Number(ratedCv)
  const valid = rated > 0 && requiredCv > 0 && Number.isFinite(requiredCv)
  const opening = valid ? percentOpen(requiredCv, rated, characteristic) : NaN
  const shown = Math.max(0, Math.min(100, opening))
  const status = valid
    ? assessment(opening)
    : { tone: 'muted', text: 'Enter the rated Cv of the valve you are considering.' }
  const toneClass = status.tone === 'error' ? 'text-error' : status.tone === 'warning' ? 'text-warning' : 'opacity-80'
  const plugLift = valid ? (shown / 100) * 26 : 0

  return (
    <div className="border-base-content/15 mt-6 border-t pt-4">
      <h3 className="mb-2 font-semibold">Valve opening</h3>
      <div className="grid grid-cols-2 gap-3">
        <label className="form-control">
          <span className="label-text mb-1">Rated Cv of valve</span>
          <input
            className="input input-bordered w-full"
            inputMode="decimal"
            value={ratedCv}
            onChange={event => setRatedCv(event.target.value.replace(/[^\d.]/g, ''))}
          />
        </label>
        <label className="form-control">
          <span className="label-text mb-1">Trim characteristic</span>
          <select
            className="select input-bordered w-full"
            value={characteristic}
            onChange={event => setCharacteristic(event.target.value as Characteristic)}
          >
            <option value="equalPercentage">Equal percentage</option>
            <option value="linear">Linear</option>
          </select>
        </label>
      </div>

      <div className="mt-4 flex items-center gap-4">
        {/* Globe valve sketch: the plug lifts off the seat as the valve opens */}
        <svg viewBox="0 0 80 90" className="h-24 w-20 shrink-0" aria-hidden="true">
          <path d="M8 62 H72 M8 82 H72" className="stroke-base-content" strokeWidth={2} fill="none" />
          <path d="M8 62 V82 M72 62 V82" className="stroke-base-content" strokeWidth={2} fill="none" />
          <path d="M30 72 H50" className="stroke-base-content" strokeWidth={3} />
          <g style={{ transform: `translateY(${-plugLift}px)`, transition: 'transform 300ms ease-out' }}>
            <line x1={40} y1={8} x2={40} y2={66} className="stroke-base-content" strokeWidth={2} />
            <path d="M32 66 H48 L44 72 H36 Z" className="fill-primary" />
          </g>
          <rect x={30} y={2} width={20} height={8} rx={2} className="fill-base-content" />
        </svg>

        <div className="w-full">
          <div className="relative h-4 w-full rounded bg-base-content/10">
            <div
              className="absolute inset-y-0 bg-success/30"
              style={{ left: `${GOOD_MIN}%`, width: `${GOOD_MAX - GOOD_MIN}%` }}
            />
            {valid && (
              <div
                className="absolute inset-y-[-4px] w-1 rounded bg-primary transition-[left] duration-300"
                style={{ left: `calc(${shown}% - 2px)` }}
              />
            )}
          </div>
          {/* Labels sit at their true positions on the travel bar */}
          <div className="relative mt-1 h-4 text-xs opacity-60">
            <span className="absolute left-0">Closed</span>
            <span className="absolute -translate-x-1/2" style={{ left: `${GOOD_MIN}%` }}>
              20%
            </span>
            <span className="absolute -translate-x-1/2" style={{ left: `${GOOD_MAX}%` }}>
              80%
            </span>
            <span className="absolute right-0">Open</span>
          </div>
          <p className="mt-2 text-lg font-semibold">{valid ? `${formatNumber(opening, 3)}% open` : '—'}</p>
          <p className={`text-sm ${toneClass}`} aria-live="polite">
            {status.text}
          </p>
        </div>
      </div>
      <p className="mt-2 text-xs opacity-60">
        Required Cv {formatNumber(requiredCv, 3)}. Equal-percentage travel assumes a rangeability of 50:1; installed
        characteristics will differ.
      </p>
    </div>
  )
}
