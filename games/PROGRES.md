# PROGRES - Portal Game (`games/`)

Terakhir diperbarui: 2026-12-17

## Status Game 1: Timbangan Aljabar (Solve It!)

### Selesai
- Game Hub (`index.html`) dengan pilihan tema warna dan suara
- Login siswa (`auth.html`): pilih kelas dan nama, PIN divalidasi di server, ada pembatasan percobaan salah
- Pemilihan level (`level-select`): 5 level, level terbuka bertahap
- Arena game: timbangan SVG, operasi + - × ÷ dengan stepper, riwayat langkah, undo
- Generator soal 5 level (1 langkah, bilangan negatif, 2 langkah, pecahan, variabel di dua ruas)
- Soal unik per perangkat (riwayat soal disimpan di localStorage)
- Penggabungan langkah berurutan (operasi yang sama dihitung 1 langkah)
- Hint pedagogis; hint ke-3 dan seterusnya memotong jatah refresh
- Refresh soal maksimal 3 kali per soal
- Sistem 4 bintang berdasarkan jumlah langkah dan target waktu
- Tombol Tunda: simpan progres dan lanjutkan nanti
- Modal selesai level setelah Soal ke-10: total bintang (maks 40), tombol "Lanjut ke Level [X+1] →" dan "Kembali ke Menu Level"; di Level 5 hanya tombol menu plus pesan Mode Bebas Pilih Level
- Perbaikan bintang setelah semua level tamat (mode ulang)
- Anti-curang ringan (log only): deteksi pindah tab, blokir klik kanan, salin, dan shortcut DevTools
- Leaderboard antar siswa
- Dashboard admin untuk guru (`admin.html`) dengan validasi PIN admin di server
- Backend: `gas-backend/Games.gs`, log ke sheet `Log_Game`

### WIP: Mode Duel (Phase 1 - SELESAI ✅)
- **Backend**: Tambah kolom `NIPD_Lawan` (S) dan `Winner` (T) di Log_Game ✅
- **Duel Setup**: Layar setup dengan pilihan mode (Waktu/Soal), login 2 pemain, validasi PIN ✅
- **Arena Duel**: Split-view responsif, multi-touch, generator soal progresif (Lv.1→5), local-first batch logging ✅
- **Game Hub**: Tombol Mode Duel (1 Layar / IFP) dan badge Mode Multiplayer Race ✅
- **Admin Filter**: Filter Kelas, Level, Nama/NIPD, Mode, Winner + Sort semua kolom ✅

### Perlu Dicek / Belum Dilakukan
- **Uji Mode Duel end-to-end**: Arena duel di HP Portrait (atas-bawah) dan Tablet/IFP (kiri-kanan), batch logging, tampilan admin
- Uji manual modal selesai level di HP (Level 1-4 dan Level 5)
- Uji end-to-end endpoint GAS setelah deploy
- Soft launch ke 1-2 kelas lalu kumpulkan masukan

## Rencana Game 2

Status: belum dimulai (kartu "Coming Soon" di Game Hub).

Langkah awal yang diusulkan:
1. Tentukan topik (kandidat: pertidaksamaan linear, atau sistem persamaan linear dua variabel)
2. Buat folder baru `games/<nama-game>/` dengan pola yang sama dengan Game 1: `level-select`, `game`, `generator`, `visual`
3. Pakai ulang login, sesi, dan endpoint log yang sudah ada; tambahkan `game_id` baru
4. Aktifkan kartu di `hub.js` dan `index.html`
5. Perbarui dokumen ini dan `README.md` setelah selesai

Prinsip yang tetap dipakai: frontend statis GitHub Pages, logika di klien, backend ringan, tanpa istilah "pindah ruas".
