
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

export default function AuthCallback() {
  const { user, loading } = useAuth()
  const [destination, setDestination] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true

    async function checkProfile() {
      if (loading) return

      if (!user) {
        setError(true)
        return
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('onboarding_completed')
        .eq('id', user.id)
        .single()

      if (!active) return

      if (error || !data) {
        setError(true)
        return
      }

      setDestination(
        data.onboarding_completed ? '/dashboard' : '/profile-setup',
      )
    }

    checkProfile()

    return () => {
      active = false
    }
  }, [user, loading])

  if (destination) {
    return <Navigate to={destination} replace />
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080f20] px-4">
      <div className="text-center">
        {error ? (
          <>
            <p className="text-red-400">
              We couldn't complete your sign-in.
            </p>
            <a href="/login" className="mt-4 inline-block text-violet-400">
              Return to login
            </a>
          </>
        ) : (
          <p className="text-slate-400">
            Completing your sign-in...
          </p>
        )}
      </div>
    </div>
  )
}
