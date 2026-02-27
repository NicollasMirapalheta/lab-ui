"use client";

import { motion } from "framer-motion";

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.4, ease: "easeOut" as const },
  },
};

const items = [
  { label: "Item 1", bg: "bg-sky-500" },
  { label: "Item 2", bg: "bg-sky-400" },
  { label: "Item 3", bg: "bg-sky-300" },
  { label: "Item 4", bg: "bg-sky-200 !text-sky-800" },
  { label: "Item 5", bg: "bg-sky-100 !text-sky-700" },
];

export function StaggerDemo() {
  return (
    <motion.ul
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-2"
    >
      {items.map(({ label, bg }) => (
        <motion.li
          key={label}
          variants={itemVariants}
          className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-white ${bg}`}
        >
          <span className="h-2 w-2 rounded-full bg-white/60" />
          {label}
        </motion.li>
      ))}
    </motion.ul>
  );
}
