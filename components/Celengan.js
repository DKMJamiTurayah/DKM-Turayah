'use client';
import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import { BULAN_P, HARI, NAMA_DKM, hariIni, pesanError } from '@/lib/util';
import { Btn, Field, useApp } from './ui';
import { Skala } from './Maklumat';

/* ====== Pengumuman Celengan Masjid Keliling: poster + teks WA ====== */
const MASJID = NAMA_DKM.replace(/^DKM\s+/i, '');
const PERUMAHAN = 'Villa Athaland';
const SEMUA_BLOK = ['A', 'B', 'C', 'D', 'E'];
const WARNA = { hijau: 'Hijau emas', navy: 'Navy emas', marun: 'Marun emas' };

export const IK_CELENGAN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 11a7 6 0 0 1 13-2h2v4h-2a7 6 0 0 1-3 3v3h-3v-2h-2v2H7v-3a6 6 0 0 1-2-5z"/><path d="M10 7h4M16 11h.01"/></svg>';

const iso = d => d.toISOString().slice(0, 10);
const besok = () => { const d = new Date(hariIni() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return iso(d); };
const tglTeks = s => { const d = new Date(s + 'T00:00:00Z'); return `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN_P[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const waktuHari = jam => { const h = +jam.slice(0, 2); return h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam'; };
export const gabungBlok = b => {
  if (b.length === SEMUA_BLOK.length) return 'Semua Blok (A – E)';
  if (b.length === 1) return 'Blok ' + b[0];
  return 'Blok ' + b.slice(0, -1).join(', ') + ' & ' + b[b.length - 1];
};

function teksWA({ tanggal, jam, blok }) {
  const kapan = tanggal === besok() ? `besok ${waktuHari(jam)}, ${tglTeks(tanggal)}`
    : tanggal === hariIni() ? `hari ini, ${tglTeks(tanggal)}` : tglTeks(tanggal);
  return `Assalamu'alaikum Wr. Wb.
Teriring do'a semoga kita semua senantiasa berada dalam kesehatan & keberkahan, Aamiin 🤲🤲

Selanjutnya, izin kami menginformasikan Insya Allah ${kapan} pukul ${jam} WIB, kami dari pengurus ${NAMA_DKM} ${PERUMAHAN} akan mengkoordinir Celengan Masjid ke *${gabungBlok(blok)}*.

Demikian informasi ini kami sampaikan, semoga infak yang diberikan menjadi amal jariyah yang pahalanya terus mengalir, Aamiin 🤲

Atas perhatiannya kami ucapkan terima kasih.

Wassalamu'alaikum Wr. Wb. 🙏🙏`;
}

async function gambar(el) {
  await document.fonts?.ready;
  const opsi = { pixelRatio: 1, cacheBust: true };
  await toPng(el, opsi);                        // render pertama: memanaskan font & gambar (Safari/iPhone)
  return toPng(el, opsi);
}

export default function Celengan() {
  const a = useApp();
  const el = useRef();
  const [tanggal, setTanggal] = useState(besok());
  const [jam, setJam] = useState('08.00');
  const [blok, setBlok] = useState([]);
  const [warna, setWarna] = useState('hijau');
  const [teks, setTeks] = useState(null);       // null = otomatis mengikuti isian
  const [sibuk, setSibuk] = useState(false);

  const urut = blok.slice().sort();
  const isi = { tanggal, jam, blok: urut };
  const teksAkhir = teks ?? (urut.length ? teksWA(isi) : '');
  const ganti = f => (...x) => { f(...x); setTeks(null); };
  const pilih = ganti(b => setBlok(x => x.includes(b) ? x.filter(y => y !== b) : [...x, b]));
  const nama = `celengan-${urut.join('')}-${tanggal}.png`.toLowerCase();

  const cek = () => { if (!urut.length) { a.toast('Pilih dulu bloknya', true); return false; } return true; };
  const salin = async () => {
    if (!cek()) return;
    try { await navigator.clipboard.writeText(teksAkhir); a.toast('Teks disalin, tinggal tempel di WA'); }
    catch { a.toast('Tidak bisa menyalin otomatis, salin manual dari kotak teks', true); }
  };
  const jalan = async fn => {
    if (!cek()) return;
    setSibuk(true);
    try { await fn(await gambar(el.current)); } catch (e) { a.toast(pesanError(e), true); } finally { setSibuk(false); }
  };
  const unduh = () => jalan(url => { const t = document.createElement('a'); t.href = url; t.download = nama; t.click(); a.toast('Gambar diunduh'); });
  const bagikan = () => jalan(async url => {
    const file = new File([await (await fetch(url)).blob()], nama, { type: 'image/png' });
    try { await navigator.clipboard?.writeText(teksAkhir); } catch {}
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: teksAkhir }); } catch (e) { if (e.name !== 'AbortError') throw e; }
    } else {
      const t = document.createElement('a'); t.href = url; t.download = nama; t.click();
      a.toast('HP/browser ini tidak bisa langsung share. Gambar diunduh & teks sudah disalin');
    }
  });

  return <>
    <h2>Celengan Keliling</h2>
    <p className="kecil">Pilih tanggal, jam, dan blok. Poster dan teks pengumuman WA dibuat otomatis, tinggal bagikan ke grup warga.</p>

    <div className="kartu">
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 10 }}>
        <Field id="cTgl" label="Tanggal" type="date" value={tanggal} onChange={e => ganti(setTanggal)(e.target.value)} />
        <Field id="cJam" label="Jam (WIB)" list="dlCJam" value={jam} onChange={e => ganti(setJam)(e.target.value)} />
      </div>
      <datalist id="dlCJam">{['07.00', '08.00', '09.00', '13.00', '16.00', "19.30"].map(v => <option key={v} value={v} />)}</datalist>
      <div className="kecil" style={{ marginTop: -4 }}>{tglTeks(tanggal)}</div>
      <label className="f" style={{ marginTop: 10 }}>Blok yang dikunjungi</label>
      <div className="chips">
        {SEMUA_BLOK.map(b => <button key={b} className={blok.includes(b) ? 'on' : ''} onClick={() => pilih(b)}>Blok {b}</button>)}
        <button className={blok.length === 5 ? 'on' : ''} onClick={ganti(() => setBlok(blok.length === 5 ? [] : [...SEMUA_BLOK]))}>Semua</button>
      </div>
      <label className="f" htmlFor="cWarna" style={{ marginTop: 10 }}>Warna poster</label>
      <select className="f" id="cWarna" value={warna} onChange={e => setWarna(e.target.value)}>
        {Object.entries(WARNA).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
    </div>

    <div className="kartu">
      <div className="baris-flex"><b className="spasi">Teks pengumuman WA</b>
        {teks !== null && <button className="btn sek kecil" onClick={() => setTeks(null)}>Kembalikan otomatis</button>}</div>
      <textarea className="f" rows={10} value={teksAkhir} placeholder="Pilih blok dulu, teks akan muncul otomatis" onChange={e => setTeks(e.target.value)} style={{ marginTop: 6 }} />
      <div className="kecil">Teks boleh diedit. Kata yang diapit *bintang* akan tebal di WA.</div>
    </div>

    <div className="aksi" style={{ marginTop: 0, marginBottom: 10 }}>
      <Btn className="btn emas" disabled={sibuk} onClick={bagikan}>Bagikan ke WA</Btn>
      <Btn disabled={sibuk} onClick={unduh}>Unduh Poster</Btn>
      <Btn className="btn sek" onClick={salin}>Salin Teks</Btn>
    </div>
    <p className="kecil" style={{ marginTop: -4 }}>Saat dibagikan, teks juga otomatis tersalin. Kalau di WA hanya gambarnya yang masuk, tinggal tempel (paste) teksnya.</p>
    <Skala><PosterCelengan ref={el} {...isi} warna={warna} /></Skala>
  </>;
}

