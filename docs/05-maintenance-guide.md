# Panduan pengelolaan data

Untuk petugas yang memperbarui isi website. Website ini statis: tidak ada panel admin. Data diubah lewat `data/cagar-budaya.xlsx` dan beberapa berkas JSON, lalu website dibangun ulang dan diunggah.

## Yang perlu disiapkan sekali

1. Node.js 24 dan Git.
2. Salin repo ini, lalu jalankan `npm install` di foldernya.
3. Buat berkas `.env.local` berisi alamat website:

   ```
   NEXT_PUBLIC_SITE_URL=https://alamat-website-disbud
   ```

   Alamat ini dipakai untuk sitemap, tautan kanonik, dan pratinjau saat dibagikan ke media sosial.

## Memperbarui data di Excel

Data utama 333 cagar budaya ada di `data/cagar-budaya.xlsx`, sheet **Cagar Budaya**, satu baris per objek. Sheet **Petunjuk** menjelaskan setiap kolom; kolom Jenis, Wilayah, Kepemilikan, Kawasan, dan Area punya daftar pilihan.

1. Buka `data/cagar-budaya.xlsx` dan ubah isinya.
   - **Mengoreksi data:** ubah sel yang keliru, misalnya alamat atau koordinat.
   - **Menambah objek:** isi baris baru di bawah baris terakhir. Kolom ID dan Slug dikosongkan; skrip impor mengisinya.
   - **Menghapus objek:** hapus barisnya. Halaman objek itu ikut hilang dari website.
2. Simpan dan tutup Excel, lalu jalankan `npm run import`.
3. Bila ada isian yang salah, skrip menyebut nomor baris dan masalahnya, lalu berhenti tanpa mengubah data website. Perbaiki di Excel dan jalankan ulang.
4. Periksa perubahan `data/heritage-sites.json` (misalnya dengan `git diff`). Objek baru, objek yang hilang, atau slug yang berubah harus disengaja.
5. Jalankan `npm run build`.

Aturan yang perlu dijaga:

- Jangan mengubah ID dan Slug objek yang sudah tayang. Slug adalah alamat halamannya; bila berubah, tautan lama dan hasil pencarian Google tidak lagi menemukan halaman itu.
- Kolom yang berisi lebih dari satu nilai (Nama dahulu, Nama lain, Wilayah, Kecamatan, Kelurahan) dipisah titik koma.
- Koordinat ditulis `lintang, bujur` dalam derajat desimal; lintang Jakarta selalu negatif. Di Google Maps, klik kanan titik bangunannya lalu klik angka koordinat yang muncul untuk menyalinnya.
- Kolom Pemilik dan Pengelola hanya untuk nama lembaga. Bila kepemilikannya Perorangan, kedua kolom diabaikan. Jangan menulis nama atau nomor telepon orang di Excel ini.
- Objek yang masuk Kawasan Kota Tua atau Gugusan Pulau Onrust ditandai di kolom Kawasan. Kolom Area untuk Menteng dan Kebayoran Baru; area baru perlu label di `LABEL_AREA` (`src/lib/labels.ts`).

## Menambah foto objek

Foto asli disimpan di luar repo, satu folder per objek (contoh: `Foto Objek Cagar Budaya - Website/3. Masjid Al- Azhar (...)/`). Repo hanya menyimpan hasil konversinya di `public/photos/<slug>/`.

1. Taruh foto asli (JPG/PNG/HEIC) di folder objeknya.
2. Daftarkan di `data/photos.json`, urut sesuai tampilan. Foto pertama jadi sampul, kartu, dan pratinjau media sosial, jadi pilih tampak depan, bukan plakat atau detail.

   ```json
   "masjid-al-azhar": {
     "folder": "3. Masjid Al- Azhar (Masjid Agung Al-Azhar)",
     "foto": [
       { "asal": "Salinan Al-Azhar_5.jpg" },
       { "asal": "Salinan Al-Azhar_4.jpeg" }
     ]
   }
   ```

   Untuk menurunkan foto dari website, hapus barisnya dari `foto` dan tulis nama berkasnya di `"abaikan": [...]`. Kredit dan lisensi bawaan ada di bagian atas berkas; isi `kredit`/`lisensi` di objeknya bila berbeda.

