import type { ReactNode } from 'react'

interface PillProps {
  children: ReactNode
  filled?: boolean
}

export function Pill({ children, filled = false }: PillProps) {
  const style = filled ? 'bg-night text-white text-sm' : 'text-night text-[15px]'
  return (
    <span className={`rounded-full border-[1.5px] border-night px-3.5 py-1 leading-[1.4] font-semibold ${style}`}>
      {children}
    </span>
  )
}
