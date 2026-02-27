"use client";

import { motion } from "framer-motion";

export function FadeDemo() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
        className="flex h-24 w-24 items-center justify-center rounded-lg bg-blue-500 text-sm font-medium text-white"
      >
        Fade In
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.5 }}
        className="flex h-24 w-24 items-center justify-center rounded-lg bg-blue-400 text-sm font-medium text-white"
      >
        Delay 0.5s
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1 }}
        className="flex h-24 w-24 items-center justify-center rounded-lg bg-blue-300 text-sm font-medium text-white"
      >
        Delay 1s
      </motion.div>
    </div>
  );
}
