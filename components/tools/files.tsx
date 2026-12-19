'use client';

import { useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Download, FileUp, Loader2, X } from 'lucide-react';
import { Stat, Warn, inputClass } from './shared';
import { baseName, compressPdf, download, extractPages, fmtSize, imagesToPdf, mergePdfs, openPdf, parseRanges, renderPage, resizeImage, zip } from '@/lib/tools/files';

const btn = 'inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40';

function Drop({ accept, multiple, label, onFiles }: { accept: string; multiple?: boolean; label: string; onFiles: (f: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
      className={`rounded-2xl border border-dashed p-6 text-center transition ${over ? 'border-red-400 bg-red-500/10' : 'border-white/20 bg-white/[0.02]'}`}
    >
      <FileUp className="mx-auto text-white/40" size={26} />
      <p className="mt-2 text-sm text-white/70">{label}</p>
      <button type="button" onClick={() => ref.current?.click()} className="mt-3 rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold tracking-[0.15em] text-white hover:border-white/50">PILIH FILE</button>
      <input ref={ref} type="file" hidden accept={accept} multiple={multiple} onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

function Slider({ label, value, set, min, max, step = 1, unit = '' }: { label: string; value: number; set: (v: number) => void; min: number; max: number; step?: number; unit?: string }) {
  return (
    <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">
      {label}: <span className="text-white">{value}{unit}</span>
      <input type="range" className="mt-2 w-full accent-red-500" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} />
    </label>
  );
}

function useJob() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try { await fn(); } catch (e) { setError(e instanceof Error && /password|encrypt/i.test(e.message) ? 'PDF ini dikunci dengan password.' : 'File tidak bisa diproses. Pastikan file tidak rusak.'); }
    setBusy(false);
  };
  return { busy, error, run };
}

const Busy = ({ children }: { children: ReactNode }) => <span className="inline-flex items-center gap-2 text-sm text-white/60"><Loader2 size={16} className="animate-spin" />{children}</span>;
const Note = ({ children }: { children: ReactNode }) => <p className="text-xs leading-relaxed text-white/40">{children}</p>;
const FileLine = ({ file, onClear }: { file: File; onClear: () => void }) => (
  <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white">
    <span className="min-w-0 truncate">{file.name} <span className="text-white/40">· {fmtSize(file.size)}</span></span>
    <button type="button" onClick={onClear} aria-label="Hapus file" className="text-white/50 hover:text-white"><X size={16} /></button>
  </div>
);

export function CompressPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState('sedang');
  const [progress, setProgress] = useState('');
  const [result, setResult] = useState<Blob | null>(null);
  const { busy, error, run } = useJob();
  const presets: Record<string, [number, number]> = { ringan: [1.5, 0.8], sedang: [1.2, 0.6], kuat: [1, 0.4] };
  const go = () => file && run(async () => {
    setResult(null);
    const [scale, q] = presets[level];
    setResult(await compressPdf(file, scale, q, (d, t) => setProgress(`Halaman ${d} dari ${t}`)));
  });
  return (
    <>
      {file ? <FileLine file={file} onClear={() => { setFile(null); setResult(null); }} /> : <Drop accept="application/pdf" label="Seret PDF ke sini" onFiles={(f) => { setFile(f[0]); setResult(null); }} />}
      <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Tingkat kompresi
        <select className={inputClass} value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="ringan">Ringan (kualitas tinggi)</option>
          <option value="sedang">Sedang</option>
          <option value="kuat">Kuat (ukuran paling kecil)</option>
        </select>
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className={btn} disabled={!file || busy} onClick={go}>Kompres PDF</button>
        {busy && <Busy>{progress || 'Memproses...'}</Busy>}
      </div>
      {error && <Warn>{error}</Warn>}
      {result && file && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Sebelum" value={fmtSize(file.size)} />
            <Stat label="Sesudah" value={fmtSize(result.size)} tone={result.size < file.size ? 'text-emerald-300' : 'text-amber-300'} />
            <Stat label="Selisih" value={`${Math.round((1 - result.size / file.size) * 100)}%`} />
          </div>
          {result.size >= file.size && <Warn>Hasilnya tidak lebih kecil. PDF ini sudah efisien; coba tingkat Kuat atau pakai file asli.</Warn>}
          <button type="button" className={btn} onClick={() => download(result, `${baseName(file.name)}-kompres.pdf`)}><Download size={16} />Unduh hasil</button>
        </>
      )}
      <Note>Setiap halaman diubah menjadi gambar, jadi teks di hasilnya tidak bisa diseleksi atau dicari. Cocok untuk dokumen scan, atau berkas yang harus di bawah batas ukuran tertentu.</Note>
    </>
  );
}

