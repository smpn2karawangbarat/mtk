# PROGRES - Penilaian MTK Online

Terakhir diperbarui: 2026-12-13. Perbarui file ini setiap selesai mengerjakan satu bagian.

## Sudah selesai
- [x] Data siswa: 255 siswa, kelas 8.A sampai 8.F, PIN siswa `ddmmyyyy` (semua 8 digit).
- [x] Bank soal: 105 seed (35 nomor x 3 seed), data di `tools/data/bagian1..4.json`.
- [x] 21 gambar soal di `github-frontend/assets/soal/`.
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
- [x] (selesai 2026-12-13) **UX Perbaikan Status Pembahasan**: Ganti label "Menunggu Pembahasan" → "Wajib Baca Pembahasan" (badge kuning warning), tombol → "Buka Pembahasan →", tambah banner info global, perbaiki error message backend. File diubah: `github-frontend/app.js`, `github-frontend/index.html`, `gas-backend/Code.js`. Frontend GAS di-rebuild (`Index.html`, `Admin.html`).

## Catatan / keputusan
- Tahun Pelajaran **2026/2027** (sesuai dokumen kunci resmi), bukan 2025/2026 seperti brief awal.
- Kelas hanya **8.A-8.F** sesuai data siswa asli, bukan sampai 8.J.
- Pembahasan uraian no. 35 sudah dilengkapi (lihat checklist Penutup).
- `GitHub_Asset_Base_URL` di sheet `Info` masih placeholder (`<user>/<repo>`); isi setelah repo GitHub dibuat.

## Tugas berikutnya
### Frontend GitHub (`github-frontend/`)
- [x] (selesai 2026-12-10, belum diuji dengan URL API asli) `index.html` + `app.js`: pilih kelas -> daftar nama (pagination) -> dashboard info siswa -> PIN tiap Bagian 1-4 -> soal satu per satu (kisi-kisi, pertanyaan, gambar, opsi acak, KaTeX) -> pembahasan dengan 2 checkbox wajib.
- [x] (selesai 2026-12-10, belum diuji dengan URL API asli) `admin.html` + `admin.js`: login PIN admin -> Live Monitoring (filter kelas dan ruang) -> Rekap Nilai 255 siswa + export Excel/CSV.

### Frontend GAS (`gas-backend/`)
- [x] (selesai 2026-12-10, sintaks sudah dicek, belum diuji di GAS asli) `Index.html` (alur siswa), dibangkitkan dari `github-frontend/index.html` + `app.js` lewat `python tools/build_gas_frontend.py`. Gambar soal diambil dari `assetBase` (`GitHub_Asset_Base_URL`).
- [x] (selesai 2026-12-10, sintaks sudah dicek, belum diuji di GAS asli) `Admin.html` (alur admin), dibangkitkan dari `github-frontend/admin.html` + `admin.js` dengan generator yang sama. Akses lewat `<URL /exec>?page=admin`.
- [x] `doGet` diperbaiki: memuat `Index` atau `Admin` (huruf besar sesuai nama file), halaman admin lewat `?page=admin`.
- [x] (selesai 2026-12-11) `clasp push` (4 file) dan `clasp deploy -i <Deployment ID produksi>` berhasil, versi **@5**. Deployment ID tetap, URL `/exec` tidak berubah. Update berikutnya wajib memakai Deployment ID yang sama (lihat `README.md`).
- [ ] Setelah deploy @5, URL `/exec` belum dibuka dan diuji langsung (siswa dan `?page=admin`).
- [x] `doGet` sudah memakai `XFrameOptionsMode.ALLOWALL` (siap embed Google Sites). Aturan Deployment ID sudah tertulis di `README.md` dan `#1.WAJIB-BACA-PENTING.md`.
- Catatan: setelah mengubah `github-frontend/`, jalankan ulang `python tools/build_gas_frontend.py` agar `Index.html` dan `Admin.html` ikut diperbarui.

### Penutup
- [ ] Isi `GitHub_Asset_Base_URL` dan URL API di frontend.
- [ ] Uji end-to-end di Google Sheets + GAS asli.
- [ ] Sheet produksi: tambahkan kolom `Syarat_Kode_Penilaian` di sheet `Penilaian` (kosongkan bila tanpa prasyarat), dan pastikan `Status` paket aktif.
- [ ] Sheet `Hasil` kolom Status: tambahkan nilai `Menunggu Pembahasan` bila ada validasi data atau filter. Sheet `Monitoring` kolom ke-5 harus berisi `Kode_Penilaian`.
- [ ] Setelah mengubah sheet `Info` atau `Penilaian`, jalankan Clear Cache dari halaman admin (atau `nocache=1`).
- [x] (selesai 2026-12-10) Pembahasan uraian no. 35 dilengkapi untuk ketiga seed: penjabaran, penyederhanaan, pemfaktoran `(l - l0)(l + p) = 0`, dan alasan akar negatif ditolak. Sumber: `tools/gen_bagian4.py`. Database dan `db_dump.json` sudah dibangun ulang, smoke test lulus.
