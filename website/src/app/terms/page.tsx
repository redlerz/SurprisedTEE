import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Terms of Service - SURPRISEtee',
  description: 'Terms of Service for SURPRISEtee subscription service.',
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-dark-900 py-20">
      <div className="max-w-3xl mx-auto px-6">
        <h1 className="text-4xl font-black gradient-text mb-4">Terms of Service</h1>
        <p className="text-gray-500 mb-6">Last updated: December 2024</p>
        <p className="text-gray-300 mb-12">
          The Android app v1 sells one-off tees (a sealed surprise, or a custom print) shipped to the EU and the US.
          The monthly plans described below are the previous club. They are not what the v1 app charges.
        </p>

        <div className="space-y-8 text-gray-300">
          <p>
            Welcome to SURPRISEtee! These Terms of Service ("Terms") govern your use of our 
            mobile application and subscription services. By using our services, you agree to these Terms.
          </p>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">1. Subscription Service</h2>
            <p className="mb-4">SURPRISEtee offers a monthly t-shirt subscription service:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Subscriptions are billed monthly on your signup date</li>
              <li>You select your size; we select unique designs for you</li>
              <li>Designs are a surprise and cannot be previewed or exchanged based on preference</li>
              <li>Free shipping is included with all subscription plans</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">2. Pricing and Payment</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Starter Plan:</strong> 1 tee/month - $29.99/month</li>
              <li><strong>Regular Plan:</strong> 2 tees/month - $44.99/month</li>
              <li><strong>Super Plan:</strong> 3 tees/month - $69.99/month</li>
            </ul>
            <p className="mt-4">
              Prices are in USD and may be subject to change with notice. 
              Payment is processed securely through Stripe.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">3. Gift Cards</h2>
            <p>
              Gift cards are non-refundable and have no cash value. 
              They expire 12 months from the purchase date unless otherwise stated.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">4. Cancellation Policy</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>You may cancel your subscription at any time through the app</li>
              <li>Cancellation takes effect at the end of your current billing period</li>
              <li>No refunds for partial months or unused portions</li>
              <li>Orders already processed cannot be cancelled</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">5. Shipping and Delivery</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>We ship within the United States</li>
              <li>Delivery typically takes 5-10 business days</li>
              <li>We are not responsible for delays caused by shipping carriers</li>
              <li>You are responsible for providing accurate shipping information</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">6. Returns and Exchanges</h2>
            <p className="mb-4">Due to the surprise nature of our service:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>We do not accept returns based on design preference</li>
              <li>Size exchanges are available within 14 days of delivery (unworn, with tags)</li>
              <li>Defective items will be replaced at no cost</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">7. Contact Us</h2>
            <p>
              Questions about these Terms? Contact us at:{' '}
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
