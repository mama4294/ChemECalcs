import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import { DefaultUnitsForm } from './DefaultUnitsForm'
import { ThemeToggle } from './ThemeToggle'
import Search from './Search'
import { ChemECalcsLogo } from './LogoFull'
import { NAV_SECTIONS, NavSection, sectionForPath } from '../../constants/navigation'

const Navbar = () => {
  const { pathname } = useRouter()
  const activeSection = sectionForPath(pathname)

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-content/10 bg-neutral text-neutral-content">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 md:px-4">
        <MobileMenu activeLabel={activeSection?.label} pathname={pathname} />
        <Link href="/">
          <a className="mr-2 flex shrink-0 items-center rounded fill-neutral-content focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary">
            <ChemECalcsLogo height={40} width={108} />
            <span className="sr-only">ChemE Calculations home</span>
          </a>
        </Link>

        <nav aria-label="Calculators" className="hidden flex-1 items-center lg:flex">
          {NAV_SECTIONS.map(section => (
            <SectionMenu
              key={section.label}
              section={section}
              active={section.label === activeSection?.label}
              pathname={pathname}
            />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <Search />
          <ThemeToggle />
          <DefaultUnitsForm />
        </div>
      </div>
    </header>
  )
}

export default Navbar

const Chevron = ({ open }: { open: boolean }) => (
  <svg
    className={`h-4 w-4 fill-current transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z" />
  </svg>
)

type SectionMenuProps = { section: NavSection; active: boolean; pathname: string }

//Desktop section: opens on hover or click, closes on Escape, outside click, or moving away
const SectionMenu = ({ section, active, pathname }: SectionMenuProps) => {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<number | null>(null)
  //Hover (or a touch, which also fires mouseenter) opens the menu; the click that follows should not close it again
  const openedByHover = useRef(false)
  const panelId = `nav-${section.label.replace(/\s+/g, '-').toLowerCase()}`

  const cancelClose = () => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current)
    closeTimer.current = null
  }
  const scheduleClose = () => {
    cancelClose()
    closeTimer.current = window.setTimeout(() => setOpen(false), 120)
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  //Close after navigating
  useEffect(() => setOpen(false), [pathname])

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => {
        cancelClose()
        if (!open) openedByHover.current = true
        setOpen(true)
      }}
      onMouseLeave={scheduleClose}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          setOpen(false)
          containerRef.current?.querySelector('button')?.focus()
        }
      }}
      onBlur={event => {
        if (!containerRef.current?.contains(event.relatedTarget as Node)) setOpen(false)
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (openedByHover.current) {
            openedByHover.current = false
            setOpen(true)
          } else {
            setOpen(isOpen => !isOpen)
          }
        }}
        className={`flex h-16 items-center gap-1 border-b-2 px-3 font-drawing text-lg font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary ${
          active
            ? 'border-secondary text-neutral-content'
            : 'border-transparent text-neutral-content/75 hover:text-neutral-content'
        }`}
      >
        {section.label}
        <Chevron open={open} />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute left-0 top-full z-50 w-80 rounded-b-lg border border-t-0 border-neutral-content/10 bg-neutral p-2 shadow-2xl"
        >
          <ul>
            {section.items.map(item => {
              const current = item.href.toLowerCase() === pathname.toLowerCase()
              return (
                <li key={item.href}>
                  <Link href={item.href}>
                    <a
                      aria-current={current ? 'page' : undefined}
                      className={`block rounded-md border-l-2 px-3 py-2 transition-colors hover:bg-neutral-focus focus-visible:bg-neutral-focus focus-visible:outline-none ${
                        current ? 'border-secondary bg-neutral-focus' : 'border-transparent'
                      }`}
                    >
                      <span className="block font-medium">{item.name}</span>
                      <span className="text-neutral-content/65 block text-xs">{item.description}</span>
                    </a>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

//Small screens: one panel listing every section, no nested flyouts
const MobileMenu = ({ activeLabel, pathname }: { activeLabel?: string; pathname: string }) => {
  const [open, setOpen] = useState(false)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <div className="lg:hidden">
      <button
        type="button"
        className="btn btn-ghost btn-square"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen(isOpen => !isOpen)}
      >
        {open ? (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Calculators"
          className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-neutral-content/10 bg-neutral px-4 pb-10 pt-2"
        >
          {NAV_SECTIONS.map(section => (
            <section key={section.label} className="mt-4">
              <h2
                className={`border-b pb-1 font-drawing text-xl font-semibold ${
                  section.label === activeLabel ? 'border-secondary' : 'border-neutral-content/20'
                }`}
              >
                {section.label}
              </h2>
              <ul className="mt-1 grid grid-cols-1 sm:grid-cols-2">
                {section.items.map(item => {
                  const current = item.href.toLowerCase() === pathname.toLowerCase()
                  return (
                    <li key={item.href}>
                      <Link href={item.href}>
                        <a
                          aria-current={current ? 'page' : undefined}
                          className={`block rounded-md px-2 py-2 ${current ? 'bg-neutral-focus text-secondary' : ''}`}
                        >
                          {item.name}
                        </a>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </nav>
      )}
    </div>
  )
}
