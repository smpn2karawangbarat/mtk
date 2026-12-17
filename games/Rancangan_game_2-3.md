# Rancangan Game 2 & 3: Mode Duel + Kaprekar + Happy Numbers

**Tanggal:** 2026-12-17  
**Status:** ✅ IMPLEMENTASI SELESAI

---

## RINGKASAN IMPLEMENTASI

Kedua game telah diimplementasikan lengkap dengan struktur yang selaras dengan **Timbangan Aljabar**:

### ✅ Game 2: Konstanta Kaprekar 6174
- **Mode Single**: 5 level progresif (4-digit 1-3 langkah → 4-5 langkah → 6-7 langkah, 3-digit 495, campuran)
- **Mode Duel**: Split-view responsif, multi-touch, 2 mode (Waktu/Soal), local-first batch logging
- **Sistem 4 Bintang**: Target langkah + waktu (200 ⭐ total/game)
- **UI**: Input descending/ascending/hasil, auto-urutkan, validasi langkah per langkah
- **Leaderboard**: Filter kelas, ranking 🥇🥈🥉
- **Files**: `games/kaprekar/` (generator.js, level-select.html/css/js, game.html/css/js, duel-setup.html/css/js, duel.html/css/js, leaderboard.html/css/js)

### ✅ Game 3: Happy Numbers 😊
- **Mode Single**: 5 level progresif (identifikasi 1-20, hitung 1-digit, 2-digit, 3-digit, mixed speed)
- **Mode Duel**: Split-view responsif, multi-touch, 2 mode (Waktu/Soal), local-first batch logging
- **Sistem 4 Bintang**: Target waktu + langkah optimal (200 ⭐ total/game)
- **UI**: 
  - Mode Identifikasi: Tombol 😊 Happy / 😢 Sad
  - Mode Hitung: Input kuadrat digit per langkah, deteksi siklus berulang (Sad)
- **Leaderboard**: Filter kelas, ranking
- **Files**: `games/happy-numbers/` (generator.js, level-select.html/css/js, game.html/css/js, duel-setup.html/css/js, duel.html/css/js, leaderboard.html/css/js)

### ✅ Integrasi Game Hub
- **`games/index.html`**: Kartu aktif untuk ketiga game (Timbangan Aljabar, Kaprekar, Happy Numbers)
- **`games/hub.js`**: Routing duel ke folder masing-masing
- **`games/auth.js`**: Support `game_id` untuk `kaprekar` dan `happy_numbers`

---

## DETAIL TEKNIS IMPLEMENTASI

Lihat dokumen asli di bawah untuk spesifikasi lengkap arsitektur Mode Duel, Backend changes, dan estimasi effort.

---

## 1. PENJELASAN ARSITEKTUR: MULTIPLAYER ONLINE VS MODE DUEL LOKAL

### A. Mode Duel Lokal (Split-Screen 1 Perangkat)

**Karakteristik:**
- **1 perangkat fisik** (HP, Tablet, PC, IFP/Interactive Flat Panel)
- **Split-screen** vertikal (HP portrait) atau horizontal (tablet/IFP landscape)
- **Tanpa latensi jaringan** - semua kalkulasi & rendering lokal
- **Multi-touch support** - kedua pemain bisa tap/klik bersamaan
- **Local-first logging** - game berjalan offline, log dikirim batch setelah selesai

**Keuntungan:**
- ⚡ **Instant response** - tidak ada delay jaringan
- 🎮 **Simple architecture** - tidak butuh room management
- 📱 **Offline-capable** - bisa dimainkan tanpa internet aktif
- 💰 **Zero infrastructure cost** - tidak butuh server real-time

**Implementasi:**
- State management lokal (JavaScript object di memory)
- Batch logging ke GAS setelah game selesai (1× request)
- LocalStorage sebagai temporary cache sebelum log dikirim

---

### B. Mode Multiplayer Online (Race Mode - Pengembangan Selanjutnya)

**Karakteristik:**
- **2+ perangkat terpisah** (lintas lokasi/kelas)
- **Room code system** (misal: `ROOM-ABC123`)
- **Real-time synchronization** - progress & leaderboard live
- **Network latency handling** - optimistic UI updates

**Tantangan Teknis:**

#### 1. **Keterbatasan Google Apps Script untuk Real-Time**
- **Quota limit**: 20,000 URL fetch/day, ~1 request/detik sustained
- **Execution time limit**: 6 menit max per request
- **Concurrency limit**: 30 concurrent executions
- **Polling architecture** akan cepat habis quota jika 10+ siswa polling tiap 1-2 detik

