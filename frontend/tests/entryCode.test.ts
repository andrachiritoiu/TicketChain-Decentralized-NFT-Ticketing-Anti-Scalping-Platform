import { expect, test } from 'vitest'
import encodeQR from 'qr'
import decodeQR from 'qr/decode.js'
import { decodeEntryCode, encodeEntryCode } from '../src/utils/entryCode'
import { WALLET } from './fakeMetaMask'

const CODE = {
  request: { ticketId: 1n, eventId: 3n, nonce: 0n, deadline: 1_800_000_000n, validator: WALLET },
  signature: `0x${'ab'.repeat(65)}`,
}

// Changes the correct code before it is read
function readChanged(change: (code: any) => void) {
  const code = JSON.parse(encodeEntryCode(CODE))
  change(code)
  return decodeEntryCode(JSON.stringify(code))
}

test('a code is the same after encoding and decoding', () => {
  expect(decodeEntryCode(encodeEntryCode(CODE))).toEqual(CODE)
})

test('the numbers are sent as text, so a very large ID is not changed', () => {
  const ticketId = 2n ** 256n - 1n
  const text = encodeEntryCode({ ...CODE, request: { ...CODE.request, ticketId } })

  expect(JSON.parse(text).request.ticketId).toBe(ticketId.toString())
  expect(decodeEntryCode(text)?.request.ticketId).toBe(ticketId)
})

test('the drawn QR can be read back', () => {
  const text = encodeEntryCode(CODE)
  const rows = encodeQR(text, 'raw', { border: 4, scale: 4 })
  const size = rows.length
  const pixels = rows.flat().flatMap((isDark) => (isDark ? [0, 0, 0, 255] : [255, 255, 255, 255]))

  expect(decodeQR({ width: size, height: size, data: new Uint8Array(pixels) })).toBe(text)
})

test('a text that is not a TicketChain code is refused', () => {
  expect(decodeEntryCode('')).toBeUndefined()
  expect(decodeEntryCode('https://example.com')).toBeUndefined()
  expect(decodeEntryCode('null')).toBeUndefined()
  expect(decodeEntryCode('{"v":1}')).toBeUndefined()
})

test('a text that is too long is refused', () => {
  expect(decodeEntryCode(encodeEntryCode(CODE) + ' '.repeat(1000))).toBeUndefined()
})

test('every field of the code is checked', () => {
  expect(readChanged(() => {})).toBeDefined()
  expect(readChanged((code) => (code.v = 2))).toBeUndefined()
  expect(readChanged((code) => (code.request.ticketId = 1))).toBeUndefined()
  expect(readChanged((code) => (code.request.eventId = '-1'))).toBeUndefined()
  expect(readChanged((code) => (code.request.nonce = '1.5'))).toBeUndefined()
  expect(readChanged((code) => (code.request.deadline = (2n ** 256n).toString()))).toBeUndefined()
  expect(readChanged((code) => (code.request.validator = '0x123'))).toBeUndefined()
  expect(readChanged((code) => (code.signature = '0x12'))).toBeUndefined()
})
