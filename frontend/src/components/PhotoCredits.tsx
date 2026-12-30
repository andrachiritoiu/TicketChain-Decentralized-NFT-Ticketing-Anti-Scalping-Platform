import { photoCredits } from '../data/photoCredits'

// The license of the photos asks us to show the authors
export function PhotoCredits() {
  return (
    <details className="max-h-[300px] overflow-auto border-t border-mist/20 pt-1 text-sm text-mist">
      <summary className="py-1.5">Photo credits</summary>
      <p className="my-1">
        Photos from Flickr, used under{' '}
        <a href="https://creativecommons.org/licenses/by/2.0/" className="underline">
          CC BY 2.0
        </a>
        . Cropped and color toned. The events are made up and have no link to the photographers.
      </p>
      <ul className="list-disc pl-5 leading-[1.7]">
        {photoCredits.map((credit) => (
          <li key={credit.url}>
            {credit.eventName}:{' '}
            <a href={credit.url} className="underline">
              {credit.photoTitle}
            </a>{' '}
            by {credit.author}
          </li>
        ))}
      </ul>
    </details>
  )
}
