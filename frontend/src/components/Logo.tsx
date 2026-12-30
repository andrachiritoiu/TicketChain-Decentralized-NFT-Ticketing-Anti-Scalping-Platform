import { Link } from 'react-router'

export function Logo() {
  return (
    <Link to="/tickets" className="title-font flex items-center gap-2.5 rounded-lg text-[21px]">
      <svg
        aria-hidden="true"
        width="54"
        height="44"
        viewBox="0 0 54 44"
        className="shrink-0 drop-shadow-[0_3px_8px_rgba(163,181,247,.35)]"
      >
        <defs>
          <linearGradient id="logo-blue" x1="0" y1="0" x2=".8" y2="1">
            <stop offset="0" stopColor="#d3ddff" />
            <stop offset=".5" stopColor="#a3b5f7" stopOpacity=".92" />
            <stop offset="1" stopColor="#8ea3f2" />
          </linearGradient>
          <linearGradient id="logo-coral" x1="0" y1="0" x2=".8" y2="1">
            <stop offset="0" stopColor="#ffc4b5" />
            <stop offset=".5" stopColor="#ff7f61" stopOpacity=".9" />
            <stop offset="1" stopColor="#ff9a80" />
          </linearGradient>
          <linearGradient id="logo-edge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".95" />
            <stop offset=".5" stopColor="#fff" stopOpacity=".25" />
            <stop offset="1" stopColor="#fff" stopOpacity=".6" />
          </linearGradient>
        </defs>
        <g transform="rotate(-10 27 22)">
          <path
            d="M9 9h22a4 4 0 0 1 4 4v18a4 4 0 0 1 -4 4h-22a6 6 0 0 1 -6 -6v-14a6 6 0 0 1 6 -6z"
            fill="url(#logo-blue)"
            stroke="url(#logo-edge)"
          />
          <path
            d="M39.5 9h5.5a6 6 0 0 1 6 6v14a6 6 0 0 1 -6 6h-5.5a4 4 0 0 1 -4 -4v-18a4 4 0 0 1 4 -4z"
            fill="url(#logo-coral)"
            stroke="url(#logo-edge)"
          />
          <path
            d="M19 13L20.7 17.3L24.8 15.1L23.3 19.5L27.9 20.4L23.9 22.9L26.8 26.5L22.2 25.8L22.1 30.5L19 27L15.9 30.5L15.8 25.8L11.2 26.5L14.1 22.9L10.1 20.4L14.7 19.5L13.2 15.1L17.3 17.3z"
            className="fill-night"
          />
        </g>
      </svg>
      <span>
        <span className="bg-linear-to-b from-white from-35% to-[#b9c6ee] bg-clip-text text-transparent">Ticket</span>
        <span className="bg-linear-to-b from-[#d3ddff] from-25% to-ticket-blue bg-clip-text text-transparent">
          Chain
        </span>
      </span>
    </Link>
  )
}
