import { useEffect, useState } from "react";
import { ensureAnonymousGuest } from "../services/auth";

type GuestAuthStatus = "loading" | "ready" | "error";

let pending: Promise<void> | null = null;

function ensureGuestSession(): Promise<void> {
  if (!pending) {
    const request = ensureAnonymousGuest().then(() => undefined);
    pending = request;
    request.then(
      () => {
        if (pending === request) pending = null;
      },
      () => {
        if (pending === request) pending = null;
      }
    );
  }
  return pending;
}

/** Ensures every event visitor has an auth identity so Firestore rules can scope access. */
export function useGuestAuth() {
  const [status, setStatus] = useState<GuestAuthStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus("loading");
    ensureGuestSession().then(
      () => {
        if (active) setStatus("ready");
      },
      (error) => {
        console.error("Could not initialize guest access:", error);
        if (active) setStatus("error");
      }
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  return {
    status,
    retry: () => setAttempt((value) => value + 1),
  };
}
