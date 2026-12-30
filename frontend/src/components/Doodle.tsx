import type { TicketColor } from '../types'

export type DoodleShape = 'burst' | 'sparkle' | 'flower' | 'sun' | 'star'

const SHAPE_PATHS: Record<DoodleShape, string> = {
  burst:
    'M27 3l4 14 11-9-5 13 14 1-13 6 10 10-14-3 0 15-7-12-8 11 1-14-15 4 10-10-12-6 14-2-6-13 12 8z',
  sparkle: 'M27 3c2 16 8 22 24 24-16 2-22 8-24 24-2-16-8-22-24-24 16-2 22-8 24-24z',
  flower:
    'M27 14A7.5 7.5 0 1 1 38.3 20.5A7.5 7.5 0 1 1 38.3 33.5A7.5 7.5 0 1 1 27 40A7.5 7.5 0 1 1 15.7 33.5A7.5 7.5 0 1 1 15.7 20.5A7.5 7.5 0 1 1 27 14z',
  sun: 'M27 3L31.4 10.6L39 6.2L39 15L47.8 15L43.4 22.6L51 27L43.4 31.4L47.8 39L39 39L39 47.8L31.4 43.4L27 51L22.6 43.4L15 47.8L15 39L6.2 39L10.6 31.4L3 27L10.6 22.6L6.2 15L15 15L15 6.2L22.6 10.6z',
  star: 'M27 3L33.8 17.7L49.8 19.6L37.9 30.6L41.1 46.4L27 38.5L12.9 46.4L16.1 30.6L4.2 19.6L20.2 17.7z',
}

// Each ticket color always has the same shape
export const TICKET_SHAPES: Record<TicketColor, DoodleShape> = {
  blue: 'burst',
  lilac: 'flower',
  green: 'sparkle',
  yellow: 'sun',
  peach: 'star',
}

interface DoodleProps {
  shape: DoodleShape
  size: number
  strokeWidth?: number
  className?: string
}

// The line takes the text color of the parent
export function Doodle({ shape, size, strokeWidth = 2.4, className = '' }: DoodleProps) {
  return (
    <svg
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      width={size}
      height={size}
      viewBox="0 0 54 54"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    >
      <path d={SHAPE_PATHS[shape]} />
    </svg>
  )
}
