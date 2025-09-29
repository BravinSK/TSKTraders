import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Providers } from '@/contexts'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: 'DeliveryApp - Fast & Fresh Delivery',
  description: 'Get your favorite groceries and essentials delivered to your door in minutes. Fresh quality, fast delivery.',
  keywords: 'delivery, grocery, food, essentials, fresh, fast, online shopping',
  authors: [{ name: 'DeliveryApp Team' }],
  robots: 'index, follow',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="theme-color" content="#3b82f6" />
      </head>
      <body className="font-sans antialiased min-h-screen bg-background">
        <Providers>
          <div className="relative flex min-h-screen flex-col">
            {children}
          </div>
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{
              duration: 4000,
              style: {
                fontSize: '14px',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}