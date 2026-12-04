'use client';
import { useState } from 'react';
import { sb, q } from '@/lib/supabase';
import { hariIni, tgl } from '@/lib/util';
import { Btn, Field, useApp } from './ui';

// Aturan dari Pak Pram: service tiap +10.000 km (sudah termasuk ganti oli),
// ganti oli dihitung dari service terakhir +5.000 km. Pajak: STNK tahunan & 5 tahunan (ganti plat).
const SERVICE = 10000, OLI = 5000, BATAS_KM = 500, BATAS_HARI = 30;
const km = n => Number(n || 0).toLocaleString('id-ID') + ' km';
const WARNA = { merah: 'b-merah', kuning: 'b-kuning', hijau: 'b-hijau', abu: 'b-abu' };
const PAJAK = { stnk: 'Pajak STNK tahunan', plat: 'Pajak 5 tahunan (ganti plat)' };

export function hitungPengingat(servis, pajak, kmNow) {
  const items = [];
  const lvKm = sisa => sisa < 0 ? 'merah' : sisa <= BATAS_KM ? 'kuning' : 'hijau';
  const txKm = (sisa, due) => sisa < 0 ? `Lewat ${km(-sisa)} (jatuh tempo ${km(due)})` : `Sisa ${km(sisa)} (jatuh tempo ${km(due)})`;

  const svc = servis.filter(x => x.jenis === 'service').sort((a, b) => b.km - a.km)[0];
  if (!svc) {
    items.push({ judul: 'Service', teks: 'Belum ada data service terakhir', level: 'abu' });
    items.push({ judul: 'Ganti oli', teks: 'Belum ada data service terakhir', level: 'abu' });
  } else {
    const k0 = +svc.km;
    const dueS = k0 + SERVICE, sisaS = dueS - kmNow;
    items.push({ judul: 'Service (+ ganti oli)', teks: txKm(sisaS, dueS), level: lvKm(sisaS) });
    const oli = servis.filter(x => x.jenis === 'oli' && +x.km >= k0).sort((a, b) => b.km - a.km)[0];
    if (oli) items.push({ judul: 'Ganti oli', teks: `Sudah diganti di ${km(oli.km)}, berikutnya bareng service`, level: 'hijau' });
    else {
      const dueO = k0 + OLI, sisaO = dueO - kmNow;
      items.push({ judul: 'Ganti oli', teks: txKm(sisaO, dueO), level: lvKm(sisaO) });
    }
  }

  Object.keys(PAJAK).forEach(j => {
    const p = pajak.filter(x => x.jenis === j).sort((a, b) => (a.jatuh_tempo < b.jatuh_tempo ? 1 : -1))[0];
    if (!p) return items.push({ judul: PAJAK[j], teks: 'Tanggal jatuh tempo belum diisi', level: 'abu' });
    const hari = Math.round((new Date(p.jatuh_tempo) - new Date(hariIni())) / 86400000);
    items.push({
      judul: PAJAK[j], level: hari < 0 ? 'merah' : hari <= BATAS_HARI ? 'kuning' : 'hijau',
      teks: hari < 0 ? `Lewat ${-hari} hari (${tgl(p.jatuh_tempo)})` : `${hari} hari lagi (${tgl(p.jatuh_tempo)})`
    });
  });
  return items;
}

/* kartu peringatan singkat di atas menu Ambulans (hanya muncul kalau ada yang kuning/merah) */
export function Peringatan({ items }) {
  const p = items.filter(i => i.level === 'merah' || i.level === 'kuning');
  if (!p.length) return null;
  return <div className="kartu"><b>Pengingat Ambulans</b>
    {p.map(i => <div key={i.judul} className="baris-flex" style={{ marginTop: 6 }}>
      <span className="kecil spasi">{i.judul}: {i.teks}</span><span className={'badge ' + WARNA[i.level]}>{i.level === 'merah' ? 'Lewat' : 'Segera'}</span></div>)}
  </div>;
}

