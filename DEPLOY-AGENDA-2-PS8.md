# ✅ AGENDA 2 SELESAI - PS_GANJIL_8 IMPLEMENTASI LENGKAP

**Tanggal:** 13 Desember 2026, 23:50 WIB  
**Status:** SIAP DEPLOY MANUAL

---

## RINGKASAN EKSEKUSI

### ✅ Completed (100%)

#### 1. Generator Soal PS_GANJIL_8 (100 soal, 4 seed per nomor)
- ✅ `tools/ps8lib.py` - Pustaka bersama (tingkat kesukaran, assertions, helpers)
- ✅ `tools/gen_ps8_a.py` → `tools/data/ps8_bagianA.json` (32 soal, No. 1-8, PG)
- ✅ `tools/gen_ps8_b.py` → `tools/data/ps8_bagianB.json` (24 soal, No. 9-14, CHECKBOX)
- ✅ `tools/gen_ps8_c.py` → `tools/data/ps8_bagianC.json` (24 soal, No. 15-20, BENAR_SALAH)
- ✅ `tools/gen_ps8_d.py` → `tools/data/ps8_bagianD.json` (20 soal, No. 21-25, URAIAN)

#### 2. Generator 6 Gambar PNG
- ✅ `tools/gen_ps8_images.py` → 6 PNG di `github-frontend/assets/soal/`:
  - `ps8_mercusuar_kapal.png` (Soal 5)
  - `ps8_perjalanan_andi.png` (Soal 11)
  - `ps8_segitiga_fae.png` (Soal 12)
  - `ps8_mercusuar_kapal_detail.png` (Soal 17)
  - `ps8_tank_pesawat.png` (Soal 18)
  - `ps8_pohon_mamat_mahmud.png` (Soal 23)

#### 3. Backend Implementation (`gas-backend/Code.js`)
- ✅ **Kategori siswa** (A/B/C) dengan weighted random selection deterministik
- ✅ **Tingkat_Kesukaran** (Mudah/Sedang/Sulit) untuk seed 2-4
- ✅ **CHECKBOX** rendering & scoring (all-or-nothing)
- ✅ **BENAR_SALAH** rendering & scoring (all-or-nothing)
- ✅ **Pernyataan_JSON** parsing untuk BENAR_SALAH
- ✅ Session lock untuk Kategori (kunci paket soal saat `mulai`)
- ✅ `guruBagian_()` updated untuk 4 seed + semua tipe soal

#### 4. Frontend Implementation (`github-frontend/app.js` & `index.html`)
- ✅ **CHECKBOX** UI: checkbox wrapper dengan styling
- ✅ **BENAR_SALAH** UI: tabel 3 kolom (Pernyataan, Benar, Salah)
- ✅ Validasi kosong untuk CHECKBOX & BENAR_SALAH
- ✅ Review pembahasan untuk CHECKBOX & BENAR_SALAH
- ✅ Fix `kirimPin()` untuk handle `d.menunggu` (resume pembahasan)
- ✅ Mode guru: tampilkan `Tingkat_Kesukaran` pada seed viewer
- ✅ Multi-penilaian: tab pilihan paket di dashboard siswa & admin

#### 5. Database & Build System
- ✅ `tools/build_db.py` updated:
  - Kolom `Kategori` di sheet `Siswa`
  - Kolom `Pernyataan_JSON` & `Tingkat_Kesukaran` di sheet `BankSoal`
  - Baris `PS_GANJIL_8` di sheet `Penilaian` (14-12-2026, 09:00-13:00, syarat `PSAS_GANJIL_8`)
  - 100 soal PS_GANJIL_8 + 105 soal PSAS_GANJIL_8 = 205 total
  - GitHub asset URL produksi
- ✅ `database_penilaian_mtk.xlsx` regenerated dengan skema baru
- ✅ `tools/data/db_dump.json` regenerated (semua nilai string)

#### 6. Build & Testing
- ✅ `python tools/build_gas_frontend.py` → `gas-backend/Index.html` & `Admin.html`
- ✅ `node tools/smoke_test.js` → **SEMUA PENGUJIAN LULUS** (128 pengujian)
  - PSAS_GANJIL_8 baseline tests (94 pengujian)
  - PS_GANJIL_8 integration tests (34 pengujian):
    - Syarat_Kode_Penilaian enforcement
    - PG, CHECKBOX, BENAR_SALAH, URAIAN rendering & scoring
    - All-or-nothing scoring validation
    - Mode guru 4 seed
    - Adaptive Kategori A/B/C dengan weighted selection
    - Session lock Kategori

---

## FILE YANG DIUBAH

### Core Implementation (Wajib Stage)
```
M  gas-backend/Code.js          (adaptive, CHECKBOX, BENAR_SALAH, 4 seed)
M  gas-backend/Index.html        (auto-generated)
M  gas-backend/Admin.html        (auto-generated)
M  github-frontend/app.js        (CHECKBOX, BENAR_SALAH UI, multi-paket)
M  github-frontend/admin.js      (multi-paket dropdown)
M  github-frontend/index.html    (CSS checkbox & tabel BS)
M  PROGRES.md                    (update progres Agenda 1 & 2)
```