**Contoh kalkulasi:**
```
10 siswa × 2 req/detik × 300 detik (5 menit game) = 6,000 requests
Hanya untuk 1 sesi game = 30% daily quota!
```

#### 2. **Solusi Alternatif untuk Real-Time**

**Opsi A: Firebase Realtime Database**
- ✅ True real-time (WebSocket)
- ✅ Unlimited concurrent connections
- ✅ Free tier: 1GB storage, 10GB/month bandwidth
- ⚠️ Butuh Firebase account & setup
- 💰 $25/month jika >100K concurrent

**Opsi B: Supabase Realtime**
- ✅ PostgreSQL + real-time subscriptions
- ✅ Free tier: 500MB database, 2GB bandwidth
- ✅ Self-hosted option available
- ⚠️ Butuh account & setup

**Opsi C: Polling GAS dengan Optimization**
- ✅ No external dependencies
- ✅ Existing infrastructure
- ⚠️ Polling interval minimum 3-5 detik (untuk hemat quota)
- ⚠️ Max 20-30 siswa concurrent
- ⚠️ Not true real-time (perceived delay 3-5 detik)

**Rekomendasi Arsitektur untuk Future Multiplayer:**
```
┌─────────────────────────────────────────────────┐
│ Client 1 (Siswa A)                               │
│  └─ WebSocket → Firebase/Supabase               │
│      └─ Listen: room state, opponent progress   │
└─────────────────────────────────────────────────┘
                    ↕ real-time sync
┌─────────────────────────────────────────────────┐
│ Firebase/Supabase Realtime DB                   │
│  └─ Room: { players[], soal[], scores[] }      │
└─────────────────────────────────────────────────┘
                    ↕ real-time sync
┌─────────────────────────────────────────────────┐
│ Client 2 (Siswa B)                               │
│  └─ WebSocket → Firebase/Supabase               │
│      └─ Listen: room state, opponent progress   │
└─────────────────────────────────────────────────┘
                    ↓ batch log setelah selesai
┌─────────────────────────────────────────────────┐
│ Google Apps Script (Games.gs)                   │
│  └─ Log aktivitas untuk monitoring guru         │
└─────────────────────────────────────────────────┘
```

**Kesimpulan:**
- **Mode Duel Lokal** = Implementasi sekarang (mudah, cepat, reliable)
- **Mode Multiplayer Online** = Future roadmap (butuh Firebase/Supabase)

---

## 2. RANCANGAN TEKNIS FITUR TAMBAHAN

### A. Pilihan Mode di Game Hub (`games/index.html`)

**UI Layout:**
```
╔═══════════════════════════════════════════════════╗
║  🎮 Portal Game Matematika SMPN 2 Karawang Barat ║
╚═══════════════════════════════════════════════════╝

┌───────────────────────────────────────────────────┐
│ 🎯 Pilih Mode Bermain:                            │
├───────────────────────────────────────────────────┤
│                                                   │
│  ┌─────────────────┐  ┌─────────────────┐       │
│  │ 🏔️ Single/     │  │ ⚔️ Mode Duel   │       │
│  │  Adventure      │  │  (1 Layar)      │       │
│  │                 │  │                 │       │
│  │ Level 1-5       │  │ 2 Pemain        │       │
│  │ Progres Tersimpan│  │ Adu Cepat      │       │
│  └─────────────────┘  └─────────────────┘       │
│                                                   │
│  ┌─────────────────────────────────────┐         │
│  │ 🏁 Multiplayer Race (Segera Hadir) │         │
│  │   📡 Lintas Perangkat               │         │
│  │   🔒 Dalam Pengembangan             │         │
│  └─────────────────────────────────────┘         │
└───────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────┐
│ 📚 Pilih Game:                                    │
├───────────────────────────────────────────────────┤
│  [⚖️ Timbangan Aljabar]  [🔢 Kaprekar 6174]     │
│  [😊 Happy Numbers]                               │
└───────────────────────────────────────────────────┘
```

**Flow:**
1. Siswa pilih **Mode** (Single/Duel/Multiplayer)
2. Siswa pilih **Game** (Timbangan/Kaprekar/Happy)
3. Redirect ke arena game sesuai mode

---

### B. Tata Letak Responsif Split-View

