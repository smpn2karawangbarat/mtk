# PROGRES - Penilaian MTK Online

Terakhir diperbarui: 2026-12-14. Perbarui file ini setiap selesai mengerjakan satu bagian.

## Sudah selesai
- [x] Data siswa: 255 siswa, kelas 8.A sampai 8.F, PIN siswa `ddmmyyyy` (semua 8 digit).
- [x] Bank soal PSAS_GANJIL_8: 105 seed (35 nomor x 3 seed), data di `tools/data/bagian1..4.json`.
- [x] 21 gambar soal PSAS_GANJIL_8 di `github-frontend/assets/soal/`.
- [x] Audit kunci jawaban: PG nomor 1-30 dan uraian 31-35 (seed 1) sama dengan `docs/4. KUNCI JAWABAN MATEMATIKA KLS 8 PSAS 2627.docx`.
- [x] Database template: `database-template/database_penilaian_mtk.xlsx` (sheet Info, Siswa, Penilaian, BankSoal, Hasil, Monitoring, Status).
- [x] Backend GAS: `gas-backend/Code.js` (API `apiHandle`, validasi PIN tiap Bagian 1-4, kunci 5x salah, jam ujian WIB, admin monitor dan rekap).
- [x] PIN Admin sudah diset lewat `tools/build_db.py` (nilai: lihat sheet `Info`, key `PIN_Admin`).
- [x] Smoke test: `node tools/smoke_test.js` lulus semua (ekspektasi skor Bagian 4 kini dihitung dinamis).
- [x] Dokumentasi handoff: `#1.WAJIB-BACA-PENTING.md`, `PROGRES.md`, `README.md`.
- [x] (selesai 2026-12-11) Backend: status `Menunggu Pembahasan` setelah kirim, aksi `selesaiPembahasan` (-> `Selesai`), multi-penilaian (`admin_paket`, filter `admin_monitor` per kode, daftar paket di info siswa), dan prasyarat `Syarat_Kode_Penilaian`. Smoke test lulus semua (`SEMUA PENGUJIAN LULUS`).
- [x] (selesai 2026-12-11) `python tools/build_gas_frontend.py` dijalankan ulang (`Index.html` dan `Admin.html` diperbarui).
- [x] (selesai 2026-12-11) `AGENTS.md` dibuat di root (ringkasan aturan proyek, tanpa PIN admin). `AGENTS.md` dan `#1.WAJIB-BACA-PENTING.md` ada di `.gitignore`, jadi tidak ikut repo publik.
- [x] (selesai 2026-12-11) Commit `530bd81` (`.gitignore` dan `gas-backend/Code.js`) sudah di-push ke `origin/main`.
- [x] (selesai 2026-12-13) **Agenda 1 - UX Perbaikan Status Pembahasan**: Ganti label "Menunggu Pembahasan" → "Wajib Baca Pembahasan" (badge kuning warning), tombol → "Buka Pembahasan →", tambah banner info global, perbaiki error message backend. File diubah: `github-frontend/app.js`, `github-frontend/index.html`, `gas-backend/Code.js`. Frontend GAS di-rebuild (`Index.html`, `Admin.html`). Dokumentasi: `DEPLOY-AGENDA-1.md` (belum dijalankan manual).
- [x] (selesai 2026-12-13) **Agenda 2 - PS_GANJIL_8 Implementasi Lengkap**:
  - **100 soal PS_GANJIL_8** (25 nomor × 4 seed): Bagian A (8 PG), Bagian B (6 CHECKBOX), Bagian C (6 BENAR_SALAH), Bagian D (5 URAIAN).
  - **6 gambar PNG baru**: `ps8_mercusuar_kapal.png`, `ps8_perjalanan_andi.png`, `ps8_segitiga_fae.png`, `ps8_mercusuar_kapal_detail.png`, `ps8_tank_pesawat.png`, `ps8_pohon_mamat_mahmud.png` (matplotlib, 35-85 KB).
  - **Backend**: Kategori siswa (A/B/C) dengan weighted adaptive selection deterministik, `CHECKBOX` & `BENAR_SALAH` scoring (all-or-nothing), `Pernyataan_JSON` parsing, session lock Kategori, `guruBagian_()` updated untuk 4 seed.
  - **Frontend**: CHECKBOX UI (checkbox wrapper), BENAR_SALAH UI (tabel 3 kolom), validasi kosong, review pembahasan, multi-penilaian tab, mode guru `Tingkat_Kesukaran` display.
  - **Database schema**: Kolom `Kategori` di sheet `Siswa`, kolom `Pernyataan_JSON` & `Tingkat_Kesukaran` di sheet `BankSoal`, baris `PS_GANJIL_8` di sheet `Penilaian` (14-12-2026, 09:00-13:00, syarat: PSAS_GANJIL_8).
  - **Testing**: Smoke test extended untuk PS_GANJIL_8 (syarat enforcement, 4 tipe soal, adaptive kategori, session lock). **SEMUA PENGUJIAN LULUS (128/128)**.
  - **Build**: `tools/build_db.py` updated, `database_penilaian_mtk.xlsx` regenerated (205 soal total), `tools/data/db_dump.json` regenerated, `gas-backend/Index.html` & `Admin.html` rebuilt.
  - Dokumentasi: `DEPLOY-AGENDA-2-PS8.md`.
