# Penilaian MTK Online

SMPN 2 Karawang Barat | Guru: Wendi Rosandi | Matematika Kelas 8 | PSAS Ganjil 2026/2027

Aplikasi ujian online: backend Google Apps Script (GAS) dengan database Google Sheets, dan dua pilihan frontend (GitHub Pages atau GAS HTML Service).

Aturan baku proyek ada di `#1.WAJIB-BACA-PENTING.md`, dan status pengerjaan ada di `PROGRES.md`.

## Struktur folder
- `gas-backend/` : `Code.js` (API), `appsscript.json`, dan nanti `Index.html` serta `Admin.html`.
- `github-frontend/` : `index.html`, `admin.html`, `app.js`, `admin.js`, dan `assets/soal/` (21 gambar soal).
- `database-template/` : `database_penilaian_mtk.xlsx` (hasil build).
- `tools/` : generator soal, `build_db.py`, `smoke_test.js`.
- `docs/` : soal, kisi-kisi, kunci jawaban resmi, `DATA-SISWA.xlsx`.

## 1. Build database
```
python tools/build_db.py
```
Hasil: `database-template/database_penilaian_mtk.xlsx` (255 siswa, 105 seed soal, PIN Admin: lihat sheet `Info`).

Uji backend (butuh Node.js):
```
node tools/smoke_test.js
```
Smoke test membaca `tools/data/db_dump.json`. Setelah build ulang, buat ulang dump dari xlsx (semua nilai sebagai string), lalu jalankan tes. Hasil yang benar berakhir dengan `SEMUA PENGUJIAN LULUS`.

## 2. Setup Google Sheets
1. Buka Google Drive, lalu unggah `database_penilaian_mtk.xlsx`.
2. Buka dengan Google Sheets, lalu pilih **File > Simpan sebagai Google Spreadsheet**.
3. Pastikan ada 6 sheet: `Info`, `Siswa`, `Penilaian`, `BankSoal`, `Hasil`, `Monitoring`.
4. Di sheet `Info`, isi `GitHub_Asset_Base_URL` dengan alamat folder gambar, misalnya `https://raw.githubusercontent.com/<user>/<repo>/main/github-frontend/assets/soal/` (ganti `<user>` dan `<repo>`).
5. Jangan ubah nama sheet atau judul kolom. Backend membacanya berdasarkan nama.

## 3. Deploy backend GAS
1. Buka spreadsheet tadi, lalu **Ekstensi > Apps Script**. Salin Script ID dari **Setelan Proyek**.
2. Pasang clasp dan login:
```
npm install -g @google/clasp
clasp login
```
3. Isi `scriptId` di `.clasp.json` (di root proyek) dengan Script ID tadi. Pastikan `rootDir` mengarah ke `gas-backend`.
4. Kirim kode:
```
clasp push
```
5. Di editor Apps Script: **Deploy > Deployment baru > Jenis: Aplikasi web**.
   - Jalankan sebagai: **Saya**.
   - Yang memiliki akses: **Siapa saja**.
6. Salin URL Web App (berakhiran `/exec`) dan **catat Deployment ID-nya** (daftar lewat `clasp deployments`, atau di **Deploy > Kelola deployment**).

### ATURAN WAJIB: update GAS tanpa mengubah URL `/exec`
URL `/exec` dipakai oleh `app.js`, `admin.js`, dan embed Google Sites / website sekolah. Jika URL berubah, semuanya harus diedit ulang dan siswa gagal masuk. Karena itu **setiap update kode GAS WAJIB memakai Deployment ID yang sama**:
- Lewat terminal: `clasp push`, lalu `clasp deploy -i <DEPLOYMENT_ID> -d "deskripsi perubahan"`.
- Lewat browser: **Deploy > Kelola deployment > ikon pensil (Edit) > Versi: Versi baru > Deploy**.
- **JANGAN** memakai **Deploy > Deployment baru** untuk update, karena itu membuat URL `/exec` baru.
- `clasp push` saja tidak cukup. Web App tetap menjalankan versi lama sampai deployment yang sama diberi versi baru.
- Setelah mengubah `github-frontend/`, jalankan `python tools/build_gas_frontend.py` sebelum `clasp push`.

### Embed Google Sites / iframe
`doGet` memakai `XFrameOptionsMode.ALLOWALL`, jadi URL `/exec` bisa disematkan lewat iframe. Halaman siswa: `<URL /exec>`. Halaman admin: `<URL /exec>?page=admin`.

## 4. Konfigurasi frontend
### Frontend GitHub
1. Setelah `github-frontend/app.js` dan `admin.js` dibuat, isi konstanta URL API (nama konstanta akan tercantum di bagian atas file) dengan URL Web App `/exec`.
2. Push repo ke GitHub, lalu aktifkan **Settings > Pages** dari folder `github-frontend` (atau pindahkan isinya ke root/`docs` sesuai opsi Pages).
3. Gambar soal dimuat dari `assets/soal/`.

### Frontend GAS
`Index.html` dan `Admin.html` di `gas-backend/` ikut ter-deploy lewat `clasp push`. Gambar soal mengarah ke `GitHub_Asset_Base_URL`, jadi repo GitHub harus publik dan berisi folder `assets/soal/`.

## 5. Keamanan
- PIN siswa (`ddmmyyyy`) dan tanggal lahir tidak pernah dikirim ke frontend. Verifikasi hanya di backend.
- Ganti PIN Admin hanya lewat `tools/build_db.py` (atau sheet `Info` key `PIN_Admin`). Jangan menaruhnya di kode frontend.
- Jangan membagikan spreadsheet database ke siswa. Kunci jawaban ada di sheet `BankSoal`.
