'use client'

import { useState } from 'react'

const faqs = [
  {
    question: 'What kind of designs will I receive?',
    answer: 'Each tee features unique, cool designs - from pop culture references to artistic prints. We curate designs that are trendy, fun, and definitely not boring. Every month is a surprise!',
  },
  {
    question: 'Can I choose the design I receive?',
    answer: "Nope! That's the whole point. The surprise is what makes it exciting. However, you can trust that we only send high-quality, awesome designs that our community loves.",
  },
  {
    question: 'What sizes are available?',
    answer: 'We offer sizes from XS to 3XL. You select your size when you subscribe, and we make sure every tee fits perfectly.',
  },
  {
    question: 'How does shipping work?',
    answer: 'Shipping is always FREE within the United States. Your mystery tee typically arrives within 5-10 business days after we ship it.',
  },
  {
    question: 'Can I cancel my subscription?',
    answer: 'Absolutely! You can cancel anytime through the app. No questions asked, no cancellation fees. Your subscription will remain active until the end of your current billing period.',
  },
  {
    question: 'What if I receive the wrong size?',
    answer: 'We offer size exchanges within 14 days of delivery for unworn items with tags attached. Just reach out to our support team and we\'ll make it right.',
  },
  {
    question: 'Do you offer gift cards?',
    answer: 'Yes! Gift cards are available for 3, 6, and 12 months. The recipient gets a code to redeem in the app, and they choose their own size.',
  },
]

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <section id="faq" className="py-24 bg-dark-800">
      <div className="max-w-3xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4">
            Got <span className="gradient-text">Questions?</span>
          </h2>
          <p className="text-gray-400 text-lg">
            We've got answers.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div 
              key={index} 
              className="bg-dark-900 rounded-2xl border border-gray-800 overflow-hidden"
            >
              <button
                className="w-full px-6 py-5 text-left flex items-center justify-between gap-4"
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
              >
                <span className="text-white font-semibold">{faq.question}</span>
                <svg 
                  className={`w-5 h-5 text-pink-500 transition-transform ${openIndex === index ? 'rotate-180' : ''}`}
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {openIndex === index && (
                <div className="px-6 pb-5 text-gray-400">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
