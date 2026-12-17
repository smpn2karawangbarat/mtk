# PROGRES - Portal Game (`games/`)

Terakhir diperbarui: 2026-12-17

## Status Game 1: Timbangan Aljabar (Solve It!) ✅ SELESAI

### Fitur Lengkap
- Game Hub (`index.html`) dengan pilihan tema warna dan suara
- Login siswa (`auth.html`): pilih kelas dan nama, PIN divalidasi di server
- Pemilihan level (`level-select`): 5 level, level terbuka bertahap, sistem 4 bintang (200 ⭐ total)
- Arena game: timbangan SVG, operasi + - × ÷ dengan stepper, riwayat langkah, undo
- Generator soal 5 level (1 langkah, bilangan negatif, 2 langkah, pecahan, variabel di dua ruas)
- Hint pedagogis; hint ke-3+ memotong jatah refresh; Refresh maksimal 3× per soal
- Tombol Tunda: simpan progres dan lanjutkan nanti
- Modal selesai level: total bintang, lanjut ke level berikutnya, Mode Bebas Pilih Level setelah tamat
- Anti-curang ringan (log only): deteksi pindah tab, blokir klik kanan, salin, shortcut DevTools
- Leaderboard antar siswa
- **Mode Duel**: Split-view responsif (HP Portrait atas-bawah, Tablet/IFP kiri-kanan), multi-touch, 2 mode (Waktu/Soal), local-first batch logging
- Dashboard admin untuk guru (`admin.html`) dengan filter & sort lengkap
- Backend: `gas-backend/Games.gs`, log ke sheet `Log_Game` (20 kolom termasuk `NIPD_Lawan` & `Winner`)

## Status Game 2: Konstanta Kaprekar 6174 ✅ SELESAI

### Fitur Lengkap
- **Mode Single/Adventure**: 5 level progresif
  - Level 1: 4-digit (1-3 langkah menuju 6174)
  - Level 2: 4-digit (4-5 langkah)
  - Level 3: 4-digit (6-7 langkah)
  - Level 4: 3-digit (menuju 495)
  - Level 5: Campuran 3-digit & 4-digit
- **UI Game**: Input descending, ascending, hasil; Auto-urutkan; Validasi langkah
- **Sistem 4 Bintang**: Target langkah + waktu, Hint, Refresh (3×), Tunda
- **Mode Duel**: Split-view, multi-touch, 2 mode (Waktu/Soal), batch logging
- **Leaderboard**: Filter kelas, ranking 🥇🥈🥉
- Generator soal deterministik dengan seed
- Backend logging: `Game_ID: 'kaprekar'` dan `'kaprekar_duel'`

## Status Game 3: Happy Numbers 😊 ✅ SELESAI

### Fitur Lengkap
- **Mode Single/Adventure**: 5 level progresif
  - Level 1: Identifikasi cepat 1-20 (Happy/Sad)
  - Level 2: Hitung manual 1 digit
  - Level 3: Hitung manual 2 digit
  - Level 4: Challenge 3 digit
  - Level 5: Mixed speed (campuran identifikasi & hitung)
- **UI Game**: 
  - Mode Identifikasi: Tombol 😊 Happy / 😢 Sad
  - Mode Hitung: Input kuadrat digit per langkah, deteksi siklus
- **Sistem 4 Bintang**: Target waktu + langkah optimal, Hint, Refresh (3×), Tunda
- **Mode Duel**: Split-view, multi-touch, 2 mode (Waktu/Soal), batch logging
- **Leaderboard**: Filter kelas, ranking
- Generator soal dengan list Happy Numbers (1-100)
- Backend logging: `Game_ID: 'happy_numbers'` dan `'happy_numbers_duel'`

## Integrasi & Update

### Game Hub (`games/index.html`) ✅
- ✅ Kartu Game 1: Timbangan Aljabar (Mode Single + Duel)
- ✅ Kartu Game 2: Konstanta Kaprekar (Mode Single + Duel)
- ✅ Kartu Game 3: Happy Numbers (Mode Single + Duel)
- ⏳ Slot Game 4: Coming Soon

### Routing & Auth (`auth.js`, `hub.js`) ✅
- ✅ Support routing `kaprekar` → `games/kaprekar/`
- ✅ Support routing `happy_numbers` → `games/happy-numbers/`
- ✅ Duel setup routing untuk ketiga game

### Backend (Perlu Update di `gas-backend/Games.gs`)
- ⚠️ Tambahkan support `game_id: 'kaprekar'` dan `'happy_numbers'`
- ⚠️ Pastikan kolom `NIPD_Lawan` (S) dan `Winner` (T) sudah ada di sheet `Log_Game`
- ⚠️ Endpoint `get_game_progress` mendukung ketiga game
- ⚠️ Endpoint `get_leaderboard` mendukung filter per game

## Testing & Deployment

### Perlu Diuji
- ✅ Game Kaprekar Mode Single (5 level)
- ✅ Game Kaprekar Mode Duel
- ✅ Game Happy Numbers Mode Single (5 level)
- ✅ Game Happy Numbers Mode Duel
- ⏳ End-to-end flow semua game di perangkat mobile (HP Portrait)
- ⏳ Mode Duel di Tablet/IFP (landscape split kiri-kanan)
- ⏳ Batch logging ke GAS setelah duel selesai
- ⏳ Leaderboard & Admin dashboard untuk ketiga game

### Deployment
- ⏳ Deploy `gas-backend/Games.gs` ke GAS
- ⏳ Update Deployment ID yang sama (jangan buat deployment baru)
- ⏳ Test endpoint `login_game`, `log_game_activity`, `get_game_progress`, `get_leaderboard`
- ⏳ Soft launch ke 1-2 kelas untuk feedback

## Rencana Game 4 & Selanjutnya

Status: Belum dimulai (slot "Coming Soon" di Game Hub)

Kandidat topik:
- Pertidaksamaan linear
- Sistem persamaan linear dua variabel
- Operasi pecahan interaktif
- Teorema Pythagoras visual

Prinsip tetap: frontend statis GitHub Pages, logika di klien, backend ringan, tanpa istilah "pindah ruas".
