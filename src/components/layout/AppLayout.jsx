
import { Outlet } from 'react-router-dom'

import Sidebar from './Sidebar'
import Topbar from './Topbar'
import MobileNav from './MobileNav'

import PushNotificationPrompt from '../notifications/PushNotificationPrompt'

import { useAuth } from '../../context/AuthContext'
import { useConversations } from '../../hooks/useConversations'

function AppLayout() {
  const { user } = useAuth()

  const { conversations } = useConversations(user?.id)

  const unreadMessagesCount = conversations.reduce(
    (total, conversation) => total + conversation.unreadCount,
    0
  )

  return (
    <div className="min-h-screen min-w-0 bg-background">
      <PushNotificationPrompt />

      {/* Desktop sidebar */}
      <div className="hidden md:fixed md:inset-y-0 md:left-0 md:block">
        <Sidebar unreadMessagesCount={unreadMessagesCount} />
      </div>

      {/* Main application area */}
      <div className="min-w-0 md:pl-64">
        <Topbar />

        <main className="min-h-[calc(100vh-5rem)] min-w-0 px-4 py-5 pb-28 sm:px-6 sm:py-6 md:px-8 md:py-8 md:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <MobileNav unreadMessagesCount={unreadMessagesCount} />
    </div>
  )
}

export default AppLayout
