import { expect, test, vi } from 'vitest'
import { getMetadata, parseMetadata, toSafeUrl } from '../src/services/metadataService'

function answerWith(body: string, status = 200) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })))
}

test('correct metadata is read through the IPFS gateway', async () => {
  answerWith(
    JSON.stringify({
      name: 'Aurora',
      description: 'A test ticket',
      image: 'ipfs://ImageFile',
      attributes: [{ trait_type: 'Category', value: 'VIP' }],
    }),
  )

  expect(await getMetadata('ipfs://TicketFile')).toEqual({
    name: 'Aurora',
    description: 'A test ticket',
    image: 'https://ipfs.example/ipfs/ImageFile',
    category: 'VIP',
  })
  expect(fetch).toHaveBeenCalledWith('https://ipfs.example/ipfs/TicketFile', expect.anything())
})

test('a missing file or a file that is not JSON gives no metadata', async () => {
  answerWith('Not found', 404)
  expect(await getMetadata('ipfs://TicketFile')).toBeUndefined()

  answerWith('<html>')
  expect(await getMetadata('ipfs://TicketFile')).toBeUndefined()
})

test('fields of a wrong type are ignored', () => {
  expect(parseMetadata(null)).toBeUndefined()
  expect(parseMetadata({ name: 42 })).toBeUndefined()
  expect(parseMetadata({ name: 'Aurora', description: {}, image: 5, attributes: [null] })).toEqual({ name: 'Aurora' })
})

test('only https and ipfs links are allowed', () => {
  expect(toSafeUrl('https://example.com/a.png')).toBe('https://example.com/a.png')
  expect(toSafeUrl('http://example.com/a.png')).toBeUndefined()
  expect(toSafeUrl('javascript:alert(1)')).toBeUndefined()
  expect(toSafeUrl('data:image/svg+xml,<svg/>')).toBeUndefined()
  expect(toSafeUrl('ipfs://File/../../secret')).toBeUndefined()
})
