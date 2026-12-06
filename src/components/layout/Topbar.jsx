import { useLocation } from "react-router-dom";
import NotificationDropdown from "../notifications/NotificationDropdown";
import MusicSettings from "../MusicSettings";
import LogoutButton from "../auth/LogoutButton";

const pageTitles = {
  "/dashboard": "Dashboard",
  "/discover": "Discover Players",
  "/challenges": "Challenges",
  "/messages": "Messages",
  "/matches": "Match Results",
  "/leaderboard": "Leaderboard",
};

function Topbar() {
  const location = useLocation();

  const title =
    pageTitles[location.pathname] ||
    (location.pathname.startsWith("/players/")
      ? "Player Profile"
      : "Campus Gamers Hub");

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur sm:px-6 md:h-20 md:px-8">
      <h2 className="min-w-0 truncate text-base font-semibold text-text-primary sm:text-lg">
        {title}
      </h2>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <MusicSettings />
        <NotificationDropdown />

        {/* Icon only on phones, full label from small screens up */}
        <span className="sm:hidden">
          <LogoutButton compact />
        </span>

        <span className="hidden sm:inline-flex">
          <LogoutButton />
        </span>
      </div>
    </header>
  );
}

export default Topbar;
