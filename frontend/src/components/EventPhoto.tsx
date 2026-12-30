import { useState } from 'react'

interface EventPhotoProps {
  // Without a photo only the dark background is visible
  photo?: string
  // Past events have almost no color
  faded?: boolean
  className?: string
}

// The photo is only decoration, the event name is always next to it
export function EventPhoto({ photo, faded = false, className = '' }: EventPhotoProps) {
  // A photo that cannot be loaded is not shown
  const [brokenPhoto, setBrokenPhoto] = useState<string>()

  return (
    <div className={`event-photo overflow-hidden bg-photo ${faded ? 'grayscale-75' : ''} ${className}`}>
      {photo && photo !== brokenPhoto && (
        <img src={photo} alt="" onError={() => setBrokenPhoto(photo)} className="block size-full object-cover" />
      )}
    </div>
  )
}
