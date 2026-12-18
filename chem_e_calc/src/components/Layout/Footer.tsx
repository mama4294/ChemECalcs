import Link from 'next/link'

const calculatorLinks = [
  { label: 'Unit Conversion', href: '/conversion' },
  { label: 'Geometry', href: '/geometry' },
  { label: 'Fluid Dynamics', href: '/fluids' },
  { label: 'Fermentation', href: '/fermentation' },
  { label: 'Controls', href: '/controls' },
]

const externalLinks = [
  { label: 'Bioprocess Designer', href: 'https://bioprocess.chemecalculations.com' },
  { label: 'P&ID Designer', href: 'https://pid.chemecalculations.com' },
  { label: 'Source code on GitHub', href: 'https://github.com/mama4294/ChemECalcs' },
  { label: 'Batch Scheduling Tool', href: 'https://batchscheduler.netlify.app' },
]

const Footer = () => {
  const currentYear = new Date().getFullYear()
  return (
    <footer className="w-full bg-neutral px-4 py-8 text-sm text-neutral-content">
      <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-3">
        <div>
          <p className="font-semibold">ChemE Calculations</p>
          <p className="mt-1 opacity-70">Online calculators for chemical, process, and plant engineers.</p>
        </div>
        <nav aria-label="Calculators">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-60">Calculators</p>
          <ul className="space-y-1">
            {calculatorLinks.map(({ label, href }) => (
              <li key={href}>
                <Link href={href}>
                  <a className="link link-hover opacity-80 hover:opacity-100">{label}</a>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="More">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-60">More</p>
          <ul className="space-y-1">
            {externalLinks.map(({ label, href }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="link link-hover opacity-80 hover:opacity-100"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-8 flex max-w-6xl flex-col gap-2 border-t border-neutral-content/10 pt-4 text-xs opacity-70 sm:flex-row sm:justify-between">
        <p>
          Disclaimer: results are provided as-is for preliminary engineering estimates. Verify critical calculations
          independently before use in design.
        </p>
        <p className="shrink-0">© {currentYear} Matthew Malone. All rights reserved.</p>
      </div>
    </footer>
  )
}

export default Footer
