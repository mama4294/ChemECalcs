import { unitOptions, UnitOptions, UnitOption } from '../../utils/units'
import { CopyButton, useCountUp } from './resultHelpers'

//Calculated (read-only) fields are styled as results so the answer stands out from the inputs
const RESULT_INPUT_STYLE =
  'disabled:cursor-text disabled:border-primary/50 disabled:bg-primary/10 disabled:text-lg disabled:font-semibold disabled:text-base-content disabled:opacity-100'

//Dimensionless values are shown without a unit label
const displayUnit = (unit: string) => (unit === 'unitless' ? '' : unit)

//Label row: field label on the left; hint and (for results) a copy button on the right
const FieldLabel = ({
  htmlFor,
  label,
  topRight,
  copyText,
}: {
  htmlFor: string
  label: string
  topRight?: React.ReactNode
  copyText?: string
}) => (
  <label htmlFor={htmlFor} className="label">
    {label}
    {(topRight || copyText) && (
      <span className="flex items-center gap-1">
        {copyText && <CopyButton text={copyText} label={label} />}
        {topRight}
      </span>
    )}
  </label>
)

type InputFieldProps = {
  name: string
  label: string
  placeholder: string
  selected: boolean
  displayValue: {
    value: string
    unit: string
  }
  error: string
  unitType: string
  focusText: string
  onChangeValue: any
  onChangeUnit: any
  topRight?: React.ReactNode
}

export const InputFieldWithUnit = ({
  name,
  label,
  placeholder,
  selected,
  displayValue,
  error,
  unitType,
  focusText,
  onChangeValue,
  onChangeUnit,
  topRight,
}: InputFieldProps) => {
  const { value, unit } = displayValue
  const shownValue = useCountUp(value, selected)
  const unitLabel = unitOptions[unitType as keyof UnitOptions]?.find(option => option.value === unit)?.label ?? unit
  return (
    <div className="mb-2" data-field={name}>
      <FieldLabel
        htmlFor={label}
        label={label}
        topRight={topRight}
        copyText={selected ? `${value} ${unitLabel}` : undefined}
      />
      <div
        className={`peer input relative h-full w-full px-0 ${error ? 'input-error text-error' : ' text-base-content'}`}
      >
        <input
          type="text"
          name={name}
          value={shownValue}
          id={label}
          disabled={selected}
          onChange={onChangeValue}
          className={`input input-bordered block w-full pr-16 ${RESULT_INPUT_STYLE}`}
          placeholder={selected ? 'N/A' : placeholder}
        />
        <div className="absolute inset-y-0 right-0 flex items-center">
          <label htmlFor="unit" className="sr-only">
            Unit
          </label>
          <select
            id="unit"
            name={name}
            className="select h-full rounded-md border-transparent bg-transparent py-0 pl-2 pr-7 text-right focus:outline-0"
            value={unit}
            onChange={onChangeUnit}
          >
            {unitOptions[unitType as keyof UnitOptions].map((unitOption: UnitOption, index) => {
              return (
                <option key={index} value={unitOption.value}>
                  {unitOption.label}
                </option>
              )
            })}
          </select>
        </div>
      </div>
      <label className="label hidden py-0 peer-focus-within:block">
        <span className={`label-text-alt ${error ? 'text-error' : ' text-base-content'}`}>
          {selected ? '' : focusText}
        </span>
      </label>

      {error && (
        <label className="peer label py-0">
          <span className="label-text-alt text-error">{error}</span>
        </label>
      )}
    </div>
  )
}

type InputFieldUnitlessProps = {
  name: string
  label: string
  placeholder: string
  selected: boolean
  displayValue: {
    value: string
    unit: string
  }
  error: string
  unitType?: string
  focusText: string
  onChangeValue: any
  topRight?: React.ReactNode
}

export const InputFieldConstant = ({
  name,
  label,
  placeholder,
  selected,
  displayValue,
  error,
  focusText,
  onChangeValue,
  topRight,
}: InputFieldUnitlessProps) => {
  const { value, unit } = displayValue
  const shownValue = useCountUp(value, selected)
  return (
    <div className="mb-2" data-field={name}>
      <FieldLabel
        htmlFor={label}
        label={label}
        topRight={topRight}
        copyText={selected ? `${value} ${displayUnit(unit)}`.trim() : undefined}
      />
      <div className={`peer input relative w-full px-0 ${error ? 'input-error text-error' : ' text-base-content'}`}>
        <input
          type="text"
          name={name}
          value={shownValue}
          id={label}
          disabled={selected}
          onChange={onChangeValue}
          className={`input input-bordered block h-full w-full pr-16 ${RESULT_INPUT_STYLE}`}
          placeholder={selected ? 'N/A' : placeholder}
        />
        <div className="absolute inset-y-0 right-0 mr-4 flex items-center">{displayUnit(unit)}</div>
      </div>
      <label className="label hidden py-0 peer-focus-within:block">
        <span className={`label-text-alt ${error ? 'text-error' : ' text-base-content'}`}>
          {selected ? '' : focusText}
        </span>
      </label>

      {error && (
        <label className="peer label py-0">
          <span className="label-text-alt text-error">{error}</span>
        </label>
      )}
    </div>
  )
}

