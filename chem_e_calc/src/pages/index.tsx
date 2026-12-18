import type { NextPage } from 'next'
import Link from 'next/link'
import { Metadata } from '../components/Layout/Metadata'
import { PlantDiagram } from '../components/Home/PlantDiagram'
import { LogoIcon } from '../components/Layout/LogoIcon'

type CalculatorLink = { name: string; href: string; description: string }

//Basic solids share one entry: each name links to its own calculator
const shapes = [
  { name: 'cylinder', href: '/geometry/cylinder' },
  { name: 'cone', href: '/geometry/cone' },
  { name: 'sphere', href: '/geometry/sphere' },
  { name: 'hemisphere', href: '/geometry/hemisphere' },
  { name: 'box', href: '/geometry/box' },
  { name: 'pyramid', href: '/geometry/pyramid' },
]

const calculatorIndex: { heading: string; calculators: CalculatorLink[] }[] = [
  {
    heading: 'Fluid flow',
    calculators: [
      {
        name: 'Pressure drop',
        href: '/fluids/pressuredrop',
        description: 'Friction, fittings and elevation along a pipe',
      },
      { name: 'Reynolds number', href: '/fluids/reynoldsnumber', description: 'Flow regime in a pipe' },
      { name: 'Friction factor', href: '/fluids/frictionfactor', description: 'Darcy and Fanning, by Colebrook–White' },
      { name: 'Fluid velocity', href: '/fluids/fluidflow', description: 'Velocity, flow rate or pipe size' },
      { name: 'Valve sizing', href: '/fluids/valveSizing', description: 'Cv or Kv for liquid service' },
    ],
  },
  {
    heading: 'Vessels and geometry',
    calculators: [
      { name: 'Tank volume', href: '/geometry/tank', description: 'Vertical tanks with dished, conical or flat heads' },
    ],
  },
  {
    heading: 'Fermentation',
    calculators: [
      { name: 'Agitation scale-up', href: '/fermentation/scaleup', description: 'Tip speed, P/V, Re or pumping rate' },
      {
        name: 'Impeller tip speed',
        href: '/fermentation/tipspeed',
        description: 'From shaft speed and impeller diameter',
      },
      { name: 'Respiration', href: '/fermentation/our', description: 'OUR, CER and RQ from off-gas analysis' },
      { name: 'Biokinetics', href: '/fermentation/biokinetics', description: 'Monod growth and fed-batch feeding' },
      {
        name: 'Log reduction',
        href: '/fermentation/logreduction',
        description: 'Kill of a sterilization or disinfection step',
      },
      { name: 'Molarity', href: '/fermentation/molarity', description: 'Molarity, mass or volume of a solution' },
    ],
  },
  {
    heading: 'Controls and tools',
    calculators: [
      { name: '4–20 mA scaling', href: '/controls/mA', description: 'Signal, percent and process value' },
      { name: 'Unit conversion', href: '/conversion', description: 'Including air flow and valve coefficients' },
      { name: 'Linear interpolation', href: '/linearinterpolation', description: 'Between two points in a table' },
    ],
  },
]

const otherTools = [
  {
    name: 'Bioprocess Designer',
    href: 'https://bioprocess.chemecalculations.com',
    description: 'Design and plan bioprocesses',
  },
  {
    name: 'P&ID Designer',
    href: 'https://pid.chemecalculations.com',
    description: 'Draw and check P&IDs in your browser',
  },
  {
    name: 'Batch Scheduling Tool',
    href: 'https://batchscheduler.netlify.app',
    description: 'Model complex batch processes',
  },
]

const linkStyle =
  'font-medium underline-offset-4 hover:text-primary hover:underline focus-visible:text-primary focus-visible:underline focus-visible:outline-none'

const Home: NextPage = () => {
  return (
    <>
      <Metadata
        title="ChemE Calculator"
        description="Chemical engineering calculations for process and plant engineers"
        keywords="chemical, engineering, home, calculator, unit, conversion, geometry, fluid, dynamics, tank, volume, agitation, scaleup, efficiency, accuracy, process, engineers"
      />

      <div className="mx-auto w-full max-w-6xl px-4 pb-16">
        <section className="pt-10 md:pt-14">
          <div className="flex items-center gap-4 md:gap-5">
            {/* Logo mark spins once as the page loads */}
            <div className="h-16 w-16 shrink-0 md:h-20 md:w-20" aria-hidden="true">
              <LogoIcon height={80} width={80} />
            </div>
            <div>
              <h1 className="font-drawing text-4xl font-semibold leading-tight md:text-5xl">
                {/* The E matches the accent E in the logo */}
                Chem<span className="text-secondary">E</span> Calculations
              </h1>
              <p className="mt-1 max-w-xl text-base opacity-80">
                Calculators for chemical, process, and plant engineers
              </p>
            </div>
          </div>
          <div className="-mx-4 mt-8 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
            <PlantDiagram />
          </div>
          <p className="mt-1 text-xs opacity-60 md:hidden">Scroll sideways to see the whole drawing.</p>
        </section>

        <section aria-labelledby="index-heading" className="mt-12">
          <h2 id="index-heading" className="sr-only">
            All calculators
          </h2>
          <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {calculatorIndex.map(({ heading, calculators }) => (
              <div key={heading} className="border-t-2 border-base-content/80 pt-3">
                <h3 className="font-drawing text-2xl font-semibold">{heading}</h3>
                <ul className="mt-3 space-y-3">
                  {calculators.map(({ name, href, description }) => (
                    <li key={href}>
                      <Link href={href}>
                        <a className={linkStyle}>{name}</a>
                      </Link>
                      <p className="text-sm leading-snug opacity-70">{description}</p>
                    </li>
                  ))}
                  {heading === 'Vessels and geometry' && (
                    <li>
                      <span className="font-medium">Shapes</span>
                      <p className="text-sm leading-snug opacity-70">
                        Volume or dimensions of a{' '}
                        {shapes.map(({ name, href }, index) => (
                          <span key={href}>
                            <Link href={href}>
                              <a className="underline decoration-base-content/30 underline-offset-2 hover:text-primary hover:decoration-primary focus-visible:text-primary focus-visible:outline-none">
                                {name}
                              </a>
                            </Link>
                            {index < shapes.length - 2 ? ', ' : index === shapes.length - 2 ? ' or ' : ''}
                          </span>
                        ))}
                      </p>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="other-tools-heading" className="mt-14 border-t border-base-content/20 pt-6">
          <h2 id="other-tools-heading" className="font-drawing text-2xl font-semibold">
            More tools
          </h2>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {otherTools.map(({ name, href, description }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noreferrer" className={linkStyle}>
                  {name}
                </a>
                <p className="text-sm leading-snug opacity-70">{description}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

export default Home
