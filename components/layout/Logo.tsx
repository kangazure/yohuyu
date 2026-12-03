import localFont from 'next/font/local';

const graffiti = localFont({ src: '../../app/fonts/sedgwick-ave-display-latin-400-normal.woff2', display: 'swap' });

/** Logo teks bergaya grafiti */
export function Logo() {
  return (
    <span className={`${graffiti.className} inline-block -rotate-3 text-2xl leading-none tracking-wide md:text-3xl`}>
      <span className="text-fg [text-shadow:2px_2px_0_var(--color-accent)]">RIKO</span>
      <span className="ml-1 bg-gradient-to-r from-accent to-neon bg-clip-text pr-1 text-transparent">ARDIANTO</span>
    </span>
  );
}
