# Panduan pengelolaan data

Untuk petugas yang memperbarui isi website. Website ini statis: tidak ada panel admin. Data diubah lewat `data/cagar-budaya.xlsx` dan beberapa berkas JSON, lalu website dibangun ulang dan diunggah.

## Yang perlu disiapkan sekali

1. Node.js 24 dan Git.
2. Salin repo ini, lalu jalankan `npm install` di foldernya.
3. Buat berkas `.env.local` berisi alamat website:

   ```
   NEXT_PUBLIC_SITE_URL=https://alamat-website-disbud
   ```

   Alamat ini dipakai untuk sitemap, tautan kanonik, dan pratinjau saat dibagikan ke media sosial. Bila website dipasang di subfolder, tulis lengkap dengan subfoldernya, misalnya `https://dinaskebudayaan.jakarta.go.id/cagar-budaya`. Semua tautan, foto, dan model 3D otomatis diberi awalan `/cagar-budaya`, dan `npm run dev` pun terbuka di `http://localhost:3000/cagar-budaya/`.

## Memperbarui data di Excel

Semua isi halaman objek ada di `data/cagar-budaya.xlsx`, sheet **Cagar Budaya**, satu baris per objek: identitas, lokasi, kepemilikan, rincian (arsitek, tahun dibangun, fungsi, dan lainnya), deskripsi, sejarah dan sumbernya, batas, akses, dan kondisi. Bacaan terkait ada di sheet **Bacaan Terkait**, satu baris per bacaan dengan ID objeknya. Sheet **Petunjuk** menjelaskan setiap kolom, dan kolom seperti Jenis, Wilayah, Kepemilikan, dan tingkat kondisi punya daftar pilihan. Daftar kolom lengkapnya ada di [02-data-schema.md](02-data-schema.md#kolom-isi-halaman).

1. Buka `data/cagar-budaya.xlsx` dan ubah isinya.
   - **Mengoreksi atau melengkapi data:** ubah sel yang keliru atau isi sel yang kosong, misalnya alamat, koordinat, deskripsi, atau kondisi.
   - **Menambah objek:** isi baris baru di bawah baris terakhir. Kolom ID dan Slug dikosongkan; skrip impor mengisinya.
   - **Menghapus objek:** hapus barisnya. Halaman objek itu ikut hilang dari website.
2. Simpan dan tutup Excel, lalu jalankan `npm run import`.
3. Bila ada isian yang salah, skrip menyebut nomor baris dan masalahnya, lalu berhenti tanpa mengubah data website. Perbaiki di Excel dan jalankan ulang.
4. Periksa perubahan `data/heritage-sites.json` (misalnya dengan `git diff`). Objek baru, objek yang hilang, atau slug yang berubah harus disengaja.
5. Jalankan `npm run build`.

Aturan yang perlu dijaga:

- Jangan mengubah ID dan Slug objek yang sudah tayang. Slug adalah alamat halamannya; bila berubah, tautan lama dan hasil pencarian Google tidak lagi menemukan halaman itu.
- Kolom yang berisi lebih dari satu nilai (Nama dahulu, Nama lain, Wilayah, Kecamatan, Kelurahan) dipisah titik koma.
- Paragraf di sel Deskripsi dan Sejarah dipisah baris baru (Alt+Enter). Sumber sejarah ditulis satu per baris.
- Kondisi diisi Terawat, Rusak ringan, Rusak sedang, atau Rusak berat.
- Koordinat ditulis `lintang, bujur` dalam derajat desimal; lintang Jakarta selalu negatif. Di Google Maps, klik kanan titik bangunannya lalu klik angka koordinat yang muncul untuk menyalinnya.
- Kolom Pemilik dan Pengelola hanya untuk nama lembaga. Bila kepemilikannya Perorangan, kedua kolom diabaikan. Jangan menulis nama atau nomor telepon orang di Excel ini.
- Objek yang masuk Kawasan Kota Tua atau Gugusan Pulau Onrust ditandai di kolom Kawasan. Kolom Area untuk Menteng dan Kebayoran Baru; area baru perlu label di `LABEL_AREA` (`src/lib/labels.ts`).

## Memantau kelengkapan data

`npm run report` menulis `data/completeness-report.xlsx`. Isinya:

- **Ringkasan:** jumlah objek yang sudah dan belum punya koordinat, foto, sejarah, deskripsi, nilai penting, sumber sejarah, kondisi, batas, dan model 3D.
- **Per wilayah:** kekurangan yang sama, dipecah per kota administrasi.
- **Per objek:** satu baris per objek dengan nomor SK dan status setiap isian. Gunakan filter untuk menyaring, misalnya objek di Jakarta Barat yang belum punya koordinat.
- **Per SK:** daftar SK penetapan beserta objek yang ditetapkannya.
- **Tanpa …:** satu sheet untuk setiap isian, berisi objek yang belum memilikinya beserta alamatnya.

Laporan dibaca dari data website, jadi jalankan setelah `npm run import` atau `npm run photos`.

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

   Untuk menurunkan foto dari website, hapus barisnya dari `foto` dan tulis nama berkasnya di `"abaikan": [...]`. Kredit dan lisensi bawaan ada di bagian atas berkas; isi `kredit`/`lisensi` di objeknya bila berbeda, misalnya untuk foto dari sumber lain. **Hanya foto yang boleh dipakai untuk keperluan komersial** (milik Disbud, atau berlisensi CC BY / CC BY-SA / CC0).

3. Jalankan `npm run photos -- "<lokasi folder Foto Objek Cagar Budaya - Website>"`.

Skrip memutar foto sesuai orientasi kamera, menghapus semua metadata (EXIF, GPS, kamera), lalu membuat WebP lebar 1600 px dan 640 px (untuk kartu dan thumbnail). Foto 1600 px diberi tanda air "© " + `kredit` di pojok kanan bawah. Foto yang sudah dikonversi dilewati; bila teks kredit atau tanda air diubah, tambahkan `--ulang` supaya semua foto dikonversi ulang (sekitar 5 menit); berkas yang tidak lagi didaftarkan dihapus dari `public/photos/`. Skrip juga memberi tahu foto atau folder yang belum didaftarkan, dan menulis ulang `Progres Foto Cagar Budaya.xlsx` di folder foto asli (status foto semua objek). Sheet **Riwayat** di berkas itu menambah satu baris tiap kali ada perubahan: tanggal, jumlah objek dan foto, serta objek yang baru tampil atau berubah jumlah fotonya. Riwayat dibaca dari berkas lama, jadi jangan hapus berkasnya. Tutup berkas itu di Excel sebelum menjalankan skrip.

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

Situs disajikan sebagai berkas statis lewat Cloudflare Workers Static Assets, sesuai `wrangler.jsonc`. Header keamanan ada di `public/_headers`. `npm run preview` menjalankannya secara lokal di runtime Cloudflare.

Lewat GitHub (terbit otomatis setiap push ke `main`):

1. Dashboard Cloudflare → Workers & Pages → Create → Import a repository, lalu pilih repo ini.
2. Build command: `npm run build`. Deploy command: `npx wrangler deploy`. Nama project harus sama dengan `name` di `wrangler.jsonc`.
3. Di Settings → Build → Variables, isi `NEXT_PUBLIC_SITE_URL` dengan alamat website. Nilai ini masuk ke canonical, sitemap, dan gambar share saat build, jadi build ulang setiap kali alamatnya berubah.
4. Domain sendiri dipasang di Settings → Domains & Routes.

Lewat komputer sendiri: `npx wrangler login` sekali, buat `.env.local` berisi `NEXT_PUBLIC_SITE_URL`, lalu `npm run deploy`.

## Memasang di server lain

1. `npm run build` menghasilkan folder `out/`.
2. Unggah seluruh isi `out/` ke folder website di server, termasuk berkas tersembunyi `.htaccess`. Bila memakai subfolder, foldernya harus bernama sama dengan subfolder di `NEXT_PUBLIC_SITE_URL`.
3. Server Apache: `.htaccess` sudah ditulis ke `out/` oleh `npm run build` dari `server/.htaccess`, dengan awalan subfolder bila ada. Server nginx: masukkan isi `server/nginx.conf` ke blok `server { }` situs ini (hanya untuk pemasangan di akar domain).
   Apache hanya membaca `.htaccess` bila `AllowOverride All` aktif untuk folder website. Bawaan Ubuntu adalah `AllowOverride None`: website tetap terbuka, tetapi halaman 404, header keamanan, dan larangan melihat isi folder tidak berlaku.

   ```apache
   <Directory /var/www/cagar-budaya>
       AllowOverride All
       Require all granted
   </Directory>
   ```

4. Periksa beberapa halaman, termasuk alamat yang tidak ada (harus tampil halaman 404 website).

`robots.txt` hanya dibaca mesin pencari dari akar domain. Di subfolder, berkas itu tidak berpengaruh; daftarkan `sitemap.xml` lewat Google Search Console.

## Serah terima ke server Disbud

Website resmi dipasang di server Apache Disbud. Cloudflare hanya dipakai untuk pratinjau selama pengembangan.

1. Pasang di server Apache sesuai bagian sebelumnya, dengan `NEXT_PUBLIC_SITE_URL` berisi domain resmi saat build.
2. Setelah domain resmi aktif, hapus worker `cagar-budaya-jakarta` di dashboard Cloudflare supaya alamat workers.dev tidak lagi menyajikan salinan situs.
3. Hapus berkas khusus Cloudflare dari repo: `wrangler.jsonc`, `public/_headers`, `server/nginx.conf`, paket `wrangler` (`npm uninstall wrangler`), skrip `preview` dan `deploy` di `package.json`, serta bagian "Memasang di Cloudflare" di panduan ini.
4. Bila email kontak berganti, ubah `EMAIL_KONTAK` di `src/lib/site.ts`. Alamat ini dipakai untuk koreksi data, kiriman foto, dan permohonan izin penggunaan foto.

## Bila ada masalah

| Gejala                         | Penyebab yang biasa                                                                |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| Impor berhenti dengan tanda ✗  | Isian Excel salah; pesannya menyebut nomor baris dan kolomnya                      |
| Impor gagal menyimpan Excel    | `cagar-budaya.xlsx` masih terbuka di Excel; tutup lalu jalankan ulang              |
| Build gagal dengan pesan zod   | Isian di `photos.json` atau JSON lain salah bentuk. Pesan galat menyebut jalurnya  |
| Objek hilang setelah impor     | Barisnya terhapus dari Excel                                                       |
| Peta kosong saat `npm run dev` | Jalankan ulang `npm run dev` supaya berkas `public/maplibre-gl-worker.js` tersalin |
| Objek tidak muncul di peta     | Kolom Koordinat di Excel kosong                                                    |
