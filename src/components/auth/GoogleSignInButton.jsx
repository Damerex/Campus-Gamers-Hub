
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'

export default function GoogleSignInButton({
  label = 'Continue with Google',
}) {
  const { signInWithGoogle } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleGoogleSignIn() {
    setError('')
    setLoading(true)

    try {
      const { error } = await signInWithGoogle()

      if (error) {
        setError(error.message || 'Google sign-in failed.')
        setLoading(false)
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.')
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loading}
        className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#253451] bg-[#080f20] py-3 font-medium text-white transition hover:border-slate-500 disabled:opacity-60"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 48 48"
          width="21"
          height="21"
          aria-hidden="true"
        >
          <path
            fill="#4285F4"
            d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.6-4 6l6.5 5c3.8-3.5 6.1-8.6 6.1-14.7z"
          />
          <path
            fill="#34A853"
            d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.5-5c-1.8 1.2-4.1 1.9-7 1.9-5.3 0-9.8-3.6-11.4-8.4l-6.7 5.2C9.3 39.5 16.1 44 24 44z"
          />
          <path
            fill="#FBBC05"
            d="M12.6 27.7c-.4-1.2-.7-2.4-.7-3.7s.2-2.5.7-3.7l-6.7-5.2C4.6 18 3.8 20.9 3.8 24s.8 6 2.1 8.9l6.7-5.2z"
          />
          <path
            fill="#EA4335"
            d="M24 9.5c3 0 5.7 1 7.8 3l5.8-5.8C34.1 3.5 29.5 1.5 24 1.5 16.1 1.5 9.3 6 5.9 12.1l6.7 5.2C14.2 14.5 18.7 9.5 24 9.5z"
          />
        </svg>

        {loading ? 'Connecting to Google...' : label}
      </button>

      {error && (
        <p className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
