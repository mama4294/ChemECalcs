export type CalcNotesContent = {
  assumptions: string[]
  references?: string[]
}

const PERRYS = "Green, D. W. & Southard, M. Z. (eds.) Perry's Chemical Engineers' Handbook, 9th ed. McGraw-Hill, 2019."
const CRANE = 'Crane Co. Flow of Fluids Through Valves, Fittings, and Pipe (Technical Paper No. 410).'
const COLEBROOK =
  'Colebrook, C. F. Turbulent flow in pipes, with particular reference to the transition region between the smooth and rough pipe laws. J. Inst. Civil Engineers 11(4), 133–156, 1939.'
const MOODY = 'Moody, L. F. Friction factors for pipe flow. Transactions of the ASME 66, 671–684, 1944.'
const DORAN = 'Doran, P. M. Bioprocess Engineering Principles, 2nd ed. Academic Press, 2013.'
const MIXING_HANDBOOK =
  'Paul, E. L., Atiemo-Obeng, V. A. & Kresta, S. M. (eds.) Handbook of Industrial Mixing: Science and Practice. Wiley, 2004.'

const IDEAL_SHAPE = 'Ideal geometric shape with exact dimensions (no wall thickness or fabrication tolerances)'
const PIPE_ID = 'Full, circular pipe; inner diameter = outer diameter − 2 × wall thickness'

//Keeps each key's type while checking every entry against CalcNotesContent (TS 4.7 has no `satisfies`)
const defineNotes = <T extends Record<string, CalcNotesContent>>(notes: T): T => notes

