import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'SURPRISEtee - Mystery Tees Delivered Monthly',
  description: 'Get unique, cool t-shirt designs delivered to your door every month. You pick the size, we pick the awesome. Subscribe now!',
  keywords: 'tshirt subscription, mystery box, monthly tees, surprise tshirts, clothing subscription',
  openGraph: {
    title: 'SURPRISEtee - Mystery Tees Delivered Monthly',
    description: 'Get unique, cool t-shirt designs delivered to your door every month.',
    url: 'https://surprisetee.com',
    siteName: 'SURPRISEtee',
    type: 'website',
  },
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
}