*(Catatan: `tools/` di-`.gitignore` dan tidak pernah di-commit ke repo publik.)*

### Generated Assets (Wajib Stage)
```
?? github-frontend/assets/soal/ps8_mercusuar_kapal.png
?? github-frontend/assets/soal/ps8_perjalanan_andi.png
?? github-frontend/assets/soal/ps8_segitiga_fae.png
?? github-frontend/assets/soal/ps8_mercusuar_kapal_detail.png
?? github-frontend/assets/soal/ps8_tank_pesawat.png
?? github-frontend/assets/soal/ps8_pohon_mamat_mahmud.png
```

### Documentation (Optional - Sudah di `.gitignore`)
```
?? DEPLOY-AGENDA-1.md           (instruksi deploy Agenda 1, belum dijalankan)
```

---

## LANGKAH DEPLOY MANUAL

### 1. Verifikasi Final
```bash
cd D:\GitHub\mtk

# Sudah dijalankan dan LULUS:
node tools/smoke_test.js
# Output: SEMUA PENGUJIAN LULUS (128 pengujian)
```

### 2. Git Stage & Commit
```bash
# Stage core files (tanpa tools/, docs/, database-template/)
git add gas-backend/Code.js
git add gas-backend/Index.html
git add gas-backend/Admin.html
git add github-frontend/app.js
git add github-frontend/admin.js
git add github-frontend/index.html
git add PROGRES.md
git add DEPLOY-AGENDA-2-PS8.md

# Stage 6 gambar PNG
git add github-frontend/assets/soal/ps8_*.png

# Commit
git commit -m "feat(PS_GANJIL_8): Implementasi lengkap penilaian baru"
```

### 3. Git Push
```bash
git push origin main
```

### 4. Deploy ke Google Apps Script
```bash
cd D:\GitHub\mtk

# Push ke GAS
clasp push

# Deploy dengan Deployment ID tetap
clasp deploy -i AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA -d "PS_GANJIL_8: Implementasi lengkap (CHECKBOX, BENAR_SALAH, Kategori, 4 seed)"
```

### 5. Sinkronkan Google Sheet Produksi

**PENTING:** File `database_penilaian_mtk.xlsx` sudah di-generate dengan skema baru, tapi Google Sheet produksi masih memakai skema lama.

#### Opsi A: Import Ulang (Destructive - Hapus Hasil/Monitoring)
1. Buka Google Sheet produksi
2. File → Import → Upload `database_penilaian_mtk.xlsx`
3. Import location: "Replace spreadsheet"
4. ⚠️ **Data Hasil & Monitoring akan hilang**

#### Opsi B: Manual Column Insert (Safe - Preserves Data)
1. Sheet `Siswa`: Insert kolom `Kategori` setelah kolom `PIN` (kosongkan atau isi `B`)
2. Sheet `BankSoal`:
   - Insert kolom `Pernyataan_JSON` setelah `Langkah_JSON`
   - Insert kolom `Tingkat_Kesukaran` setelah `Pernyataan_JSON`
3. Sheet `Penilaian`: Tambah baris baru:
   ```
   PS_GANJIL_8 | Penilaian Sumatif Ganjil 1 | Aktif | 2026-12-14 | 09:00 | 13:00 | 120 | Ya | Ya | 4 | PSAS_GANJIL_8
   ```
4. Sheet `BankSoal`: Copy-paste 100 baris PS_GANJIL_8 dari `database_penilaian_mtk.xlsx`

#### Opsi C: Script Copy (Recommended untuk Production)
1. Duplicate sheet produksi sebagai backup
2. Run Apps Script untuk insert kolom & data PS_GANJIL_8
3. Test dengan `nocache=1`

### 6. Testing Pasca-Deploy

#### A. Test Backend API
```bash
# Test config PS_GANJIL_8 ada
curl "https://script.google.com/.../exec?action=config" | jq '.paket[] | select(.kode=="PS_GANJIL_8")'

# Expected: tanggal 2026-12-14, mulai 09:00, selesai 13:00
```

#### B. Test Frontend (Mode Guru)
1. Buka Web App: `https://script.google.com/macros/s/AKfyc.../exec`
2. Klik judul 5x → Modal PIN admin
3. Masukkan PIN admin (dari sheet Info)
4. Pilih paket `PS_GANJIL_8`
5. Verifikasi:
   - [ ] Bagian 1: 8 nomor PG, 4 seed
   - [ ] Bagian 2: 6 nomor CHECKBOX, 4 seed, kunci terpisah koma
   - [ ] Bagian 3: 6 nomor BENAR_SALAH, pernyataan tampil, kunci B/S
   - [ ] Bagian 4: 5 nomor URAIAN, 4 seed, langkah tampil
   - [ ] Tingkat_Kesukaran: Mudah/Sedang/Sulit tampil di setiap seed
   - [ ] 6 gambar PNG loading dari GitHub raw

