import { useState } from 'react'
import { GlassPanel } from './GlassPanel'
import { PillButton } from './PillButton'
import { QrCamera } from './QrCamera'
import { ScanFrame } from './ScanFrame'

interface ScannerCameraProps {
  isOn: boolean
  // False while a result is on the screen
  isReady: boolean
  onTurnOn: (isOn: boolean) => void
  onRead: (text: string) => void
}

export function ScannerCamera({ isOn, isReady, onTurnOn, onRead }: ScannerCameraProps) {
  const [errorMessage, setErrorMessage] = useState<string>()

  function start() {
    setErrorMessage(undefined)
    onTurnOn(true)
  }

  function showError(message: string) {
    setErrorMessage(message)
    onTurnOn(false)
  }

  return (
    <GlassPanel className="relative flex min-h-[430px] items-center justify-center overflow-hidden">
      {isOn && <QrCamera onRead={onRead} onError={showError} />}
      <ScanFrame />
      {isOn ? (
        <>
          {isReady && <span aria-hidden="true" className="scan-line" />}
          <p className="absolute bottom-4 rounded-full bg-night/80 px-4 py-1.5 text-[15px] font-medium">
            {isReady ? "Hold the attendee's QR inside the frame" : 'Scanning is paused'}
          </p>
        </>
      ) : (
        <div className="relative flex max-w-[230px] flex-col items-center gap-4 text-center font-medium">
          <p role={errorMessage ? 'alert' : undefined} className="text-[15px]">
            {errorMessage ?? 'The camera reads the QR of the attendee.'}
          </p>
          <PillButton onClick={start}>Start camera</PillButton>
        </div>
      )}
    </GlassPanel>
  )
}
