"use client";

import { motion } from "framer-motion";

const directions = [
  { label: "Esquerda", initial: { x: -80, opacity: 0 }, delay: 0 },
  { label: "Direita", initial: { x: 80, opacity: 0 }, delay: 0.2 },
  { label: "Cima", initial: { y: -80, opacity: 0 }, delay: 0.4 },
  { label: "Baixo", initial: { y: 80, opacity: 0 }, delay: 0.6 },
];

export function SlideDemo() {
  return (
    <div className="flex flex-wrap gap-4">
      {directions.map(({ label, initial, delay }) => (
        <motion.div
          key={label}
          initial={initial}
          animate={{ x: 0, y: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay, ease: "easeOut" }}
          className="flex h-20 w-28 items-center justify-center rounded-lg bg-emerald-500 text-sm font-medium text-white"
        >
          {label}
        </motion.div>
      ))}
    </div>
  );
}
