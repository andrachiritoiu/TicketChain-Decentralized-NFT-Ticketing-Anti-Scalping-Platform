import { frameLoop, QRCanvas, rearCamera, type QRCamera } from 'qr/dom.js'
import { useEffect, useEffectEvent, useRef, useState } from 'react'

interface QrCameraProps {
  onRead: (text: string) => void
  onError: (message: string) => void
}

function getCameraErrorMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : ''
  if (name === 'NotAllowedError') {
    return 'Camera access is denied. Allow it from the icon next to the page address, then start the camera again. You can also paste the code.'
  }
  if (name === 'NotFoundError') return 'No camera was found. Paste the code instead.'
  return 'The camera could not start. Close other apps that use it, or paste the code.'
}

// Shows the camera and reads QR codes, it stops when the component is removed
export function QrCamera({ onRead, onError }: QrCameraProps) {
  const video = useRef<HTMLVideoElement>(null)
  const [isStarted, setIsStarted] = useState(false)
  // These always call the newest functions, without starting the camera again
  const handleRead = useEffectEvent(onRead)
  const handleError = useEffectEvent(onError)

  useEffect(() => {
    let isRemoved = false
    let camera: QRCamera | undefined
    let stopReading: (() => void) | undefined

    async function start() {
      // Browsers hide the camera from pages without https
      if (!navigator.mediaDevices) {
        handleError('The camera works only on https or localhost. Paste the code instead.')
        return
      }

      try {
        const openedCamera = await rearCamera(video.current!)
        // The page could be closed while the browser asked for permission
        if (isRemoved) return openedCamera.stop()
        camera = openedCamera
        setIsStarted(true)

        const reader = new QRCanvas()
        stopReading = frameLoop(async () => {
          const text = await openedCamera.readFrame(reader, true)
          if (typeof text === 'string' && !isRemoved) handleRead(text)
        })
      } catch (error) {
        if (!isRemoved) handleError(getCameraErrorMessage(error))
      }
    }

    start()
    return () => {
      isRemoved = true
      stopReading?.()
      camera?.stop()
    }
  }, [])

  return (
    <>
      <video ref={video} autoPlay muted playsInline className="absolute inset-0 size-full object-cover" />
      {!isStarted && <p className="relative">Starting the camera…</p>}
    </>
  )
}
