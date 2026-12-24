// Semua konten & angka penyetelan game. Ubah teks atau tingkat kesulitan dari sini.

export const TICK = 0.05;          // detik per langkah simulasi (20 Hz)
export const SNAP_EVERY = 2;       // kirim keadaan tiap 2 langkah (10 Hz)
export const MAX_PLAYERS = 40;     // manusia per room
export const DUR_KERJA = 80;       // lama satu triwulan (detik)
export const DUR_LAPORAN = 15;     // jeda Laporan Triwulan + voting
export const DUR_TAMAT = 18;       // layar tamat sebelum mulai ulang

// 8 barang = 8 program utama PPM (Kepmen ESDM 1824 K/30/MEM/2018)
export const GOODS = [
  { key: 'buku',    nama: 'Buku',          pilar: 'Pendidikan',              depo: 'Taman Baca',        warna: '#2f7fe0' },
  { key: 'obat',    nama: 'Kotak Obat',    pilar: 'Kesehatan',               depo: 'Klinik',            warna: '#e5383b' },
  { key: 'bibit',   nama: 'Bibit Pohon',   pilar: 'Lingkungan',              depo: 'Persemaian',        warna: '#3fa34d' },
  { key: 'modal',   nama: 'Modal Usaha',   pilar: 'Kemandirian ekonomi',     depo: 'Koperasi',          warna: '#f2c230' },
  { key: 'semen',   nama: 'Semen',         pilar: 'Infrastruktur',           depo: 'Gudang Material',   warna: '#8d99ae' },
  { key: 'alat',    nama: 'Kotak Alat',    pilar: 'Pekerjaan & pendapatan',  depo: 'Balai Latihan',     warna: '#ff6a13' },
  { key: 'rebana',  nama: 'Rebana',        pilar: 'Sosial budaya',           depo: 'Sanggar Seni',      warna: '#d63a8e' },
  { key: 'stempel', nama: 'Stempel',       pilar: 'Kelembagaan komunitas',   depo: 'Sekretariat',       warna: '#7b4fd0' },
  // barang khas wilayah, hanya ada di posko wilayahnya
  { key: 'es',      nama: 'Es Balok',      pilar: 'Pesisir',      depo: 'Posko Pesisir',    warna: '#7ec8e3' },
  { key: 'adat',    nama: 'Seserahan Adat', pilar: 'Pedalaman',   depo: 'Posko Pedalaman',  warna: '#b5633c' },
  { key: 'pipa',    nama: 'Pipa Air',      pilar: 'Pegunungan',   depo: 'Posko Pegunungan', warna: '#5b7fa6' },
  { key: 'berkas',  nama: 'Berkas Izin',   pilar: 'Perkotaan',    depo: 'Posko Kota',       warna: '#e8b04a' },
  { key: 'masker',  nama: 'Masker',        pilar: 'Pulau Api',    depo: 'Posko Pulau Api',  warna: '#cfe8ee' },
  { key: 'warga',   nama: 'Warga',         pilar: 'Penyelamatan', depo: '',                 warna: '#f0a35e' },
];
export const NG = 8, ES = 8, ADAT = 9, PIPA = 10, BERKAS = 11, MASKER = 12, WARGA = 13;

export const MASA = 24;            // umur tambang dalam triwulan (6 tahun)
export const T_BAHAGIA = 45;       // semua desa harus bahagia selama ini (detik)
export const DUR_DEMO = 45, DUR_RUSUH = 60;

