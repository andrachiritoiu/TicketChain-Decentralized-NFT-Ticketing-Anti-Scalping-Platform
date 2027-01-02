import type { ComponentProps } from 'react'

const COLORS = {
  coral: 'bg-coral text-night',
  white: 'bg-white text-night',
  night: 'bg-night text-white',
}

interface PillButtonProps extends ComponentProps<'button'> {
  color?: keyof typeof COLORS
}

export function PillButton({ color = 'white', className = '', ...buttonProps }: PillButtonProps) {
  return (
    <button
      type="button"
      className={`lift min-h-[52px] rounded-full px-6 font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${COLORS[color]} ${className}`}
      {...buttonProps}
    />
  )
}
