import Link from 'next/link'
import { motion } from 'framer-motion'

type GridCardProps = {
  name: string
  children?: React.ReactNode
  description?: string
  link: string
  span?: number
  animated?: boolean
}

export const GridCard = ({ name, children, description, link, span, animated = true }: GridCardProps) => {
  const getClassName = (span: number | undefined) => {
    if (!span) return ''
    switch (span) {
      case 1:
        return 'md:col-span-1'
      case 2:
        return 'md:col-span-2'
      case 3:
        return 'md:col-span-3'
      default:
        return ''
    }
  }

  const spanClass = getClassName(span)

  return (
    <Link href={link}>
      <motion.div
        className={`group relative grid cursor-pointer ${spanClass}`} //motion-safe:hover:scale-105
        layout
        initial={{ scale: animated ? 0.8 : 1 }}
        whileInView={{ scale: 1 }}
        whileHover={{ scale: 1.02 }}
        transition={{ type: 'spring', duration: 0.5, bounce: 0.3, delay: 0 }}
        viewport={{ once: true }}
      >
        <div className="absolute -inset-0.5 rounded-xl bg-secondary opacity-0 blur transition-opacity duration-300 group-hover:opacity-60"></div>
        <div className="relative h-full rounded-xl border border-neutral-content/10 bg-neutral p-6 text-left text-neutral-content transition-colors duration-300 group-hover:border-secondary/60">
          <h3 className="mb-1 flex items-center text-2xl font-semibold tracking-tight">{name}</h3>
          <p className="text-xs opacity-75">{description}</p>
          {children && <div className="flex justify-center">{children}</div>}
        </div>
      </motion.div>
    </Link>
  )
}