#### 1. **HP Portrait (Atas-Bawah)**
```
┌─────────────────────────────┐
│ [Header: Timer, Settings]   │ 
├─────────────────────────────┤
│ 🔵 PEMAIN 1 (Biru)          │ ← Rotasi 180° opsional
│ ┌─────────────────────────┐ │
│ │ Soal: 2x + 5 = 15       │ │
│ │ [Keypad & Input]        │ │
│ │ Score: 8  Time: 1:23    │ │
│ └─────────────────────────┘ │
├─────────────────────────────┤ ← Garis pembatas tebal
│ 🔴 PEMAIN 2 (Merah)         │
│ ┌─────────────────────────┐ │
│ │ Soal: x - 3 = 7         │ │
│ │ [Keypad & Input]        │ │
│ │ Score: 7  Time: 1:23    │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

#### 2. **Tablet/Laptop/IFP Landscape (Kiri-Kanan)**
```
┌──────────────────────────────────────────────────────────┐
│ [Header: Timer | Settings | Switch Layout ⇄]            │
├────────────────────────┬─────────────────────────────────┤
│ 🔵 PEMAIN 1 (Biru)     │ 🔴 PEMAIN 2 (Merah)             │
│ ┌────────────────────┐ │ ┌────────────────────┐         │
│ │ Soal: 3x - 2 = 10  │ │ │ Soal: 2x + 7 = 13  │         │
│ │                    │ │ │                    │         │
│ │ [Keypad Sentuh]    │ │ │ [Keypad Sentuh]    │         │
│ │                    │ │ │                    │         │
│ │ Score: 12          │ │ │ Score: 10          │         │
│ │ Time: 2:15         │ │ │ Time: 2:15         │         │
│ └────────────────────┘ │ └────────────────────┘         │
└────────────────────────┴─────────────────────────────────┘
```

**Perbedaan Visual:**
- **Pemain 1**: Background gradient biru (#1e3a8a → #3b82f6)
- **Pemain 2**: Background gradient merah (#991b1b → #ef4444)
- **Tanpa timbangan SVG** - fokus ke keypad & input cepat
- **Tanpa panel riwayat** - maksimalkan area operasi

---

### C. Alur Login Duel & Pengaturan Pertandingan

#### 1. **Layar Setup Duel**
```
┌────────────────────────────────────────────────────┐
│ ⚔️ MODE DUEL - SETUP PERTANDINGAN                  │
├────────────────────────────────────────────────────┤
│                                                    │
│ 🔵 PEMAIN 1                  🔴 PEMAIN 2          │
│ ┌──────────────────┐         ┌──────────────────┐ │
│ │ Kelas: [8.A ▼]   │         │ Kelas: [8.B ▼]   │ │
│ │ Nama: [Andi... ▼]│         │ Nama: [Budi... ▼]│ │
│ │ PIN: [********]  │         │ PIN: [********]  │ │
│ │ [✓ Login]        │         │ [✓ Login]        │ │
│ └──────────────────┘         └──────────────────┘ │
│                                                    │
│ ⚙️ PENGATURAN PERTANDINGAN:                        │
│ ┌────────────────────────────────────────────────┐│
│ │ ⏱️ Durasi Waktu:                                ││
│ │  [2 Menit] [3 Menit] [5 Menit*] [7 Menit]     ││
│ │                                                 ││
│ │ 🎯 Target Jumlah Soal:                         ││
│ │  [10] [15] [20*] [25] [30]                     ││
│ │                                                 ││
│ │ 📊 Tingkat Kesulitan:                          ││
│ │  Otomatis (Pola Jenjang Bertahap)              ││
│ │  Lv.1 → Lv.2 → Lv.3 → ... → Lv.5              ││
│ └────────────────────────────────────────────────┘│
│                                                    │
│            [🚀 MULAI DUEL!]                        │
└────────────────────────────────────────────────────┘
```

#### 2. **Validasi Login**
- Autocomplete max 5 nama dari `siswa_list` per kelas
- PIN validasi server-side via `login_game`
- Token disimpan di `sessionStorage` per pemain
- Jika salah PIN 5×, lock 5 menit (sama seperti mode single)

#### 3. **Pengaturan Default**
- Durasi: **5 Menit** (default)
- Target Soal: **20 Soal** (default)
- Tingkat Kesulitan: **Auto-Jenjang** (tidak bisa diubah)

---

### D. Pola Tingkat Kesulitan Soal Berjenjang

**Kurva Difficulty (30 Soal):**
```
Soal  1: Lv.1  (Pemanasan)
Soal  2: Lv.2
Soal  3: Lv.3
Soal  4: Lv.2  (Cooldown)
Soal  5: Lv.3
Soal  6: Lv.4  (Tantangan)
Soal  7: Lv.2  (Breathing room)
Soal  8: Lv.3
Soal  9: Lv.4
Soal 10: Lv.3
Soal 11: Lv.4
Soal 12: Lv.5  (Boss level)
Soal 13-30: Rotasi Lv.3, Lv.4, Lv.5 (pola: 3→4→5→3→4→5...)
```

**Generator Function:**
```javascript
function getLevelForSoal(soalKe) {
  if (soalKe === 1) return 1;
  if (soalKe === 2) return 2;
  if (soalKe === 3) return 3;
  if (soalKe === 4) return 2;
  if (soalKe === 5) return 3;
  if (soalKe === 6) return 4;
  if (soalKe === 7) return 2;
  if (soalKe === 8) return 3;
  if (soalKe === 9) return 4;
  if (soalKe === 10) return 3;
  if (soalKe === 11) return 4;
  if (soalKe >= 12) {
    // Rotasi 3-4-5
    var idx = (soalKe - 12) % 3;
    return [3, 4, 5][idx];
  }
}
```

---

### E. Mekanisme Permainan & Kemenangan

#### 1. **Gameplay Loop**
```
START DUEL
  ↓