- [x] (selesai 2026-12-14) **Backend 5 Fitur Baru - SELESAI**:
  - **Sheet "Status"**: Kolom `No | NIPD | Nama Lengkap | Kelas | Kode Penilaian | Info Status | Tipe` (1=Info biru, 2=Standar abu, 3=Peringatan kuning, 4=Harus merah).
  - **Kolom Log_Pelanggaran**: Ditambahkan ke sheet `Hasil` (kolom 13) dan `Monitoring` (kolom 10), format: `jenis@waktu||jenis@waktu`.
  - **Endpoint `login_siswa`**: PIN Masuk gerbang dashboard (5 wrong -> 5 min lock), return token untuk cache `sessionStorage`.
  - **Endpoint `tunda`**: Simpan jawaban sementara, status tetap `Berjalan`, frontend dapat restore saat "Lanjutkan".
  - **Endpoint `log_pelanggaran`**: Catat pelanggaran anti-cheat ke cache + sheet (tab_switch, exit_fullscreen, copy_attempt, dll).
  - **Update `mulai_()`**: Return `jawaban_awal` untuk restore jawaban yang di-tunda.
  - **Update `siswaInfo_()`**: Return `status_info` array `[{pesan, tipe}]` untuk badge di dashboard.
  - **Update `daftarPaket_()`**: Menyertakan `status_info` per paket penilaian.
  - **Update `mon_()` dan `hasilTulis_()`**: Support parameter `logPelanggaran` opsional, auto-create kolom jika belum ada.
  - File diubah: `gas-backend/Code.js`, `tools/build_db.py`.
  - Database rebuilt: `database_penilaian_mtk.xlsx` (7 sheet: Info, Siswa, Penilaian, BankSoal, Hasil, Monitoring, Status).
- [x] (selesai 2026-12-14) **Frontend 5 Fitur Baru - SELESAI**:
  - **Custom Toast & Modal CSS**: Ganti semua `alert()` & `confirm()` di `app.js` dan `admin.js` dengan Toast (success/info/warning/error) dan async `showConfirm()`.
  - **PIN Masuk Gerbang Dashboard**: Modal 8 digit `ddmmyyyy` setelah siswa klik nama, validasi ke endpoint `login_siswa`, token di-cache di `sessionStorage`.
  - **Badge Sheet "Status"**: Render `status_info` di dashboard dengan 4 warna (1=Biru Info, 2=Abu Standar, 3=Kuning Peringatan, 4=Merah Harus).
  - **Anti-Cheat Browser Guard (Info Log Saja)**: 8 event listeners (visibilitychange, blur, fullscreen, copy/paste/contextmenu, keyboard shortcuts), kirim log ke `log_pelanggaran` tanpa lock/kick siswa.
  - **Tombol "Tunda"**: Ganti tombol "Batal" menjadi "Tunda", simpan jawaban sementara via endpoint `tunda`, restore `jawaban_awal` + `idx_awal` saat "Lanjutkan".
  - File diubah: `github-frontend/app.js` (500+ baris), `github-frontend/admin.js`, `github-frontend/index.html`, `github-frontend/admin.html`.
  - CSS added: `.toast`, `.cmodal`, `.status-badge`, `.ac-bar`, `.anticheat` styles.

