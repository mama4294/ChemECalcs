import Latex from 'react-latex'
import 'katex/dist/katex.min.css'

type Equation = {
  equation: string
}

export const Equation = ({ equation }: Equation) => {
  return (
    <div className="text-md my-2 flex justify-center">
      <Latex>{equation}</Latex>
    </div>
  )
}

export const InlineEquation = ({ equation }: Equation) => {
  return (
    <div className="text-md my-2 inline">
      <Latex>{equation}</Latex>
    </div>
  )
}

type VariableDefinition = {
  equation: string
  definition: string
}

export const VariableDefinition = ({ equation, definition }: VariableDefinition) => {
  //Definitions are written as `$$x = $$`; the symbol column replaces the "=" so drop it
  const symbol = equation.replace(/\s*=\s*\$\$$/, () => '$$')
  return (
    <div className="flex items-baseline gap-4 border-b border-base-content/10 py-1.5 last:border-b-0">
      <div className="w-16 shrink-0 text-right [&_.katex-display]:m-0">
        <Latex>{symbol}</Latex>
      </div>
      <span className="text-sm leading-snug">{definition}</span>
    </div>
  )
}
