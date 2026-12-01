# Laporan pekerjaan

Catatan pekerjaan website Cagar Budaya Jakarta, disusun untuk laporan akhir. Perkembangan foto per objek tercatat terpisah di `Progres Foto Cagar Budaya.xlsx` (folder foto asli), sheet **Riwayat**.

## Ringkasan per 1 Desember 2026

| Butir                    | Status                                                 |
| ------------------------ | ------------------------------------------------------ |
| Cagar budaya di website  | 333 objek, masing-masing satu halaman (ID dan EN)      |
| Objek yang sudah berfoto | 182 objek, 824 foto                                    |
| Folder foto              | 333 folder dipetakan ke objek; 151 masih kosong        |
| Model 3D                 | 5 museum                                               |
| Pratinjau                | Cloudflare (sementara, dilepas saat serah terima)      |
| Pemasangan akhir         | Server Apache Disbud, serah terima akhir November 2026 |

## 1. Fondasi (2–4 November 2026)

- Website katalog statis dengan Next.js (static export), dua bahasa: Indonesia di `/`, Inggris di `/en/`.
- Skrip impor Excel Disbud → `data/heritage-sites.json`, dengan laporan baris bermasalah (`data/import-report.csv`). Kolom narahubung (nama dan telepon) tidak pernah dibaca atau diterbitkan.
- Halaman: Beranda (carousel foto), Jelajah (pencarian, filter, grid/daftar/peta), detail per cagar budaya, detail kawasan, Model 3D, Tentang, 404.
- Pencarian di browser: tahan salah ketik, mengenali nama dahulu dan sinonim ID/EN, saran "Mungkin maksud Anda".
- Model 3D HBIM lima museum dikonversi dan dipasang di halaman gedungnya.
- SEO: judul dan deskripsi per halaman, sitemap, robots, data terstruktur.
- Pengalihan URL website HBIM lama dan header keamanan untuk Apache (`server/.htaccess`).
- Pratinjau di Cloudflare Workers.

## 2. Foto objek (7 November 2026)

- Alur foto: foto asli tetap di luar repo; `npm run photos` mengonversinya ke WebP (1600 px dan 640 px). Metadata foto (EXIF, GPS) dibuang.
- `data/photos.json` memetakan folder foto ke objek, berikut urutan dan keterangan tiap foto. Foto pertama menjadi sampul.
- Sheet progres foto dibuat otomatis setiap kali `npm run photos` dijalankan.
- Impor pertama: 25 objek, 97 foto.

## 3. Perbaikan tampilan dan pencarian (7–8 November 2026)