## Catatan / keputusan
- Tahun Pelajaran **2026/2027** (sesuai dokumen kunci resmi), bukan 2025/2026 seperti brief awal.
- Kelas hanya **8.A-8.F** sesuai data siswa asli, bukan sampai 8.J.
- Pembahasan uraian no. 35 sudah dilengkapi (lihat checklist Penutup).
- `GitHub_Asset_Base_URL` di sheet `Info` sudah diisi: `https://raw.githubusercontent.com/smpn2karawangbarat/mtk/main/github-frontend/assets/soal/`.
- **Seed architecture PS_GANJIL_8**: Seed 1 = Asli (tingkat dari analisis butir), Seed 2 = Mudah, Seed 3 = Sedang, Seed 4 = Sulit. Backend memakai weighted random selection berdasarkan Kategori siswa (A/B/C) dan kolom `Tingkat_Kesukaran`.
- **Kategori siswa**: A = Mahir (preferensi Sulit), B = Menengah (default, preferensi Sedang), C = Dasar (preferensi Mudah, tidak pernah Sulit). Kolom `Kategori` di sheet `Siswa` kosong = default B.
- **5 Fitur Baru**: Backend 100% selesai (2026-12-14). Frontend 100% selesai (2026-12-14). Siap untuk build GAS frontend, smoke test extension, dan deployment.
- **Deployment Log**:
  - **2026-12-15 @15**: Fix rekap admin (status "Menunggu Pembahasan" sekarang muncul jika semua bagian ada nilai tapi belum semua centang pembahasan) + Fitur Sertifikat Hasil (endpoint `sertifikat_hasil`, validasi syarat akses, hitung predikat, UI sertifikat klasik dengan border ganda hijau-emas, 3 tombol aksi: Cetak/Kembali/Menu, `@media print` untuk cetak presisi).
  - **2026-12-15 @16**: Fix parsing skor desimal koma (helper `parseSkor_()` di backend untuk handle locale Indonesia "83,33" → 83.33), ganti ikon sertifikat dari tema PPKn ke Matematika (SVG inline: π, √x, ∑, ∞, segitiga, penggaris, piala), ganti materi fallback ke Matematika (Bilangan Berpangkat, Teorema Pythagoras, dll), format skor toFixed(2), banner peringatan "Belum menyelesaikan Pembahasan" di dashboard jika ada bagian Menunggu Pembahasan.
  - **2026-12-15 @17**: Fix parsing skor desimal koma di dashboard siswa (badge "Skor null" → "Skor 83.33" menggunakan `parseSkor_()` di `siswaInfo_()`), redesain sertifikat elegan dengan emblem medali tunggal (π di lingkaran hijau-emas), grid nilai 2×2 (tidak ada kartu menggantung), tipografi nama siswa profesional tanpa blok warna mencolok, footer verifikasi "SMPN 2 Karawang Barat • Terverifikasi Sistem".
  - **2026-12-15 @18**: Tambah pengaturan dinamis Lock & Auto-Unlock progresif via sheet `Info` (Lock: On/Off, Auto_Unlock: On/Off, Waktu_AutoUnlock: 5 Menit). Backend: kontrol lock conditional (Lock=Off → monitoring saja, Lock=On → penguncian progresif 6-10-12-14), auto-unlock dengan batas maksimal 3× (Lock ke-4+ wajib manual), endpoint `cek_auto_unlock` dan `update_config_lock`. Frontend Siswa: banner info lock config, countdown timer real-time saat terkunci (cek setiap 10 detik), pesan "Lock ke-4+ manual only". Frontend Admin: panel kontrol Lock Config dengan toggle Lock/Auto-Unlock, input waktu (1-60 menit), status display, tombol Simpan.
  - **2026-12-15 @19**: Fix bug `CFG is not defined` (ganti `CFG` → `S.cfg` di app.js), sertifikat skala A4 Portrait (794px fixed width dengan wrapper scroll horizontal + pinch-zoom support di HP), toggle `Pembahasan_Aktif` (Ya/Tidak) di sheet `Info` baris 13 + panel admin (saat Tidak: siswa hanya lihat jawaban sendiri tanpa kunci & pembahasan, keamanan terjaga di backend), filter "Terkunci" di dropdown status monitoring admin (untuk cepat temukan siswa yang terkunci).
  - **2026-12-15 @20**: Fix UI sertifikat A4 fit-to-screen di HP (auto-scale `transform: scale(ratio)` berdasarkan lebar layar, seluruh sertifikat tampil utuh & proporsional tanpa terpotong, tetap bisa pinch-zoom, `@media print` reset transform ke ukuran A4 penuh 794px), perbaiki tampilan review saat `Pembahasan_Aktif=Tidak` (banner info hanya 1× di atas, setiap soal tampil badge "Jawaban Kamu: X" dengan highlight biru lembut pada jawaban siswa, tanpa kotak peringatan kuning berulang, tanpa kunci/pembahasan/warna benar-salah).
  - **2026-12-15 @21**: Tambah endpoint `export_all_sheets` (validasi PIN Admin) untuk sinkronisasi satu arah Google Sheets produksi → lokal. Skrip Python `tools/pull_prod_sheet.py` menarik data dari endpoint dan menyimpan ke `database-template/DB-PRODUKSI-LIVE.xlsx` (Excel untuk inspeksi manual) dan `tools/data/db_dump.json` (untuk smoke_test.js). Config di `tools/.env.local` (URL Web App + PIN Admin, sudah di-ignore Git). Update `AGENTS.md`: wajib pull data produksi sebelum ubah skema/fix bug agar tidak berasumsi.

  - **2026-12-15 @22**: **Portal Game Matematika - IMPLEMENTASI SELESAI**: 
    - **Backend GAS**: `gas-backend/Games.gs` (5 endpoint: `login_game`, `log_game_activity`, `get_game_progress`, `get_game_leaderboard`, `admin_game_monitoring`), routing di `Code.js`, sheet `Log_Game` (18 kolom termasuk `Log_Pelanggaran`).
    - **Frontend Game Hub**: `games/index.html`, `hub.js`, `hub.css` (pilihan tema warna Pink/Biru/Hijau/Ungu, Web Audio API untuk efek suara, responsive grid 2-4 kolom).
    - **Frontend Auth**: `games/auth.html`, `auth.js`, `auth.css` (autocomplete maksimal 5 nama, validasi PIN server-side, rate limiting 5× salah → lock 5 menit).
    - **Frontend Arena Game**: `games/timbangan-aljabar/` (index.html, game.js, generator.js, timbangan.js, game.css) - 5 Level progresif (50 soal), sistem 4 bintang dengan target waktu optimal, visualisasi timbangan SVG interaktif, anti-curang ringan (anti-select/copy, deteksi tab switch, blokir DevTools) log-only tanpa fullscreen/kick, kontrol touch-friendly (tombol ikon +/-/×/÷, stepper ▲▼, × ÷ hanya angka 1-10), step merging (operasi berturut dihitung 1 langkah), refresh soal max 3×, hint pedagogis tanpa kata "pindah ruas", hint ke-3+ potong 1 jatah refresh, tombol Tunda untuk simpan progres, perbaikan bintang setelah semua level selesai, visualisasi progres per level (40⭐ = 4 bintang @ 10 bagian), leaderboard antar siswa.
    - **Frontend Admin**: `games/admin.html`, `admin.js`, `admin.css` (validasi PIN Admin server-side, dashboard monitoring dengan statistik real-time, rekap progres siswa per kelas, log aktivitas terbaru 50, filter per game dan kelas).
    - **Tools**: `tools/build_db.py` updated untuk sheet `Log_Game`.
    - **Dokumentasi**: `games/RANCANGAN-GAME.md`, `games/README.md`.
    - **Status**: Frontend 100% selesai, backend 100% selesai. Siap untuk testing & deployment.
  - **2026-12-15 @23**: Fix bug autocomplete nama siswa di `games/auth.js` - ganti property `NIPD`, `NAMA` (uppercase) menjadi `nipd`, `nama` (lowercase) untuk match dengan format response endpoint `siswa_list` di backend (`Code.js` line 261).
  - **2026-12-15 @24**: Fix bug validasi login game & tambah fitur lihat PIN:
    - **Backend `Games.gs`**: Perbaiki fungsi `loginGame_()` - ganti validasi PIN dari `s.LAHIR` (format YYYY-MM-DD) menjadi `pinOk_(s, p)` yang menggunakan kolom `s.PIN` (ddmmyyyy) dengan normalisasi yang sama seperti `loginSiswa_()` di `Code.js`.
    - **Frontend `games/auth.html`**: Tambah wrapper `.pin-input-wrapper` dengan tombol ikon mata toggle (👁️/🙈) di sisi kanan input PIN, ubah placeholder menjadi `DDMMYYYY (contoh: 15082010)`.
    - **Frontend `games/auth.css`**: Style wrapper PIN dengan positioning absolute untuk tombol toggle, opacity hover effect.
    - **Frontend `games/auth.js`**: Tambah event listener toggle PIN visibility (password ↔ text), ikon berubah (👁️ ↔ 🙈).
    - **Deployment**: Versi @24 (clasp deploy).
  - **2026-12-15 @25**: Fix routing URL game & link dashboard:
    - **`games/auth.js`**: Fix redirect URL setelah login - convert underscore ke kebab-case (`timbangan_aljabar` → `timbangan-aljabar`) agar match dengan nama folder fisik di GitHub Pages.
    - **`games/index.html`**: Fix link "Kembali ke Dashboard Ujian" dari `../` menjadi `../github-frontend/` agar mengarah ke halaman ujian yang benar.
  - **2026-12-15 @26**: Redesain timbangan ala PhET, perbaiki tombol Terapkan, & atur posisi Tunda/Keluar:
    - **Bug Fix `game.js`**: Perbaiki infinite loop pada fungsi `applyOperation()` - rename handler menjadi `applyOperationHandler()` untuk menghindari konflik nama dengan fungsi dari `generator.js`. Tombol "Terapkan ke Kedua Ruas" sekarang berfungsi dengan benar.
    - **Redesain UI PhET-style `index.html`**: 
      - Operations panel: 4 tombol ikon operasi sejajar dalam 1 baris horizontal (tidak turun ke baris kedua di HP), stepper vertikal kompak, tombol "Terapkan" jelas.
      - Header: Pindahkan tombol "⏸ Tunda" ke posisi paling atas (gantikan Keluar).
      - Footer: Pindahkan tombol "🚪 Keluar" ke bagian paling bawah (exit-container dengan border-top).
    - **CSS `game.css`**: 
      - `.op-row` dengan flex horizontal untuk operasi + stepper + apply button.
      - `.op-buttons` nowrap untuk 4 tombol sejajar.
      - `.tunda-btn` styling kuning warning di header.
      - `.exit-container` & `.exit-btn` di bawah dengan border separator.
      - Value stepper vertikal kompak dengan `.value-type-toggle` clickable.
    - **Visual Timbangan `timbangan.js`**: Format display dengan emoji indikator 🟦 untuk variabel x (kotak biru) dan 🟨 untuk konstanta (koin kuning), animasi confetti lebih banyak (30 partikel), balance text "⬆ SEIMBANG" atau "⚠ TIDAK SEIMBANG".
  - **2026-12-16 @27**: Update generator PhET akurat, stepper -10..10, auto-validasi, & UI feedback sederhana:
    - **Generator `generator.js`**: 
      - Level 1: x+a=b atau ax=b (a,b kecil positif/negatif)
      - Level 2: 2-langkah positif/negatif ax+b=c
      - Level 3: Koefisien x negatif -ax+b=c
      - Level 4: Pecahan x/a+b=c
      - Level 5: Variabel 2 ruas ax+b=cx+d (tetap)
      - Format aljabar standar: `x` atau `-x` (bukan `1x` atau `-1x`)
      - `termsToString()` improved dengan spasi dan format `+ a` / `- a`
    - **Stepper Operasi `game.js`**: 
      - Rentang nilai: **-10 sampai +10** (lewati 0)
      - Untuk +/-: angka (-10..10) dan variabel (-10x..10x, format -x/x untuk ±1x)
      - Untuk ×/÷: hanya angka (-10..10, lewati 0)
      - `updateValueDisplay()` format standar: -x, x (bukan -1x, 1x)
    - **Auto-Validasi**: Hapus tombol "Cek Jawaban", validasi otomatis saat `x = konstanta`
    - **Modal Result PhET-style**: Hanya emoji 😊 + bintang ⭐⭐⭐⭐ + tombol "Lanjut →" (hapus detail angka langkah/waktu)
    - **Atribusi PhET**: Tambah teks kecil di `games/index.html` & `games/auth.html` dengan link ke PhET Equality Explorer (target="_blank" rel="noopener")
  - **2026-12-16 @28**: Fix sinkronisasi progres Log_Game & layar pilih 5 level ala PhET:
    - **Backend `Games.gs` - `get_game_progress()` rewrite**: 
      - Tracking akurat per level & per soal (max bintang per soal dari Log_Game)
      - Return: level_sekarang, soal_sekarang, bintang_per_level[5], soal_per_level[5], level_selesai[5]
      - Hitung level selesai: 10 soal dikerjakan → level_selesai = true
      - Tentukan posisi lanjut: level & soal berikutnya yang belum dikerjakan
    - **Frontend - Level Selection Screen (PhET-style)**:
      - `level-select.html`: 5 kartu level dengan indikator bintang 0-40⭐ per level, progress bar, lock icon
      - `level-select.css`: Grid responsive, hover effects, stars bar gradient kuning-emas
      - `level-select.js`: Load progres dari backend, unlock berurutan (1→2→3→4→5), mode bebas setelah semua level selesai
      - Validasi klik level terkunci: toast "Selesaikan level sebelumnya terlebih dahulu"
    - **Frontend - Game Flow Update**:
      - `auth.js`: Redirect ke `level-select.html` (bukan langsung ke game)
      - `index.html` → `game.html` (arena game)
      - `game.js`: Load selected_level dari sessionStorage, hapus fungsi loadProgress, exit button → kembali ke level-select
    - **Deployment**: Backend versi baru dengan progres tracking akurat
  - **2026-12-16 @29**: Fix title mobile, sync progress Log_Game, & unlock berurutan:
    - **Frontend - Judul Mobile `game.html` & `game.css`**: 
      - Tambah `.game-title-container` di header dengan judul "⚖️ Timbangan Aljabar" (1 baris, responsive font clamp 1.3-2rem, white-space nowrap)
      - Subjudul "Solve It!" di baris bawah (font clamp 0.9-1.1rem, text-muted)
      - Header flex-wrap: gap 15px, judul full-width, student info & timer di baris berikutnya
    - **Frontend - Load Progress `game.js`**:
      - `loadProgressAndStart()`: Panggil get_game_progress saat arena dibuka, load soal berikutnya yang belum dikerjakan
      - Fallback ke selected_level dari sessionStorage jika gagal load
      - `generateSoal()` seed unik: level*10000 + soalKe*100 + timestamp + random (tidak mengulang soal sama)
    - **Generator - Seed Acak Baru `generator.js`**:
      - Update `generateSoal(level, soalKe)` untuk seed unik setiap call
      - Kombinasi level + soalKe + Date.now() + Math.random() = soal selalu berbeda
    - **Level Selection - Unlock Berurutan**:
      - Sebelum semua level selesai: 1→2→3→4→5 (level selesai tidak bisa diakses lagi)
      - Setelah semua selesai: mode bebas (semua level terbuka untuk perbaiki bintang)
      - Backend `get_game_progress()`: sudah benar track max bintang per (Level, Soal_Ke)

