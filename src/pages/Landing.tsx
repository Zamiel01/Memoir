import { Fragment } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuthStore } from "../stores/authStore";
import { btn } from "../components/ui/Button";
import { Container } from "../components/layout/Container";
import { EASE, wordContainer, wordReveal, fadeUp, staggerContainer } from "../lib/motion";
import { IconArrowRight } from "../components/icons";

const HEADLINE_WORDS = ["Every", "guest", "is", "a"];

interface ArchTile {
  id: string;
  src: string;
  alt: string;
  aspect: string;
  offsetClass: string;
}

/**
 * Compact 9-column arch of weddings, AWS/cloud conferences, and Django meetups
 * sized so the entire hero + CTAs + footer line fit above the fold.
 */
const ARCH_COLUMNS: {
  visibility: string;
  ghostAspect: string;
  ghostOpacity: string;
  tiles: ArchTile[];
}[] = [
  {
    visibility: "hidden lg:flex",
    ghostAspect: "h-12",
    ghostOpacity: "opacity-30",
    tiles: [
      {
        id: "wedding-1",
        src: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80",
        alt: "Outdoor wedding reception lights",
        aspect: "aspect-[6/5]",
        offsetClass: "mt-0",
      },
      {
        id: "django-1",
        src: "https://static.wixstatic.com/media/6e1ab2_5b76c64abc1a4cbd938425f678911616~mv2.jpg/v1/fill/w_710%2Ch_387%2Cal_c%2Cq_80%2Cenc_avif%2Cquality_auto/54835997165_9527d7755b_c_edited.jpg",
        alt: "Django developer meetup audience",
        aspect: "aspect-[4/5]",
        offsetClass: "mt-0.5",
      },
    ],
  },
  {
    visibility: "hidden sm:flex",
    ghostAspect: "h-7",
    ghostOpacity: "opacity-20",
    tiles: [
      {
        id: "aws-1",
        src: "https://www.valenciaextra.com/uploads/s1/17/35/67/97/2-godigital-vlc-jose-vicente-morata-1-1.jpeg",
        alt: "Bright daytime technology conference with audience and speaker",
        aspect: "aspect-[5/4]",
        offsetClass: "-mt-4",
      },
      {
        id: "wedding-2",
        src: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=900&q=80",
        alt: "Wedding toast celebration",
        aspect: "aspect-[3/4]",
        offsetClass: "mt-0.5",
      },
    ],
  },
  {
    visibility: "flex",
    ghostAspect: "h-14",
    ghostOpacity: "opacity-20",
    tiles: [
      {
        id: "django-2",
        src: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80",
        alt: "Django sprint team collaboration",
        aspect: "aspect-[5/4]",
        offsetClass: "mt-2",
      },
    ],
  },
  {
    visibility: "flex",
    ghostAspect: "h-10",
    ghostOpacity: "opacity-15",
    tiles: [
      {
        id: "wedding-3",
        src: "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=900&q=80",
        alt: "Golden hour wedding portrait",
        aspect: "aspect-[3/4]",
        offsetClass: "-mt-1",
      },
    ],
  },
  {
    visibility: "flex",
    ghostAspect: "h-16",
    ghostOpacity: "opacity-15",
    tiles: [
      {
        id: "aws-2",
        src: "https://avatars.mds.yandex.net/get-lpc/14837328/82f7198c-88e1-49ee-94cf-032625f547cb/orig?height=640&width=960",
        alt: "Daylight conference audience listening to a speaker",
        aspect: "aspect-[6/5]",
        offsetClass: "mt-3",
      },
    ],
  },
  {
    visibility: "flex",
    ghostAspect: "h-10",
    ghostOpacity: "opacity-15",
    tiles: [
      {
        id: "django-3",
        src: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=900&q=80",
        alt: "DjangoCon workshop discussion",
        aspect: "aspect-[3/4]",
        offsetClass: "-mt-1",
      },
    ],
  },
  {
    visibility: "flex",
    ghostAspect: "h-14",
    ghostOpacity: "opacity-20",
    tiles: [
      {
        id: "wedding-4",
        src: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=80",
        alt: "Candlelit wedding tables",
        aspect: "aspect-[5/4]",
        offsetClass: "mt-2",
      },
    ],
  },
  {
    visibility: "hidden sm:flex",
    ghostAspect: "h-7",
    ghostOpacity: "opacity-20",
    tiles: [
      {
        id: "aws-3",
        src: "https://dataday.dk/hs-fs/hubfs/01%20Website/Data%20Day/AI%20and%20Data%20Day%202026/Website/Billeder%20fra%202025/AI%20%26%20Data%20Day%202025_6.jpg?height=1250&width=1875",
        alt: "Technology conference session in a sunlit atrium",
        aspect: "aspect-[5/4]",
        offsetClass: "-mt-3",
      },
      {
        id: "django-4",
        src: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=900&q=80",
        alt: "After-party networking dinner",
        aspect: "aspect-[3/4]",
        offsetClass: "mt-0.5",
      },
    ],
  },
  {
    visibility: "hidden lg:flex",
    ghostAspect: "h-12",
    ghostOpacity: "opacity-30",
    tiles: [
      {
        id: "wedding-5",
        src: "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=900&q=80",
        alt: "Wedding sparklers exit",
        aspect: "aspect-[6/5]",
        offsetClass: "mt-0",
      },
      {
        id: "aws-4",
        src: "https://www.resco.net/app/uploads/DSC04082.jpg",
        alt: "Bright professional conference audience",
        aspect: "aspect-[4/5]",
        offsetClass: "mt-0.5",
      },
    ],
  },
];