3. Jalankan `npm run photos -- "<lokasi folder Foto Objek Cagar Budaya - Website>"`.

Skrip memutar foto sesuai orientasi kamera, menghapus semua metadata (EXIF, GPS, kamera), lalu membuat WebP lebar 1600 px dan 640 px (untuk kartu dan thumbnail). Foto 1600 px diberi tanda air "© " + `kredit` di pojok kanan bawah. Foto yang sudah dikonversi dilewati; bila teks kredit atau tanda air diubah, tambahkan `--ulang` supaya semua foto dikonversi ulang (sekitar 5 menit); berkas yang tidak lagi didaftarkan dihapus dari `public/photos/`. Skrip juga memberi tahu foto atau folder yang belum didaftarkan, dan menulis ulang `Progres Foto Cagar Budaya.xlsx` di folder foto asli (status foto semua objek). Sheet **Riwayat** di berkas itu menambah satu baris tiap kali ada perubahan: tanggal, jumlah objek dan foto, serta objek yang baru tampil atau berubah jumlah fotonya. Riwayat dibaca dari berkas lama, jadi jangan hapus berkasnya. Tutup berkas itu di Excel sebelum menjalankan skrip.

## Menambah deskripsi, kondisi, foto, dan bacaan

Deskripsi, sejarah, dan kondisi 209 objek sudah terisi dari laporan Pemutakhiran Data Cagar Budaya 2022 di `data/survey-2022.json`. Salah ketik atau kekeliruan di sana diperbaiki langsung di berkas itu. Untuk menimpa atau menambah isian, tulis di `data/supplements.json`; isian di sana menang.

