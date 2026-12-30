# Ruang Latih 3D

[Peta otot interaktif](https://ruang-latih-3d-preview.avi-yansah.workers.dev/) untuk memilih 15 gerakan dari tujuh kelompok otot. Bahasa Indonesia, tanpa akun. Sesi dan timer disimpan di browser pengguna.

## Menjalankan

Jalankan dari folder `ruang-latih-3d` pada branch `feature/ruang-latih-3d`. Proyek berdiri sendiri. Seluruh aset produksi sudah disertakan.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Build memakai Node 24 dan npm 11. Vite menulis ke `dist/`. Situs berjalan pada root sebuah origin. Jalankan melalui HTTP agar modul dan GLB dapat dimuat.

## Interaksi

- Ketuk daerah otot atau gunakan nama. Di ponsel, tombol nama di bawah model membuka daftar lengkap. Filter alat diterapkan pada daftar gerakan dan dipertahankan saat otot berubah.
- Geser mendatar untuk berputar. Geser vertikal untuk menggulir halaman. Perbesar dengan dua jari, tombol, atau Ctrl dan roda mouse. Fokus pada model lalu gunakan panah kiri dan kanan, +, − atau Home.
- Tombol Belakang memilih Punggung jika pilihan lama hanya tampak dari depan. Depan memilih Dada untuk pilihan yang tersembunyi dari depan. Rotasi manual mempertahankan pilihan.
- Buka panduan, lalu pilih **Tambah ke sesi**. Tiap gerakan memiliki tiga kotak set. Timer dimulai secara manual dan dapat dijeda. Waktu tersisa dihitung dari waktu akhir, termasuk setelah refresh.
- Sesi tersimpan di `localStorage` dengan kunci `ruang-latih.sesi.1`. Menghapus data situs juga menghapus sesi. Jika penyimpanan tidak tersedia, sesi hanya ada di memori tab.

## Struktur

| Bagian | Tanggung jawab |
| --- | --- |
| `src/main.ts` | Satu nilai `state.id` untuk nama, panel, dan pilihan pada model |
| `src/muscles.ts`, `src/model-map.ts` | ID kelompok, orientasi dan pembobotan titik raycast pada segitiga |
| `src/viewer.ts`, `src/webgl.ts`, `src/studio.ts` | Input, kamera, GLTFLoader, MeshoptDecoder, Raycaster, shader dan render sesuai kebutuhan |
| `src/poster.ts` | Poster dan peta 2D interaktif dari render GLB depan dan belakang |
| `src/exercises.ts` | Panduan Indonesia dan URL ACE untuk setiap gerakan |
| `src/session.ts` | Centang set, penyimpanan, timer dan tampilan sesi |

Prioritas awal diberikan pada poster dada. Modul WebGL dimuat dinamis setelah pemeriksaan WebGL 2. Pixel ratio dibatasi pada 1,65 untuk layar kecil dan 2 untuk desktop. Render berhenti saat tampilan stabil. Pengaturan gerak terbatas menonaktifkan transisi otomatis.

## Pengujian

```sh
npm run build
npx playwright install chromium
npm test
URL_TEST=https://ruang-latih-3d-preview.avi-yansah.workers.dev/ npm run test:live
python3 qa/assets.py https://ruang-latih-3d-preview.avi-yansah.workers.dev/
```

Jika Chromium sudah tersedia, tentukan `CHROMIUM_PATH` untuk memakainya. `npm test` mencakup uji interaksi 3D dan 2D, pemeriksaan seluruh panduan, simulasi GLB tertahan dan gagal, serta timer 30 detik. Pengujian menyimpan screenshot dan laporan di `.work/`. `qa/assets.py` memerlukan curl dan membandingkan seluruh isi file di URL dengan hasil build.

## Preview terpisah

Konfigurasi lokal `cloudflare.config.ts` menunjuk hanya ke `ruang-latih-3d-preview`. Jalankan dari folder ini agar konfigurasi portofolio di root tetap terpisah.

```sh
npm run build
npx cf deploy dist --dry-run
npm run deploy:preview
```

Perintah terakhir memperbarui Worker preview ini. Gunakan autentikasi Cloudflare di luar repositori. Deploy pertama memakai API Workers Static Assets dengan isi `dist/` dan aturan dari `public/_headers`. Halaman publik menyertakan `X-Robots-Tag: noindex, nofollow`.

Lihat [aset dan izin distribusi](ASSETS.md), [hasil pengujian](QA.md) dan [pemberitahuan lisensi](public/NOTICE.txt).
