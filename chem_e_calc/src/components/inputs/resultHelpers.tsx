import { useEffect, useRef, useState } from 'react'

const COUNT_DURATION = 350 //ms

const parseDisplayNumber = (text: string) => {
  const cleaned = text.replace(/,/g, '').trim()
  if (cleaned === '' || !/^-?\d*\.?\d+(e[-+]?\d+)?$/i.test(cleaned)) return NaN
  return Number(cleaned)
}

const decimalsIn = (text: string) => {
  const match = text.replace(/,/g, '').match(/\.(\d+)/)
  return match?.[1]?.length ?? 0
}

/**
 * When a result changes, quickly counts from the old number to the new one, keeping the new value's
 * number of decimals. Text results and inputs (active = false) pass through unchanged.
 */
export const useCountUp = (value: string, active: boolean) => {
  const [shown, setShown] = useState(value)
  const previousRef = useRef(value)
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    const from = parseDisplayNumber(previousRef.current)
    const to = parseDisplayNumber(value)
    previousRef.current = value
    if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current)

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!active || reducedMotion || !Number.isFinite(from) || !Number.isFinite(to) || from === to) {
      setShown(value)
      return
    }

    const decimals = decimalsIn(value)
    const start = performance.now()
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / COUNT_DURATION)
      const eased = 1 - Math.pow(1 - progress, 3)
      if (progress >= 1) {
        setShown(value)
        frameRef.current = null
        return
      }
      const current = from + (to - from) * eased
      setShown(current.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }))
      frameRef.current = window.requestAnimationFrame(step)
    }
    frameRef.current = window.requestAnimationFrame(step)
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current)
    }
  }, [value, active])

  return active ? shown : value
}

/** Small button that copies a result (value and unit) to the clipboard. */
export const CopyButton = ({ text, label }: { text: string; label: string }) => {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1500)
    return () => window.clearTimeout(timer)
  }, [copied])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="btn btn-ghost btn-xs normal-case opacity-70 hover:opacity-100"
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      title={copied ? 'Copied' : `Copy ${label}`}
    >
      {copied ? (
        <span className="text-xs">Copied</span>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          className="h-4 w-4"
          aria-hidden="true"
        >
          <rect x={8} y={8} width={12} height={12} rx={2} />
          <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
        </svg>
      )}
    </button>
  )
}
