import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import GoogleSignInButton from "../components/auth/GoogleSignInButton";
import AuthShell, { AuthField } from "../components/auth/AuthShell";

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const message = location.state?.message;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { error } = await signIn({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Your next match is waiting."
    >
      <GoogleSignInButton />

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] font-medium tracking-[0.18em] text-slate-500">
          OR CONTINUE WITH EMAIL
        </span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField
          id="email"
          label="Email address"
          type="email"
          icon={Mail}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          placeholder="you@campus.edu.ng"
          required
        />

        <AuthField
          id="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          icon={Lock}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
          action={
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-violet-400 transition hover:text-violet-300"
            >
              Forgot password?
            </Link>
          }
          endSlot={
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="text-slate-500 transition hover:text-white"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />

        {message && (
          <p className="flex items-start gap-2.5 rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3.5 text-sm text-emerald-300">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            {message}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-400/20 bg-red-500/10 p-3.5 text-sm text-red-300"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-900/40 transition hover:-translate-y-0.5 hover:shadow-violet-700/40 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
        >
          {loading ? "Signing in..." : "Sign in"}
          {!loading && (
            <ArrowRight
              size={17}
              className="transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          )}
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-slate-400">
        New to the platform?{" "}
        <Link
          to="/register"
          className="font-semibold text-violet-400 transition hover:text-violet-300"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}