Isian yang tidak ada di Excel ditulis di `data/supplements.json`, dikelompokkan per slug objek (bagian akhir URL halaman detailnya). Daftar isian lengkap dan contohnya ada di [02-data-schema.md](02-data-schema.md#isian-tambahan-datasupplementsjson).

```json
{
  "museum-bahari": {
    "foto": [
      {
        "berkas": "/photos/museum-bahari/tampak-depan.webp",
        "kredit": "Dinas Kebudayaan DKI Jakarta",
        "lisensi": "CC BY 4.0",
        "sumber_url": "https://..."
      }
    ],
    "bacaan_terkait": [{ "judul": "Judul buku atau artikel", "url": "https://...", "keterangan": "Penerbit, tahun" }]
  }
}
```

- Bagian `foto` di sini untuk foto dari sumber lain (mis. berlisensi CC); foto Disbud lewat `data/photos.json`. Foto di sini tampil setelah foto dari `photos.json`.
- **Hanya foto yang boleh dipakai untuk keperluan komersial** (milik Disbud, atau berlisensi CC BY / CC BY-SA / CC0). Kredit dan lisensi wajib diisi; keduanya tampil di bawah foto.
- Bila ada lebih dari satu foto, semuanya tampil di bagian Galeri foto halaman detail.

## Foto beranda dan model 3D

- Carousel beranda: `data/home.json` (slug objek, berkas foto, teks alternatif, kredit, lisensi) dan daftar "Pernah bernama lain".
- Model 3D: `data/3d-models.json` (berkas model dan gambar point cloud). Kuncinya slug halaman museum. Isi `model` dengan `null` bila modelnya belum tersedia; halaman akan menampilkan "Model 3D sedang diperbarui".

### Memperbarui model 3D

1. Di Revit, buka model museum lalu **File → Export → IFC**. Simpan ke `data/source/models/` dengan nama yang tercantum di `MUSEUM` dalam `scripts/ifc-to-glb.py`.
2. Sekali saja: pasang Python 3, lalu `pip install -r scripts/requirements.txt`.
3. Jalankan `npm run models` (semua museum) atau `python scripts/ifc-to-glb.py wayang` (satu museum).
4. Hasilnya `public/models/<museum>/model.glb`. Periksa di halaman museum tersebut sebelum build.

Warna per jenis elemen diatur di `WARNA` dan `MUSEUM` pada skrip yang sama.

## Memasang di Cloudflare

Situs disajikan sebagai berkas statis lewat Cloudflare Workers Static Assets, sesuai `wrangler.jsonc`. Header keamanan dan pengalihan URL lama ada di `public/_headers` dan `public/_redirects`. `npm run preview` menjalankannya secara lokal di runtime Cloudflare.

Lewat GitHub (terbit otomatis setiap push ke `main`):

1. Dashboard Cloudflare → Workers & Pages → Create → Import a repository, lalu pilih repo ini.
2. Build command: `npm run build`. Deploy command: `npx wrangler deploy`. Nama project harus sama dengan `name` di `wrangler.jsonc`.
3. Di Settings → Build → Variables, isi `NEXT_PUBLIC_SITE_URL` dengan alamat website. Nilai ini masuk ke canonical, sitemap, dan gambar share saat build, jadi build ulang setiap kali alamatnya berubah.
4. Domain sendiri dipasang di Settings → Domains & Routes.

Lewat komputer sendiri: `npx wrangler login` sekali, buat `.env.local` berisi `NEXT_PUBLIC_SITE_URL`, lalu `npm run deploy`.

## Memasang di server lain

1. `npm run build` menghasilkan folder `out/`.
2. Unggah seluruh isi `out/` ke folder website di server.
3. Server Apache: salin juga `server/.htaccess` ke folder yang sama. Server nginx: masukkan isi `server/nginx.conf` ke blok `server { }` situs ini.
4. Periksa beberapa halaman, termasuk satu URL lama (misalnya `/situs-museum-bahari`) yang harus beralih ke halaman barunya.

## Serah terima ke server Disbud

Website resmi dipasang di server Apache Disbud. Cloudflare hanya dipakai untuk pratinjau selama pengembangan.

1. Pasang di server Apache sesuai bagian sebelumnya, dengan `NEXT_PUBLIC_SITE_URL` berisi domain resmi saat build.
2. Setelah domain resmi aktif, hapus worker `cagar-budaya-jakarta` di dashboard Cloudflare supaya alamat workers.dev tidak lagi menyajikan salinan situs.
3. Hapus berkas khusus Cloudflare dari repo: `wrangler.jsonc`, `public/_headers`, `public/_redirects`, `server/nginx.conf`, paket `wrangler` (`npm uninstall wrangler`), skrip `preview` dan `deploy` di `package.json`, serta bagian "Memasang di Cloudflare" di panduan ini.
4. Bila email kontak berganti, ubah `EMAIL_KONTAK` di `src/lib/site.ts`. Alamat ini dipakai untuk koreksi data, kiriman foto, dan permohonan izin penggunaan foto.

## Bila ada masalah

| Gejala                         | Penyebab yang biasa                                                                    |
| ------------------------------ | -------------------------------------------------------------------------------------- |
| Impor berhenti dengan tanda ✗  | Isian Excel salah; pesannya menyebut nomor baris dan kolomnya                          |
| Build gagal dengan pesan zod   | Isian di `supplements.json` atau JSON lain salah bentuk. Pesan galat menyebut jalurnya |
| Objek hilang setelah impor     | Barisnya terhapus dari Excel                                                           |
| Peta kosong saat `npm run dev` | Jalankan ulang `npm run dev` supaya berkas `public/maplibre-gl-worker.js` tersalin     |
| Objek tidak muncul di peta     | Kolom Koordinat di Excel kosong                                                        |
