import { motion } from "framer-motion";
import { cn } from "../../lib/utils";
import { useEffect, useState } from "react";
import { fadeUp, staggerContainer } from "../../lib/motion";
import {
  IconBan,
  IconGrid,
  IconShield,
  IconUser,
  IconVideo,
} from "../../components/icons";
import { Button } from "../../components/ui/Button";
import { Link } from "react-router-dom";
import {
  getAdminOverviewStats,
  type AdminOverviewStats,
} from "../../services/admin";

export function AdminIndexPage() {
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadError(false);
    getAdminOverviewStats()
      .then((result) => {
        if (active) setStats(result);
      })
      .catch((err: unknown) => {
        console.error("Failed to load admin overview", err);
        if (active) setLoadError(true);
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  return (
    <div className="space-y-6">
      <motion.div variants={staggerContainer} initial="initial" animate="animate">
        <motion.p variants={fadeUp} className="text-[11px] font-medium tracking-wider text-ink-500 uppercase">
          Overview
        </motion.p>
        <motion.h1 variants={fadeUp} className="mt-1 font-display text-3xl font-medium tracking-tight text-cream-50">
          Admin dashboard
        </motion.h1>
      </motion.div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <span>
            Overview totals couldn’t be loaded. Check your connection or access
            permissions, then try again.
          </span>
          <button
            type="button"
            onClick={() => setAttempt((current) => current + 1)}
            className="font-medium underline underline-offset-4"
          >
            Retry
          </button>
        </div>
      )}

      <motion.div variants={staggerContainer} initial="initial" animate="animate" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total users", value: stats?.users ?? "—", icon: IconUser, color: "text-ink-300" },
          { label: "Admins", value: stats?.admins ?? "—", icon: IconShield, color: "text-cream-50" },
          { label: "Banned", value: stats?.banned ?? "—", icon: IconBan, color: "text-red-400" },
          { label: "Events", value: stats?.events ?? "—", icon: IconGrid, color: "text-ink-300" },
          { label: "Media items", value: stats?.media ?? "—", icon: IconVideo, color: "text-ink-300" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            variants={fadeUp}
            className="rounded-2xl border border-ink-800 bg-ink-900 p-5"
            style={{ transitionDelay: `${i * 80}ms` }}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-800/50">
                <stat.icon className="h-5 w-5" />
              </div>
              <span className={cn("text-[11px] font-medium tracking-wider uppercase", stat.color)}>
                {stat.label}
              </span>
            </div>
            <div className="font-display text-2xl font-medium text-cream-50">{stat.value}</div>
          </motion.div>
        ))}
      </motion.div>

      <div className="rounded-2xl border border-ink-800 bg-ink-900 p-6">
        <h2 className="font-display text-lg font-medium tracking-tight text-cream-50 mb-4">
          Quick actions
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Link to="/admin/users">
            <Button variant="outline" className="w-full justify-between">
              <span>Manage users</span>
              <IconUser className="h-4 w-4" />
            </Button>
          </Link>
          <Link to="/admin/events">
            <Button variant="outline" className="w-full justify-between">
              <span>Manage events</span>
              <IconGrid className="h-4 w-4" />
            </Button>
          </Link>
          <Link to="/admin/media">
            <Button variant="outline" className="w-full justify-between">
              <span>Manage media</span>
              <IconVideo className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
