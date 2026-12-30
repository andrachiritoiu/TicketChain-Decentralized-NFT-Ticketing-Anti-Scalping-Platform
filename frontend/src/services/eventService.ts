import { createUnknownEvent, sampleEvents } from '../data/sampleEvents'
import type { EventDetails } from '../types'
import { getEventManager } from './contracts'

// Everything that depends on EventManager is in this file

// TODO: read the name, the dates and the venue from EventManager when it is ready
export async function getEventDetails(eventId: bigint): Promise<EventDetails> {
  return sampleEvents[eventId.toString()] ?? createUnknownEvent(eventId)
}

// This function already exists in IEventManager
export async function isEventActive(eventId: bigint): Promise<boolean> {
  return getEventManager().isEventActive(eventId)
}
