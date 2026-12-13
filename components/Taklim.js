'use client';
import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import { sb, q } from '@/lib/supabase';
import { BULAN_P, HARI, NAMA_DKM, hariIni, pesanError } from '@/lib/util';
import { Btn, Field, Loading, useApp, useLoad } from './ui';
import { Skala } from './Maklumat';

/* ====== Jadwal rutin taklim & pengajian + poster ====== */
const MASJID = NAMA_DKM.replace(/^DKM\s+/i, '');
const ALAMAT = 'Perumahan Villa Athaland Sindangmulya';
const URUT_HARI = [1, 2, 3, 4, 5, 6, 0];   // Senin dulu, Minggu terakhir
const BAWAAN = {
  nama: 'Pengajian', tema: '', pemateri: '', hari: 0, pekan: 0, waktu: "Ba'da Maghrib - Selesai", lokasi: MASJID,
  kutipan: 'Barang siapa menempuh jalan untuk mencari ilmu, Allah akan mudahkan baginya jalan menuju surga.', sumber: 'HR. Muslim',
  foto: null, foto_zoom: 1, foto_y: 30, warna: 'hijau', aktif: true
};
const KOLOM = Object.keys(BAWAAN);
const WARNA = { hijau: 'Hijau emas', navy: 'Navy emas', marun: 'Marun emas' };

export const IK_TAKLIM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6c3-1.5 7-1.5 10 1 3-2.5 7-2.5 10-1v13c-3-1.5-7-1.5-10 1-3-2.5-7-2.5-10-1zM12 7v14"/></svg>';
export const bolehAtur = a => a.punya('admin', 'ketum') || !!a.me?.boleh_maklumat;