type InputDropdownProps = {
  name: string
  label: string

  selected: boolean
  error: string
  focusText: string
  value: string
  options: {
    value: string
    label: string
  }[]
  onChange: any
  topRight?: React.ReactNode
}

export const InputDropdown = ({
  name,
  label,
  selected,
  error,
  focusText,
  value,
  onChange,
  options,
  topRight,
}: InputDropdownProps) => {
  return (
    <div className="mb-2" data-field={name} data-share-first>
      <label htmlFor={label} className="label ">
        {label}
        {topRight}
      </label>
      <div
        className={`peer input relative h-full w-full px-0 ${error ? 'input-error text-error' : ' text-base-content'}`}
      >
        <select
          id="unit"
          name={name}
          className="input select input-bordered h-full w-full rounded-md"
          value={value}
          onChange={onChange}
        >
          {options.map(option => {
            return (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            )
          })}
        </select>
      </div>
      <label className="label hidden py-0 peer-focus-within:block">
        <span className={`label-text-alt ${error ? 'text-error' : ' text-base-content'}`}>
          {selected ? '' : focusText}
        </span>
      </label>

      {error && (
        <label className="peer label py-0">
          <span className="label-text-alt text-error">{error}</span>
        </label>
      )}
    </div>
  )
}

type InputSliderProps = {
  name: string
  label: string
  error: string
  value: number | string
  onChange: any
  max: number | string
  min: number | string
  unit: string
  step?: number | string
  topRight?: React.ReactNode
}

export const InputSlider = ({
  name,
  label,
  error,
  value,
  onChange,
  max,
  min,
  topRight,
  unit,
  step,
}: InputSliderProps) => {
  return (
    <div className="mb-2" data-field={name}>
      <label htmlFor={label} className="label ">
        {label}
        {topRight}
      </label>
      <div
        className={`input flex h-full w-full items-center gap-2 px-0 ${
          error ? 'input-error text-error' : ' text-base-content'
        }`}
      >
        <input
          type="range"
          className="range"
          min={min}
          max={max}
          value={value}
          onChange={onChange}
          name={name}
          step={step || 1}
        />
        <label className="relative">
          <input
            type="text"
            className="input input-bordered w-[10ch] text-clip pr-[4ch]"
            min={min}
            max={max}
            value={value}
            onChange={onChange}
            name={name}
          />
          <span className={'absolute top-0 right-3 translate-y-2/4'}>{unit}</span>
        </label>
      </div>

      {error && (
        <label className="peer label py-0">
          <span className="label-text-alt text-error">{error}</span>
        </label>
      )}
    </div>
  )
}

type InputFieldDynamicProps = {
  name: string
  label: string
  value: string
  unit: string
  placeholder?: string
  disabled?: boolean
  error?: string
  unitOptions?: UnitOption[]
  focusText?: string
  onChangeValue: any
  onChangeUnit: any
  topRight?: React.ReactNode
}

export const InputFieldDynamic = ({
  name,
  label,
  value,
  unit,
  placeholder = '',
  disabled = false,
  error = '',
  unitOptions,
  focusText = '',
  onChangeValue,
  onChangeUnit,
  topRight,
}: InputFieldDynamicProps) => {
  const shownValue = useCountUp(value, disabled)
  return (
    <div className="mb-2" data-field={name}>
      <FieldLabel
        htmlFor={label}
        label={label}
        topRight={topRight}
        copyText={disabled ? `${value} ${displayUnit(unit)}`.trim() : undefined}
      />
      <div
        className={`peer input relative h-full w-full px-0 ${error ? 'input-error text-error' : ' text-base-content'}`}
      >
        <input
          type="text"
          name={name}
          value={shownValue}
          id={label}
          disabled={disabled}
          onChange={onChangeValue}
          className={`input input-bordered block w-full pr-16 ${RESULT_INPUT_STYLE}`}
          placeholder={disabled ? 'N/A' : placeholder}
        />
        <div className="absolute inset-y-0 right-0 flex items-center">
          <label htmlFor="unit" className="sr-only">
            Unit
          </label>
          {!unitOptions && <div className="absolute inset-y-0 right-0 mr-4 flex items-center">{displayUnit(unit)}</div>}
          {unitOptions && (
            <select
              id="unit"
              name={name}
              className="select h-full rounded-md border-transparent bg-transparent py-0 pl-2 pr-7 text-right focus:outline-0"
              value={unit}
              onChange={onChangeUnit}
            >
              {unitOptions.map((unitOption: UnitOption, index: number) => {
                return (
                  <option key={index} value={unitOption.value}>
                    {unitOption.label}
                  </option>
                )
              })}
            </select>
          )}
        </div>
      </div>
      <label className="label hidden py-0 peer-focus-within:block">
        <span className={`label-text-alt ${error ? 'text-error' : ' text-base-content'}`}>
          {disabled ? '' : focusText}
        </span>
      </label>

      {error && (
        <label className="peer label py-0">
          <span className="label-text-alt text-error">{error}</span>
        </label>
      )}
    </div>
  )
}