[Pemain 1 & 2 dapat soal berbeda dengan level sama]
  ↓
Loop untuk setiap pemain:
  ↓
  Input operasi (keypad sentuh)
    ↓
  Validasi x ditemukan?
    ↓ YES
  - Tampilkan 😊 + "+1 poin"
  - Auto-lanjut ke soal berikutnya (delay 1 detik)
  - Increment score
    ↓ NO
  - Feedback error (shake animation)
  - Tetap di soal yang sama
  ↓
Cek kondisi selesai:
  - Waktu habis? → SELESAI
  - Target soal tercapai? → SELESAI
  ↓
HASIL DUEL
```

#### 2. **Kondisi Kemenangan**

**Skenario A: Waktu Habis**
- **Winner**: Skor tertinggi
- **Draw**: Skor sama

**Skenario B: Target Soal Tercapai**
- **Winner**: Yang pertama mencapai target
- Jika bersamaan (dalam 1 detik): yang waktu lebih cepat

**Contoh:**
```
Pemain 1: 15 soal benar, waktu tersisa 1:23
Pemain 2: 15 soal benar, waktu tersisa 0:45
→ Pemain 2 MENANG (lebih cepat selesai)
```

#### 3. **UI Feedback Real-Time**

**Header Global Timer:**
```
┌────────────────────────────────────┐
│ ⏱️ 2:35 | 🎯 Target: 20 Soal      │
│ 🔵 Andi: 12 ✓  🔴 Budi: 10 ✓     │
└────────────────────────────────────┘
```

**Per-Player Panel:**
```
┌──────────────────────────┐
│ 🔵 ANDI (8.A)            │
│ Soal 13/20               │
│ ━━━━━━━━━━░░░░░░ 65%     │ ← Progress bar
│                          │
│ 3x + 7 = 22              │
│ x = [___]                │
│ [Keypad...]              │
│                          │
│ Score: 12 ⭐             │
└──────────────────────────┘
```

**Success Animation:**
```
  ╔══════════════╗
  ║   😊 +1!     ║  ← Fade in/out 1 detik
  ╚══════════════╝
```

---

### F. Local-First Batch Logging

#### 1. **Arsitektur Logging**
```
┌─────────────────────────────────────────────┐
│ DURING GAME (Offline-First)                │
├─────────────────────────────────────────────┤
│ Game State in Memory:                       │
│ {                                           │
│   p1: { nipd, nama, soal: [], score: 12 }  │
│   p2: { nipd, nama, soal: [], score: 10 }  │
│   startTime, endTime, settings              │
│ }                                           │
│          ↓ setiap soal selesai             │
│ LocalStorage Cache:                         │
│ "duel_log_temp" = {                         │
│   game_id, mode: "duel",                    │
│   p1_data, p2_data, timestamp               │
│ }                                           │
└─────────────────────────────────────────────┘
              ↓ saat game selesai
