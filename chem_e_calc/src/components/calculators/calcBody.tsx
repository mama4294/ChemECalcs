export const CalcBody = ({ children }: { children?: React.ReactNode }) => {
  return <div className="flex flex-wrap justify-center gap-8">{children}</div>
}

/**
 * Two-column calculator layout: inputs on the left, results on the right.
 * On desktop the results column stays in view while the inputs scroll. Stacks on mobile.
 */
export const CalcColumns = ({ inputs, results }: { inputs: React.ReactNode; results: React.ReactNode }) => {
  return (
    <div className="grid w-full grid-cols-1 items-start gap-8 md:w-[calc(100%_-_2rem)] md:grid-cols-2">
      <div className="flex flex-col gap-8 [&>*]:!w-full">{inputs}</div>
      <div className="flex flex-col gap-8 md:sticky md:top-20 [&>*]:!w-full">{results}</div>
    </div>
  )
}

/** Spans the full calculator width, aligned with CalcColumns (used for equation and example cards). */
export const CalcFullWidth = ({ children }: { children?: React.ReactNode }) => {
  return <div className="w-full md:w-[calc(100%_-_2rem)] [&>*]:!w-full">{children}</div>
}
