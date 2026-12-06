
import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

export default function ProtectedRoute() {
  const { user, loading: authLoading } = useAuth()
  const location = useLocation()

  const [onboardingComplete, setOnboardingComplete] = useState(false)
  const [profileComplete, setProfileComplete] = useState(false)
  const [checkingProfile, setCheckingProfile] = useState(true)
  const [checkedLocationKey, setCheckedLocationKey] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true

    async function checkProfile() {
      if (authLoading) return

      if (!user) {
        setCheckingProfile(false)
        setCheckedLocationKey(location.key)
        return
      }

      setCheckingProfile(true)
      setError(false)

      const { data, error: profileError } = await supabase
        .from('profiles')
        .select(`
          onboarding_completed,
          display_name,
          username,
          institution_id,
          department,
          academic_level,
          avatar_url,
          player_games (
            game_id,
            skill_level
          )
        `)
        .eq('id', user.id)
        .single()

      if (!active) return

      if (profileError || !data) {
        setError(true)
        setCheckingProfile(false)
        setCheckedLocationKey(location.key)
        return
      }

      const games = data.player_games || []
      const hasGames = games.length > 0

      const allGamesHaveSkillLevels =
        hasGames &&
        games.every(
          (game) =>
            typeof game.skill_level === 'string' &&
            game.skill_level.trim() !== ''
        )

      const isComplete =
        Boolean(data.display_name?.trim()) &&
        Boolean(data.username?.trim()) &&
        Boolean(data.institution_id) &&
        Boolean(data.department?.trim()) &&
        Boolean(data.academic_level?.trim()) &&
        Boolean(data.avatar_url?.trim()) &&
        hasGames &&
        allGamesHaveSkillLevels

      setOnboardingComplete(Boolean(data.onboarding_completed))
      setProfileComplete(isComplete)
      setCheckingProfile(false)
      setCheckedLocationKey(location.key)
    }

    checkProfile()

    return () => {
      active = false
    }
  }, [user, authLoading, location.key])

  if (
    authLoading ||
    checkingProfile ||
    checkedLocationKey !== location.key
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080f20]">
        <p className="text-slate-400">Checking your account...</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080f20] px-4">
        <p className="text-center text-red-400">
          Unable to load your profile. Please refresh the page.
        </p>
      </div>
    )
  }

  const isProfileSetup = location.pathname === '/profile-setup'
  const isEditProfile = location.pathname === '/edit-profile'

  if (!onboardingComplete && !isProfileSetup) {
    return <Navigate to="/profile-setup" replace />
  }

  if (onboardingComplete && !profileComplete && !isEditProfile) {
    return <Navigate to="/edit-profile" replace />
  }

  if (onboardingComplete && profileComplete && isProfileSetup) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
