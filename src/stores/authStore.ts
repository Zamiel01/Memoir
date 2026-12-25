import { create } from "zustand";
import { ensureUserDoc, signOutUser, subscribeAuth, type AuthUser } from "../services/auth";
import { useFirestoreStore } from "./firestoreStore";

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  init: () => () => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  init: () =>
    subscribeAuth(async (user) => {
      if (!user) {
        useFirestoreStore.getState().reset();
        set({ user, loading: false });
        return;
      }
      let role: "admin" | "user" = "user";
      if (!user.anonymous) {
        role = await ensureUserDoc(user);
      }
      set({ user: { ...user, role }, loading: false });
    }),
  logout: async () => {
    await signOutUser();
  },
}));
