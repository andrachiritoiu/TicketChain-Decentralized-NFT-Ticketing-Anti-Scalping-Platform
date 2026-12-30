export function StatusSticker({ label }: { label: string }) {
  return (
    <span className="torn-shape title-font inline-block -rotate-4 bg-sun px-[22px] py-2 text-[15px] leading-[1.2] text-night">
      {label}
    </span>
  )
}
