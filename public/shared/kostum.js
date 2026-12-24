// Katalog toko: 7 kategori x 50 varian. Urutan = dari yang murah ke yang mewah.
// Tiap baris: nama|gaya|warna utama|warna kedua. Bentuk 3D-nya dibuat di js/kostum3d.js.
const P = (s) => s.trim().split('\n').map((l) => { const [nama, gaya, a, b] = l.trim().split('|'); return { nama, gaya, a: '#' + a, b: '#' + (b || a) }; });

export const KATEGORI = [
  { key: 'topi', nama: 'Topi', kali: 10, isi: P(`
Helm Proyek Putih|helm|ffffff|f2c230
Caping Tani|caping|e8cf8e|e5383b
Topi Pet Merah|pet|e5383b|ffffff
Topi Rimba|rimba|a08c5b|3d3c43
Kupluk Abu|kupluk|8d99ae|f4efe3
Bandana Hijau|bandana|3fa34d|f2c230
Peci Hitam|peci|23222a|23222a
Helm Safety Biru|helm|2f7fe0|ffffff
Topi Ember Kotak|rimba|ee6ab0|ffffff
Kacamata Renang|kacamata|19b5b0|f2c230
Laung Banjar|laung|c1272d|f2c230
Topi Koki|koki|ffffff|e6e0d2
Topi Pantai Pita Biru|caping|f4e2bd|2f7fe0
Headphone DJ|headphone|7b4fd0|19b5b0
Topi Ulang Tahun|pesta|ff6a13|f2c230
Helm Lampu Tambang|lampu|ff6a13|fff3a0
Topi Sinterklas|santa|e5383b|ffffff
Bando Kelinci|kelinci|ffffff|f7a8c4
Topi Koboi Cokelat|koboi|8a5a3a|f2c230
Baret Seniman|baret|7a1f3d|f4efe3
Jamur Merah|jamur|e5383b|ffffff
Topi Wisuda|wisuda|23222a|f2c230
Bando Kucing|kucing|3d3c43|f7a8c4
Topi Detektif|pet|a9764c|5d4333
Blangkon Sogan|laung|5d3a1f|d9a441
Topi Bajak Laut|bajak|23222a|ffffff
Helm Pemadam|pemadam|e5383b|f2c230
Baling-Baling Bambu|baling|f2c230|2f7fe0
Rambut Mohawk|mohawk|ff3d8b|23222a
Topi Sulap|sulap|23222a|e5383b
Bola Disko|bola|dfe8f5|7ec8e3
Tanduk Banteng|tanduk|5b4636|f4efe3
Topi Es Krim|eskrim|f7a8c4|d9a05b
Helm Astronot|gelembung|ffffff|ff6a13
Paruh Enggang|enggang|23222a|f2c230
Durian Nyangkut|durian|8a9a3b|5d7a2a
Topi Penyihir|penyihir|4b2e83|f2c230
Mahkota Bunga|bunga|ee6ab0|5cc26a
Helm Viking|tanduk|8d99ae|f4efe3
Akuarium Mini|gelembung|7ec8e3|ff6a13
Topi Samurai|samurai|7a1f1f|f2c230
Mahkota Es|mahkota|bfe9f7|2f7fe0
Rambut Api|api|ff6a13|f2c230
Mahkota Raja|mahkota|f2c230|e5383b
Tanduk Naga|naga|2f8f5b|f2c230
Halo Malaikat|halo|ffe680|ffffff
Mahkota Payung Dayak|payung|e5383b|ffffff
Otak Alien|alien|7ee081|23222a
Kepala Gunung Api|gunung|5b4a45|ff6a13
Mahkota Kristal Borneo|kristal|b388ff|7ef0ff`) },
  { key: 'baju', nama: 'Baju', kali: 10, isi: P(`
Rompi Proyek Kuning|rompi|f2c230|ffffff
Kaos Polos Putih|kaos|ffffff|e6e0d2
Kaos Garis Pelaut|garis|ffffff|2f5fa8
Kemeja Lapangan|kemeja|c8b48a|8a5a3a
Hoodie Abu|hoodie|8d99ae|f4efe3
Jersey Nomor 1|jersey|e5383b|ffffff
Kaos Garis Lebah|garis|f2c230|23222a
Rompi Pelampung|pelampung|ff6a13|23222a
Kemeja Pantai|bunga|19b5b0|f2c230
Hoodie Oranye|hoodie|ff6a13|23222a
Jersey Garuda|jersey|c1272d|f2c230
Batik Parang|batik|5d3a1f|e8cf8e
Kaos Tambang|kaos|3d3c43|ff6a13
Rompi Pemancing|rompi|6b7a3a|e8cf8e
Sasirangan Hijau|sasirangan|2f8f5b|f2e27a
Kemeja Flanel|kotak|c1272d|23222a
Jaket Kulit|jaket|23222a|c9d0dc
Baju Koki|kemeja|ffffff|e5383b
Batik Mega Mendung|batik|1f4e8c|bfe0f7
Hoodie Pelangi|garis|ee6ab0|7ec8e3
Jas Hujan Kuning|jaket|ffd93b|2f7fe0
Kemeja Bunga Sakura|bunga|f7a8c4|ffffff
Sasirangan Ungu|sasirangan|6b3fa0|ffb3e6
Jersey Biru Langit|jersey|7ec8e3|ffffff
Sweter Rajut Merah|kotak|e5383b|ffffff
Batik Dayak|batik|23222a|e5383b
Jas Kantor|jas|2c3a57|e5383b
Baju Karateka|kimono|ffffff|23222a
Rompi Bulu|bulu|a9764c|f4efe3
Sasirangan Senja|sasirangan|ff6a13|7a1f3d
Jas Pengantin|jas|f4efe3|f2c230
Kimono Naga|kimono|c1272d|f2c230
Seragam Pilot|jas|1b2a49|f2c230
Baju Zirah Besi|zirah|a9b4c2|5b6573
Jubah Pahlawan|jubah|2f7fe0|e5383b
Baju Lumut|bulu|5cae4f|a6d06c
Jaket Neon|jaket|23222a|39ff88
Tuksedo Hitam|jas|15141a|ffffff
Jubah Penyihir|jubah|4b2e83|f2c230
Baju Sisik Ikan|sisik|19b5b0|bfe9f7
Zirah Perunggu|zirah|b5793a|5d3a1f
Baju Galaksi|bintang|1c1440|ffe680
Jubah Bayangan|jubah|23222a|7b4fd0
Zirah Samurai|sisik|7a1f1f|f2c230
Baju Lahar|retak|2b2023|ff6a13
Zirah Es|zirah|bfe9f7|2f7fe0
Jubah Raja|jubah|c1272d|fff3dc
Sisik Naga Hijau|sisik|2f8f5b|f2c230
Zirah Emas|zirah|f2c230|a87900
Baju Bintang Jatuh|bintang|3b1c6b|7ef0ff`) },
  { key: 'celana', nama: 'Celana', kali: 8, isi: P(`
Celana Kerja Biru|polos|2c3a57
Celana Pendek Khaki|pendek|c8b48a
Celana Training Hitam|garis|23222a|ffffff
Jeans Biru|tambal|3b6aa8|2c4f80
Sarung Kotak Hijau|sarung|2f8f5b|f4efe3
Celana Kargo|kargo|6b7a3a|4a5528
Celana Pendek Pantai|pendek|19b5b0
Celana Merah|polos|c1272d
Celana Training Merah|garis|e5383b|ffffff
Jeans Abu|tambal|6b7280|4b5563
Sarung Samarinda|sarung|7a1f3d|f2c230
Celana Kargo Gurun|kargo|d0b07a|a88850
Celana Pendek Oranye|pendek|ff6a13
Celana Putih|polos|f4efe3
Celana Balon Ungu|balon|7b4fd0|f2c230
Jeans Belel|tambal|7fa6d6|ffffff
Celana Training Emas|garis|23222a|f2c230
Sarung Batik|sarung|5d3a1f|e8cf8e
Celana Pendek Bola|pendek|ffffff
Celana Kargo Malam|kargo|2b2930|55525e
Celana Merah Muda|polos|ee6ab0
Celana Balon Aladin|balon|19b5b0|f2c230
Jeans Tambal Warna|tambal|3b6aa8|ff6a13
Sarung Sasirangan|sarung|6b3fa0|ffb3e6
Celana Bulu Domba|bulu|f4efe3|e0d6c0
Celana Training Neon|garis|15141a|39ff88
Celana Zirah Besi|zirah|a9b4c2|5b6573
Rok Lipit Merah|sarung|e5383b|ffffff
Celana Balon Badut|balon|e5383b|7ec8e3
Celana Bulu Beruang|bulu|8a5a3a|5d3a1f
Celana Toska|polos|19b5b0
Celana Kargo Lumpur|kargo|8a5a3a|5d4333
Zirah Perunggu|zirah|b5793a|5d3a1f
Celana Pendek Api|pendek|e5383b
Celana Garis Biru|garis|2f7fe0|ffffff
Celana Bulu Biru|bulu|2f7fe0|7ec8e3
Celana Balon Malam|balon|1c1440|ffe680
Rok Rumput|sarung|8fae4a|e8cf8e
Zirah Hitam|zirah|2b2930|e5383b
Jeans Emas|tambal|c99a2e|ffe680
Celana Bulu Yeti|bulu|dff3fb|7ec8e3
Zirah Es|zirah|bfe9f7|2f7fe0
Celana Balon Permen|balon|f7a8c4|ffffff
Celana Garis Harimau|garis|ff9a2e|23222a
Rok Awan|sarung|ffffff|bfe9f7
Zirah Naga|zirah|2f8f5b|f2c230
Celana Bulu Api|bulu|ff6a13|f2c230
Zirah Lahar|zirah|3a2a2a|ff6a13
Celana Galaksi|garis|1c1440|b388ff
Zirah Emas|zirah|f2c230|a87900`) },
  { key: 'sayap', nama: 'Sayap', kali: 13, isi: P(`
Sayap Kardus|kardus|c49a6c|8a5a3a
Sayap Daun Pisang|daun|5cae4f|a6d06c
Sayap Capung|capung|cfeef5|7ec8e3
Sayap Kupu Kuning|kupu|f2c230|ff6a13
Sayap Ayam|bulu|f4efe3|e5383b
Sayap Kelelawar|kelelawar|3d3c43|7a1f3d
Sayap Daun Gugur|daun|e08a2e|c1272d
Sayap Kupu Biru|kupu|2f7fe0|7ec8e3
Sayap Merpati|bulu|dfe3ea|9fb0c4
Sayap Capung Merah|capung|ffd0c2|e5383b
Baling-Baling Kipas|mesin|c9d0dc|2f7fe0
Sayap Kupu Merah Muda|kupu|ee6ab0|ffffff
Sayap Gagak|bulu|23222a|4b4a57
Sayap Peri Hijau|peri|b9f5c0|5cc26a
Sayap Kardus Roket|kardus|e5383b|f2c230
Sayap Kelelawar Ungu|kelelawar|4b2e83|b388ff
Sayap Jati|daun|8a5a3a|c98a57
Sayap Raja Udang|bulu|19b5b0|ff6a13
Panel Surya|panel|23406e|cfe0f2
Sayap Peri Merah Muda|peri|ffd6ea|ee6ab0
Sayap Kupu Macan|kupu|ff9a2e|23222a
Sayap Enggang|bulu|23222a|ffffff
Jetpack Kerja|jet|8d99ae|ff6a13
Sayap Capung Emas|capung|ffe9a8|f2c230
Sayap Elang|bulu|8a5a3a|f4efe3
Sayap Pari|kelelawar|2f5d86|bfe0f7
Sayap Kristal Biru|kristal|7ec8e3|ffffff
Sayap Kupu Malam|kupu|2c2140|b388ff
Sayap Mesin Uap|mesin|b5793a|f2c230
Sayap Peri Emas|peri|fff0b8|f2c230
Sayap Kakatua|bulu|ffffff|f2c230
Sayap Kristal Hijau|kristal|5cc26a|d9ffe0
Jetpack Neon|jet|23222a|39ff88
Sayap Merak|merak|1f7a6b|2f7fe0
Sayap Naga Hijau|naga|2f8f5b|a6d06c
Sayap Tulang|tulang|f4efe3|cfc6b4
Sayap Malaikat|bulu|ffffff|fff3a0
Sayap Naga Merah|naga|c1272d|ff9a4d
Sayap Kristal Ungu|kristal|b388ff|ffffff
Sayap Robot|mesin|e8edf5|e5383b
Sayap Bayangan|kelelawar|15141a|7b4fd0
Sayap Merak Putih|merak|f4f7fb|bfe9f7
Sayap Api|api|ff6a13|f2c230
Sayap Naga Es|naga|bfe9f7|2f7fe0
Sayap Api Biru|api|2f7fe0|7ef0ff
Sayap Tulang Emas|tulang|f2c230|a87900
Sayap Merak Emas|merak|f2c230|c1272d
Sayap Pelangi|bulu|ee6ab0|7ec8e3
Sayap Naga Emas|naga|f2c230|e5383b
Sayap Cahaya|kristal|fff3a0|ffffff`) },
  { key: 'aura', nama: 'Aura', kali: 12, isi: P(`
Debu Kerja|bola:naik|e3c094|c98a57
Gelembung Sabun|bola:orbit|cfeef5|7ec8e3
Daun Berputar|daun:spiral|5cae4f|a6d06c
Bintang Kecil|bintang:orbit|f2c230|ffffff
Kubus Ajaib|kubus:orbit|2f7fe0|7ec8e3
Hati Melayang|hati:naik|e5383b|f7a8c4
Cincin Kuning|cincin:denyut|f2c230|ff6a13
Kelopak Sakura|daun:spiral|f7a8c4|ffffff
Not Lagu|nada:naik|7b4fd0|ee6ab0
Awan Mendung|awan:payung|8fa7b5|cfe0f2
Api Unggun|api:naik|ff6a13|f2c230
Koin Berputar|koin:orbit|f2c230|a87900
Salju Pribadi|bola:turun|ffffff|bfe9f7
Bintang Laut|bintang:spiral|ff9a4d|f7a8c4
Kubus Lumpur|kubus:naik|8a5a3a|c98a57
Kunang-Kunang|bola:spiral|d8ff6a|f2c230
Hati Orbit|hati:orbit|ee6ab0|ffffff
Cincin Air|cincin:denyut|19b5b0|7ec8e3
Daun Emas|daun:naik|f2c230|e08a2e
Pusaran Pasir|bola:pusar|e8cf8e|c9a466
Orkestra|nada:orbit|f2c230|e5383b
Bunga Salju|bintang:turun|bfe9f7|ffffff
Api Hijau|api:naik|3fa34d|d8ff6a
Hujan Koin|koin:turun|f2c230|fff3a0
Awan Pelangi|awan:payung|f7a8c4|7ec8e3
Petir Kuning|petir:orbit|f2c230|ffffff
Cincin Ganda Merah|cincin:orbit|e5383b|ff9a4d
Kristal Biru|kristal:orbit|7ec8e3|2f7fe0
Kubus Pelangi|kubus:spiral|ee6ab0|f2c230
Hujan Hati|hati:turun|f7a8c4|e5383b
Api Biru|api:pusar|2f7fe0|7ef0ff
Bintang Jatuh|bintang:turun|ffe680|ff9a4d
Tornado Daun|daun:pusar|74b84f|f2e27a
Petir Ungu|petir:orbit|b388ff|ffffff
Tata Surya|bola:orbit|ff9a4d|2f7fe0
Kristal Zamrud|kristal:spiral|3fa34d|d9ffe0
Konser|nada:pusar|19b5b0|ee6ab0
Cincin Saturnus|cincin:orbit|e8cf8e|b388ff
Api Neraka|api:orbit|c1272d|ff6a13
Badai Pribadi|awan:payung|3d3c43|f2c230
Brankas Pecah|koin:pusar|f2c230|3fa34d
Kristal Darah|kristal:orbit|c1272d|ff8a70
Badai Petir|petir:pusar|7ef0ff|f2c230
Galaksi Mini|bintang:pusar|b388ff|7ef0ff
Hati Emas|hati:pusar|f2c230|ffffff
Matriks|kubus:turun|39ff88|15141a
Kristal Cahaya|kristal:pusar|fff3a0|ffffff
Lingkaran Sihir|cincin:pusar|7b4fd0|7ef0ff
Phoenix|api:spiral|ff3d2e|ffe680
Dewa Petir|petir:spiral|ffffff|f2c230`) },
  { key: 'kostum', nama: 'Kostum', kali: 15, isi: P(`
Karung Beras|karung|e6dcc0|c1272d
Batu Bara|batu|2b2930|55525e
Kotak Kardus|kotak|c49a6c|8a5a3a
Pisang|pisang|f2c230|5d4333
Sapi Perah|sapi|ffffff|23222a
Ayam Jago|ayam|c1272d|f2c230
Hantu Seprai|hantu|ffffff|23222a
Kelinci Putih|kelinci|ffffff|f7a8c4
Durian|durian|9aa83f|5d7a2a
Semangka|semangka|3fa34d|e5383b
Kucing Oren|kucing|ff9a2e|ffffff
Bekantan|bekantan|c47a3a|f0c79a
Mumi|mumi|ece3cc|b5a988
Bebek Karet|bebek|ffd93b|ff6a13
Panda|panda|ffffff|23222a
Dump Truck|truk|f2c230|3d3c43
Beruang Madu|beruang|3a2a22|f2c230
Robot Kaleng|robot|a9b4c2|e5383b
Orangutan|bekantan|b5532a|7a3a1f
Ninja Hitam|ninja|23222a|e5383b
Buaya Muara|buaya|5d7a3a|e8e2b0
Katak|katak|5cae4f|f4efe3
Gurita|gurita|ee6ab0|ffffff
Bajak Laut|bajak|7a1f3d|f2c230
Ikan Badut|ikan|ff6a13|ffffff
Kaktus|kaktus|3f8c55|ee6ab0
Dinosaurus|dino|5cae4f|ff9a2e
Astronot|astronot|f4f7fb|ff6a13
Kucing Hitam|kucing|23222a|f2c230
Koboi Senja|koboi|8a5a3a|e5383b
Ninja Emas|ninja|c99a2e|23222a
Penyihir Agung|penyihir|4b2e83|f2c230
Hiu|hiu|5b7fa6|ffffff
Robot Emas|robot|f2c230|2f7fe0
Ksatria Besi|ksatria|a9b4c2|c1272d
Badut|badut|7ec8e3|e5383b
Burung Enggang|enggang|23222a|f2c230
Pahlawan Bertopeng|pahlawan|2f7fe0|e5383b
Alien Hijau|alien|7ee081|23222a
Lebah|lebah|f2c230|23222a
Kerangka|kerangka|23222a|f4efe3
Astronot Neon|astronot|23222a|39ff88
Dino Lahar|dino|3a2a2a|ff6a13
Iblis Merah|iblis|c1272d|23222a
Ksatria Hitam|ksatria|2b2930|7b4fd0
Pahlawan Malam|pahlawan|23222a|f2c230
Naga Hijau|naga|2f8f5b|f2c230
Raja Es|raja|bfe9f7|2f7fe0
Ksatria Emas|ksatria|f2c230|c1272d
Naga Emas|naga|f2c230|c1272d`) },
  { key: 'jejak', nama: 'Jejak', kali: 8, isi: P(`
Jejak Debu|bola|e3c094|c98a57
Jejak Lumpur|bola|8a5a3a|5d4333
Jejak Daun|daun|5cae4f|a6d06c
Jejak Air|bola|7ec8e3|ffffff
Jejak Kerikil|kubus|a7a29a|8d99ae
Jejak Bunga|daun|ee6ab0|f2c230
Jejak Bintang|bintang|f2c230|ffffff
Jejak Hati|hati|e5383b|f7a8c4
Jejak Pasir|bola|e8cf8e|f4e2bd
Jejak Kubus Merah|kubus|e5383b|ff9a4d
Jejak Koin|koin|f2c230|a87900
Jejak Nada|nada|7b4fd0|19b5b0
Jejak Daun Gugur|daun|e08a2e|c1272d
Jejak Salju|bola|ffffff|bfe9f7
Jejak Batu Bara|kubus|23222a|55525e
Jejak Cincin Biru|cincin|2f7fe0|7ec8e3
Jejak Bintang Merah|bintang|e5383b|f2c230
Jejak Sakura|daun|f7a8c4|ffffff
Jejak Awan|awan|ffffff|dfe8f5
Jejak Hati Biru|hati|2f7fe0|7ec8e3
Jejak Api|api|ff6a13|f2c230
Jejak Permen|kubus|ee6ab0|7ec8e3
Jejak Gelembung|bola|cfeef5|b388ff
Jejak Nada Emas|nada|f2c230|ff6a13
Jejak Cincin Kuning|cincin|f2c230|ffffff
Jejak Mendung|awan|8fa7b5|5b6573
Jejak Bintang Laut|bintang|ff9a4d|19b5b0
Jejak Perak|koin|dfe8f5|8d99ae
Jejak Api Hijau|api|39ff88|3fa34d
Jejak Hati Emas|hati|f2c230|ffffff
Jejak Kristal|kristal|7ec8e3|ffffff
Jejak Petir|petir|f2c230|ffffff
Jejak Rumput Neon|daun|39ff88|d8ff6a
Jejak Cincin Merah|cincin|e5383b|ff9a4d
Jejak Awan Kapas|awan|f7a8c4|ffffff
Jejak Zamrud|kristal|3fa34d|d9ffe0
Jejak Api Biru|api|2f7fe0|7ef0ff
Jejak Nada Neon|nada|39ff88|ee6ab0
Jejak Kubus Es|kubus|bfe9f7|ffffff
Jejak Petir Ungu|petir|b388ff|ffffff
Jejak Rubi|kristal|c1272d|ff8a70
Jejak Harta|koin|f2c230|e5383b
Jejak Bintang Galaksi|bintang|b388ff|7ef0ff
Jejak Cincin Sihir|cincin|7b4fd0|7ef0ff
Jejak Bara|api|c1272d|ff6a13
Jejak Hati Pelangi|hati|ee6ab0|7ec8e3
Jejak Badai|petir|7ef0ff|2f7fe0
Jejak Awan Senja|awan|ff9a4d|ee6ab0
Jejak Kristal Cahaya|kristal|fff3a0|ffffff
Jejak Phoenix|api|ff3d2e|ffe680`) },
];
export const N_VARIAN = 50, MODAL_AWAL = 150;
// i = nomor varian 1..50. Rumus yang sama persis dipakai di database.
export const harga = (kat, i) => 5 * Math.floor(((200 + 60 * i + 4 * i * i) * KATEGORI[kat].kali * 2 + 250) / 500);
export const bacaLook = (s) => { const l = String(s || '').split('.').map((x) => Math.min(N_VARIAN, Math.max(0, x | 0))); while (l.length < KATEGORI.length) l.push(0); return l.slice(0, KATEGORI.length); };
export const tulisLook = (l) => l.join('.');