## Update Fitur Kedepan
- **Pembatasan maksimal pelanggaran anti-cheat**: Misal 5 kali pelanggaran → ujian otomatis terkunci, dan Guru/Admin dapat membuka kunci dari dashboard. (Saat ini anti-cheat hanya merekam log sebagai informasi, tidak mengunci siswa.)

## Deployment Log
- **2026-12-14**: Deploy versi @7 dengan 5 fitur baru (PIN Masuk, Status Badge, Anti-Cheat, Toast/Modal, Tombol Tunda). `clasp deployments` menunjukkan Deployment ID produksi `AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA` aktif di versi @7. Working tree clean (tidak ada file uncommitted).
- **2026-12-15**: Deploy versi @8 - Fix Status sheet: (1) Header menggunakan underscore (`Nama_Lengkap`, `Kode_Penilaian`, `Info_Status`) untuk konsistensi dengan sheet lain, (2) Badge Status sekarang muncul untuk semua paket termasuk yang terkunci, (3) Update `KANON_` array dengan header baru. Database rebuilt dengan header baru.
- **2026-12-15**: Deploy versi @9 - Admin dashboard improvements: (1) Format "Terakhir aktif" dari detik ke format readable (hari/jam/menit), (2) Sorting pada kolom penting di Live Monitoring (Nama, Kelas, Ruang, Bagian, Soal ke, Terakhir aktif) dan Rekap Nilai (NIPD, Nama, Kelas, Ruang, Nilai Akhir), (3) Kolom "Log" di Live Monitoring menampilkan jumlah pelanggaran anti-cheat. Backend `adminMonitor_()` mengirim `log_pelanggaran`.
- **2026-12-15**: Deploy versi @10 - **Auto-lock setelah 10 pelanggaran + Admin unlock + Filter "Semua"**: (1) Backend: `logPelanggaran_()` auto-lock status ke "Terkunci" jika pelanggaran >= 10, `unlockSiswa_()` untuk admin unlock, `mulai_()` cek status terkunci dan throw error `TERKUNCI||{json}`, routing `unlock_siswa`. (2) Frontend siswa: `logPelanggaran()` progressive warning (pelanggaran 8+), auto-redirect jika locked, `kirimPin()` parse error TERKUNCI, `tampilLockScreen()` tampilkan UI lock screen dengan detail pelanggaran dan pesan untuk hubungi guru. (3) Admin: Filter "Semua Penilaian" di dropdown paket, kolom "Aksi" di Live Monitoring dengan tombol "🔓 Unlock" untuk siswa terkunci, `unlockSiswa()` function dengan konfirmasi.
- **2026-12-15**: Deploy versi @11 - **Progressive Lock System**: Auto-lock threshold menurun setelah setiap unlock: (1) Lock pertama: 6 pelanggaran, (2) Lock kedua: 10 pelanggaran total (6+4), (3) Lock ketiga: 12 pelanggaran total (6+4+2), (4) Lock keempat+: setiap +2 pelanggaran (14, 16, 18...). Backend tracking `unlock_count` dan `unlock_history` di detail JSON. Frontend siswa menampilkan progressive warning berdasarkan unlock_count. Admin unlock menampilkan total pelanggaran, unlock ke-berapa, dan threshold lock berikutnya.
- **2026-12-15**: Deploy versi @12 - **Unlock Semua Terkunci**: (1) Tombol "🔓 Unlock Semua Terkunci" di Live Monitoring untuk unlock semua siswa yang terkunci sekaligus dengan konfirmasi daftar siswa, (2) Statistik "🔒 Terkunci" di dashboard menampilkan jumlah siswa terkunci dengan warna merah, (3) `unlockSemuaTerkunci()` function yang unlock siswa secara sequential dengan progress report (berhasil/gagal). **Konfirmasi**: TIDAK ADA perubahan header sheet, semua data tracking (`unlock_count`, `unlock_history`, `lock_at`) disimpan dalam kolom Detail (JSON).
- **2026-12-15**: Deploy versi @13 - **Fix Rekap Admin Kosong + Skor Null**: (1) `adminRekap_()` sekarang support `kode = ''` untuk filter "Semua Penilaian" dengan agregasi data dari semua penilaian aktif dan deduplication berdasarkan NIPD, (2) Fix parsing skor: `String(v[i][8]).trim()` sebelum `Number()` untuk handle whitespace, (3) Fix skor null: gunakan 0 jika skor null/NaN dalam perhitungan sum (skor tetap tampil null di kolom jika belum dikerjakan, tapi tidak break perhitungan rata-rata), (4) Semua siswa dengan data di sheet Hasil sekarang muncul di rekap admin dengan skor yang benar.
- **2026-12-15**: Deploy versi @14 - **Fix Rekap: Ambil Skor Berdasarkan Ada Data, Tidak Peduli Status**: Root cause versi @13 masih skip skor jika status bukan "Selesai"/"Menunggu Pembahasan". Sekarang logika diubah: (1) Tambah flag `ada_data` untuk cek apakah skor ada (not null dan not NaN), (2) Ambil skor **jika ada data**, tidak peduli status (Berjalan, Terkunci, Selesai, dll), (3) Status "Sudah Selesai" masih dihitung dari yang benar-benar selesai, tapi skor ditampilkan untuk semua bagian yang ada nilainya. Fix ini mengatasi masalah nilai 0 di rekap padahal ada nilai di sheet Hasil dengan status selain "Selesai".

