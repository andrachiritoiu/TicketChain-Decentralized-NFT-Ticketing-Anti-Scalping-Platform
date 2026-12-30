import type { ReactNode } from 'react'

interface GlassPanelProps {
  children: ReactNode
  // A darker glass that keeps the text readable over a photo
  deep?: boolean
  className?: string
}

export function GlassPanel({ children, deep = false, className = '' }: GlassPanelProps) {
  return (
    <div className={`glass-panel rounded-[28px] ${deep ? 'glass-panel-deep' : ''} ${className}`}>{children}</div>
  )
}