const iso = d => d.toISOString().slice(0, 10);
// tanggal pertemuan berikutnya. pekan 0 = tiap pekan, 1..5 = hari itu yang ke-n dalam bulan
export function berikutnya(hari, pekan, dari = hariIni()) {
  const d0 = new Date(dari + 'T00:00:00Z');
  if (!pekan) { d0.setUTCDate(d0.getUTCDate() + ((hari - d0.getUTCDay() + 7) % 7)); return iso(d0); }
  for (let m = 0; m < 4; m++) {
    const awal = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + m, 1));
    const d = new Date(awal); d.setUTCDate(1 + ((hari - awal.getUTCDay() + 7) % 7) + (pekan - 1) * 7);
    if (d.getUTCMonth() === awal.getUTCMonth() && iso(d) >= dari) return iso(d);
  }
  return null;
}
const tglTeks = s => { const d = new Date(s + 'T00:00:00Z'); return `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN_P[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const teksJadwal = x => 'Setiap ' + HARI[x.hari] + (x.pekan ? ' pekan ke-' + x.pekan : '');
const urutkan = list => [...list].sort((p, r) => (p.pekan || 0) - (r.pekan || 0) || URUT_HARI.indexOf(p.hari) - URUT_HARI.indexOf(r.hari) || p.id - r.id);

async function kecilkanFoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('File bukan gambar')); i.src = url; });
    const s = Math.min(1, 900 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } finally { URL.revokeObjectURL(url); }
}

async function gambar(el) {
  await document.fonts?.ready;
  const opsi = { pixelRatio: 1, cacheBust: true };
  await toPng(el, opsi);                        // render pertama: memanaskan font & gambar (Safari/iPhone)
  return toPng(el, opsi);
}
function useBagikan(judul) {
  const a = useApp();
  const unduh = async (el, nama) => {
    const url = await gambar(el);
    const x = document.createElement('a'); x.href = url; x.download = nama; x.click();
    a.toast('Gambar diunduh');
  };
  const bagikan = async (el, nama) => {
    const url = await gambar(el);
    const file = new File([await (await fetch(url)).blob()], nama, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: judul }); } catch (e) { if (e.name !== 'AbortError') throw e; }
    } else {
      const x = document.createElement('a'); x.href = url; x.download = nama; x.click();
      a.toast('HP/browser ini tidak bisa langsung share, gambar diunduh');
    }
  };
  return { unduh, bagikan };
}
const namaFile = s => (s || 'kajian').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function Taklim() {
  const a = useApp();
  const [buka, setBuka] = useState(null);   // { mode: 'form'|'poster'|'semua', x }
  const s = useLoad(() => q(sb().from('taklim').select('*').order('id')), [a.refreshKey]);
  const tutup = () => { setBuka(null); a.refresh(); };

  if (buka?.mode === 'form') return <Form awal={buka.x} tutup={tutup} />;
  if (buka?.mode === 'poster') return <HalPoster x={buka.x} tutup={() => setBuka(null)} ubah={() => setBuka({ mode: 'form', x: buka.x })} />;
  if (buka?.mode === 'semua') return <HalSemua list={urutkan((s.data || []).filter(x => x.aktif))} tutup={() => setBuka(null)} />;
  if (!s.data) return <><h2>Taklim &amp; Pengajian</h2>{s.err?.includes('taklim') ? <div className="kartu kosong">Tabel belum ada. Jalankan dulu SQL <b>010_taklim.sql</b> di Supabase.</div> : <Loading s={s} />}</>;

  const aktif = urutkan(s.data.filter(x => x.aktif)), arsip = s.data.filter(x => !x.aktif);
  const boleh = bolehAtur(a);
  return <>
    <h2>Taklim &amp; Pengajian</h2>
    <p className="kecil">Jadwal rutin kajian di masjid. Klik salah satu jadwal untuk membuat poster, lalu unduh atau bagikan ke WA.{!boleh && ' Yang bisa menambah / mengubah jadwal hanya Admin, Ketum, dan pengurus yang ditunjuk untuk maklumat.'}</p>
    <div className="aksi" style={{ marginTop: 0, marginBottom: 10 }}>
      {boleh && <button className="btn" onClick={() => setBuka({ mode: 'form', x: { ...BAWAAN } })}>+ Tambah Jadwal</button>}
      <button className="btn sek" disabled={!aktif.length} onClick={() => setBuka({ mode: 'semua' })}>Poster Jadwal Lengkap</button>
    </div>
    {aktif.map(x => <KartuKajian key={x.id} x={x} onClick={() => setBuka({ mode: 'poster', x })} />)}
    {!aktif.length && <div className="kartu kosong">{boleh ? 'Belum ada jadwal. Klik "+ Tambah Jadwal".' : 'Belum ada jadwal kajian.'}</div>}
    {arsip.length > 0 && boleh && <p className="kecil">{arsip.length} jadwal nonaktif disembunyikan.{' '}
      <a href="#" onClick={e => { e.preventDefault(); a.openModal('Jadwal Nonaktif', <>{arsip.map(x =>
        <KartuKajian key={x.id} x={x} onClick={() => { a.closeModal(); setBuka({ mode: 'form', x }); }} />)}</>); }}>Lihat</a></p>}
  </>;
}

function KartuKajian({ x, onClick }) {
  const n = berikutnya(x.hari, x.pekan);
  return <div className="kartu klik" onClick={onClick} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
    {x.foto ? <img src={x.foto} alt="" style={{ width: 54, height: 54, borderRadius: 12, objectFit: 'cover', flex: 'none' }} />
      : <div style={{ width: 54, height: 54, borderRadius: 12, background: 'var(--hijau-muda)', color: 'var(--hijau)', display: 'grid', placeItems: 'center', fontSize: 24, flex: 'none' }}>📖</div>}
    <div style={{ minWidth: 0, flex: 1 }}>
      <b>{x.nama}{x.tema ? ' · ' + x.tema : ''}</b>
      <div className="kecil">{teksJadwal(x)} · {x.waktu}</div>
      <div className="kecil">{x.pemateri || 'Pemateri belum diisi'}{n && x.aktif ? ' · berikutnya ' + tglTeks(n) : ''}</div>
    </div>
  </div>;
}

function Form({ awal, tutup }) {
  const a = useApp();
  const [f, setF] = useState(() => { const o = {}; KOLOM.forEach(k => o[k] = awal[k] ?? BAWAAN[k]); return { ...o, id: awal.id }; });
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const [lihat, setLihat] = useState(false);

  const pilihFoto = async e => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try { set('foto', await kecilkanFoto(file)); } catch (err) { a.toast(pesanError(err), true); }
  };
  const simpan = async () => {
    if (!f.nama.trim()) throw new Error('Nama acara wajib diisi');
    if (!f.tema.trim()) throw new Error('Tema kajian wajib diisi');
    const p = {};
    KOLOM.forEach(k => { p[k] = typeof f[k] === 'string' ? f[k].trim() : f[k]; });
    p.hari = +p.hari; p.pekan = +p.pekan; p.foto_zoom = +p.foto_zoom; p.foto_y = +p.foto_y;
    if (f.id) await q(sb().from('taklim').update({ ...p, diubah_by: a.me.id, diubah_at: new Date().toISOString() }).eq('id', f.id).select('id'));
    else await q(sb().from('taklim').insert({ ...p, dibuat_by: a.me.id }).select('id'));
    a.toast('Jadwal tersimpan'); tutup();
  };
  const hapus = async () => {
    if (!confirm('Hapus jadwal ' + f.nama + ' ' + f.tema + '? Kalau hanya libur sementara, cukup hilangkan centang "Aktif".')) return;
    await q(sb().from('taklim').delete().eq('id', f.id).select('id'));
    a.toast('Jadwal dihapus'); tutup();
  };

  return <>
    <div className="baris-flex"><button className="btn sek kecil" onClick={tutup}>‹ Kembali</button>
      <h2 className="spasi" style={{ margin: 0 }}>{f.id ? 'Ubah Jadwal' : 'Tambah Jadwal'}</h2></div>
    <div className="kartu" style={{ marginTop: 10 }}>
      <Field id="tNama" label="Nama acara" list="dlTNama" placeholder="Pengajian / Kajian / Majelis Taklim" value={f.nama} onChange={e => set('nama', e.target.value)} />
      <datalist id="dlTNama">{['Pengajian', 'Kajian Rutin', 'Majelis Taklim', 'Tahsin', 'Yasinan & Tahlil'].map(x => <option key={x} value={x} />)}</datalist>
      <Field id="tTema" label="Tema kajian" placeholder="Aqidah Akhlak" value={f.tema} onChange={e => set('tema', e.target.value)} />
      <Field id="tPemateri" label="Nama pemateri" placeholder="Ust. ..." value={f.pemateri} onChange={e => set('pemateri', e.target.value)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div><label className="f" htmlFor="tHari">Hari</label>
          <select className="f" id="tHari" value={f.hari} onChange={e => set('hari', +e.target.value)}>
            {URUT_HARI.map(h => <option key={h} value={h}>{HARI[h]}</option>)}</select></div>
        <div><label className="f" htmlFor="tPekan">Pekan</label>
          <select className="f" id="tPekan" value={f.pekan} onChange={e => set('pekan', +e.target.value)}>
            <option value={0}>Setiap pekan</option>{[1, 2, 3, 4, 5].map(p => <option key={p} value={p}>Pekan ke-{p}</option>)}</select></div>
      </div>
      <div className="kecil">{teksJadwal(f)}. Pertemuan berikutnya: <b>{(() => { const n = berikutnya(f.hari, f.pekan); return n ? tglTeks(n) : '-'; })()}</b>
        {f.pekan > 0 && <> (pekan ke-{f.pekan} = hari {HARI[f.hari]} ke-{f.pekan} dalam bulan itu)</>}</div>
      <Field id="tWaktu" label="Waktu" list="dlTWaktu" value={f.waktu} onChange={e => set('waktu', e.target.value)} />
      <datalist id="dlTWaktu">{["Ba'da Maghrib - Selesai", "Ba'da Isya - Selesai", "Ba'da Subuh - Selesai", "Ba'da Ashar - Selesai", '08.00 WIB - Selesai'].map(x => <option key={x} value={x} />)}</datalist>
      <Field id="tLokasi" label="Lokasi" value={f.lokasi} onChange={e => set('lokasi', e.target.value)} />
      <label className="f"><input type="checkbox" checked={f.aktif} onChange={e => set('aktif', e.target.checked)} /> Aktif (tampil di daftar & poster jadwal lengkap)</label>
    </div>

    <div className="kartu">
      <b>Foto pemateri</b>
      <div className="kecil">Pakai foto setengah badan, wajah menghadap depan. Foto otomatis diperkecil sebelum disimpan.</div>
      <div className="aksi" style={{ marginTop: 8 }}>
        <label className="btn sek kecil" style={{ cursor: 'pointer' }}>{f.foto ? 'Ganti Foto' : 'Pilih Foto'}
          <input type="file" accept="image/*" onChange={pilihFoto} style={{ display: 'none' }} /></label>
        {f.foto && <button className="btn merah-sek kecil" onClick={() => set('foto', null)}>Hapus Foto</button>}
      </div>
      {f.foto && <>
        <label className="f" htmlFor="tZoom">Perbesar foto ({Math.round(f.foto_zoom * 100)}%)</label>
        <input id="tZoom" type="range" min="1" max="2" step="0.05" value={f.foto_zoom} onChange={e => set('foto_zoom', +e.target.value)} style={{ width: '100%' }} />
        <label className="f" htmlFor="tY">Geser foto atas / bawah</label>
        <input id="tY" type="range" min="0" max="100" step="1" value={f.foto_y} onChange={e => set('foto_y', +e.target.value)} style={{ width: '100%' }} />
      </>}
    </div>

    <div className="kartu">
      <b>Tampilan poster</b>
      <label className="f" htmlFor="tWarna">Warna</label>
      <select className="f" id="tWarna" value={f.warna} onChange={e => set('warna', e.target.value)}>
        {Object.entries(WARNA).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <label className="f" htmlFor="tKutip">Kutipan (ayat / hadits) di bagian bawah</label>
      <textarea className="f" id="tKutip" rows={3} value={f.kutipan} onChange={e => set('kutipan', e.target.value)} />
      <Field id="tSumber" label="Sumber kutipan" placeholder="HR. Muslim" value={f.sumber} onChange={e => set('sumber', e.target.value)} />
    </div>

    <div className="aksi" style={{ marginTop: 0, marginBottom: 10 }}>
      <Btn onClick={simpan}>Simpan</Btn>
      <button className="btn sek" onClick={() => setLihat(!lihat)}>{lihat ? 'Tutup Pratinjau' : 'Pratinjau Poster'}</button>
    </div>
    {lihat && <Skala><PosterKajian x={f} /></Skala>}
    {f.id && a.punya('admin', 'ketum') && <div className="aksi"><Btn className="btn merah-sek" onClick={hapus}>Hapus Jadwal Ini</Btn></div>}
  </>;
}

function HalPoster({ x, tutup, ubah }) {
  const a = useApp();
  const el = useRef();
  const n = berikutnya(x.hari, x.pekan);
  const [pakaiTgl, setPakaiTgl] = useState(false);
  const [tanggal, setTanggal] = useState(n || hariIni());
  const { unduh, bagikan } = useBagikan('Jadwal ' + x.nama);
  const nama = `poster-${namaFile(x.nama + ' ' + x.tema)}${pakaiTgl ? '-' + tanggal : ''}.png`;
  return <>
    <div className="baris-flex"><button className="btn sek kecil" onClick={tutup}>‹ Kembali</button>
      <h2 className="spasi" style={{ margin: 0 }}>Poster {x.tema || x.nama}</h2>
      {bolehAtur(a) && <button className="btn sek kecil" onClick={ubah}>Ubah</button>}</div>
    <div className="kartu" style={{ marginTop: 10 }}>
      <label className="f"><input type="checkbox" checked={pakaiTgl} onChange={e => setPakaiTgl(e.target.checked)} /> Cantumkan tanggal pertemuan (untuk pengumuman pekan ini)</label>
      {pakaiTgl && <Field id="pTgl" label="Tanggal" type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} />}
    </div>
    <div className="aksi" style={{ marginTop: 0, marginBottom: 10 }}>
      <Btn onClick={() => unduh(el.current, nama)}>Unduh Gambar</Btn>
      <Btn className="btn emas" onClick={() => bagikan(el.current, nama)}>Bagikan ke WA</Btn>
    </div>
    <Skala><PosterKajian ref={el} x={x} tanggal={pakaiTgl && tanggal ? tanggal : null} /></Skala>
  </>;
}

function HalSemua({ list, tutup }) {
  const el = useRef();
  const [warna, setWarna] = useState('hijau');
  const { unduh, bagikan } = useBagikan('Jadwal Taklim & Pengajian');
  return <>
    <div className="baris-flex"><button className="btn sek kecil" onClick={tutup}>‹ Kembali</button>
      <h2 className="spasi" style={{ margin: 0 }}>Poster Jadwal Lengkap</h2></div>
    <div className="kartu" style={{ marginTop: 10 }}>
      <label className="f" htmlFor="sWarna">Warna</label>
      <select className="f" id="sWarna" value={warna} onChange={e => setWarna(e.target.value)}>
        {Object.entries(WARNA).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <div className="kecil">Berisi semua jadwal yang aktif, urut dari kajian mingguan lalu pekan ke-1 s/d ke-5.</div>
    </div>
    <div className="aksi" style={{ marginTop: 0, marginBottom: 10 }}>
      <Btn onClick={() => unduh(el.current, 'jadwal-taklim-pengajian.png')}>Unduh Gambar</Btn>
      <Btn className="btn emas" onClick={() => bagikan(el.current, 'jadwal-taklim-pengajian.png')}>Bagikan ke WA</Btn>
    </div>
    <Skala><PosterSemua ref={el} list={list} warna={warna} /></Skala>
  </>;
}

/* ---------- hiasan poster (SVG) ---------- */
function Pola() {
  return <svg width="1080" height="100%" style={{ position: 'absolute', inset: 0, height: '100%' }} aria-hidden="true">
    <defs><pattern id="tkPola" width="90" height="90" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#f2c45a" strokeWidth="1.4" opacity=".13">
        <rect x="25" y="25" width="40" height="40" /><rect x="25" y="25" width="40" height="40" transform="rotate(45 45 45)" />
        <circle cx="45" cy="45" r="9" /><path d="M0 45h16M74 45h16M45 0v16M45 74v16" /></g></pattern></defs>
    <rect width="100%" height="100%" fill="url(#tkPola)" />
  </svg>;
}
function Lentera({ x, tali }) {
  return <svg width="96" height={tali + 190} viewBox={`0 0 96 ${tali + 190}`} style={{ position: 'absolute', top: 0, left: x }} aria-hidden="true">
    <defs><radialGradient id={'tkNyala' + x}><stop offset="0" stopColor="#fff7d1" /><stop offset=".45" stopColor="#ffd36b" /><stop offset="1" stopColor="#ffb52e" stopOpacity="0" /></radialGradient></defs>
    <path d={`M48 0V${tali}`} stroke="#f2c45a" strokeWidth="3" />
    <g transform={`translate(0 ${tali})`}>
      <circle cx="48" cy="98" r="64" fill={`url(#tkNyala${x})`} opacity=".55" />
      <path d="M48 0l10 10H38z" fill="#f2c45a" />
      <path d="M26 22q22-16 44 0l4 12H22z" fill="#f2c45a" />
      <rect x="22" y="34" width="52" height="8" rx="2" fill="#b8862b" />
      <path d="M26 42h44l6 26-6 70H26l-6-70z" fill="#ffe7a0" stroke="#f2c45a" strokeWidth="5" />
      <path d="M48 42v96M26 68h44M23 104h50" stroke="#b8862b" strokeWidth="3" />
      <path d="M48 76q-9 13 0 22q9-9 0-22z" fill="#fff" opacity=".9" />
      <rect x="20" y="138" width="56" height="9" rx="2" fill="#f2c45a" />
      <path d="M30 147h36l-10 16H40z" fill="#b8862b" />
      <path d="M48 163v18" stroke="#f2c45a" strokeWidth="3" /><circle cx="48" cy="184" r="5" fill="#f2c45a" />
    </g>
  </svg>;
}
function Masjid({ style }) {
  return <svg viewBox="0 0 600 240" style={style} aria-hidden="true">
    <g fill="#f2c45a">
      <rect x="40" y="60" width="26" height="180" /><path d="M36 60h34l-17-40z" /><circle cx="53" cy="14" r="5" />
      <rect x="534" y="60" width="26" height="180" /><path d="M530 60h34l-17-40z" /><circle cx="547" cy="14" r="5" />
      <path d="M180 240V150q120-150 240 0v90z" /><rect x="290" y="0" width="6" height="34" /><path d="M293 30q-14 0-14 14h28q0-14-14-14z" />
      <path d="M100 240v-60q40-50 80 0v60zM420 240v-60q40-50 80 0v60z" />
      <rect x="80" y="200" width="440" height="40" />
    </g>
  </svg>;
}
const Ikon = {
  kal: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M7 14h2M11 14h2M15 14h2M7 17h2M11 17h2" /></svg>,
  jam: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  org: <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>,
  buku: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 5c3-1.5 7-1.5 10 1 3-2.5 7-2.5 10-1v14c-3-1.5-7-1.5-10 1-3-2.5-7-2.5-10-1zM12 6v14" /></svg>,
  lok: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></svg>
};

const CSS = `
.tk{--emas:#f2c45a;--emas-tua:#b8862b;--krem:#fff8e6;width:1080px;position:relative;overflow:hidden;color:#fff;
  font-family:"Plus Jakarta Sans",system-ui,sans-serif;line-height:1.2}
.tk.w-hijau{--bg1:#0f5c35;--bg2:#062e1a;--pita:#0a4527}
.tk.w-navy{--bg1:#283272;--bg2:#121838;--pita:#1c2452}
.tk.w-marun{--bg1:#7a1f2b;--bg2:#3a0c13;--pita:#5c1520}
.tk{background:radial-gradient(ellipse at 50% 30%,var(--bg1),var(--bg2) 75%)}
.tk-bingkai{position:absolute;inset:22px;border:3px solid var(--emas);border-radius:34px;pointer-events:none}
.tk-bingkai:after{content:"";position:absolute;inset:8px;border:1.5px solid var(--emas);border-radius:28px;opacity:.5}
.tk-kepala{position:relative;margin:58px auto 0;width:760px;text-align:center;background:var(--pita);border:3px solid var(--emas);
  border-radius:120px 120px 26px 26px;padding:26px 30px 22px;box-shadow:0 10px 30px #0006}
.tk-kepala b{display:block;font-size:46px;font-weight:800;letter-spacing:2px;text-transform:uppercase}
.tk-kepala span{display:block;font-size:22px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--emas);margin-top:4px}
.tk-pita{display:inline-flex;align-items:center;gap:16px;background:var(--pita);border:2.5px solid var(--emas);border-radius:14px;
  padding:10px 30px;font-size:32px;font-weight:800;letter-spacing:5px;text-transform:uppercase}
.tk-pita i{color:var(--emas);font-style:normal;font-size:24px}
.tk-strip{display:flex;background:var(--pita);border:2.5px solid var(--emas);border-radius:22px;overflow:hidden}
.tk-strip>div{flex:1;display:flex;align-items:center;gap:18px;padding:20px 26px}
.tk-strip>div+div{border-left:2.5px solid var(--emas)}
.tk-strip svg{width:58px;height:58px;color:var(--emas);flex:none}
.tk-strip b{font-size:30px;font-weight:800;text-transform:uppercase;line-height:1.15}
.tk-baris{display:flex;align-items:center;background:var(--krem);border-radius:16px;overflow:hidden;color:#1d2a22;border:2px solid var(--emas)}
.tk-baris+.tk-baris{margin-top:12px}
.tk-baris .ik{width:76px;align-self:stretch;display:grid;place-items:center;background:var(--pita);color:var(--emas)}
.tk-baris .ik svg{width:36px;height:36px}
.tk-baris span{width:240px;padding:16px 0 16px 24px;font-size:26px;font-weight:600;color:#4a5a50}
.tk-baris b{flex:1;font-size:29px;font-weight:800;padding:14px 20px 14px 0}
.tk-kutip{flex:1;border:2.5px solid var(--emas);border-radius:22px;background:#0000002e;padding:24px 30px;text-align:center;position:relative}
.tk-kutip .q{display:block;font-size:25px;font-style:italic;font-weight:500;line-height:1.4}
.tk-kutip small{display:block;font-size:21px;color:var(--emas);margin-top:8px;font-weight:600}
.tk-lencana{width:210px;flex:none;text-align:center;background:var(--pita);border:3px solid var(--emas);border-radius:110px 110px 24px 24px;
  padding:26px 12px 20px;display:flex;flex-direction:column;justify-content:center}
.tk-lencana b{display:block;font-size:34px;font-weight:800;color:var(--emas)}
.tk-lencana span{display:block;font-size:20px;font-weight:800;text-transform:uppercase;margin-top:4px;line-height:1.2}
.tk-tgl{position:absolute;left:44px;top:12px;transform:rotate(-3deg);background:var(--emas);color:var(--bg2);font-size:26px;font-weight:800;
  padding:10px 22px;border-radius:12px;box-shadow:0 6px 16px #0006;white-space:nowrap}
.tk-jd{display:flex;align-items:stretch;background:var(--krem);color:#1d2a22;border:2px solid var(--emas);border-radius:20px;overflow:hidden}
.tk-jd+.tk-jd{margin-top:16px}
.tk-jd .kiri{width:230px;flex:none;background:var(--pita);color:#fff;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:16px;text-align:center}
.tk-jd .kiri b{font-size:36px;font-weight:800;color:var(--emas);text-transform:uppercase}
.tk-jd .kiri span{font-size:21px;font-weight:700;margin-top:2px}
.tk-jd .tgh{flex:1;padding:16px 24px;min-width:0}
.tk-jd .tgh b{display:block;font-size:31px;font-weight:800;line-height:1.15}
.tk-jd .tgh span{display:block;font-size:23px;color:#4a5a50;font-weight:600;margin-top:4px}
`;

const ukur = (s, besar, langkah) => { const n = (s || '').length; for (const [batas, px] of langkah) if (n <= batas) return px; return besar; };

export function PosterKajian({ x, tanggal, ref }) {
  const bulanan = x.pekan > 0;
  const fNama = ukur(x.nama, 64, [[10, 118], [14, 96], [20, 78]]);
  const fTema = ukur(x.tema, 44, [[10, 88], [13, 74], [16, 60], [22, 50]]);
  return <>
    <style>{CSS}</style>
    <div ref={ref} className={'tk w-' + (x.warna || 'hijau')} style={{ height: 1440, display: 'flex', flexDirection: 'column' }}>
      <Pola />
      <Masjid style={{ position: 'absolute', left: 40, top: 560, width: 620, opacity: .14 }} />
      <div className="tk-bingkai" />
      <Lentera x={40} tali={40} /><Lentera x={944} tali={40} />

      <div className="tk-kepala"><b>{MASJID}</b><span>{ALAMAT}</span></div>

      <div style={{ position: 'relative', display: 'flex', gap: 24, padding: '34px 64px 0', height: 590, flex: 'none' }}>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          {x.foto && <img src="/logo-masjid-jamie-jelas.png" alt="" style={{ width: 116, height: 116, objectFit: 'contain', background: '#fff', borderRadius: '50%', padding: 8, border: '4px solid var(--emas)', marginBottom: 16 }} />}
          <div className="tk-pita" style={{ fontSize: 28 }}><i>✦</i>HADIRILAH<i>✦</i></div>
          <div style={{ fontSize: fNama, fontWeight: 800, lineHeight: 1, marginTop: 18, textShadow: '0 4px 0 var(--bg2), 0 8px 24px #000a', letterSpacing: -1 }}>{x.nama}</div>
          <div style={{ fontSize: fTema, fontWeight: 800, lineHeight: 1.05, marginTop: 10, color: 'var(--emas)', textTransform: 'uppercase', textShadow: '0 4px 0 #5b3d06, 0 8px 22px #000a', overflowWrap: 'break-word' }}>{x.tema || 'Tema Kajian'}</div>
          <div className="tk-pita" style={{ marginTop: 24 }}><i>✦</i>{bulanan ? 'Rutin Bulanan' : 'Rutin Mingguan'}<i>✦</i></div>
        </div>
        <div style={{ width: 380, flex: 'none', position: 'relative' }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '200px 200px 28px 28px', border: '6px solid var(--emas)', overflow: 'hidden',
            background: 'linear-gradient(#ffffff22,#00000033)', boxShadow: '0 14px 40px #0008' }}>
            {x.foto
              ? <img src={x.foto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: `50% ${x.foto_y ?? 30}%`, transform: `scale(${x.foto_zoom || 1})`, transformOrigin: `50% ${x.foto_y ?? 30}%` }} />
              : <div style={{ height: '100%', display: 'grid', placeItems: 'center' }}>
                  <img src="/logo-masjid-jamie-jelas.png" alt="" style={{ width: 280, height: 280, objectFit: 'contain', background: '#fff', borderRadius: '50%', padding: 16 }} /></div>}
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 120, background: 'linear-gradient(transparent, var(--bg2))' }} />
          </div>
          {x.pemateri && <div style={{ position: 'absolute', left: -10, right: -10, bottom: -22, background: 'var(--emas)', color: 'var(--bg2)', borderRadius: 14,
            textAlign: 'center', padding: '10px 12px', fontSize: ukur(x.pemateri, 24, [[18, 32], [26, 28]]), fontWeight: 800, boxShadow: '0 6px 18px #0007' }}>{x.pemateri}</div>}
        </div>
      </div>

      <div style={{ position: 'relative', padding: '50px 64px 0' }}>
        <div className="tk-strip">
          <div>{Ikon.kal}<b>Setiap {HARI[x.hari]}{bulanan && <><br />Pekan ke-{x.pekan}</>}</b></div>
          <div>{Ikon.jam}<b>{x.waktu}</b></div>
        </div>
        {tanggal && <div className="tk-tgl">{tglTeks(tanggal)}</div>}
      </div>

      <div style={{ position: 'relative', padding: '22px 64px 0' }}>
        {x.pemateri && <div className="tk-baris"><div className="ik">{Ikon.org}</div><span>Nama Pemateri</span><b>: {x.pemateri}</b></div>}
        <div className="tk-baris"><div className="ik">{Ikon.buku}</div><span>Tema Kajian</span><b>: {x.tema || '-'}</b></div>
        <div className="tk-baris"><div className="ik">{Ikon.lok}</div><span>Lokasi</span><b>: {x.lokasi || MASJID}</b></div>
      </div>

      <div style={{ position: 'relative', margin: 'auto 64px 60px', paddingTop: 22, display: 'flex', gap: 22, alignItems: 'stretch' }}>
        <div className="tk-kutip" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          {x.kutipan ? <><span className="q">“{x.kutipan}”</span>{x.sumber && <small>({x.sumber})</small>}</> : <span className="q">“Mari makmurkan masjid dengan menuntut ilmu”</span>}
        </div>
        <div className="tk-lencana"><b>DKM</b><span>{MASJID}</span></div>
      </div>
    </div>
  </>;
}

