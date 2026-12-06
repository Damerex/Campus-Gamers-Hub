
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const NotificationContext = createContext(null)

export function NotificationProvider({ children }) {
  const { user } = useAuth()

  const [notifications, setNotifications] = useState([])
  const [loadingNotifications, setLoadingNotifications] = useState(true)

  useEffect(() => {
    if (!user?.id) {
      setNotifications([])
      setLoadingNotifications(false)
      return
    }

    let active = true

    async function fetchNotifications() {
      setLoadingNotifications(true)

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false })

      if (!active) return

      if (error) {
        console.error('Error fetching notifications:', error)
      } else {
        setNotifications(data || [])
      }

      setLoadingNotifications(false)
    }

    // Create a unique channel for this subscription.
    const channel = supabase.channel(
      `user-notifications-${user.id}-${crypto.randomUUID()}`,
    )

    // Register INSERT listener.
    channel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `recipient_id=eq.${user.id}`,
      },
      (payload) => {
        setNotifications((current) => {
          if (current.some((item) => item.id === payload.new.id)) {
            return current
          }

          return [payload.new, ...current]
        })
      },
    )

    // Register UPDATE listener.
    channel.on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'notifications',
        filter: `recipient_id=eq.${user.id}`,
      },
      (payload) => {
        setNotifications((current) =>
          current.map((item) =>
            item.id === payload.new.id ? payload.new : item,
          ),
        )
      },
    )

    // Subscribe only after registering all listeners.
    channel.subscribe((status) => {
      if (status === 'CHANNEL_ERROR') {
        console.error('Notification Realtime subscription failed.')
      }

      if (status === 'SUBSCRIBED') {
        console.log('Notification Realtime connected.')
      }
    })

    fetchNotifications()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [user?.id])

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read,
  ).length

  async function markAsRead(id) {
    if (!user) return

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('recipient_id', user.id)

    if (error) {
      console.error('Error marking notification as read:', error)
      return
    }

    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id
          ? { ...notification, is_read: true }
          : notification,
      ),
    )
  }

  async function markAllAsRead() {
    if (!user) return

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('recipient_id', user.id)
      .eq('is_read', false)

    if (error) {
      console.error('Error marking all notifications as read:', error)
      return
    }

    setNotifications((current) =>
      current.map((notification) => ({
        ...notification,
        is_read: true,
      })),
    )
  }

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loadingNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)

  if (!context) {
    throw new Error(
      'useNotifications must be used inside NotificationProvider',
    )
  }

  return context
}
