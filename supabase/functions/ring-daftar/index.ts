// Pendaftaran akun Ring Satu. Akun memakai nama pengguna, jadi tidak ada email yang dikirim.
// Fungsi ini terbuka (verify_jwt = false) karena pendaftar belum punya akun; batasnya: validasi isi dan jatah per alamat IP.
const URL_ = Deno.env.get('SUPABASE_URL')!;
const rahasia = (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default as string | undefined; } catch { return undefined; } })();
const lama = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const KEPALA: Record<string, string> = rahasia ? { apikey: rahasia, 'content-type': 'application/json' } : { apikey: lama!, authorization: 'Bearer ' + lama, 'content-type': 'application/json' };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'apikey, content-type, authorization', 'access-control-allow-methods': 'POST, OPTIONS' };
const jawab = (status: number, isi: unknown) => new Response(JSON.stringify(isi), { status, headers: { ...CORS, 'content-type': 'application/json' } });
const minta = (jalan: string, isi?: unknown, method = 'POST') => fetch(URL_ + jalan, { method, headers: KEPALA, body: isi === undefined ? undefined : JSON.stringify(isi) });

async function sidik(req: Request) { // alamat IP tidak disimpan, hanya sidiknya
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'kosong';
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ring-satu|' + (rahasia ?? lama) + '|' + ip));
  return [...new Uint8Array(b)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return jawab(405, { pesan: 'Hanya menerima POST.' });
  const teks = await req.text(); if (teks.length > 8000) return jawab(413, { pesan: 'Kiriman terlalu besar.' });
  // deno-lint-ignore no-explicit-any
  let m: any; try { m = JSON.parse(teks); } catch { m = null; }
  if (!m || typeof m !== 'object') return jawab(400, { pesan: 'Isi pendaftaran tidak terbaca.' });
  const { pengguna, sandi } = m;
  if (typeof pengguna !== 'string' || !/^[a-z0-9_]{3,16}$/.test(pengguna)) return jawab(400, { pesan: 'Nama pengguna 3 sampai 16 huruf kecil, angka, atau garis bawah.' });
  if (typeof sandi !== 'string' || sandi.length < 6 || sandi.length > 60) return jawab(400, { pesan: 'Kata sandi minimal 6 karakter.' });
  const poin = Number.isInteger(m.poin) ? Math.min(Math.max(m.poin, 0), 3000) : 0;
  const barang = Array.isArray(m.barang) ? m.barang.filter((x: unknown) => typeof x === 'string' && /^\d\.\d{1,2}$/.test(x)).slice(0, 350) : [];
  const look = typeof m.pakai === 'string' && /^[0-9.]{0,24}$/.test(m.pakai) ? m.pakai : '';

  const j = await minta('/rest/v1/rpc/ring_jatah', { p_sidik: await sidik(req) });
  if (!j.ok) { console.error('jatah', j.status, await j.text()); return jawab(500, { pesan: 'Pendaftaran sedang bermasalah. Coba lagi nanti.' }); }
  if ((await j.json()) !== true) return jawab(429, { pesan: 'Terlalu banyak pendaftaran. Coba lagi sejam lagi.' });

  const u = await minta('/auth/v1/admin/users', { email: `${pengguna}@pemain.ring-satu.invalid`, password: sandi, email_confirm: true });
  const d = await u.json().catch(() => ({}));
  if (!u.ok) {
    if (d.error_code === 'email_exists' || d.error_code === 'user_already_exists') return jawab(409, { pesan: 'Nama pengguna itu sudah dipakai. Coba yang lain.' });
    if (d.error_code === 'weak_password') return jawab(400, { pesan: 'Kata sandinya terlalu lemah.' });
    console.error('buat akun', u.status, d.error_code); return jawab(500, { pesan: 'Akun gagal dibuat. Coba lagi nanti.' });
  }
  const b = await minta('/rest/v1/rpc/ring_buat', { p_id: d.id, p_nama: pengguna, p_poin: poin, p_barang: barang, p_look: look });
  if (!b.ok) { // jangan tinggalkan akun setengah jadi; d.id adalah akun yang baru saja dibuat di atas
    console.error('isi akun', b.status, await b.text()); await minta('/auth/v1/admin/users/' + d.id, undefined, 'DELETE');
    return jawab(500, { pesan: 'Akun gagal disiapkan. Coba lagi nanti.' });
  }
  return jawab(200, { ok: true });
});
