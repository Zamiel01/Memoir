import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuthStore } from "../stores/authStore";
import { useFirestoreStore } from "../stores/firestoreStore";
import { EventCard } from "../components/event/EventCard";
import { Container } from "../components/layout/Container";
import { btn } from "../components/ui/Button";
import { fadeUp, staggerContainer } from "../lib/motion";
import { IconPlus } from "../components/icons";

export function DashboardPage() {
  const organizer = useAuthStore((s) => s.user);
  const events = useFirestoreStore((s) => s.events);
  const myEventIds = useFirestoreStore((s) => s.myEventIds);
  const myEventsStatus = useFirestoreStore((s) => s.myEventsStatus);
  const userEvents = myEventIds
    .map((id) => events[id])
    .filter((e): e is NonNullable<typeof e> => Boolean(e))
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <Container className="py-12 sm:py-16">
      <motion.header
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="mb-10"
      >
        <motion.p variants={fadeUp} className="eyebrow">
          Organizer
        </motion.p>
        <motion.h1
          variants={fadeUp}
          className="mt-3 font-display text-4xl font-medium tracking-tight sm:text-5xl"
        >
          My events
        </motion.h1>
        <motion.p variants={fadeUp} className="mt-3 max-w-md text-[15px] text-ink-400">
          {userEvents.length === 0
            ? `Welcome, ${organizer?.name ?? "organizer"}. Your event spaces will appear here.`
            : "Manage your spaces, share the link, and watch the gallery grow."}
        </motion.p>
      </motion.header>

      {userEvents.length === 0 &&
      (myEventsStatus === "idle" || myEventsStatus === "loading") ? (
        <div className="rounded-3xl border border-ink-800 bg-ink-900/40 px-6 py-12 text-center text-[14px] text-ink-400">
          Loading your event spaces…
        </div>
      ) : userEvents.length === 0 && myEventsStatus === "error" ? (
        <div className="rounded-3xl border border-ink-800 bg-ink-900/40 px-6 py-12 text-center text-[14px] text-ink-400">
          Could not load your event spaces. Check your connection and refresh the page.
        </div>
      ) : userEvents.length === 0 ? (
        <motion.div
          variants={fadeUp}
          initial="initial"
          animate="animate"
          className="flex flex-col items-center rounded-3xl border border-dashed border-ink-700 px-6 py-20 text-center"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-ink-700 bg-ink-900 text-ink-300">
            <IconPlus />
          </span>
          <h2 className="mt-5 font-display text-2xl font-medium tracking-tight">
            No event spaces yet
          </h2>
          <p className="mt-2 max-w-sm text-[15px] text-ink-400">
            Create your first space, generate its QR code, and invite everyone to
            contribute.
          </p>
          <Link to="/events/new" className={btn({ variant: "primary" }, "mt-7")}>
            Create your first event
          </Link>
        </motion.div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {userEvents.map((event) => (
            <motion.div key={event.id} variants={fadeUp}>
              <EventCard event={event} to={`/events/${event.id}`} badge="Yours" />
            </motion.div>
          ))}
        </motion.div>
      )}

    </Container>
  );
}