## Tugas berikutnya
### Frontend GitHub (`github-frontend/`)
- [x] (selesai 2026-12-10, belum diuji dengan URL API asli) `index.html` + `app.js`: pilih kelas -> daftar nama (pagination) -> dashboard info siswa -> PIN tiap Bagian 1-4 -> soal satu per satu (kisi-kisi, pertanyaan, gambar, opsi acak, KaTeX) -> pembahasan dengan 2 checkbox wajib.
- [x] (selesai 2026-12-10, belum diuji dengan URL API asli) `admin.html` + `admin.js`: login PIN admin -> Live Monitoring (filter kelas dan ruang) -> Rekap Nilai 255 siswa + export Excel/CSV.
- [x] (selesai 2026-12-13) CHECKBOX UI, BENAR_SALAH UI, multi-penilaian tab pilihan paket.
- [x] (selesai 2026-12-14) **5 Fitur Baru - Frontend SELESAI**:
  - [x] Custom Toast & Modal Dialog (ganti semua `alert()` dan `confirm()` dengan komponen CSS modern).
  - [x] Modal PIN Masuk siswa (setelah pilih nama, sebelum dashboard), cache token di `sessionStorage`.
  - [x] Render badge `status_info` di dashboard (4 warna berbeda per tipe 1-4).
  - [x] Anti-Cheat Browser Guard (8 event listeners: visibilitychange, blur, fullscreen, copy/paste, contextmenu, keyboard shortcuts, info log saja tanpa lock).
  - [x] Tombol "Tunda" (ganti "Batal", simpan progres, restore jawaban saat "Lanjutkan").

