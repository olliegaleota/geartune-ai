import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'GearTune AI - Dial In Your Ride',
  description: 'AI-powered bike setup analyzer and trail guide for mountain bikers',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#080D05" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ background: '#080D05', color: '#EDE8D6', fontFamily: "'DM Sans', sans-serif", margin: 0, padding: 0 }}>
        {children}
      </body>
    </html>
  )
}
