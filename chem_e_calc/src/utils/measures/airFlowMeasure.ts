import { Measure, Unit } from 'convert-units'

const LITERS_TO_CUBIC_FEET = 0.0353146667
const NORMAL_TEMP_K = 273.15 //0 °C
const STANDARD_TEMP_K = 273.15 + ((60 - 32) * 5) / 9 //60 °F

export type AirFlowSystems = 'metric' | 'imperial'
type AirFlowMetricUnits = 'nlpm' | 'nlph' | 'nm3/m' | 'nm3/h'
type AirFlowImperialUnits = 'scfm' | 'scfh'
export type AirFlowUnits = AirFlowMetricUnits | AirFlowImperialUnits

const metric: Record<AirFlowMetricUnits, Unit> = {
  nlpm: {
    name: {
      singular: 'Normal liter per minute',
      plural: 'Normal liters per minute',
    },
    to_anchor: 60,
  },
  nlph: {
    name: {
      singular: 'Normal liter per hour',
      plural: 'Normal liters per hour',
    },
    to_anchor: 1,
  },
  'nm3/m': {
    name: {
      singular: 'Normal cubic meters per minute',
      plural: 'Normal cubic meters per minute',
    },
    to_anchor: 1000 * 60,
  },
  'nm3/h': {
    name: {
      singular: 'Normal cubic meters per hour',
      plural: 'Normal cubic meters per hour',
    },
    to_anchor: 1000,
  },
}

const imperial: Record<AirFlowImperialUnits, Unit> = {
  scfm: {
    name: {
      singular: 'Standard cubic feet per minute',
      plural: 'Standard cubic feet per minute',
    },
    to_anchor: 60,
  },
  scfh: {
    name: {
      singular: 'Standard cubic feet per hour',
      plural: 'Standard cubic feet per hour',
    },
    to_anchor: 1,
  },
}

const airFlow: Measure<AirFlowSystems, AirFlowUnits> = {
  systems: {
    metric,
    imperial,
  },
  anchors: {
    //Anchors: normal liter per hour (0 °C, 1 atm) <-> standard cubic foot per hour (60 °F, 1 atm)
    //1 NL = 0.0353146667 ft³ at 0 °C, which expands by (T_std / T_normal) at 60 °F
    metric: {
      imperial: {
        ratio: LITERS_TO_CUBIC_FEET * (STANDARD_TEMP_K / NORMAL_TEMP_K),
      },
    },
    imperial: {
      metric: {
        ratio: NORMAL_TEMP_K / (LITERS_TO_CUBIC_FEET * STANDARD_TEMP_K),
      },
    },
  },
}

export default airFlow
