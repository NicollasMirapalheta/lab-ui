"use client";

import { motion } from "framer-motion";

const variants = [
  {
    label: "spring",
    transition: { type: "spring" as const, stiffness: 300, damping: 20 },
    delay: 0,
  },
  {
    label: "easeOut",
    transition: { duration: 0.5, ease: "easeOut" as const },
    delay: 0.2,
  },
  {
    label: "bouncy",
    transition: { type: "spring" as const, stiffness: 500, damping: 10 },
    delay: 0.4,
  },
];

export function ScaleDemo() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      {variants.map(({ label, transition, delay }) => (
        <motion.div
          key={label}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...transition, delay }}
          className="flex h-24 w-24 items-center justify-center rounded-full bg-violet-500 px-2 text-center text-xs font-medium text-white"
        >
          {label}
        </motion.div>
      ))}
    </div>
  );
}
