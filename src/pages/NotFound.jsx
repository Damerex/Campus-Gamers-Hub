import { Link } from "react-router-dom";
import { ArrowLeft, Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <main className="site-atmosphere relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-10 h-96 w-96 rounded-full bg-cyan-500/15 blur-[120px]"
      />

      <div className="relative w-full max-w-xl text-center">
        <p
          aria-hidden="true"
          className="select-none bg-gradient-to-r from-violet-400 via-indigo-300 to-cyan-300 bg-clip-text text-[120px] font-black leading-none tracking-tighter text-transparent sm:text-[160px]"
        >
          404
        </p>

        <h1 className="mt-4 text-2xl font-black tracking-tight text-white sm:text-3xl">
          This match was never played.
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-400">
          The page you are looking for does not exist, or it may have moved.
          Head back to the community and find your next opponent.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110"
          >
            <Home size={16} aria-hidden="true" />
            Back to home
          </Link>

          <Link
            to="/discover"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08]"
          >
            <Compass size={16} aria-hidden="true" />
            Discover players
          </Link>
        </div>

        <button
          type="button"
          onClick={() => window.history.back()}
          className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-300"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          Go back
        </button>
      </div>
    </main>
  );
}