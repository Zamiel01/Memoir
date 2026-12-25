# Memoir — AI-Powered Event Memory Platform

> Every guest is a storyteller. Every event becomes a shared collection of memories.

A collaborative, mobile-first event memory platform. Organizers create an **Event
Space**, share its link or QR code, and every guest becomes a contributor —
capturing, uploading, exploring, and rediscovering photos and videos together.

## Current status

This is the **frontend foundation** (Phases 0–6 UI complete, running against a
simulated data layer). The architecture is deliberately split so the mock
services can be swapped for real Firebase + Cloudinary + on-device AI without
touching the UI.

### What works today

- **Landing / Explore** — demo event spaces with seeded galleries
- **Organizer flow** — mock sign-in, create event (cover picker, join code),
  manage space with QR generation, share/copy/download, settings, moderation
- **Guest flow** — frictionless event space (no account), optional join-code gate
- **Live camera** — real `getUserMedia` capture: photos (canvas), video
  (MediaRecorder), front/back flip, torch where supported, capture strip
- **Upload queue** — simulated Cloudinary pipeline with progress rings,
  offline parking (`navigator.onLine`), retry states, display-name alias
- **Collaborative gallery** — responsive masonry, live "uploading" placeholders,
  fullscreen lightbox with keyboard/swipe navigation
- **Search** — natural-language query UI with demo keyword-semantic matching
  (replaceable by MediaPipe Universal Embedder + Semantic Retriever)
- **PWA** — installable, app-shell precache, demo-image caching (vite-plugin-pwa)
- **Design system** — refined dark minimal: warm ink/cream monochrome, Fraunces +
  Schibsted Grotesk, Framer Motion choreography, grain texture, responsive
  mobile → desktop

### What comes next (see plan)

1. Firebase Auth (organizers email/Google, guests anonymous) + Firestore data layer
2. Cloudinary unsigned-preset uploads (real), Firestore security rules
3. Offline-first: Dexie queue + blob persistence, Background Sync
4. MediaPipe Universal Embedder image search + Semantic Retriever
5. Selfie-based discovery: Face Detector + MobileFaceNet (ONNX Runtime Web),
   consent flow, retention controls
6. Automatic recap generation (slideshow → WebM export)

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build + service worker
npm run preview    # serve the production build
```

## Stack

React 19 · TypeScript · Vite 7 · Tailwind CSS 4 · Framer Motion 12 ·
Zustand 5 · react-router 7 · vite-plugin-pwa · qrcode

## Structure

```
src/
  components/
    ui/          Button, Field, Switch, Modal, Sheet, Progress, Badge, Toaster
    layout/      MarketingLayout, OrganizerLayout, EventLayout (+ bottom nav)
    media/       MasonryGallery, MediaCard, Lightbox
    upload/      UploadsSheet
    event/       EventCard
    icons.tsx    minimal stroke icon set (no icon libraries)
  pages/
    Landing, Explore, SignIn, Dashboard, CreateEvent, EventManage, NotFound
    event/       EventHome, GalleryPage, SearchPage, CameraPage, JoinGate
  stores/        eventStore, uploadStore, toastStore, uiStore (Zustand)
  data/seed.ts   demo events + generated galleries
  lib/           utils, motion presets, search, media reading, alias
  types/         shared domain types
```

## Service boundaries (planned swap points)

| Mock today | Real implementation |
|---|---|
| `stores/eventStore` (localStorage) | Firestore + Security Rules |
| `stores/uploadStore` (simulated progress) | Cloudinary unsigned uploads |
| `lib/search.ts` (keyword scoring) | MediaPipe Universal Embedder + Semantic Retriever |
| Anonymous "You" uploader | Firebase Anonymous Auth + display alias |
| In-memory captured media | IndexedDB/Dexie offline queue |