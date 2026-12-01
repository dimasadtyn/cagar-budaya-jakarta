# Skema data

Versi 0.2 · 1 Desember 2026. Versi 0.1 (30 Oktober 2026) dikunci bersama Disbud pada 6 November 2026.

Satu objek = satu cagar budaya. Kelima jenis (Benda, Struktur, Bangunan, Situs, Kawasan) memakai skema yang sama; isian yang tidak berlaku dibiarkan kosong dan bagiannya tidak tampil di website.

Sumber data utama: `data/cagar-budaya.xlsx`, sheet **Cagar Budaya**, satu baris per objek. Berkas ini dibuat pada 1 Desember 2026 dari hasil impor Excel Disbud (`DT_20250813_DataCagarBudayaDinasKebudayaan_v01.xlsx`) dan sejak itu menjadi sumber utama; Excel Disbud tidak dipakai lagi. Sheet **Petunjuk** menjelaskan setiap kolom, sheet **Pilihan** berisi daftar nilai untuk kolom berdaftar pilihan.

Kolom yang boleh berisi lebih dari satu nilai (Nama dahulu, Nama lain, Wilayah, Kecamatan, Kelurahan) dipisah titik koma (`;`).

## Isian

| Isian                | Tipe                                               | Wajib | Kolom Excel / sumber                        | Aturan                                                                                                                                                                   |
| -------------------- | -------------------------------------------------- | ----- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`                 | string                                             | ya    | ID                                          | `cb-0001` dst. Tidak boleh berubah. Kosongkan untuk objek baru; skrip impor mengisi nomor berikutnya dan menuliskannya kembali ke Excel                                  |
| `slug`               | string                                             | ya    | Slug                                        | Alamat halaman. Kosongkan untuk objek baru; dibuat dari Nama (huruf kecil, tanda hubung, maks. 70 karakter), bila bentrok ditambah nomor jalan lalu angka                |
| `nama`               | string                                             | ya    | Nama                                        | Spasi dirapikan                                                                                                                                                          |
| `kelompok`           | string \| null                                     | tidak | Kelompok                                    | Nama kelompok bila objek bagian dari satu kelompok, mis. "Golok Cakung" atau "Kompleks Gelanggang Olahraga Senayan"                                                      |
| `nama_dahulu`        | string[]                                           | tidak | Nama dahulu                                 | Ikut dicari dan tampil di bawah judul                                                                                                                                    |
| `nama_lain`          | string[]                                           | tidak | Nama lain                                   | Ikut dicari, tidak ditonjolkan                                                                                                                                           |
| `jenis`              | enum                                               | ya    | Jenis                                       | Benda, Struktur, Bangunan, Situs, atau Kawasan                                                                                                                           |
| `nomor_sk`           | string                                             | ya    | Nomor SK                                    | "Kepgub …" dinormalkan ke bentuk "Keputusan Gubernur DKI Jakarta Nomor 475 Tahun 1993". **Bukan ID**, tidak unik                                                         |
| `sk`                 | object \| null                                     | ya    | dari Nomor SK                               | `{ jenis: "Kepgub", nomor: "475", tahun: 1993 }` untuk penyaringan dan pengurutan; `null` bila nomor dan tahun tidak terbaca                                             |
| `wilayah`            | enum[]                                             | ya    | Wilayah                                     | Jakarta Pusat … Kepulauan Seribu, disimpan sebagai slug (`jakarta-pusat`). Array karena kawasan bisa melintasi wilayah                                                   |
| `kecamatan`          | string[]                                           | ya    | Kecamatan                                   |                                                                                                                                                                          |
| `kelurahan`          | string[]                                           | ya    | Kelurahan                                   | Array karena kawasan bisa mencakup beberapa kelurahan (Kota Tua: 6)                                                                                                      |
| `alamat`             | string                                             | ya    | Alamat                                      | Spasi dirapikan                                                                                                                                                          |
| `koordinat`          | `{lat, lng}` \| null                               | tidak | Koordinat                                   | Lihat "Koordinat" di bawah                                                                                                                                               |
| `kawasan_induk`      | string \| null                                     | tidak | Kawasan                                     | Nama objek berjenis Kawasan (saat ini Kawasan Kota Tua dan Gugusan Pulau Onrust), disimpan sebagai slug-nya                                                              |
| `area`               | string \| null                                     | tidak | Area                                        | Area bersejarah yang belum tercatat sebagai objek Kawasan (Menteng, Kebayoran Baru), dipakai sebagai filter. Area baru perlu label di `LABEL_AREA` (`src/lib/labels.ts`) |
| `kepemilikan`        | enum                                               | ya    | Kepemilikan                                 | Lihat pemetaan di bawah                                                                                                                                                  |
| `kepemilikan_detail` | enum \| null                                       | tidak | Kepemilikan                                 | `swasta-yayasan` \| `perorangan` (hanya untuk non-pemerintah)                                                                                                            |
| `pemilik`            | string \| null                                     | tidak | Pemilik                                     | **Hanya nama lembaga.** Diabaikan bila kepemilikan Perorangan                                                                                                            |
| `pengelola`          | string \| null                                     | tidak | Pengelola                                   | Aturan sama dengan `pemilik`                                                                                                                                             |
| `nilai_penting`      | string                                             | tidak | Nilai penting                               | Ditampilkan sebagai bagian **Sejarah** bila objek tidak punya `sejarah`                                                                                                  |
| `bacaan_terkait`     | `{judul, url?, keterangan?}[]`                     | tidak | `data/supplements.json`                     | Tampil sebagai bagian **Bacaan terkait**                                                                                                                                 |
| `foto`               | `{berkas, kecil?, kredit, lisensi, sumber_url?}[]` | tidak | `data/photos.json`, `data/supplements.json` | Foto 1 = sampul dan kartu; semua foto di Galeri foto                                                                                                                     |
| `model_3d`           | object \| null                                     | tidak | `data/3d-models.json`                       | Hanya 5 museum, dengan slug sebagai kunci. `{ model, point_cloud }`. `model` berupa jalur `.glb` di `public/models/`, atau `null` bila belum tersedia                    |

## Isian tambahan (`data/supplements.json`)

Isian yang tidak ada di Excel diisi di `data/supplements.json`, dengan slug sebagai kunci. Isinya digabung ke data hasil impor saat build.

`data/survey-2022.json` berbentuk sama dan berisi hasil Pemutakhiran Data Cagar Budaya 2022 (Jilid 1–3) untuk 209 objek: deskripsi, sejarah dan sumbernya, rincian (arsitek, tahun dibangun, fungsi), batas, dan kondisi. Urutan penggabungan: Excel, lalu `survey-2022.json`, lalu `supplements.json`; isian di `supplements.json` menimpa yang lain. Slug yang tidak dikenal membuat build gagal, supaya salah ketik langsung ketahuan. Semua isian boleh dihilangkan; bagian halamannya hanya tampil bila datanya ada.

| Isian                    | Tipe                                                                                                               | Tampil di                                                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `deskripsi`              | string, paragraf dipisah baris baru                                                                                | Bagian **Deskripsi**                                                                                                                         |
| `sejarah`                | string, paragraf dipisah baris baru                                                                                | Bagian **Sejarah**, menggantikan `nilai_penting` dari Excel                                                                                  |
| `sumber_sejarah`         | string[]                                                                                                           | Daftar **Sumber** di bawah Sejarah                                                                                                           |
| `rincian`                | `{tipe, arsitek, tahun_dibangun, gaya, fungsi, bahan, ukuran, pembuat, lokasi_simpan, luas, zona}`, semua opsional | Lembar data, di bawah Jenis                                                                                                                  |
| `kondisi`                | `{tahun, umum?, elemen: {nama, tingkat}[], bangunan?, lingkungan?, keterancaman?}`                                 | Bagian **Kondisi keterawatan**. `umum` juga tampil sebagai lencana di kepala halaman dan masuk ringkasan kondisi di halaman kawasan induknya |
| `batas`                  | `{utara?, timur?, selatan?, barat?}`                                                                               | Bagian Lokasi, "Batas-batas"                                                                                                                 |
| `akses`                  | string                                                                                                             | Bagian Lokasi, di bawah alamat (mis. stasiun atau halte terdekat)                                                                            |
| `lembar_pdf`             | `{berkas, ukuran_kb}`                                                                                              | Tombol "Unduh lembar data (PDF)". Berkas diletakkan di `public/`                                                                             |
| `foto`, `bacaan_terkait` | lihat tabel di atas                                                                                                |                                                                                                                                              |

`tingkat` dan `umum`: `terawat` \| `rusak-ringan` \| `rusak-sedang` \| `rusak-berat`.

Contoh:

```json
{
  "museum-bahari": {
    "deskripsi": "Deretan gudang panjang berlantai dua …\nDenahnya memanjang di tepi muara Ciliwung …",
    "rincian": { "arsitek": "…", "gaya": "…", "fungsi": "Museum" },
    "kondisi": {
      "tahun": 2022,
      "umum": "terawat",
      "elemen": [{ "nama": "Atap", "tingkat": "terawat" }],
      "keterancaman": "…"
    },
    "batas": { "utara": "Jl. Pasar Ikan" },
    "akses": "Terdekat: Stasiun KRL Jakarta Kota."
  }
}
```

**Dihapus atas masukan rapat:** periode dibangun, jam buka/tutup, timeline.

**Tidak dicatat:** nama dan nomor telepon narahubung pemilik/pengelola, karena termasuk data pribadi. Excel ini tidak punya kolom untuk itu.

## Pemetaan kepemilikan

| Kolom Kepemilikan   | `kepemilikan`       | `kepemilikan_detail` | Tampilan di website                                       |
| ------------------- | ------------------- | -------------------- | --------------------------------------------------------- |
| Pemerintah          | pemerintah          | –                    | "Pemerintah" (+ nama instansi bila ada)                   |
| Swasta/Yayasan      | non-pemerintah      | swasta-yayasan       | "Non-pemerintah · Swasta/Yayasan" (+ nama badan bila ada) |
| Perorangan          | non-pemerintah      | perorangan           | "Non-pemerintah · Perorangan" (tanpa nama)                |
| Belum ada informasi | belum-ada-informasi | –                    | "Belum ada informasi"                                     |

## Koordinat

Ditulis sebagai `lintang, bujur` dalam derajat desimal, misalnya `-6.135200, 106.813300`, sama dengan bentuk yang disalin dari Google Maps. Derajat-menit-detik (`06°14'28.32" LS 106°48'01.19" BT`) dan UTM zona 48S juga masih dikenali (`scripts/coordinates.ts`).

