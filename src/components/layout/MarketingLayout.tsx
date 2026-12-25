import { Link, Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { pageVariants } from "../../lib/motion";
import { Container, Wordmark } from "./Container";
import { useAuthStore } from "../../stores/authStore";

export function MarketingLayout() {
  const user = useAuthStore((s) => s.user);
  const organizer = user && !user.anonymous ? user : null;
  const location = useLocation();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-ink-800/70 bg-ink-950/80 backdrop-blur-xl">
        <Container className="flex h-16 items-center justify-between">
          <Link to="/" aria-label="Memoir home">
            <Wordmark />
          </Link>
          <nav className="flex items-center gap-1.5">
            <Link
              to={organizer ? "/dashboard" : "/signin"}
              className="rounded-full px-4 py-2 text-sm text-ink-300 transition-colors hover:text-cream-50"
            >
              {organizer ? "My events" : "Sign in"}
            </Link>
          </nav>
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

      <footer className="border-t border-ink-800/70 py-8">
        <Container className="flex flex-col items-center gap-1.5 text-center">
          <Wordmark className="h-7 w-[120px] opacity-80" />
          <p className="text-[12px] text-ink-500">
            Demo build · Every guest is a storyteller.
          </p>
        </Container>
      </footer>
    </div>
  );
}