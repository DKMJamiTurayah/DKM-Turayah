-- =====================================================================
-- 010 · Jadwal rutin Taklim & Pengajian (+ poster)
-- Jalankan sekali di Supabase > SQL Editor. Aman dijalankan ulang.
-- Butuh fungsi is_member(), has_role(), bisa_maklumat() dari migration 001 & 002.
-- =====================================================================
create table if not exists public.taklim (
  id bigserial primary key,
  nama text not null default 'Pengajian',          -- nama acara: Pengajian / Kajian / Majelis Taklim
  tema text not null default '',
  pemateri text,
  hari smallint not null default 0 check (hari between 0 and 6),     -- 0 = Minggu ... 6 = Sabtu
  pekan smallint not null default 0 check (pekan between 0 and 5),   -- 0 = setiap pekan, 1..5 = pekan ke-n dalam bulan
  waktu text,
  lokasi text,
  kutipan text,
  sumber text,
  foto text,                                        -- foto pemateri (sudah diperkecil, format data URL)
  foto_zoom numeric not null default 1,
  foto_y numeric not null default 30,
  warna text not null default 'hijau',
  aktif boolean not null default true,
  dibuat_by uuid references public.profiles(id),
  dibuat_at timestamptz not null default now(),
  diubah_by uuid references public.profiles(id),
  diubah_at timestamptz
);

alter table public.taklim enable row level security;

drop policy if exists baca_taklim  on public.taklim;
drop policy if exists tulis_taklim on public.taklim;
drop policy if exists ubah_taklim  on public.taklim;
drop policy if exists hapus_taklim on public.taklim;

-- semua pengurus bisa melihat & mengunduh poster
create policy baca_taklim  on public.taklim for select to authenticated using (public.is_member());
-- tambah / ubah: Admin, Ketum, dan pengurus yang diberi akses maklumat
create policy tulis_taklim on public.taklim for insert to authenticated with check (public.bisa_maklumat());
create policy ubah_taklim  on public.taklim for update to authenticated using (public.bisa_maklumat()) with check (public.bisa_maklumat());
-- hapus: hanya Admin & Ketum
create policy hapus_taklim on public.taklim for delete to authenticated using (public.has_role(array['admin','ketum']));

grant select, insert, update, delete on public.taklim to authenticated;
grant usage, select on sequence public.taklim_id_seq to authenticated;

-- contoh awal (sesuai maklumat). Hapus blok ini kalau tidak perlu.
insert into public.taklim (nama, tema, pemateri, hari, pekan, waktu, lokasi, kutipan, sumber)
select * from (values
  ('Pengajian', 'Fiqih Ibadah',     null,            0, 1, 'Ba''da Maghrib - Selesai', 'Masjid Jami Turayah', 'Barang siapa menempuh jalan untuk mencari ilmu, Allah akan mudahkan baginya jalan menuju surga.', 'HR. Muslim'),
  ('Pengajian', 'Aqidah Akhlak',    'Ust Kusnaedi',  0, 2, 'Ba''da Maghrib - Selesai', 'Masjid Jami Turayah', 'Barang siapa menempuh jalan untuk mencari ilmu, Allah akan mudahkan baginya jalan menuju surga.', 'HR. Muslim'),
  ('Pengajian', 'Tahsin Al-Qur''an', null,           0, 3, 'Ba''da Maghrib - Selesai', 'Masjid Jami Turayah', 'Sebaik-baik kalian adalah yang belajar Al-Qur''an dan mengajarkannya.', 'HR. Bukhari'),
  ('Yasinan & Tahlil', 'Malam Jumat', null,          4, 0, 'Ba''da Maghrib - Selesai', 'Masjid Jami Turayah', 'Barang siapa menempuh jalan untuk mencari ilmu, Allah akan mudahkan baginya jalan menuju surga.', 'HR. Muslim')
) v where not exists (select 1 from public.taklim);