export function PdfToImage() {
  const [file, setFile] = useState<File | null>(null);
  const [fmt, setFmt] = useState('image/jpeg');
  const [scale, setScale] = useState(2);
  const [progress, setProgress] = useState('');
  const { busy, error, run } = useJob();
  const go = () => file && run(async () => {
    const doc = await openPdf(file);
    const ext = fmt === 'image/png' ? 'png' : 'jpg';
    const files: { name: string; blob: Blob }[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      setProgress(`Halaman ${i} dari ${doc.numPages}`);
      const { blob } = await renderPage(doc, i, scale, fmt, 0.92);
      files.push({ name: `${baseName(file.name)}-${String(i).padStart(2, '0')}.${ext}`, blob });
    }
    if (files.length === 1) download(files[0].blob, files[0].name);
    else download(await zip(files), `${baseName(file.name)}-gambar.zip`);
  });
  return (
    <>
      {file ? <FileLine file={file} onClear={() => setFile(null)} /> : <Drop accept="application/pdf" label="Seret PDF ke sini" onFiles={(f) => setFile(f[0])} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Format
          <select className={inputClass} value={fmt} onChange={(e) => setFmt(e.target.value)}>
            <option value="image/jpeg">JPG (lebih kecil)</option>
            <option value="image/png">PNG (tajam)</option>
          </select>
        </label>
        <Slider label="Resolusi" value={scale} set={setScale} min={1} max={4} step={0.5} unit="x" />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className={btn} disabled={!file || busy} onClick={go}><Download size={16} />Ubah dan unduh</button>
        {busy && <Busy>{progress || 'Memproses...'}</Busy>}
      </div>
      {error && <Warn>{error}</Warn>}
      <Note>PDF satu halaman diunduh langsung sebagai gambar. PDF banyak halaman diunduh sebagai satu file ZIP.</Note>
    </>
  );
}

function Reorder({ files, set }: { files: File[]; set: (f: File[]) => void }) {
  const move = (i: number, d: number) => {
    const next = [...files];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set(next);
  };
  return (
    <ul className="space-y-2">
      {files.map((f, i) => (
        <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white">
          <span className="w-5 text-white/40">{i + 1}</span>
          <span className="min-w-0 flex-1 truncate">{f.name} <span className="text-white/40">· {fmtSize(f.size)}</span></span>
          <button type="button" aria-label="Naik" disabled={i === 0} onClick={() => move(i, -1)} className="p-1 text-white/60 hover:text-white disabled:opacity-20"><ArrowUp size={15} /></button>
          <button type="button" aria-label="Turun" disabled={i === files.length - 1} onClick={() => move(i, 1)} className="p-1 text-white/60 hover:text-white disabled:opacity-20"><ArrowDown size={15} /></button>
          <button type="button" aria-label="Hapus" onClick={() => set(files.filter((_, k) => k !== i))} className="p-1 text-white/60 hover:text-white"><X size={15} /></button>
        </li>
      ))}
    </ul>
  );
}

export function ImageToPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [a4, setA4] = useState(true);
  const { busy, error, run } = useJob();
  const go = () => run(async () => download(await imagesToPdf(files, a4), 'gambar.pdf'));
  return (
    <>
      <Drop accept="image/png,image/jpeg,image/webp" multiple label="Seret gambar (JPG, PNG, WEBP) ke sini" onFiles={(f) => setFiles((p) => [...p, ...f])} />
      {files.length > 0 && <Reorder files={files} set={setFiles} />}
      <label className="flex items-center gap-2 text-sm text-white/70">
        <input type="checkbox" className="accent-red-500" checked={a4} onChange={(e) => setA4(e.target.checked)} /> Paskan ke kertas A4
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className={btn} disabled={!files.length || busy} onClick={go}><Download size={16} />Buat PDF</button>
        {busy && <Busy>Memproses...</Busy>}
      </div>
      {error && <Warn>{error}</Warn>}
      <Note>Urutan halaman sesuai daftar di atas. Gunakan tombol panah untuk mengubah urutan.</Note>
    </>
  );
}

