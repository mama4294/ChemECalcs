import { useEffect, useState } from 'react'

export type ThemeColors = {
  content: string //text and line work
  primary: string //accent: the user's operating point, moving parts
  base: string //card background
  muted: string //secondary lines (content at reduced opacity)
  error: string
  warning: string
  success: string
}

const FALLBACK: ThemeColors = {
  content: '#ebecf0',
  primary: '#05bcc7',
  base: '#3b424e',
  muted: 'rgba(235, 236, 240, 0.35)',
  error: '#ff6b6b',
  warning: '#e1d460',
  success: '#87cf3a',
}

//Resolves a Tailwind/daisyUI color class to an rgb() string by rendering a throwaway element
const resolveColor = (className: string) => {
  const probe = document.createElement('span')
  probe.className = className
  probe.style.display = 'none'
  document.body.appendChild(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

const readColors = (): ThemeColors => ({
  content: resolveColor('text-base-content'),
  primary: resolveColor('text-primary'),
  base: resolveColor('text-base-100'),
  muted: resolveColor('text-base-content/30'),
  error: resolveColor('text-error'),
  warning: resolveColor('text-warning'),
  success: resolveColor('text-success'),
})

/**
 * Theme colors for canvas and chart drawing, which can't use CSS classes directly.
 * Updates when the system switches between light and dark mode.
 */
export const useThemeColors = (): ThemeColors => {
  const [colors, setColors] = useState<ThemeColors>(FALLBACK)

  useEffect(() => {
    setColors(readColors())
    return onThemeChange(() => setColors(readColors()))
  }, [])

  return colors
}

/** Calls back whenever the light/dark theme on <html> changes. Returns an unsubscribe function. */
export const onThemeChange = (callback: () => void) => {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

/** The active theme name; changes trigger a re-render, e.g. to redraw a canvas in the new colors. */
export const useThemeName = () => {
  const [theme, setTheme] = useState<string | null>(null)
  useEffect(() => {
    const read = () => setTheme(document.documentElement.getAttribute('data-theme'))
    read()
    return onThemeChange(read)
  }, [])
  return theme
}

/** True when the user has asked the system to minimise motion. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Wraps a color in a given alpha, accepting rgb()/rgba() strings from getComputedStyle. */
export const withAlpha = (color: string, alpha: number) => {
  const channels = color.match(/[\d.]+/g)
  if (!channels || channels.length < 3) return color
  return `rgba(${channels[0]}, ${channels[1]}, ${channels[2]}, ${alpha})`
}
