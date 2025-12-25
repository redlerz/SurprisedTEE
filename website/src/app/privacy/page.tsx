export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-dark-900 py-20">
      <div className="max-w-3xl mx-auto px-6">
        <h1 className="text-4xl font-black gradient-text mb-4">Privacy Policy</h1>
        <p className="text-gray-500 mb-12">Last updated: December 2024</p>

        <div className="space-y-8 text-gray-300">
          <p>
            SURPRISEtee is committed to protecting your privacy. 
            This Privacy Policy explains how we collect, use, and safeguard your information.
          </p>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">Information We Collect</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Account Information:</strong> Name, email address, phone number</li>
              <li><strong>Shipping Information:</strong> Delivery address</li>
              <li><strong>Payment Information:</strong> Processed securely through Stripe</li>
              <li><strong>Size Preferences:</strong> Your selected t-shirt size</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">How We Use Your Information</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Process and fulfill your subscription orders</li>
              <li>Send you order confirmations and shipping updates</li>
              <li>Provide customer support</li>
              <li>Improve our services</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">Contact Us</h2>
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