┌─────────────────────────────────────────────┐
│ POST GAME (Batch Send)                     │
├─────────────────────────────────────────────┤
│ 1. Build log entries untuk P1 & P2         │
│ 2. POST ke log_game_activity (batch)       │
│ 3. Server respond: { ok: true }            │
│ 4. Clear localStorage cache                │
│ 5. Redirect ke result screen               │
└─────────────────────────────────────────────┘
```

#### 2. **Log Entry Structure**

**Untuk setiap pemain (2 baris di Log_Game):**
```javascript
{
  action: "log_game_activity",
  token: p1_token,
  entries: [
    {
      Game_ID: "timbangan_aljabar",
      Mode: "DUEL",
      Level: 0,              // N/A untuk duel
      Soal_Ke: 0,            // N/A untuk duel
      Status: "SELESAI",
      Detail_JSON: JSON.stringify({
        durasi_detik: 180,
        target_soal: 20,
        soal_selesai: 15,
        score: 15,
        soal_list: [
          {level:1, x:5, benar:true, waktu:12},
          {level:2, x:7, benar:true, waktu:18},
          // ...
        ]
      }),
      NIPD_Lawan: p2_nipd,   // ← KOLOM BARU
      Winner: "MENANG"       // ← KOLOM BARU: MENANG/KALAH/SERI
    }
  ]
}
```

#### 3. **Failure Handling**

**Jika POST gagal (network error):**
- Log tetap di `localStorage`
- Tampilkan banner: "⚠️ Hasil belum tersimpan. Coba kirim ulang?"
- Tombol retry untuk POST ulang
- Jangan hapus cache sampai berhasil

---

### G. Penambahan 2 Kolom Baru di Sheet `Log_Game`

**Struktur Sheet Lama (18 kolom):**
```
A-R: Timestamp, NIPD, Nama_Lengkap, Kelas, Ruang, Game_ID, Mode, 
     Level, Soal_Ke, Jawaban, Status, Durasi_Detik, Bintang, 
     Detail_JSON, Skor_Akhir, IP, User_Agent, Log_Pelanggaran
