import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { MarketingLayout } from "./components/layout/MarketingLayout";
import { OrganizerLayout } from "./components/layout/OrganizerLayout";
import { EventLayout } from "./components/layout/EventLayout";
import { LandingPage } from "./pages/Landing";
import { SignInPage } from "./pages/SignIn";
import { DashboardPage } from "./pages/Dashboard";
import { CreateEventPage } from "./pages/CreateEvent";
import { EventManagePage } from "./pages/EventManage";
import { GalleryPage } from "./pages/event/GalleryPage";
import { SearchPage } from "./pages/event/SearchPage";
import { CameraPage } from "./pages/event/CameraPage";
import { NotFoundPage } from "./pages/NotFound";
import { AdminLayout } from "./components/admin/AdminLayout";
import { AdminRoute } from "./components/admin/AdminRoute";
import { AdminIndexPage } from "./pages/admin/AdminIndex";
import { AdminUsersPage } from "./pages/admin/AdminUsers";
import { AdminEventsPage } from "./pages/admin/AdminEvents";
import { AdminMediaPage } from "./pages/admin/AdminMedia";
import { Grain, Toaster } from "./components/ui/Toaster";
import { useAuthStore } from "./stores/authStore";
import { useFirestoreStore } from "./stores/firestoreStore";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const initAuth = useAuthStore((s) => s.init);
  const uid = useAuthStore((s) => s.user?.uid);

  useEffect(() => {
    return initAuth();
  }, [initAuth]);

  useEffect(() => {
    const store = useFirestoreStore.getState();
    if (uid) store.watchMyEvents(uid);
    else {
      store.reset();
      store.watchPublicEvents();
    }
  }, [uid]);

  return (
    <BrowserRouter>
      <Grain />
      <ScrollToTop />
      <Routes>
        {/* Public / marketing */}
        <Route element={<MarketingLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signin" element={<SignInPage />} />
        </Route>

        {/* Organizer */}
        <Route element={<OrganizerLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/events/new" element={<CreateEventPage />} />
          <Route path="/events/:id" element={<EventManagePage />} />
        </Route>

        {/* Admin */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminIndexPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="events" element={<AdminEventsPage />} />
            <Route path="media" element={<AdminMediaPage />} />
          </Route>
        </Route>

        {/* Guest event space */}
        <Route path="/e/:slug/camera" element={<CameraPage />} />
        <Route path="/e/:slug" element={<EventLayout />}>
          <Route index element={<Navigate to="camera" replace />} />
          <Route path="gallery" element={<GalleryPage />} />
          <Route path="search" element={<SearchPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  );
}