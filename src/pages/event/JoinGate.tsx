import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import type { EventSpace } from "../../types";
import { joinEventWithCode } from "../../services/events";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Field";
import { IconLock } from "../../components/icons";
import { fadeUp, staggerContainer } from "../../lib/motion";

export function JoinGate({ event, onJoined }: { event: EventSpace; onJoined: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const value = code.trim().toUpperCase();
    if (!value) return;
    setBusy(true);
    setError(false);
    try {
      if (event.demo) {
        if (value !== event.joinCode) throw new Error("Invalid code");
        sessionStorage.setItem(`memoir-joined-${event.slug}`, "1");
      } else {
        await joinEventWithCode(event.id, value);
      }
      onJoined();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[70dvh] items-center justify-center px-4 py-16">
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="w-full max-w-sm rounded-2xl border border-ink-800 bg-ink-900/70 p-7 text-center"
      >
        <motion.div variants={fadeUp} className="flex justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-ink-700 bg-ink-950 text-ink-300">
            <IconLock />
          </span>
        </motion.div>
        <motion.h1 variants={fadeUp} className="mt-5 font-display text-2xl font-medium tracking-tight">
          {event.name}
        </motion.h1>
        <motion.p variants={fadeUp} className="mt-2 text-[14px] text-ink-400">
          This is a private event space. Enter the join code from your invitation.
        </motion.p>
        <motion.form variants={fadeUp} onSubmit={onSubmit} className="mt-6">
          <Input
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setError(false);
            }}
            placeholder="JOIN CODE"
            aria-label="Join code"
            autoFocus
            maxLength={8}
            className="text-center font-display text-lg tracking-[0.3em] uppercase placeholder:text-ink-600"
          />
          {error && (
            <p className="mt-2 text-[13px] text-ink-300 italic">
              That code doesn't match. Check your invitation.
            </p>
          )}
          <Button type="submit" variant="primary" className="mt-4 w-full" disabled={busy}>
            {busy ? "Checking…" : "Join event"}
          </Button>
        </motion.form>
      </motion.div>
    </div>
  );
}
