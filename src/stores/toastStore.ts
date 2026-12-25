import { create } from "zustand";
import { uid } from "../lib/utils";

export interface Toast {
  id: string;
  message: string;
  kind: "success" | "info" | "error";
}

interface ToastState {
  toasts: Toast[];
  push: (message: string, kind?: Toast["kind"]) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  push: (message, kind = "success") => {
    const id = uid();
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, kind }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3200);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = (message: string, kind?: Toast["kind"]) =>
  useToastStore.getState().push(message, kind);