```

**Struktur Sheet Baru (20 kolom):**
```
A-R: (sama seperti di atas)
S: NIPD_Lawan     ← KOLOM BARU
T: Winner         ← KOLOM BARU
```

**Kolom S: `NIPD_Lawan`**
- Tipe: String
- Isi: NIPD lawan (pada mode Duel)
- Default: `"-"` (pada mode Single/Adventure)

**Kolom T: `Winner`**
- Tipe: String
- Values: `"MENANG"`, `"KALAH"`, `"SERI"`, `"-"`
- Isi: Hasil duel untuk pemain ini
- Default: `"-"` (pada mode Single/Adventure)

**Contoh Log Duel:**
```
| NIPD      | Nama   | Mode  | NIPD_Lawan | Winner  |
|-----------|--------|-------|------------|---------|
| 123456789 | Andi   | DUEL  | 987654321  | MENANG  |
| 987654321 | Budi   | DUEL  | 123456789  | KALAH   |
```

---

### H. Peningkatan Filter & Sort di Admin

#### 1. **Tabel Rekap Progres Siswa**

**Filter Options:**
```
┌────────────────────────────────────────────────┐
│ [Kelas: Semua ▼] [Level Max: Semua ▼]        │
│ [Cari Nama/NIPD: ____________] [🔍]          │
└────────────────────────────────────────────────┘
```

**Sortable Columns (▲▼):**
- NIPD
- Nama Lengkap
- Kelas
- Level Tertinggi
- Total Bintang (⭐)
- Last Activity

**UI:**
```
┌──────────────────────────────────────────────────────────┐
│ NIPD ▲     │ Nama ▼       │ Kelas │ Lv.Max │ ⭐ Total  │
├──────────────────────────────────────────────────────────┤
│ 123456789  │ Andi Pratama │ 8.A   │ 5      │ 150/200   │
│ 234567890  │ Budi Santoso │ 8.A   │ 4      │ 120/200   │
└──────────────────────────────────────────────────────────┘
```

#### 2. **Tabel Log Aktivitas Terbaru (50 Terakhir)**

**Filter Options:**
```
┌────────────────────────────────────────────────────────┐
│ [Kelas: Semua ▼] [Game: Semua ▼] [Mode: Semua ▼]     │
│ [Status: Semua ▼] [Winner: Semua ▼]                   │
│ [Cari: ____________] [🔍]                             │
└────────────────────────────────────────────────────────┘
```

**Sortable Columns (▲▼):**
- Timestamp
- NIPD
- Nama
- Kelas
- Game_ID
- Mode
- Level
- Status
- NIPD_Lawan (new)
- Winner (new)

**UI dengan Kolom Baru:**
```
┌──────────────────────────────────────────────────────────────────────┐
│ Time ▼  │ Nama │ Mode  │ Level │ Status  │ Lawan    │ Hasil ▼       │
├──────────────────────────────────────────────────────────────────────┤
│ 10:23   │ Andi │ DUEL  │ -     │ SELESAI │ Budi     │ 🏆 MENANG    │
│ 10:23   │ Budi │ DUEL  │ -     │ SELESAI │ Andi     │ ❌ KALAH     │
│ 10:15   │ Citra│ SINGLE│ 3     │ SELESAI │ -        │ -            │
└──────────────────────────────────────────────────────────────────────┘
```

**Visual Indicators:**
- 🏆 MENANG: Green badge
- ❌ KALAH: Red badge
- 🤝 SERI: Yellow badge
- `-`: Gray (mode single)

---

## 3. RANCANGAN GAME 2: KONSTANTA KAPREKAR

### A. Konsep Matematika

**Konstanta Kaprekar:**
- **6174** (untuk 4 digit)
- **495** (untuk 3 digit)

**Proses:**
1. Ambil bilangan 4 digit (misal: `3524`)
2. Urutkan descending: `5432`
3. Urutkan ascending: `2345`
4. Kurangi: `5432 - 2345 = 3087`
5. Ulangi sampai dapat `6174`

**Contoh:**
```
Start: 3524
Step 1: 5432 - 2345 = 3087
Step 2: 8730 - 0378 = 8352
Step 3: 8532 - 2358 = 6174 ✓
```

**Max steps:** 7 langkah untuk mencapai 6174

---

### B. Mode Single/Adventure

#### 1. **5 Level Progresif**

**Level 1: Bilangan Mudah (3 Langkah)**
- Seed: `1234`, `2468`, `3579`
- Target: 3 langkah
- Bintang: 4⭐ (3 langkah), 3⭐ (4 langkah), 2⭐ (5 langkah), 1⭐ (6+)

**Level 2: Bilangan Sedang (4-5 Langkah)**
- Seed yang butuh 4-5 iterasi
- Target: 5 langkah
- Bintang: sama

**Level 3: Bilangan Sulit (6-7 Langkah)**
- Seed yang butuh 6-7 iterasi
- Target: 7 langkah

**Level 4: 3 Digit (495)**
- Switch ke konstanta 495
- 10 soal

**Level 5: Mixed Challenge**
- Random 3 digit & 4 digit
- 10 soal

#### 2. **UI Game**

**Interface:**
```
┌────────────────────────────────────────────┐
│ 🔢 KAPREKAR 6174 - Level 3 Soal 2/10      │
├────────────────────────────────────────────┤
│ 🎯 Target: 7 langkah | ⭐ 32/40           │
├────────────────────────────────────────────┤
│                                            │
│ 📝 Bilangan Awal: 3524                     │
│                                            │
│ ┌────────────────────────────────────────┐│
│ │ Langkah 1:                             ││
│ │ Descending: [5432]                     ││
│ │ Ascending:  [2345]                     ││
│ │ Hasil:      [3087]                     ││
│ │            [✓ Proses]                  ││
│ └────────────────────────────────────────┘│
│                                            │
│ [Keypad 0-9...]                            │
│                                            │
│ 💡 Hint: Urutkan digit terbesar dulu!     │
│ [🔄 Refresh] [⏸ Tunda]                    │
└────────────────────────────────────────────┘
```

---

### C. Mode Duel Split-Screen

#### 1. **Setup**

**Pengaturan:**
- Durasi: 2/3/5 menit
- Target: 5/10/15 konstanta ditemukan
- Tingkat: Random seed dengan max steps 3-7

#### 2. **Gameplay**

**UI Split (Referensi dari `webapp/kaprekar_ifp_fullscreen.html`):**
```
┌──────────────────────┬──────────────────────┐
│ 🔵 PEMAIN 1          │ 🔴 PEMAIN 2          │
│ Bilangan: 3524       │ Bilangan: 7641       │
│ ┌──────────────────┐ │ ┌──────────────────┐ │
│ │ Desc: [5432]     │ │ │ Desc: [7641]     │ │
│ │ Asc:  [2345]     │ │ │ Asc:  [1467]     │ │
│ │ Hasil:[3087]     │ │ │ Hasil:[6174] ✓   │ │
│ │ [Keypad 0-9...]  │ │ │ [Keypad 0-9...]  │ │
│ └──────────────────┘ │ └──────────────────┘ │
│ Score: 3/10          │ Score: 4/10          │
│ Time: 1:45           │ Time: 1:45           │
└──────────────────────┴──────────────────────┘
```

**Features:**
- Multi-touch support (2 keypad independen)
- Auto-next setelah menemukan 6174
- Visual feedback (shake error, confetti success)
- No timbangan, no history log (fokus cepat)

---

## 4. RANCANGAN GAME 3: HAPPY NUMBERS

### A. Konsep Matematika

**Happy Number:**
- Bilangan yang jika digit-digitnya dikuadratkan terus-menerus, akan mencapai 1

**Contoh Happy Number (7):**
```
7 → 7² = 49
49 → 4² + 9² = 16 + 81 = 97
97 → 9² + 7² = 81 + 49 = 130
130 → 1² + 3² + 0² = 1 + 9 + 0 = 10
10 → 1² + 0² = 1 + 0 = 1 ✓ HAPPY!
```

**Sad Number (4):**
```
4 → 16 → 37 → 58 → 89 → 145 → 42 → 20 → 4 (cycle) ❌ SAD
```

---

### B. Mode Single/Adventure

#### 1. **5 Level Progresif**

**Level 1: Identifikasi (10 soal)**
- Diberikan bilangan 1-20
- Tanya: Happy atau Sad?
- Tidak perlu hitung detail

**Level 2: Hitung Manual (1 digit)**
- Bilangan 1-9
- Harus input setiap langkah
- Max 5 langkah

**Level 3: Hitung Manual (2 digit)**
- Bilangan 10-99
- Max 8 langkah

**Level 4: Challenge (3 digit)**
- Bilangan 100-999
- Max 12 langkah

**Level 5: Mixed Speed**
- Random 1-3 digit
- Time limit per soal

#### 2. **UI Game**

**Interface:**
```
┌────────────────────────────────────────────┐
│ 😊 HAPPY NUMBERS - Level 2 Soal 3/10      │
├────────────────────────────────────────────┤
│ 🎯 Buktikan 13 adalah Happy/Sad            │
├────────────────────────────────────────────┤
│                                            │
│ 📝 Bilangan Awal: 13                       │
│                                            │
│ ┌────────────────────────────────────────┐│
│ │ Langkah 1:                             ││
│ │ 1² + 3² = [1] + [9] = [10]            ││
│ │                                        ││
│ │ Langkah 2:                             ││
│ │ 1² + 0² = [1] + [0] = [1] ✓ HAPPY!   ││
│ └────────────────────────────────────────┘│
│                                            │
│ [Keypad 0-9...]                            │
│ [😊 Happy] [😢 Sad]                       │
│                                            │
│ [🔄 Refresh] [⏸ Tunda]                    │
└────────────────────────────────────────────┘
```

---

### C. Mode Duel Split-Screen

#### 1. **Setup**

**Pengaturan:**
- Durasi: 2/3/5 menit
- Target: 10/15/20 bilangan diidentifikasi
- Tingkat: Random 1-99

#### 2. **Gameplay**

**UI Split (Referensi dari `webapp/happy_numbers_ifp_fullscreen.html`):**
```
┌──────────────────────┬──────────────────────┐
│ 🔵 PEMAIN 1          │ 🔴 PEMAIN 2          │
│ Bilangan: 19         │ Bilangan: 23         │
│ ┌──────────────────┐ │ ┌──────────────────┐ │
│ │ 1² + 9² = 82     │ │ │ 2² + 3² = 13     │ │
│ │ 8² + 2² = 68     │ │ │ 1² + 3² = 10     │ │
│ │ 6² + 8² = 100    │ │ │ 1² + 0² = 1 ✓    │ │
│ │ 1² + 0² + 0² = 1 │ │ │ [😊 Happy!]      │ │
│ │ [😊 Happy] ✓     │ │ │                  │ │
│ └──────────────────┘ │ └──────────────────┘ │
│ Score: 7/15          │ Score: 8/15          │
│ Time: 2:10           │ Time: 2:10           │
└──────────────────────┴──────────────────────┘
```

**Features:**
- Tombol 😊/😢 untuk submit jawaban cepat
- Auto-next setelah benar
- Penalty -5 detik jika salah (opsional)

---

## 5. PRIORITAS IMPLEMENTASI

### Phase 1: Mode Duel untuk Timbangan Aljabar (Sudah Ada)
- ✅ Game engine sudah ada
- ⚠️ Butuh UI split-screen
- ⚠️ Butuh local-first logging
- ⚠️ Butuh kolom baru di Log_Game

### Phase 2: Game Kaprekar + Mode Single
- 🎯 Generator soal Kaprekar
- 🎯 UI input descending/ascending/hasil
- 🎯 Validasi konstanta 6174/495
- 🎯 Level progression & bintang

### Phase 3: Game Kaprekar + Mode Duel
- 🎯 Split-screen UI
- 🎯 Multi-touch keypad
- 🎯 Batch logging

### Phase 4: Game Happy Numbers + Mode Single
- 🎯 Generator happy/sad numbers
- 🎯 UI input kuadrat digit
- 🎯 Deteksi cycle (sad number)

### Phase 5: Game Happy Numbers + Mode Duel
- 🎯 Split-screen UI
- 🎯 Tombol 😊/😢
- 🎯 Batch logging

---

## 6. ESTIMASI EFFORT

**Mode Duel untuk Timbangan (Phase 1):**
- Backend: 2 jam (kolom baru + batch logging)
- Frontend: 4 jam (split-screen + multi-touch)
- Testing: 2 jam
- **Total: 8 jam**

**Game Kaprekar Single (Phase 2):**
- Generator: 2 jam
- UI: 3 jam
- Level progression: 2 jam
- **Total: 7 jam**

**Game Kaprekar Duel (Phase 3):**
- Reuse split-screen: 2 jam
- Keypad khusus: 2 jam
- **Total: 4 jam**

**Game Happy Single (Phase 4):**
- Generator: 2 jam
- UI: 3 jam
- Cycle detection: 1 jam
- **Total: 6 jam**

**Game Happy Duel (Phase 5):**
- Reuse split-screen: 2 jam
- UI refinement: 2 jam
- **Total: 4 jam**

---

**GRAND TOTAL: ~29 jam kerja**

---

## 7. TECHNICAL NOTES

### A. File Structure
```
games/
├── index.html              (hub + mode selector)
├── auth.html               (login siswa)
├── admin.html              (monitoring guru)
├── timbangan-aljabar/
│   ├── game.html           (arena single)
│   ├── duel.html           (arena duel) ← NEW
│   ├── game.js
│   ├── duel.js             ← NEW
│   ├── generator.js
│   └── game.css
├── kaprekar/               ← NEW GAME
│   ├── game.html
│   ├── duel.html
│   ├── game.js
│   ├── duel.js
│   ├── generator.js
│   └── game.css
└── happy-numbers/          ← NEW GAME
    ├── game.html
    ├── duel.html
    ├── game.js
    ├── duel.js
    ├── generator.js
    └── game.css
