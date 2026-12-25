import type { EventSpace, MediaItem } from "../types";

const ALIASES = [
  "Anna M.",
  "Liam",
  "Priya",
  "Marco",
  "Yuki",
  "Elena R.",
  "Tom",
  "Guest 04",
  "Sofia",
  "Daniel",
  "Guest 11",
  "Maya",
  "Chris",
  "Nina",
  "Omar",
  "Guest 23",
];

const ASPECTS: Array<[number, number]> = [
  [4, 5],
  [3, 4],
  [1, 1],
  [4, 3],
  [16, 10],
  [3, 2],
  [2, 3],
  [5, 4],
];

interface CaptionPool {
  caption: string;
  tags: string[];
}

const WEDDING_POOL: CaptionPool[] = [
  { caption: "The bride, before everything", tags: ["bride", "wedding", "ceremony", "preparation", "dress"] },
  { caption: "Groom and his best men", tags: ["groom", "friends", "wedding", "portraits"] },
  { caption: "Exchanging vows", tags: ["vows", "ceremony", "wedding", "emotional"] },
  { caption: "The rings", tags: ["rings", "details", "wedding"] },
  { caption: "First dance", tags: ["first dance", "dancing", "bride", "groom", "evening"] },
  { caption: "Cake cutting", tags: ["cake", "celebration", "reception"] },
  { caption: "The reception hall, decorated", tags: ["reception", "hall", "decorations", "flowers", "evening"] },
  { caption: "Speeches and toasts", tags: ["speech", "toasts", "guests", "celebration"] },
  { caption: "Everyone on the dance floor", tags: ["dancing", "guests", "party", "celebration", "evening"] },
  { caption: "Bouquet toss", tags: ["bouquet", "flowers", "guests"] },
  { caption: "Table settings in candlelight", tags: ["details", "tables", "reception", "decorations", "candles"] },
  { caption: "Golden hour portraits", tags: ["portraits", "couple", "evening", "golden hour"] },
  { caption: "Walking down the aisle", tags: ["aisle", "ceremony", "venue", "decorations"] },
  { caption: "Champagne toast", tags: ["champagne", "toast", "celebration", "guests"] },
  { caption: "Sparkler send-off", tags: ["sparklers", "send off", "evening", "night", "celebration"] },
  { caption: "Florals and candles", tags: ["flowers", "candles", "decorations", "evening"] },
  { caption: "A father and his daughter", tags: ["dancing", "family", "father", "daughter"] },
  { caption: "The band warms up", tags: ["band", "music", "reception", "evening"] },
  { caption: "Blue flowers on every table", tags: ["blue", "flowers", "decorations", "tables"] },
  { caption: "Late night, last songs", tags: ["night", "dancing", "party", "celebration"] },
];

const BIRTHDAY_POOL: CaptionPool[] = [
  { caption: "The birthday table", tags: ["birthday", "table", "decorations", "dinner"] },
  { caption: "Cake with candles", tags: ["cake", "candles", "birthday", "celebration"] },
  { caption: "All my friends", tags: ["friends", "birthday", "guests", "party"] },
  { caption: "Dancing in the kitchen", tags: ["dancing", "party", "friends", "evening"] },
  { caption: "Gifts and notes", tags: ["gifts", "birthday", "details"] },
  { caption: "Balloon arch", tags: ["balloons", "decorations", "entrance"] },
  { caption: "Toast to the birthday girl", tags: ["toast", "celebration", "friends"] },
  { caption: "Dinner under the lights", tags: ["dinner", "evening", "garden", "lights"] },
  { caption: "Polaroids all night", tags: ["polaroids", "friends", "fun", "night"] },
  { caption: "One more song", tags: ["music", "dancing", "night", "party"] },
];

const REUNION_POOL: CaptionPool[] = [
  { caption: "The whole family", tags: ["family", "reunion", "portrait", "group"] },
  { caption: "Grandparents on the porch", tags: ["grandparents", "family", "porch", "portrait"] },
  { caption: "Barbecue afternoon", tags: ["barbecue", "food", "garden", "afternoon"] },
  { caption: "Kids in the garden", tags: ["kids", "garden", "games", "afternoon"] },
  { caption: "Old photos, new ones", tags: ["photos", "memories", "family", "portraits"] },
  { caption: "Card games on the lawn", tags: ["games", "lawn", "family", "afternoon"] },
  { caption: "Picnic tables full", tags: ["picnic", "food", "garden", "guests"] },
  { caption: "Sunset over the reunion", tags: ["sunset", "evening", "family", "garden"] },
];

