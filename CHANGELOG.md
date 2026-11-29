# Catatan Perubahan

Format: versi · tanggal · ringkasan. Nomor versi tampil di Pengaturan.

## 0.2.2 · 2026-11-29 · Layar iPhone

- **iPhone (Safari) terpotong di bawah:** tinggi aplikasi sekarang memakai `100dvh`, yaitu tinggi yang benar-benar terlihat, bukan tinggi termasuk area di balik bilah alamat Safari. Layar Hasil juga memperhitungkan area aman (poni dan garis home).
- **Layar sangat pendek (≤380px, iPhone di Safari):**
  - Layar judul dipadatkan; tombol pengaturan, suara, bahasa, dan "Main baru" selalu terlihat.
  - Di Layar Hasil, tombol Lanjut, Hias Kafe, dan Main lagi selalu terlihat (menempel di bawah kartu).
  - Kolom tiket Koki dibuat lebih ringkas.
- Tes baru `tools/smoke-iphone.mjs`: meniru iPhone 13 dan iPhone kecil, lalu memeriksa semua tombol ada di dalam layar.

## 0.2.1 · 2026-11-29 · Perbaikan dari uji main pertama

- **Meja:** Level 1–2 sekarang punya 3 meja, dan tiap meja bisa diisi rombongan 1–2 tamu (2 kursi per meja). Piring Level 1 jadi 6. Posisi meja dihitung ulang dengan proyeksi kamera supaya gelembung tamu tidak menutupi jendela saji, meja lain, atau gelembung lain (dicek otomatis di `tests/layout.test.ts`).
- **Ikon/gelembung:** ukurannya mengikuti zoom layar (lebih kecil di HP). Mengetuk gelembung sama dengan mengetuk pemiliknya (meja/tamu), dan jendela saji selalu bisa diketuk walau ada gelembung di dekatnya. Tombol emoji dan slot Bawaan lebih kecil di HP.
- **Macet:**
  - Pelayan tidak bisa berbuat apa-apa kalau sedang menuntun tamu sementara semua meja kotor. Sekarang mengetuk meja kotor atau dapur membuat tamu kembali mengantre, lalu Pelayan membereskan meja. Mengetuk tamu yang sedang dituntun membatalkan tuntunan.
  - Piring kotor dari beberapa meja bisa dibawa sekaligus.
  - Bel otomatis berbunyi kalau makanan menunggu di jendela saji lebih dari 20 detik.
  - Satu error di satu frame tidak lagi menghentikan seluruh game.
  - Kalau HP Koki pindah aplikasi atau layarnya mati, game resmi dijeda di kedua perangkat, lalu lanjut saat kembali.
- **Mini-game di HP kecil:**
  - Bar kematangan "Balik daging" tidak lagi tergencet hilang.
  - Tombol "Angkat!" tidak terpotong.
  - Talenan dan piring muat di layar.
  - Bahan berikutnya di "Susun" selalu terlihat (grid 3 kolom, bergulir otomatis).
- **Musik:** layar judul dan ruang tunggu punya lagu sendiri, mulai pada sentuhan pertama (aturan browser), dengan petunjuk "Ketuk layar untuk menyalakan musik". Tablet Adik sekarang juga memutar musik saat bermain.
- **Tes baru:**
  - `tests/fuzz.test.ts`: 300 permainan ketukan acak, lalu bot harus bisa melanjutkan.
  - `tests/layout.test.ts`: posisi meja dan gelembung.
  - `tools/smoke-chaos.mjs`: dua browser mengetuk acak selama satu level.
  - `tools/smoke.mjs` diperbarui ke alur Mode Uji.

## 0.2.0 · 2026-11-22 · Tahap 2 — main berdua

- Server ruangan Cloudflare Worker + Durable Object (`KafeRoom`, backend SQLite, WebSocket Hibernation API, ping/pong otomatis tanpa membangunkan objek, kedaluwarsa otomatis setelah 2 jam tidak aktif).
- Kode ruangan 4 angka; host memakai token rahasia; cek origin + CORS untuk `*.pages.dev` proyek.
- Layar Ruangan & Pilih Peran di HP Koki: kode di kotak kuning, kartu Koki/Pelayan (Siap/Terhubung), Mode Santai, "Mulai Main!".
- Keypad angka besar 3×4 di tablet Adik (hapus & centang), tanda silang bila kode salah.
- HP Koki = host otoritatif; Pelayan mengirim ketukan, menerima event + status ringkas (lintasan, bukan posisi per frame) dan menganimasikan secara lokal.
- Emoji, banner bel, jeda, hasil level, dan "Main lagi"/"Lanjut" tersinkron di dua perangkat.
- Sambung ulang otomatis: game dijeda dengan "Menunggu Adik…/Kakak…" lalu lanjut sendiri; perangkat yang dimuat ulang masuk lagi ke ruangan yang sama.
- Nomor versi protokol: versi berbeda -> "Perbarui game dulu ya".
- Layar tetap menyala selama bermain (Wake Lock, bila didukung).
- DEPLOY.md Bagian 2 (Worker). Tes otomatis: 22 tes dua klien terhadap `wrangler dev` + 18 langkah uji dua browser.

## 0.1.0 · 2026-11-22 · Tahap 1 — inti di satu perangkat

- Mode Uji 1 Perangkat: layar Koki dan Pelayan berdampingan (atau bergantian lewat tombol Koki / Dua layar / Pelayan).
- Level 1 Amerika: burger dan kentang goreng, 2 meja, 4 piring.
- Dapur dan ruang makan 3D bergaya referensi (kamera ortografis semi-atas, geometri membulat, cahaya hangat).
- Lingkaran kerja sama lengkap: tamu datang → diantar ke meja → pesan → pesanan dibawa ke dapur → masak → bel → antar ke meja yang benar → makan → bereskan → piring kotor ke dapur → cuci.
- Mini-game: potong (swipe), balik, seret-bahan, timing, dan cuci piring (gosok).
- Tamu chibi dengan animasi prosedural (berjalan memantul, duduk, makan, senang, cemberut, menggeleng).
- Gelembung bergambar dengan warna kesabaran, panduan titik-titik dan cincin kuning, slot Bawaan dengan warna meja.
- Banner "Makanan siap!", bunyi bel, dan getar (Android).
- Tombol emoji SVG antar layar (jempol, hati, petir / tolong).
- Layar Hasil: 1–3 bintang tim, statistik tim, lencana kerja sama, koin tim.
- Layar Judul dengan kafe 3D berputar.
- Pengaturan: bahasa ID/EN, grafis (Otomatis/Rendah/Sedang/Tinggi), volume, suara, musik, Mode Santai, panduan arah, penghitung FPS.
- Suara dan musik prosedural (Web Audio).
- PWA: bisa dipasang di layar utama, aset di-cache, pemberitahuan versi baru.
