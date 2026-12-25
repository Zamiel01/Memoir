import fs from "node:fs";

const file = process.argv[2];
let code = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
fs.writeFileSync(file + ".bak", code);

function swap(find, make) {
  const next = code.replace(find, make);
  if (next === code) throw new Error("Could not find: " + find);
  code = next;
}

// Imports
swap(
  /import \{ motion \} from "framer-motion";/,
  () => `import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";`
);

swap("export function LandingPage()", () =>
  `const VIEW = { once: true, amount: 0.2 } as const;

export function LandingPage()`);

// Scroll hooks
swap(/const organizer = .*;\n/, (line) => line + `
  const reduce = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 32, mass: 0.2 });
  const heroY = useTransform(scrollY, [0, 700], [0, reduce ? 0 : 140]);
  const heroScale = useTransform(scrollY, [0, 700], [1, reduce ? 1 : 0.92]);
  const heroFade = useTransform(scrollY, [0, 650], [1, reduce ? 1 : 0.25]);
`);

// Smooth scroll + progress bar
swap('<div className="relative overflow-hidden">', (tag) => `${tag}
      {!reduce && <ReactLenis root options={{ lerp: 0.14, wheelMultiplier: 1.1 }} />}
      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-[100] h-[2px] origin-left bg-white"
        style={{ scaleX: progress }}
      />`);

// Hero parallax
swap(
  '<div className="relative mx-auto w-full max-w-[1440px] px-3 sm:px-6 lg:px-8">',
  () => `<motion.div
          style={{ y: heroY, scale: heroScale, opacity: heroFade }}
          className="relative mx-auto w-full max-w-[1440px] px-3 will-change-transform sm:px-6 lg:px-8"
        >`
);
swap(/<\/div>(\s*\{\/\* Centered hero copy)/, (_, rest) => `</motion.div>${rest}`);

// Everything below the hero now animates when scrolled into view
const marker = "{/* The phone is the camera crew";
const at = code.indexOf(marker);
if (at < 0) throw new Error("Could not find the second section");

let tile = 0;
const below = code
  .slice(at)
  .replace(/animate=\{\{/g, "viewport={VIEW}\n            whileInView={{")
  .replace(/delay: 0\.06, ease: EASE/g, () => `delay: ${(tile++ * 0.05).toFixed(2)}, ease: EASE`);

fs.writeFileSync(file, code.slice(0, at) + below);
console.log("Updated " + file + " (backup: " + file + ".bak)");