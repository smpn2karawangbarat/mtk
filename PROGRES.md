# PROGRES - Penilaian MTK Online

Terakhir diperbarui: 2026-12-13. Perbarui file ini setiap selesai mengerjakan satu bagian.

## Sudah selesai
- [x] Data siswa: 255 siswa, kelas 8.A sampai 8.F, PIN siswa `ddmmyyyy` (semua 8 digit).
- [x] Bank soal PSAS_GANJIL_8: 105 seed (35 nomor x 3 seed), data di `tools/data/bagian1..4.json`.
- [x] 21 gambar soal PSAS_GANJIL_8 di `github-frontend/assets/soal/`.
- [x] Audit kunci jawaban: PG nomor 1-30 dan uraian 31-35 (seed 1) sama dengan `docs/4. KUNCI JAWABAN MATEMATIKA KLS 8 PSAS 2627.docx`.
- [x] Database template: `database-template/database_penilaian_mtk.xlsx` (sheet Info, Siswa, Penilaian, BankSoal, Hasil, Monitoring).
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

## Catatan / keputusan
- Tahun Pelajaran **2026/2027** (sesuai dokumen kunci resmi), bukan 2025/2026 seperti brief awal.
- Kelas hanya **8.A-8.F** sesuai data siswa asli, bukan sampai 8.J.
- Pembahasan uraian no. 35 sudah dilengkapi (lihat checklist Penutup).
- `GitHub_Asset_Base_URL` di sheet `Info` sudah diisi: `https://raw.githubusercontent.com/smpn2karawangbarat/mtk/main/github-frontend/assets/soal/`.
- **Seed architecture PS_GANJIL_8**: Seed 1 = Asli (tingkat dari analisis butir), Seed 2 = Mudah, Seed 3 = Sedang, Seed 4 = Sulit. Backend memakai weighted random selection berdasarkan Kategori siswa (A/B/C) dan kolom `Tingkat_Kesukaran`.
- **Kategori siswa**: A = Mahir (preferensi Sulit), B = Menengah (default, preferensi Sedang), C = Dasar (preferensi Mudah, tidak pernah Sulit). Kolom `Kategori` di sheet `Siswa` kosong = default B.

## Tugas berikutnya
### Frontend GitHub (`github-frontend/`)
- [x] (selesai 2026-12-10, belum diuji dengan URL API asli) `index.html` + `app.js`: pilih kelas -> daftar nama (pagination) -> dashboard info siswa -> PIN tiap Bagian 1-4 -> soal satu per satu (kisi-kisi, pertanyaan, gambar, opsi acak, KaTeX) -> pembahasan dengan 2 checkbox wajib.
- [x] (selesai 2026-12-10, belum diuji dengan URL API asli) `admin.html` + `admin.js`: login PIN admin -> Live Monitoring (filter kelas dan ruang) -> Rekap Nilai 255 siswa + export Excel/CSV.
- [x] (selesai 2026-12-13) CHECKBOX UI, BENAR_SALAH UI, multi-penilaian tab pilihan paket.

### Frontend GAS (`gas-backend/`)
- [x] (selesai 2026-12-10, sintaks sudah dicek, belum diuji di GAS asli) `Index.html` (alur siswa), dibangkitkan dari `github-frontend/index.html` + `app.js` lewat `python tools/build_gas_frontend.py`. Gambar soal diambil dari `assetBase` (`GitHub_Asset_Base_URL`).
- [x] (selesai 2026-12-10, sintaks sudah dicek, belum diuji di GAS asli) `Admin.html` (alur admin), dibangkitkan dari `github-frontend/admin.html` + `admin.js` dengan generator yang sama. Akses lewat `<URL /exec>?page=admin`.
- [x] `doGet` diperbaiki: memuat `Index` atau `Admin` (huruf besar sesuai nama file), halaman admin lewat `?page=admin`.
- [x] (selesai 2026-12-11) `clasp push` (4 file) dan `clasp deploy -i <Deployment ID produksi>` berhasil, versi **@5**. Deployment ID tetap, URL `/exec` tidak berubah. Update berikutnya wajib memakai Deployment ID yang sama (lihat `README.md`).
- [ ] Setelah deploy @5, URL `/exec` belum dibuka dan diuji langsung (siswa dan `?page=admin`).
- [x] `doGet` sudah memakai `XFrameOptionsMode.ALLOWALL` (siap embed Google Sites). Aturan Deployment ID sudah tertulis di `README.md` dan `#1.WAJIB-BACA-PENTING.md`.
- Catatan: setelah mengubah `github-frontend/`, jalankan ulang `python tools/build_gas_frontend.py` agar `Index.html` dan `Admin.html` ikut diperbarui.

### Penutup
- [x] (selesai 2026-12-13) `GitHub_Asset_Base_URL` sudah diisi di `tools/build_db.py`.
- [ ] Uji end-to-end di Google Sheets + GAS asli setelah deploy manual.
- [ ] Sheet produksi: sinkronkan skema baru (kolom `Kategori`, `Pernyataan_JSON`, `Tingkat_Kesukaran`, baris `PS_GANJIL_8`, 100 soal PS_GANJIL_8). Lihat `DEPLOY-AGENDA-2-PS8.md` untuk opsi (import ulang vs manual insert).
- [x] (selesai 2026-12-10) Pembahasan uraian no. 35 dilengkapi untuk ketiga seed: penjabaran, penyederhanaan, pemfaktoran `(l - l0)(l + p) = 0`, dan alasan akar negatif ditolak. Sumber: `tools/gen_bagian4.py`. Database dan `db_dump.json` sudah dibangun ulang, smoke test lulus.
