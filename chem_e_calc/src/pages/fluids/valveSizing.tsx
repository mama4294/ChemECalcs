import { CalcNotes } from '../../components/calculators/calcNotes'
import { CALC_NOTES } from '../../constants/calcNotes'
import { NextPage } from 'next'
import React, { useContext, useEffect, useReducer } from 'react'
import { Breadcrumbs } from '../../components/calculators/breadcrumbs'
import { CalcBody } from '../../components/calculators/calcBody'
import { CalcCard } from '../../components/calculators/calcCard'
import { PageContainer } from '../../components/calculators/container'
import { CalcHeader } from '../../components/calculators/header'
import { Equation, VariableDefinition } from '../../components/Layout/Equation'
import { InputFieldConstant, InputFieldWithUnit } from '../../components/inputs/inputField'
import { Metadata } from '../../components/Layout/Metadata'
import { DefaultUnitContext, DefaultUnitContextType } from '../../contexts/defaultUnitContext'
import { updateCalculatedValue } from '../../logic/logic'
import { ShortInputType } from '../../types'
import { convertUnits, formatNumber } from '../../utils/units'
import { ValveOpening } from '../../components/visuals/ValveOpening'

//TODO fix calculation

type SolveSelectionOptions = 'volumeFlowRate' | 'flowCoefficient' | 'pressureDrop'

type State = {
  solveSelection: SolveSelectionOptions
  volumeFlowRate: ShortInputType
  specificGravity: ShortInputType
  flowCoefficient: ShortInputType
  pressureDrop: ShortInputType
}

type StateWithoutSolveSelection = Omit<State, 'solveSelection'>

const resetErrorMessages = (state: State): State => {
  return {
    ...state,
    volumeFlowRate: { ...state.volumeFlowRate, error: '' },
    specificGravity: { ...state.specificGravity, error: '' },
    flowCoefficient: { ...state.flowCoefficient, error: '' },
    pressureDrop: { ...state.pressureDrop, error: '' },
  }
}

const calculateAnswer = (state: State): State => {
  const { pressureDrop, flowCoefficient, specificGravity, volumeFlowRate } = state
  const inputPressureDrop = pressureDrop.calculatedValue.value //Pa
  const inputFlowCoefficient = flowCoefficient.calculatedValue.value //Cv
  const inputSpecificGravity = specificGravity.calculatedValue.value //unitless
  const inputFlowrate = volumeFlowRate.calculatedValue.value //m3/s
  let validatedState = resetErrorMessages(state)

  //Validate inputs
  if (inputPressureDrop < 0) {
    validatedState = {
      ...validatedState,
      pressureDrop: { ...validatedState.pressureDrop, error: 'Pressure drop must be positive' },
    }
  }
  if (inputFlowCoefficient < 0) {
    validatedState = {
      ...validatedState,
      flowCoefficient: { ...validatedState.flowCoefficient, error: 'Flow coefficient must be positive' },
    }
  }

  if (inputSpecificGravity <= 0) {
    validatedState = {
      ...validatedState,
      specificGravity: { ...validatedState.specificGravity, error: 'Specific gravity must be positive' },
    }
  }

  if (inputFlowrate < 0) {
    validatedState = {
      ...validatedState,
      volumeFlowRate: { ...validatedState.volumeFlowRate, error: 'Flow rate must be positive' },
    }
  }

  //Standard liquid valve sizing equation (ISA/IEC): Q[gpm] = Cv * sqrt(ΔP[psi] / SG)
  const flowrateGPM = convertUnits({ value: inputFlowrate, fromUnit: 'm3/s', toUnit: 'gal/min' }) //gpm
  const pressureDropPSI = convertUnits({ value: inputPressureDrop, fromUnit: 'Pa', toUnit: 'psi' }) //psi

  switch (state.solveSelection) {
    case 'flowCoefficient':
      let answer = flowrateGPM * Math.sqrt(inputSpecificGravity / pressureDropPSI) //Cv

      let updatedAnswer = updatedisplayValue({
        ...flowCoefficient,
        calculatedValue: { value: answer, unit: flowCoefficient.calculatedValue.unit },
      })

      return {
        ...validatedState,
        flowCoefficient: updatedAnswer,
      }
    case 'volumeFlowRate':
      const answerGPM = inputFlowCoefficient * Math.sqrt(pressureDropPSI / inputSpecificGravity)
      answer = convertUnits({ value: answerGPM, fromUnit: 'gal/min', toUnit: 'm3/s' }) //m3/s

      updatedAnswer = updatedisplayValue({
        ...volumeFlowRate,
        calculatedValue: { value: answer, unit: volumeFlowRate.calculatedValue.unit },
      })

      return {
        ...validatedState,
        volumeFlowRate: updatedAnswer,
      }

    case 'pressureDrop':
      const answerPSI = inputSpecificGravity * (flowrateGPM / inputFlowCoefficient) ** 2
      answer = convertUnits({ value: answerPSI, fromUnit: 'psi', toUnit: 'Pa' }) //Pa

      updatedAnswer = updatedisplayValue({
        ...pressureDrop,
        calculatedValue: { value: answer, unit: pressureDrop.calculatedValue.unit },
      })

      return {
        ...validatedState,
        pressureDrop: updatedAnswer,
      }

    default:
      const neverEver: never = state.solveSelection
      console.error('Error: State reducer action not recognized, ', neverEver)
      return state
  }
}

