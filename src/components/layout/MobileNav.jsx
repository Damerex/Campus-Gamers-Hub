
import { NavLink } from 'react-router-dom'
import {
  Compass,
  Swords,
  Gamepad2,
  Trophy,
  MessageCircle,
} from 'lucide-react'

const navigation = [
  { name: 'Home', path: '/dashboard', icon: null },
  { name: 'Discover', path: '/discover', icon: Compass },
  { name: 'Challenges', path: '/challenges', icon: Swords },
  { name: 'Messages', path: '/messages', icon: MessageCircle },
  { name: 'Matches', path: '/matches', icon: Gamepad2 },
  { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
]

function MobileNav({ unreadMessagesCount = 0 }) {
  const messageCount =
    unreadMessagesCount > 99 ? '99+' : unreadMessagesCount

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="flex w-full items-center justify-between px-1 py-2">
        {navigation.map((item) => {
          const Icon = item.icon
          const isMessages = item.path === '/messages'

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-1 text-[9px] font-medium transition-colors sm:text-[10px] ${
                  isActive
                    ? 'text-primary'
                    : 'text-text-secondary'
                }`
              }
            >
              <span className="relative flex h-[21px] items-center justify-center">
                {item.path === '/dashboard' ? (
                  <img
                    src="/images/cgh-icon.png"
                    alt="Campus Gamers Hub"
                    className="h-7 w-7 object-contain"
                  />
                ) : (
                  <Icon size={21} strokeWidth={2} />
                )}

                {isMessages && unreadMessagesCount > 0 && (
                  <span className="absolute -right-3 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                    {messageCount}
                  </span>
                )}
              </span>

              <span className="max-w-full truncate">
                {item.name}
              </span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

export default MobileNav
