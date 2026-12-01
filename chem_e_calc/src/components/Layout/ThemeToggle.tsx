import { useEffect, useState } from 'react'

export type ThemeName = 'light' | 'dark'

const STORAGE_KEY = 'theme'

const currentTheme = (): ThemeName =>
  document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'

export const applyTheme = (theme: ThemeName) => {
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  root.classList.toggle('dark', theme === 'dark')
}

/**
 * Sun/moon button that switches between light and dark mode and remembers the choice.
 * Until a choice is made, the site follows the system setting (see _document.tsx).
 */
export const ThemeToggle = () => {
  const [theme, setTheme] = useState<ThemeName | null>(null)

  useEffect(() => {
    setTheme(currentTheme())
    //Follow system changes until the user picks a theme
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onSystemChange = (event: MediaQueryListEvent) => {
      if (localStorage.getItem(STORAGE_KEY)) return
      const next = event.matches ? 'dark' : 'light'
      applyTheme(next)
      setTheme(next)
    }
    media.addEventListener('change', onSystemChange)
    return () => media.removeEventListener('change', onSystemChange)
  }, [])

  const toggle = () => {
    const next: ThemeName = currentTheme() === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    localStorage.setItem(STORAGE_KEY, next)
    setTheme(next)
  }

  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn btn-ghost btn-square h-10 min-h-0 w-10"
      aria-label={label}
      title={label}
    >
      {theme === 'dark' ? (
        //Sun: shown in dark mode, switches to light
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          aria-hidden="true"
        >
          <circle cx={12} cy={12} r={4} />
          <path
            strokeLinecap="round"
            d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
          />
        </svg>
      ) : (
        //Moon: shown in light mode (and before the theme is known), switches to dark
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          aria-hidden="true"
        >
          <path strokeLinejoin="round" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
      )}
    </button>
  )
}
