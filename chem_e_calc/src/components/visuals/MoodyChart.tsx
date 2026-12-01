import { useEffect, useMemo, useState } from 'react'
import { Scatter } from 'react-chartjs-2'
import 'chart.js/auto'
import type { ChartData, ChartOptions } from 'chart.js'
import { solveColebrook } from '../../logic/logic'
import { formatNumber, formatScientific } from '../../utils/units'
import { prefersReducedMotion, useThemeColors, withAlpha } from './useThemeColors'

//Relative roughness (ε/D) curves drawn on a classic Moody chart
const ROUGHNESS_CURVES = [0, 1e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 0.01, 0.02, 0.05]
const RE_MIN = 600
const RE_MAX = 1e8
const FF_MIN = 0.006
const FF_MAX = 0.1

//Darcy friction factor for any regime (laminar 64/Re, otherwise Colebrook–White)
const darcyFrictionFactor = (re: number, relativeRoughness: number) =>
  re <= 2000
    ? 64 / re
    : solveColebrook({ initialGuess: 0.02, reynoldsNumber: re, roughness: relativeRoughness, diameter: 1 }).ff

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const toSuperscript = (n: number) =>
  String(n)
    .split('')
    .map(digit => SUPERSCRIPTS[Number(digit)] ?? digit)
    .join('')

const logSpace = (min: number, max: number, count: number) =>
  Array.from(
    { length: count },
    (_, i) => 10 ** (Math.log10(min) + (i / (count - 1)) * (Math.log10(max) - Math.log10(min)))
  )

type MoodyChartProps = {
  reynoldsNumber: number
  relativeRoughness: number //ε / D
  frictionFactor: number
  iterations: { i: number; ff: number }[] //Colebrook iterations, first entry is the initial guess
}

/**
 * Moody chart with the operating point and the Colebrook iterations converging onto it.
 * The iterations are revealed one at a time whenever the inputs change.
 */
