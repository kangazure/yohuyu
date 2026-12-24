'use client';

import { useRef, type ReactNode } from 'react';
import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';

/** Menggeser isi lebih lambat atau lebih cepat dari scroll. distance = jarak geser (px) selama elemen melintas layar. */
export function ParallaxLayer({ children, distance = 60, className }: { children: ReactNode; distance?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance]);
  return (
    <div ref={ref} className={className}>
      <motion.div className="h-full" style={reduce ? undefined : { y }}>{children}</motion.div>
    </div>
  );
}

/** Muncul dari bawah dengan sedikit paralaks saat masuk layar. */
export function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}

/**
 * Header halaman bergaya halaman depan: kata raksasa di belakang, cincin merah, dan cahaya
 * yang bergerak dengan kecepatan berbeda saat di-scroll.
 */
export function PageHeader({ eyebrow, title, accent, sub, word, children }: { eyebrow: string; title: string; accent?: string; sub?: ReactNode; word: string; children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  const wordY = useTransform(smooth, [0, 1], [0, 220]);
  const wordX = useTransform(smooth, [0, 1], [0, -120]);
  const ringY = useTransform(smooth, [0, 1], [0, 120]);
  const ringScale = useTransform(smooth, [0, 1], [1, 1.35]);
  const glowY = useTransform(smooth, [0, 1], [0, -80]);
  const textY = useTransform(smooth, [0, 1], [0, 70]);
  const textOpacity = useTransform(smooth, [0, 0.8], [1, 0.15]);
  const m = (v: unknown) => (reduce ? undefined : v);

  return (
    <header ref={ref} className="relative overflow-hidden pb-10 pt-32">
      <motion.div aria-hidden="true" style={m({ y: glowY }) as never} className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(220,38,38,0.3),transparent_65%)]" />
      <motion.div aria-hidden="true" style={m({ y: ringY, scale: ringScale }) as never} className="pointer-events-none absolute -left-24 top-10 hidden h-80 w-80 rounded-full border border-accent/25 md:block">
        <span className="absolute inset-8 rounded-full border border-accent/15" />
        <span className="absolute inset-16 rounded-full border border-accent/10" />
      </motion.div>
      <motion.div aria-hidden="true" style={m({ y: wordY, x: wordX }) as never} className="pointer-events-none absolute left-[6%] top-14 select-none whitespace-nowrap text-[26vw] font-black uppercase leading-none tracking-tighter text-transparent [-webkit-text-stroke:1px_var(--color-line)] md:text-[17vw]">
        {word}
      </motion.div>

      <motion.div style={m({ y: textY, opacity: textOpacity }) as never} className="relative mx-auto max-w-7xl px-6">
        <p className="inline-flex items-center gap-3 text-[10px] font-semibold tracking-[0.4em] text-accent"><span className="h-px w-8 bg-accent" />{eyebrow}</p>
        <h1 className="mt-4 text-4xl font-black uppercase leading-[0.95] tracking-tighter text-fg md:text-7xl">
          {title} {accent && <span className="text-accent">{accent}</span>}
        </h1>
        {sub && <div className="mt-5 max-w-2xl text-sm leading-relaxed text-muted">{sub}</div>}
        {children}
      </motion.div>
    </header>
  );
}

/** Latar tetap di belakang seluruh situs: grid dan cincin merah yang bergeser pelan saat halaman di-scroll. */
export function SiteBackdrop() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 3000], [0, -260]);
  const y2 = useTransform(scrollY, [0, 3000], [0, -520]);
  const rot = useTransform(scrollY, [0, 3000], [0, 70]);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <motion.div style={reduce ? undefined : { y: y1 }} className="absolute inset-x-0 -top-[10%] h-[140%] opacity-[0.5] [background-image:linear-gradient(to_right,rgba(220,38,38,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(220,38,38,0.07)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,black,transparent_75%)]" />
      <motion.div style={reduce ? undefined : { y: y2, rotate: rot }} className="absolute -right-32 top-[30%] h-[28rem] w-[28rem] rounded-full border border-accent/15">
        <span className="absolute inset-10 rounded-full border border-accent/10" />
        <span className="absolute inset-24 rounded-full border border-dashed border-accent/10" />
      </motion.div>
      <motion.div style={reduce ? undefined : { y: y1 }} className="absolute -left-40 top-[60%] h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(220,38,38,0.12),transparent_65%)]" />
    </div>
  );
}

/** Kata raksasa berkontur di belakang satu bagian halaman; bergeser menyamping saat bagian itu di-scroll. */
export function SectionWord({ word, side = 'right' }: { word: string; side?: 'left' | 'right' }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useTransform(scrollYProgress, [0, 1], side === 'right' ? [160, -160] : [-160, 160]);
  const y = useTransform(scrollYProgress, [0, 1], [90, -90]);
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div style={reduce ? undefined : { x, y }} className={`absolute top-1/4 select-none whitespace-nowrap text-[28vw] font-black uppercase leading-none tracking-tighter text-transparent [-webkit-text-stroke:1px_var(--color-line)] md:text-[16vw] ${side === 'right' ? 'right-[-4%]' : 'left-[-4%]'}`}>
        {word}
      </motion.div>
    </div>
  );
}

/** Gambar yang bergeser lebih lambat dari bingkainya saat di-scroll (kedalaman semu). */
export function ParallaxImage({ src, alt, priority, sizes, strength = 28, scale = 1.22, imgClassName = '' }: { scale?: number; src: string; alt: string; priority?: boolean; sizes?: string; strength?: number; imgClassName?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [-strength, strength]);
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <motion.div style={reduce ? undefined : { y, scale }} className="absolute inset-0">
        <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={`object-cover ${imgClassName}`} unoptimized />
      </motion.div>
    </div>
  );
}

/** Kabut tipis yang naik dari bawah hero menuju section berikutnya; makin pekat saat di-scroll. */
export function FogBand({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const opacity = useTransform(scrollYProgress, [0, 0.35, 0.7, 1], [0.35, 1, 0.9, 0.2]);
  const y1 = useTransform(scrollYProgress, [0, 1], [60, -90]);
  const y2 = useTransform(scrollYProgress, [0, 1], [-30, 70]);
  return (
    <motion.div ref={ref} aria-hidden="true" style={reduce ? undefined : { opacity }} className={`pointer-events-none absolute inset-x-0 z-10 h-[26rem] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_28%,black_72%,transparent)] ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0a0a0a]/90 to-transparent" />
      <motion.div style={reduce ? undefined : { y: y1 }} className="fog-drift absolute -left-[10%] top-[18%] h-64 w-[70%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(220,38,38,0.4),transparent)] blur-3xl" />
      <motion.div style={reduce ? undefined : { y: y2 }} className="fog-drift-rev absolute -right-[10%] top-[32%] h-72 w-[75%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(236,235,230,0.2),transparent)] blur-3xl" />
      <motion.div style={reduce ? undefined : { y: y1 }} className="fog-drift absolute left-[25%] top-[50%] h-56 w-[60%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(239,68,68,0.3),transparent)] blur-3xl" />
    </motion.div>
  );
}
