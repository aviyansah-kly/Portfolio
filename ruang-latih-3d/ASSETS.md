# Aset dan izin distribusi

## Model dan materi visual

| Berkas | Asal dan penyesuaian | Ketentuan |
| --- | --- | --- |
| `public/atlas.glb` | Mesh hm08, target tubuh, tulang dan bobot dari [MakeHuman Community](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data). Pahatan otot, pose, celana, mask vertex dan ekspor GLB dibuat untuk Ruang Latih. | [Aset inti CC0](https://static.makehumancommunity.org/about/license.html). [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) mengizinkan adaptasi, pemakaian komersial dan distribusi model di web. Kredit sumber diberikan sukarela. |
| `public/map/` | Poster WebP, dua peta ID PNG, lapisan pilihan dan gambar tombol dihasilkan dari model di atas dengan kamera ortografis. | Menggunakan aset dasar CC0. Render dibuat dalam proyek ini dan dapat dibundel dengan situs. |
| `public/moves/` | 30 render WebP dari mesh dasar yang sama. Posisi sendi, rig pose, bangku, alat dan tata cahaya disiapkan lokal. | Materi visual produksi proyek dengan aset dasar CC0. Tidak ada foto, video, atau tangkapan layar ACE di dalam paket. |
| `public/mark.svg`, `src/icons.ts` | Logo dan ikon SVG dibuat untuk antarmuka ini. | Karya proyek, disertakan dalam distribusi situs. |
| Manrope dan Barlow Condensed | [Manrope](https://github.com/googlefonts/manrope) dan [Barlow](https://github.com/jpt/barlow) dari paket Fontsource, berkas WOFF2 Latin lokal. | SIL Open Font License 1.1. Distribusi bersama situs diperbolehkan. Hak cipta dan teks lisensi ada di `NOTICE.txt`. |
| Three.js, GLTFLoader dan MeshoptDecoder | [three.js](https://github.com/mrdoob/three.js) dan [meshoptimizer](https://github.com/zeux/meshoptimizer). | MIT. Distribusi komersial dengan pemberitahuan hak cipta dan lisensi yang disertakan di [NOTICE.txt](public/NOTICE.txt). |

Sumber model dikreditkan kepada Manuel Bastioni, Data Collection AB, Joel Palmius dan Jonas Hauquier. Revisi MakeHuman `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`. Sebanyak 23 berkas inti diperiksa terhadap ID blob Git dan penanda lisensi CC0. [Manifest sumber lengkap](tools/makehuman.json) mencatat setiap path dan ID. Kode aplikasi MakeHuman tidak dibundel. Lisensi masing-masing komponen tetap berlaku. Tidak ada lisensi terbuka baru yang ditetapkan untuk keseluruhan proyek.

Peta menampilkan tujuh kelompok untuk navigasi latihan. Area tersebut disederhanakan dan tidak menguraikan semua otot individual. Warna merah tembaga dihitung di permukaan mesh. Kanal merah warna vertex memuat ID, hijau memuat bobot pilihan, dan biru memuat intensitas material. Mesh berisi 98.000 segitiga dan memakai KHR_mesh_quantization serta EXT_meshopt_compression.

## Reproduksi aset opsional

Untuk membangun ulang model dan gambar, gunakan Node 24, Python 3.12 dengan NumPy 2.3.5 dan SciPy 1.17, curl, Bash serta Chromium yang mendukung WebGL 2. Jalankan `npm ci`, `npx playwright install chromium` dan `npm run art`. Perintah terakhir menulis ulang aset lokal. Langkah ini terpisah dari build web biasa. Sumber CC0 diunduh sesuai revisi dan diverifikasi sebelum diproses. Gunakan `MH_DATA` jika sudah ada folder berisi berkas sumber datar.

- [Pembuatan pose dasar](tools/body.py), [pahatan dan mask](tools/sculpt.py), [kompresi](tools/pack.mjs).
- [Kinematika gerakan](tools/pose.py), [peralatan dan pencahayaan](tools/poses.js), [renderer offline](tools/render.mjs).
- [Dokumentasi GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) dan [Raycaster](https://threejs.org/docs/pages/Raycaster.html).

## Rujukan

[Gym Guide](https://thegymguide.github.io/) dipelajari untuk memahami interaksi peta dan daftar. Tidak ada kode, logo, gambar atau teks dari situs tersebut yang disalin. Teknik ditulis ulang dalam bahasa Indonesia dengan acuan American Council on Exercise. Tautan berikut dibuka hanya atas tindakan pengguna.

| Gerakan | Rujukan ACE |
| --- | --- |
| Push-up Lutut | [ACE · 13](https://www.acefitness.org/resources/everyone/exercise-library/13/bent-knee-push-up/) |
| Dumbbell Chest Press | [ACE · 19](https://www.acefitness.org/resources/everyone/exercise-library/19/chest-press/) |
| Seated Chest Press | [ACE · 188](https://www.acefitness.org/resources/everyone/exercise-library/188/seated-chest-press/) |
| Lateral Raise | [ACE · 26](https://www.acefitness.org/resources/everyone/exercise-library/26/lateral-raise/) |
| Front Raise | [ACE · 54](https://www.acefitness.org/resources/everyone/exercise-library/54/front-raise/) |
| Seated Row | [ACE · 168](https://www.acefitness.org/resources/everyone/exercise-library/168/seated-row/) |
| Bird Dog | [ACE · 14](https://www.acefitness.org/resources/everyone/exercise-library/14/bird-dog/) |
| Seated Biceps Curl | [ACE · 44](https://www.acefitness.org/resources/everyone/exercise-library/44/seated-biceps-curl/) |
| Triceps Extension | [ACE · 74](https://www.acefitness.org/resources/everyone/exercise-library/74/triceps-extension/) |
| Crunch | [ACE · 52](https://www.acefitness.org/resources/everyone/exercise-library/52/crunch/) |
| Plank | [ACE · 32](https://www.acefitness.org/resources/everyone/exercise-library/32/front-plank/) |
| Glute Bridge | [ACE · 49](https://www.acefitness.org/resources/everyone/exercise-library/49/glute-bridge/) |
| Donkey Kick | [ACE · 270](https://www.acefitness.org/resources/everyone/exercise-library/270/quadruped-bent-knee-hip-extensions/) |
| Bodyweight Squat | [ACE · 135](https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/) |
| Seated Leg Press | [ACE · 154](https://www.acefitness.org/resources/everyone/exercise-library/154/seated-leg-press/) |
