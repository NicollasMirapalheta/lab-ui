"use client";

import { useState } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Button } from "@/components/ui/button";

type AnimType = "fade" | "slide" | "scale";

const animVariants: Record<AnimType, Variants> = {
  fade: {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.4 } },
    exit: { opacity: 0, transition: { duration: 0.25 } },
  },
  slide: {
    hidden: { opacity: 0, y: 40 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.4, ease: "easeOut" },
    },
    exit: { opacity: 0, y: -20, transition: { duration: 0.25 } },
  },
  scale: {
    hidden: { opacity: 0, scale: 0.5 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { type: "spring", stiffness: 400, damping: 20 },
    },
    exit: { opacity: 0, scale: 0.5, transition: { duration: 0.2 } },
  },
};

export function InteractiveDemo() {
  const [visible, setVisible] = useState(false);
  const [animType, setAnimType] = useState<AnimType>("fade");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(["fade", "slide", "scale"] as AnimType[]).map((type) => (
          <button
            key={type}
            onClick={() => {
              setAnimType(type);
              setVisible(false);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              animType === type
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-300 bg-white text-slate-600 hover:border-slate-500"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <Button
        onClick={() => setVisible((v) => !v)}
        variant={visible ? "outline" : "default"}
      >
        {visible ? "Esconder" : "Mostrar"} elemento
      </Button>

      <div className="relative flex min-h-[100px] items-center">
        <AnimatePresence mode="wait">
          {visible && (
            <motion.div
              key={animType}
              variants={animVariants[animType]}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 p-6 text-white"
            >
              <p className="text-lg font-semibold">Elemento animado</p>
              <p className="mt-1 text-sm opacity-80">
                Tipo: <strong>{animType}</strong> — AnimatePresence controla
                entrada e saída.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
