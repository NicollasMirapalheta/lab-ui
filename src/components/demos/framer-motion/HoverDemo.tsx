"use client";

import { motion } from "framer-motion";

export function HoverDemo() {
  return (
    <div className="flex flex-wrap gap-4">
      <motion.div
        whileHover={{ scale: 1.1 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
        className="flex h-20 w-28 cursor-pointer select-none items-center justify-center rounded-lg bg-orange-500 text-sm font-medium text-white"
      >
        Scale
      </motion.div>

      <motion.div
        whileHover={{ rotate: 15, scale: 1.05 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
        className="flex h-20 w-28 cursor-pointer select-none items-center justify-center rounded-lg bg-pink-500 text-sm font-medium text-white"
      >
        Rotate
      </motion.div>

      <motion.div
        whileHover={{ y: -6, boxShadow: "0 12px 24px rgba(0,0,0,0.15)" }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
        className="flex h-20 w-28 cursor-pointer select-none items-center justify-center rounded-lg bg-teal-500 text-sm font-medium text-white"
      >
        Lift
      </motion.div>

      <motion.div
        whileHover={{ filter: "brightness(1.25)", scale: 1.05 }}
        transition={{ duration: 0.2 }}
        className="flex h-20 w-28 cursor-pointer select-none items-center justify-center rounded-lg bg-indigo-500 text-sm font-medium text-white"
      >
        Bright
      </motion.div>
    </div>
  );
}
