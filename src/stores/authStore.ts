import { create } from "zustand";
import { signOutUser, subscribeAuth, type AuthUser } from "../services/auth";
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
    subscribeAuth((user) => {
      if (!user) useFirestoreStore.getState().reset();
      set({ user, loading: false });
    }),
  logout: async () => {
    await signOutUser();
  },
}));
