import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Compass,
  Swords,
  Trophy,
  Gamepad2,
  MessageCircle,
  ShieldCheck,
  Users,
  Store,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";

const navigation = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Discover Players", path: "/discover", icon: Compass },
  { name: "Buy and Sell Game Accounts", path: "/marketplace", icon: Store },
  { name: "Challenges", path: "/challenges", icon: Swords },
  { name: "Messages", path: "/messages", icon: MessageCircle },
  { name: "Match Results", path: "/matches", icon: Gamepad2 },
  { name: "Leaderboard", path: "/leaderboard", icon: Trophy },
];

const ADMIN_ROLES = ["moderator", "admin", "super_admin"];

function Sidebar({ unreadMessagesCount = 0 }) {
  const { user } = useAuth();
  const [role, setRole] = useState(null);

  const messageCount = unreadMessagesCount > 99 ? "99+" : unreadMessagesCount;

  useEffect(() => {
    let active = true;

    async function loadRole() {
      if (!user) {
        setRole(null);
        return;
      }

      const { data, error } = await supabase.rpc("get_my_role");

      if (active) {
        setRole(error ? null : data || null);
      }
    }

    loadRole();

    return () => {
      active = false;
    };
  }, [user]);

  const visibleNavigation = ADMIN_ROLES.includes(role)
    ? [
        ...navigation,
        {
          name: "Admin Disputes",
          path: "/admin/disputes",
          icon: ShieldCheck,
        },
        {
          name: "Registered Users",
          path: "/admin/users",
          icon: Users,
        },
      ]
    : navigation;

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-border bg-surface px-4 py-6">
      {/* BRAND LOGO */}
      <div className="mb-10 px-2">
        <NavLink
          to="/dashboard"
          aria-label="Campus Gamers Hub Dashboard"
          className="flex w-full items-center"
        >
          <img
            src="/images/cgh-logo-full.png"
            alt="Campus Gamers Hub"
            className="h-14 w-auto max-w-full object-contain object-left"
          />
        </NavLink>
      </div>

      {/* NAVIGATION */}
      <nav className="flex-1 space-y-2 overflow-y-auto">
        {visibleNavigation.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/15 text-primary"
                    : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                }`
              }
            >
              <Icon size={19} />
              <span className="flex-1">{item.name}</span>

              {item.path === "/messages" && unreadMessagesCount > 0 && (
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">
                  {messageCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* SIDEBAR FOOTER */}
      <div className="border-t border-border pt-5">
        <p className="px-3 text-xs text-text-muted">
          Find Your Squad. Play. Compete. Connect.
        </p>
      </div>
    </aside>
  );
}

export default Sidebar;
