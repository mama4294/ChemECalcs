import { CalcNotes } from '../../components/calculators/calcNotes'
import { CALC_NOTES } from '../../constants/calcNotes'
import { useContext, useEffect } from 'react'
import { convertUnits, formatNumber } from '../../utils/units'
import { Breadcrumbs } from '../../components/calculators/breadcrumbs'
import { CalcBody } from '../../components/calculators/calcBody'
import { CalcCard } from '../../components/calculators/calcCard'
import { PageContainer } from '../../components/calculators/container'
import { CalcHeader } from '../../components/calculators/header'
import { IconContainer } from '../../icons/IconContainer'
import { DefaultUnitContext, DefaultUnitContextType } from '../../contexts/defaultUnitContext'
import { Metadata } from '../../components/Layout/Metadata'
import { ShortInputType } from '../../types'
import { InputFieldWithUnit } from '../../components/inputs/inputField'
import { SolveForDropdown } from '../../components/inputs/solveForDropdown'
import {
  ActionKind,
  handleChangeSolveSelection,
  handleChangeUnit,
  handleChangeValue,
  useGeomentryStateReducer,
} from '../../logic/geometry'
import { IconPyramidUnits } from '../../icons/iconPyramidUnits'
import ShapeContainer, { Pyramid3D } from '../../components/3D shapes/DyanmicShapes'

