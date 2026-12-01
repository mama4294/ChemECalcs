import { ShareLink } from './shareLink'

export const CalcHeader = ({ title, text }: { title: string; text: string }) => {
  return (
    <div className="mt-4 mb-8 flex flex-wrap items-start justify-between gap-3 px-4">
      <div>
        <h1 className="text-2xl">{title}</h1>
        <p>{text}</p>
      </div>
      <ShareLink />
    </div>
  )
}
