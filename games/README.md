# Portal Game Matematika Interaktif

**SMPN 2 Karawang Barat - Latihan Mandiri**

Portal game matematika sebagai extension dari sistem Penilaian MTK Online, dengan fokus latihan mandiri yang menyenangkan dan **tidak mempengaruhi nilai ujian**.

---

## 🎮 Game Tersedia

### 1. Timbangan Aljabar: Solve It!
Terinspirasi dari PhET Equality Explorer - pemahaman konsep persamaan linear melalui visualisasi timbangan seimbang.

**Fitur:**
- 5 Level progresif (50 soal total)
- Sistem 4 bintang dengan target waktu optimal
- Visualisasi timbangan SVG interaktif
- Anti-curang ringan (log-only, tidak mengganggu pengalaman belajar)
- Kontrol touch-friendly untuk HP/tablet
- Step merging (operasi berturut dihitung 1 langkah)
- Hint pedagogis tanpa kata "pindah ruas"
- Tombol Tunda untuk simpan progres
- Leaderboard antar siswa

---

## 🚀 Akses

**Game Hub:** https://smpn2karawangbarat.github.io/mtk/games/  
**Admin Monitoring:** https://smpn2karawangbarat.github.io/mtk/games/admin.html

**Backend API:** https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec

---

## 📋 Cara Main

1. Buka Game Hub
2. Pilih tema warna & aktifkan suara (opsional)
3. Klik game "Timbangan Aljabar"
4. Login dengan Kelas, Nama, dan PIN (tanggal lahir ddmmyyyy)
5. Selesaikan 10 soal per level untuk unlock level berikutnya
6. Kumpulkan bintang sebanyak-banyaknya!

---

## 🎯 Sistem Penilaian

### Level & Soal
- **Level 1:** Persamaan 1-langkah (x+a=b, ax=b) - 10 soal
- **Level 2:** Bilangan negatif - 10 soal
- **Level 3:** Persamaan 2-langkah (ax+b=c) - 10 soal
- **Level 4:** Pecahan (x/a+b=c) - 10 soal
- **Level 5:** Variabel 2 ruas (ax+b=cx+d) - 10 soal

### Sistem Bintang (Maks 4 ⭐)
- **⭐⭐⭐⭐** = Langkah optimal + Waktu ≤ target
- **⭐⭐⭐** = Langkah optimal atau hampir optimal
- **⭐⭐** = Langkah cukup efisien
- **⭐** = Selesai dalam batas maksimal
- **0 Bintang** = Melebihi batas atau kehabisan refresh

### Target Waktu Optimal
- Level 1: 30 detik
- Level 2: 40 detik
- Level 3: 50 detik
- Level 4: 60 detik
- Level 5: 70 detik

---

## 🛡️ Anti-Curang (Ringan)

Sistem anti-curang dirancang **tidak mengganggu pengalaman belajar**:

1. **Anti-Select & Anti-Copy:** Teks tidak bisa diseleksi/disalin
2. **Deteksi Pindah Tab:** Dicatat ke log, tampil toast peringatan
3. **Blokir DevTools Shortcuts:** F12, Ctrl+Shift+I, Ctrl+U diblokir

**Tidak ada:**
- ❌ Fullscreen paksa
- ❌ Kick siswa keluar
- ❌ Penalti bintang otomatis

Semua pelanggaran hanya **dicatat ke kolom `Log_Pelanggaran`** untuk monitoring guru.

---

## 👨‍🏫 Monitoring Guru

**URL:** https://smpn2karawangbarat.github.io/mtk/games/admin.html

**Fitur:**
- Login dengan PIN Admin (dari sheet Info)
- Statistik real-time (siswa aktif, soal selesai, rata-rata bintang, pelanggaran)
- Rekap progres siswa per kelas (level tertinggi, total bintang, pelanggaran)
- Log aktivitas terbaru (50 terakhir)
- Filter per game dan per kelas

---

## 🗂️ Struktur Data

