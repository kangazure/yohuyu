'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { HERO_ROLES } from '@/data/config';
import { TypingText } from '@/components/ui/TypingText';
import { DepthParticles } from '@/components/home/DepthParticles';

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

  // waktu: kamera berayun sendiri saat tidak disentuh
  const lastInput = useRef(-10000);
  useAnimationFrame((t) => {
    if (reduce || performance.now() - lastInput.current < 2500) return;
    rawX.set(Math.sin(t / 2400) * 0.38);
    rawY.set(Math.cos(t / 3100) * 0.24);
  });

  // pointer di desktop, kemiringan HP di perangkat sentuh (bila diizinkan browser)
  useEffect(() => {
    if (reduce) return;
    const clamp = (v: number) => Math.max(-0.5, Math.min(0.5, v));
    const move = (e: PointerEvent) => {
      lastInput.current = performance.now();
      rawX.set(e.clientX / window.innerWidth - 0.5);
      rawY.set(e.clientY / window.innerHeight - 0.5);
    };
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      lastInput.current = performance.now();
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

  const wall = useLayer(px, py, scrollYProgress, -30, 140);
  const name = useLayer(px, py, scrollYProgress, -70, 260);
  const person = useLayer(px, py, scrollYProgress, 56, 60);
  const rotateY = useTransform(px, (v) => v * 18);
  const rotateX = useTransform(py, (v) => v * -10);
  const zoom = useTransform(scrollYProgress, [0, 1], [1, 1.22]);
  const halo = useLayer(px, py, scrollYProgress, -44, 180);
  const slideLeft = useTransform(scrollYProgress, [0, 1], [0, -320]);
  const slideRight = useTransform(scrollYProgress, [0, 1], [0, 320]);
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

      {/* teks raksasa berjalan di kejauhan, arah berlawanan */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex select-none flex-col justify-between py-[12svh] [transform:rotate(-6deg)_scale(1.15)]">
        {[0, 1, 2].map((row) => (
          <motion.div key={row} style={reduce ? undefined : { x: row % 2 ? slideRight : slideLeft }}>
            <div className={`hero-marquee flex w-max whitespace-nowrap text-[17svh] font-black leading-none tracking-tight text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.11)] ${row % 2 ? '[animation-direction:reverse]' : ''}`}>
              <span>{'ZERO666XP · NOC · CYBER SECURITY · '.repeat(2)}</span>
              <span>{'ZERO666XP · NOC · CYBER SECURITY · '.repeat(2)}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* cincin cahaya berputar di belakang kepala */}
      <motion.div aria-hidden="true" style={reduce ? undefined : halo} className="pointer-events-none absolute left-1/2 top-[10svh] z-[5] aspect-square h-[46svh] -translate-x-1/2 md:left-auto md:right-[6%] md:top-[6svh] md:h-[78svh] md:translate-x-0">
        <div className="hero-breathe absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(220,38,38,0.55),rgba(127,29,29,0.22)_42%,transparent_70%)]" />
        <div className="hero-spin absolute inset-[6%] rounded-full bg-[conic-gradient(from_0deg,transparent,rgba(255,90,70,0.95),transparent_32%,transparent_55%,rgba(255,255,255,0.7),transparent_80%)] [mask-image:radial-gradient(circle,transparent_68.5%,black_69%,black_70.5%,transparent_71%)]" />
        <div className="hero-spin absolute inset-[16%] rounded-full border border-dashed border-white/15 [animation-direction:reverse]" />
      </motion.div>

      {/* lapis 2: nama, berada di belakang orang */}
      <motion.div
        style={reduce ? undefined : name}
        className="pointer-events-none absolute inset-x-0 bottom-[calc(11.5rem)] z-[35] px-5 text-center md:bottom-auto md:top-[22svh] md:z-10 md:px-12 md:text-left"
      >
        <h1
          aria-label="Riko Ardianto, Zero666xp"
          className="min-h-[1em] whitespace-nowrap text-[clamp(2rem,10.4vw,3.6rem)] md:min-h-[1.9em] md:max-w-[8ch] md:whitespace-normal md:text-[clamp(3.4rem,11vw,10rem)] font-black uppercase leading-[0.9] tracking-tighter text-[#ecebe6]/90"
        >
          <TypingText texts={HERO_NAMES} typingSpeed={110} deleteSpeed={60} holdTime={2200} />
        </h1>
      </motion.div>

      {/* lapis 3: orang */}
      <motion.div
        style={reduce ? undefined : { ...person, rotateX, rotateY, scale: zoom }}
        className="absolute bottom-[11.5rem] left-1/2 z-20 h-[calc(100svh-15.5rem)] -translate-x-1/2 md:-bottom-10 md:left-auto md:right-[8%] md:h-[94svh] md:translate-x-0 [filter:drop-shadow(-28px_18px_30px_rgba(0,0,0,0.65))_drop-shadow(14px_0_26px_rgba(220,38,38,0.45))]"
      >
        <button
          type="button"
          onClick={() => setBlurred((v) => !v)}
          aria-pressed={blurred}
          aria-label="Blur foto profil"
          className="block h-full cursor-pointer [mask-image:linear-gradient(to_bottom,black_66%,transparent_98%)] md:[mask-image:linear-gradient(to_bottom,black_72%,transparent_97%)]"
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

      {!reduce && <DepthParticles px={px} py={py} />}

      {/* lapis 4: teks depan */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-5 pb-6 md:bg-none md:px-12 md:pb-16">
        <div className="mx-auto max-w-md text-[#ecebe6] md:mx-0">
          <div className="flex min-h-[1.5em] items-center justify-center gap-3 md:justify-start font-mono text-sm tracking-[0.18em]">
            <span aria-hidden="true" className="h-px w-8 bg-[#ecebe6]/60" />
            <TypingText texts={HERO_ROLES} typingSpeed={70} deleteSpeed={40} holdTime={1600} />
          </div>
          <p className="mt-3 hidden text-sm leading-relaxed text-[#ecebe6]/70 md:block">
            NOC dan cyber security. Saya juga mengelola toko produk digital dan menulis tentang jaringan.
          </p>
          <div className="pointer-events-auto mt-5 grid grid-cols-2 gap-3 md:mt-6 md:flex md:flex-wrap">
            <Link href="#proyek" className="inline-flex items-center justify-center gap-2 bg-[#ecebe6] px-3 md:px-6 py-3 text-xs font-semibold tracking-[0.15em] text-black transition-colors hover:bg-white">
              LIHAT PROYEK <ArrowRight size={14} />
            </Link>
            <Link href="/blog" className="inline-flex items-center justify-center border border-[#ecebe6]/40 px-3 md:px-6 py-3 text-xs font-semibold tracking-[0.15em] transition-colors hover:border-[#ecebe6]">
              BACA BLOG
            </Link>
            <Link href="/shop" className="col-span-2 inline-flex items-center justify-center px-2 py-1 md:py-3 text-xs font-semibold tracking-[0.15em] underline underline-offset-4">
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