const MOBILE_ARCH_TILES: ArchTile[] = [
  ARCH_COLUMNS[2].tiles[0],
  ARCH_COLUMNS[3].tiles[0],
  ARCH_COLUMNS[4].tiles[0],
  ARCH_COLUMNS[5].tiles[0],
  ARCH_COLUMNS[6].tiles[0],
];

export function LandingPage() {
  const user = useAuthStore((s) => s.user);
  const organizer = user && !user.anonymous ? user : null;

  return (
    <div className="relative overflow-hidden">
      {/* Subtle vertical column hairlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(250,249,245,0.85) 1px, transparent 1px)",
          backgroundSize: "11.111% 100%",
          maskImage:
            "linear-gradient(to bottom, black 0%, black 65%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 0%, black 65%, transparent 100%)",
        }}
      />

      {/* Ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 left-1/2 h-[460px] w-[920px] -translate-x-1/2 rounded-full opacity-75"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(250,249,245,0.055), transparent 65%)",
        }}
      />

      {/* Above-the-fold hero */}
      <section className="relative flex min-h-0 flex-col justify-start gap-8 pt-3 pb-10 sm:min-h-[calc(100dvh-4rem)] sm:justify-between sm:gap-0 sm:pt-2 sm:pb-8">
        <div className="relative mx-auto w-full max-w-[1440px] px-3 sm:px-6 lg:px-8">
          {/* Mobile-only editorial photo collage: keeps the layered, cinematic feel without shrinking the desktop arch. */}
          <div className="relative mx-auto h-[238px] w-full max-w-[440px] sm:hidden">
            <div aria-hidden="true" className="absolute inset-x-[9%] top-[12%] h-[72%] rounded-[2rem] bg-white/[0.035] blur-2xl" />
            {MOBILE_ARCH_TILES.map((tile, index) => {
              const placements = [
                "left-[2%] top-[17%] z-10 h-[58%] w-[27%] -rotate-[8deg]",
                "right-[2%] top-[13%] z-10 h-[58%] w-[27%] rotate-[8deg]",
                "left-[20%] top-[2%] z-20 h-[82%] w-[60%] rotate-0",
                "left-[5%] bottom-[0%] z-0 h-[43%] w-[29%] rotate-[5deg]",
                "right-[5%] bottom-[0%] z-0 h-[43%] w-[29%] -rotate-[5deg]",
              ];
              return (
                <motion.div
                  key={`mobile-${tile.id}`}
                  initial={{ opacity: 0, y: 16, scale: 0.92, rotate: index % 2 ? 8 : -8 }}
                  animate={{ opacity: 1, y: 0, scale: 1, rotate: index === 2 ? 0 : index % 2 ? 8 : -8 }}
                  transition={{ duration: 0.55, delay: 0.06 * index, ease: EASE }}
                  className={`absolute overflow-hidden rounded-[1.15rem] border border-white/20 bg-[#101010] shadow-[0_18px_42px_-18px_rgba(0,0,0,0.95)] ${placements[index]}`}
                >
                  <img
                    src={tile.src}
                    alt={tile.alt}
                    loading="eager"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/[0.04]" />
                </motion.div>
              );
            })}
          </div>

          <div className="relative mx-auto hidden w-full max-w-[1440px] sm:block">
          <div className="grid grid-cols-7 items-start gap-3 lg:grid-cols-9 lg:gap-3.5">
            {ARCH_COLUMNS.map((col, colIdx) => (
              <div
                key={colIdx}
                className={`${col.visibility} flex-col gap-2 sm:gap-3 lg:gap-3.5`}
              >
                <div
                  aria-hidden="true"
                  className={`${col.ghostAspect} ${col.ghostOpacity} w-full rounded-xl border border-ink-800/60 bg-ink-900/35 sm:rounded-2xl`}
                />

                {col.tiles.map((tile, tileIdx) => (
                  <motion.div
                    key={tile.id}
                    initial={{ opacity: 0, y: 12, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.55,
                      ease: EASE,
                      delay: 0.03 * colIdx + tileIdx * 0.05,
                    }}
                    className={`group relative w-full overflow-hidden rounded-xl border border-ink-700/75 bg-ink-900 shadow-[0_18px_42px_-18px_rgba(0,0,0,0.9)] transition-all duration-500 ease-out hover:z-20 hover:-translate-y-1 hover:border-ink-500/80 sm:rounded-2xl ${tile.aspect} ${tile.offsetClass}`}
                  >
                    <img
                      src={tile.src}
                      alt={tile.alt}
                      loading="eager"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/40 via-transparent to-transparent" />
                  </motion.div>
                ))}
              </div>
            ))}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -bottom-2 h-16 bg-gradient-to-t from-ink-950 via-ink-950/35 to-transparent"
          />
          </div>
        </div>

        {/* Centered hero copy sits close to the mobile collage; desktop keeps its original overlap into the arch. */}
        <Container className="relative z-10 -mt-1 flex flex-col items-center text-center px-3 sm:-mt-28 sm:px-0 lg:-mt-36">
          <motion.div
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="inline-flex items-center rounded-full border border-ink-700/80 bg-ink-900/90 px-3 py-1 backdrop-blur-md"
          >
            <motion.span
              variants={fadeUp}
              className="text-[11px] font-medium tracking-wide text-white"
            >
              Shared event memories
            </motion.span>
          </motion.div>

          <motion.h1
            variants={wordContainer}
            initial="initial"
            animate="animate"
            className="mt-2 max-w-[13ch] font-display text-[clamp(2.35rem,11vw,3.5rem)] leading-[0.98] font-medium tracking-tight text-balance sm:mt-3 sm:max-w-3xl sm:text-5xl sm:leading-[1.02] lg:text-[64px]"
          >
            <span className="block text-white">
              {HEADLINE_WORDS.map((word, i) => (
                <Fragment key={`${word}-${i}`}>
                  <span className="inline-block overflow-hidden pb-[0.05em] align-bottom">
                    <motion.span variants={wordReveal} className="inline-block">
                      {word}
                    </motion.span>
                  </span>{" "}
                </Fragment>
              ))}
            </span>
            <span className="inline-block overflow-hidden pb-[0.1em] align-bottom">
              <motion.span variants={wordReveal} className="inline-block text-white italic">
                storyteller.
              </motion.span>
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE, delay: 0.65 }}
            className="mt-4 max-w-[34rem] px-1 text-[13px] leading-6 text-white sm:mt-3.5 sm:px-0 sm:text-[15px] sm:leading-relaxed"
          >
            Create an event space, share a single link or QR code, and watch the
            evening through two hundred pairs of eyes — together.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE, delay: 0.8 }}
            className="mt-6 flex w-full max-w-sm flex-col items-center gap-3 sm:mt-5 sm:w-auto sm:max-w-none sm:flex-row"
          >
            <Link
              to={organizer ? "/events/new" : "/signin"}
              className={btn({ variant: "primary", size: "lg" }, "group w-full min-h-12 sm:w-auto")}
            >
              Create your event
              <IconArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 1.0 }}
            className="mt-5 max-w-[30rem] px-2 text-[10px] leading-5 text-white sm:px-0 sm:text-[12.5px]"
          >
            Capture together
            <span className="mx-1.5 text-white sm:mx-2.5">·</span>
            Find your photos
            <span className="mx-1.5 text-white sm:mx-2.5">·</span>
            Search in plain language
          </motion.p>
        </Container>
      </section>

      {/* The phone is the camera crew — examples intentionally span tech and social events. */}
      <section className="relative isolate overflow-hidden border-y border-neutral-800 bg-[#090909] py-14 sm:py-24 lg:py-40">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(ellipse at 72% 48%, rgba(220,220,220,0.12), transparent 42%), radial-gradient(ellipse at 15% 80%, rgba(130,130,130,0.08), transparent 38%)",
          }}
        />
        <Container className="relative grid items-center gap-9 sm:gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="max-w-xl"
          >
            <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.34em] text-white">
              01 / Made for the moment
            </p>
            <h2 className="font-display text-[clamp(2rem,8vw,2.5rem)] leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your phone.
              <br />
              <span className="text-white italic">Everyone's perspective.</span>
            </h2>
            <p className="mt-5 max-w-md text-[13px] leading-6 text-white sm:mt-7 sm:text-base sm:leading-7">
              The best moments don't happen in front of one camera. They happen
              everywhere. Give your guests one simple place to capture, share and
              discover the moments they experience together.
            </p>
            <div className="mt-9 space-y-5">
              {[
                ["01", "Scan to join", "One QR code takes guests straight into your event."],
                ["02", "Capture or upload", "Use the camera on their phone or choose memories already saved."],
                ["03", "See it come together", "Every contribution becomes part of one shared collection."],
              ].map(([number, title, description]) => (
                <div key={number} className="flex gap-4 border-t border-neutral-800 pt-4">
                  <span className="pt-0.5 font-display text-sm text-white">{number}</span>
                  <div>
                    <h3 className="text-sm font-medium text-white">{title}</h3>
                    <p className="mt-1 text-xs leading-6 text-white">{description}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link
              to={organizer ? "/events/new" : "/signin"}
              className={btn({ variant: "primary", size: "lg" }, "group mt-9")}
            >
              Create your event
              <IconArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 22, scale: 0.96 }}
            animate={{ opacity: 1, y: [0, -9, 0], scale: 1 }}
            transition={{
              opacity: { duration: 0.55 },
              y: { duration: 7, repeat: Infinity, ease: "easeInOut" },
              scale: { duration: 0.55 },
            }}
            className="relative mx-auto w-full max-w-[590px]"
          >
            <div className="absolute -inset-8 rounded-full bg-white/[0.025] blur-3xl" />
            <div className="relative flex items-center justify-center gap-3 sm:gap-5">
              <div className="hidden w-[27%] -rotate-6 space-y-3 sm:block">
                <div className="overflow-hidden rounded-xl border border-white/10 shadow-2xl">
                  <img
                    src="https://www.valenciaextra.com/uploads/s1/17/35/67/97/2-godigital-vlc-jose-vicente-morata-1-1.jpeg"
                    alt="Bright daytime technology conference with audience and speaker"
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-xl border border-white/10 shadow-2xl">
                  <img
                    src="https://2025.djangocon.us/assets/img/2025/54858756536_fba37eb0eb_c.jpg"
                    alt="DjangoCon attendees collaborating during conference sprints"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </div>

              <div className="relative z-10 w-[min(72%,250px)] rounded-[2.2rem] border-[7px] border-[#090909] bg-[#090909] p-1 shadow-[0_35px_100px_-25px_rgba(0,0,0,0.9)] ring-1 ring-white/20 sm:w-[min(48%,270px)] sm:rounded-[2.7rem]">
                <div className="relative overflow-hidden rounded-[1.8rem] sm:rounded-[2.15rem] bg-[#080808]">
                  <div className="relative h-[390px] sm:h-[490px]">
                    <img
                      src="https://pycon2025report.readthedocs.io/en/latest/_images/why-len.jpg"
                      alt="A real PyCon US 2025 talk showing a Python programming presentation on the conference screen"
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/75" />
                    <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-4 text-[9px] font-medium text-white">
                      <span>9:41</span>
                      <span>●●●  ▰</span>
                    </div>
                    <div className="absolute left-1/2 top-3 h-6 w-20 -translate-x-1/2 rounded-full bg-black" />
                    <div className="absolute inset-x-0 top-16 px-5 text-white">
                      <p className="text-[9px] uppercase tracking-[0.25em] text-white">You're invited to</p>
                      <h3 className="mt-1 font-display text-2xl leading-tight">PyCon<br />Community Day</h3>
                      <p className="mt-2 text-[10px] text-white">Talks · Sprints · Community</p>
                      <div className="mt-3 inline-flex max-w-full items-center rounded-lg border border-white/25 bg-black/55 px-2.5 py-1.5 font-mono text-[9px] tracking-tight text-white shadow-lg backdrop-blur-sm">
                        <span className="mr-1.5 text-white/60">›</span> print("Hello, PyCon!")
                      </div>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-[10px] font-medium">Capture this moment</span>
                        <span className="rounded-full bg-white/15 px-2.5 py-1 text-[9px] backdrop-blur">LIVE EVENT</span>
                      </div>
                      <div className="flex items-center justify-between rounded-2xl border border-white/20 bg-black/35 p-3 backdrop-blur-md">
                        <div>
                          <p className="text-[10px] font-medium">Add to the memories</p>
                          <p className="mt-1 text-[8px] text-white">Your view belongs here.</p>
                        </div>
                        <span className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-white">
                          <span className="h-8 w-8 rounded-full bg-white" />
                        </span>
                      </div>
                      <div className="mt-3 flex items-center justify-center gap-5 text-[9px] text-white">
                        <span>Camera</span><span className="h-1 w-1 rounded-full bg-white/60" /><span>Gallery</span><span className="h-1 w-1 rounded-full bg-white/60" /><span>Memories</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="hidden w-[27%] rotate-6 space-y-3 sm:block">
                <div className="overflow-hidden rounded-xl border border-white/10 shadow-2xl">
                  <img
                    src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=500&q=85"
                    alt="Team collaborating around a table"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-xl border border-white/10 shadow-2xl">
                  <img
                    src="https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=500&q=85"
                    alt="Friends gathering and celebrating together"
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover"
                  />
                </div>
              </div>
            </div>
            <p className="relative mt-6 text-center text-[9px] uppercase tracking-[0.28em] text-white">
              One event space · Every guest · Every angle
            </p>
          </motion.div>
        </Container>
      </section>

      {/* Shared gallery: a mix of real conference imagery and varied event moments. */}
      <section className="relative py-14 sm:py-24 lg:py-32">
        <Container>
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.34em] text-white">02 / The shared gallery</p>
            <h2 className="font-display text-[clamp(2rem,8vw,2.5rem)] leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
              One event.
              <br />
              <span className="text-white italic">A thousand perspectives.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-sm leading-7 text-white sm:text-base">
              From the keynote stage to the dance floor, from a team lunch to a family
              gathering, every guest sees something different. Bring those moments
              together in one living gallery.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.12, ease: EASE }}
            className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[9px] uppercase tracking-[0.22em] text-white"
          >
            <span>Tech conferences</span><span>·</span><span>Developer meetups</span><span>·</span><span>Weddings</span><span>·</span><span>Birthdays</span><span>·</span><span>Team gatherings</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="mx-auto mt-9 grid max-w-5xl grid-cols-2 gap-2.5 sm:mt-14 sm:grid-cols-4 sm:gap-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.48, delay: 0.06, ease: EASE }}
              whileHover={{ y: -8, scale: 1.025, transition: { type: "spring", stiffness: 320, damping: 18 } }}
              className="col-span-2 row-span-2 overflow-hidden rounded-2xl border border-neutral-800 bg-[#101010]"
            >
              <img
                src="https://www.valenciaextra.com/uploads/s1/17/35/67/97/2-godigital-vlc-jose-vicente-morata-1-1.jpeg"
                alt="Bright daytime technology conference with audience and speaker"
                loading="lazy"
                className="h-full min-h-[230px] w-full object-cover transition-transform duration-700 hover:scale-105 sm:min-h-[470px]"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.48, delay: 0.06, ease: EASE }}
              whileHover={{ y: -8, scale: 1.025, transition: { type: "spring", stiffness: 320, damping: 18 } }}
              className="overflow-hidden rounded-2xl border border-neutral-800 bg-[#101010]"
            >
              <img
                src="https://2025.djangocon.us/assets/img/2025/54858756536_fba37eb0eb_c.jpg"
                alt="DjangoCon attendees collaborating during sprints"
                loading="lazy"
                className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-105"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.48, delay: 0.06, ease: EASE }}
              whileHover={{ y: -8, scale: 1.025, transition: { type: "spring", stiffness: 320, damping: 18 } }}
              className="overflow-hidden rounded-2xl border border-neutral-800 bg-[#101010]"
            >
              <img
                src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=700&q=85"
                alt="Colleagues collaborating at a team meetup"
                loading="lazy"
                className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-105"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.48, delay: 0.06, ease: EASE }}
              whileHover={{ y: -8, scale: 1.025, transition: { type: "spring", stiffness: 320, damping: 18 } }}
              className="overflow-hidden rounded-2xl border border-neutral-800 bg-[#101010]"
            >
              <img
                src="https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=700&q=85"
                alt="Friends enjoying a group gathering"
                loading="lazy"
                className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-105"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.48, delay: 0.06, ease: EASE }}
              whileHover={{ y: -8, scale: 1.025, transition: { type: "spring", stiffness: 320, damping: 18 } }}
              className="overflow-hidden rounded-2xl border border-neutral-800 bg-[#101010]"
            >
              <img
                src="https://dataday.dk/hs-fs/hubfs/01%20Website/Data%20Day/AI%20and%20Data%20Day%202026/Website/Billeder%20fra%202025/AI%20%26%20Data%20Day%202025_6.jpg?height=1250&width=1875"
                alt="Technology conference audience in a bright atrium"
                loading="lazy"
                className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-105"
              />
            </motion.div>
          </motion.div>
          <p className="mt-5 text-center text-[10px] uppercase tracking-[0.24em] text-white">
            Different phones. Different angles. One shared story.
          </p>
        </Container>
      </section>

      {/* AI discovery features */}
      <section className="border-y border-neutral-800 bg-[#0d0d0d] py-14 sm:py-24 lg:py-32">
        <Container>
          <div className="grid gap-9 sm:gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
            <motion.div
              initial={{ opacity: 0, x: -18, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="order-2 grid grid-cols-2 gap-2.5 sm:gap-4 lg:order-1"
            >
              <div className="space-y-3 pt-10">
                <div className="overflow-hidden rounded-2xl border border-neutral-800">
                  <img src="https://static.wixstatic.com/media/6e1ab2_5b76c64abc1a4cbd938425f678911616~mv2.jpg/v1/fill/w_710%2Ch_387%2Cal_c%2Cq_80%2Cenc_avif%2Cquality_auto/54835997165_9527d7755b_c_edited.jpg" alt="Developers attending a community conference" loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-105" />
                </div>
                <div className="rounded-2xl border border-neutral-800 bg-[#101010] p-4">
                  <p className="text-[9px] uppercase tracking-[0.2em] text-white">Photo match</p>
                  <p className="mt-2 text-sm text-white">You were here.</p>
                  <p className="mt-1 text-[10px] text-white">Find moments you appear in.</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="rounded-2xl border border-neutral-800 bg-[#101010] p-4">
                  <p className="text-[9px] uppercase tracking-[0.2em] text-white">Search memories</p>
                  <p className="mt-3 text-sm leading-6 text-white">“Show me the keynote speaker with the audience.”</p>
                  <div className="mt-4 h-px bg-ink-700" />
                  <p className="mt-3 text-[10px] text-white">Searching the event gallery…</p>
                </div>
                <div className="overflow-hidden rounded-2xl border border-neutral-800">
                  <img src="https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=700&q=85" alt="Attendees connecting over a shared meal" loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-105" />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 18, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
              className="order-1 lg:order-2"
            >
              <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.34em] text-white">03 / Rediscover the details</p>
              <h2 className="font-display text-[clamp(2rem,8vw,2.5rem)] leading-[1.06] tracking-tight text-white sm:text-5xl">
                The moment is there.
                <br />
                <span className="text-white italic">Now find it.</span>
              </h2>
              <p className="mt-6 max-w-lg text-sm leading-7 text-white sm:text-base">
                Don't scroll through hundreds of photos hoping to find one
                familiar face or a moment you almost missed. Let the memories
                become searchable.
              </p>
              <div className="mt-9 space-y-6">
                <div className="border-t border-neutral-800 pt-5">
                  <h3 className="text-sm font-medium text-white">Find your photos</h3>
                  <p className="mt-2 text-xs leading-6 text-white">
                    Use an optional selfie-based search to discover pictures in
                    which you appear. It should always be consent-based, with
                    clear controls for biometric data.
                  </p>
                </div>
                <div className="border-t border-neutral-800 pt-5">
                  <h3 className="text-sm font-medium text-white">Search like you think</h3>
                  <p className="mt-2 text-xs leading-6 text-white">
                    Ask for the keynote speaker, your team around a table, the first dance,
                    the birthday candles or the little details you don't want to lose.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </Container>
      </section>

      {/* Event recap */}
      <section className="relative overflow-hidden py-14 sm:py-24 lg:py-40">
        <Container className="grid items-center gap-9 sm:gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.34em] text-white">04 / The story, brought together</p>
            <h2 className="font-display text-[clamp(2rem,8vw,2.5rem)] leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
              More than a gallery.
              <br />
              <span className="text-white italic">A way to relive it.</span>
            </h2>
            <p className="mt-6 max-w-lg text-sm leading-7 text-white sm:text-base">
              Turn the moments collected by everyone into a beautiful event
              recap. A story that moves from the first arrivals to the last
              dance, ready to revisit and share.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {["The arrivals", "The big moments", "The little details", "The celebration"].map((item) => (
                <span key={item} className="rounded-full border border-neutral-800 px-3 py-2 text-[10px] text-white">
                  {item}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20, rotate: 1, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.12, ease: EASE }}
            className="relative mx-auto w-full max-w-[560px]"
          >
            <div className="absolute -inset-5 rounded-[2rem] bg-white/[0.025] blur-2xl" />
            <div className="relative overflow-hidden rounded-xl border border-neutral-800 bg-[#101010] p-1.5 shadow-2xl sm:rounded-2xl sm:p-3">
              <div className="relative overflow-hidden rounded-xl">
                <img
                  src="https://www.resco.net/app/uploads/DSC04082.jpg"
                  alt="Bright daytime professional conference recap"
                  loading="lazy"
                  className="aspect-[5/4] w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 p-3.5 sm:p-7">
                  <p className="text-[9px] uppercase tracking-[0.28em] text-white">A collection of moments</p>
                  <h3 className="mt-2 font-display text-2xl text-white sm:text-4xl">A story worth keeping.</h3>
                  <p className="mt-2 text-xs text-white">Community Summit · 2026</p>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5 pt-1.5 sm:gap-2 sm:pt-2">
                {[
                  "photo-1527529482837-4698179dc6ce",
                  "photo-1464366400600-7168b8af9bc3",
                  "photo-1511795409834-ef04bbd61622",
                  "photo-1530103862676-de8c9debad1d",
                ].map((photo, i) => (
                  <motion.div
                    key={photo}
                    initial={{ opacity: 0, scale: 0.88, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 20, delay: i * 0.07 }}
                    whileHover={{ y: -5, scale: 1.05, transition: { type: "spring", stiffness: 340, damping: 16 } }}
                    className="overflow-hidden rounded-lg"
                  >
                    <img
                      src={`https://images.unsplash.com/${photo}?auto=format&fit=crop&w=300&q=80`}
                      alt={`Event recap moment ${i + 1}`}
                      loading="lazy"
                      className="aspect-square w-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </Container>
      </section>

      {/* Closing invitation */}
      <section className="border-t border-neutral-800 bg-[#090909] py-14 text-center sm:py-24 lg:py-32">
        <Container>
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="mx-auto max-w-3xl"
          >
            <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.34em] text-white">Make room for every memory</p>
            <h2 className="font-display text-4xl leading-[1.08] tracking-tight text-white sm:text-6xl">
              Your event happens once.
              <br />
              <span className="text-white italic">Keep every perspective.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-sm leading-7 text-white sm:text-base">
              Create a space for your people, share the link and let the memories
              come together.
            </p>
            <Link
              to={organizer ? "/events/new" : "/signin"}
              className={btn({ variant: "primary", size: "lg" }, "group mt-9")}
            >
              Create your event
              <IconArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
        </Container>
      </section>
    </div>
  );
}
