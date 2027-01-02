// The four white corners around the place for the QR
export function ScanFrame() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 280"
      className="absolute top-1/2 left-1/2 size-[280px] -translate-1/2 fill-none stroke-white"
      strokeWidth="7"
      strokeLinecap="round"
    >
      <path d="M6 60V22A16 16 0 0 1 22 6h38M220 6h38a16 16 0 0 1 16 16v38M274 220v38a16 16 0 0 1-16 16h-38M60 274H22a16 16 0 0 1-16-16v-38" />
    </svg>
  )
}
