# Cagar Budaya Jakarta

Katalog publik 333 cagar budaya DKI Jakarta untuk Dinas Kebudayaan Provinsi DKI Jakarta, dalam bahasa Indonesia dan Inggris. Menggantikan website HBIM Jakarta, yang hanya memuat lima museum.

Website ini statis: seluruh halaman dibangun dari `data/cagar-budaya.xlsx` saat build, lalu diunggah ke server sebagai berkas biasa. Tidak ada database atau panel admin.

## Menjalankan

Butuh Node.js 24.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Untuk build produksi, buat `.env.local` berisi `NEXT_PUBLIC_SITE_URL=https://alamat-website` lalu jalankan `npm run build`; hasilnya di `out/`. Bila website dipasang di subfolder, tulis alamat lengkapnya (`https://dinaskebudayaan.jakarta.go.id/cagar-budaya`); semua jalur ikut menyesuaikan.

| Perintah            | Fungsi                                                                    |
| ------------------- | ------------------------------------------------------------------------- |
| `npm run dev`       | Server pengembangan                                                       |
| `npm run build`     | Build statis ke `out/`                                                    |
| `npm run import`    | `data/cagar-budaya.xlsx` → `data/heritage-sites.json`                     |
| `npm run models`    | IFC di `data/source/models/` → `public/models/*/model.glb` (butuh Python) |
| `npm run preview`   | Build lalu jalankan secara lokal di runtime Cloudflare                    |
| `npm run deploy`    | Build lalu terbitkan ke Cloudflare (butuh `npx wrangler login`)           |
| `npm test`          | Test parser koordinat, normalisasi teks dan slug, pencarian               |
| `npm run typecheck` | Pemeriksaan tipe TypeScript                                               |
| `npm run lint`      | ESLint                                                                    |
| `npm run format`    | Prettier                                                                  |

## Alur data

```
data/cagar-budaya.xlsx ─(npm run import)─> data/heritage-sites.json ─┐
                                                 photos.json, foto ─┴─(npm run build)─> out/ ─> server Disbud
```

- `data/cagar-budaya.xlsx`: bank data 333 cagar budaya, satu baris per objek: identitas, lokasi, kepemilikan, rincian, deskripsi, sejarah, kondisi, dan bacaan terkait. Diedit langsung oleh pengelola; petunjuk tiap kolom ada di sheet Petunjuk.
- `data/photos.json`: foto objek per slug; `npm run photos` mengonversinya dari folder foto asli ke `public/photos/`.

Excel ini tidak memuat nama atau nomor telepon narahubung, sehingga aman masuk repo.

## Struktur

```
data/       Excel data cagar budaya, daftar foto, model 3D, dan hasil impor
docs/       kebutuhan produk, skema data, keputusan teknis, panduan pengelolaan
scripts/    skrip impor Excel, konversi model 3D, dan pascabuild
server/     konfigurasi Apache/nginx: header keamanan, cache, halaman 404
wrangler.jsonc  konfigurasi Cloudflare; header-nya di public/_headers
src/app/    rute Next.js (ID tanpa awalan, EN di /en/)
src/views/  isi halaman
src/components/, src/lib/, src/styles/
```

Rincian tiap folder ada di [docs/03-technical-decisions.md](docs/03-technical-decisions.md#struktur-folder).

## Dokumen

| Dokumen                                                     | Isi                                                                         |
| ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| [01-prd.md](docs/01-prd.md)                                 | Kebutuhan produk: halaman, fitur, kriteria selesai                          |
| [02-data-schema.md](docs/02-data-schema.md)                 | Format data dan kolom Excel                                                 |
| [03-technical-decisions.md](docs/03-technical-decisions.md) | Stack, struktur folder, dua bahasa, peta, build dan pemasangan              |
| [04-data-findings.md](docs/04-data-findings.md)             | Hasil pemeriksaan Excel Disbud sebelum diganti Excel sendiri                |
| [05-maintenance-guide.md](docs/05-maintenance-guide.md)     | Untuk petugas: memperbarui data di Excel, menambah foto, memasang di server |
| [06-work-log.md](docs/06-work-log.md)                       | Laporan pekerjaan per tahap dan hal yang masih menunggu Disbud              |
| [07-security-audit.md](docs/07-security-audit.md)           | Hasil audit keamanan dan tindak lanjutnya                                   |

## Lisensi konten

Foto dan data yang tampil di website wajib boleh dipakai untuk keperluan komersial; kredit dan lisensinya dicantumkan di bawah setiap foto. Peta memakai data © kontributor OpenStreetMap lewat OpenFreeMap.
