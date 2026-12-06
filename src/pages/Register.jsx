import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import GoogleSignInButton from "../components/auth/GoogleSignInButton";
import AuthShell, { AuthField } from "../components/auth/AuthShell";

const strengthLabels = ["Too short", "Weak", "Fair", "Good", "Strong"];
const strengthBars = [
  "bg-red-500",
  "bg-amber-400",
  "bg-cyan-400",
  "bg-emerald-400",
];

// Returns 0 to 4: length, longer length, mixed case, and numbers plus symbols.
function getPasswordScore(password) {
  let score = 0;

  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;

  return score;
}

function generateUsername(displayName) {
  const base =
    displayName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 15) || "player";

  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);

  return `${base}_${suffix}`;
}

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    displayName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const passwordScore = getPasswordScore(form.password);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.displayName.trim()) {
      setError("Please enter your display name.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const username = generateUsername(form.displayName);

      const { data, error } = await signUp({
        email: form.email.trim(),
        password: form.password,
        username,
        displayName: form.displayName.trim(),
      });

      if (error) throw error;

      if (data.session) {
        navigate("/profile-setup");
      } else {
        navigate("/login", {
          state: {
            message:
              "Registration successful. Check your email to confirm your account.",
          },
        });
      }
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join the community and find your squad."
    >
      <GoogleSignInButton label="Sign up with Google" />

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] font-medium tracking-[0.18em] text-slate-500">
          OR SIGN UP WITH EMAIL
        </span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField
          id="displayName"
          name="displayName"
          label="Display name"
          type="text"
          icon={User}
          value={form.displayName}
          onChange={handleChange}
          autoComplete="name"
          placeholder="How should players see you?"
          required
        />

        <AuthField
          id="email"
          name="email"
          label="Email address"
          type="email"
          icon={Mail}
          value={form.email}
          onChange={handleChange}
          autoComplete="email"
          placeholder="you@campus.edu.ng"
          required
        />

        <div>
          <AuthField
            id="password"
            name="password"
            label="Password"
            type={showPassword ? "text" : "password"}
            icon={Lock}
            value={form.password}
            onChange={handleChange}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            required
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

          {form.password && (
            <div className="mt-2.5" aria-live="polite">
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((index) => (
                  <span
                    key={index}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                      index < passwordScore
                        ? strengthBars[passwordScore - 1]
                        : "bg-white/10"
                    }`}
                  />
                ))}
              </div>

              <p className="mt-1.5 text-[11px] text-slate-500">
                {strengthLabels[passwordScore]}
              </p>
            </div>
          )}
        </div>

        <AuthField
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm password"
          type={showConfirmPassword ? "text" : "password"}
          icon={Lock}
          value={form.confirmPassword}
          onChange={handleChange}
          autoComplete="new-password"
          required
          endSlot={
            <button
              type="button"
              onClick={() => setShowConfirmPassword((value) => !value)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
              className="text-slate-500 transition hover:text-white"
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />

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
          {loading ? "Creating account..." : "Create account"}
          {!loading && (
            <ArrowRight
              size={17}
              className="transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          )}
        </button>

        <p className="text-center text-[11px] leading-5 text-slate-500">
          By creating an account you agree to play fair and respect the squad.
        </p>
      </form>

      <p className="mt-7 text-center text-sm text-slate-400">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-violet-400 transition hover:text-violet-300"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}