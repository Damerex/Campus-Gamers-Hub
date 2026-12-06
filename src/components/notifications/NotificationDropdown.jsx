
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Swords,
  Trophy,
  CheckCircle2,
  Clock,
  Circle,
  Check,
  XCircle,
  MessageCircle,
} from 'lucide-react'

import { useNotifications } from '../../context/NotificationContext'

function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false)
  const navigate = useNavigate()

  const {
    notifications,
    unreadCount,
    loadingNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications()

  const getIcon = (type) => {
    const icons = {
      challenge_received: Swords,
      challenge_accepted: CheckCircle2,
      challenge_declined: XCircle,
      challenge_expired: Clock,
      result_submitted: Trophy,
      result_confirmed: CheckCircle2,
      result_disputed: XCircle,
      new_message: MessageCircle,
      challenge: Swords,
      accepted: CheckCircle2,
      match: Trophy,
      default: Bell,
    }

    return icons[type] || icons.default
  }

  const getNotificationLink = (notification) => {
    if (notification.type === 'new_message') {
      return notification.related_conversation_id
        ? `/messages?conversation=${notification.related_conversation_id}`
        : '/messages'
    }

    if (notification.related_challenge_id) {
      return '/challenges'
    }

    if (notification.related_match_id) {
      return '/match-results'
    }

    return null
  }

  async function handleNotificationClick(notification) {
    if (!notification.is_read) {
      await markAsRead(notification.id)
    }

    setIsOpen(false)

    const link = getNotificationLink(notification)

    if (link) {
      navigate(link)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Open notifications"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className="relative rounded-xl border border-border p-2.5 text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
      >
        <Bell size={20} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-14 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-4">
            <div>
              <h3 className="font-semibold text-text-primary">
                Notifications
              </h3>

              <p className="mt-1 text-xs text-text-secondary">
                {unreadCount} unread notifications
              </p>
            </div>

            <button
              type="button"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              className="flex items-center gap-1 text-xs font-medium text-primary transition-opacity hover:opacity-80 disabled:opacity-40"
            >
              <Check size={14} />
              Mark all read
            </button>
          </div>

          <div className="max-h-[380px] overflow-y-auto">
            {loadingNotifications ? (
              <p className="px-4 py-10 text-center text-sm text-text-secondary">
                Loading notifications...
              </p>
            ) : notifications.length > 0 ? (
              notifications.map((notification) => {
                const Icon = getIcon(notification.type)

                return (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => handleNotificationClick(notification)}
                    className={`flex w-full gap-3 border-b border-border px-4 py-4 text-left transition-colors hover:bg-surface-elevated ${
                      !notification.is_read ? 'bg-primary/5' : ''
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-text-primary">
                          {notification.title}
                        </h4>

                        {!notification.is_read && (
                          <Circle
                            size={8}
                            fill="currentColor"
                            className="mt-1 shrink-0 text-primary"
                          />
                        )}
                      </div>

                      <p className="mt-1 text-xs leading-5 text-text-secondary">
                        {notification.message}
                      </p>

                      <p className="mt-2 flex items-center gap-1 text-[11px] text-text-muted">
                        <Clock size={12} />
                        {new Date(notification.created_at).toLocaleString()}
                      </p>
                    </div>
                  </button>
                )
              })
            ) : (
              <div className="px-4 py-10 text-center">
                <Bell size={28} className="mx-auto text-text-muted" />

                <p className="mt-3 text-sm font-medium text-text-primary">
                  You're all caught up
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  New notifications will appear here.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default NotificationDropdown
