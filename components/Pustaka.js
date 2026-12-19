'use client';
import { useEffect, useRef, useState } from 'react';
import { useApp } from './ui';

/* ====== Pustaka: buku/e-book untuk pengurus & jamaah ======
   Tambah buku baru: taruh PDF di folder public/ lalu tambahkan 1 baris di BUKU. */
export const BUKU = [
  {
    id: 'tajwid', judul: 'Panduan Praktis Ilmu Tajwid', penulis: 'Dr. Zulkarnaini Umar',
    terbit: 'UIR Press, 2020', file: '/panduan-ilmu-tajwid.pdf', geser: 12,   // halaman buku 1 = halaman PDF 13
    bab: [
      ['Pendahuluan', 1], ['Huruf Hijaiyyah', 3], ['Cara Menyebut Huruf', 5], ['Adab Membaca Al-Qur\'an', 12],
      ['Hukum Mempelajari Tajwid', 15], ['1. Nun Sukun & Tanwin', 18], ['2. Mim Sukun', 22], ['3. Mim & Nun Tasydid', 24],
      ['4. Lam Ta\'rif', 25], ['5. Lafadz Allah (Tebal/Tipis)', 28], ['6. Idgham Mutamatsilain', 29], ['7. Idgham Mutaqaribain', 30],
      ['8. Idgham Mutajanisain', 31], ['9. Hukum Mad', 32], ['10. Hukum Ra', 40], ['11. Qalqalah', 43], ['12. Imalah & Isymam', 45],
      ['13. Naql & Tashil', 46], ['14. Saktah', 47], ['15. Mad Fathah Dibaca Pendek', 49], ['16. Waqaf & Ibtida\'', 52], ['Penutup', 60]
    ]
  }
];

export const IK_PUSTAKA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13"/><path d="M9 7h6M9 11h4"/></svg>';

const PDFJS = ['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf'];
function muatPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  const coba = i => new Promise((ok, gagal) => {
    const s = document.createElement('script');
    s.src = PDFJS[i] + '.min.js';
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS[i] + '.worker.min.js'; ok(window.pdfjsLib); };
    s.onerror = () => gagal(new Error('Gagal memuat pembaca PDF, cek internet'));
    document.head.appendChild(s);
  });
  return coba(0).catch(() => coba(1));
}

const KUNCI = id => 'dkm_pustaka_hal_' + id;
const bacaTanda = id => { try { return +localStorage.getItem(KUNCI(id)) || 0; } catch { return 0; } };

export default function Pustaka() {
  const [buka, setBuka] = useState(null);
  if (buka) return <Pembaca b={buka} tutup={() => setBuka(null)} />;
  return <>
    <h2>Pustaka</h2>
    <p className="kecil">Buku bacaan untuk pengurus dan jamaah. Klik buku untuk membaca langsung di aplikasi, atau unduh PDF-nya.</p>
    {BUKU.map(b => {
      const t = bacaTanda(b.id);
      return <div key={b.id} className="kartu klik" onClick={() => setBuka(b)} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <div style={{ width: 54, height: 72, borderRadius: 8, background: 'linear-gradient(135deg,var(--hijau),var(--hijau2))', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 26, flex: 'none' }}>📖</div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <b>{b.judul}</b>
          <div className="kecil">{b.penulis} · {b.terbit}</div>
          <div className="kecil">{b.bab.length} bab{t ? ` · terakhir dibaca hal. ${t}` : ''}</div>
        </div>
      </div>;
    })}
  </>;
}

