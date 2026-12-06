import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import { ChallengeProvider } from "./context/ChallengeContext";
import { MatchProvider } from "./context/MatchContext";
import { MusicProvider } from "./context/MusicContext";

import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";

import LandingPage from "./pages/LandingPage";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const DiscoverPlayers = lazy(() => import("./pages/DiscoverPlayers"));
const PlayerProfile = lazy(() => import("./pages/PlayerProfile"));
const Challenges = lazy(() => import("./pages/Challenges"));
const MatchResults = lazy(() => import("./pages/MatchResults"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const Register = lazy(() => import("./pages/Register"));
const Login = lazy(() => import("./pages/Login"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const ProfileSetup = lazy(() => import("./pages/ProfileSetup"));
const EditProfile = lazy(() => import("./pages/EditProfile"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const Messages = lazy(() => import("./pages/Messages"));
const AdminDisputes = lazy(() => import("./pages/AdminDisputes"));
const AdminUsers = lazy(() => import("./pages/AdminUsers"));
const NotFound = lazy(() => import("./pages/NotFound"));
const GameAccountMarketplace = lazy(() =>
  import("./pages/GameAccountMarketplace"),
);
const GameAccountListingDetails = lazy(() =>
  import("./pages/GameAccountListingDetails"),
);
const MyGameAccountListings = lazy(() =>
  import("./pages/MyGameAccountListings"),
);

function PageLoader() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="flex min-h-[60vh] items-center justify-center"
    >
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-violet-500/25 border-t-violet-400" />
    </div>
  );
}

function App() {
  return (
    <MusicProvider>
      <MatchProvider>
        <ChallengeProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />

              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/auth/callback" element={<AuthCallback />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/profile-setup" element={<ProfileSetup />} />
                <Route path="/edit-profile" element={<EditProfile />} />

                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/discover" element={<DiscoverPlayers />} />
                  <Route path="/players/:id" element={<PlayerProfile />} />
                  <Route path="/challenges" element={<Challenges />} />
                  <Route path="/messages" element={<Messages />} />
                  <Route path="/matches" element={<MatchResults />} />
                  <Route path="/leaderboard" element={<Leaderboard />} />
                  <Route path="/admin/disputes" element={<AdminDisputes />} />
                  <Route path="/admin/users" element={<AdminUsers />} />
                  <Route
                    path="/marketplace"
                    element={<GameAccountMarketplace />}
                  />
                  <Route
                    path="/marketplace/listing/:id"
                    element={<GameAccountListingDetails />}
                  />
                  <Route
                    path="/marketplace/my-listings"
                    element={<MyGameAccountListings />}
                  />
                </Route>
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ChallengeProvider>
      </MatchProvider>
    </MusicProvider>
  );
}

export default App;