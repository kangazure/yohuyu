'use client';

import { useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

/** Pemutar musik kecil di hero. Tidak autoplay: browser memblokir suara tanpa sentuhan. */
export function MusicPlayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  function toggle() {
    const el = audio.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => setPlaying(false));
    else el.pause();
  }

  return (
    <div className="pointer-events-auto mt-5 flex items-center justify-center gap-3 md:max-w-xs md:justify-start">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Jeda musik' : 'Putar musik'}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#ecebe6]/50 transition-colors hover:bg-[#ecebe6] hover:text-black"
      >
        {playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
      </button>
      <div className="w-32 md:w-40">
        <p className="text-[10px] tracking-[0.25em] text-[#ecebe6]/80">{playing ? 'SEDANG DIPUTAR' : 'PUTAR MUSIK'}</p>
        <div className="mt-2 h-px bg-[#ecebe6]/20">
          <div className="h-px bg-[#ecebe6]" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <audio
        ref={audio}
        src="/audio/musik.mp3"
        preload="none"
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration) setProgress((el.currentTime / el.duration) * 100);
        }}
      />
    </div>
  );
}
