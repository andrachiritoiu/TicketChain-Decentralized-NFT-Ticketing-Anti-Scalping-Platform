import { Navigate, type RouteObject } from 'react-router'
import { Layout } from './components/Layout'
import { EntryQrPage } from './pages/EntryQrPage'
import { EventsPage } from './pages/EventsPage'
import { MarketplacePage } from './pages/MarketplacePage'
import { ScannerPage } from './pages/ScannerPage'
import { TicketDetailsPage } from './pages/TicketDetailsPage'
import { TicketsPage } from './pages/TicketsPage'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/events', element: <EventsPage /> },
      { path: '/tickets', element: <TicketsPage /> },
      { path: '/tickets/:ticketId', element: <TicketDetailsPage /> },
      { path: '/tickets/:ticketId/entry', element: <EntryQrPage /> },
      { path: '/marketplace', element: <MarketplacePage /> },
      { path: '/scanner', element: <ScannerPage /> },
      // Every other address opens My tickets
      { path: '*', element: <Navigate to="/tickets" replace /> },
    ],
  },
]