/* isi tab "Servis & Pajak" */
export default function ServisPajak({ servis, pajak, kmNow }) {
  const a = useApp();
  const boleh = a.punya('admin', 'ketum', 'bendahara');
  const items = hitungPengingat(servis, pajak, kmNow);
  const riwayat = [...servis].sort((x, y) => y.id - x.id).slice(0, 6);
  return <>
    <div className="kartu">
      <div className="baris-flex"><span className="kecil spasi">KM ambulans saat ini (dari pemakaian terakhir)</span><b>{km(kmNow)}</b></div>
    </div>
    {items.map(i => <div key={i.judul} className="kartu">
      <div className="baris-flex"><b className="spasi">{i.judul}</b><span className={'badge ' + WARNA[i.level]}>{i.level === 'hijau' ? 'Aman' : i.level === 'kuning' ? 'Segera' : i.level === 'merah' ? 'Lewat' : 'Belum ada data'}</span></div>
      <div className="kecil">{i.teks}</div>
    </div>)}
    {boleh && <div className="aksi">
      <button className="btn emas" onClick={() => a.openModal('Catat Service / Ganti Oli', <FormServis kmNow={kmNow} />)}>+ Catat Service / Oli</button>
      <button className="btn sek" onClick={() => a.openModal('Tanggal Jatuh Tempo Pajak', <FormPajak />)}>+ Set Pajak</button>
    </div>}
    <div className="kartu">
      <b>Riwayat service &amp; oli</b>
      {riwayat.length ? riwayat.map(r => <div key={r.id} className="baris-flex" style={{ marginTop: 6 }}>
        <span className="kecil spasi">{tgl(r.tanggal)} · {r.jenis === 'service' ? 'Service (+ oli)' : 'Ganti oli'}{r.catatan ? ' · ' + r.catatan : ''}</span><b>{km(r.km)}</b></div>)
        : <div className="kecil">Belum ada riwayat</div>}
    </div>
  </>;
}

function FormServis({ kmNow }) {
  const a = useApp();
  const [f, setF] = useState({ jenis: 'service', tanggal: hariIni(), km: kmNow || 0, catatan: '' });
  const simpan = async () => {
    if (!f.km) throw new Error('KM odometer wajib diisi');
    await q(sb().from('ambulans_servis').insert({ jenis: f.jenis, tanggal: f.tanggal, km: f.km, catatan: f.catatan.trim() || null }));
    a.closeModal(); a.toast('Tersimpan'); a.refresh();
  };
  return <>
    <label className="f" htmlFor="svJenis">Jenis</label>
    <select className="f" id="svJenis" value={f.jenis} onChange={e => setF({ ...f, jenis: e.target.value })}>
      <option value="service">Service (sudah termasuk ganti oli)</option>
      <option value="oli">Ganti oli saja</option></select>
    <Field id="svTgl" label="Tanggal" type="date" value={f.tanggal} onChange={e => setF({ ...f, tanggal: e.target.value })} />
    <label className="f" htmlFor="svKm">KM odometer saat itu</label>
    <input className="f" id="svKm" inputMode="numeric" placeholder="0" value={f.km || ''} onChange={e => setF({ ...f, km: Number(e.target.value.replace(/[^\d]/g, '')) || 0 })} />
    <Field id="svCat" label="Catatan (opsional)" value={f.catatan} onChange={e => setF({ ...f, catatan: e.target.value })} />
    <div className="aksi"><Btn onClick={simpan}>Simpan</Btn></div>
  </>;
}

function FormPajak() {
  const a = useApp();
  const [f, setF] = useState({ jenis: 'stnk', jatuh_tempo: hariIni(), catatan: '' });
  const simpan = async () => {
    await q(sb().from('ambulans_pajak').insert({ jenis: f.jenis, jatuh_tempo: f.jatuh_tempo, catatan: f.catatan.trim() || null }));
    a.closeModal(); a.toast('Tersimpan'); a.refresh();
  };
  return <>
    <label className="f" htmlFor="pjJenis">Jenis pajak</label>
    <select className="f" id="pjJenis" value={f.jenis} onChange={e => setF({ ...f, jenis: e.target.value })}>
      <option value="stnk">Pajak STNK tahunan</option>
      <option value="plat">Pajak 5 tahunan (ganti plat)</option></select>
    <Field id="pjTgl" label="Tanggal jatuh tempo" type="date" value={f.jatuh_tempo} onChange={e => setF({ ...f, jatuh_tempo: e.target.value })} />
    <Field id="pjCat" label="Catatan (opsional)" value={f.catatan} onChange={e => setF({ ...f, catatan: e.target.value })} />
    <div className="aksi"><Btn onClick={simpan}>Simpan</Btn></div>
    <p className="kecil">Setelah bayar pajak, isi lagi dengan tanggal jatuh tempo berikutnya. Yang dipakai selalu tanggal terjauh.</p>
  </>;
}