function Pembaca({ b, tutup }) {
  const a = useApp();
  const kanvas = useRef(), luar = useRef(), tugas = useRef();
  const [doc, setDoc] = useState(null);
  const [hal, setHal] = useState(() => bacaTanda(b.id) || 1);
  const [zoom, setZoom] = useState(1);
  const [err, setErr] = useState('');
  const [isi, setIsi] = useState(false);

  useEffect(() => {
    let hidup = true;
    muatPdfJs().then(lib => lib.getDocument(b.file).promise).then(d => hidup && setDoc(d)).catch(e => hidup && setErr(e.message || 'Gagal membuka buku'));
    return () => { hidup = false; };
  }, [b.file]);

  useEffect(() => {
    if (!doc) return;
    let hidup = true;
    (async () => {
      const p = await doc.getPage(hal);
      if (!hidup || !kanvas.current) return;
      const lebar = (luar.current?.clientWidth || 360) * zoom;
      const v1 = p.getViewport({ scale: 1 });
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const vp = p.getViewport({ scale: (lebar / v1.width) * dpr });
      const c = kanvas.current;
      c.width = vp.width; c.height = vp.height;
      c.style.width = lebar + 'px'; c.style.height = (vp.height / dpr) + 'px';
      tugas.current?.cancel?.();
      tugas.current = p.render({ canvasContext: c.getContext('2d'), viewport: vp });
      await tugas.current.promise.catch(() => {});
    })();
    try { localStorage.setItem(KUNCI(b.id), String(hal)); } catch {}
    return () => { hidup = false; };
  }, [doc, hal, zoom, b.id]);

  const n = doc?.numPages || 0;
  const ke = h => { const x = Math.max(1, Math.min(n || 1, h)); setHal(x); setIsi(false); window.scrollTo(0, 0); };
  const halBuku = hal - b.geser;
  const babNow = [...b.bab].reverse().find(([, p]) => p <= halBuku);

  // geser kiri/kanan di layar = ganti halaman
  const sentuh = useRef(null);
  const mulai = e => { sentuh.current = e.touches[0].clientX; };
  const akhir = e => {
    if (sentuh.current === null || zoom > 1) return;
    const dx = e.changedTouches[0].clientX - sentuh.current; sentuh.current = null;
    if (Math.abs(dx) > 60) ke(hal + (dx < 0 ? 1 : -1));
  };

  const nav = <div className="baris-flex" style={{ margin: '8px 0' }}>
    <button className="btn sek kecil" disabled={hal <= 1} onClick={() => ke(hal - 1)}>‹ Sebelum</button>
    <div className="spasi kecil" style={{ textAlign: 'center' }}>Hal. {hal} / {n || '…'}</div>
    <button className="btn sek kecil" disabled={!n || hal >= n} onClick={() => ke(hal + 1)}>Lanjut ›</button>
  </div>;

  return <>
    <div className="baris-flex"><button className="btn sek kecil" onClick={tutup}>‹ Kembali</button>
      <h2 className="spasi" style={{ margin: 0, fontSize: 17 }}>{b.judul}</h2></div>

    <div className="aksi" style={{ marginTop: 10, marginBottom: 0 }}>
      <button className="btn sek kecil" onClick={() => setIsi(!isi)}>☰ Daftar Isi</button>
      <button className="btn sek kecil" onClick={() => setZoom(z => z >= 2 ? 1 : z + 0.5)}>🔍 {zoom === 1 ? 'Perbesar' : zoom * 100 + '%'}</button>
      <a className="btn sek kecil" style={{ textDecoration: 'none' }} href={b.file} download onClick={() => a.toast('Mengunduh PDF…')}>⬇ Unduh PDF</a>
    </div>
    {babNow && <div className="kecil" style={{ marginTop: 6 }}>Sedang dibaca: <b>{babNow[0]}</b></div>}

    {isi && <div className="kartu" style={{ marginTop: 8 }}>
      {b.bab.map(([j, p]) => <div key={j} className="baris-flex klik" style={{ padding: '7px 0', borderBottom: '1px solid #0001', cursor: 'pointer' }} onClick={() => ke(p + b.geser)}>
        <span className="spasi">{j}</span><span className="kecil">hal. {p}</span></div>)}
    </div>}

    {nav}
    <div ref={luar} onTouchStart={mulai} onTouchEnd={akhir}
      style={{ width: '100%', overflowX: zoom > 1 ? 'auto' : 'hidden', background: '#fff', borderRadius: 10, boxShadow: '0 2px 10px #0002', minHeight: 300 }}>
      {err ? <div className="kartu kosong">{err}</div>
        : !doc ? <div className="loading">Membuka buku…</div>
          : <canvas ref={kanvas} style={{ display: 'block' }} />}
    </div>
    {nav}
    <p className="kecil" style={{ textAlign: 'center' }}>Geser layar ke kiri/kanan untuk ganti halaman. Halaman terakhir yang dibaca otomatis diingat.</p>
  </>;
}
