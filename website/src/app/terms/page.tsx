export default function TermsPage() {
  return (
    <div className="min-h-screen bg-dark-900 py-20">
      <div className="max-w-3xl mx-auto px-6">
        <h1 className="text-4xl font-black gradient-text mb-4">Terms of Service</h1>
        <p className="text-gray-500 mb-12">Last updated: December 2024</p>

        <div className="space-y-8 text-gray-300">
          <p>
            Welcome to SURPRISEtee! By using our services, you agree to these Terms.
          </p>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">1. Subscription Service</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Subscriptions are billed monthly</li>
              <li>You select your size; we select unique designs for you</li>
              <li>Designs are a surprise and cannot be previewed</li>
              <li>Free shipping is included with all plans</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">2. Pricing</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Starter:</strong> 1 tee/month - $29.99/month</li>
              <li><strong>Regular:</strong> 2 tees/month - $44.99/month</li>
              <li><strong>Super:</strong> 3 tees/month - $69.99/month</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">3. Cancellation</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Cancel anytime through the app</li>
              <li>No cancellation fees</li>
              <li>Cancellation takes effect at end of billing period</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">4. Contact Us</h2>
            <p>
              Questions? Contact us at:{' '}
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