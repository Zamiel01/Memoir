import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuthStore } from "../stores/authStore";
import {
  friendlyAuthError,
  registerWithEmail,
  signInWithEmail,
  signInWithGoogle,
} from "../services/auth";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8.1 3.1l5.7-5.7C34.1 5.9 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.2-.1-2.3-.4-3.5Z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.5 19 12 24 12c3.1 0 5.9 1.2 8.1 3.1l5.7-5.7C34.1 5.9 29.3 4 24 4 16.4 4 9.8 8.3 6.3 14.7Z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.1 0 9.8-1.9 13.4-5.1l-6.2-5.2C29 35.2 26.6 36 24 36c-5.2 0-9.7-3.3-11.3-8l-6.6 5.1C9.6 39.5 16.3 44 24 44Z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.7l6.2 5.2C41.2 35.2 44 29.9 44 24c0-1.2-.1-2.3-.4-3.5Z"
      />
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
      <path d="M9.9 5.2A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-4.1 5.1" />
      <path d="M6.6 6.6A17.5 17.5 0 0 0 2 12s3.6 7 10 7a10.6 10.6 0 0 0 5.4-1.5" />
    </svg>
  );
}

const collageColumns = [
  [
    {
      src: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=700&q=85",
      alt: "Reception tables",
      height: "h-44",
    },
    {
      src: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=700&q=85",
      alt: "Live event stage lighting",
      height: "h-56",
    },
    {
      src: "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=700&q=85",
      alt: "Warm indoor gathering",
      height: "h-40",
    },
  ],
  [
    {
      src: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=700&q=85",
      alt: "Crowd at night event",
      height: "h-52",
    },
    {
      src: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=700&q=85",
      alt: "Friends celebrating together",
      height: "h-48",
    },
    {
      src: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=700&q=85",
      alt: "Evening celebration",
      height: "h-44",
    },
  ],
  [
    {
      src: "https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=700&q=85",
      alt: "Toasting glasses",
      height: "h-40",
    },
    {
      src: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=700&q=85",
      alt: "Concert lights",
      height: "h-56",
    },
    {
      src: "https://images.unsplash.com/photo-1527529482837-4698179dc6ce?auto=format&fit=crop&w=700&q=85",
      alt: "Celebration dinner",
      height: "h-44",
    },
  ],
];