/* ---------- poster 1080 x 1350 ---------- */
const CSS = `
.cl{--emas:#f2c45a;--krem:#fff8e6;width:1080px;height:1350px;position:relative;overflow:hidden;color:#fff;display:flex;flex-direction:column;align-items:center;text-align:center;
  font-family:"Plus Jakarta Sans",system-ui,sans-serif;line-height:1.2}
.cl.w-hijau{--bg1:#0f5c35;--bg2:#062e1a;--pita:#0a4527}
.cl.w-navy{--bg1:#283272;--bg2:#121838;--pita:#1c2452}
.cl.w-marun{--bg1:#7a1f2b;--bg2:#3a0c13;--pita:#5c1520}
.cl{background:radial-gradient(ellipse at 50% 38%,var(--bg1),var(--bg2) 78%)}
.cl-bingkai{position:absolute;inset:22px;border:3px solid var(--emas);border-radius:34px;pointer-events:none}
.cl-bingkai:after{content:"";position:absolute;inset:8px;border:1.5px solid var(--emas);border-radius:28px;opacity:.5}
.cl-kepala{position:relative;display:flex;align-items:center;gap:18px;margin-top:60px;align-self:stretch;padding:0 70px;text-align:left}
.cl-kepala img{width:92px;height:92px;object-fit:contain;background:#fff;border-radius:50%;padding:6px;border:3px solid var(--emas);flex:none}
.cl-kepala b{display:block;font-size:34px;font-weight:800;letter-spacing:1px;text-transform:uppercase}
.cl-kepala span{display:block;font-size:20px;font-weight:600;color:var(--emas);margin-top:4px}
.cl-judul{position:relative;margin-top:80px;font-size:84px;font-weight:800;letter-spacing:2px;line-height:1.05;text-transform:uppercase;text-shadow:0 5px 0 var(--bg2),0 10px 28px #000a}
.cl-sub{position:relative;margin-top:16px;font-size:30px;font-weight:600;color:var(--emas)}
.cl-blok{position:relative;margin-top:70px;background:var(--emas);color:var(--bg2);border-radius:28px;padding:24px 60px;font-weight:800;line-height:1;box-shadow:0 12px 30px #0008}
.cl-blok small{display:block;font-size:24px;letter-spacing:6px;text-transform:uppercase;margin-bottom:8px;opacity:.75}
.cl-info{position:relative;margin-top:66px;display:flex;background:var(--pita);border:2.5px solid var(--emas);border-radius:22px;overflow:hidden}
.cl-info>div{display:flex;align-items:center;gap:16px;padding:24px 32px;font-size:33px;font-weight:800;text-align:left}
.cl-info>div+div{border-left:2.5px solid var(--emas)}
.cl-info svg{width:46px;height:46px;color:var(--emas);flex:none}
.cl-pesan{position:relative;margin:66px 90px 0;font-size:32px;font-weight:500;line-height:1.5;color:var(--krem)}
.cl-kutip{position:relative;margin:auto 90px 0;border:2px solid #f2c45a88;border-radius:20px;padding:18px 28px;font-size:25px;font-style:italic;line-height:1.4;background:#0000002e}
.cl-kutip small{display:block;font-style:normal;font-weight:700;color:var(--emas);margin-top:6px;font-size:21px}
.cl-kaki{position:relative;margin:26px 70px 60px;align-self:stretch;border-top:2px solid #f2c45a66;padding-top:18px;font-size:23px;font-weight:600;display:flex;justify-content:space-between}
.cl-kaki span{color:var(--emas)}
`;

