import { formatNumber, formatScientific } from '../../utils/units'

const COLONIES = 100 //colonies drawn per dish
const MAX_DISHES = 10
const DISH_RADIUS = 34

//Deterministic scatter so dishes don't reshuffle on every render
const seeded = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

const colonyPositions = Array.from({ length: COLONIES }, (_, i) => {
  //Even spread over the disc (sunflower pattern), nudged slightly so it looks organic
  const radius = Math.sqrt((i + 0.5) / COLONIES) * (DISH_RADIUS - 6)
  const angle = i * 2.39996 + seeded(i) * 0.4
  //Rounded so server and browser render identical SVG (avoids hydration mismatches)
  return {
    x: Math.round(Math.cos(angle) * radius * 100) / 100,
    y: Math.round(Math.sin(angle) * radius * 100) / 100,
    order: seeded(i + 100),
  }
})
//Colonies ranked so the same ones survive each time
const survivalRank = colonyPositions
  .map((_, i) => i)
  .sort((a, b) => (colonyPositions[a]?.order ?? 0) - (colonyPositions[b]?.order ?? 0))

type PetriDishesProps = {
  logReduction: number
  initialCount: number
}

/**
 * One dish per log of reduction. Each dish starts with the survivors of the previous one (drawn as 100 colonies)
 * and 90% of them die — a partial final log kills the matching fraction.
 */
export const PetriDishes = ({ logReduction, initialCount }: PetriDishesProps) => {
  if (!Number.isFinite(logReduction) || logReduction <= 0) {
    return <p className="text-sm opacity-70">Enter counts that give a positive log reduction to see the dishes.</p>
  }

  const steps = Math.min(Math.ceil(logReduction - 1e-9), MAX_DISHES)
  const truncated = logReduction > MAX_DISHES
  const dishes = Array.from({ length: steps }, (_, index) => {
    const logsInThisDish = Math.min(1, logReduction - index)
    const survivingFraction = 10 ** -logsInThisDish
    const survivors = Math.max(0, Math.round(COLONIES * survivingFraction))
    const countBefore = initialCount * 10 ** -index
    const countAfter = initialCount * 10 ** -(index + logsInThisDish)
    return { index, logsInThisDish, survivors, countBefore, countAfter }
  })

  //Key on the inputs so the fade replays whenever they change
  const replayKey = `${logReduction.toPrecision(6)}-${initialCount}`
  const formatCount = (count: number) =>
    count >= 1e6 || (count < 1 && count > 0) ? formatScientific(count, 3) : formatNumber(count, 3)

  return (
    <div key={replayKey}>
      <ol className="flex flex-wrap gap-x-4 gap-y-6">
        {dishes.map(dish => (
          <li key={dish.index} className="flex w-24 flex-col items-center text-center">
            <svg viewBox="-40 -40 80 80" className="h-20 w-20" aria-hidden="true">
              <circle r={DISH_RADIUS + 3} className="fill-base-content/5 stroke-base-content" strokeWidth={1.5} />
              <circle r={DISH_RADIUS - 1} className="stroke-base-content/40" fill="none" strokeWidth={1} />
              {colonyPositions.map((colony, i) => {
                const survives = survivalRank.indexOf(i) < dish.survivors
                return (
                  <circle
                    key={i}
                    cx={colony.x}
                    cy={colony.y}
                    r={2.1}
                    className={`fill-primary ${survives ? '' : 'colony-dies'}`}
                    style={survives ? undefined : { animationDelay: `${dish.index * 350 + 200}ms` }}
                  />
                )
              })}
            </svg>
            <span className="mt-1 text-sm font-semibold">
              {dish.logsInThisDish < 1 ? `+${formatNumber(dish.logsInThisDish, 2)} log` : `Log ${dish.index + 1}`}
            </span>
            <span className="text-xs opacity-70">
              {formatCount(dish.countBefore)} → {formatCount(dish.countAfter)}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm opacity-80">
        Each log kills 90% of what is left. A {formatNumber(logReduction, 3)}-log reduction leaves{' '}
        {formatScientific(10 ** -logReduction * 100, 3)}% of the starting population.
        {truncated && ` Only the first ${MAX_DISHES} logs are drawn.`}
      </p>
    </div>
  )
}