```

### B. Backend Changes (Games.gs)

**New Columns in Log_Game:**
```javascript
var HEADERS = [
  'Timestamp', 'NIPD', 'Nama_Lengkap', 'Kelas', 'Ruang',
  'Game_ID', 'Mode', 'Level', 'Soal_Ke', 'Jawaban',
  'Status', 'Durasi_Detik', 'Bintang', 'Detail_JSON',
  'Skor_Akhir', 'IP', 'User_Agent', 'Log_Pelanggaran',
  'NIPD_Lawan',  // ← NEW (kolom S)
  'Winner'       // ← NEW (kolom T)
];
```

**Batch Logging Endpoint:**
```javascript
function logGameActivity_(token, entries) {
  // entries = array of log objects
  // Validate token
  // Append rows batch
  // Return { ok: true, logged: entries.length }
}
```

---

## KESIMPULAN

Rancangan ini mencakup:
1. ✅ Penjelasan arsitektur multiplayer online vs lokal
2. ✅ Spesifikasi lengkap Mode Duel split-screen
3. ✅ Rancangan Game Kaprekar (single + duel)
4. ✅ Rancangan Game Happy Numbers (single + duel)
5. ✅ Backend changes (2 kolom baru)
6. ✅ Admin enhancements (filter + sort)
7. ✅ Prioritas implementasi & estimasi effort

**STATUS: MENUNGGU APPROVAL UNTUK LANJUT KE IMPLEMENTASI**

---

**Dibuat:** 2026-12-17  
**Oleh:** AI Assistant (Kiro)  
**Review:** Menunggu konfirmasi pengguna
