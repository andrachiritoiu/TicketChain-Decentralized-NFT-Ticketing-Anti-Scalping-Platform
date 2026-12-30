import type { ComponentProps } from 'react'

interface GlassButtonProps extends ComponentProps<'button'> {
  color?: 'clear' | 'coral'
}

export function GlassButton({ color = 'clear', className = '', ...buttonProps }: GlassButtonProps) {
  return (
    <button
      type="button"
      className={`glass-button lift flex min-h-11 items-center justify-center gap-2.5 rounded-full px-4 text-[15px] font-semibold text-white ${color === 'coral' ? 'glass-button-coral' : ''} ${className}`}
      {...buttonProps}
    />
  )
}