export function SignInPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [busyAction, setBusyAction] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState("");

  if (user && !user.anonymous) return <Navigate to={from} replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setBusyAction("email");
    setError("");

    try {
      if (mode === "register") await registerWithEmail(email, password);
      else await signInWithEmail(email, password);

      navigate(from, { replace: true });
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const onGoogle = async () => {
    setBusyAction("google");
    setError("");

    try {
      await signInWithGoogle();
      navigate(from, { replace: true });
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <main className="flex min-h-[calc(100dvh-4rem)] items-center justify-center bg-[#09090b] px-4 py-8 text-zinc-100 sm:px-6 lg:px-10">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="grid w-full max-w-[1060px] overflow-hidden rounded-[32px] border border-white/10 bg-[#141417] shadow-[0_30px_90px_rgba(0,0,0,0.7)] lg:grid-cols-[1.04fr_0.96fr] lg:p-3.5"
      >
        {/* Left: angled staggered masonry collage inside rounded frame */}
        <section className="relative hidden min-h-[580px] overflow-hidden rounded-[24px] bg-[#0c0c0f] lg:block">
          {/* Soft dark edge fades so the tilted collage blends cleanly into the frame */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-20 bg-gradient-to-b from-[#0c0c0f] to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-[#0c0c0f] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#0c0c0f] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#0c0c0f] to-transparent" />

          {/* Tilted 3-column staggered grid */}
          <div className="flex h-full scale-[1.12] -rotate-[8deg] items-center justify-center gap-3 px-2">
            {collageColumns.map((column, colIdx) => (
              <motion.div
                key={colIdx}
                initial={{ y: colIdx === 1 ? -18 : 18, opacity: 0 }}
                animate={{ y: colIdx === 1 ? -28 : 10, opacity: 1 }}
                transition={{
                  duration: 0.75,
                  delay: colIdx * 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-1 flex-col gap-3"
              >
                {column.map((photo) => (
                  <div
                    key={photo.src}
                    className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 shadow-[0_14px_30px_rgba(0,0,0,0.45)] ${photo.height}`}
                  >
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      className="h-full w-full object-cover brightness-[0.88] contrast-[1.06] transition duration-500 group-hover:scale-105 group-hover:brightness-100"
                    />
                  </div>
                ))}
              </motion.div>
            ))}
          </div>
        </section>

        {/* Right: centered clean auth form */}
        <section className="flex flex-col items-center justify-center px-7 py-12 sm:px-12 lg:px-14">
          <div className="w-full max-w-[340px]">
            {/* Brand mark */}
            <div className="mb-7 flex flex-col items-center text-center">
              <div className="mb-2.5 flex h-7 w-7 items-center justify-center rounded-md bg-white text-xs font-bold text-zinc-950">
                m
              </div>
              <span className="text-xs font-medium tracking-tight text-zinc-300">
                memoir
              </span>
            </div>

            {/* Title */}
            <div className="mb-8 text-center">
              <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-white">
                {mode === "register" ? "Create Account" : "Welcome Back!"}
              </h1>
              <p className="mt-1.5 text-xs text-zinc-400">
                Enter Your Details Below
              </p>
            </div>

            <form
              onSubmit={onSubmit}
              className="space-y-5"
              aria-busy={busyAction !== null}
            >
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-[11px] font-medium text-zinc-400"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="mt-1.5 w-full border-b border-zinc-700 bg-transparent pb-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-[11px] font-medium text-zinc-400"
                >
                  Password
                </label>
                <div className="relative mt-1.5 flex items-center">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    className="w-full border-b border-zinc-700 bg-transparent pb-2.5 pr-9 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-0 pb-2 text-zinc-400 transition hover:text-white"
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>
              </div>

              {mode === "signin" && (
                <div className="flex items-center justify-between pt-0.5 text-[11px]">
                  <label className="flex cursor-pointer items-center gap-2 text-zinc-400">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-zinc-600 bg-zinc-900 accent-white"
                    />
                    Remember me
                  </label>
                  <span className="text-zinc-500">Forgot password?</span>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
                >
                  {error}
                </p>
              )}

              <div className="space-y-2.5 pt-2">
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-80"
                >
                  {busyAction === "email" ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-400 border-t-zinc-950"
                      />
                      {mode === "register" ? "Creating your account..." : "Signing you in..."}
                    </>
                  ) : mode === "register" ? (
                    "Sign up"
                  ) : (
                    "Log in"
                  )}
                </button>

                <button
                  type="button"
                  onClick={onGoogle}
                  disabled={busyAction !== null}
                  className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-white/10 bg-zinc-900 text-xs font-medium text-zinc-100 transition hover:border-white/25 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-80"
                >
                  {busyAction === "google" ? (
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-500 border-t-white"
                    />
                  ) : (
                    <GoogleIcon />
                  )}
                  {busyAction === "google"
                    ? "Connecting to Google..."
                    : mode === "register"
                      ? "Sign up with Google"
                      : "Log in with Google"}
                </button>
              </div>

              {busyAction && (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-center text-xs text-zinc-400"
                >
                  {busyAction === "google"
                    ? "Waiting for Google to confirm your sign-in..."
                    : mode === "register"
                      ? "Setting up your account. This may take a few seconds."
                      : "Verifying your details. This may take a few seconds."}
                </p>
              )}
            </form>

            <p className="mt-7 text-center text-[11px] text-zinc-500">
              {mode === "register" ? "Already have an account?" : "Don't have an account?"}{" "}
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => {
                  setMode(mode === "register" ? "signin" : "register");
                  setError("");
                }}
                className="font-semibold text-white hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mode === "register" ? "Log in" : "Sign Up"}
              </button>
            </p>
          </div>
        </section>
      </motion.div>
    </main>
  );
}
