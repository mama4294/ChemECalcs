export type NavItem = { name: string; href: string; description: string }
export type NavSection = { label: string; items: NavItem[] }

//Single list of calculators shared by the navbar, the mobile menu and search
export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Fluids',
    items: [
      {
        name: 'Pressure drop',
        href: '/fluids/pressuredrop',
        description: 'Friction, fittings and elevation along a pipe',
      },
      { name: 'Reynolds number', href: '/fluids/reynoldsnumber', description: 'Flow regime in a pipe' },
      { name: 'Friction factor', href: '/fluids/frictionfactor', description: 'Darcy and Fanning, with a Moody chart' },
      { name: 'Fluid velocity', href: '/fluids/fluidflow', description: 'Velocity, flow rate or pipe size' },
      { name: 'Valve sizing', href: '/fluids/valveSizing', description: 'Cv or Kv for liquid service' },
    ],
  },
  {
    label: 'Geometry',
    items: [
      { name: 'Tank volume', href: '/geometry/tank', description: 'Vertical tanks with dished, conical or flat heads' },
      { name: 'Cylinder', href: '/geometry/cylinder', description: 'Volume, height or diameter' },
      { name: 'Cone', href: '/geometry/cone', description: 'Volume, height or diameter' },
      { name: 'Sphere', href: '/geometry/sphere', description: 'Volume or diameter' },
      { name: 'Hemisphere', href: '/geometry/hemisphere', description: 'Volume or diameter' },
      { name: 'Box', href: '/geometry/box', description: 'Volume or any side' },
      { name: 'Pyramid', href: '/geometry/pyramid', description: 'Volume or any side' },
    ],
  },
  {
    label: 'Fermentation',
    items: [
      { name: 'Agitation scale-up', href: '/fermentation/scaleup', description: 'Tip speed, P/V, Re or pumping rate' },
      {
        name: 'Impeller tip speed',
        href: '/fermentation/tipspeed',
        description: 'From shaft speed and impeller diameter',
      },
      { name: 'Respiration', href: '/fermentation/our', description: 'OUR, CER and RQ from off-gas analysis' },
      { name: 'Biokinetics', href: '/fermentation/biokinetics', description: 'Monod growth and fed-batch feeding' },
      { name: 'Log reduction', href: '/fermentation/logreduction', description: 'Kill of a sterilization step' },
      { name: 'Molarity', href: '/fermentation/molarity', description: 'Molarity, mass or volume of a solution' },
    ],
  },
  {
    label: 'Controls and tools',
    items: [
      { name: '4–20 mA scaling', href: '/controls/mA', description: 'Signal, percent and process value' },
      { name: 'Unit conversion', href: '/conversion', description: 'Including air flow and valve coefficients' },
      { name: 'Linear interpolation', href: '/linearinterpolation', description: 'Between two points in a table' },
    ],
  },
]

export const ALL_CALCULATORS = NAV_SECTIONS.flatMap(section =>
  section.items.map(item => ({ ...item, section: section.label }))
)

/** The section containing the current page, if any. */
export const sectionForPath = (pathname: string) =>
  NAV_SECTIONS.find(section => section.items.some(item => item.href.toLowerCase() === pathname.toLowerCase()))
