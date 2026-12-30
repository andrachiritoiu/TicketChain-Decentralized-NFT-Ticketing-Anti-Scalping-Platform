export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-4 border-t border-mist/15 py-[11px]">
      <dt className="w-[116px] shrink-0 text-mist">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{value}</dd>
    </div>
  )
}
