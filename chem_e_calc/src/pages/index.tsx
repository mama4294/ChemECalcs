import type { NextPage } from 'next'
import { GridCard } from '../components/Layout/GridCard'
import { Metadata } from '../components/Layout/Metadata'
import { LogoIcon } from '../components/Layout/LogoIcon'
import { LogoText } from '../components/Layout/LogoText'
import Link from 'next/link'
import { motion } from 'framer-motion'

const Home: NextPage = () => {
  return (
    <>
      <Metadata
        title="ChemE Calculator"
        description="Chemical engineering calculations for process and plant engineers"
        keywords="chemical, engineering, home, calculator, unit, conversion, geometry, fluid, dynamics, tank, volume, agitation, scaleup, efficiency, accuracy, process, engineers"
      />

      <div className="flex max-w-full flex-grow flex-col items-center justify-center bg-gradient-to-t from-transparent to-neutral p-4">
        <div className="relative w-full max-w-3xl">
          <div className="flex justify-center fill-neutral-content">
            <LogoIcon height={150} width={150} />
            <LogoText height={150} width={275} />
            <div className="absolute -z-20 flex h-[150px] w-[480px] max-w-full rounded-full bg-gradient-to-br from-sky-900 to-[#0141ff] opacity-40 blur-2xl"></div>
          </div>
          <div className="flex justify-center text-neutral-content">
            <h2 className="mb-8 text-xl font-medium">Online calculators for chemical, process, and plant engineers.</h2>
          </div>
          <div className="my-3 grid gap-9 md:grid-cols-3 ">
            <GridCard name="Units" description="Convert between units" link="/conversion" />
            <GridCard name="Geometry" description="Volume of a cylinder, cone, box, etc" link="/geometry" />
            <GridCard name="Fluids" description="Pressure drop, Reynolds number, etc" link="/fluids" />
            <GridCard name="Tanks" description="Tank volume visualization" link="/geometry/tank" />
            <GridCard name="Controls" description="Controls and instrumentation" link="/controls" />
            <GridCard name="Fermentation" description="Fermenters and bioreactors" link="/fermentation" />
          </div>
          <div className="mt-9 grid gap-9 md:grid-cols-2">
            <ToolBanner
              title="Bioprocess Designer"
              description="Design and plan bioprocesses"
              href="https://bioprocess.chemecalculations.com"
            />
            <ToolBanner
              title="Batch Scheduling Tool"
              description="Model complex batch processes"
              href="https://batchscheduler.netlify.app"
            />
          </div>
        </div>
      </div>
    </>
  )
}

export default Home

type ToolBannerProps = {
  title: string
  description: string
  href: string
}

const ToolBanner = ({ title, description, href }: ToolBannerProps) => {
  return (
    <Link href={href}>
      <motion.div
        className="group relative grid h-full cursor-pointer"
        layout
        initial={{ scale: 0.8 }}
        whileInView={{ scale: 1 }}
        whileHover={{ scale: 1.02 }}
        transition={{ type: 'spring', duration: 0.5, bounce: 0.3, delay: 0 }}
        viewport={{ once: true }}
      >
        <div className="absolute -inset-0.5 rounded-xl bg-secondary opacity-0 blur transition-opacity duration-300 group-hover:opacity-60"></div>
        <div className="relative flex items-center space-x-4 rounded-xl border border-neutral-content/10 bg-neutral px-6 py-2 text-neutral-content transition-colors duration-300 group-hover:border-secondary/60">
          <span className="badge badge-primary">New</span>
          <div>
            <h3 className="font-semibold tracking-tight">{title}</h3>
            <span className="text-sm opacity-75">{description}</span>
          </div>
        </div>
      </motion.div>
    </Link>
  )
}