export const CALC_NOTES = defineNotes({
  conversion: {
    assumptions: [
      'Conversions use exact or standard conversion factors',
      'Air flow: normal conditions are 0 °C and 1 atm; standard conditions are 60 °F and 1 atm (ideal gas)',
      'Flow coefficient: Cv = 1.156 × Kv',
      'Results are rounded to 6 significant figures',
    ],
  },
  box: { assumptions: [IDEAL_SHAPE, 'Rectangular box: V = L × W × H'] },
  cone: {
    assumptions: [IDEAL_SHAPE, 'Right circular cone (apex directly above the center of the base): V = πD²H / 12'],
  },
  cylinder: { assumptions: [IDEAL_SHAPE, 'Right circular cylinder: V = πD²H / 4'] },
  hemisphere: { assumptions: [IDEAL_SHAPE, 'V = πD³ / 12 (half of a sphere)'] },
  pyramid: {
    assumptions: [
      IDEAL_SHAPE,
      'Right pyramid with a rectangular base (apex above the center of the base): V = LWH / 3',
    ],
  },
  sphere: { assumptions: [IDEAL_SHAPE, 'V = πD³ / 6'] },
  tank: {
    assumptions: [
      'Vertical tank; liquid height is measured from the lowest point of the bottom head',
      'Internal dimensions; wall thickness and internals (agitators, coils, baffles) are ignored',
      'Torispherical heads: crown radius = fd·D, knuckle radius = fk·D (ASME F&D: 1.0D / 0.06D, 80/10: 0.8D / 0.1D, 80/6: 0.8D / 0.06D)',
      '2:1 ellipsoidal heads are approximated as torispherical heads (crown radius 0.875D, knuckle radius 0.17D)',
      'Cone angle is measured from the horizontal',
    ],
    references: ['ASME Boiler and Pressure Vessel Code, Section VIII, Division 1 (formed head geometry).', PERRYS],
  },
  fluidFlow: {
    assumptions: [PIPE_ID, 'Average (bulk) velocity over the cross section: v = Q / A'],
    references: [PERRYS],
  },
  reynoldsNumber: {
    assumptions: [
      PIPE_ID,
      'Newtonian fluid with constant density and viscosity',
      'Flow regime: laminar Re ≤ 2,000; transitional 2,000 < Re ≤ 4,000; turbulent Re > 4,000',
    ],
    references: [PERRYS, CRANE],
  },
  frictionFactor: {
    assumptions: [
      PIPE_ID,
      'Newtonian fluid with constant density and viscosity',
      'Laminar flow (Re ≤ 2,000): f = 64 / Re',
      'Re > 2,000: Colebrook–White equation solved iteratively to ±1×10⁻⁶; results in the transitional region are uncertain',
      'Darcy friction factor; Fanning friction factor = Darcy / 4',
    ],
    references: [COLEBROOK, MOODY, CRANE],
  },
  pressureDrop: {
    assumptions: [
      PIPE_ID,
      'Steady, incompressible, isothermal flow of a Newtonian fluid',
      'Constant pipe diameter, so there is no change in velocity head between inlet and outlet',
      'Friction from the Darcy–Weisbach equation; fittings and valves are lumped into a total loss coefficient K',
      'Friction factor as in the friction factor calculator (laminar 64/Re, otherwise Colebrook–White)',
    ],
    references: [COLEBROOK, MOODY, CRANE],
  },
  valveSizing: {
    assumptions: [
      'Incompressible liquid flow; not valid for gases, steam, flashing or cavitating (choked) flow',
      'Turbulent flow through the valve',
      'Valve installed without reducers or fittings (piping geometry factor Fp = 1)',
      'Q in US gpm and ΔP in psi; Kv = Cv / 1.156',
    ],
    references: [
      'ANSI/ISA-75.01.01 (IEC 60534-2-1 Mod). Flow Equations for Sizing Control Valves.',
      'Emerson Automation Solutions. Control Valve Handbook, 5th ed.',
    ],
  },
  tipSpeed: {
    assumptions: ['Tip speed = πDN, where D is the impeller diameter and N is the shaft speed'],
    references: [MIXING_HANDBOOK],
  },
  scaleUp: {
    assumptions: [
      'Geometric similarity: the impeller-to-vessel diameter ratio is kept constant',
      'Fully turbulent regime, so power number (Np) and flow number (Nq) are constant',
      'Single impeller; ungassed power P = Np·ρ·N³·D⁵',
      'Pumping rate Q = Nq·N·D³; bulk velocity = 4Q / πD²vessel',
      'Motor size assumes 80% drive efficiency',
      'Vessel volume is the cylindrical liquid volume (heads ignored)',
    ],
    references: [MIXING_HANDBOOK],
  },
  respiration: {
    assumptions: [
      'Steady state; the inert gas (nitrogen) is not consumed or produced, so it balances between inlet and outlet',
      'Water vapor is neglected in the gas balance',
      'Ideal gas; air flow is at normal conditions (0 °C, 1 atm)',
      'Rates are per litre of liquid (working) volume',
    ],
    references: [DORAN],
  },
  biokinetics: {
    assumptions: [
      'Monod growth kinetics for a single limiting substrate',
      'Substrate consumption includes cell maintenance (Pirt model)',
      'Exponential feed designed to hold the specific growth rate at the chosen fraction of μmax',
      'Well-mixed reactor with no oxygen or other limitation',
    ],
    references: [
      'Monod, J. The growth of bacterial cultures. Annual Review of Microbiology 3, 371–394, 1949.',
      'Pirt, S. J. The maintenance energy of bacteria in growing cultures. Proc. R. Soc. Lond. B 163, 224–231, 1965.',
      DORAN,
    ],
  },
  logReduction: {
    assumptions: [
      'Log reduction = log₁₀(initial count / final count)',
      'Counts must be in the same units (e.g. CFU, CFU/mL)',
    ],
    references: [
      'Block, S. S. (ed.) Disinfection, Sterilization, and Preservation, 5th ed. Lippincott Williams & Wilkins, 2001.',
    ],
  },
  molarity: {
    assumptions: [
      'Molarity = (mass × concentration) / (molar mass × solution volume)',
      'Concentration is the mass percentage of the chemical in the material weighed out',
      'Volume is the final solution volume, not the volume of solvent added',
    ],
  },
  milliamps: {
    assumptions: [
      'Linear 4–20 mA signal over the transmitter range (4 mA = LRL, 20 mA = URL)',
      'No square-root extraction or other signal characterization',
    ],
    references: ['ANSI/ISA-50.00.01. Compatibility of Analog Signals for Electronic Industrial Process Instruments.'],
  },
  linearInterpolation: {
    assumptions: [
      'The relationship between x and y is linear between the two known points',
      'Values outside the two points are linear extrapolations and may be inaccurate',
    ],
  },
})
