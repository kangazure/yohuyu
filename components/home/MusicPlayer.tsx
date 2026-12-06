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
    <div className="pointer-events-auto mt-3 flex items-center gap-3 border border-[#ecebe6]/25 bg-black/40 p-2 pr-4 backdrop-blur-sm md:max-w-xs">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Jeda musik' : 'Putar musik'}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ecebe6] text-black"
      >
        {playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold tracking-[0.25em]">{playing ? 'SEDANG DIPUTAR' : 'PUTAR MUSIK'}</p>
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