const updatedisplayValue = (object: ShortInputType): ShortInputType => {
  const { calculatedValue, displayValue } = object
  const convertedValue = convertUnits({
    value: calculatedValue.value,
    fromUnit: calculatedValue.unit,
    toUnit: displayValue.unit,
  })
  return {
    ...object,
    displayValue: { value: formatNumber(convertedValue), unit: displayValue.unit },
  }
}

const UnitConversion: NextPage = () => {
  const paths = [
    { title: 'Fluid Dynamics', href: '/fluids/' },
    { title: 'Valve Sizing', href: '/fluids/valveSizing' },
  ]
  const { defaultUnits } = useContext(DefaultUnitContext) as DefaultUnitContextType

  const initialState: State = {
    solveSelection: 'flowCoefficient',
    pressureDrop: {
      name: 'pressureDrop',
      label: 'Pressure Drop',
      placeholder: '0',
      unitType: 'pressure',
      displayValue: { value: '10', unit: defaultUnits.pressure },
      get calculatedValue() {
        return {
          value: convertUnits({
            value: Number(this.displayValue.value),
            fromUnit: this.displayValue.unit,
            toUnit: 'Pa',
          }),
          unit: 'Pa',
        }
      },
      selectiontext: '',
      focusText: 'Enter the pressure differential',
      error: '',
    },
    specificGravity: {
      name: 'specificGravity',
      label: 'Specific Gravity',
      placeholder: '0',
      unitType: 'length',
      //Specific gravity is unitless. 'm' is used for both display and calculated units so the shared
      //unit conversion logic is an identity conversion (it must not follow the user's default length unit).
      displayValue: { value: '1', unit: 'm' },
      calculatedValue: { value: 1, unit: 'm' },
      selectiontext: '',
      focusText: 'Enter fluid specific gravity',
      error: '',
    },
    volumeFlowRate: {
      name: 'volumeFlowRate',
      label: 'Flowrate',
      placeholder: '0',
      unitType: 'volumeFlowRate',
      displayValue: { value: '100', unit: defaultUnits.volumeFlowRate },
      get calculatedValue() {
        return {
          value: convertUnits({
            value: Number(this.displayValue.value),
            fromUnit: this.displayValue.unit,
            toUnit: 'm3/s',
          }),
          unit: 'm3/s',
        }
      },
      selectiontext: '',
      focusText: 'Enter fluid flowrate',
      error: '',
    },
    flowCoefficient: {
      name: 'flowCoefficient',
      label: 'Flow Coefficient',
      placeholder: '0',
      unitType: 'flowCoefficient',
      displayValue: { value: '12', unit: 'Cv' },
      get calculatedValue() {
        return {
          value: convertUnits({
            value: Number(this.displayValue.value),
            fromUnit: this.displayValue.unit,
            toUnit: 'Cv',
          }),
          unit: 'Cv',
        }
      },
      selectiontext: '',
      focusText: 'Enter valve flow coefficient',
      error: '',
    },
  }

  const solveForOptions: SolveType[] = [
    { label: initialState.flowCoefficient.label, value: initialState.flowCoefficient.name },
    { label: initialState.volumeFlowRate.label, value: initialState.volumeFlowRate.name },
    { label: initialState.pressureDrop.label, value: initialState.pressureDrop.name },
  ]

  type Action =
    | {
        type: ActionKind.CHANGE_SOLVE_SELECTION
        payload: SolveSelectionOptions
      }
    | {
        type: ActionKind.CHANGE_VALUE
        payload: ShortInputType
      }
    | {
        type: ActionKind.REFRESH
      }

  enum ActionKind {
    CHANGE_VALUE = 'CHANGE_VALUE',
    CHANGE_SOLVE_SELECTION = 'CHANGE_SOLVE_SELECTION',
    REFRESH = 'REFRESH',
  }

  const stateReducer = (state: State, action: Action) => {
    switch (action.type) {
      case ActionKind.CHANGE_SOLVE_SELECTION:
        return {
          ...state,
          solveSelection: action.payload,
        }
      case ActionKind.CHANGE_VALUE:
        const payloadWithCalculatedValue = updateCalculatedValue(action.payload)
        return calculateAnswer({ ...state, [action.payload.name]: payloadWithCalculatedValue })
      case ActionKind.REFRESH:
        return calculateAnswer({ ...state })
      default:
        const neverEver: never = action
        console.error('Error: Fluid Flow State reducer action not recognized', neverEver)
        return state
    }
  }

  const [state, dispatch] = useReducer(stateReducer, initialState)

  const handleChangeSolveSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: ActionKind.CHANGE_SOLVE_SELECTION, payload: e.target.value as SolveSelectionOptions })
  }

  const handleChangeValue = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    const numericValue = value.replace(/[^\d.-]/g, '')
    const unit = state[name as keyof StateWithoutSolveSelection].displayValue.unit
    const payload = { ...state[name as keyof StateWithoutSolveSelection], displayValue: { value: numericValue, unit } }
    dispatch({ type: ActionKind.CHANGE_VALUE, payload })
  }

  const handleChangeUnit = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    const existingValue = state[name as keyof StateWithoutSolveSelection].displayValue.value
    const payload = {
      ...state[name as keyof StateWithoutSolveSelection],
      displayValue: { value: existingValue, unit: value },
    }
    dispatch({ type: ActionKind.CHANGE_VALUE, payload })
  }

  //Solve answer on initial page load
  useEffect(() => {
    const refresh = () => {
      dispatch({ type: ActionKind.REFRESH })
    }
    refresh()
  }, [])

  return (
    <>
      <Metadata
        title="Valve Sizing"
        description="Chemical engineering calculations for process and plant engineers"
        keywords="Fluid, flow, pipe, velocity, diameter, thickness, flowrate, calculator, chemical, engineering, process, engineer, efficiency, accuracy"
      />
      <PageContainer>
        <Breadcrumbs paths={paths} />
        <CalcHeader
          title={'Valve Sizing'}
          text={'Calculate the flow coefficient (Cv or Kv) for a valve in a liquid application'}
        />
        <CalcBody>
          <CalcCard title={'Calculator'}>
            <>
              <SolveForDropdown
                options={solveForOptions}
                selection={state.solveSelection}
                onChange={handleChangeSolveSelection}
              />
              <div className="mb-8 flex flex-col">
                {(Object.keys(state) as (keyof State)[]).map(key => {
                  if (key != 'solveSelection') {
                    const { name, label, placeholder, displayValue, error, unitType, focusText } = state[key]

                    if (key === 'specificGravity') {
                      return (
                        <InputFieldConstant
                          key={name}
                          name={name}
                          label={label}
                          placeholder={placeholder}
                          selected={state.solveSelection === name}
                          displayValue={{ value: displayValue.value, unit: 'unitless' }}
                          error={error}
                          unitType={unitType}
                          focusText={focusText}
                          onChangeValue={handleChangeValue}
                        />
                      )
                    } else {
                      return (
                        <InputFieldWithUnit
                          key={name}
                          name={name}
                          label={label}
                          placeholder={placeholder}
                          selected={state.solveSelection === name}
                          displayValue={{ value: displayValue.value, unit: displayValue.unit }}
                          error={error}
                          unitType={unitType}
                          focusText={focusText}
                          onChangeValue={handleChangeValue}
                          onChangeUnit={handleChangeUnit}
                        />
                      )
                    }
                  }
                })}
              </div>
              <ValveOpening
                requiredCv={convertUnits({
                  value: state.flowCoefficient.calculatedValue.value,
                  fromUnit: state.flowCoefficient.calculatedValue.unit,
                  toUnit: 'Cv',
                })}
              />
            </>
          </CalcCard>
          <EquationCard />
          <CalcNotes {...CALC_NOTES.valveSizing} />
        </CalcBody>
      </PageContainer>
    </>
  )
}