// Wilayah. sabar: lama menunggu, afirmasi: besar kepercayaan yang didapat, lebih: tambahan jumlah permintaan
export const WILAYAH = [
  { key: 'tambang', nama: 'Ring Satu',  ket: 'Desa di sekitar tambang.', sabar: 1, afirmasi: 1, lebih: 0, goods: [], bencana: ['banjir', 'puting'], npc: {} },
  { key: 'pesisir', nama: 'Pesisir',    ket: 'Es balok meleleh di jalan. Awas buaya dan tsunami.', sabar: 1.05, afirmasi: 1, lebih: 0, goods: [8, 3, 1], bencana: ['tsunami', 'banjir'], npc: { buaya: 2 } },
  { key: 'pedalaman', nama: 'Pedalaman', ket: 'Permisi dulu ke tetua sebelum mengantar. Awas bekantan jahil.', sabar: 1.25, afirmasi: 1.2, lebih: 0, adat: true, goods: [9, 0, 2], bencana: ['karhutla', 'puting'], npc: { monyet: 3 } },
  { key: 'gunung', nama: 'Pegunungan',  ket: 'Warganya susah percaya dan pipa itu berat. Awas longsor.', sabar: 1.2, afirmasi: 0.55, lebih: 0, goods: [10, 4, 5], bencana: ['longsor', 'gempa'], npc: {} },
  { key: 'kota', nama: 'Perkotaan',     ket: 'Semua serba buru-buru. Ada preman, provokator, dan motor ngebut.', sabar: 0.8, afirmasi: 0.9, lebih: 0, goods: [11, 7, 6], bencana: ['kebakaran', 'banjir', 'gempa'], npc: { preman: 2, provokator: 1, motor: 3 } },
  { key: 'pulau', nama: 'Pulau Api',    ket: 'Gunungnya aktif dan permintaannya banyak.', sabar: 1.1, afirmasi: 0.8, lebih: 1, goods: [12, 1, 4], bencana: ['letusan', 'tsunami', 'gempa'], npc: { buaya: 2, monyet: 1 } },
];
export const NPC = ['buaya', 'monyet', 'preman', 'provokator', 'motor', 'bola', 'puting', 'polisi', 'ayam'];

// Poin toko yang dibawa pulang setelah permainan selesai
export const HADIAH_MAX = 900;
export function hadiah(skor, o = {}) {
  let n = 20 + Math.sqrt(Math.max(0, skor)) * 7 + Math.min(24, o.q || 0) * 6;
  if (o.cara === 'bahagia') n += 250; else if (o.cara === 'masa') n += 180;
  if (o.posisi >= 0) n += Math.round(180 * (1 - o.posisi / Math.max(1, o.n)));
  return Math.round(Math.min(HADIAH_MAX, n));
}

// Mode duel
export const DUEL_Q = 5, DUEL_MAX = 18, DUEL_MIN = 4;
export const TOKO = [
  { key: 'pagar',   nama: 'Pagar Batas',      harga: 25, ket: 'Pasang pagar di depanmu. Lawan harus membongkarnya.' },
  { key: 'pisang',  nama: 'Kulit Pisang',     harga: 12, ket: 'Yang menginjak terpeleset 3 detik.' },
  { key: 'jerat',   nama: 'Jerat Tali',       harga: 30, ket: 'Yang menginjak tergantung 10 detik.' },
  { key: 'lubang',  nama: 'Lubang Galian',    harga: 55, ket: 'Yang jatuh terjebak 30 detik. Pencet aksi biar cepat naik.' },
  { key: 'polisi',  nama: 'Panggil Polisi',   harga: 90, ket: 'Menjaga desamu 40 detik. Yang tertangkap diborgol 1 menit.' },
  { key: 'buaya',   nama: 'Buaya Muara',      harga: 60, ket: 'Muncul di desa lawan terdekat dan memakan ternaknya.' },
  { key: 'ayam',    nama: 'Ayam Jago Galak',  harga: 35, ket: 'Mematuk siapa pun yang mendekati desamu.' },
  { key: 'provokator', nama: 'Tukang Gosip',  harga: 45, ket: 'Menurunkan kepercayaan warga di desa lawan terdekat.' },
  { key: 'dukun',   nama: 'Pawang Hujan',     harga: 40, ket: 'Semua lawan jalan lambat 10 detik.' },
  { key: 'kentut',  nama: 'Bom Kentut',       harga: 28, ket: 'Lawan di dekatmu pusing, arah jalannya terbalik 7 detik.' },
  { key: 'lem',     nama: 'Aspal Basah',      harga: 22, ket: 'Genangan lengket yang bikin lawan merayap.' },
  { key: 'kopi',    nama: 'Kopi Tubruk',      harga: 20, ket: 'Lari 35% lebih cepat selama 15 detik.' },
  { key: 'ojek',    nama: 'Ojek Kilat',       harga: 35, ket: 'Satu permintaan desamu langsung beres.' },
  { key: 'tameng',  nama: 'Rompi K3',         harga: 30, ket: 'Menahan satu gangguan berikutnya.' },
];

