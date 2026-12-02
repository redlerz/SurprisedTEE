import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy - SURPRISEtee',
  description: 'Privacy Policy for SURPRISEtee subscription service.',
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-dark-900 py-20">
      <div className="max-w-3xl mx-auto px-6">
        <h1 className="text-4xl font-black gradient-text mb-4">Privacy Policy</h1>
        <p className="text-gray-500 mb-6">Last updated: December 2026</p>
        <p className="mb-12">
          App v1 stores a style profile, shipping details, and optional artwork for one-off tees.
          Account deletion is described below and at the{' '}
          <a href="/delete-account" className="text-pink-500 hover:underline">delete account</a> page.
        </p>

        <div className="space-y-8 text-gray-300">
          <p>
            SURPRISEtee ("we", "our", or "us") is committed to protecting your privacy. 
            This Privacy Policy explains how we collect, use, and safeguard your information 
            when you use our mobile application and services.
          </p>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">Information We Collect</h2>
            <p className="mb-4">We collect information you provide directly to us:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Account Information:</strong> Name, email address, phone number</li>
              <li><strong>Shipping Information:</strong> Delivery address, city, state, zip code</li>
              <li><strong>Payment Information:</strong> Processed securely through Stripe (we do not store card details)</li>
              <li><strong>Size Preferences:</strong> Your selected t-shirt size</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">How We Use Your Information</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Process and fulfill your subscription orders</li>
              <li>Send you order confirmations and shipping updates</li>
              <li>Provide customer support</li>
              <li>Improve our services and user experience</li>
              <li>Send promotional communications (with your consent)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">Information Sharing</h2>
            <p className="mb-4">We do not sell your personal information. We may share your information with:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Payment Processors:</strong> Stripe for secure payment processing</li>
              <li><strong>Shipping Partners:</strong> To deliver your orders</li>
              <li><strong>Service Providers:</strong> Who assist in our operations</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">Data Security</h2>
            <p>
              We implement appropriate security measures to protect your personal information. 
              All payment transactions are encrypted using SSL technology and processed through 
              Stripe's secure platform.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">Your Rights</h2>
            <p className="mb-4">You have the right to:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Access your personal information</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>
                Delete the app account immediately from Profile → Delete account, or request it at{' '}
                <a href="/delete-account" className="text-pink-500 hover:underline">the account deletion page</a>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">Contact Us</h2>
            <p>
              If you have questions about this Privacy Policy, please contact us at:{' '}
              <a href="mailto:support@surprisetee.com" className="text-pink-500 hover:underline">
                support@surprisetee.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
