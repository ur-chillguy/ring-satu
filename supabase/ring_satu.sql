-- Ring Satu: akun, poin, dan lemari kostum.
-- Semua tabel ada di skema ring_dalam yang tidak dibuka ke Data API. Pemain hanya bisa lewat fungsi ring_* di public.
create schema ring_dalam;
revoke all on schema ring_dalam from public, anon;
grant usage on schema ring_dalam to authenticated, service_role;

create table ring_dalam.pemain (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null unique check (nama ~ '^[a-z0-9_]{3,16}$'),
  poin integer not null default 150 check (poin >= 0),
  pakai text not null default '' check (pakai ~ '^[0-9.]{0,24}$'),
  dibuat timestamptz not null default now()
);
create table ring_dalam.barang (
  pemain uuid not null references ring_dalam.pemain(id) on delete cascade,
  kat smallint not null check (kat between 0 and 6),
  idx smallint not null check (idx between 1 and 50),
  dibeli timestamptz not null default now(),
  primary key (pemain, kat, idx)
);
create table ring_dalam.hadiah (
  pemain uuid not null references ring_dalam.pemain(id) on delete cascade,
  kunci text not null check (length(kunci) between 4 and 60),
  jumlah integer not null,
  pada timestamptz not null default now(),
  primary key (pemain, kunci)
);
create index hadiah_terbaru on ring_dalam.hadiah (pemain, pada desc);
create table ring_dalam.daftar_log (sidik text not null, pada timestamptz not null default now());
create index daftar_log_pada on ring_dalam.daftar_log (pada);

alter table ring_dalam.pemain enable row level security;
alter table ring_dalam.barang enable row level security;
alter table ring_dalam.hadiah enable row level security;
alter table ring_dalam.daftar_log enable row level security;
revoke all on all tables in schema ring_dalam from public, anon, authenticated, service_role;

-- Rumus harga sama persis dengan public/shared/kostum.js
create function ring_dalam.harga(p_kat int, p_idx int) returns int language sql immutable set search_path = '' as $$
  select 5 * floor(((200 + 60 * p_idx + 4 * p_idx * p_idx) * (array[10,10,8,13,12,15,8])[p_kat + 1] * 2 + 250) / 500.0)::int
$$;

