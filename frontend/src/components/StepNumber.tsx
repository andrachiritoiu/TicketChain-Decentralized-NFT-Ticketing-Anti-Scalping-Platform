export function StepNumber({ number }: { number: number }) {
  return (
    <span
      aria-hidden="true"
      className="title-font flex size-9 shrink-0 items-center justify-center rounded-full bg-ticket-green text-night"
    >
      {number}
    </span>
  )
}