// Nama desa fiktif. Kalau ada yang sama dengan nama asli, itu kebetulan.
export const DESA = ['Sumber Rukun', 'Karang Guyub', 'Rantau Damai', 'Muara Harap', 'Batu Ceria',
  'Telaga Akur', 'Simpang Rembuk', 'Padang Lapang', 'Bukit Semangat', 'Sungai Senyum', 'Teluk Kompak',
  'Tanjung Sabar', 'Gunung Riang', 'Danau Teduh', 'Lembah Asri', 'Pulau Gotong', 'Hulu Sejuk', 'Kampung Mapan',
  'Pantai Lestari', 'Muara Camar', 'Bagan Berkah', 'Rimba Tutur', 'Hulu Petuah', 'Balai Leluhur', 'Puncak Kabut', 'Lereng Teguh', 'Batu Tegar',
  'Kota Lama', 'Pasar Terang', 'Simpang Lima', 'Kawah Harapan', 'Pesisir Bara', 'Teluk Abu'];

export const STAGE = ['Baru dibina', 'Mulai percaya', 'Berkembang', 'Aktif', 'Hampir mandiri', 'Mandiri'];

export const PROYEK = [
  { key: 'jembatan', nama: 'Jembatan Desa',    butuh: [4, 5] },
  { key: 'sekolah',  nama: 'Sekolah',          butuh: [0, 4] },
  { key: 'posyandu', nama: 'Posyandu',         butuh: [1, 4] },
  { key: 'pasar',    nama: 'Pasar Desa',       butuh: [3, 4] },
  { key: 'plts',     nama: 'Pompa Air Surya',  butuh: [2, 5] },
  { key: 'balai',    nama: 'Balai Warga',      butuh: [6, 7] },
];

export const UPGRADES = [
  { key: 'sepatu',  nama: 'Sepatu Safety Baru',   ket: 'Semua lari 7% lebih cepat',                 max: 5 },
  { key: 'tas',     nama: 'Tas Ransel Lapangan',  ket: 'Bisa bawa 1 barang lagi',                   max: 3 },
  { key: 'motor',   nama: 'Kopi Sachet',          ket: 'Ngebut lebih sering',                       max: 4 },
  { key: 'radio',   nama: 'Radio Komunikasi',     ket: 'Warga 10% lebih sabar menunggu',            max: 5 },
  { key: 'kader',   nama: 'Kader Desa',           ket: 'Kepercayaan turun 12% lebih sedikit',       max: 5 },
  { key: 'rambu',   nama: 'Rambu & Pengawalan',   ket: 'Dump truck 12% lebih pelan',                max: 4 },
  { key: 'humas',   nama: 'Buletin Desa',         ket: 'Kepercayaan naik 12% lebih banyak',         max: 5 },
  { key: 'k3',      nama: 'Toolbox Meeting',      ket: 'Bangun 30% lebih cepat kalau jatuh',        max: 3 },
  { key: 'toa',     nama: 'Toa Baru',             ket: 'Teriakan menjangkau lebih jauh',            max: 3 },
  { key: 'lengan',  nama: 'Senam Pagi',           ket: 'Lemparan 20% lebih jauh',                   max: 3 },
  { key: 'relawan', nama: 'Relawan Desa',         ket: 'Tambah 1 relawan yang ikut membantu',       max: 4 },
  { key: 'dana',    nama: 'Silaturahmi Akbar',    ket: 'Kepercayaan langsung +25',                  max: 999 },
];

export const EVENTS = {
  sapi:   { nama: 'Sapi masuk jalan hauling!', ket: 'Teriaki sapinya sampai masuk kandang' },
  debu:   { nama: 'Jalan hauling berdebu!',    ket: 'Naik truk air, sapu awan debunya' },
  hujan:  { nama: 'Hujan deras!',              ket: 'Hauling berhenti, tapi jalan licin' },
  blast:  { nama: 'Peledakan!',                ket: 'Keluar dari lingkaran merah sekarang' },
  rembuk: { nama: 'Warga minta musyawarah',    ket: 'Kumpul di lingkaran, jawab bareng' },
  tamu:   { nama: 'Tim penilai berkunjung',    ket: 'Penuhi kebutuhan desa ini, poin x3' },
  banjir:    { nama: 'Banjir!',             ket: 'Gendong warga yang terjebak ke halte' },
  tsunami:   { nama: 'Peringatan tsunami!', ket: 'Lari ke bukit evakuasi' },
  karhutla:  { nama: 'Kebakaran hutan!',    ket: 'Dekati api, pencet aksi untuk memadamkan' },
  kebakaran: { nama: 'Rumah warga terbakar!', ket: 'Dekati api, pencet aksi untuk memadamkan' },
  gempa:     { nama: 'Gempa bumi!',         ket: 'Hindari lingkaran merah, lalu tolong warga' },
  longsor:   { nama: 'Tanah longsor!',      ket: 'Hindari batu, bersihkan puing di desa' },
  letusan:   { nama: 'Gunung meletus!',     ket: 'Hindari lingkaran merah, padamkan api' },
  puting:    { nama: 'Angin puting beliung!', ket: 'Jauhi pusaran anginnya' },
};
export const ALAM = ['banjir', 'tsunami', 'karhutla', 'kebakaran', 'gempa', 'longsor', 'letusan', 'puting'];