create function ring_dalam.isi(p_id uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('nama', p.nama, 'poin', p.poin, 'pakai', p.pakai,
    'barang', coalesce((select jsonb_agg(b.kat || '.' || b.idx order by b.kat, b.idx) from ring_dalam.barang b where b.pemain = p.id), '[]'::jsonb))
  from ring_dalam.pemain p where p.id = p_id
$$;

create function ring_dalam.profil() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if auth.uid() is null then raise exception 'Masuk akun dulu.' using errcode = '42501'; end if;
  r := ring_dalam.isi(auth.uid());
  if r is null then raise exception 'Akun game tidak ditemukan.' using errcode = 'P0002'; end if;
  return r;
end $$;

create function ring_dalam.beli(p_kat int, p_idx int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); saldo int; h int;
begin
  if u is null then raise exception 'Masuk akun dulu.' using errcode = '42501'; end if;
  if p_kat is null or p_idx is null or p_kat not between 0 and 6 or p_idx not between 1 and 50 then raise exception 'Barang tidak dikenal.' using errcode = '22023'; end if;
  select poin into saldo from ring_dalam.pemain where id = u for update;
  if not found then raise exception 'Akun game tidak ditemukan.' using errcode = 'P0002'; end if;
  if not exists (select 1 from ring_dalam.barang where pemain = u and kat = p_kat and idx = p_idx) then
    h := ring_dalam.harga(p_kat, p_idx);
    if saldo < h then raise exception 'Poin kurang % lagi.', h - saldo using errcode = '22023'; end if;
    update ring_dalam.pemain set poin = poin - h where id = u;
    insert into ring_dalam.barang (pemain, kat, idx) values (u, p_kat, p_idx);
  end if;
  return ring_dalam.isi(u);
end $$;

-- Tampilan sah: kosong, atau 7 angka 0..50 yang semuanya sudah dimiliki
create function ring_dalam.sah(p_id uuid, p_look text) returns boolean language sql stable set search_path = '' as $$
  select case when p_look = '' then true when p_look !~ '^\d{1,2}(\.\d{1,2}){6}$' then false else not exists (
    select 1 from unnest(string_to_array(p_look, '.')) with ordinality as x(v, n)
    where x.v::int > 0 and not exists (select 1 from ring_dalam.barang b where b.pemain = p_id and b.kat = x.n - 1 and b.idx = x.v::int)) end
$$;

create function ring_dalam.pakai(p_look text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Masuk akun dulu.' using errcode = '42501'; end if;
  if p_look is null or not ring_dalam.sah(auth.uid(), p_look) then raise exception 'Kostum itu belum kamu punya.' using errcode = '22023'; end if;
  update ring_dalam.pemain set pakai = p_look where id = auth.uid();
end $$;

-- Hadiah permainan: paling banyak 900 sekali setor, jeda 90 detik, 12000 sehari, kunci yang sama hanya dihitung sekali
create function ring_dalam.setor(p_jumlah int, p_kunci text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); saldo int; jeda int; hari int; n int;
begin
  if u is null then raise exception 'Masuk akun dulu.' using errcode = '42501'; end if;
  if p_jumlah is null or p_jumlah < 1 or p_kunci is null or length(p_kunci) not between 4 and 60 then raise exception 'Setoran tidak sah.' using errcode = '22023'; end if;
  select poin into saldo from ring_dalam.pemain where id = u for update;
  if not found then raise exception 'Akun game tidak ditemukan.' using errcode = 'P0002'; end if;
  if exists (select 1 from ring_dalam.hadiah where pemain = u and kunci = p_kunci) then return jsonb_build_object('poin', saldo); end if;
  select ceil(90 - extract(epoch from now() - max(pada)))::int into jeda from ring_dalam.hadiah where pemain = u;
  if jeda > 0 then return jsonb_build_object('poin', saldo, 'tunggu', jeda); end if;
  select coalesce(sum(jumlah), 0) into hari from ring_dalam.hadiah where pemain = u and pada > now() - interval '1 day';
  n := greatest(0, least(p_jumlah, 900, 12000 - hari));
  insert into ring_dalam.hadiah (pemain, kunci, jumlah) values (u, p_kunci, n);
  delete from ring_dalam.hadiah where pemain = u and pada < now() - interval '14 days';
  update ring_dalam.pemain set poin = poin + n where id = u returning poin into saldo;
  return jsonb_build_object('poin', saldo);
end $$;

-- Hanya untuk edge function ring-daftar (service_role)
create function ring_dalam.jatah(p_sidik text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(778201);
  delete from ring_dalam.daftar_log where pada < now() - interval '1 hour';
  if (select count(*) from ring_dalam.daftar_log where sidik = p_sidik) >= 60 or (select count(*) from ring_dalam.daftar_log) >= 400 then return false; end if;
  insert into ring_dalam.daftar_log (sidik) values (p_sidik); return true;
end $$;

-- Barang tamu ikut pindah, tapi nilai totalnya dibatasi 3000 poin karena simpanan browser bisa diubah siapa saja
create function ring_dalam.buat(p_id uuid, p_nama text, p_poin int, p_barang text[], p_look text) returns void language plpgsql security definer set search_path = '' as $$
declare sisa int := 3000; x record; h int;
begin
  insert into ring_dalam.pemain (id, nama, poin) values (p_id, p_nama, 0);
  for x in select distinct split_part(v, '.', 1)::int as k, split_part(v, '.', 2)::int as i from unnest(p_barang[1:350]) v where v ~ '^[0-6]\.([1-9]|[1-4][0-9]|50)$' order by 1, 2 loop
    h := ring_dalam.harga(x.k, x.i);
    if h <= sisa then insert into ring_dalam.barang (pemain, kat, idx) values (p_id, x.k, x.i); sisa := sisa - h; end if;
  end loop;
  update ring_dalam.pemain set poin = least(greatest(coalesce(p_poin, 0), 0), sisa), pakai = case when ring_dalam.sah(p_id, coalesce(p_look, '')) then coalesce(p_look, '') else '' end where id = p_id;
end $$;

create function public.ring_profil() returns jsonb language sql stable security invoker set search_path = '' as $$ select ring_dalam.profil() $$;
create function public.ring_beli(p_kat int, p_idx int) returns jsonb language sql security invoker set search_path = '' as $$ select ring_dalam.beli(p_kat, p_idx) $$;
create function public.ring_pakai(p_look text) returns void language sql security invoker set search_path = '' as $$ select ring_dalam.pakai(p_look) $$;
create function public.ring_setor(p_jumlah int, p_kunci text) returns jsonb language sql security invoker set search_path = '' as $$ select ring_dalam.setor(p_jumlah, p_kunci) $$;
create function public.ring_jatah(p_sidik text) returns boolean language sql security invoker set search_path = '' as $$ select ring_dalam.jatah(p_sidik) $$;
create function public.ring_buat(p_id uuid, p_nama text, p_poin int, p_barang text[], p_look text) returns void language sql security invoker set search_path = '' as $$ select ring_dalam.buat(p_id, p_nama, p_poin, p_barang, p_look) $$;

revoke all on all functions in schema ring_dalam from public, anon, authenticated, service_role;
revoke all on function public.ring_profil(), public.ring_beli(int, int), public.ring_pakai(text), public.ring_setor(int, text), public.ring_jatah(text), public.ring_buat(uuid, text, int, text[], text) from public, anon, authenticated, service_role;
grant execute on function ring_dalam.profil(), ring_dalam.beli(int, int), ring_dalam.pakai(text), ring_dalam.setor(int, text) to authenticated;
grant execute on function public.ring_profil(), public.ring_beli(int, int), public.ring_pakai(text), public.ring_setor(int, text) to authenticated;
grant execute on function ring_dalam.jatah(text), ring_dalam.buat(uuid, text, int, text[], text) to service_role;
grant execute on function public.ring_jatah(text), public.ring_buat(uuid, text, int, text[], text) to service_role;
