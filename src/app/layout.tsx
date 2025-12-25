import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'SURPRISEtee - Mystery Tees Delivered Monthly',
  description: 'Get unique, cool t-shirt designs delivered to your door every month. You pick the size, we pick the awesome. Subscribe now!',
<<<<<<< HEAD:website/src/app/layout.tsx
=======
  keywords: 'tshirt subscription, mystery box, monthly tees, surprise tshirts, clothing subscription',
  openGraph: {
    title: 'SURPRISEtee - Mystery Tees Delivered Monthly',
    description: 'Get unique, cool t-shirt designs delivered to your door every month.',
    url: 'https://surprisetee.com',
    siteName: 'SURPRISEtee',
    type: 'website',
  },
>>>>>>> a2151b94fb0a1f4cb25faec43602c93fc10f5c29:src/app/layout.tsx
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  )
<<<<<<< HEAD:website/src/app/layout.tsx
}
=======
}
>>>>>>> a2151b94fb0a1f4cb25faec43602c93fc10f5c29:src/app/layout.tsx
