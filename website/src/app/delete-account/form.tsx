'use client'

import { FormEvent, useState } from 'react'

const MESSAGE =
  'If an account uses this email, we delete it within 30 days. Profile → Delete account in the app is immediate.'

const DEFAULT_SUPABASE_URL = 'https://ysufoybtedggytbxpgav.supabase.co'
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzdWZveWJ0ZWRnZ3l0YnhwZ2F2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxOTcxMTYsImV4cCI6MjExMTc3MzExNn0.xVd5Wjn4zZS7-wjDJb7HOLrRiL0-lIMtPVf9fckqt8c'

export default function DeleteAccountForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY
    if (!url || !anon) {
      window.location.href = `mailto:support@surprisetee.com?subject=${encodeURIComponent('Delete my SURPRISE tee account')}&body=${encodeURIComponent(`Please delete the account for ${email}.`)}`
      return
    }
    setPending(true)
    setStatus(null)
    try {
      const response = await fetch(`${url}/functions/v1/request-account-deletion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: anon,
          Authorization: `Bearer ${anon}`,
        },
        body: JSON.stringify({ email }),
      })
      const payload = (await response.json()) as { message?: string; error?: string }
      if (!response.ok) throw new Error(payload.error || 'Could not record the request.')
      setStatus(payload.message || MESSAGE)
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Could not record the request.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="bg-dark-800 border border-gray-800 rounded-3xl p-6 space-y-4">
      <h2 className="text-2xl font-bold text-white">Request deletion by email</h2>
      <p className="text-gray-400">Use this if you cannot open the app. We do not tell you whether the email has an account.</p>
      <label className="block text-sm text-gray-400" htmlFor="email">Email on the account</label>
      <input
        id="email"
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        className="w-full rounded-xl bg-dark-900 border border-gray-700 px-4 py-3 text-white"
      />
      <button type="submit" disabled={pending} className="btn-primary disabled:opacity-60">
        {pending ? 'Sending…' : 'Request deletion'}
      </button>
      {status ? <p className="text-gray-300">{status}</p> : null}
    </form>
  )
}