- Tema tunggal Dinas Kebudayaan dengan huruf Inter; tema lain dihapus.
- Pencarian: nama yang memuat semua kata yang diketik didahulukan, sehingga "gedung kantor" langsung menemukan Gedung Kantor Perum Peruri.
- Halaman detail ditata ulang: ringkasan di bawah judul, lencana jenis dan wilayah yang bisa diklik, sampul foto dengan tombol "Lihat N foto", lembar data memuat Jenis dan Wilayah.
- Galeri foto layar penuh: perbesar/perkecil (tombol, roda tetikus, cubit, ketuk dua kali), geser saat diperbesar, usap untuk pindah foto, layar penuh, tombol di bawah foto.
- Tautan peta diseragamkan: satu tombol "Buka di Google Maps", tanpa petunjuk arah.
- Daftar anggota kawasan dibatasi 6 per jenis, dengan tautan "Lihat semua" ke Jelajah.
- Jelajah menampilkan objek berfoto lebih dulu.
- Objek tanpa foto menampilkan ikon sesuai jenis.
- Tombol dan tautan kecil diperbesar area sentuhnya untuk ponsel.
- Email masukan (`hbimjakarta@gmail.com`) di footer, halaman Tentang, dan blok "Ada data yang kurang tepat?" di setiap halaman detail.
- Label lembar data versi Inggris: "Owned by" dan "Managed by".
- Panduan serah terima ke server Apache Disbud ditulis di [05-maintenance-guide.md](05-maintenance-guide.md#serah-terima-ke-server-disbud).

## 4. Foto tahap 2 (13 November 2026)

- Folder foto bertambah dari 73 menjadi 333, semuanya sudah dipetakan ke objek. Folder yang namanya mirip (dua "Bank Indonesia", dua "Museum Wayang", deretan gedung Kali Besar dan Jl. KH Mas Mansyur) dicocokkan lewat urutan folder dan alamat.
- 331 foto baru diperiksa satu per satu: sampul dipilih, urutan dan keterangan ditulis. 10 foto Gedung Tjipta Niaga yang nyaris sama tidak dipakai.
- Hasil: 81 objek berfoto (sebelumnya 25), 418 foto (sebelumnya 97).
- Sheet progres mendapat sheet **Riwayat** yang mencatat tanggal, jumlah objek dan foto, serta objek yang baru tampil atau bertambah fotonya setiap kali `npm run photos` dijalankan.

## 5. Tanda air dan hak cipta foto (13 November 2026)

- Hak cipta seluruh foto milik Dinas Kebudayaan Provinsi DKI Jakarta.
- Tanda air teks "© Dinas Kebudayaan Provinsi DKI Jakarta" di pojok kanan bawah setiap foto ukuran 1600 px (galeri dan sampul), sehingga ikut terbawa saat foto diunduh atau di-screenshot. Thumbnail 640 px tidak diberi tanda air. Ketiga contoh lain (logo di pojok, teks dan logo diagonal berulang) ditimbang lalu tidak dipakai karena menutupi detail bangunan.
- `npm run photos -- "<folder>" --ulang` mengonversi ulang semua foto; dipakai sekali untuk memasang tanda air pada 418 foto.
- Peringatan penggunaan foto: baris di footer setiap halaman ("Dilarang menggunakan foto tanpa izin tertulis") dengan tautan ke bagian baru **Hak cipta foto** di halaman Tentang, yang merujuk UU No. 28 Tahun 2014 tentang Hak Cipta dan alamat permohonan izin.
- Di bawah setiap foto Disbud, baik di halaman detail maupun galeri layar penuh, ditambahkan tautan "Dilarang digunakan tanpa izin" ke bagian yang sama.
- Keterangan per foto ("Tampak depan gedung" dan sejenisnya) dihapus dari `data/photos.json` dan tampilan; di bawah foto kini hanya kredit dan peringatan hak cipta.
- Email kontak diganti menjadi `cbjak2022@gmail.com` (sebelumnya `hbimjakarta@gmail.com`), dipakai untuk koreksi data, kiriman foto, dan permohonan izin penggunaan foto. Teks di footer dan bagian Kontak halaman Tentang menyebut ketiganya.

## 6. Data Pemutakhiran CB 2022 (1 Desember 2026)

- Isi laporan Pemutakhiran Data Cagar Budaya 2022 Jilid 1–3 (234 entri) diambil: deskripsi, sejarah beserta sumbernya, arsitek, tahun dibangun, fungsi kini, batas-batas, dan kondisi keterawatan (tabel kondisi atap, dinding, kusen/pintu/jendela, lantai, pondasi; kondisi lingkungan; keterancaman). Keterangan gambar di sela teks dibuang.
- Entri dicocokkan ke objek website lewat nama, nama dahulu, dan alamat (jalan dan nomor). Hasil: 209 objek website mendapat data; 18 entri tidak ada padanannya di website; 4 entri adalah duplikat di PDF. Empat pulau (Onrust, Cipir, Kelor, Bidadari) digabung ke objek gugusannya.
- Data disimpan di `data/survey-2022.json` dan tampil di halaman detail: bagian Deskripsi, Sejarah (dengan daftar Sumber), Kondisi keterawatan, Batas-batas, serta Arsitek, Tahun dibangun, dan Fungsi kini di lembar data.
- Nama pemilik perorangan masa kini yang tersebut di dua narasi diganti dengan keterangan umum.
- Teks diambil dari PDF tanpa mengubah isi. Salah ketik tanda baca dirapikan (1 Desember 2026): spasi yang hilang setelah titik, titik ganda, spasi sebelum titik, dan huruf kecil di awal kalimat; 29 teks diperbaiki. Salah ketik ejaan tidak diubah. Rekap pencocokan untuk diperiksa: `data/source/Sejarah Pemutakhiran CB 2022.xlsx` (tidak masuk repo).

## 7. Foto tahap 3 (1 Desember 2026)

- 294 foto baru untuk 98 objek diperiksa lewat lembar kontak per objek: sampul dipilih, urutan ditentukan, dan 9 foto yang nyaris sama disisihkan (`abaikan`); 285 foto dipakai.
- Folder Yacht Club diganti namanya oleh Disbud menjadi "310. Gelanggang Olahraga Air Bahtera Jaya (Gedung Yacht Club)"; pemetaannya ikut diperbarui. Folder lama yang kosong masih ada.
- Beberapa folder berisi foto yang sama karena bangunannya bersebelahan: Kali Besar Timur No.1 dan No.2, No.3 (Maha Bodhi) dan No.4, serta Kali Besar Barat No.28–30. Kali Besar Barat No.47 dan No.48 juga berbagi foto deretan yang sama; masing-masing kini bersampul foto bangunannya sendiri, dan foto deretan menjadi foto kedua. Foto deretan jalan Blandongan dan Jl. KH Mas Mansyur juga dipakai di beberapa objek.
- Hasil: 178 objek berfoto (sebelumnya 81), 703 foto (sebelumnya 418).

## 8. Foto HBIM lima museum (1 Desember 2026)

- Foto dari website HBIM Jakarta yang lama ditambahkan ke lima museum bermodel 3D: Bahari 19, Sejarah Jakarta 21, Seni Rupa dan Keramik 21, Tekstil 26, Wayang 13 (100 foto). Foto yang sudah ada di folder Disbud, yang nyaris sama, serta gambar header dan paralaks tidak dipakai.
- Berkas disalin ke folder foto masing-masing dengan awalan `HBIM` dan diberi tanda air seperti foto lain. Resolusinya hanya sekitar 900 px, sesuai ukuran di website lama.
- Museum Tekstil kini berfoto. Hasil: 179 objek berfoto, 803 foto.

## 9. Foto udara kawasan (1 Desember 2026)

- Folder "Kawasan CB DKI" berisi foto udara Kota Tua, Pasar Baru, Menteng, Glodok, dan Kebayoran Baru (109 foto). Yang dipakai 21 foto: Kawasan Kota Tua 6, Kompleks Jalan Pasar Baru 4, Ruas Jalan Pasar Baru 2, Kanal Ciliwung Jalan Antara dan Jalan Pasar Baru Selatan 5, Masjid Cut Mutia 4. Berkas disalin ke folder objeknya dengan awalan `Kawasan`.
- Foto Glodok, Kebayoran Baru, dan sisa foto Menteng belum dipakai: website tidak memuat objek kawasan untuk ketiganya, dan bangunan dalam foto (deretan rumah di Kebayoran Baru, rumah tua di Menteng, "Bangunan CB1–CB5" di Glodok) belum dapat dipastikan objeknya.
- Hasil: 182 objek berfoto, 824 foto.

## 10. Excel data cagar budaya sendiri (1 Desember 2026)

- Data 333 cagar budaya kini bersumber dari `data/cagar-budaya.xlsx`: satu sheet, satu baris per objek, kolom seragam (ID, Slug, Nama, Kelompok, Nama dahulu, Nama lain, Jenis, Nomor SK, Wilayah, Kecamatan, Kelurahan, Alamat, Koordinat, Kawasan, Area, Kepemilikan, Pemilik, Pengelola, Nilai penting). Dilengkapi sheet Petunjuk, sheet Pilihan, dan daftar pilihan pada kolom Jenis, Wilayah, Kepemilikan, Kawasan, dan Area.
- Berkas dibuat dari `heritage-sites.json` hasil impor Excel Disbud, sehingga tidak memuat kolom narahubung dan boleh masuk repo. Excel Disbud di `data/source/` tidak dipakai lagi dan boleh dihapus.
- `npm run import` ditulis ulang untuk format baru: isian salah dilaporkan per nomor baris dan impor berhenti tanpa mengubah data; objek baru cukup diisi tanpa ID dan Slug, keduanya dibuat otomatis lalu ditulis kembali ke Excel. Hasil impor dari Excel baru sama persis dengan data sebelumnya.
- `id-map.json`, `manual-matches.json`, `corrections.json`, dan `import-report.csv` dihapus karena hanya diperlukan untuk Excel Disbud. Fungsi pemecah nama dan pencocok alamat di `scripts/normalize.ts` ikut dihapus beserta tesnya. Kunci `3d-models.json` diganti menjadi slug.
- Panduan pengelolaan, skema data, Modul (bagian 4.3–4.5 dan Bab V), dan Laporan Akhir (bagian 5.1–5.2, rekomendasi, berkas serah terima) disesuaikan.

## Yang masih menunggu Disbud

- Domain akhir dan cara mengunggah ke server.
- Koordinat Stasiun Manggarai.
- Foto untuk 151 objek yang foldernya masih kosong.
