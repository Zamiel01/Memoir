import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import { IconGrid, IconUser, IconVideo, IconSignOut } from "../icons";
import { cn } from "../../lib/utils";

const navItems = [
  { to: "/admin", label: "Overview", icon: IconGrid },
  { to: "/admin/users", label: "Users", icon: IconUser },
  { to: "/admin/events", label: "Events", icon: IconGrid },
  { to: "/admin/media", label: "Media", icon: IconVideo },
];

export function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-dvh bg-ink-950">
      {/* Sidebar */}
      <aside className="hidden w-64 border-r border-ink-800 bg-ink-900 flex-col md:flex">
        <div className="flex items-center gap-2 px-6 py-5 bg-ink-950">
          <span className="text-ink-400 text-xs font-mono">m</span>
          <span className="font-display font-semibold text-cream-50">Memoir Admin</span>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                  active
                    ? "bg-ink-800 text-cream-50"
                    : "text-ink-400 hover:bg-ink-800/50 hover:text-cream-50"
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-ink-800">
          <button
            type="button"
            onClick={() => { logout().then(() => navigate("/")); }}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-ink-400 transition-colors hover:bg-ink-800/50 hover:text-cream-50"
          >
            <IconSignOut className="h-5 w-5 shrink-0" />
            Sign out
          </button>
          <p className="mt-2 px-3 text-[11px] text-ink-500">
            {user?.name ?? "Admin"}
          </p>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto bg-ink-950">
        <header className="sticky top-0 z-20 border-b border-ink-800 bg-ink-950/80 backdrop-blur px-6 py-4">
          <h1 className="font-display text-xl font-medium tracking-tight text-cream-50">
            {navItems.find((n) => n.to === location.pathname)?.label ?? "Admin"}
          </h1>
        </header>
        <main className="p-6"><Outlet /></main>
      </div>
    </div>
  );
}
