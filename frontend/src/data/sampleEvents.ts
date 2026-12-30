import auroraPhoto from '../assets/photos/aurora-test-festival.jpg'
import harbourPhoto from '../assets/photos/harbour-lights.jpg'
import jazzCellarPhoto from '../assets/photos/jazz-cellar-session.jpg'
import paperMoonPhoto from '../assets/photos/paper-moon-theatre.jpg'
import winterJazzPhoto from '../assets/photos/winter-jazz-night.jpg'
import type { EventDetails } from '../types'

// All events here are made up
// The dates are relative to today, so the app always has past and future events

function daysFromToday(days: number, hours: number, minutes = 0): Date {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hours, minutes, 0, 0)
  return date
}

function hoursFromNow(hours: number): Date {
  const date = new Date()
  date.setHours(date.getHours() + hours, 0, 0, 0)
  return date
}

// The key is the event ID
export const sampleEvents: Record<string, EventDetails> = {
  1: {
    name: 'Aurora Test Festival',
    venue: 'Riverside Park, Bucharest',
    photo: auroraPhoto,
    color: 'blue',
    startsAt: hoursFromNow(-3),
    endsAt: hoursFromNow(5),
  },
  2: {
    name: 'Paper Moon Theatre',
    venue: 'Small Stage, Cluj-Napoca',
    photo: paperMoonPhoto,
    color: 'green',
    startsAt: daysFromToday(-25, 19),
    endsAt: daysFromToday(-25, 21, 30),
  },
  3: {
    name: 'Harbour Lights',
    venue: 'Old Port Hall, Constanța',
    photo: harbourPhoto,
    color: 'lilac',
    startsAt: daysFromToday(45, 19, 30),
    endsAt: daysFromToday(45, 23, 30),
  },
  4: {
    name: 'Winter Jazz Night',
    venue: 'Cellar Club, Iași',
    photo: winterJazzPhoto,
    color: 'yellow',
    startsAt: daysFromToday(-12, 20),
    endsAt: daysFromToday(-12, 23),
  },
  5: {
    name: 'Jazz Cellar Session',
    venue: 'Cellar Club, Iași',
    photo: jazzCellarPhoto,
    color: 'peach',
    startsAt: daysFromToday(52, 20),
    endsAt: daysFromToday(52, 23),
  },
}

// Used for an event ID that is not in the list above
export function createUnknownEvent(eventId: bigint): EventDetails {
  return {
    name: `Event #${eventId}`,
    venue: 'Not known yet',
    color: 'blue',
    startsAt: daysFromToday(30, 19),
    endsAt: daysFromToday(30, 22),
  }
}
