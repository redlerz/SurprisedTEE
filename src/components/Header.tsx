'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-dark-900/95 backdrop-blur-sm border-b border-gray-800">
      <nav className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full border-2 border-pink-500 flex items-center justify-center">
              <span className="text-pink-500 text-lg">👕</span>
            </div>
            <span className="text-xl font-black">
              <span className="text-white">SURPRISE</span>
              <span className="text-pink-500">tee</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            <Link href="/#how-it-works" className="text-gray-400 hover:text-white transition">
              How It Works
            </Link>
            <Link href="/#pricing" className="text-gray-400 hover:text-white transition">
              Pricing
            </Link>
            <Link href="/#faq" className="text-gray-400 hover:text-white transition">
              FAQ
            </Link>
            <a 
              href="https://play.google.com/store" 
              target="_blank"
              className="btn-primary text-sm py-3 px-6"
            >
              Get the App
            </a>
          </div>

          {/* Mobile menu button */}
          <button 
            className="md:hidden text-white"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 space-y-4">
            <Link 
              href="/#how-it-works" 
              className="block text-gray-400 hover:text-white transition"
              onClick={() => setMobileMenuOpen(false)}
            >
              How It Works
            </Link>
            <Link 
              href="/#pricing" 
              className="block text-gray-400 hover:text-white transition"
              onClick={() => setMobileMenuOpen(false)}
            >
              Pricing
            </Link>
            <Link 
              href="/#faq" 
              className="block text-gray-400 hover:text-white transition"
              onClick={() => setMobileMenuOpen(false)}
            >
              FAQ
            </Link>
            <a 
              href="https://play.google.com/store" 
              target="_blank"
              className="btn-primary inline-block text-sm py-3 px-6"
            >
              Get the App
            </a>
          </div>
        )}
      </nav>
    </header>
  )
}
