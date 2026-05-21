import type { Metadata, Viewport } from 'next'
import './globals.css'
import { SwRegister } from '@/components/shared/SwRegister'

export const metadata: Metadata = {
  title: 'Nexus',
  description: 'Nexus — komunikator głosowy i tekstowy',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Nexus',
  },
  icons: {
    apple: '/icons/icon-192.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="theme-color" content="#0f0008" />
      </head>
      <body>
        <SwRegister />
        {children}
      </body>
    </html>
  )
}
