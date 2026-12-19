/** Pengolah file di sisi browser. Tidak ada file yang dikirim ke server. */

export const MB = 1024 * 1024;

export function fmtSize(bytes: number) {
  return bytes >= MB ? `${(bytes / MB).toFixed(2)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const baseName = (n: string) => n.replace(/\.[^.]+$/, '');

async function pdfjs() {
  const lib = await import('pdfjs-dist');
  lib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  return lib;
}

export async function openPdf(file: File) {
  const lib = await pdfjs();
  return lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Gagal membuat gambar'))), type, quality));
}

/** Render satu halaman PDF menjadi gambar. */
export async function renderPage(doc: Awaited<ReturnType<typeof openPdf>>, n: number, scale: number, type: string, quality?: number) {
  const page = await doc.getPage(n);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  const blob = await toBlob(canvas, type, quality);
  const out = { blob, width: viewport.width / scale, height: viewport.height / scale };
  canvas.width = canvas.height = 0;
  return out;
}

/** Kompres PDF: tiap halaman dijadikan gambar JPEG lalu disusun ulang. */
export async function compressPdf(file: File, scale: number, quality: number, onProgress: (done: number, total: number) => void) {
  const { PDFDocument } = await import('pdf-lib');
  const src = await openPdf(file);
  const out = await PDFDocument.create();
  for (let i = 1; i <= src.numPages; i++) {
    const { blob, width, height } = await renderPage(src, i, scale, 'image/jpeg', quality);
    const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    out.addPage([width, height]).drawImage(img, { x: 0, y: 0, width, height });
    onProgress(i, src.numPages);
  }
  return new Blob([new Uint8Array(await out.save())], { type: 'application/pdf' });
}

export async function imagesToPdf(files: File[], a4: boolean) {
  const { PDFDocument } = await import('pdf-lib');
  const out = await PDFDocument.create();
  for (const f of files) {
    const bmp = await createImageBitmap(f);
    const canvas = document.createElement('canvas');
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, bmp.width, bmp.height);
    ctx.drawImage(bmp, 0, 0);
    const img = await out.embedJpg(new Uint8Array(await (await toBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer()));
    let w = bmp.width;
    let h = bmp.height;
    let pw = w;
    let ph = h;
    if (a4) {
      [pw, ph] = w > h ? [841.89, 595.28] : [595.28, 841.89];
      const k = Math.min(pw / w, ph / h);
      w *= k;
      h *= k;
    }
    out.addPage([pw, ph]).drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
    bmp.close();
  }
  return new Blob([new Uint8Array(await out.save())], { type: 'application/pdf' });
}

export async function mergePdfs(files: File[]) {
  const { PDFDocument } = await import('pdf-lib');
  const out = await PDFDocument.create();
  for (const f of files) {
    const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
    (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
  }
  return new Blob([new Uint8Array(await out.save())], { type: 'application/pdf' });
}

/** "1-3, 5" -> [1,2,3,5]; null bila tidak valid. */
export function parseRanges(text: string, max: number): number[] | null {
  const pages: number[] = [];
  for (const part of text.split(',').map((s) => s.trim()).filter(Boolean)) {
    const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!m) return null;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b < a || b > max) return null;
    for (let i = a; i <= b; i++) pages.push(i);
  }
  return pages.length ? pages : null;
}

export async function extractPages(file: File, pages: number[]) {
  const { PDFDocument } = await import('pdf-lib');
  const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const out = await PDFDocument.create();
  (await out.copyPages(src, pages.map((p) => p - 1))).forEach((p) => out.addPage(p));
  return new Blob([new Uint8Array(await out.save())], { type: 'application/pdf' });
}

export async function resizeImage(file: File, maxSide: number, type: string, quality: number) {
  const bmp = await createImageBitmap(file);
  const k = maxSide > 0 ? Math.min(1, maxSide / Math.max(bmp.width, bmp.height)) : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  const ctx = canvas.getContext('2d')!;
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return { blob: await toBlob(canvas, type, quality), width: canvas.width, height: canvas.height };
}

export async function zip(files: { name: string; blob: Blob }[]) {
  const { default: JSZip } = await import('jszip');
  const z = new JSZip();
  files.forEach((f) => z.file(f.name, f.blob));
  return z.generateAsync({ type: 'blob' });
}
