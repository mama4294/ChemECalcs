import { useEffect, useState } from 'react'

/*
 * Shareable links for any calculator, without per-page code.
 * Input components mark their wrapper with data-field={name}; dropdowns that change what the other fields mean
 * (solve for, head type, unit category) also carry data-share-first so they are restored before the values.
 * A link stores each editable value as ?name=value and its unit as ?name.unit=unit.
 */

const UNIT_SUFFIX = '.unit'

const fieldsOnPage = () => Array.from(document.querySelectorAll<HTMLElement>('main [data-field]'))

const editableText = (field: HTMLElement) => field.querySelector<HTMLInputElement>('input[type="text"]:not(:disabled)')

const buildShareUrl = () => {
  const params = new URLSearchParams()
  for (const field of fieldsOnPage()) {
    const name = field.dataset.field
    if (!name || params.has(name)) continue
    const select = field.querySelector('select')
    if (field.hasAttribute('data-share-first')) {
      if (select) params.set(name, select.value)
      continue
    }
    const input = editableText(field)
    if (!input) continue //calculated results are not part of the link
    params.set(name, input.value)
    if (select) params.set(name + UNIT_SUFFIX, select.value)
  }
  const url = new URL(window.location.href)
  url.search = params.toString()
  return url.toString()
}

//Sets a value the way a person would, so React's onChange handlers run
const setNativeValue = (element: HTMLInputElement | HTMLSelectElement, value: string) => {
  const prototype = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(element, value)
  element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
}

const nextTick = () => new Promise(resolve => window.setTimeout(resolve, 0))

const applySharedParams = async (params: URLSearchParams) => {
  //1. Dropdowns that change the meaning of other fields
  for (const field of fieldsOnPage().filter(element => element.hasAttribute('data-share-first'))) {
    const name = field.dataset.field
    const select = field.querySelector('select')
    const value = name ? params.get(name) : null
    if (select && value !== null && [...Array.from(select.options)].some(option => option.value === value)) {
      setNativeValue(select, value)
      await nextTick()
    }
  }
  //2. Units, then 3. values (units first so values are read in the right unit)
  for (const stage of ['unit', 'value'] as const) {
    for (const field of fieldsOnPage().filter(element => !element.hasAttribute('data-share-first'))) {
      const name = field.dataset.field
      if (!name) continue
      if (stage === 'unit') {
        const select = field.querySelector('select')
        const unit = params.get(name + UNIT_SUFFIX)
        if (select && unit !== null && Array.from(select.options).some(option => option.value === unit)) {
          setNativeValue(select, unit)
        }
      } else {
        const input = editableText(field)
        const value = params.get(name)
        if (input && value !== null) setNativeValue(input, value)
      }
      await nextTick()
    }
  }
}

/** "Copy link" button for calculator pages; also restores inputs from a shared link on load. */
export const ShareLink = () => {
  const [hasFields, setHasFields] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setHasFields(fieldsOnPage().some(field => editableText(field) || field.hasAttribute('data-share-first')))
    const params = new URLSearchParams(window.location.search)
    if ([...Array.from(params.keys())].length === 0) return
    //Let the page finish its own first calculation before applying the shared inputs
    const timer = window.setTimeout(() => void applySharedParams(params), 150)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  if (!hasFields) return null

  const handleCopy = async () => {
    const url = buildShareUrl()
    try {
      await navigator.clipboard.writeText(url)
      window.history.replaceState(null, '', url)
      setCopied(true)
    } catch {
      window.history.replaceState(null, '', url) //clipboard blocked: the address bar still has the link
      setCopied(true)
    }
  }

  return (
    <button
      type="button"
      className="btn btn-outline btn-sm shrink-0 normal-case"
      onClick={handleCopy}
      aria-live="polite"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        className="mr-1 h-4 w-4"
        aria-hidden="true"
      >
        <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" />
        <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
      </svg>
      {copied ? 'Link copied' : 'Copy link'}
    </button>
  )
}
