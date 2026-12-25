import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { fadeUp, staggerContainer } from "../lib/motion";
import { btn } from "../components/ui/Button";

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="flex flex-col items-center"
      >
        <motion.p variants={fadeUp} className="eyebrow">
          404
        </motion.p>
        <motion.h1
          variants={fadeUp}
          className="mt-4 max-w-md font-display text-4xl font-medium tracking-tight text-balance sm:text-5xl"
        >
          This memory doesn't exist yet.
        </motion.h1>
        <motion.p variants={fadeUp} className="mt-4 max-w-sm text-[15px] text-ink-400">
          The page you're looking for was never captured, or it belongs to an event
          space that no longer lives here.
        </motion.p>
        <motion.div variants={fadeUp} className="mt-8 flex gap-3">
          <Link to="/" className={btn({ variant: "primary" })}>
            Back home
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}