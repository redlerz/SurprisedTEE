import type { Metadata } from 'next'
import DeleteAccountForm from './form'

export const metadata: Metadata = {
  title: 'Delete your account - SURPRISE tee',
  description: 'Delete the SURPRISE tee account for com.surprisetee.app, from GiftLab.',
}

export default function DeleteAccountPage() {
  return (
    <div className="min-h-screen bg-dark-900 py-20">
      <div className="max-w-3xl mx-auto px-6">
        <h1 className="text-4xl font-black gradient-text mb-4">Delete your SURPRISE tee account</h1>
        <p className="text-gray-500 mb-8">
          App: SURPRISE tee. Package: com.surprisetee.app. Developer: GiftLab.
        </p>
        <div className="space-y-8 text-gray-300">
          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">Delete it in the app</h2>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>Open SURPRISE tee and sign in with the same email or Google account.</li>
              <li>Go to Profile.</li>
              <li>Choose Delete account and type DELETE.</li>
            </ol>
            <p className="mt-4">This happens immediately.</p>
          </section>
          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">What is deleted</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Your sign-in (email and Google).</li>
              <li>Your style profile.</li>
              <li>Artwork you uploaded.</li>
              <li>The name, address, email, and gift message stored on past orders.</li>
            </ul>
          </section>
          <section>
            <h2 className="text-2xl font-bold text-pink-500 mb-4">What is kept</h2>
            <p>
              Order totals, country, size, and status stay so we can finish a tee already in production
              and keep tax records. Card details stay with Stripe, not with us. A request from this page
              is completed within 30 days. The in-app button does not wait.
            </p>
          </section>
          <DeleteAccountForm />
        </div>
      </div>
    </div>
  )
}