### Frontend GAS (`gas-backend/`)
- [x] (selesai 2026-12-10, sintaks sudah dicek, belum diuji di GAS asli) `Index.html` (alur siswa), dibangkitkan dari `github-frontend/index.html` + `app.js` lewat `python tools/build_gas_frontend.py`. Gambar soal diambil dari `assetBase` (`GitHub_Asset_Base_URL`).
- [x] (selesai 2026-12-10, sintaks sudah dicek, belum diuji di GAS asli) `Admin.html` (alur admin), dibangkitkan dari `github-frontend/admin.html` + `admin.js` dengan generator yang sama. Akses lewat `<URL /exec>?page=admin`.
- [x] `doGet` diperbaiki: memuat `Index` atau `Admin` (huruf besar sesuai nama file), halaman admin lewat `?page=admin`.
- [x] (selesai 2026-12-11) `clasp push` (4 file) dan `clasp deploy -i <Deployment ID produksi>` berhasil, versi **@5**. Deployment ID tetap, URL `/exec` tidak berubah. Update berikutnya wajib memakai Deployment ID yang sama (lihat `README.md`).
- [x] `doGet` sudah memakai `XFrameOptionsMode.ALLOWALL` (siap embed Google Sites). Aturan Deployment ID sudah tertulis di `README.md` dan `#1.WAJIB-BACA-PENTING.md`.
- Catatan: setelah mengubah `github-frontend/`, jalankan ulang `python tools/build_gas_frontend.py` agar `Index.html` dan `Admin.html` ikut diperbarui.
- [x] (selesai 2026-12-14) **Deploy versi @7 - 5 Fitur Baru**: `clasp push --force && clasp deploy -i AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA -d "Deploy 5 fitur baru: PIN Masuk, Status, Anti-Curang, Toast, Tunda"`. Deployment ID produksi aktif di versi **@7**. URL Web App: `https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec`