export default UnitConversion

type SolveType = {
  label: string
  value: string
}

type SolveForDropdown = {
  selection: string
  options: SolveType[]
  onChange: any
}

const SolveForDropdown = ({ selection, options, onChange }: SolveForDropdown) => {
  return (
    <div className="form-control mb-2 w-full">
      <label className="label">
        <span className="label-text">Solve for</span>
      </label>

      <select className="select input-bordered w-full" value={selection} onChange={onChange}>
        {options.map((option, index) => {
          return (
            <option key={index} value={option.value}>
              {option.label}
            </option>
          )
        })}
      </select>
    </div>
  )
}

const EquationCard = () => {
  return (
    <CalcCard title="Governing Equation">
      <>
        <p>
          This calculator helps select a valve for a flow application. If sized too small, the desired flow rate will
          not be achieved. If sized too large, the flow control will be difficult.
        </p>
        <p>The valve flow coefficient (Cv) is a convenient way to represent flow capacity of a valve</p>
        <Equation equation={`$$Q = C_v \\sqrt{\\frac{\\Delta P}{SG}}$$`} />
        <p>This equation is only applicable for liquids</p>
        <p className="mt-4 mb-2 text-lg font-medium">Definitions</p>
        <VariableDefinition equation={`$$Q = $$`} definition="Fluid volumetric flow rate (gpm)" />
        <VariableDefinition equation={`$$C_{v} = $$`} definition="Flow coefficient" />
        <VariableDefinition equation={`$$\\Delta P = $$`} definition="Pressure drop across the valve (psi)" />
        <VariableDefinition equation={`$$SG = $$`} definition="Specific gravity of the liquid (water = 1)" />
      </>
    </CalcCard>
  )
}
