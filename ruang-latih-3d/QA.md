# Verifikasi Ruang Latih 3D

30 Desember 2026 · [Preview Cloudflare](https://ruang-latih-3d-preview.avi-yansah.workers.dev/)

## Hasil

Uji menggunakan Chromium 141, Playwright dan WebGL 2 melalui SwiftShader. Mode ponsel memakai emulasi sentuh dengan rasio piksel perangkat 2. Skenario 320 px mengaktifkan pengurangan gerakan.

| Skenario | 1440 × 900 | 390 × 844 | 320 × 650 |
| --- | --- | --- | --- |
| WebGL aktif, klik atau tap ketujuh kelompok, daftar dan nama sinkron | Lulus | Lulus | Lulus |
| Tombol depan dan belakang, perubahan orientasi lewat nama, zoom dan reset | Lulus | Lulus | Lulus |
| Drag horizontal | Mouse | Sentuh | Sentuh |
| Pinch dan scroll vertikal di area viewer | Tidak diuji | Lulus | Lulus |
| Empat filter, hasil kosong dan reset satu langkah | Lulus | Lulus | Lulus |
| Buka serta tutup panduan, kembalikan fokus | Lulus | Lulus | Lulus |
| Tambah, centang set, refresh, jeda, reset, hapus | Lulus | Lulus | Lulus |
| WebGL dimatikan, pemilihan peta 2D dan nama, filter, detail, sesi dan timer | Lulus | Lulus | Lulus |
| Tidak ada overflow horizontal pada halaman dan sheet yang diperiksa | Lulus | Lulus | Lulus |
| URL publik memuat GLB, pilihan Perut dan Bokong melalui mesh, depan dan belakang | Lulus | Lulus | Lulus |

- Pengujian lengkap dijalankan pada build produksi lokal. Pengujian desktop juga memeriksa hover tanpa mengubah pilihan, Enter, Escape, panah dan Home. Tampilan 1280 × 740 ditinjau terpisah.
- Pada 320 × 568, permintaan GLB ditahan, kemudian digagalkan. Poster muncul, pilihan alternatif tetap bekerja, dan peta 2D aktif setelah kegagalan. Seluruh 15 panduan, 30 gambar, 15 tautan teknik unik dan hitung mundur 30 detik hingga selesai diperiksa.
- Browser cloud yang tidak menjalankan WebGL menampilkan keterangan peta 2D. Klik area perut menghasilkan Crunch dan Plank. Mode 3D di URL publik diverifikasi terpisah dengan Chromium WebGL.
- Pembacaan programatik halaman ACE dengan curl mendapat HTTP 403 atau 503. Kelima belas halaman berhasil ditinjau lewat indeks web. Layar inti tidak memerlukan akses ke ACE.
- Safari, Firefox, GPU ponsel fisik, pembaca layar dan pemeriksaan teknik oleh pelatih belum diuji.

## Ukuran dan pengiriman

| Pengukuran | Nilai |
| --- | --- |
| Model GLB setelah kompresi | 433.748 byte |
| Poster awal | 36.550 byte |
| Modul WebGL hasil Vite, sebelum kompresi jaringan | 596.293 byte |
| Modul WebGL pada jaringan | 158.148 byte |
| Transfer awal 3D termasuk overhead yang dilaporkan Resource Timing | 791.867 byte desktop dan 791.818 byte mobile |
| Jumlah semua file publik setelah dekompresi HTTP, termasuk aset yang tidak dimuat di awal | 1.886.267 byte |

Cloudflare Workers Static Assets menyajikan 49 dari 49 file dengan isi identik terhadap `dist/`. `_headers` digunakan sebagai konfigurasi dan tidak termasuk file publik. Pengukuran transfer awal menggunakan konteks browser baru. Untuk Chromium otomatis, sertifikat proksi pengujian tidak dikenali dan pemeriksaan HTTPS dilonggarkan pada konteks uji sementara. Pemeriksaan semua berkas dengan curl tetap menggunakan validasi TLS standar. Tidak ada penyesuaian TLS di aplikasi.

Peringatan Vite muncul karena modul WebGL setelah minifikasi melampaui ambang 500 kB. Modul tersebut dimuat secara dinamis jika WebGL tersedia. Paket ini tidak meminta font, model, gambar atau skrip dari origin lain pada tampilan awal.

## Mengulang pengujian

Lihat [perintah di README](README.md#pengujian), [pengujian interaksi](qa/browser.mjs), [pemeriksaan panduan](qa/details.mjs), [uji browser publik](qa/live.mjs) dan [pembandingan aset](qa/assets.py).