function Pola() {
  return <svg width="1080" height="1350" style={{ position: 'absolute', inset: 0 }} aria-hidden="true">
    <defs><pattern id="clPola" width="90" height="90" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#f2c45a" strokeWidth="1.4" opacity=".11">
        <rect x="25" y="25" width="40" height="40" /><rect x="25" y="25" width="40" height="40" transform="rotate(45 45 45)" />
        <circle cx="45" cy="45" r="9" /><path d="M0 45h16M74 45h16M45 0v16M45 74v16" /></g></pattern></defs>
    <rect width="100%" height="100%" fill="url(#clPola)" />
  </svg>;
}
const Kal = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>;
const Jam = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;

export function PosterCelengan({ tanggal, jam, blok, warna, ref }) {
  const teksBlok = blok.length ? (blok.length === 5 ? 'SEMUA BLOK' : 'BLOK ' + (blok.length === 1 ? blok[0] : blok.slice(0, -1).join(', ') + ' & ' + blok[blok.length - 1])) : 'BLOK …';
  const fBlok = teksBlok.length <= 9 ? 120 : teksBlok.length <= 13 ? 100 : 80;
  return <>
    <style>{CSS}</style>
    <div ref={ref} className={'cl w-' + (warna || 'hijau')}>
      <Pola />
      <div className="cl-bingkai" />
      <div className="cl-kepala">
        <img src="/logo-masjid-jamie-jelas.png" alt="" />
        <div><b>{MASJID}</b><span>Perumahan {PERUMAHAN} Sindangmulya</span></div>
      </div>
      <div className="cl-judul">Celengan Masjid</div>
      <div className="cl-sub">Infaq untuk kemakmuran {MASJID}</div>
      <div className="cl-blok"><small>Keliling</small><span style={{ fontSize: fBlok }}>{teksBlok}</span></div>
      <div className="cl-info">
        <div>{Kal}{tglTeks(tanggal)}</div>
        <div>{Jam}Pukul {jam} WIB</div>
      </div>
      <div className="cl-pesan">Insya Allah pengurus DKM akan berkunjung ke rumah Bapak/Ibu. Semoga infaq yang diberikan menjadi amal jariyah yang pahalanya terus mengalir. Aamiin 🤲</div>
      <div className="cl-kutip">"Sedekah itu tidak akan mengurangi harta."<small>HR. Muslim</small></div>
      <div className="cl-kaki"><div>Jazakumullahu khairan</div><div><span>{NAMA_DKM}</span></div></div>
    </div>
  </>;
}
