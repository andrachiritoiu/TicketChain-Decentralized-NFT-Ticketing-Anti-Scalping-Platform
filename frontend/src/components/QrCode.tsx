import encodeQR from 'qr'

// Draws a text as a QR code, the white space around it comes from the parent
export function QrCode({ text, label }: { text: string; label: string }) {
  // A table where true means a dark square
  // A screen is always clean, so low error correction is enough and gives larger squares
  const rows = encodeQR(text, 'raw', { border: 1, ecc: 'low' })
  const path = rows
    .flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : '')))
    .join('')

  return (
    <svg
      viewBox={`0 0 ${rows.length} ${rows.length}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      className="block w-full"
    >
      <path className="fill-night" d={path} />
    </svg>
  )
}
