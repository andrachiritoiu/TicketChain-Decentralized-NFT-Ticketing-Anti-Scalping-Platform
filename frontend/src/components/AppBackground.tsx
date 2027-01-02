import { useLocation } from 'react-router'
import { Doodle } from './Doodle'

// The two light colors of each page
function getLightColors(path: string): [string, string] {
  if (path.startsWith('/events')) return ['bg-light-violet', 'bg-light-teal']
  if (path.startsWith('/marketplace')) return ['bg-light-coral', 'bg-light-violet']
  if (path.startsWith('/scanner')) return ['bg-light-teal', 'bg-light-blue']
  return ['bg-light-blue', 'bg-light-violet']
}

// photo = the event photo shown across the whole page, on Ticket details and Entry QR
export function AppBackground({ photo }: { photo?: string }) {
  const { pathname } = useLocation()
  const [firstColor, secondColor] = getLightColors(pathname)

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className={`background-light -top-[300px] -left-[260px] size-[900px] opacity-[.34] ${firstColor}`} />
      <span className={`background-light top-[180px] -right-[340px] size-[1000px] opacity-30 ${secondColor}`} />
      <span className={`background-light -bottom-[420px] -left-[200px] size-[900px] opacity-20 ${secondColor}`} />

      <Doodle
        shape="burst"
        size={92}
        strokeWidth={1.6}
        className="doodle-turning absolute top-[120px] right-4 text-ticket-blue opacity-15"
      />
      <Doodle
        shape="flower"
        size={78}
        strokeWidth={1.6}
        className="doodle-turning absolute top-[470px] left-5 text-ticket-lilac opacity-15"
      />
      <Doodle
        shape="star"
        size={74}
        strokeWidth={1.6}
        className="doodle-turning absolute right-6 bottom-[60px] text-ticket-peach opacity-15"
      />

      {photo && (
        <div className="background-photo">
          <img src={photo} alt="" />
        </div>
      )}
    </div>
  )
}
