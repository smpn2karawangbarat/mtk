# RANCANGAN PORTAL GAME MATEMATIKA INTERAKTIF

**Proyek:** Penilaian MTK Online - Extension Game Latihan  
**Lokasi:** `D:\GitHub\mtk\games/`  
**Target:** Siswa Kelas 8 SMPN 2 Karawang Barat  
**Mode Deployment:** GitHub Pages (Frontend) + GAS Ringan (Backend Log)  
**Status:** 🚧 RANCANGAN - Belum Implementasi

---

## 📋 OVERVIEW

Portal game matematika interaktif sebagai extension dari sistem Penilaian MTK Online, dengan fokus pada **latihan mandiri** yang menyenangkan dan **tidak mempengaruhi nilai ujian**. Game pertama terinspirasi dari menu "Solve It!" pada [PhET Equality Explorer](https://phet.colorado.edu/sims/html/equality-explorer/latest/equality-explorer_all.html).

### Prinsip Desain
- ✅ **100% Client-Side Game Logic** (tidak membebani GAS quota)
- ✅ **Ringan & Responsif** (HTML5 + Vanilla JS + SVG, tanpa framework berat)
- ✅ **GAS Hanya untuk Login & Log** (autentikasi + pencatatan aktivitas)
- ✅ **Tidak Masuk Sheet `Hasil`** (terpisah dari sistem penilaian formal)
- ✅ **Progressive Complexity** (5 level bertahap dari mudah ke sulit)

---

## 🗂️ ARSITEKTUR FOLDER

```
D:\GitHub\mtk\
├── games/                          # Portal Game (GitHub Pages)
│   ├── index.html                  # Game Hub - Pilihan game
│   ├── hub.js                      # Logic game hub
│   ├── hub.css                     # Style game hub
│   ├── auth.html                   # Layar login (kelas, nama, PIN)
│   ├── auth.js                     # Logic autentikasi siswa
│   ├── auth.css                    # Style layar login
│   ├── timbangan-aljabar/          # Game 1: Timbangan Aljabar
│   │   ├── index.html              # Arena game timbangan
│   │   ├── game.js                 # Logic game utama
│   │   ├── generator.js            # Generator soal aljabar acak
│   │   ├── timbangan.js            # Visualisasi timbangan SVG
│   │   ├── game.css                # Style arena game
│   │   └── assets/                 # Aset visual (opsional)
│   │       ├── coin.svg            # Icon koin untuk variabel
│   │       └── celebrate.svg       # Animasi perayaan
│   ├── RANCANGAN-GAME.md           # Dokumen rancangan ini
│   └── README.md                   # Dokumentasi game portal
│
├── gas-backend/                    # Backend GAS (Existing)
│   └── Code.js                     # Tambah endpoint game ringan
│
└── AGENTS.md                       # Aturan proyek (READ FIRST)
```

### Deployment Strategy
- **Frontend Game:** Host di GitHub Pages `https://smpn2karawangbarat.github.io/mtk/games/`
- **Backend GAS:** Endpoint baru di `Code.js` (existing deployment ID)
- **Data Siswa:** Pakai sheet `Siswa` yang sudah ada
- **Log Game:** Sheet baru `Log_Game` di Spreadsheet yang sama

---

## 🎮 ALUR PENGGUNA (USER FLOW)

### Layar 1: Game Hub (`games/index.html`)

**Tampilan:**
```
╔══════════════════════════════════════════════════════╗
║  🎲 Portal Game Matematika Interaktif               ║
║  SMPN 2 Karawang Barat                              ║
╠══════════════════════════════════════════════════════╣
║                                                      ║
║  ┌────────────────┐  ┌────────────────┐            ║
║  │  🎯 TIMBANGAN  │  │   🔒 COMING    │            ║
║  │   ALJABAR      │  │     SOON       │            ║
║  │                │  │                │            ║
║  │ Solve It!      │  │  Game 2        │            ║
║  │ 5 Level        │  │                │            ║
║  │ ⭐⭐⭐⭐⭐      │  │                │            ║
║  └────────────────┘  └────────────────┘            ║
║                                                      ║
║  ┌────────────────┐  ┌────────────────┐            ║
║  │   🔒 COMING    │  │   🔒 COMING    │            ║
║  │     SOON       │  │     SOON       │            ║
║  │                │  │                │            ║
║  │  Game 3        │  │  Game 4        │            ║
║  └────────────────┘  └────────────────┘            ║
║                                                      ║
║  [🏠 Kembali ke Dashboard Ujian]                    ║
╚══════════════════════════════════════════════════════╝
```

**Fitur:**
- Grid kartu game (responsive: 2 kolom mobile, 4 kolom desktop)
- Kartu aktif: Hover effect, klik → redirect ke auth
- Kartu coming soon: Grayscale, disabled
- Link kembali ke sistem ujian utama

---

### Layar 2: Login Siswa (`games/auth.html`)

**Flow:**
1. **Select Kelas** → Dropdown (8.A, 8.B, 8.C, 8.D, 8.E, 8.F)
2. **Select Nama** → Dropdown diisi dari API `siswa_list` (filter by kelas)
3. **Input PIN** → Input 8 digit (ddmmyyyy)
4. **Submit** → POST ke endpoint `login_game` di GAS

**Tampilan:**
```
╔══════════════════════════════════════════════════════╗
║  🎯 Timbangan Aljabar: Solve It!                    ║
╠══════════════════════════════════════════════════════╣
║                                                      ║
║  Sebelum mulai, identifikasi dirimu dulu:          ║
║                                                      ║
║  Kelas:  [8.A ▼]                                    ║
║                                                      ║
║  Nama:   [Pilih nama kamu ▼]                        ║
║          (255 siswa)                                 ║
║                                                      ║
║  PIN:    [••••••••]                                 ║
║          (Tanggal lahir ddmmyyyy)                   ║
║                                                      ║
║  ⚠️  Salah PIN 5× → Terkunci 5 menit               ║
║                                                      ║
║  [◀ Kembali]  [Masuk & Mulai Main →]               ║
║                                                      ║
╚══════════════════════════════════════════════════════╝
```

**API Call:**
```javascript
POST https://script.google.com/.../exec
{
  "action": "login_game",
  "nipd": "262781446",
  "pin": "12345678",
  "game_id": "timbangan_aljabar"
}

Response:
{
  "ok": true,
  "token": "uuid-session-token",
  "siswa": {
    "nipd": "262781446",
    "nama": "SYAKIRAH SALSABILA",
    "kelas": "8.F"
  },
  "game_session_id": "game-uuid"
}
```

**Security:**
- Token session disimpan di `sessionStorage` (expire saat tab ditutup)
- PIN tidak disimpan di client
- Rate limiting: 5 percobaan salah → lock 5 menit (sama seperti ujian)

---

### Layar 3: Arena Game (`games/timbangan-aljabar/index.html`)

**Layout:**
```
╔══════════════════════════════════════════════════════════════╗
║  👤 SYAKIRAH SALSABILA (8.F)         [⏱️ 02:34]  [🏠 Keluar] ║
╠══════════════════════════════════════════════════════════════╣
║  Level 2 | Soal 3/10                           ⭐⭐⭐☆☆      ║
╠══════════════════════════════════════════════════════════════╣
║                                                              ║
║  Temukan nilai x:                                           ║
║                                                              ║
║          KIRI          |=|          KANAN                   ║
║                        | |                                  ║
║      ┌─────────┐       | |       ┌─────────┐               ║
║      │ 2x + 5  │───────●─●───────│   13    │               ║
║      └─────────┘       | |       └─────────┘               ║
║                        ║ ║                                  ║
║                        ▼ ▼                                  ║
║                      SEIMBANG                               ║
║                                                              ║
╠══════════════════════════════════════════════════════════════╣
║  Operasi:  [+ ▼]  [Angka: 5]  [Terapkan ke Kedua Ruas]    ║
╠══════════════════════════════════════════════════════════════╣
║  Riwayat Langkah:                                           ║
║  1. Mulai:    2x + 5 = 13                                   ║
║  2. Kurang 5: 2x + 5 - 5 = 13 - 5  →  2x = 8               ║
║  3. ...                                                      ║
║                                                              ║
║  [↶ Undo]  [💡 Hint]  [✓ Cek Jawaban]                      ║
╚══════════════════════════════════════════════════════════════╝
```

**Komponen UI:**
1. **Header Bar:**
   - Nama siswa & kelas
   - Timer (stopwatch)
   - Tombol keluar (konfirmasi)

2. **Progress Bar:**
   - Level saat ini (1-5)
   - Nomor soal (1-10 per level)
   - Rating bintang (3 bintang jika ≤ langkah optimal +1)

3. **Visualisasi Timbangan (SVG):**
   - Lengan kiri & kanan (pivot tengah)
   - Kotak ruas kiri (misal: `2x + 5`)
   - Kotak ruas kanan (misal: `13`)
   - Animasi keseimbangan (tilt jika tidak sama)
   - Icon variabel `x` (coin emas dengan huruf X)

4. **Panel Operasi:**
   - Dropdown pilih operasi: `+`, `-`, `×`, `÷`
   - Input angka/suku yang diterapkan
   - Tombol "Terapkan ke Kedua Ruas"

5. **Riwayat Langkah:**
   - Daftar scroll langkah yang sudah dilakukan
   - Tampil persamaan setelah operasi
   - Tombol Undo (kembali 1 langkah)

6. **Control Buttons:**
   - **Undo:** Batalkan langkah terakhir
   - **Hint:** Saran langkah berikutnya (max 2× per soal)
   - **Cek Jawaban:** Validasi apakah `x = konstanta` sudah benar

---

## 🎯 GAME 1: TIMBANGAN ALJABAR (SOLVE IT!)

### Konsep Pembelajaran
- **Visualisasi Konkret:** Persamaan aljabar = timbangan seimbang
- **Operasi Universal:** Apa yang dilakukan di kiri harus di kanan
- **Trial & Error Aman:** Bisa undo, tidak ada penalti nilai
- **Feedback Instant:** Timbangan tetap seimbang atau miring

### 5 Level Tantangan

| Level | Tipe Soal | Contoh | Langkah Optimal | Jumlah Soal |
|-------|-----------|--------|-----------------|-------------|
| **1** | 1-langkah sederhana | `x + 3 = 7`<br>`5x = 15` | 1 | 10 |
| **2** | Bilangan negatif | `x - 8 = -3`<br>`-2x = 10` | 1-2 | 10 |
| **3** | 2-langkah | `2x + 5 = 13`<br>`3x - 4 = 11` | 2 | 10 |
| **4** | Pecahan | `x/4 + 2 = 5`<br>`(x-3)/2 = 4` | 2-3 | 10 |
| **5** | Variabel 2 ruas | `2x + 3 = x + 7`<br>`5x - 2 = 3x + 10` | 2-3 | 10 |

**Total:** 50 soal (10 soal × 5 level)

### Algoritma Generator Soal Acak (`generator.js`)

**Level 1: 1-Langkah**
```javascript
// Tipe A: x + a = b
x = random(1, 20)
a = random(-10, 10)
b = x + a
soal = `x + ${a} = ${b}`

// Tipe B: ax = b
x = random(1, 10)
a = random(2, 10)
b = a * x
soal = `${a}x = ${b}`
```

**Level 2: Bilangan Negatif**
```javascript
// Tipe A: x - a = b (b bisa negatif)
x = random(1, 15)
a = random(10, 20)
b = x - a  // b bisa negatif
soal = `x - ${a} = ${b}`

// Tipe B: -ax = b
x = random(1, 10)
a = random(-5, -1)
b = a * x
soal = `${a}x = ${b}`
```

**Level 3: 2-Langkah**
```javascript
// ax + b = c
x = random(1, 10)
a = random(2, 5)
b = random(-10, 10)
c = a * x + b
soal = `${a}x + ${b} = ${c}`
```

**Level 4: Pecahan**
```javascript
// x/a + b = c
x = random(2, 20) // kelipatan a
a = random(2, 5)
x = x * a  // pastikan x habis dibagi a
b = random(1, 5)
c = x/a + b
soal = `x/${a} + ${b} = ${c}`
```

**Level 5: Variabel 2 Ruas**
```javascript
// ax + b = cx + d
x = random(1, 10)
a = random(2, 5)
c = random(1, a-1)  // a > c
b = random(-5, 5)
d = a*x + b - c*x
soal = `${a}x + ${b} = ${c}x + ${d}`
```

### Mekanisme Operasi

**Input Operasi:**
```javascript
{
  operator: '+' | '-' | '×' | '÷',
  value: number | 'x',
  applyTo: 'both'  // Selalu kedua ruas
}
```

**Validasi:**
- Pembagian 0 tidak diizinkan
- Pembagian harus menghasilkan bilangan bulat
- Operasi harus simpel (tidak melibatkan aljabar kompleks di input)

**Update State:**
```javascript
// Contoh: 2x + 5 = 13, operasi: - 5
kiri_baru = (2x + 5) - 5 = 2x
kanan_baru = 13 - 5 = 8
```

**Kondisi Menang:**
```javascript
// Ruas kiri = "x" atau "1x"
// Ruas kanan = konstanta
if (ruas_kiri === 'x' && typeof ruas_kanan === 'number') {
  selesai = true
  jawabanSiswa = ruas_kanan
  jawabanBenar = nilai_x_sebenarnya
  if (jawabanSiswa === jawabanBenar) {
    status = 'BENAR'
    bintang = hitungBintang(jumlahLangkah, langkahOptimal)
  }
}
```

### Sistem Rating Bintang

| Kondisi | Bintang |
|---------|---------|
| Langkah ≤ Optimal | ⭐⭐⭐ |
| Langkah = Optimal + 1 atau +2 | ⭐⭐ |
| Langkah > Optimal + 2 | ⭐ |

### Fitur Hint (Bantuan)

**Max 2 Hint per Soal**

```javascript
function getHint(currentState, targetX) {
  if (ruas_kiri.includes('+')) {
    return "Coba kurangi konstanta dari kedua ruas."
  }
  if (ruas_kiri.includes('*') && koefisien > 1) {
    return "Bagi kedua ruas dengan koefisien x."
  }
  if (ruas_kanan.includes('x')) {
    return "Pindahkan semua suku x ke ruas kiri."
  }
  // ... logic hint dinamis
}
```

---

## 🔧 BACKEND GAS (RINGAN)

### Endpoint Baru di `gas-backend/Code.js`

#### 1. `login_game` (Autentikasi Siswa)

**Request:**
```javascript
{
  "action": "login_game",
  "nipd": "262781446",
  "pin": "12345678",
  "game_id": "timbangan_aljabar"
}
```

**Response Success:**
```javascript
{
  "ok": true,
  "token": "uuid-session-token",
  "siswa": {
    "nipd": "262781446",
    "nama": "SYAKIRAH SALSABILA",
    "kelas": "8.F"
  },
  "game_session_id": "game-uuid"
}
```

**Logic:**
- Pakai fungsi `siswa_()` yang sudah ada
- Validasi PIN dengan `loginSiswa_()` (existing)
- Generate `game_session_id` unique (UUID)
- Cache token di `CacheService` (TTL: 2 jam)
- Rate limiting: 5 percobaan salah → lock 5 menit

---

#### 2. `log_game_activity` (Rekam Aktivitas)

**Request:**
```javascript
{
  "action": "log_game_activity",
  "token": "uuid-session-token",
  "game_session_id": "game-uuid",
  "game_id": "timbangan_aljabar",
  "level": 2,
  "soal_ke": 3,
  "soal": "2x + 5 = 13",
  "jawaban_benar": 4,
  "jawaban_siswa": 4,
  "jumlah_langkah": 3,
  "langkah_optimal": 2,
  "durasi_detik": 45,
  "hint_dipakai": 0,
  "status": "BENAR"
}
```

**Response:**
```javascript
{
  "ok": true,
  "logged_at": "2026-12-15 14:15:30"
}
```

**Logic:**
- Validasi token dari cache
- Append row ke sheet `Log_Game`
- Tidak perlu return data kompleks (fire & forget)

---

#### 3. `get_game_progress` (Opsional - Untuk Leaderboard)

**Request:**
```javascript
{
  "action": "get_game_progress",
  "token": "uuid-session-token",
  "game_id": "timbangan_aljabar"
}
```

**Response:**
```javascript
{
  "ok": true,
  "progress": {
    "level_sekarang": 2,
    "soal_selesai_level_ini": 3,
    "total_bintang": 25,
    "total_soal_selesai": 13
  }
}
```

---

## 📊 SCHEMA SHEET `Log_Game`

**Lokasi:** Google Spreadsheet yang sama dengan sheet `Siswa`, `Hasil`, dll

**Kolom:**

| # | Nama Kolom | Tipe | Contoh | Keterangan |
|---|------------|------|--------|------------|
| 1 | `Timestamp` | DateTime | `2026-12-15 14:15:30` | Waktu selesai soal |
| 2 | `Game_Session_ID` | Text | `game-abc123` | ID sesi game unik |
| 3 | `NIPD` | Text | `262781446` | NIPD siswa |
| 4 | `Nama_Lengkap` | Text | `SYAKIRAH SALSABILA` | Nama siswa |
| 5 | `Kelas` | Text | `8.F` | Kelas siswa |
| 6 | `Nama_Game` | Text | `timbangan_aljabar` | ID game |
| 7 | `Level` | Number | `2` | Level 1-5 |
| 8 | `Soal_Ke` | Number | `3` | Soal ke-X di level ini (1-10) |
| 9 | `Soal` | Text | `2x + 5 = 13` | Soal yang diberikan |
| 10 | `Jawaban_Benar` | Number | `4` | Nilai x yang benar |
| 11 | `Jawaban_Siswa` | Number | `4` | Nilai x jawaban siswa |
| 12 | `Jumlah_Langkah` | Number | `3` | Langkah yang diambil |
| 13 | `Langkah_Optimal` | Number | `2` | Langkah optimal |
| 14 | `Durasi_Detik` | Number | `45` | Waktu pengerjaan (detik) |
| 15 | `Hint_Dipakai` | Number | `0` | Jumlah hint (0-2) |
| 16 | `Status` | Text | `BENAR` | `BENAR` atau `SALAH` |
| 17 | `Bintang` | Number | `2` | Rating bintang (1-3) |

**Header Row:**
```
Timestamp | Game_Session_ID | NIPD | Nama_Lengkap | Kelas | Nama_Game | Level | Soal_Ke | Soal | Jawaban_Benar | Jawaban_Siswa | Jumlah_Langkah | Langkah_Optimal | Durasi_Detik | Hint_Dipakai | Status | Bintang
```

---

## 🎨 DESIGN SYSTEM

### Color Palette
```css
:root {
  --primary: #3b82f6;      /* Biru game */
  --success: #16a34a;      /* Hijau benar */
  --danger: #dc2626;       /* Merah salah */
  --warning: #f59e0b;      /* Kuning hint */
  --bg: #f9fafb;           /* Background */
  --card: #ffffff;         /* Card */
  --text: #1f2937;         /* Text utama */
  --text-muted: #6b7280;   /* Text secondary */
  --star: #fbbf24;         /* Bintang */
}
```

### Typography
```css
/* Heading */
font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;

/* Persamaan Aljabar */
font-family: 'Courier New', Courier, monospace;
font-size: 1.5rem;
```

### Responsiveness
- **Mobile (< 768px):** 1 kolom, stack vertical
- **Tablet (768-1024px):** 2 kolom
- **Desktop (> 1024px):** 4 kolom di game hub

---

## 🚀 ROADMAP IMPLEMENTASI (DRAFT)

### Phase 1: Setup & Login (Hari 1-2)
- [ ] Struktur folder `games/`
- [ ] Game Hub UI (`index.html`, `hub.js`, `hub.css`)
- [ ] Auth screen (`auth.html`, `auth.js`, `auth.css`)
- [ ] Endpoint `login_game` di GAS
- [ ] Testing login flow

### Phase 2: Core Game Engine (Hari 3-5)
- [ ] Arena game layout (`timbangan-aljabar/index.html`)
- [ ] Game state management (`game.js`)
- [ ] Generator soal Level 1-3 (`generator.js`)
- [ ] Visualisasi timbangan SVG (`timbangan.js`)
- [ ] Operasi apply & validasi

### Phase 3: Advanced Features (Hari 6-7)
- [ ] Generator Level 4-5 (pecahan & 2 ruas)
- [ ] Sistem hint dinamis
- [ ] Undo/redo stack
- [ ] Rating bintang
- [ ] Animasi perayaan

### Phase 4: Backend Log & Testing (Hari 8-9)
- [ ] Sheet `Log_Game` schema
- [ ] Endpoint `log_game_activity` di GAS
- [ ] Testing end-to-end
- [ ] Smoke test

### Phase 5: Deployment & Polish (Hari 10)
- [ ] Deploy ke GitHub Pages
- [ ] Update `README.md`
- [ ] Final testing di HP/tablet/laptop
- [ ] Soft launch ke 1-2 kelas

---

## ⚠️ CONSTRAINT & LIMITATION

### Technical
- **No External Libraries:** Vanilla JS only (no React, Vue, jQuery)
- **GAS Quota:** Max 20,000 URL Fetch/day (login + log harus ringan)
- **Browser Compatibility:** Chrome, Firefox, Safari modern (ES6+)
- **Offline:** Tidak support (butuh koneksi untuk login & log)

### Educational
- **Tidak Menggantikan Ujian:** Game ini latihan saja, tidak masuk nilai formal
- **Fokus Konsep:** Visualisasi timbangan untuk pahami persamaan
- **Self-Paced:** Siswa bisa ulang level kapan saja

### Content
- **Hanya Persamaan Linear:** Tidak cover inequality, sistem persamaan, dll (untuk game berikutnya)
- **Bilangan Bulat:** Hindari desimal rumit di generator
- **Bahasa Indonesia:** UI & feedback dalam Bahasa Indonesia

---

## 📝 NEXT STEPS (PENDING USER APPROVAL)

**STATUS:** 🔴 **RANCANGAN SAJA - BELUM IMPLEMENTASI**

### Yang Perlu Dikonfirmasi:
1. **Fitur tambahan apa yang ingin ditambahkan?**
   - Leaderboard antar siswa?
   - Mode multiplayer (race mode)?
   - Suara efek & musik latar?
   - Mode challenge harian?
   - Export progress ke PDF?

2. **Modifikasi apa pada mekanisme game?**
   - Jumlah soal per level (default 10)?
   - Kriteria bintang berbeda?
   - Penalty untuk hint?
   - Timer per soal atau free-flow?

3. **Prioritas fitur mana yang harus ada di v1.0?**
   - Minimal viable product vs full-featured?

4. **Desain visual preferensi?**
   - Warna tema (default biru)?
   - Style timbangan (realistic vs cartoon)?
   - Animasi intensitas (subtle vs playful)?

---

## 📚 REFERENSI

- [PhET Equality Explorer](https://phet.colorado.edu/sims/html/equality-explorer/latest/equality-explorer_all.html) - Inspirasi mekanik timbangan
- [Khan Academy Algebra](https://www.khanacademy.org/math/algebra) - Referensi pedagogis
- [MDN SVG Guide](https://developer.mozilla.org/en-US/docs/Web/SVG) - Dokumentasi SVG

---

**Disusun:** 2026-12-15  
**Author:** AI Assistant (Kiro)  
**Status:** ✅ IMPLEMENTASI SELESAI  
**Deployment:** Ready to Test & Deploy

---

## 🎉 STATUS IMPLEMENTASI

### ✅ SELESAI - 2026-12-15

**Backend (GAS):**
- ✅ `gas-backend/Games.gs` - 5 endpoint (login_game, log_game_activity, get_game_progress, get_game_leaderboard, admin_game_monitoring)
- ✅ `gas-backend/Code.js` - Routing untuk aksi game ditambahkan
- ✅ Sheet `Log_Game` - 18 kolom termasuk `Log_Pelanggaran`

**Frontend Game Hub:**
- ✅ `games/index.html` - Game Hub dengan pilihan tema warna & suara
- ✅ `games/hub.js` - Logic Web Audio API, tema switcher
- ✅ `games/hub.css` - Responsive design, animasi

**Frontend Auth:**
- ✅ `games/auth.html` - Login dengan autocomplete maksimal 5 nama
- ✅ `games/auth.js` - Validasi PIN server-side, rate limiting
- ✅ `games/auth.css` - Responsive form design

**Frontend Arena Game:**
- ✅ `games/timbangan-aljabar/index.html` - Arena game lengkap
- ✅ `games/timbangan-aljabar/generator.js` - Generator 5 level soal
- ✅ `games/timbangan-aljabar/timbangan.js` - Visualisasi SVG interaktif
- ✅ `games/timbangan-aljabar/game.js` - Logika game, anti-curang, step merging
- ✅ `games/timbangan-aljabar/game.css` - Responsive game UI

**Frontend Admin:**
- ✅ `games/admin.html` - Dashboard monitoring guru
- ✅ `games/admin.js` - Validasi PIN Admin, load rekap & log
- ✅ `games/admin.css` - Responsive admin dashboard

**Tools:**
- ✅ `tools/build_db.py` - Tambah sheet `Log_Game`

**Fitur Lengkap:**
- ✅ 5 Level progresif (kunci level 1→2→3→4→5)
- ✅ Sistem 4 bintang (⭐⭐⭐⭐) dengan target waktu optimal
- ✅ Anti-curang ringan (anti-select, deteksi tab switch, blokir DevTools) - log only
- ✅ Kontrol touch-friendly (tombol ikon, stepper ▲▼, × ÷ hanya angka 1-10)
- ✅ Step merging (operasi berturut-turut dihitung 1 langkah)
- ✅ Refresh soal max 3×, hint pedagogis tanpa "pindah ruas"
- ✅ Hint ke-3+ potong 1 jatah refresh
- ✅ Tombol Tunda untuk simpan progres
- ✅ Perbaikan bintang setelah semua level selesai
- ✅ Visualisasi progres per level (40⭐ = 4 bintang @ 10 bagian)
- ✅ Leaderboard antar siswa
- ✅ Halaman admin monitoring dengan validasi PIN server-side

**Next:** Testing endpoint, commit, push, deploy
