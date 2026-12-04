'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { HERO_ROLES } from '@/data/config';
import { TypingText } from '@/components/ui/TypingText';

const HERO_NAMES = ['RIKO ARDIANTO', 'Zero666xp'];

/** gerak satu lapisan: ikut pointer (kedalaman) + scroll */
function useLayer(px: MotionValue<number>, py: MotionValue<number>, scroll: MotionValue<number>, depth: number, lift: number) {
  const x = useTransform(px, (v) => v * depth);
  const y = useTransform([py, scroll], ([p, s]: number[]) => p * depth * 0.6 + s * lift);
  return { x, y };
}

export function Hero() {
  const reduce = useReducedMotion();
  const [blurred, setBlurred] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const px = useSpring(rawX, { stiffness: 60, damping: 18 });
  const py = useSpring(rawY, { stiffness: 60, damping: 18 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });

  // pointer di desktop, kemiringan HP di perangkat sentuh (bila diizinkan browser)
  useEffect(() => {
    if (reduce) return;
    const clamp = (v: number) => Math.max(-0.5, Math.min(0.5, v));
    const move = (e: PointerEvent) => {
      rawX.set(e.clientX / window.innerWidth - 0.5);
      rawY.set(e.clientY / window.innerHeight - 0.5);
    };
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      rawX.set(clamp(e.gamma / 45));
      rawY.set(clamp((e.beta - 45) / 60));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('deviceorientation', tilt);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('deviceorientation', tilt);
    };
  }, [reduce, rawX, rawY]);

  const wall = useLayer(px, py, scrollYProgress, -24, 140);
  const name = useLayer(px, py, scrollYProgress, -52, 220);
  const person = useLayer(px, py, scrollYProgress, 34, 60);
  const rotateY = useTransform(px, (v) => v * 9);
  const rotateX = useTransform(py, (v) => v * -5);
  const light = useTransform(
    [px, py],
    ([x, y]: number[]) => `radial-gradient(circle at ${66 + x * 36}% ${28 + y * 30}%, rgba(255,255,255,0.09), transparent 40%, rgba(0,0,0,0.55) 85%)`
  );

  return (
    <section ref={ref} className="relative min-h-[100svh] overflow-hidden bg-[#080808] [perspective:1100px] [&_.typing-cursor]:!bg-[#ecebe6] [&_.typing-cursor]:!shadow-none">
      {/* lapis 1: latar studio polos dengan satu cahaya lembut */}
      <motion.div
        aria-hidden="true"
        style={reduce ? undefined : wall}
        className="absolute -inset-24 bg-[radial-gradient(ellipse_45%_60%_at_68%_40%,#2c2c2c_0%,#141414_55%,#080808_100%)]"
      />
      {/* cahaya samping yang mengikuti pointer */}
      <motion.div aria-hidden="true" style={{ background: light }} className="absolute inset-0" />

      {/* lapis 2: nama, berada di belakang orang */}
      <motion.div
        style={reduce ? undefined : name}
        className="absolute inset-x-0 top-[13svh] z-10 px-6 md:top-[22svh] md:px-12"
      >
        <h1
          aria-label="Riko Ardianto, Zero666xp"
          className="min-h-[1.9em] max-w-[8ch] text-[clamp(3.4rem,11vw,10rem)] font-black uppercase leading-[0.9] tracking-tighter text-[#ecebe6]/90"
        >
          <TypingText texts={HERO_NAMES} typingSpeed={110} deleteSpeed={60} holdTime={2200} />
        </h1>
      </motion.div>

      {/* lapis 3: orang */}
      <motion.div
        style={reduce ? undefined : { ...person, rotateX, rotateY }}
        className="absolute -bottom-10 left-1/2 z-20 h-[74svh] -translate-x-1/2 md:left-auto md:right-[8%] md:h-[94svh] md:translate-x-0 [filter:drop-shadow(-28px_18px_30px_rgba(0,0,0,0.65))]"
      >
        <button
          type="button"
          onClick={() => setBlurred((v) => !v)}
          aria-pressed={blurred}
          aria-label="Blur foto profil"
          className="block h-full cursor-pointer [mask-image:linear-gradient(to_bottom,black_72%,transparent_97%)]"
        >
          <Image
            src="/images/profile/riko-cutout.webp"
            alt="Riko Ardianto"
            width={900}
            height={1350}
            priority
            unoptimized
            className={`h-full w-auto max-w-none transition-[filter] duration-500 [filter:brightness(0.9)] ${blurred ? '![filter:blur(18px)]' : ''}`}
          />
        </button>
      </motion.div>

      {/* lapis 4: teks depan */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black via-black/75 to-transparent px-6 pb-10 pt-28 md:bg-none md:px-12 md:pb-16">
        <div className="max-w-md text-[#ecebe6]">
          <div className="flex min-h-[1.5em] items-center gap-3 font-mono text-sm tracking-[0.18em]">
            <span aria-hidden="true" className="h-px w-8 bg-[#ecebe6]/60" />
            <TypingText texts={HERO_ROLES} typingSpeed={70} deleteSpeed={40} holdTime={1600} />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#ecebe6]/70">
            NOC dan cyber security. Saya juga mengelola toko produk digital dan menulis tentang jaringan.
          </p>
          <div className="pointer-events-auto mt-6 flex flex-wrap gap-3">
            <Link href="#proyek" className="inline-flex items-center gap-2 bg-[#ecebe6] px-6 py-3 text-xs font-semibold tracking-[0.15em] text-black transition-colors hover:bg-white">
              LIHAT PROYEK <ArrowRight size={14} />
            </Link>
            <Link href="/blog" className="inline-flex items-center border border-[#ecebe6]/40 px-6 py-3 text-xs font-semibold tracking-[0.15em] transition-colors hover:border-[#ecebe6]">
              BACA BLOG
            </Link>
            <Link href="/shop" className="inline-flex items-center px-2 py-3 text-xs font-semibold tracking-[0.15em] underline underline-offset-4">
              BELANJA
            </Link>
          </div>
        </div>
      </div>

      {/* agar navbar tetap terbaca di tema terang maupun gelap */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-30 h-24 bg-gradient-to-b from-void to-transparent" />
    </section>
  );
}