function buildMedia(
  eventId: string,
  pool: CaptionPool[],
  count: number,
  baseDate: Date,
  seedOffset: number
): MediaItem[] {
  const items: MediaItem[] = [];
  for (let i = 0; i < count; i++) {
    const [aw, ah] = ASPECTS[(seedOffset + i * 3) % ASPECTS.length];
    const w = 900;
    const h = Math.round((900 * ah) / aw);
    const seed = `${eventId}-${seedOffset + i}`;
    const entry = pool[(seedOffset + i * 5) % pool.length];
    items.push({
      id: `${eventId}-demo-${i}`,
      eventId,
      kind: "photo",
      src: `https://picsum.photos/seed/${seed}/${w}/${h}`,
      thumb: `https://picsum.photos/seed/${seed}/420/${Math.round((420 * ah) / aw)}`,
      width: w,
      height: h,
      takenAt: baseDate.getTime() + (i * 11 + 5) * 60_000,
      uploader: ALIASES[(seedOffset + i * 3) % ALIASES.length],
      caption: entry.caption,
      tags: entry.tags,
      status: "ready",
    });
  }
  return items;
}

function videoItem(
  eventId: string,
  id: string,
  src: string,
  seed: string,
  caption: string,
  tags: string[],
  takenAt: number,
  uploader: string
): MediaItem {
  return {
    id,
    eventId,
    kind: "video",
    src,
    thumb: `https://picsum.photos/seed/${seed}/420/560`,
    poster: `https://picsum.photos/seed/${seed}/900/1200`,
    width: 900,
    height: 1200,
    duration: 15,
    takenAt,
    uploader,
    caption,
    tags,
    status: "ready",
  };
}

const weddingDate = new Date("2026-06-14T15:00:00");
const birthdayDate = new Date("2026-11-21T19:00:00");
const reunionDate = new Date("2026-08-09T12:00:00");

export const DEMO_EVENTS: EventSpace[] = [
  {
    id: "demo-wedding",
    slug: "johns-wedding",
    name: "John's Wedding",
    description:
      "Two families, one long table, and a dance floor that never cooled. Add your pieces of the day.",
    date: "2026-06-14",
    cover: "https://picsum.photos/seed/memoir-wedding/1200/800",
    organizerName: "John",
    settings: { allowUploads: true, faceSearch: true },
    createdAt: weddingDate.getTime(),
    demo: true,
  },
  {
    id: "demo-birthday",
    slug: "sarahs-birthday",
    name: "Sarah's Birthday",
    description: "Thirty candles, too much cake, and the best people in one garden.",
    date: "2026-11-21",
    cover: "https://picsum.photos/seed/memoir-birthday/1200/800",
    organizerName: "Sarah",
    settings: { allowUploads: true, faceSearch: false },
    createdAt: birthdayDate.getTime(),
    demo: true,
  },
  {
    id: "demo-reunion",
    slug: "family-reunion-2026",
    name: "Family Reunion 2026",
    description: "Three generations, one garden, zero phones after four o'clock.",
    date: "2026-08-09",
    cover: "https://picsum.photos/seed/memoir-reunion/1200/800",
    organizerName: "The Delgado Family",
    settings: { allowUploads: true, faceSearch: false },
    createdAt: reunionDate.getTime(),
    demo: true,
  },
  {
    id: "demo-summit",
    slug: "tech-summit-2027",
    name: "Tech Summit 2027",
    description: "A future event space — no memories yet. Be the first to contribute.",
    date: "2027-03-18",
    cover: "https://picsum.photos/seed/memoir-summit/1200/800",
    organizerName: "Northlight Labs",
    settings: { allowUploads: true, faceSearch: false },
    createdAt: Date.parse("2026-12-01T09:00:00"),
    demo: true,
  },
];

let demoMediaCache: Record<string, MediaItem[]> | null = null;

/** Demo gallery content, generated once per page load. */
export function getDemoMedia(): Record<string, MediaItem[]> {
  if (demoMediaCache) return demoMediaCache;

  const wedding = buildMedia("demo-wedding", WEDDING_POOL, 26, weddingDate, 0);
  wedding.push(
    videoItem(
      "demo-wedding",
      "demo-wedding-video-1",
      "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      "memoir-wedding-vid1",
      "The speeches, roughly",
      ["speech", "video", "guests", "celebration"],
      weddingDate.getTime() + 200 * 60_000,
      "Marco"
    ),
    videoItem(
      "demo-wedding",
      "demo-wedding-video-2",
      "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
      "memoir-wedding-vid2",
      "Last dance of the night",
      ["video", "dancing", "night", "couple"],
      weddingDate.getTime() + 420 * 60_000,
      "Yuki"
    )
  );

  demoMediaCache = {
    "demo-wedding": wedding.sort((a, b) => b.takenAt - a.takenAt),
    "demo-birthday": buildMedia("demo-birthday", BIRTHDAY_POOL, 16, birthdayDate, 4).sort(
      (a, b) => b.takenAt - a.takenAt
    ),
    "demo-reunion": buildMedia("demo-reunion", REUNION_POOL, 11, reunionDate, 9).sort(
      (a, b) => b.takenAt - a.takenAt
    ),
    "demo-summit": [],
  };
  return demoMediaCache;
}

/** Curated cover options for the event creation flow. */
export const COVER_OPTIONS: string[] = [
  "velvet-hours",
  "golden-field",
  "night-market",
  "stone-arch",
  "paper-lanterns",
  "seaside-cliffs",
  "city-rooftop",
  "wildflower",
].map((seed) => `https://picsum.photos/seed/${seed}/800/500`);