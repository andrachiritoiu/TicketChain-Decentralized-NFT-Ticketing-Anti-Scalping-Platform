import { Link } from 'react-router'

// Looks like the coral GlassButton, but opens another page
export function GlassLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="glass-button glass-button-coral lift flex min-h-11 items-center justify-center rounded-full px-4 text-[15px] font-semibold text-white"
    >
      {children}
    </Link>
  )
}
