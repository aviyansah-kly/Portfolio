# TIGA LERENG

Situs mandiri berbahasa Indonesia untuk tiga soda botani non-alkohol. Semua perintah di bawah dijalankan **dari folder ini**, `projects/tiga-lereng/`. Folder `site/`, konfigurasi Worker induk, dan build proyek lain tidak diperlukan.

## Jalankan

Gunakan Node.js 22.12 atau lebih baru dan npm. Build yang diperiksa memakai Node.js 24.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

`npm run build` memeriksa TypeScript lalu menghasilkan `dist/`. Konfigurasi `wrangler.jsonc` di folder ini hanya menyajikan direktori itu untuk Worker **tiga-lereng**. Untuk penerbitan ulang, pastikan akun Wrangler memiliki subdomain `avi-yansah`, lalu jalankan `npm run deploy`. Konfigurasi lokal tidak memerlukan token di berkas proyek. Rilis pertama menggunakan koneksi Cloudflare dengan manifest aset dari build yang sama.

## Navigasi dan ritme

| Tautan | Posisi tujuan pada panggung | Gerak utama |
| --- | ---: | --- |
| [Pembuka](https://tiga-lereng.avi-yansah.workers.dev/#awal) | 0% | Sapuan cahaya, buah mendekat, tutup naik, cairan naik ke leher, tutup turun. |
| [Stroberi & Basil](https://tiga-lereng.avi-yansah.workers.dev/#stroberi) | 24% | Botol tegak, label frontal. Daun melintas dekat lensa. |
| [Bahan](https://tiga-lereng.avi-yansah.workers.dev/#bahan) | 42% | Belahan stroberi, basil dan irisan kasturi mengambil alih ruang. |
| [Kasturi & Garam Laut](https://tiga-lereng.avi-yansah.workers.dev/#kasturi) | 60% | Irisan melewati kamera, botol hijau muncul bersama kristal garam. |
| [Jahe & Asam Jawa](https://tiga-lereng.avi-yansah.workers.dev/#jahe) | 76% | Botol hijau menjauh, jahe dan polong membingkai botol ambar. |
| [Tiga rasa](https://tiga-lereng.avi-yansah.workers.dev/#tiga-rasa) | 95% | Kamera mundur. Jahe tetap di kiri, dua botol lain masuk dari kanan. |
| [Bandingkan rasa](https://tiga-lereng.avi-yansah.workers.dev/#perbandingan) | Sesudah panggung | Tiga profil berdampingan atau dalam baris. Pilih profil untuk mengunjungi kembali babnya, atau kembali ke awal. |

Lihat [audit referensi](AUDIT.md) untuk pengamatan di browser dan batas pengujian.

## Cara kerja

- `src/score.ts` berisi kurva posisi, sudut, tinggi, kedalaman, tutup, permukaan cairan, warna cahaya, latar, dan teks. Gulir native menentukan posisi tiap objek. Kembali ke atas tidak memutar ulang rangkaian satu arah.
- `src/main.ts` menangani akses keyboard, menu, hash, fokus, resize, perubahan preferensi gerak, tab tersembunyi dan pembersihan. Satu loop menyelaraskan teks dengan gambar. Pada perangkat lambat, gerak kecil saat diam dikurangi. Gulir tetap mengendalikan adegan.
- `src/stage.ts` mengatur satu renderer Three.js, kamera perspektif, sorot panggung, bayangan kontak, dan embun. Tata letak tegak memetakan ulang koordinat produk ke bagian atas layar. DPR dibatasi 1,55 pada layar tegak dan 1,8 pada layar lebar, dengan batas tambahan 3,2 juta piksel.
- `src/model.ts` membuat badan botol dari profil putar, bibir, tutup logam beralur, selubung label, bahan bervolume, irisan silinder dan garam. Relief buah memakai medan jarak dari siluet tekstur. Sudut pandang sengaja terbatas pada sisi bahan yang terlihat dalam koreografi.
- `src/finish.ts` menghitung ketebalan optis, meniskus, pantulan studio dan gelembung dalam shader. Ini pendekatan visual untuk browser. Lapisan kertas memakai mesh dan material terpisah agar urutan transparansi kaca tidak menutupinya.
- `src/art.ts` menggambar ulang cetakan kontur, garis lanskap, matahari, dan tekstur kertas berdasarkan benih tetap. Judul, deskripsi, serta navigasi halaman tetap HTML.
- Setelah aset pembuka siap, renderer menyiapkan varian berikutnya. Poster WebP dibuat dari renderer yang sama pada 0, 24, 42, 60, 76 dan 95 persen. Akhiran `-p` untuk ponsel dan `-t` untuk tablet. Jika mengubah komposisi atau kemasan, render ulang poster di posisi tersebut.
- Tanpa WebGL 2, saat konteks hilang, atau dengan preferensi gerak minimal, bagian-bagian ditata dalam alur dokumen biasa. Saat konteks hilang, posisi berpindah ke bab terdekat. Muat ulang untuk mencoba WebGL lagi.

## Tombol dan perbandingan

Tombol memakai Fraunces semitebal dengan ukuran optik 29. `src/controls.css` menangani sapuan warna, pergeseran teks dan panah. Setiap label hanya muncul sekali di HTML. Tombol utama, pilihan rasa dan navigasi bab tetap bisa digunakan dengan keyboard atau sentuhan.

`#perbandingan` berada setelah panggung. Masing-masing tautan memuat nama varian dan dua catatan rasa yang tetap terlihat. Posisi kolom dibuat seragam di desktop. Di HP, satu baris memuat satu botol dengan catatan di sebelahnya. Profil pertama mengarah ke `#stroberi`, kedua ke `#kasturi`, dan ketiga ke `#jahe`. Pengamat visibilitas memicu kemunculan per produk. Seluruh tampilan dasar tetap tersedia tanpa JavaScript dan tanpa animasi. Gerak tombol dan produk mengikuti preferensi gerak minimal.

`public/rasa/` berisi render transparan dari model panggung agar footer tidak perlu menjalankan WebGL tersendiri. Tiga botol dirender frontal pada 320 × 1000 dengan cahaya bab 24%, 60%, dan 76%. Kristal garam dan potongan kasturi memakai `seaSalt` dan `makeSpecimen`. Garis lereng berupa SVG pada halaman. Seluruh posisi dan gerak diatur di `src/comparison.css`.

## Aset dan lisensi

| Komponen | Asal | Lisensi |
| --- | --- | --- |
| Mesin grafis | [Three.js](https://threejs.org/) | [MIT](public/licenses/three.txt) |
| Serif | [Fraunces](https://fonts.google.com/specimen/Fraunces), subset Latin lokal melalui Fontsource | [SIL OFL 1.1](public/licenses/fraunces.txt) |
| Sans | [DM Sans](https://fonts.google.com/specimen/DM+Sans), subset Latin lokal melalui Fontsource | [SIL OFL 1.1](public/licenses/dm-sans.txt) |
| Logo, cetakan label, geometri, shader, panggung, poster dan render di `public/rasa/` | Dibuat khusus untuk TIGA LERENG | Tidak memakai materi visual situs acuan |
| Tekstur bahan di `public/buah/` | Gambar baru yang dihasilkan untuk proyek ini dengan alat pembuatan gambar OpenAI, dipisah menjadi delapan tekstur WebP transparan | Tidak memakai fotografi stok atau aset pihak ketiga |

Vite, TypeScript, tipe Three.js dan Wrangler merupakan dependensi pengembangan. Versi persis ada di `package-lock.json`. Tidak ada audio, video, pelacak, atau permintaan ke CDN untuk aset runtime.

## Pemeriksaan rilis

1. Jalankan build lokal. Buka setiap hash, lanjutkan ke bab berikutnya, lalu gulir kembali. Cocokkan judul, angka bab, posisi label dan jumlah canvas.
2. Berhenti di sekitar 9–17%, 31–39%, 46–54%, 64–71% dan 81–89%. Periksa jarak tutup, sapuan daun dan jeruk, pertukaran botol, serta garis dasar ketiga botol.
3. Uji pada 320×568, 390×844, 768×1024 dan 1440×900. Periksa tombol, menu, Escape, Tab, Enter, tautan lompat, gerakan sentuh, resize dan kembali ke awal.
4. Ulangi dengan pengurangan gerak, WebGL tidak tersedia dan kehilangan konteks. Pastikan teks, poster tiap bab, tautan dan perbandingan tetap dapat diakses.
5. Di `#perbandingan`, periksa setiap tujuan lewat klik, Tab lalu Enter, dan ketukan. Periksa fokus judul bab, tampilan sebelum dan sesudah hover, serta tombol kembali.
6. Bandingkan berkas rilis dengan manifest, periksa status HTTP, konsol dan pemuatan ulang tautan bab.

Pengujian dilakukan pada Chromium desktop dengan WebGL perangkat lunak serta emulasi ukuran dan sentuhan. Safari dan iPhone fisik belum diuji.