Koordinat yang tidak terbaca atau jatuh di luar poligon batas Provinsi DKI Jakarta (`data/dki-boundary.json`) membuat impor gagal dengan pesan baris yang bermasalah. Titik di luar kotak kasar wilayahnya hanya diberi peringatan.

## Impor

`npm run import` membaca `data/cagar-budaya.xlsx` dan menulis `data/heritage-sites.json`. Bila ada kesalahan (jenis, wilayah, kepemilikan, atau kawasan tidak dikenal; koordinat tak terbaca; ID atau slug ganda; isian wajib kosong), skrip menyebut nomor barisnya dan berhenti tanpa mengubah data website. Build website juga gagal bila `heritage-sites.json` tidak lolos validasi skema (zod).

| Berkas                     | Isi                                                       | Masuk git |
| -------------------------- | --------------------------------------------------------- | --------- |
| `data/cagar-budaya.xlsx`   | Data utama, diedit pengelola                              | ya        |
| `data/heritage-sites.json` | Hasil impor, terurut menurut `id`; jangan diedit langsung | ya        |
| `data/3d-models.json`      | Berkas model 3D lima museum                               | ya        |

## Contoh satu objek

```json
{
  "id": "cb-0002",
  "slug": "masjid-al-azhar",
  "nama": "Masjid Al-Azhar",
  "kelompok": null,
  "nama_dahulu": [],
  "nama_lain": ["Masjid Agung Al-Azhar"],
  "jenis": "bangunan",
  "nomor_sk": "Keputusan Gubernur DKI Jakarta Nomor 475 Tahun 1993",
  "sk": { "jenis": "Kepgub", "nomor": "475", "tahun": 1993 },
  "wilayah": ["jakarta-selatan"],
  "kecamatan": ["Kebayoran Baru"],
  "kelurahan": ["Selong"],
  "alamat": "Jl. Sisingamangaraja Nomor 1, Kel. Selong, Kec. Kebayoran Baru",
  "koordinat": { "lat": -6.2353, "lng": 106.7992 },
  "kawasan_induk": null,
  "area": "kebayoran-baru",
  "kepemilikan": "non-pemerintah",
  "kepemilikan_detail": "swasta-yayasan",
  "pemilik": null,
  "pengelola": "Yayasan Masjid Al-Azhar",
  "nilai_penting": "Dibangun pada tahun 1953–1958.",
  "bacaan_terkait": [],
  "foto": [],
  "model_3d": null
}
```

Nilai koordinat di contoh hanyalah ilustrasi format; nilai sebenarnya ada di Excel.
