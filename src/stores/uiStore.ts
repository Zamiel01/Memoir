import { create } from "zustand";

interface UIState {
  uploadsOpen: boolean;
  setUploadsOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>()((set) => ({
  uploadsOpen: false,
  setUploadsOpen: (open) => set({ uploadsOpen: open }),
}));