### Sheet `Log_Game` (18 kolom)
```
Timestamp | Game_Session_ID | NIPD | Nama_Lengkap | Kelas | Nama_Game | 
Level | Soal_Ke | Soal | Jawaban_Benar | Jawaban_Siswa | 
Jumlah_Langkah | Langkah_Optimal | Durasi_Detik | Hint_Dipakai | 
Status | Bintang | Log_Pelanggaran
```

**Tidak masuk sheet `Hasil`** (terpisah dari sistem penilaian formal)

---

## 🔧 Teknologi

**Frontend:**
- HTML5 + Vanilla JavaScript (no framework)
- CSS3 dengan custom properties (tema dinamis)
- SVG untuk visualisasi timbangan
- Web Audio API untuk efek suara

**Backend:**
- Google Apps Script (5 endpoint ringan)
- Google Sheets sebagai database

**Deployment:**
- Frontend: GitHub Pages
- Backend: Google Apps Script Web App (Deployment ID tetap)

---

## 📝 Endpoint API

### 1. `login_game`
Autentikasi siswa dengan PIN (ddmmyyyy)

**Request:**
```json
{
  "action": "login_game",
  "nipd": "262781446",
  "pin": "12345678",
  "game_id": "timbangan_aljabar"
}
```

### 2. `log_game_activity`
Rekam aktivitas soal (otomatis)

### 3. `get_game_progress`
Ambil progres siswa (level, bintang per level)

### 4. `get_game_leaderboard`
Ambil top 10 leaderboard (filter kelas opsional)

### 5. `admin_game_monitoring`
Dashboard admin (validasi PIN Admin server-side)

---

## 📚 Pedagogis

### Prinsip Desain
1. **Visualisasi Konkret:** Persamaan = timbangan seimbang
2. **Operasi Universal:** Apa yang dilakukan di kiri harus di kanan
3. **Trial & Error Aman:** Bisa undo, tidak ada penalti nilai
4. **Feedback Instant:** Timbangan tetap seimbang atau miring

### Hint Pedagogis
- **TIDAK menggunakan** istilah "pindah ruas" atau "pindahkan ruas"
- Menggunakan konsep **kesetaraan**: "Hilangkan suku..." dengan menambah/mengurangi kedua ruas
- Hint ke-3+ memotong 1 jatah refresh sebagai penalti ringan

---

## 🎨 Tema Warna

**Default: Pink/Merah Muda (PhET Style)**
- Selaras dengan warna PhET Equality Explorer
- Opsional: Biru, Hijau, Ungu

Tema disimpan di `localStorage`, persisten antar sesi.

---

## 🔐 Keamanan

- **PIN siswa:** Validasi 100% server-side, tidak pernah dikirim ke client
- **PIN Admin:** Validasi server-side untuk akses monitoring
- **Session token:** Disimpan di `sessionStorage` (expire saat tab tutup)
- **Rate limiting:** 5× salah PIN → lock 5 menit

---

## 📦 File Structure

```
games/
├── index.html              # Game Hub
├── hub.js                  # Logic hub
├── hub.css                 # Style hub
├── auth.html               # Login screen
├── auth.js                 # Logic login
├── auth.css                # Style login
├── admin.html              # Dashboard admin
├── admin.js                # Logic admin
├── admin.css               # Style admin
├── timbangan-aljabar/      # Game 1
│   ├── index.html          # Arena game
│   ├── game.js             # Logic game utama
│   ├── generator.js        # Generator soal
│   ├── timbangan.js        # Visualisasi SVG
│   └── game.css            # Style game
├── RANCANGAN-GAME.md       # Dokumentasi rancangan
└── README.md               # Dokumentasi ini
```

---

## 🚀 Development

### Build Database
```bash
cd tools
python build_db.py
```

### Deploy Backend
```bash
clasp push
clasp deploy -i AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA -d "Portal Game: Implementasi lengkap"
```

### Deploy Frontend
Push ke `main` branch, otomatis deploy ke GitHub Pages.

---

## 📄 License

© 2026 SMPN 2 Karawang Barat - Internal Educational Use

---

**Dibuat:** 2026-12-15  
**Versi:** 1.0.0  
**Kontak:** Wendi Rosandi (Guru Matematika)
