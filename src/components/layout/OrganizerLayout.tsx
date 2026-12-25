import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { pageVariants } from "../../lib/motion";
import { Container, Wordmark } from "./Container";
import { useAuthStore } from "../../stores/authStore";
import { btn } from "../ui/Button";
import { IconSignOut } from "../icons";

export function OrganizerLayout() {
  const organizer = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.loading);
  const logout = useAuthStore((s) => s.logout);
  const location = useLocation();
  const navigate = useNavigate();

  if (authLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-[13px] text-ink-500">
        Loading…
      </div>
    );
  }
  if (!organizer || organizer.anonymous) {
    return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-ink-800/70 bg-ink-950/80 backdrop-blur-xl">
        <Container className="flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <Link to="/dashboard" aria-label="Memoir home">
              <Wordmark />
            </Link>
            <nav className="hidden items-center gap-1 sm:flex">
              <Link
                to="/dashboard"
                className="rounded-full px-4 py-2 text-sm text-ink-300 transition-colors hover:text-cream-50"
              >
                My events
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/events/new" className={btn({ variant: "primary", size: "sm" })}>
              New event
            </Link>
            <button
              type="button"
              aria-label="Sign out"
              title={`Sign out · ${organizer.email}`}
              onClick={() => {
                void logout().then(() => navigate("/"));
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-ink-800 hover:text-cream-50"
            >
              <IconSignOut className="h-[18px] w-[18px]" />
            </button>
          </div>
        </Container>
      </header>

      <motion.main
        key={location.pathname}
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="flex-1"
      >
        <Outlet />
      </motion.main>
    </div>
  );
}