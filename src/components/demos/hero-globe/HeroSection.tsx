'use client';

import { motion, useInView } from 'framer-motion';
import { DataGlobe } from '@/components/DataGlobe';
import { useRef } from 'react';

export function HeroSection() {
  const globeRef = useRef<HTMLDivElement>(null);

  const isGlobeCentered = useInView(globeRef, {
    once: false,
    amount: 0.5
  });

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-4 md:px-8 py-12 md:py-16">
      <div className="max-w-5xl w-full flex flex-col items-center text-center space-y-16 md:space-y-24 lg:space-y-32">
        {/* Top - Text content */}
        <div className="space-y-6 md:space-y-8 flex flex-col items-center">
          <motion.h1
            initial={{ opacity: 0.3, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.5,
              delay: 0,
              ease: [0.25, 0.1, 0.25, 1]
            }}
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-medium text-black leading-tight px-4"
          >
            Segurança:
            <br />
            Mais do que nosso trabalho
            <br />
            é a nossa Força!
          </motion.h1>

          <motion.p
            initial={{ opacity: 0.2, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.5,
              delay: 0.12,
              ease: [0.25, 0.1, 0.25, 1]
            }}
            className="text-sm md:text-base text-black/60 leading-relaxed max-w-xl px-4"
          >
            Infomach é Nuvem, Cibersegurança e Inteligência Artificial
          </motion.p>
        </div>

        {/* Bottom - Globe visualization with text overlay */}
        <div ref={globeRef} className="relative w-full max-w-5xl min-h-125 sm:min-h-150 md:min-h-175 lg:min-h-200 flex items-center justify-center">
          {/* Globe */}
          <motion.div
            initial={{ opacity: 0.25, scale: 1.03, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              duration: 0.7,
              delay: 0.3,
              ease: [0.25, 0.1, 0.25, 1]
            }}
            className="relative z-10"
          >
            <DataGlobe />
          </motion.div>

          {/* Large editorial text - left side */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={isGlobeCentered ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{
              duration: 0.5,
              delay: 0,
              ease: [0.25, 0.1, 0.25, 1]
            }}
            className="hidden lg:block absolute z-20 left-0 top-[45%] -translate-y-1/2 text-left max-w-xl"
          >
            <h2 className="text-2xl xl:text-3xl 2xl:text-4xl font-medium text-black leading-tight whitespace-nowrap">
              Proteção Digital Inteligente<br />para Empresas Modernas
            </h2>
          </motion.div>

          {/* Top left callout */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={isGlobeCentered ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{
              duration: 0.5,
              delay: 0.15,
              ease: [0.25, 0.1, 0.25, 1]
            }}
            className="hidden md:block absolute z-20 top-12 md:top-16 left-4 md:left-8 lg:left-16"
          >
            <p className="text-xs md:text-sm text-black/70">
              Monitoramento 24/7
            </p>
          </motion.div>

          {/* Top right callout */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={isGlobeCentered ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{
              duration: 0.5,
              delay: 0.3,
              ease: [0.25, 0.1, 0.25, 1]
            }}
            className="hidden md:block absolute z-20 top-16 md:top-20 right-4 md:right-8 lg:right-16"
          >
            <p className="text-xs md:text-sm text-black/70">
              Detecção de Ameaças em Tempo Real
            </p>
          </motion.div>

          {/* Right side callout */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={isGlobeCentered ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{
              duration: 0.5,
              delay: 0.45,
              ease: [0.25, 0.1, 0.25, 1]
            }}
            className="hidden lg:block absolute z-20 top-[45%] right-4 lg:right-8 -translate-y-1/2"
          >
            <p className="text-xs md:text-sm text-black/70">
              Resposta Automatizada
            </p>
          </motion.div>

          {/* Descriptive text block - bottom right */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={isGlobeCentered ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{
              duration: 0.5,
              delay: 0.6,
              ease: [0.25, 0.1, 0.25, 1]
            }}
            className="hidden md:block absolute z-20 bottom-24 md:bottom-32 lg:bottom-40 right-4 md:right-8 lg:right-16 max-w-50 md:max-w-xs space-y-2 text-left"
          >
            <p className="text-xs md:text-sm text-black/80 leading-relaxed">
              <span className="font-semibold text-black">Nuvem:</span> Infraestrutura escalável e segura
            </p>
            <p className="text-xs md:text-sm text-black/80 leading-relaxed">
              <span className="font-semibold text-black">Cibersegurança:</span> Proteção avançada contra ataques
            </p>
            <p className="text-xs md:text-sm text-black/80 leading-relaxed">
              <span className="font-semibold text-black">IA:</span> Inteligência artificial preditiva
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