export const PROPER = [
  { min: 85, nama: 'EMAS',  warna: '#f2c230', ket: 'Luar biasa. Warga dan tambang tumbuh bareng.' },
  { min: 68, nama: 'HIJAU', warna: '#3fa34d', ket: 'Lebih dari yang diwajibkan. Mantap.' },
  { min: 45, nama: 'BIRU',  warna: '#2f7fe0', ket: 'Sudah taat. Tahun depan kejar lebih.' },
  { min: 22, nama: 'MERAH', warna: '#e5383b', ket: 'Banyak yang terlewat. Perbaiki tahun depan.' },
  { min: -1, nama: 'HITAM', warna: '#15141a', ket: 'Gawat. Warga merasa ditinggal.' },
];

export const PANGKAT = [
  [0, 'Magang'], [300, 'Fasilitator'], [1000, 'Officer'], [2500, 'Senior Officer'], [5000, 'Supervisor'],
  [9000, 'Superintendent'], [15000, 'Manager'], [25000, 'Legenda Ring Satu'],
];

// Penutup kepala, terbuka sesuai total poin seumur hidup
export const TOPI = [
  { nama: 'Helm Proyek', min: 0 }, { nama: 'Caping', min: 300 }, { nama: 'Topi Rimba', min: 1000 },
  { nama: 'Laung Banjar', min: 2500 }, { nama: 'Helm Tanduk Sapi', min: 5000 }, { nama: 'Mahkota Emas', min: 15000 },
];

export const WARNA = ['#ff6a13', '#f2c230', '#2f7fe0', '#e5383b', '#3fa34d', '#d63a8e', '#7b4fd0', '#19b5b0', '#f7f3e8', '#9be15d'];

export const EMOTE = ['Gas!', 'Tolong ke sini!', 'Makasih!', 'Awas truk!', 'Siap, laksanakan!', 'Ngopi dulu'];

export const NAMA_BOT = ['Relawan Udin', 'Relawan Siti', 'Relawan Amat', 'Relawan Galuh', 'Relawan Ijai', 'Relawan Imah', 'Relawan Anang', 'Relawan Diang'];