export const MoodyChart = ({ reynoldsNumber, relativeRoughness, frictionFactor, iterations }: MoodyChartProps) => {
  const colors = useThemeColors()
  const [visibleIterations, setVisibleIterations] = useState(iterations.length)

  //Replay the convergence whenever the answer changes
  const iterationKey = iterations.map(step => step.ff.toPrecision(6)).join(',')
  useEffect(() => {
    if (prefersReducedMotion()) {
      setVisibleIterations(iterations.length)
      return
    }
    setVisibleIterations(1)
    const timer = window.setInterval(() => {
      setVisibleIterations(count => {
        if (count >= iterations.length) {
          window.clearInterval(timer)
          return count
        }
        return count + 1
      })
    }, 220)
    return () => window.clearInterval(timer)
  }, [iterationKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const backgroundCurves = useMemo(() => {
    const laminar = logSpace(RE_MIN, 2000, 12).map(re => ({ x: re, y: 64 / re }))
    const turbulent = ROUGHNESS_CURVES.map(roughness => ({
      roughness,
      points: logSpace(2000, RE_MAX, 60).map(re => ({ x: re, y: darcyFrictionFactor(re, roughness) })),
    }))
    return { laminar, turbulent }
  }, [])

  const userCurve = useMemo(
    () =>
      logSpace(2000, RE_MAX, 80).map(re => ({
        x: re,
        y: darcyFrictionFactor(re, relativeRoughness),
      })),
    [relativeRoughness]
  )

  const isOnChart =
    Number.isFinite(reynoldsNumber) &&
    Number.isFinite(frictionFactor) &&
    reynoldsNumber >= RE_MIN &&
    reynoldsNumber <= RE_MAX &&
    frictionFactor >= FF_MIN &&
    frictionFactor <= FF_MAX

  //Iteration guesses that fall inside the chart, all at the operating Reynolds number
  const iterationPoints = iterations
    .slice(0, visibleIterations)
    .filter(step => step.ff >= FF_MIN && step.ff <= FF_MAX)
    .map(step => ({ x: reynoldsNumber, y: step.ff }))
  const converged = visibleIterations >= iterations.length

  const data: ChartData<'scatter'> = {
    datasets: [
      {
        label: 'Laminar (64/Re)',
        data: backgroundCurves.laminar,
        showLine: true,
        borderColor: colors.muted,
        borderWidth: 1.5,
        pointRadius: 0,
      },
      ...backgroundCurves.turbulent.map(({ roughness, points }) => ({
        label: `ε/D = ${roughness}`,
        data: points,
        showLine: true,
        borderColor: colors.muted,
        borderWidth: 1,
        pointRadius: 0,
      })),
      {
        label: `Your pipe (ε/D = ${formatScientific(relativeRoughness, 2)})`,
        data: userCurve,
        showLine: true,
        borderColor: withAlpha(colors.primary, 0.55),
        borderWidth: 2,
        borderDash: [6, 4],
        pointRadius: 0,
      },
      {
        label: 'Colebrook iterations',
        data: iterationPoints,
        showLine: false,
        pointRadius: 3,
        pointBackgroundColor: colors.base,
        pointBorderColor: colors.primary,
        pointBorderWidth: 1.5,
      },
      {
        label: 'Operating point',
        data: isOnChart && converged ? [{ x: reynoldsNumber, y: frictionFactor }] : [],
        pointRadius: 7,
        pointBackgroundColor: colors.primary,
        pointBorderColor: colors.base,
        pointBorderWidth: 2,
      },
    ],
  }

  const options: ChartOptions<'scatter'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        filter: item => item.datasetIndex >= data.datasets.length - 2,
        callbacks: {
          label: item =>
            `Re ${formatScientific(item.parsed.x, 3)}, f ${formatNumber(item.parsed.y, 4)}${
              item.datasetIndex === data.datasets.length - 2 ? ` (iteration ${item.dataIndex + 1})` : ''
            }`,
        },
      },
    },
    scales: {
      x: {
        type: 'logarithmic',
        min: RE_MIN,
        max: RE_MAX,
        title: { display: true, text: 'Reynolds number, Re', color: colors.content },
        ticks: {
          color: colors.content,
          maxRotation: 0,
          autoSkip: false,
          callback: value => {
            const exponent = Math.round(Math.log10(Number(value)) * 1000) / 1000
            return Number.isInteger(exponent) ? `10${toSuperscript(exponent)}` : ''
          },
        },
        grid: { color: withAlpha(colors.content, 0.08) },
      },
      y: {
        type: 'logarithmic',
        min: FF_MIN,
        max: FF_MAX,
        title: { display: true, text: 'Darcy friction factor, f', color: colors.content },
        ticks: {
          color: colors.content,
          callback: value =>
            [0.006, 0.008, 0.01, 0.015, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1].includes(Number(value)) ? value : '',
        },
        grid: { color: withAlpha(colors.content, 0.08) },
      },
    },
  }

  return (
    <div>
      <div className="relative h-80 w-full md:h-96">
        <Scatter data={data} options={options} />
      </div>
      <p className="mt-3 text-sm opacity-80" aria-live="polite">
        {!isOnChart
          ? 'The operating point is outside the range of the chart.'
          : reynoldsNumber <= 2000
          ? `Laminar flow: f = 64 / Re = ${formatNumber(frictionFactor)}. No iteration needed.`
          : converged
          ? `Colebrook–White converged to f = ${formatNumber(frictionFactor)} in ${
              iterations.length - 1
            } iterations from an initial guess of ${formatNumber(iterations[0]?.ff ?? 0)}.`
          : `Iterating… guess ${visibleIterations} of ${iterations.length}`}
      </p>
      <p className="mt-1 text-xs opacity-60">
        Grey curves are constant relative roughness ε/D from 0 (smooth pipe, lowest curve) to 0.05. The dashed curve is
        your pipe.
      </p>
    </div>
  )
}
