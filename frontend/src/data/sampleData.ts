import auroraPhoto from '../assets/photos/aurora-test-festival.jpg'
import harbourPhoto from '../assets/photos/harbour-lights.jpg'
import jazzCellarPhoto from '../assets/photos/jazz-cellar-session.jpg'
import paperMoonPhoto from '../assets/photos/paper-moon-theatre.jpg'
import winterJazzPhoto from '../assets/photos/winter-jazz-night.jpg'
import type { Ticket, Wallet } from '../types'

// All events, people and prices here are made up
// The dates are relative to today, so every ticket state is always visible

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

export const sampleWallet: Wallet = {
  address: '0x71C4a90E5b2D7f1836Cc04eB92A5d8F60b3E9A3e',
  balance: '1.24 ETH',
  network: 'Sepolia',
}

export const sampleTickets: Ticket[] = [
  {
    id: 1,
    owner: sampleWallet.address,
    eventId: 1,
    eventName: 'Aurora Test Festival',
    category: 'General Admission',
    venue: 'Riverside Park, Bucharest',
    photo: auroraPhoto,
    color: 'blue',
    startsAt: hoursFromNow(-3),
    endsAt: hoursFromNow(5),
    originalPrice: '0.05 ETH',
    nonce: 0,
    refunded: false,
    history: [{ date: daysFromToday(-28, 12), text: 'Bought from the organizer for 0.05 ETH' }],
  },
  {
    id: 7,
    owner: sampleWallet.address,
    eventId: 3,
    eventName: 'Harbour Lights',
    category: 'VIP',
    venue: 'Old Port Hall, Constanța',
    photo: harbourPhoto,
    color: 'lilac',
    startsAt: daysFromToday(45, 19, 30),
    endsAt: daysFromToday(45, 23, 30),
    originalPrice: '0.12 ETH',
    nonce: 1,
    refunded: false,
    history: [
      { date: daysFromToday(-46, 12), text: 'Bought by the first owner for 0.12 ETH' },
      { date: daysFromToday(-21, 12), text: 'You bought it on the marketplace' },
    ],
  },
  {
    id: 41,
    owner: sampleWallet.address,
    eventId: 9,
    eventName: 'Jazz Cellar Session',
    category: 'Table seat',
    venue: 'Cellar Club, Iași',
    photo: jazzCellarPhoto,
    color: 'peach',
    startsAt: daysFromToday(52, 20),
    endsAt: daysFromToday(52, 23),
    originalPrice: '0.07 ETH',
    nonce: 0,
    listingPrice: '0.075 ETH',
    refunded: false,
    history: [
      { date: daysFromToday(-12, 12), text: 'Bought from the organizer for 0.07 ETH' },
      { date: daysFromToday(-2, 12), text: 'You listed it for 0.075 ETH' },
    ],
  },
  {
    id: 12,
    owner: sampleWallet.address,
    eventId: 2,
    eventName: 'Paper Moon Theatre',
    category: 'Balcony',
    venue: 'Small Stage, Cluj-Napoca',
    photo: paperMoonPhoto,
    color: 'green',
    startsAt: daysFromToday(-25, 19),
    endsAt: daysFromToday(-25, 21, 30),
    originalPrice: '0.03 ETH',
    nonce: 1,
    checkedInAt: daysFromToday(-25, 19, 10),
    refunded: false,
    history: [
      { date: daysFromToday(-40, 12), text: 'Bought from the organizer for 0.03 ETH' },
      { date: daysFromToday(-25, 19, 10), text: 'Checked in at the entrance' },
    ],
  },
  {
    id: 15,
    owner: sampleWallet.address,
    eventId: 4,
    eventName: 'Winter Jazz Night',
    category: 'General Admission',
    venue: 'Cellar Club, Iași',
    photo: winterJazzPhoto,
    color: 'yellow',
    startsAt: daysFromToday(-12, 20),
    endsAt: daysFromToday(-12, 23),
    originalPrice: '0.04 ETH',
    nonce: 1,
    refunded: true,
    history: [
      { date: daysFromToday(-29, 12), text: 'Bought from the organizer for 0.04 ETH' },
      { date: daysFromToday(-14, 12), text: 'Event cancelled, 0.04 ETH refunded' },
    ],
  },
]