// Musyawarah: pilihan pertama selalu yang paling tepat; urutannya diacak saat main.
export const REMBUK = [
  { t: 'Warga protes jalan depan rumah berdebu. Langkah pertama?', o: ['Datang, dengar, catat keluhannya', 'Bagi sembako biar tenang', 'Tunggu sampai reda sendiri'], k: 'Dengar dulu. Keluhan yang dicatat dan ditindaklanjuti membangun kepercayaan.' },
  { t: 'Mau bikin program baru di desa. Mulai dari mana?', o: ['Petakan kebutuhan dan potensi warga', 'Tiru program desa sebelah', 'Langsung beli barangnya'], k: 'Pemetaan sosial bikin program cocok dengan kebutuhan nyata.' },
  { t: 'Kelompok ternak minta sapi lagi, yang lama habis dijual. Gimana?', o: ['Evaluasi bareng, benahi cara kelola', 'Kasih lagi yang banyak', 'Bubarkan kelompoknya'], k: 'Tanpa evaluasi, bantuan cuma mengulang masalah yang sama.' },
  { t: 'Siapa yang sebaiknya memutuskan prioritas program desa?', o: ['Warga, pemerintah desa, dan perusahaan bareng', 'Perusahaan saja', 'Orang yang paling keras bicara'], k: 'Keputusan bersama bikin semua pihak merasa memiliki.' },
  { t: 'Rapat desa cuma dihadiri bapak-bapak. Sebaiknya?', o: ['Atur waktu supaya ibu dan pemuda bisa ikut', 'Lanjut saja, sudah kuorum', 'Rapatnya dibatalkan selamanya'], k: 'Kelompok yang jarang didengar sering punya kebutuhan yang berbeda.' },
  { t: 'Program sudah jalan 3 tahun. Tanda berhasilnya apa?', o: ['Warga bisa lanjut tanpa kita', 'Foto kegiatannya banyak', 'Anggarannya habis'], k: 'Tujuan akhirnya kemandirian, bukan ketergantungan.' },
  { t: 'Warga menagih janji yang belum ditepati. Kamu bilang apa?', o: ['Jujur soal kendala dan beri jadwal baru', 'Pura-pura tidak tahu', 'Janjikan yang lebih besar'], k: 'Kabar jujur lebih baik daripada janji baru yang belum pasti.' },
  { t: 'Air sumur warga keruh dan mereka menyalahkan tambang. Lalu?', o: ['Uji air bareng warga, buka hasilnya', 'Bantah saat itu juga', 'Suruh beli air galon'], k: 'Data yang diambil bersama lebih dipercaya semua pihak.' },
  { t: 'Bantuan mesin jahit menganggur di gudang desa. Kenapa biasanya?', o: ['Tidak ada pelatihan dan pasar', 'Warnanya kurang bagus', 'Warganya malas'], k: 'Barang perlu disertai keterampilan, pendampingan, dan pembeli.' },
  { t: 'Ada dua kelompok warga berebut lahan pasar. Peranmu?', o: ['Jadi penengah dan ajak musyawarah', 'Pilih yang kenal dekat', 'Biarkan sampai selesai'], k: 'Fasilitator menjaga proses tetap adil, bukan memihak.' },
  { t: 'Lubang bekas tambang terisi air. Sebelum dimanfaatkan warga?', o: ['Pastikan aman dan airnya layak', 'Langsung buka tempat renang', 'Tutup mata saja'], k: 'Keselamatan dan mutu air dicek dulu, baru bicara manfaat.' },
  { t: 'Bagaimana tahu manfaat program sepadan dengan biayanya?', o: ['Ukur dampaknya, misalnya dengan SROI', 'Kira-kira saja', 'Tanya teman sekantor'], k: 'SROI membandingkan nilai manfaat sosial dengan biaya yang dikeluarkan.' },
  { t: 'Pemuda desa butuh kerja. Langkah yang paling tahan lama?', o: ['Latih sesuai kebutuhan kerja di sekitar', 'Bagi uang tiap bulan', 'Suruh merantau semua'], k: 'Keterampilan yang dicari orang tetap berguna walau program selesai.' },
  { t: 'UMKM desa bikin keripik enak tapi sepi pembeli. Bantu apa?', o: ['Kemasan, izin, dan akses pasar', 'Borong sekali lalu selesai', 'Ganti jualan pulsa'], k: 'Akses pasar membuat usaha hidup terus, bukan sekali laku.' },
  { t: 'Kapan sebaiknya warga diajak bicara soal rencana program?', o: ['Sejak awal perencanaan', 'Waktu peresmian', 'Kalau sudah ada protes'], k: 'Dilibatkan sejak awal berarti ikut menjaga sampai akhir.' },
  { t: 'Tokoh desa minta bantuan khusus untuk keluarganya. Jawabanmu?', o: ['Tolak sopan, jelaskan kriteria terbuka', 'Kasih diam-diam', 'Marahi di depan umum'], k: 'Kriteria yang terbuka melindungi kamu dan warga.' },
  { t: 'Desa mau acara adat besar saat jadwal kegiatanmu. Kamu?', o: ['Geser jadwal dan ikut membantu acaranya', 'Tetap jalan sesuai jadwal', 'Minta acaranya dipindah'], k: 'Menghormati budaya setempat adalah modal utama hubungan baik.' },
  { t: 'Tambang suatu hari akan tutup. Desa disiapkan dengan apa?', o: ['Ekonomi yang tidak bergantung pada tambang', 'Pesta perpisahan', 'Tidak perlu disiapkan'], k: 'Persiapan pascatambang dimulai jauh sebelum tambang tutup.' },
];
