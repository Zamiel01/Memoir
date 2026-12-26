import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { pageVariants } from "../../lib/motion";
import { useEventBySlug } from "../../stores/eventStore";
import { useUploadStore, selectActiveTasks } from "../../stores/uploadStore";
import { useUIStore } from "../../stores/uiStore";
import { UploadsSheet } from "../upload/UploadsSheet";
import { IconButton } from "../ui/Button";
import { IconCamera, IconChevronLeft, IconGrid, IconSearch, IconShare, IconUpload } from "../icons";
import { cn } from "../../lib/utils";
import { NotFoundPage } from "../../pages/NotFound";
import { JoinGate } from "../../pages/event/JoinGate";
import { useAuthStore } from "../../stores/authStore";
import { useFirestoreStore } from "../../stores/firestoreStore";
import { useGuestAuth } from "../../hooks/useGuestAuth";
import { shareLink } from "../../lib/share";
import { toast } from "../../stores/toastStore";

export function EventLayout() {
  const { slug } = useParams();
  const guestAuth = useGuestAuth();
  const guestReady = guestAuth.status === "ready";
  const event = useEventBySlug(slug, guestReady);
  const lookupStatus = useFirestoreStore((s) => (slug ? s.eventLookups[slug] : undefined));
  const uid = useAuthStore((s) => s.user?.uid);
  const membership = useFirestoreStore((s) => (event ? s.memberships[event.id] : undefined));
  const navigate = useNavigate();
  const tasks = useUploadStore((s) => s.tasks);
  const setUploadsOpen = useUIStore((s) => s.setUploadsOpen);
  const activeCount = selectActiveTasks(tasks, event?.id).length;
  const [demoJoinedNow, setDemoJoinedNow] = useState(false);

  const shareGallery = async () => {
    if (!event) return;
    try {
      const result = await shareLink({
        title: `${event.name} gallery`,
        text: `View the photos and videos from ${event.name}.`,
        url: `${window.location.origin}/e/${event.slug}/gallery`,
      });
      if (result === "copied") toast("Gallery link copied to clipboard");
    } catch {
      toast("Could not share the gallery link.", "error");
    }
  };

  useEffect(() => {
    if (guestReady && event && !event.demo && uid) {
      useFirestoreStore.getState().watchMembership(event.id, uid);
    }
  }, [guestReady, event?.id, event?.demo, uid]);

  if (guestAuth.status === "error") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center text-[13px] text-ink-400">
        Could not initialize guest access. Check your connection and try again.
        <button type="button" onClick={guestAuth.retry} className="underline underline-offset-4">
          Retry
        </button>
      </div>
    );
  }
  if (!guestReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-[13px] text-ink-500">
        Loading…
      </div>
    );
  }
  if (!event) {
    if (lookupStatus === "missing") return <NotFoundPage />;
    if (lookupStatus === "error") {
      return (
        <div className="flex min-h-dvh items-center justify-center px-6 text-center text-[13px] text-ink-400">
          Could not load this event space. Check your connection and refresh the page.
        </div>
      );
    }
    return (
      <div className="flex min-h-dvh items-center justify-center text-[13px] text-ink-500">
        Loading event…
      </div>
    );
  }

  const isOrganizer = Boolean(event.organizerUid && uid && event.organizerUid === uid);
  const demoJoined =
    demoJoinedNow || sessionStorage.getItem(`memoir-joined-${event.slug}`) === "1";
  const isPrivate = Boolean(event.joinCode || event.joinCodeHash);
  if (isPrivate && !isOrganizer && !membership && !demoJoined) {
    return <JoinGate event={event} onJoined={() => setDemoJoinedNow(true)} />;
  }

  const navItems = [
    { to: `/e/${event.slug}/gallery`, label: "Gallery", icon: IconGrid },
    { to: `/e/${event.slug}/search`, label: "Search", icon: IconSearch },
  ];
  const desktopNavItems = [
    { to: `/e/${event.slug}/camera`, label: "Capture", icon: IconCamera },
    ...navItems,
  ];

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-ink-800/70 bg-ink-950/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-3 sm:px-6">
          <IconButton
            label="Back"
            onClick={() => navigate(-1)}
            className="h-9 w-9"
          >
            <IconChevronLeft className="h-[18px] w-[18px]" />
          </IconButton>
          <Link
            to={`/e/${event.slug}`}
            className="ml-1 truncate font-display text-[15px] font-medium tracking-tight"
          >
            {event.name}
          </Link>

          <div className="ml-auto flex items-center gap-1">
            <nav className="mr-1 hidden items-center gap-1 sm:flex">
              {desktopNavItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-ink-800 text-cream-50"
                        : "text-ink-400 hover:text-cream-50"
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => void shareGallery()}
              aria-label="Share gallery link"
              title="Share gallery link"
              className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-ink-700 px-2.5 text-[12px] font-medium text-ink-300 transition-colors hover:border-ink-500 hover:text-cream-50 sm:px-3"
            >
              <IconShare className="h-4 w-4" />
              <span>Share gallery</span>
            </button>

            <button
              type="button"
              onClick={() => setUploadsOpen(true)}
              className="relative flex h-9 items-center gap-2 rounded-full border border-ink-700 px-3.5 text-[13px] text-ink-300 transition-colors hover:border-ink-500 hover:text-cream-50"
            >
              <IconUpload className="h-4 w-4" />
              <span className="hidden sm:inline">Uploads</span>
              {activeCount > 0 && (
                <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-cream-50 px-1 text-[10px] font-semibold text-ink-950 tabular-nums">
                  {activeCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <motion.main
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="min-w-0 flex-1 pb-20 sm:pb-0"
      >
        <Outlet context={{ event }} />
      </motion.main>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-800 bg-ink-950/90 backdrop-blur-xl sm:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <NavLink
            to={`/e/${event.slug}/camera`}
            className="flex flex-col items-center gap-1 py-2.5 text-ink-400 transition-colors active:text-cream-50"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-50 text-ink-950">
              <IconCamera className="h-[18px] w-[18px]" />
            </span>
            <span className="text-[10px] font-medium">Capture</span>
          </NavLink>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-1 py-2.5 transition-colors",
                  isActive ? "text-cream-50" : "text-ink-400"
                )
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              <span className="text-[10px] font-medium">{label}</span>
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setUploadsOpen(true)}
            className="relative flex flex-col items-center gap-1 py-2.5 text-ink-400 transition-colors active:text-cream-50"
          >
            <IconUpload className="h-[18px] w-[18px]" />
            <span className="text-[10px] font-medium">Uploads</span>
            {activeCount > 0 && (
              <span className="absolute top-1.5 right-1/2 -mr-4 flex h-4 min-w-4 items-center justify-center rounded-full bg-cream-50 px-1 text-[9px] font-semibold text-ink-950">
                {activeCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      <UploadsSheet eventId={event.id} />
    </div>
  );
}