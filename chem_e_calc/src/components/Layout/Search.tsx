import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/router'
import { ALL_CALCULATORS } from '../../constants/navigation'

const Search = () => {
  const pages = ALL_CALCULATORS
  const router = useRouter()
  const [query, setQuery] = useState('')
  const closeModalBtnRef = useRef<HTMLInputElement>(null)
  const queryInput = useRef<HTMLInputElement>(null)

  const filteredPages = query
    ? pages.filter(page =>
        `${page.name} ${page.section} ${page.description}`.toLowerCase().includes(query.toLowerCase())
      )
    : pages
  const [selectedNum, setSelectedNum] = useState(0)
  const [isMac, setIsMac] = useState(true)

  //Keep the highlighted result in range as the list narrows
  useEffect(() => setSelectedNum(0), [query])

  const openSearch = () => {
    if (closeModalBtnRef.current && !closeModalBtnRef.current.checked) closeModalBtnRef.current.checked = true
    window.setTimeout(() => queryInput.current?.focus(), 0)
  }

  //⌘K / Ctrl+K, or "/" when not typing in a field, opens search from anywhere
  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform))
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT'
      if ((event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing)) {
        event.preventDefault()
        openSearch()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const changePage = (href: string | undefined) => {
    if (href) {
      router.push(href)
      closeModalBtnRef.current?.click()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedNum(selectedNum === filteredPages.length - 1 ? 0 : selectedNum + 1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedNum(selectedNum === 0 ? filteredPages.length - 1 : selectedNum - 1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      changePage(filteredPages[selectedNum]?.href)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      closeModalBtnRef.current?.click()
    }
  }

  return (
    <>
      {/* Button to open modal */}
      <label
        htmlFor="search-modal"
        tabIndex={0}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            openSearch()
          }
        }}
        className="modal-button btn btn-ghost h-10 min-h-0 gap-2 px-2 normal-case md:w-60 md:justify-start md:border md:border-neutral-content/20 md:bg-neutral-focus/60 md:px-3 md:font-normal md:text-neutral-content/70 md:hover:border-neutral-content/40"
        aria-label="Search calculators"
      >
        <SearchIcon />
        <span className="hidden md:inline">Search calculators</span>
        <kbd className="ml-auto hidden rounded border border-neutral-content/25 px-1.5 text-xs md:inline">
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </label>

      {/* Modal */}
      <input
        type="checkbox"
        id="search-modal"
        className="modal-toggle"
        ref={closeModalBtnRef}
        onClick={() => queryInput.current?.focus()}
      />
      <label htmlFor="search-modal" className="modal cursor-pointer ">
        <label className="modal-box relative p-0 ring-1 ring-black/5" htmlFor="">
          <div className="flex items-center p-4">
            <SearchIcon />
            <input
              type="text"
              ref={queryInput}
              placeholder="Search calculators"
              className="input w-full border-0 bg-transparent focus:outline-0 focus:ring-0"
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>
          {query && filteredPages.length === 0 && <p className="px-4 pt-2 pb-6 text-sm">No results found</p>}
          {filteredPages.length > 0 && (
            <ul className="max-h-96 overflow-y-auto pb-4 text-sm">
              {filteredPages.map((page, index) => {
                const hovered = selectedNum === index
                return (
                  <li
                    key={page.href}
                    className="cursor-pointer"
                    onClick={() => changePage(page.href)}
                    onMouseOver={() => setSelectedNum(index)}
                  >
                    <div className={`group space-x-1 px-4 py-2 ${hovered ? 'bg-primary text-primary-content' : ''}`}>
                      <span className="font-bold">{page.name}</span>
                      <span className="opacity-70">in {page.section.toLowerCase()}</span>
                      <span className={`block text-xs ${hovered ? 'opacity-90' : 'opacity-60'}`}>
                        {page.description}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </label>
      </label>
    </>
  )
}

const SearchIcon = () => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  )
}

export default Search
