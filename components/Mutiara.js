'use client';
import { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import { BULAN_P, HARI, NAMA_DKM, hariIni, pesanError } from '@/lib/util';
import { tglHijriyah } from '@/lib/hijriyah';
import { Btn, Field, useApp } from './ui';
import { Skala } from './Maklumat';

/* ====== Poster harian ayat / hadits untuk dibagikan ke grup WA ====== */
const MASJID = NAMA_DKM.replace(/^DKM\s+/i, '');
const ALAMAT = 'Perumahan Villa Athaland Sindangmulya';

export const IK_MUTIARA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l2.2 4.6 5 .7-3.6 3.5.9 5L12 14.5 7.5 16.8l.9-5L4.8 8.3l5-.7z"/><path d="M5 21h14"/></svg>';

// Teks Arab & terjemahan (ringkas, mengikuti terjemahan Kemenag). Mohon dicek ustadz sebelum dipakai rutin.
export const KOLEKSI = [
  { j: 'ayat', ar: 'إِنَّمَا يَعْمُرُ مَسَاجِدَ اللَّهِ مَنْ آمَنَ بِاللَّهِ وَالْيَوْمِ الْآخِرِ', id: 'Sesungguhnya yang memakmurkan masjid-masjid Allah hanyalah orang-orang yang beriman kepada Allah dan hari akhir.', s: 'QS. At-Taubah: 18' },
  { j: 'hadits', ar: 'مَنْ بَنَى مَسْجِدًا لِلَّهِ بَنَى اللَّهُ لَهُ فِي الْجَنَّةِ مِثْلَهُ', id: 'Barang siapa membangun masjid karena Allah, Allah akan membangunkan untuknya yang semisal di surga.', s: 'HR. Bukhari dan Muslim' },
  { j: 'ayat', ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', id: 'Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.', s: "QS. Ar-Ra'd: 28" },
  { j: 'hadits', ar: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', id: 'Sesungguhnya setiap amal itu tergantung pada niatnya.', s: 'HR. Bukhari dan Muslim' },
  { j: 'ayat', ar: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ﴿٥﴾ إِنَّ مَعَ الْعُسْرِ يُسْرًا ﴿٦﴾', id: 'Maka sesungguhnya beserta kesulitan ada kemudahan. Sesungguhnya beserta kesulitan ada kemudahan.', s: 'QS. Al-Insyirah: 5-6' },
  { j: 'hadits', ar: 'صَلَاةُ الْجَمَاعَةِ أَفْضَلُ مِنْ صَلَاةِ الْفَذِّ بِسَبْعٍ وَعِشْرِينَ دَرَجَةً', id: 'Salat berjamaah lebih utama daripada salat sendirian dengan dua puluh tujuh derajat.', s: 'HR. Bukhari dan Muslim' },
  { j: 'ayat', ar: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', id: 'Wahai orang-orang yang beriman, mohonlah pertolongan (kepada Allah) dengan sabar dan salat. Sesungguhnya Allah beserta orang-orang yang sabar.', s: 'QS. Al-Baqarah: 153' },
  { j: 'hadits', ar: 'مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ', id: 'Sedekah itu tidak akan mengurangi harta.', s: 'HR. Muslim' },
  { j: 'ayat', ar: 'لَئِنْ شَكَرْتُمْ لَأَزِيدَنَّكُمْ', id: 'Sesungguhnya jika kamu bersyukur, niscaya Aku akan menambah (nikmat) kepadamu.', s: 'QS. Ibrahim: 7' },
  { j: 'hadits', ar: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ', id: "Sebaik-baik kalian adalah orang yang belajar Al-Qur'an dan mengajarkannya.", s: 'HR. Bukhari' },
  { j: 'ayat', ar: 'وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ ۖ وَلَا تَعَاوَنُوا عَلَى الْإِثْمِ وَالْعُدْوَانِ', id: 'Tolong-menolonglah kamu dalam (mengerjakan) kebajikan dan takwa, dan jangan tolong-menolong dalam berbuat dosa dan permusuhan.', s: "QS. Al-Ma'idah: 2" },
  { j: 'hadits', ar: 'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيُكْرِمْ جَارَهُ', id: 'Barang siapa beriman kepada Allah dan hari akhir, hendaklah ia memuliakan tetangganya.', s: 'HR. Bukhari dan Muslim' },
  { j: 'ayat', ar: 'وَمَنْ يَتَّقِ اللَّهَ يَجْعَلْ لَهُ مَخْرَجًا ﴿٢﴾ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ', id: 'Barang siapa bertakwa kepada Allah, niscaya Dia akan membukakan jalan keluar baginya, dan memberinya rezeki dari arah yang tidak disangka-sangkanya.', s: 'QS. Ath-Thalaq: 2-3' },
  { j: 'hadits', ar: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ', id: 'Senyummu di hadapan saudaramu adalah sedekah bagimu.', s: 'HR. Tirmidzi' },
  { j: 'ayat', ar: 'إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنْكَرِ', id: 'Sesungguhnya salat itu mencegah dari (perbuatan) keji dan mungkar.', s: "QS. Al-'Ankabut: 45" },
  { j: 'hadits', ar: 'أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ', id: 'Amal yang paling dicintai Allah adalah yang paling rutin dikerjakan walaupun sedikit.', s: 'HR. Bukhari dan Muslim' },
  { j: 'ayat', ar: 'ادْعُونِي أَسْتَجِبْ لَكُمْ', id: 'Berdoalah kepada-Ku, niscaya akan Aku perkenankan bagimu.', s: 'QS. Ghafir: 60' },
  { j: 'hadits', ar: 'الدُّعَاءُ لَا يُرَدُّ بَيْنَ الْأَذَانِ وَالْإِقَامَةِ', id: 'Doa di antara azan dan iqamah tidak akan ditolak.', s: 'HR. Abu Dawud dan Tirmidzi' },
  { j: 'ayat', ar: 'إِنَّمَا الْمُؤْمِنُونَ إِخْوَةٌ', id: 'Sesungguhnya orang-orang mukmin itu bersaudara.', s: 'QS. Al-Hujurat: 10' },
  { j: 'hadits', ar: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ', id: 'Tidak sempurna iman seseorang di antara kalian hingga ia mencintai saudaranya sebagaimana ia mencintai dirinya sendiri.', s: 'HR. Bukhari dan Muslim' },
  { j: 'ayat', ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', id: 'Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.', s: 'QS. Al-Baqarah: 286' },
  { j: 'hadits', ar: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ', id: 'Barang siapa menempuh jalan untuk mencari ilmu, Allah akan mudahkan baginya jalan menuju surga.', s: 'HR. Muslim' },
  { j: 'ayat', ar: 'مَثَلُ الَّذِينَ يُنْفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ أَنْبَتَتْ سَبْعَ سَنَابِلَ فِي كُلِّ سُنْبُلَةٍ مِائَةُ حَبَّةٍ', id: 'Perumpamaan orang yang menginfakkan hartanya di jalan Allah seperti sebutir biji yang menumbuhkan tujuh tangkai, pada setiap tangkai ada seratus biji.', s: 'QS. Al-Baqarah: 261' },
  { j: 'hadits', ar: 'الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ', id: 'Seorang muslim adalah orang yang kaum muslimin lainnya selamat dari gangguan lisan dan tangannya.', s: 'HR. Bukhari dan Muslim' },
  { j: 'ayat', ar: 'وَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾', id: 'Demi masa. Sesungguhnya manusia benar-benar dalam kerugian, kecuali orang-orang yang beriman dan beramal saleh, serta saling menasihati untuk kebenaran dan kesabaran.', s: "QS. Al-'Ashr: 1-3" },
  { j: 'hadits', ar: 'إِذَا مَاتَ الْإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلَّا مِنْ ثَلَاثَةٍ: إِلَّا مِنْ صَدَقَةٍ جَارِيَةٍ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ', id: 'Apabila manusia meninggal dunia, terputuslah amalnya kecuali tiga perkara: sedekah jariyah, ilmu yang bermanfaat, atau anak saleh yang mendoakannya.', s: 'HR. Muslim' },
  { j: 'ayat', ar: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ', id: 'Maka ingatlah kepada-Ku, Aku pun akan ingat kepadamu. Bersyukurlah kepada-Ku dan janganlah kamu ingkar kepada-Ku.', s: 'QS. Al-Baqarah: 152' },
  { j: 'hadits', ar: 'الطُّهُورُ شَطْرُ الْإِيمَانِ', id: 'Bersuci itu sebagian dari iman.', s: 'HR. Muslim' },
  { j: 'ayat', ar: 'وَمَنْ يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', id: 'Barang siapa bertawakal kepada Allah, niscaya Allah akan mencukupkan (keperluan)nya.', s: 'QS. Ath-Thalaq: 3' },
  { j: 'hadits', ar: 'يَسِّرُوا وَلَا تُعَسِّرُوا، وَبَشِّرُوا وَلَا تُنَفِّرُوا', id: 'Mudahkanlah dan jangan mempersulit, berilah kabar gembira dan jangan membuat orang lari.', s: 'HR. Bukhari dan Muslim' },
  { j: 'ayat', ar: 'لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ', id: 'Janganlah kamu berputus asa dari rahmat Allah.', s: 'QS. Az-Zumar: 53' },
  { j: 'hadits', ar: 'الْيَدُ الْعُلْيَا خَيْرٌ مِنَ الْيَدِ السُّفْلَى', id: 'Tangan di atas lebih baik daripada tangan di bawah.', s: 'HR. Bukhari dan Muslim' },
  { j: 'ayat', ar: 'وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا', id: 'Tuhanmu telah memerintahkan agar kamu jangan menyembah selain Dia dan hendaklah berbuat baik kepada ibu bapak.', s: "QS. Al-Isra': 23" },
  { j: 'hadits', ar: 'كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', id: 'Dua kalimat yang ringan di lisan, berat di timbangan, dan dicintai Ar-Rahman: Subhanallahi wa bihamdihi, subhanallahil \'azhim.', s: 'HR. Bukhari dan Muslim' },
  { j: 'ayat', ar: 'وَمَا خَلَقْتُ الْجِنَّ وَالْإِنْسَ إِلَّا لِيَعْبُدُونِ', id: 'Aku tidak menciptakan jin dan manusia melainkan agar mereka beribadah kepada-Ku.', s: 'QS. Adz-Dzariyat: 56' },
  { j: 'hadits', ar: 'خَيْرُ يَوْمٍ طَلَعَتْ عَلَيْهِ الشَّمْسُ يَوْمُ الْجُمُعَةِ', id: 'Sebaik-baik hari yang matahari terbit padanya adalah hari Jumat.', s: 'HR. Muslim', jumat: true },
  { j: 'ayat', ar: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَلْتَنْظُرْ نَفْسٌ مَا قَدَّمَتْ لِغَدٍ', id: 'Wahai orang-orang yang beriman, bertakwalah kepada Allah dan hendaklah setiap orang memperhatikan apa yang telah diperbuatnya untuk hari esok (akhirat).', s: 'QS. Al-Hasyr: 18' },
  { j: 'hadits', ar: 'اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ، وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا، وَخَالِقِ النَّاسَ بِخُلُقٍ حَسَنٍ', id: 'Bertakwalah kepada Allah di mana pun engkau berada, iringilah keburukan dengan kebaikan niscaya akan menghapusnya, dan pergaulilah manusia dengan akhlak yang baik.', s: 'HR. Tirmidzi' },
  { j: 'ayat', ar: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنْتُمُ الْأَعْلَوْنَ إِنْ كُنْتُمْ مُؤْمِنِينَ', id: 'Janganlah kamu merasa lemah dan jangan pula bersedih hati, padahal kamulah yang paling tinggi (derajatnya) jika kamu orang-orang beriman.', s: "QS. Ali 'Imran: 139" },
  { j: 'hadits', ar: 'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ', id: 'Barang siapa beriman kepada Allah dan hari akhir, hendaklah ia berkata baik atau diam.', s: 'HR. Bukhari dan Muslim' }
];

const WARNA = { hijau: 'Hijau emas', navy: 'Navy emas', marun: 'Marun emas' };
const KOSONG = { j: 'ayat', ar: '', id: '', s: '' };

// nomor hari sejak 1970 → urutan bergilir, tiap hari ganti. Hari Jumat pakai hadits Jumat bila ada.
const nomorHari = iso => Math.floor(new Date(iso + 'T00:00:00Z').getTime() / 864e5);
export function pilihanHari(iso) {
  const jumat = new Date(iso + 'T00:00:00Z').getUTCDay() === 5;
  if (jumat && nomorHari(iso) % 3 === 0) return KOLEKSI.findIndex(x => x.jumat);
  return nomorHari(iso) % KOLEKSI.length;
}
const tglTeks = s => { const d = new Date(s + 'T00:00:00Z'); return `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN_P[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const judulBawaan = iso => new Date(iso + 'T00:00:00Z').getUTCDay() === 5 ? "Jum'at Berkah" : 'Mutiara Hikmah';

async function gambar(el) {
  await document.fonts?.ready;
  const opsi = { pixelRatio: 1, cacheBust: true };
  await toPng(el, opsi);                        // render pertama: memanaskan font & gambar (Safari/iPhone)
  return toPng(el, opsi);
}

export default function Mutiara() {
  const a = useApp();
  const el = useRef();
  const hari = hariIni();
  const koreksiH = useMemo(() => { try { return +localStorage.getItem('dkm_koreksi_hijriyah') || 0; } catch { return 0; } }, []);
  const [idx, setIdx] = useState(() => pilihanHari(hari));
  const [sendiri, setSendiri] = useState(false);
  const [isian, setIsian] = useState(KOSONG);
  const [judul, setJudul] = useState(judulBawaan(hari));
  const [warna, setWarna] = useState('hijau');
  const [pakaiTgl, setPakaiTgl] = useState(true);
  const [sibuk, setSibuk] = useState(false);

  const x = sendiri ? isian : KOLEKSI[idx];
  const setI = (k, v) => setIsian(o => ({ ...o, [k]: v }));
  const geser = n => setIdx(i => (i + n + KOLEKSI.length) % KOLEKSI.length);
  const nama = `mutiara-hikmah-${hari}.png`;

  const jalan = async fn => {
    if (sendiri && !isian.id.trim()) return a.toast('Isi dulu terjemahan / isi pesannya', true);
    setSibuk(true);
    try { await fn(await gambar(el.current)); } catch (e) { a.toast(pesanError(e), true); } finally { setSibuk(false); }
  };
  const unduh = () => jalan(url => { const t = document.createElement('a'); t.href = url; t.download = nama; t.click(); a.toast('Gambar diunduh'); });
  const bagikan = () => jalan(async url => {
    const file = new File([await (await fetch(url)).blob()], nama, { type: 'image/png' });
    const teks = `${judul}\n\n${x.id}\n(${x.s})\n\n— ${MASJID}`;
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: judul, text: teks }); } catch (e) { if (e.name !== 'AbortError') throw e; }
    } else {
      const t = document.createElement('a'); t.href = url; t.download = nama; t.click();
      a.toast('HP/browser ini tidak bisa langsung share, gambar diunduh');
    }
  });

  return <>
    <h2>Poster Harian</h2>
    <p className="kecil">Ayat / hadits berganti otomatis tiap hari. Pilih yang lain dengan tombol ‹ ›, atau ketik sendiri. Lalu unduh atau bagikan ke grup WA.</p>

    <div className="kartu">
      <div className="chips" style={{ marginBottom: 8 }}>
        <button className={!sendiri ? 'on' : ''} onClick={() => setSendiri(false)}>Dari koleksi ({KOLEKSI.length})</button>
        <button className={sendiri ? 'on' : ''} onClick={() => setSendiri(true)}>Ketik sendiri</button>
      </div>
      {!sendiri ? <div className="baris-flex">
        <button className="btn sek kecil" onClick={() => geser(-1)} aria-label="Sebelumnya">‹</button>
        <div className="spasi kecil" style={{ textAlign: 'center' }}>{idx + 1} / {KOLEKSI.length} · <b>{x.s}</b>
          {idx !== pilihanHari(hari) && <> · <a href="#" onClick={e => { e.preventDefault(); setIdx(pilihanHari(hari)); }}>pilihan hari ini</a></>}</div>
        <button className="btn sek kecil" onClick={() => geser(1)} aria-label="Berikutnya">›</button>
      </div> : <>
        <label className="f" htmlFor="mJenis">Jenis</label>
        <select className="f" id="mJenis" value={isian.j} onChange={e => setI('j', e.target.value)}>
          <option value="ayat">Ayat Al-Qur'an</option><option value="hadits">Hadits</option><option value="nasihat">Nasihat / kata mutiara</option></select>
        <label className="f" htmlFor="mAr">Teks Arab (boleh kosong)</label>
        <textarea className="f" id="mAr" dir="rtl" rows={2} value={isian.ar} onChange={e => setI('ar', e.target.value)} />
        <label className="f" htmlFor="mId">Terjemahan / isi</label>
        <textarea className="f" id="mId" rows={3} value={isian.id} onChange={e => setI('id', e.target.value)} />
        <Field id="mSumber" label="Sumber" placeholder="QS. Al-Baqarah: 152 / HR. Muslim" value={isian.s} onChange={e => setI('s', e.target.value)} />
      </>}
    </div>

    <div className="kartu">
      <Field id="mJudul" label="Judul poster" list="dlMJudul" value={judul} onChange={e => setJudul(e.target.value)} />
      <datalist id="dlMJudul">{['Mutiara Hikmah', "Jum'at Berkah", 'Renungan Pagi', 'Ayat Hari Ini', 'Hadits Hari Ini'].map(v => <option key={v} value={v} />)}</datalist>
      <label className="f" htmlFor="mWarna">Warna</label>
      <select className="f" id="mWarna" value={warna} onChange={e => setWarna(e.target.value)}>
        {Object.entries(WARNA).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <label className="f"><input type="checkbox" checked={pakaiTgl} onChange={e => setPakaiTgl(e.target.checked)} /> Cantumkan tanggal hari ini</label>
    </div>

    <div className="aksi" style={{ marginTop: 0, marginBottom: 10 }}>
      <Btn disabled={sibuk} onClick={unduh}>Unduh Gambar</Btn>
      <Btn className="btn emas" disabled={sibuk} onClick={bagikan}>Bagikan ke WA</Btn>
    </div>
    <Skala><PosterMutiara ref={el} x={x} judul={judul} warna={warna} tanggal={pakaiTgl ? hari : null} koreksiH={koreksiH} /></Skala>
  </>;
}

/* ---------- poster 1080 x 1350 (pas untuk WA / status / IG) ---------- */
const CSS = `
.mt{--emas:#f2c45a;--krem:#fff8e6;width:1080px;height:1350px;position:relative;overflow:hidden;color:#fff;display:flex;flex-direction:column;
  font-family:"Plus Jakarta Sans",system-ui,sans-serif;line-height:1.2}
.mt.w-hijau{--bg1:#0f5c35;--bg2:#062e1a;--pita:#0a4527}
.mt.w-navy{--bg1:#283272;--bg2:#121838;--pita:#1c2452}
.mt.w-marun{--bg1:#7a1f2b;--bg2:#3a0c13;--pita:#5c1520}
.mt{background:radial-gradient(ellipse at 50% 40%,var(--bg1),var(--bg2) 78%)}
.mt-bingkai{position:absolute;inset:22px;border:3px solid var(--emas);border-radius:34px;pointer-events:none}
.mt-bingkai:after{content:"";position:absolute;inset:8px;border:1.5px solid var(--emas);border-radius:28px;opacity:.5}
.mt-kepala{position:relative;display:flex;align-items:center;gap:18px;margin:60px 70px 0}
.mt-kepala img{width:92px;height:92px;object-fit:contain;background:#fff;border-radius:50%;padding:6px;border:3px solid var(--emas);flex:none}
.mt-kepala b{display:block;font-size:34px;font-weight:800;letter-spacing:1px;text-transform:uppercase}
.mt-kepala span{display:block;font-size:20px;font-weight:600;color:var(--emas);margin-top:4px}
.mt-judul{position:relative;align-self:center;margin-top:44px;display:inline-flex;align-items:center;gap:18px;background:var(--pita);border:3px solid var(--emas);
  border-radius:16px;padding:12px 34px;font-size:40px;font-weight:800;letter-spacing:4px;text-transform:uppercase;box-shadow:0 8px 24px #0006}
.mt-judul i{color:var(--emas);font-style:normal;font-size:28px}
.mt-isi{position:relative;flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:30px 90px}
.mt-ar{font-family:"Amiri","Noto Naskh Arabic","Scheherazade New","Traditional Arabic","Geeza Pro",serif;color:var(--emas);line-height:1.9;
  direction:rtl;unicode-bidi:isolate;text-shadow:0 4px 18px #0008}
.mt-garis{display:flex;align-items:center;gap:14px;color:var(--emas);margin:22px 0;font-size:24px}
.mt-garis:before,.mt-garis:after{content:"";width:150px;height:2px;background:linear-gradient(90deg,transparent,var(--emas))}
.mt-garis:after{transform:scaleX(-1)}
.mt-id{font-weight:600;line-height:1.45;color:var(--krem)}
.mt-sumber{margin-top:30px;background:var(--emas);color:var(--bg2);font-size:28px;font-weight:800;padding:10px 28px;border-radius:40px;box-shadow:0 6px 16px #0006}
.mt-kaki{position:relative;margin:0 70px 62px;display:flex;justify-content:space-between;align-items:center;gap:20px;border-top:2px solid #f2c45a66;padding-top:20px;
  font-size:23px;font-weight:600}
.mt-kaki span{color:var(--emas)}
`;

function Pola() {
  return <svg width="1080" height="1350" style={{ position: 'absolute', inset: 0 }} aria-hidden="true">
    <defs><pattern id="mtPola" width="90" height="90" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#f2c45a" strokeWidth="1.4" opacity=".11">
        <rect x="25" y="25" width="40" height="40" /><rect x="25" y="25" width="40" height="40" transform="rotate(45 45 45)" />
        <circle cx="45" cy="45" r="9" /><path d="M0 45h16M74 45h16M45 0v16M45 74v16" /></g></pattern></defs>
    <rect width="100%" height="100%" fill="url(#mtPola)" />
  </svg>;
}
function Kubah() {
  return <svg viewBox="0 0 600 240" style={{ position: 'absolute', left: 240, bottom: 120, width: 600, opacity: .09 }} aria-hidden="true">
    <g fill="#f2c45a">
      <rect x="40" y="60" width="26" height="180" /><path d="M36 60h34l-17-40z" /><circle cx="53" cy="14" r="5" />
      <rect x="534" y="60" width="26" height="180" /><path d="M530 60h34l-17-40z" /><circle cx="547" cy="14" r="5" />
      <path d="M180 240V150q120-150 240 0v90z" /><rect x="290" y="0" width="6" height="34" />
      <path d="M100 240v-60q40-50 80 0v60zM420 240v-60q40-50 80 0v60z" /><rect x="80" y="200" width="440" height="40" />
    </g>
  </svg>;
}

// ukuran huruf menyesuaikan panjang teks supaya tidak meluber
const besar = (s, tangga, min) => { const n = (s || '').length; for (const [batas, px] of tangga) if (n <= batas) return px; return min; };

export function PosterMutiara({ x, judul, warna, tanggal, koreksiH = 0, ref }) {
  const fAr = besar(x.ar, [[35, 76], [70, 62], [110, 52], [160, 44]], 38);
  const fId = besar(x.id, [[60, 42], [110, 37], [160, 33], [220, 30]], 27);
  return <>
    <style>{CSS}</style>
    <div ref={ref} className={'mt w-' + (warna || 'hijau')}>
      <Pola /><Kubah />
      <div className="mt-bingkai" />
      <div className="mt-kepala">
        <img src="/logo-masjid-jamie-jelas.png" alt="" />
        <div><b>{MASJID}</b><span>{ALAMAT}</span></div>
      </div>
      <div className="mt-judul"><i>✦</i>{judul || 'Mutiara Hikmah'}<i>✦</i></div>
      <div className="mt-isi">
        {x.ar?.trim() && <div className="mt-ar" lang="ar" style={{ fontSize: fAr }}>{x.ar}</div>}
        {x.ar?.trim() && <div className="mt-garis">✦</div>}
        <div className="mt-id" style={{ fontSize: fId }}>{x.ar?.trim() ? '"' + x.id + '"' : x.id || 'Tulis isi pesan di sini'}</div>
        {x.s?.trim() && <div className="mt-sumber">{x.s}</div>}
      </div>
      <div className="mt-kaki">
        <div>{tanggal ? <>{tglTeks(tanggal)}<br /><span>{tglHijriyah(tanggal, koreksiH)}</span></> : <span>Mari makmurkan masjid</span>}</div>
        <div style={{ textAlign: 'right' }}>Syiar Islam<br /><span>{NAMA_DKM}</span></div>
      </div>
    </div>
  </>;
}
