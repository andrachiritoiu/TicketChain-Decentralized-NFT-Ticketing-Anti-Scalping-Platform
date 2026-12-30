import { ipfsGateway } from '../config'
import type { TicketMetadata } from '../types'

// Anyone can write a metadata file, so nothing in it is trusted

const MAX_WAIT = 8000
const MAX_TEXT_LENGTH = 300

// Turns an ipfs or https link into a link that the browser can open
// Every other link is refused, for example javascript: or data:
export function toSafeUrl(link: unknown): string | undefined {
  if (typeof link !== 'string') return undefined

  if (link.startsWith('ipfs://')) {
    const path = link.slice('ipfs://'.length)
    const isSafePath = /^[A-Za-z0-9]+(\/[\w.-]+)*$/.test(path) && !path.includes('..')
    return isSafePath ? `${ipfsGateway.replace(/\/$/, '')}/${path}` : undefined
  }

  return URL.canParse(link) && new URL(link).protocol === 'https:' ? link : undefined
}

function toText(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim() === '') return undefined
  return value.slice(0, MAX_TEXT_LENGTH)
}

function findCategory(attributes: unknown): string | undefined {
  if (!Array.isArray(attributes)) return undefined
  const category = attributes.find((attribute) => attribute?.trait_type === 'Category')
  return toText(category?.value)
}

// Keeps only the fields we know, and only if they are correct
export function parseMetadata(file: unknown): TicketMetadata | undefined {
  if (typeof file !== 'object' || file === null) return undefined

  const fields = file as Record<string, unknown>
  const name = toText(fields.name)
  if (!name) return undefined

  return {
    name,
    description: toText(fields.description),
    image: toSafeUrl(fields.image),
    category: findCategory(fields.attributes),
  }
}

// Returns undefined when there is a problem, because a ticket is valid without its metadata
export async function getMetadata(tokenUri: string): Promise<TicketMetadata | undefined> {
  const url = toSafeUrl(tokenUri)
  if (!url) return undefined

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(MAX_WAIT) })
    if (!response.ok) return undefined
    return parseMetadata(await response.json())
  } catch {
    return undefined
  }
}
