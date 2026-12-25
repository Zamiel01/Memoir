import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";

/** Protects routes so only users with role "admin" can enter. */
export function AdminRoute() {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ink-950 text-ink-400">
        Checking access…
      </div>
    );
  }
  if (!user) {
    return (
      <Navigate
        to="/signin"
        state={{ from: location.pathname }}
        replace
      />
    );
  }
  if (user.role !== "admin") return <Navigate to="/" replace />;

  return <Outlet />;
}