#### C. Test Student Flow (Test Account)
1. Pilih kelas, nama siswa test
2. Dashboard: 2 paket tampil (PSAS_GANJIL_8 & PS_GANJIL_8)
3. PS_GANJIL_8 terkunci (badge "terkunci", tooltip syarat)
4. Selesaikan 4 bagian PSAS_GANJIL_8 (atau gunakan siswa yang sudah selesai)
5. Refresh → PS_GANJIL_8 terbuka
6. Mulai PS_GANJIL_8 Bagian 1:
   - [ ] 8 soal PG tampil
   - [ ] Gambar loading (jika ada)
   - [ ] Kirim → Pembahasan tampil
7. Lanjut Bagian 2:
   - [ ] 6 soal CHECKBOX dengan checkbox UI
   - [ ] Validasi: harus centang minimal 1
   - [ ] Kirim → Review menampilkan opsi yang dicentang vs kunci
8. Lanjut Bagian 3:
   - [ ] 6 soal BENAR_SALAH dengan tabel 3 kolom
   - [ ] Validasi: semua radio button harus dipilih
   - [ ] Kirim → Review menampilkan jawaban vs kunci per pernyataan
9. Lanjut Bagian 4:
   - [ ] 5 soal URAIAN multi-langkah
   - [ ] Kirim → Review per langkah

#### D. Test Admin Dashboard
1. Login admin
2. Dropdown "Penilaian" muncul dengan 2 pilihan
3. Pilih `PS_GANJIL_8`
4. Tab Monitoring: siswa test tampil
5. Tab Rekap: 255 siswa, siswa test status sesuai

---

## ROLLBACK (Jika Ada Masalah)

### Rollback Git
```bash
git log --oneline -5
git revert HEAD  # atau git reset --hard HEAD~1 (destructive)
git push origin main
```

### Rollback GAS
```bash
clasp deployments
# Catat @version sebelumnya
clasp deploy -i AKfycbz... -d "Rollback ke @version_lama"
```

### Rollback Google Sheet
Restore dari backup atau hapus baris PS_GANJIL_8 & kolom baru

---

## EKSPEKTASI HASIL

Setelah deploy berhasil:

**Dashboard Siswa (Belum Selesai PSAS_GANJIL_8):**
```
Penilaian: [PSAS_GANJIL_8] [PS_GANJIL_8 (terkunci)]

[PSAS_GANJIL_8] ...bagian...

[PS_GANJIL_8 (🔒)]
  Status: Terkunci
  Syarat: Selesaikan PSAS_GANJIL_8 terlebih dahulu
```

**Dashboard Siswa (Sudah Selesai PSAS_GANJIL_8):**
```
Penilaian: [PSAS_GANJIL_8] [PS_GANJIL_8]

[PS_GANJIL_8]
  Bagian 1 (PG): [Belum] [Mulai]
  Bagian 2 (CHECKBOX): [Belum] (disabled)
  Bagian 3 (BENAR_SALAH): [Belum] (disabled)
  Bagian 4 (URAIAN): [Belum] (disabled)
```

**Mode Guru - Seed Viewer:**
```
Bagian 2 | Seed 1 | Seed 2 | Seed 3 | Seed 4

Soal No. 9 (CHECKBOX) - Seed 1 (Tingkat: Sedang)
☑ Opsi A: ... (Kunci)
☐ Opsi B: ...
☑ Opsi C: ... (Kunci)
☐ Opsi D: ...
```

---

## CATATAN PENTING

1. **Kategori default = B** jika kolom kosong di Google Sheet
2. **Seed 1 = tingkat asli** (dari analisis butir), Seed 2-4 = Mudah/Sedang/Sulit
3. **CHECKBOX & BENAR_SALAH = all-or-nothing**: harus semua benar untuk dapat poin
4. **Session lock Kategori**: paket soal dikunci saat `mulai`, tidak terpengaruh perubahan Kategori di Sheet
5. **6 gambar PNG** sudah di-commit dan akan di-serve dari GitHub raw CDN

---

## STATISTIK IMPLEMENTASI

- **100 soal PS_GANJIL_8** (25 nomor × 4 seed)
- **6 PNG diagrams** (matplotlib, 35-85 KB)
- **205 total soal** di BankSoal (105 PSAS + 100 PS8)
- **128 pengujian** di smoke_test.js (94 baseline + 34 PS8)
- **4 tipe soal** (PG, CHECKBOX, BENAR_SALAH, URAIAN)
- **3 kategori siswa** (A: Mahir, B: Menengah, C: Dasar)
- **Deterministic adaptive** weighted random selection per siswa

---

**STATUS FINAL:** ✅ IMPLEMENTASI SELESAI - SIAP DEPLOY MANUAL

Deploy dengan aman: backup produksi dulu, deploy bertahap (Git → GAS → Sheet).
