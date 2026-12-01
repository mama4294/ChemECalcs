import { CalcCard } from './calcCard'
import { CalcFullWidth } from './calcBody'
import { CalcNotesContent } from '../../constants/calcNotes'

/** Assumptions and references for a calculator, shown full width at the bottom of the page. */
export const CalcNotes = ({ assumptions, references = [] }: CalcNotesContent) => {
  return (
    <CalcFullWidth>
      <CalcCard title={references.length ? 'Assumptions & References' : 'Assumptions'}>
        <div className="grid gap-6 text-sm md:grid-cols-2">
          <div className={references.length ? '' : 'md:col-span-2'}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-60">Assumptions</h3>
            <ul className="list-disc space-y-1 pl-5 leading-snug">
              {assumptions.map(assumption => (
                <li key={assumption}>{assumption}</li>
              ))}
            </ul>
          </div>
          {references.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-60">References</h3>
              <ol className="list-decimal space-y-1 pl-5 leading-snug">
                {references.map(reference => (
                  <li key={reference}>{reference}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </CalcCard>
    </CalcFullWidth>
  )
}
