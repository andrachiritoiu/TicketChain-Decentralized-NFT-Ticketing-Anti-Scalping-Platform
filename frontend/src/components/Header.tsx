import { NavLink } from 'react-router'
import { Logo } from './Logo'
import { WalletButton } from './WalletButton'

const LINKS = [
  { path: '/events', label: 'Events' },
  { path: '/tickets', label: 'My tickets' },
  { path: '/marketplace', label: 'Marketplace' },
  { path: '/scanner', label: 'Scanner' },
]

export function Header() {
  return (
    // On a small or zoomed window the header is not sticky, so it does not cover the page
    <header className="header-glass relative top-0 z-20 lg:sticky">
      <div className="page-width flex flex-wrap items-center gap-x-7 gap-y-2 py-3">
        <Logo />
        {/* NavLink adds aria-current="page" to the current page */}
        <nav aria-label="Main" className="-ml-2.5 flex flex-wrap gap-0.5">
          {LINKS.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className="nav-link lift flex min-h-11 items-center rounded-full px-3.5 text-[15px] font-semibold"
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto">
          <WalletButton />
        </div>
      </div>
    </header>
  )
}