export function MergePdf() {
  const [files, setFiles] = useState<File[]>([]);
  const { busy, error, run } = useJob();
  const go = () => run(async () => download(await mergePdfs(files), 'gabungan.pdf'));
  return (
    <>
      <Drop accept="application/pdf" multiple label="Seret beberapa PDF ke sini" onFiles={(f) => setFiles((p) => [...p, ...f])} />
      {files.length > 0 && <Reorder files={files} set={setFiles} />}
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className={btn} disabled={files.length < 2 || busy} onClick={go}><Download size={16} />Gabungkan</button>
        {busy && <Busy>Memproses...</Busy>}
      </div>
      {error && <Warn>{error}</Warn>}
      <Note>Minimal dua file. Teks tetap bisa diseleksi karena halaman tidak diubah menjadi gambar.</Note>
    </>
  );
}

export function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [total, setTotal] = useState(0);
  const [range, setRange] = useState('1');
  const [msg, setMsg] = useState('');
  const { busy, error, run } = useJob();
  const pick = (f: File) => run(async () => {
    setFile(f);
    setMsg('');
    const doc = await openPdf(f);
    setTotal(doc.numPages);
    setRange(`1-${doc.numPages}`);
  });
  const go = () => file && run(async () => {
    const pages = parseRanges(range, total);
    if (!pages) { setMsg(`Isi halaman yang benar, misalnya 1-3, 5. Total ada ${total} halaman.`); return; }
    setMsg('');
    download(await extractPages(file, pages), `${baseName(file.name)}-halaman.pdf`);
  });
  return (
    <>
      {file ? <FileLine file={file} onClear={() => { setFile(null); setTotal(0); }} /> : <Drop accept="application/pdf" label="Seret PDF ke sini" onFiles={(f) => pick(f[0])} />}
      {total > 0 && (
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Halaman yang diambil (total {total})
          <input className={inputClass} value={range} onChange={(e) => setRange(e.target.value)} placeholder="1-3, 5" />
        </label>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className={btn} disabled={!total || busy} onClick={go}><Download size={16} />Ambil halaman</button>
        {busy && <Busy>Memproses...</Busy>}
      </div>
      {msg && <Warn>{msg}</Warn>}
      {error && <Warn>{error}</Warn>}
    </>
  );
}

export function CompressImage() {
  const [files, setFiles] = useState<File[]>([]);
  const [fmt, setFmt] = useState('image/jpeg');
  const [quality, setQuality] = useState(70);
  const [maxSide, setMaxSide] = useState(1920);
  const [done, setDone] = useState<{ before: number; after: number } | null>(null);
  const { busy, error, run } = useJob();
  const go = () => run(async () => {
    const ext = fmt === 'image/webp' ? 'webp' : 'jpg';
    const out: { name: string; blob: Blob }[] = [];
    let before = 0;
    let after = 0;
    for (const f of files) {
      const { blob } = await resizeImage(f, maxSide, fmt, quality / 100);
      before += f.size;
      after += blob.size;
      out.push({ name: `${baseName(f.name)}-kecil.${ext}`, blob });
    }
    setDone({ before, after });
    if (out.length === 1) download(out[0].blob, out[0].name);
    else download(await zip(out), 'gambar-kecil.zip');
  });
  return (
    <>
      <Drop accept="image/png,image/jpeg,image/webp" multiple label="Seret gambar ke sini" onFiles={(f) => { setFiles((p) => [...p, ...f]); setDone(null); }} />
      {files.length > 0 && (
        <p className="text-sm text-white/60">{files.length} gambar dipilih · <button type="button" className="underline" onClick={() => { setFiles([]); setDone(null); }}>kosongkan</button></p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Format
          <select className={inputClass} value={fmt} onChange={(e) => setFmt(e.target.value)}>
            <option value="image/jpeg">JPG</option>
            <option value="image/webp">WEBP (paling kecil)</option>
          </select>
        </label>
        <Slider label="Kualitas" value={quality} set={setQuality} min={20} max={95} step={5} unit="%" />
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Sisi terpanjang
          <select className={inputClass} value={maxSide} onChange={(e) => setMaxSide(Number(e.target.value))}>
            <option value={0}>Ukuran asli</option>
            <option value={3840}>3840 px</option>
            <option value={1920}>1920 px</option>
            <option value={1280}>1280 px</option>
            <option value={800}>800 px</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className={btn} disabled={!files.length || busy} onClick={go}><Download size={16} />Kecilkan dan unduh</button>
        {busy && <Busy>Memproses...</Busy>}
      </div>
      {error && <Warn>{error}</Warn>}
      {done && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Sebelum" value={fmtSize(done.before)} />
          <Stat label="Sesudah" value={fmtSize(done.after)} tone="text-emerald-300" />
          <Stat label="Hemat" value={`${Math.round((1 - done.after / done.before) * 100)}%`} />
        </div>
      )}
    </>
  );
}