const Pyramid = () => {
  const paths = [
    { title: 'Geometry', href: '/geometry' },
    { title: 'Pyramid', href: '/geometry/pyramid' },
  ]

  const { defaultUnits } = useContext(DefaultUnitContext) as DefaultUnitContextType

  type SolveSelectionOptions = 'width' | 'length' | 'height' | 'volume'
  type StateWithoutSolveSelection = Omit<State, 'solveSelection'>

  type State = {
    solveSelection: SolveSelectionOptions
    width: ShortInputType
    height: ShortInputType
    length: ShortInputType
    volume: ShortInputType
  }

  const initialState: State = {
    solveSelection: 'volume',
    width: {
      name: 'width',
      label: 'Width',
      placeholder: '0',
      unitType: 'length',
      displayValue: { value: '1', unit: defaultUnits.length },
      get calculatedValue() {
        return {
          value: convertUnits({
            value: Number(this.displayValue.value),
            fromUnit: this.displayValue.unit,
            toUnit: 'm',
          }),
          unit: 'm',
        }
      },
      selectiontext: '',
      focusText: 'Enter width (w)',
      error: '',
    },
    length: {
      name: 'length',
      label: 'Length',
      placeholder: '0',
      unitType: 'length',
      displayValue: { value: '1', unit: defaultUnits.length },
      get calculatedValue() {
        return {
          value: convertUnits({
            value: Number(this.displayValue.value),
            fromUnit: this.displayValue.unit,
            toUnit: 'm',
          }),
          unit: 'm',
        }
      },
      selectiontext: '',
      focusText: 'Enter length (l)',
      error: '',
    },
    height: {
      name: 'height',
      label: 'Height',
      placeholder: '0',
      unitType: 'length',
      displayValue: { value: '1', unit: defaultUnits.length },
      get calculatedValue() {
        return {
          value: convertUnits({
            value: Number(this.displayValue.value),
            fromUnit: this.displayValue.unit,
            toUnit: 'm',
          }),
          unit: 'm',
        }
      },
      selectiontext: '',
      focusText: 'Enter height (h)',
      error: '',
    },
    volume: {
      name: 'volume',
      label: 'Volume',
      placeholder: '0',
      unitType: 'volume',
      displayValue: { value: '1', unit: defaultUnits.volume },
      get calculatedValue() {
        return {
          value: convertUnits({
            value: Number(this.displayValue.value),
            fromUnit: this.displayValue.unit,
            toUnit: 'm3',
          }),
          unit: 'm3',
        }
      },
      selectiontext: '',
      focusText: 'Enter volume',
      error: '',
    },
  }

  const solveForOptions: { label: string; value: string }[] = [
    { label: initialState.width.label, value: initialState.width.name },
    { label: initialState.length.label, value: initialState.length.name },
    { label: initialState.height.label, value: initialState.height.name },
    { label: initialState.volume.label, value: initialState.volume.name },
  ]

  const calculateAnswerState = (inputArray: State): State => {
    const solveSelection = inputArray.solveSelection
    if (solveSelection === 'volume') return calcVolume(inputArray)
    if (solveSelection === 'height') return calcHeight(inputArray)
    if (solveSelection === 'width') return calcWidth(inputArray)
    if (solveSelection === 'length') return calcLength(inputArray)
    return state
  }

  const calcVolume = (inputArray: State): State => {
    const width = inputArray.width.calculatedValue.value
    const length = inputArray.length.calculatedValue.value
    const height = inputArray.height.calculatedValue.value
    const volume = (width * length * height) / 3

    const displayValue = convertUnits({ value: volume, fromUnit: 'm3', toUnit: inputArray.volume.displayValue.unit })
    const volumeObj = {
      ...inputArray.volume,
      calculatedValue: { value: volume, unit: 'm3' },
      displayValue: { value: formatNumber(displayValue), unit: inputArray.volume.displayValue.unit },
    }

    return { ...inputArray, volume: volumeObj }
  }

  const calcHeight = (inputArray: State): State => {
    const width = inputArray.width.calculatedValue.value
    const length = inputArray.length.calculatedValue.value
    const volume = inputArray.volume.calculatedValue.value
    const height = (3 * volume) / (width * length)

    const displayValue = convertUnits({ value: height, fromUnit: 'm', toUnit: inputArray.height.displayValue.unit })
    const heightObj = {
      ...inputArray.height,
      calculatedValue: { value: height, unit: 'm' },
      displayValue: { value: formatNumber(displayValue), unit: inputArray.height.displayValue.unit },
    }

    return { ...inputArray, height: heightObj }
  }

  const calcWidth = (inputArray: State): State => {
    const height = inputArray.height.calculatedValue.value
    const length = inputArray.length.calculatedValue.value
    const volume = inputArray.volume.calculatedValue.value

    const width = (3 * volume) / (height * length)
    const displayValue = convertUnits({ value: width, fromUnit: 'm', toUnit: inputArray.width.displayValue.unit })
    const widthObj = {
      ...inputArray.width,
      calculatedValue: { value: width, unit: 'm' },
      displayValue: { value: formatNumber(displayValue), unit: inputArray.width.displayValue.unit },
    }

    return { ...inputArray, width: widthObj }
  }

  const calcLength = (inputArray: State): State => {
    const height = inputArray.height.calculatedValue.value
    const width = inputArray.width.calculatedValue.value
    const volume = inputArray.volume.calculatedValue.value
    const length = (3 * volume) / (height * width)

    const displayValue = convertUnits({ value: length, fromUnit: 'm', toUnit: inputArray.length.displayValue.unit })
    const lengthObj = {
      ...inputArray.length,
      calculatedValue: { value: length, unit: 'm' },
      displayValue: { value: formatNumber(displayValue), unit: inputArray.length.displayValue.unit },
    }

    return { ...inputArray, length: lengthObj }
  }

  const [state, dispatch] = useGeomentryStateReducer<SolveSelectionOptions, State>(initialState, calculateAnswerState)

  useEffect(() => {
    //refresh calculated answer on initial page load
    dispatch({ type: ActionKind.REFRESH })
  }, [dispatch])

  return (
    <>
      <Metadata
        title="Pyramid"
        description="Chemical engineering calculations for process and plant engineers"
        keywords="pyramid, volume, length, width, height, calculator, chemical engineering, process engineering, chemical engineering calculations, process engineering calculations"
      />
      <PageContainer>
        <Breadcrumbs paths={paths} />
        <CalcHeader title={'Pyramid'} text={'Calculate the volume of a pyramid'} />
        <CalcBody>
          <CalcCard title="Calculator">
            <>
              <SolveForDropdown
                options={solveForOptions}
                selection={state.solveSelection}
                onChange={handleChangeSolveSelection(dispatch)}
              />

              <div className="mb-8 flex flex-col">
                {(Object.keys(state) as (keyof State)[]).map(key => {
                  if (key != 'solveSelection') {
                    const { name, label, placeholder, displayValue, error, unitType, focusText } = state[key]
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
                        onChangeValue={handleChangeValue(state[name as keyof StateWithoutSolveSelection], dispatch)}
                        onChangeUnit={handleChangeUnit(state[name as keyof StateWithoutSolveSelection], dispatch)}
                      />
                    )
                  }
                })}
              </div>
            </>
          </CalcCard>
          <CalcCard title="Pyramid">
            <div className="h-[500px]">
              <ShapeContainer>
                <Pyramid3D
                  width={state.width.calculatedValue.value}
                  length={state.length.calculatedValue.value}
                  height={state.height.calculatedValue.value}
                />
              </ShapeContainer>
            </div>
            {/* <IconContainer>
              <IconPyramidUnits />
            </IconContainer> */}
          </CalcCard>
          <CalcNotes {...CALC_NOTES.pyramid} />
        </CalcBody>
      </PageContainer>
    </>
  )
}

export default Pyramid
