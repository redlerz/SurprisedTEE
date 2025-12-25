export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-dark-900 py-20">
      <div className="max-w-3xl mx-auto px-6">
        <h1 className="text-4xl font-black gradient-text mb-4">Privacy Policy</h1>
        <p className="text-gray-500 mb-12">Last updated: December 2024</p>

        <div className="space-y-8 text-gray-300">
          <p>SURPRISEtee is committed to protecting your privacy.</p>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">Information We Collect</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Account Information: Name, email, phone</li>
              <li>Shipping Information: Delivery address</li>
              <li>Payment Information: Processed via Stripe</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">Contact Us</h2>
            <p>Email: <a href="mailto:support@surprisetee.com" className="text-pink-500">support@surprisetee.com</a></p>
          </section>
        </div>
      </div>
    </div>
  )
}