
import { createContext, useContext, useEffect, useState } from 'react'
import initialChallenges from '../data/challenges'
import { useNotifications } from './NotificationContext'

const ChallengeContext = createContext(null)

export function ChallengeProvider({ children }) {
  const [challenges, setChallenges] = useState(() => {
  try {
    const saved = localStorage.getItem('campus-gamers-challenges')

    return saved ? JSON.parse(saved) : initialChallenges
  } catch {
    return initialChallenges
  }
})

useEffect(() => {
  localStorage.setItem(
    'campus-gamers-challenges',
    JSON.stringify(challenges),
  )
}, [challenges])
  const { addNotification } = useNotifications()

  // Create a new challenge
  const sendChallenge = ({ opponent, username, game }) => {
    const duplicateChallenge = challenges.some(
      (challenge) =>
        challenge.opponent === opponent &&
        challenge.game === game &&
        challenge.type === 'outgoing' &&
        challenge.status === 'pending',
    )

    if (duplicateChallenge) {
      return {
        success: false,
        message: 'You already have a pending challenge for this game.',
      }
    }

    const newChallenge = {
      id: Date.now(),
      opponent,
      username,
      game,
      type: 'outgoing',
      status: 'pending',
      date: new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    }

    setChallenges((currentChallenges) => [
      newChallenge,
      ...currentChallenges,
    ])

    addNotification({
      title: 'Challenge sent',
      message: `Your ${game} challenge to ${opponent} has been sent.`,
      type: 'challenge',
      link: '/challenges',
    })

    return {
      success: true,
      message: 'Challenge sent successfully.',
    }
  }

  // Accept or decline an incoming challenge
  const respondToChallenge = (id, newStatus) => {
    const challenge = challenges.find(
      (item) =>
        item.id === id &&
        item.type === 'incoming' &&
        item.status === 'pending',
    )

    if (!challenge) return

    if (!['accepted', 'declined'].includes(newStatus)) {
      return
    }

    setChallenges((currentChallenges) =>
      currentChallenges.map((item) =>
        item.id === id
          ? { ...item, status: newStatus }
          : item,
      ),
    )
  }

  // Cancel an outgoing challenge
  const cancelChallenge = (id) => {
    setChallenges((currentChallenges) =>
      currentChallenges.map((challenge) =>
        challenge.id === id &&
        challenge.type === 'outgoing' &&
        challenge.status === 'pending'
          ? { ...challenge, status: 'cancelled' }
          : challenge,
      ),
    )
  }

  return (
    <ChallengeContext.Provider
      value={{
        challenges,
        sendChallenge,
        respondToChallenge,
        cancelChallenge,
      }}
    >
      {children}
    </ChallengeContext.Provider>
  )
}

export function useChallenges() {
  const context = useContext(ChallengeContext)

  if (!context) {
    throw new Error(
      'useChallenges must be used inside ChallengeProvider',
    )
  }

  return context
}