export function PosterSemua({ list, warna, ref }) {
  const tinggi = Math.max(1350, 640 + list.length * 152);
  return <>
    <style>{CSS}</style>
    <div ref={ref} className={'tk w-' + warna} style={{ height: tinggi }}>
      <Pola />
      <Masjid style={{ position: 'absolute', left: 240, top: 250, width: 600, opacity: .12 }} />
      <div className="tk-bingkai" />
      <Lentera x={40} tali={40} /><Lentera x={944} tali={40} />
      <div className="tk-kepala"><b>{MASJID}</b><span>{ALAMAT}</span></div>
      <div style={{ position: 'relative', textAlign: 'center', marginTop: 40 }}>
        <div className="tk-pita" style={{ fontSize: 28 }}><i>✦</i>HADIRILAH<i>✦</i></div>
        <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1, marginTop: 20, textShadow: '0 4px 0 var(--bg2), 0 8px 24px #000a' }}>Jadwal Rutin</div>
        <div style={{ fontSize: 56, fontWeight: 800, marginTop: 8, color: 'var(--emas)', textTransform: 'uppercase', textShadow: '0 4px 0 #5b3d06, 0 8px 22px #000a' }}>Taklim &amp; Pengajian</div>
      </div>
      <div style={{ position: 'relative', padding: '44px 64px 0' }}>
        {list.map(x => <div className="tk-jd" key={x.id}>
          <div className="kiri"><b>{HARI[x.hari]}</b><span>{x.pekan ? 'Pekan ke-' + x.pekan : 'Setiap pekan'}</span></div>
          <div className="tgh"><b>{x.nama}{x.tema ? ': ' + x.tema : ''}</b>
            <span>{x.pemateri ? x.pemateri + ' · ' : ''}{x.waktu}</span></div>
        </div>)}
        {!list.length && <div className="tk-jd"><div className="tgh"><b>Belum ada jadwal</b></div></div>}
      </div>
      <div style={{ position: 'absolute', left: 64, right: 64, bottom: 60, display: 'flex', gap: 22 }}>
        <div className="tk-kutip" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span className="q">“Barang siapa menempuh jalan untuk mencari ilmu, Allah akan mudahkan baginya jalan menuju surga.”</span><small>(HR. Muslim)</small>
        </div>
        <div className="tk-lencana"><b>DKM</b><span>{MASJID}</span></div>
      </div>
    </div>
  </>;
}
