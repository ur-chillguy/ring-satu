# RING SATU

Game 3D tentang kerja Community Development di desa sekitar tambang. Ambil bantuan di depo, seberangi jalan hauling, antar ke desa sebelum warga kehabisan sabar.

| Mode | Isi | Pemain |
|---|---|---|
| Sendiri | Aturan co-op, ditemani dua relawan komputer | 1 |
| Co-op | Satu tim menjaga semua desa | 40 lewat WiFi, 30 lewat internet |
| Duel | Desa masing-masing dalam satu peta, saling usil | 18 |

**Main sekarang:** https://ur-chillguy.github.io/ring-satu/

## Mulai di WiFi sendiri

1. Klik dua kali `MULAI.bat`. Browser terbuka sendiri.
2. Kalau Windows bertanya soal firewall, pilih **Allow / Izinkan** untuk jaringan privat. Tanpa ini HP tidak bisa masuk.
3. Pilih mode, lalu pilih **WiFi ini** atau **Internet**.

Butuh [Node.js](https://nodejs.org) versi 20 ke atas. HP pemain tidak perlu pasang apa-apa.

**WiFi ini:** laptop yang menjalankan `MULAI.bat` jadi server. HP di WiFi yang sama masuk dengan memindai QR dari tombol kotak-kotak di kanan atas.

**Internet:** satu orang menekan **Buat room baru**, temannya masuk pakai kode 4 huruf. Link dan QR-nya mengarah ke alamat di atas, jadi teman tidak perlu WiFi yang sama.

## Co-op dan sendiri

- Mulai dari Ring Satu dengan 3 desa. Tiap 4 triwulan terbuka wilayah baru: Pesisir, Pedalaman, Pegunungan, Perkotaan, Pulau Api. Pindah wilayah lewat halte bus.
- Tiap wilayah punya barang, gangguan, dan bencana sendiri: banjir dan tsunami, karhutla, longsor, gempa, kebakaran, letusan.
- **Menang** kalau semua desa bahagia cukup lama, atau bertahan sampai umur tambang habis (24 triwulan).
- Kepercayaan warga habis: warga **demo**. Tenangkan semua kerumunan untuk dapat satu kesempatan lagi. Kalau gagal, atau kepercayaan habis lagi, warga **rusuh** satu menit dan permainan selesai.

## Duel

- Layani desamu untuk dapat koin. Desa bertambah sampai paling banyak 3. Pemenang ditentukan dari poin setelah 5 triwulan.
- Tombol **Toko** (laptop: B atau angka) berisi 14 barang: pagar, kulit pisang, jerat, lubang galian, polisi, buaya muara, ayam jago, tukang gosip, pawang hujan, bom kentut, dan lainnya.
- Lubang menahan 30 detik, polisi memborgol 1 menit. Pencet tombol aksi terus biar cepat lepas, atau bayar denda.
- Mau coba sendirian dulu? Pilih Duel, lalu **Latihan lawan bot**.

## Kendali

| | Laptop | HP |
|---|---|---|
| Jalan | WASD atau panah | Geser jempol kiri |
| Aksi: lempar, teriak, siram, gali | Spasi | Tombol oranye |
| Ngebut | Shift | Tombol kuning |

## Poin, kostum, dan akun

Permainan yang selesai memberi poin kostum. Tukarkan di **Lemari kostum**: topi, baju, celana, sayap, aura, kostum penuh, dan jejak, masing-masing 50 pilihan. Kostum tidak menambah kekuatan.

- Tanpa akun, poin dan kostum tersimpan di browser itu saja.
- Dengan akun, tersimpan di Supabase dan bisa dibuka dari perangkat lain. Akun cukup nama pengguna dan kata sandi, tanpa email.
- **Kata sandi yang lupa tidak bisa dipulihkan**, karena tidak ada email.
- Poin dihitung di browser pemain, jadi orang yang paham bisa memalsukannya. Database membatasi 900 poin per permainan dan 12.000 per hari. Jangan dipakai untuk hadiah sungguhan.

## Main lewat internet

Folder `public` otomatis naik ke GitHub Pages setiap ada perubahan di branch `main`. Tidak perlu server game: browser pembuat room yang menjalankan permainan, dan Supabase mempertemukan pemainnya. Kalau pembuat room keluar, pemain lain otomatis melanjutkan.

- Pembuat room sebaiknya memakai laptop dengan internet stabil.
- Beberapa jaringan kantor dan seluler menolak sambungan langsung. Pemain seperti itu lewat jalur cadangan, paling banyak 4 orang per room.
- Paket gratis Supabase punya batas koneksi dan pesan. Cek pemakaian di dashboard kalau dipakai acara besar.

Isi Supabase untuk game ini: skema `ring_dalam`, fungsi `ring_*`, dan edge function `ring-daftar`. Sumbernya ada di folder `supabase`.

`Dockerfile` tetap ada kalau mau menjalankan mode server di Render, Railway, Fly.io, atau VPS.

## Buat acara atau booth

Buka `http://localhost:8080/layar` di TV atau proyektor (`/layar?m=duel` untuk duel). Isinya kamera keliling, papan skor, dan QR.

WiFi kantor atau hotel sering melarang perangkat saling terhubung. Kalau HP tidak bisa membuka alamatnya, pakai hotspot atau router sendiri. Coba dulu sebelum acara.

## Ubah isi

Teks, wilayah, desa, barang, soal musyawarah, toko, dan angka keseimbangan ada di `public/shared/config.js`. Daftar kostum ada di `public/shared/kostum.js`. Simpan, lalu jalankan ulang `MULAI.bat`.

Nama desa di game ini fiktif. Soal musyawarah ditulis untuk game, jadi periksa dulu sebelum dipakai sebagai materi resmi.

## Tes

`npm test` untuk aturan main, `npm run test:load` untuk uji 35 pemain sekaligus, `node test/balance.mjs` dan `node test/duel.mjs` untuk keseimbangan.
