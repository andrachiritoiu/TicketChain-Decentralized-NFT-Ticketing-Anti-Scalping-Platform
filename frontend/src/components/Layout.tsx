import { useEffect, useState } from 'react'
import { Outlet, useLocation, useOutletContext } from 'react-router'
import { WalletProvider } from '../wallet/WalletProvider'
import { AppBackground } from './AppBackground'
import { Header } from './Header'

interface LayoutContext {
  setBackgroundPhoto: (photo: string | undefined) => void
}

export function Layout() {
  const { pathname } = useLocation()
  const [backgroundPhoto, setBackgroundPhoto] = useState<string>()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <WalletProvider>
      <div className="relative flex min-h-screen flex-col">
        <AppBackground photo={backgroundPhoto} />
        <Header />
        {/* A new key for each address plays the page animation again */}
        <main key={pathname} className="relative flex-1">
          <Outlet context={{ setBackgroundPhoto } satisfies LayoutContext} />
        </main>
      </div>
    </WalletProvider>
  )
}

// Shows a photo behind the page and removes it when the page closes
export function useBackgroundPhoto(photo: string | undefined) {
  const { setBackgroundPhoto } = useOutletContext<LayoutContext>()

  useEffect(() => {
    setBackgroundPhoto(photo)
    return () => setBackgroundPhoto(undefined)
  }, [photo, setBackgroundPhoto])
}
