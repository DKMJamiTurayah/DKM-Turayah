import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Reset password pengurus oleh Admin / Ketua Umum.
// Butuh env SUPABASE_SERVICE_ROLE_KEY (secret key Supabase) di server — jangan pakai awalan NEXT_PUBLIC_.
export async function POST(req) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: 'Server belum diatur (SUPABASE_SERVICE_ROLE_KEY kosong)' }, { status: 500 });
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return NextResponse.json({ error: 'Belum login' }, { status: 401 });
  const { data: u } = await admin.auth.getUser(token);
  if (!u?.user) return NextResponse.json({ error: 'Sesi tidak valid, silakan login ulang' }, { status: 401 });

  const { data: me } = await admin.from('profiles').select('role, aktif').eq('id', u.user.id).single();
  if (!me?.aktif || !['admin', 'ketum'].includes(me.role))
    return NextResponse.json({ error: 'Hanya Admin / Ketua Umum yang bisa reset password' }, { status: 403 });

  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Permintaan tidak valid' }, { status: 400 }); }
  const { userId, newPassword } = body || {};
  if (!userId || typeof newPassword !== 'string' || newPassword.length < 6)
    return NextResponse.json({ error: 'Password minimal 6 karakter' }, { status: 400 });

  const { data: target } = await admin.from('profiles').select('id, nama, role').eq('id', userId).single();
  if (!target) return NextResponse.json({ error: 'Pengurus tidak ditemukan' }, { status: 404 });
  // Ketum tidak boleh mereset password Admin
  if (target.role === 'admin' && me.role !== 'admin')
    return NextResponse.json({ error: 'Password Admin hanya bisa direset oleh Admin' }, { status: 403 });

  const { error } = await admin.auth.admin.updateUserById(userId, { password: newPassword });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