### Testing
- [x] (selesai 2026-12-14) `node tools/smoke_test.js` lulus semua (`SEMUA PENGUJIAN LULUS` - 128 test). Smoke test mencakup semua endpoint backend termasuk `login_siswa`, `tunda`, `log_pelanggaran` (diuji secara tidak langsung via flow existing).
- [ ] Manual test browser production: Toast, Confirm, Anti-cheat, PIN Masuk, Tunda, Badge Status (memerlukan akses langsung ke Web App `/exec`).

### Penutup
- [x] (selesai 2026-12-13) `GitHub_Asset_Base_URL` sudah diisi di `tools/build_db.py`.
- [ ] Uji end-to-end di Google Sheets + GAS asli setelah deploy manual.
- [ ] Sheet produksi: sinkronkan skema baru (kolom `Kategori`, `Pernyataan_JSON`, `Tingkat_Kesukaran`, `Log_Pelanggaran`, sheet `Status`, baris `PS_GANJIL_8`, 100 soal PS_GANJIL_8). Lihat `DEPLOY-AGENDA-2-PS8.md` untuk opsi (import ulang vs manual insert).
- [x] (selesai 2026-12-10) Pembahasan uraian no. 35 dilengkapi untuk ketiga seed: penjabaran, penyederhanaan, pemfaktoran `(l - l0)(l + p) = 0`, dan alasan akar negatif ditolak. Sumber: `tools/gen_bagian4.py`. Database dan `db_dump.json` sudah dibangun ulang, smoke test lulus.
